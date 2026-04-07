'use client'

import { useEffect, useRef, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuth } from '@/lib/auth-context'

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001'

let globalSocket: Socket | null = null

export function useSocket() {
  const { user, accessToken } = useAuth()
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!user?.id || !accessToken) return

    // Reuse existing connection
    if (globalSocket?.connected) {
      socketRef.current = globalSocket
      return
    }

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      auth: { token: accessToken },
    })

    socket.on('connect', () => {
      socket.emit('go_online')
    })

    globalSocket = socket
    socketRef.current = socket

    return () => {
      // Don't disconnect on unmount — keep connection alive across pages
    }
  }, [user?.id, accessToken])

  const joinRoom = useCallback((conversationId: string) => {
    socketRef.current?.emit('join_room', conversationId)
  }, [])

  const leaveRoom = useCallback((conversationId: string) => {
    socketRef.current?.emit('leave_room', conversationId)
  }, [])

  const sendMessage = useCallback((data: {
    conversationId: string
    content: string
    senderId: string
  }) => {
    socketRef.current?.emit('send_message', data)
  }, [])

  const startTyping = useCallback((conversationId: string) => {
    socketRef.current?.emit('typing_start', conversationId)
  }, [])

  const stopTyping = useCallback((conversationId: string) => {
    socketRef.current?.emit('typing_stop', conversationId)
  }, [])

  const markRead = useCallback((conversationId: string) => {
    socketRef.current?.emit('mark_read', conversationId)
  }, [])

  const onNewMessage = useCallback((callback: (message: any) => void) => {
    socketRef.current?.on('new_message', callback)
    return () => { socketRef.current?.off('new_message', callback) }
  }, [])

  const onNewMessageNotification = useCallback((callback: (data: any) => void) => {
    socketRef.current?.on('new_message_notification', callback)
    return () => { socketRef.current?.off('new_message_notification', callback) }
  }, [])

  const onUserTyping = useCallback((callback: (data: { conversationId: string; userId: string }) => void) => {
    socketRef.current?.on('user_typing', callback)
    return () => { socketRef.current?.off('user_typing', callback) }
  }, [])

  const onUserStoppedTyping = useCallback((callback: (data: { conversationId: string; userId: string }) => void) => {
    socketRef.current?.on('user_stopped_typing', callback)
    return () => { socketRef.current?.off('user_stopped_typing', callback) }
  }, [])

  const onMessagesRead = useCallback((callback: (data: { conversationId: string; readBy: string }) => void) => {
    socketRef.current?.on('messages_read', callback)
    return () => { socketRef.current?.off('messages_read', callback) }
  }, [])

  return {
    socket: socketRef.current,
    joinRoom,
    leaveRoom,
    sendMessage,
    startTyping,
    stopTyping,
    markRead,
    onNewMessage,
    onNewMessageNotification,
    onUserTyping,
    onUserStoppedTyping,
    onMessagesRead,
  }
}
