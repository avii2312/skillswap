import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

// POST /api/communities/[id]/posts/[postId]/likes - Toggle like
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
    if (!member) {
      return NextResponse.json({ error: 'Must be a member to like' }, { status: 403 });
    }

    // Check if already liked
    const existing = await db.groupPostLike.findFirst({
      where: { postId, userId },
    });

    const post = await db.groupPost.findUnique({ where: { id: postId } });
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (existing) {
      // Unlike
      await db.groupPostLike.delete({ where: { id: existing.id } });
      await db.groupPost.update({
        where: { id: postId },
        data: { likeCount: Math.max(0, post.likeCount - 1) },
      });
      return NextResponse.json({ liked: false, likeCount: Math.max(0, post.likeCount - 1) });
    } else {
      // Like
      await db.groupPostLike.create({
        data: { postId, userId },
      });
      await db.groupPost.update({
        where: { id: postId },
        data: { likeCount: post.likeCount + 1 },
      });
      return NextResponse.json({ liked: true, likeCount: post.likeCount + 1 });
    }
  } catch (error) {
    console.error('Like toggle error:', error);
    return NextResponse.json({ error: 'Failed to toggle like' }, { status: 500 });
  }
}
