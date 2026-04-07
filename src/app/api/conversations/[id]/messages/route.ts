import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { z } from 'zod';
import { notifyNewMessage } from '@/lib/push-notifications';

// Zod validation schema for sending a message
const sendMessageSchema = z.object({
  content: z.string().min(1, 'Message content is required'),
  messageType: z.enum(['text', 'image', 'meet_link']).default('text'),
});

// GET - Get messages for a conversation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id: conversationId } = await params;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);
    const cursor = searchParams.get('cursor'); // Message ID cursor for pagination
    const before = searchParams.get('before'); // Timestamp-based cursor (legacy)

    // Verify conversation exists and user is part of it
    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    if (conversation.user1Id !== userId && conversation.user2Id !== userId) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Build query — supports cursor (message ID), before (timestamp), or page-based
    const whereCondition: any = { conversationId };

    if (cursor) {
      // Cursor-based: fetch the cursor message to get its createdAt
      const cursorMsgs = await db.message.findMany({ where: { id: cursor }, take: 1 });
      if (cursorMsgs.length > 0) {
        whereCondition.createdAt = { lt: new Date(cursorMsgs[0].createdAt) };
      }
    } else if (before) {
      whereCondition.createdAt = { lt: new Date(before) };
    }

    const useCursor = !!(cursor || before);

    // Get messages
    const messages = await db.message.findMany({
      where: whereCondition,
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: useCursor ? 0 : (page - 1) * limit,
    });

    // Mark messages as read
    await db.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    // Get total count
    const total = await db.message.count({
      where: { conversationId },
    });

    // Reverse to get chronological order
    const chronologicalMessages = messages.reverse();

    // Next cursor is the oldest message ID in the batch (first after reverse)
    const nextCursor = messages.length === limit && messages.length > 0
      ? messages[messages.length - 1].id
      : null;

    return NextResponse.json({
      messages: chronologicalMessages,
      pagination: {
        page,
        limit,
        total,
        hasMore: messages.length === limit,
        nextCursor,
      },
    });

  } catch (error) {
    console.error('Get messages error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Send a message
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id: conversationId } = await params;
    const body = await request.json();

    // Validate input with Zod
    const validationResult = sendMessageSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.format() },
        { status: 400 }
      );
    }

    const { content, messageType } = validationResult.data;

    // Verify conversation exists and user is part of it
    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    if (conversation.user1Id !== userId && conversation.user2Id !== userId) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Determine recipient (the other user in the conversation)
    const recipientId = conversation.user1Id === userId 
      ? conversation.user2Id 
      : conversation.user1Id;

    // Create message
    const message = await db.message.create({
      data: {
        conversationId,
        senderId: userId,
        content: content.trim(),
        messageType,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    });

    // Update conversation last message timestamp
    await db.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    });

    // Get sender name for notification
    const sender = await db.user.findUnique({
      where: { id: userId },
      select: { name: true }
    });

    // Send push notification to recipient
    await notifyNewMessage(
      recipientId,
      conversationId,
      sender?.name || 'Someone',
      content.slice(0, 50)
    );

    return NextResponse.json({ message }, { status: 201 });

  } catch (error) {
    console.error('Send message error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
