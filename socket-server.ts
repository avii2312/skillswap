import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import { db, pool } from './src/lib/db';
import { verifyAccessToken } from './src/lib/auth';

const httpServer = createServer();

// CORS origin allowlist (shared with server.js)
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000', 'http://localhost:3001'];

const io = new Server(httpServer, {
  cors: {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST'],
    credentials: true,
  },
  path: '/socket.io',
  pingInterval: 25000,  // Presence heartbeat: ping every 25s
  pingTimeout: 10000,   // Mark as disconnected if no pong within 10s
});

// Track online users: userId -> socketId
const onlineUsers = new Map<string, string>();

// Track typing users: conversationId -> Set of userIds
const typingUsers = new Map<string, Set<string>>();

// Track typing auto-timeout timers: `${conversationId}:${userId}` -> timeout
const typingTimers = new Map<string, NodeJS.Timeout>();

// Track disconnect grace period timers: userId -> timeout
const disconnectTimers = new Map<string, NodeJS.Timeout>();

// ── Auth middleware: verify JWT on every socket connection ──
io.use((socket, next) => {
  const token =
    socket.handshake.auth?.token ||
    socket.handshake.headers?.authorization?.replace('Bearer ', '');

  if (!token) {
    return next(new Error('Authentication required'));
  }

  try {
    const payload = verifyAccessToken(token);
    if (!payload || !payload.userId) {
      return next(new Error('Invalid token'));
    }
    socket.data.userId = payload.userId;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket: Socket) => {
  const userId = socket.data.userId as string;
  console.log(`Client connected: ${socket.id} (user: ${userId})`);

  // ── Reconnection grace period: clear pending offline timer ──
  if (userId && disconnectTimers.has(userId)) {
    clearTimeout(disconnectTimers.get(userId)!);
    disconnectTimers.delete(userId);
    console.log(`User ${userId} reconnected within grace period`);
  }

  // User goes online
  socket.on('go_online', async (requestedUserId?: string) => {
    // Use the authenticated userId from the JWT, ignore client-provided userId
    const uid = userId;
    if (!uid) return;

    onlineUsers.set(uid, socket.id);

    try {
      await db.user.update({
        where: { id: uid },
        data: {
          isOnline: true,
          lastSeenAt: new Date(),
        },
      });

      // Notify all other users that this user is online
      socket.broadcast.emit('user_online', uid);
      console.log(`User ${uid} is now online`);
    } catch (error) {
      console.error('Error updating online status:', error);
    }
  });

  // Join a conversation room
  socket.on('join_room', (conversationId: string) => {
    if (!conversationId) return;
    socket.join(`conversation:${conversationId}`);
    console.log(`Socket ${socket.id} joined room: conversation:${conversationId}`);
  });

  // Leave a conversation room
  socket.on('leave_room', (conversationId: string) => {
    if (!conversationId) return;
    socket.leave(`conversation:${conversationId}`);
    console.log(`Socket ${socket.id} left room: conversation:${conversationId}`);
  });

  // Send a message
  socket.on('send_message', async (data: {
    conversationId: string;
    content: string;
    senderId: string;
    messageType?: string;
  }) => {
    const { conversationId, content, messageType = 'text' } = data;
    // Use authenticated userId instead of client-provided senderId
    const senderId = userId;

    if (!conversationId || !content || !senderId) {
      socket.emit('error', { message: 'Missing required fields' });
      return;
    }

    try {
      // ── Block enforcement: prevent messaging if either user blocked the other ──
      const conversation = await db.conversation.findUnique({
        where: { id: conversationId },
      });

      if (!conversation) {
        socket.emit('error', { message: 'Conversation not found' });
        return;
      }

      const recipientId = conversation.user1Id === senderId
        ? conversation.user2Id
        : conversation.user1Id;

      const { rows: blocks } = await pool.query(
        'SELECT id FROM block WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)',
        [senderId, recipientId]
      );

      if (blocks.length > 0) {
        socket.emit('error', { message: 'You cannot send messages in this conversation' });
        return;
      }

      // Save message to database
      const message = await db.message.create({
        data: {
          conversationId,
          senderId,
          content,
          messageType,
        },
      });

      // Get sender info manually
      const sender = await db.user.findUnique({
        where: { id: senderId },
      });

      // Add sender info to message
      const messageWithSender = {
        ...message,
        sender: sender ? { id: sender.id, name: sender.name, avatar: sender.avatar } : null,
      };

      // Update conversation last message timestamp
      await db.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      });

      // Broadcast message to all users in the room
      io.to(`conversation:${conversationId}`).emit('new_message', messageWithSender);

      // ── Message delivery acknowledgment ──
      socket.emit('message_delivered', {
        messageId: message.id,
        conversationId,
        timestamp: new Date().toISOString(),
      });

      // Notify recipient if they are online but not in the room
      {
        const recipientSocketId = onlineUsers.get(recipientId);
        if (recipientSocketId) {
          const recipientSocket = io.sockets.sockets.get(recipientSocketId);
          if (recipientSocket && !recipientSocket.rooms.has(`conversation:${conversationId}`)) {
            recipientSocket.emit('new_message_notification', {
              conversationId,
              message: messageWithSender,
            });
          }
        }
      }

      console.log(`Message sent in conversation ${conversationId}`);
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // ── Typing indicators with 3-second auto-timeout ──

  // Start typing
  socket.on('typing_start', (conversationId: string) => {
    if (!userId || !conversationId) return;

    if (!typingUsers.has(conversationId)) {
      typingUsers.set(conversationId, new Set());
    }
    typingUsers.get(conversationId)!.add(userId);

    socket.to(`conversation:${conversationId}`).emit('user_typing', {
      conversationId,
      userId,
    });

    // Clear any existing auto-timeout for this user+conversation
    const timerKey = `${conversationId}:${userId}`;
    if (typingTimers.has(timerKey)) {
      clearTimeout(typingTimers.get(timerKey)!);
    }

    // Auto-stop typing after 3 seconds of no new typing_start events
    typingTimers.set(timerKey, setTimeout(() => {
      typingUsers.get(conversationId)?.delete(userId);
      socket.to(`conversation:${conversationId}`).emit('user_stopped_typing', {
        conversationId,
        userId,
      });
      typingTimers.delete(timerKey);
    }, 3000));
  });

  // Stop typing
  socket.on('typing_stop', (conversationId: string) => {
    if (!userId || !conversationId) return;

    typingUsers.get(conversationId)?.delete(userId);

    // Clear the auto-timeout timer
    const timerKey = `${conversationId}:${userId}`;
    if (typingTimers.has(timerKey)) {
      clearTimeout(typingTimers.get(timerKey)!);
      typingTimers.delete(timerKey);
    }

    socket.to(`conversation:${conversationId}`).emit('user_stopped_typing', {
      conversationId,
      userId,
    });
  });

  // Legacy typing event (alias for typing_start/typing_stop)
  socket.on('typing', (data: { conversationId: string; isTyping: boolean }) => {
    if (!data.conversationId) return;
    if (data.isTyping) {
      socket.emit('typing_start', data.conversationId);
    } else {
      socket.emit('typing_stop', data.conversationId);
    }
  });

  // Mark messages as read
  socket.on('mark_read', async (conversationId: string) => {
    if (!userId || !conversationId) return;

    try {
      await pool.query(
        `UPDATE message SET is_read = true, read_at = NOW() WHERE conversation_id = $1 AND sender_id != $2 AND is_read = false`,
        [conversationId, userId]
      );

      io.to(`conversation:${conversationId}`).emit('messages_read', {
        conversationId,
        readBy: userId,
      });
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  });

  // Notify about new match
  socket.on('new_match', (data: { matchedUserId: string; matchedUser: any }) => {
    const recipientSocketId = onlineUsers.get(data.matchedUserId);
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('new_match', data.matchedUser);
    }
  });

  // ── Presence heartbeat: client pong ──
  socket.on('pong_heartbeat', () => {
    // Client responded to our ping — they are still alive.
    // Socket.io's built-in ping/pong handles the transport-level keep-alive,
    // but this application-level heartbeat lets us track active users explicitly.
    if (userId) {
      onlineUsers.set(userId, socket.id);
    }
  });

  // ── Disconnect with 30-second grace period ──
  socket.on('disconnect', async () => {
    console.log(`Client disconnected: ${socket.id} (user: ${userId})`);

    if (!userId) return;

    // Clear typing status immediately
    typingUsers.forEach((users, conversationId) => {
      if (users.has(userId)) {
        users.delete(userId);
        socket.to(`conversation:${conversationId}`).emit('user_stopped_typing', {
          conversationId,
          userId,
        });
      }
    });

    // Clear typing timers for this user
    typingTimers.forEach((timer, key) => {
      if (key.endsWith(`:${userId}`)) {
        clearTimeout(timer);
        typingTimers.delete(key);
      }
    });

    // Don't mark offline immediately — wait 30s for possible reconnection
    disconnectTimers.set(userId, setTimeout(async () => {
      disconnectTimers.delete(userId);

      // Check if user reconnected on a different socket in the meantime
      if (onlineUsers.has(userId)) {
        return; // They reconnected, don't mark offline
      }

      try {
        await db.user.update({
          where: { id: userId },
          data: {
            isOnline: false,
            lastSeenAt: new Date(),
          },
        });

        // Notify others that user is offline
        io.emit('user_offline', userId);
        console.log(`User ${userId} is now offline (after grace period)`);
      } catch (error) {
        console.error('Error updating offline status:', error);
      }
    }, 30000)); // 30-second grace period

    // Remove from onlineUsers map immediately so reconnect detection works
    onlineUsers.delete(userId);
  });
});

// ── Periodic presence heartbeat: ping active clients every 30s ──
setInterval(() => {
  io.emit('ping_heartbeat');
}, 30000);

const PORT = process.env.SOCKET_PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Socket.io server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Shutting down socket server...');

  // Clear all disconnect timers
  disconnectTimers.forEach((timer) => clearTimeout(timer));
  disconnectTimers.clear();

  // Clear all typing timers
  typingTimers.forEach((timer) => clearTimeout(timer));
  typingTimers.clear();

  io.close();
  process.exit(0);
});
