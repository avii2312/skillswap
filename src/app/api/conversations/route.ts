import { NextRequest, NextResponse } from 'next/server';
import { db, pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

// GET - List all conversations for the current user
export async function GET(request: NextRequest) {
  try {
    const userId = verifyAuth(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse pagination parameters
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const totalCount = await db.conversation.count({
      where: {
        OR: [
          { user1Id: userId },
          { user2Id: userId },
        ],
      },
    });

    // Get all conversations where user is either user1 or user2
    const conversations = await db.conversation.findMany({
      where: {
        OR: [
          { user1Id: userId },
          { user2Id: userId },
        ],
      },
      include: {
        user1: {
          select: {
            id: true,
            name: true,
            avatar: true,
            isOnline: true,
            lastSeenAt: true,
          },
        },
        user2: {
          select: {
            id: true,
            name: true,
            avatar: true,
            isOnline: true,
            lastSeenAt: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: {
        lastMessageAt: 'desc',
      },
      skip,
      take: limit,
    });

    // Format conversations with other user info and unread count
    // OPTIMIZATION: Use a single query with subquery for unread count instead of N+1
    const formattedConversations = await Promise.all(
      conversations.map(async (conv) => {
        const otherUser = conv.user1Id === userId ? conv.user2 : conv.user1;

        return {
          id: conv.id,
          otherUser,
          lastMessage: conv.messages[0] || null,
          lastMessageAt: conv.lastMessageAt,
          unreadCount: 0, // Will be updated below in bulk
          createdAt: conv.createdAt,
        };
      })
    );

    // Bulk fetch unread counts in a single query to avoid N+1 problem
    const conversationIds = formattedConversations.map(c => c.id);
    if (conversationIds.length > 0) {
      let paramIdx = 1;
      const placeholders = conversationIds.map(() => `$${paramIdx++}`).join(', ');
      const unreadQuery = `
        SELECT conversation_id, COUNT(*) as unread_count
        FROM message
        WHERE conversation_id IN (${placeholders})
        AND sender_id != $${paramIdx++}
        AND is_read = false
        GROUP BY conversation_id
      `;
      const { rows: unreadRows } = await pool.query(unreadQuery, [...conversationIds, userId]);
      const unreadMap = new Map();
      unreadRows.forEach((row: any) => {
        unreadMap.set(row.conversation_id, row.unread_count);
      });
      
      // Update unread counts
      formattedConversations.forEach(conv => {
        conv.unreadCount = unreadMap.get(conv.id) || 0;
      });
    }

    return NextResponse.json({ 
      conversations: formattedConversations,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: skip + conversations.length < totalCount,
      }
    });

  } catch (error) {
    console.error('Get conversations error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new conversation (usually after matching)
export async function POST(request: NextRequest) {
  try {
    const userId = verifyAuth(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { otherUserId } = body;

    if (!otherUserId) {
      return NextResponse.json(
        { error: 'Other user ID is required' },
        { status: 400 }
      );
    }

    // Check if other user exists
    const otherUser = await db.user.findUnique({
      where: { id: otherUserId },
    });

    if (!otherUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if either user has blocked the other
    const blockExists = await db.block.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: otherUserId },
          { blockerId: otherUserId, blockedId: userId },
        ],
      },
    });

    if (blockExists) {
      return NextResponse.json(
        { error: 'Cannot start a conversation with this user' },
        { status: 403 }
      );
    }

    // Check if they have a mutual match
    const mutualMatch = await db.match.findFirst({
      where: {
        OR: [
          { likerId: userId, likeeId: otherUserId, isMutual: true },
          { likerId: otherUserId, likeeId: userId, isMutual: true },
        ],
      },
    });

    if (!mutualMatch) {
      return NextResponse.json(
        { error: 'You can only chat with mutual matches' },
        { status: 403 }
      );
    }

    // Ensure consistent ordering of user IDs
    const [user1Id, user2Id] = [userId, otherUserId].sort();

    // Check if conversation already exists
    let conversation = await db.conversation.findUnique({
      where: {
        user1Id_user2Id: { user1Id, user2Id },
      },
      include: {
        user1: {
          select: {
            id: true,
            name: true,
            avatar: true,
            isOnline: true,
            lastSeenAt: true,
          },
        },
        user2: {
          select: {
            id: true,
            name: true,
            avatar: true,
            isOnline: true,
            lastSeenAt: true,
          },
        },
      },
    });

    if (!conversation) {
      // Create new conversation
      conversation = await db.conversation.create({
        data: {
          user1Id,
          user2Id,
        },
        include: {
          user1: {
            select: {
              id: true,
              name: true,
              avatar: true,
              isOnline: true,
              lastSeenAt: true,
            },
          },
          user2: {
            select: {
              id: true,
              name: true,
              avatar: true,
              isOnline: true,
              lastSeenAt: true,
            },
          },
        },
      });
    }

    const otherUserData = conversation.user1Id === userId
      ? conversation.user2
      : conversation.user1;

    return NextResponse.json({
      conversation: {
        id: conversation.id,
        otherUser: otherUserData,
        lastMessage: null,
        lastMessageAt: conversation.lastMessageAt,
        unreadCount: 0,
        createdAt: conversation.createdAt,
      },
    }, { status: 201 });

  } catch (error) {
    console.error('Create conversation error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
