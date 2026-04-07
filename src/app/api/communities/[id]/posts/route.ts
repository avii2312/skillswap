import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { hasPermission, type GroupRole } from '@/lib/community-permissions';

// GET /api/communities/[id]/posts - Get group feed
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const skip = parseInt(searchParams.get('skip') || '0');
    const pinned = searchParams.get('pinned');

    const where: any = { groupId: id };
    if (pinned === 'true') where.isPinned = true;

    const [posts, total] = await Promise.all([
      db.groupPost.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
        include: { author: true },
      }),
      db.groupPost.count({ where }),
    ]);

    // Attach like status for logged-in user
    const userId = verifyAuth(request);
    let postsWithLikeStatus = posts;
    if (userId) {
      postsWithLikeStatus = await Promise.all(
        posts.map(async (p: any) => {
          const liked = await db.groupPostLike.findFirst({
            where: { postId: p.id, userId },
          });
          return { ...p, isLiked: !!liked };
        })
      );
    }

    return NextResponse.json({ posts: postsWithLikeStatus, total });
  } catch (error) {
    console.error('Posts list error:', error);
    return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 });
  }
}

// POST /api/communities/[id]/posts - Create a post
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Check membership
    const member = await db.groupMember.findFirst({
      where: { groupId: id, userId },
    });
    if (!member) {
      return NextResponse.json({ error: 'Must be a member to post' }, { status: 403 });
    }

    // Check if muted
    if (member.mutedUntil && new Date(member.mutedUntil) > new Date()) {
      return NextResponse.json({ error: 'You are muted in this group' }, { status: 403 });
    }

    if (!hasPermission(member.role as GroupRole, 'post')) {
      return NextResponse.json({ error: 'Cannot post in this group' }, { status: 403 });
    }

    const body = await request.json();
    const { content, image } = body;

    if (!content || content.trim().length < 1) {
      return NextResponse.json({ error: 'Post content required' }, { status: 400 });
    }
    if (content.length > 5000) {
      return NextResponse.json({ error: 'Post too long (max 5000 chars)' }, { status: 400 });
    }

    const post = await db.groupPost.create({
      data: {
        groupId: id,
        authorId: userId,
        content: content.trim(),
        image: image || null,
      },
    });

    // Increment post count
    const group = await db.communityGroup.findUnique({ where: { id } });
    if (group) {
      await db.communityGroup.update({
        where: { id },
        data: { postCount: group.postCount + 1 },
      });
    }

    // Fetch with author
    const fullPost = await db.groupPost.findUnique({
      where: { id: post.id },
      include: { author: true },
    });

    return NextResponse.json({ post: { ...fullPost, isLiked: false } }, { status: 201 });
  } catch (error) {
    console.error('Create post error:', error);
    return NextResponse.json({ error: 'Failed to create post' }, { status: 500 });
  }
}

// DELETE /api/communities/[id]/posts - Delete a post (via query param ?postId=xxx)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const postId = searchParams.get('postId');

    if (!postId) {
      return NextResponse.json({ error: 'postId required' }, { status: 400 });
    }

    const post = await db.groupPost.findUnique({ where: { id: postId } });
    if (!post || post.groupId !== id) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    // Author can delete own post, or mod+ can delete any
    if (post.authorId !== userId) {
      const member = await db.groupMember.findFirst({
        where: { groupId: id, userId },
      });
      if (!member || !hasPermission(member.role as GroupRole, 'delete_post')) {
        return NextResponse.json({ error: 'Cannot delete this post' }, { status: 403 });
      }
    }

    await db.groupPost.delete({ where: { id: postId } });

    // Decrement post count
    const group = await db.communityGroup.findUnique({ where: { id } });
    if (group) {
      await db.communityGroup.update({
        where: { id },
        data: { postCount: Math.max(0, group.postCount - 1) },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete post error:', error);
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 });
  }
}

// PATCH /api/communities/[id]/posts - Edit a post (author only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { postId, content } = body;

    if (!postId) {
      return NextResponse.json({ error: 'postId required' }, { status: 400 });
    }

    if (!content || typeof content !== 'string' || content.trim().length < 1) {
      return NextResponse.json({ error: 'Post content required (min 1 char)' }, { status: 400 });
    }
    if (content.length > 5000) {
      return NextResponse.json({ error: 'Post too long (max 5000 chars)' }, { status: 400 });
    }

    // Verify the post exists and belongs to this group
    const post = await db.groupPost.findUnique({ where: { id: postId } });
    if (!post || post.groupId !== id) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    // Only the original author can edit
    if (post.authorId !== userId) {
      return NextResponse.json({ error: 'Only the author can edit this post' }, { status: 403 });
    }

    const updated = await db.groupPost.update({
      where: { id: postId },
      data: { content: content.trim() },
    });

    return NextResponse.json({ post: updated });
  } catch (error) {
    console.error('Edit post error:', error);
    return NextResponse.json({ error: 'Failed to edit post' }, { status: 500 });
  }
}

// PUT /api/communities/[id]/posts - Pin/unpin a post
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { postId, isPinned } = body;

    if (!postId) {
      return NextResponse.json({ error: 'postId required' }, { status: 400 });
    }

    const member = await db.groupMember.findFirst({
      where: { groupId: id, userId },
    });
    if (!member || !hasPermission(member.role as GroupRole, 'pin_post')) {
      return NextResponse.json({ error: 'Cannot pin posts' }, { status: 403 });
    }

    const post = await db.groupPost.update({
      where: { id: postId },
      data: { isPinned: !!isPinned },
    });

    return NextResponse.json({ post });
  } catch (error) {
    console.error('Pin post error:', error);
    return NextResponse.json({ error: 'Failed to update post' }, { status: 500 });
  }
}
