import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

// GET - List blocked users
export async function GET(request: NextRequest) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const blocks = await db.block.findMany({
      where: { blockerId: userId },
    });

    // Fetch blocked user details
    const blocksWithUsers = await Promise.all(
      blocks.map(async (block: any) => {
        const blockedUser = await db.user.findUnique({
          where: { id: block.blockedId },
        });
        return {
          id: block.id,
          blockedId: block.blockedId,
          blockedUser: blockedUser
            ? { id: blockedUser.id, name: blockedUser.name, avatar: blockedUser.avatar }
            : null,
          createdAt: block.createdAt,
        };
      })
    );

    return NextResponse.json({ blocks: blocksWithUsers });
  } catch (error) {
    console.error('Get blocks error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Block a user
export async function POST(request: NextRequest) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { blockedId } = body;

    if (!blockedId) {
      return NextResponse.json(
        { error: 'blockedId is required' },
        { status: 400 }
      );
    }

    // Can't block yourself
    if (blockedId === userId) {
      return NextResponse.json(
        { error: 'You cannot block yourself' },
        { status: 400 }
      );
    }

    // Check if target user exists
    const targetUser = await db.user.findUnique({ where: { id: blockedId } });
    if (!targetUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if already blocked
    const existingBlock = await db.block.findFirst({
      where: { blockerId: userId, blockedId },
    });

    if (existingBlock) {
      return NextResponse.json({ success: true, message: 'User already blocked' });
    }

    // Create block record
    await db.block.create({
      data: {
        blockerId: userId,
        blockedId,
        createdAt: new Date(),
      },
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('Block user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Unblock a user
export async function DELETE(request: NextRequest) {
  try {
    const userId = verifyAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const blockedId = searchParams.get('blockedId');

    if (!blockedId) {
      return NextResponse.json(
        { error: 'blockedId query parameter is required' },
        { status: 400 }
      );
    }

    await db.block.deleteMany({
      where: { blockerId: userId, blockedId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unblock user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
