import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { hasPermission, type GroupRole } from '@/lib/community-permissions';

// GET /api/communities/[id]/posts/[postId]/comments
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  try {
    const { postId } = await params;

    const comments = await db.groupPostComment.findMany({
      where: { postId },
      orderBy: { createdAt: 'asc' },
      include: { author: true },
    });

    return NextResponse.json({ comments });
  } catch (error) {
    console.error('Comments list error:', error);
    return NextResponse.json({ error: 'Failed to fetch comments' }, { status: 500 });
  }
}

// POST /api/communities/[id]/posts/[postId]/comments - Add comment
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, postId } = await params;

    // Check membership
    const member = await db.groupMember.findFirst({
      where: { groupId: id, userId },
    });
    if (!member || !hasPermission(member.role as GroupRole, 'comment')) {
      return NextResponse.json({ error: 'Must be a member to comment' }, { status: 403 });
    }

    if (member.mutedUntil && new Date(member.mutedUntil) > new Date()) {
      return NextResponse.json({ error: 'You are muted' }, { status: 403 });
    }

    const body = await request.json();
    const { content, parentId } = body;

    if (!content || content.trim().length < 1) {
      return NextResponse.json({ error: 'Comment content required' }, { status: 400 });
    }
    if (content.length > 2000) {
      return NextResponse.json({ error: 'Comment too long (max 2000 chars)' }, { status: 400 });
    }

    const comment = await db.groupPostComment.create({
      data: {
        postId,
        authorId: userId,
        content: content.trim(),
        parentId: parentId || null,
      },
    });

    // Increment comment count on post
    const post = await db.groupPost.findUnique({ where: { id: postId } });
    if (post) {
      await db.groupPost.update({
        where: { id: postId },
        data: { commentCount: post.commentCount + 1 },
      });
    }

    // Fetch author info
    const author = await db.user.findUnique({ where: { id: userId } });
    const { password, ...authorData } = author || {};

    return NextResponse.json({
      comment: { ...comment, author: authorData },
    }, { status: 201 });
  } catch (error) {
    console.error('Create comment error:', error);
    return NextResponse.json({ error: 'Failed to create comment' }, { status: 500 });
  }
}

// DELETE /api/communities/[id]/posts/[postId]/comments?commentId=xxx
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, postId } = await params;
    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('commentId');

    if (!commentId) {
      return NextResponse.json({ error: 'commentId required' }, { status: 400 });
    }

    // Get the comment to check ownership
    const comments = await db.groupPostComment.findMany({
      where: { id: commentId },
    });
    const comment = comments[0];

    if (!comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    // Author can delete own, mod+ can delete any
    if (comment.authorId !== userId) {
      const member = await db.groupMember.findFirst({
        where: { groupId: id, userId },
      });
      if (!member || !hasPermission(member.role as GroupRole, 'delete_comment')) {
        return NextResponse.json({ error: 'Cannot delete this comment' }, { status: 403 });
      }
    }

    await db.groupPostComment.delete({ where: { id: commentId } });

    // Decrement comment count
    const post = await db.groupPost.findUnique({ where: { id: postId } });
    if (post) {
      await db.groupPost.update({
        where: { id: postId },
        data: { commentCount: Math.max(0, post.commentCount - 1) },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete comment error:', error);
    return NextResponse.json({ error: 'Failed to delete comment' }, { status: 500 });
  }
}
