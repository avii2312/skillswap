'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Bell, BellOff, Check, CheckCheck, MessageSquare, Calendar, Star, Sparkles, Users } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

interface Notification {
  id: string
  type: string
  title: string
  body: string
  data?: string
  isRead: boolean
  createdAt: string
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api'

export default function NotificationsPage() {
  const { accessToken } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  useEffect(() => {
    loadNotifications()
  }, [])

  const loadNotifications = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        credentials: 'include',
      })
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications || [])
        setUnreadCount(data.unreadCount || 0)
      }
    } catch (error) {
      console.error('Error loading notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  const markAllRead = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        credentials: 'include',
        body: JSON.stringify({ markAll: true }),
      })
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
        setUnreadCount(0)
      }
    } catch (error) {
      console.error('Error marking all read:', error)
    }
  }

  const markRead = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        credentials: 'include',
        body: JSON.stringify({ notificationIds: [id] }),
      })
      if (res.ok) {
        const data = await res.json()
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n))
        setUnreadCount(data.unreadCount ?? unreadCount - 1)
      }
    } catch (error) {
      console.error('Error marking read:', error)
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'NEW_MESSAGE': return <MessageSquare className="w-5 h-5" />
      case 'SESSION_REMINDER':
      case 'SESSION_UPDATE': return <Calendar className="w-5 h-5" />
      case 'NEW_REVIEW': return <Star className="w-5 h-5" />
      case 'AURA_EARNED': return <Sparkles className="w-5 h-5" />
      case 'NEW_MATCH': return <Users className="w-5 h-5" />
      default: return <Bell className="w-5 h-5" />
    }
  }

  const getColor = (type: string) => {
    switch (type) {
      case 'NEW_MESSAGE': return '#00D4FF'
      case 'SESSION_REMINDER':
      case 'SESSION_UPDATE': return '#FFE600'
      case 'NEW_REVIEW': return '#C8A2FF'
      case 'AURA_EARNED': return '#B8FF00'
      case 'NEW_MATCH': return '#FF2E97'
      default: return '#999'
    }
  }

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  const filtered = filter === 'unread'
    ? notifications.filter(n => !n.isRead)
    : notifications

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <span className="inline-block bg-[#C8A2FF] text-white px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
            Notifications
          </span>
          <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Updates</h1>
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#e0e0e0] p-4 animate-pulse">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-gray-100 border-[2px] border-gray-200" />
                <div className="flex-1">
                  <div className="h-4 bg-gray-100 w-3/4 mb-2" />
                  <div className="h-3 bg-gray-100 w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between">
        <div>
          <span className="inline-block bg-[#C8A2FF] text-white px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
            Notifications
          </span>
          <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Updates</h1>
          <p className="font-body text-[#666] mt-1">stay in the loop bestie</p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-2 px-4 py-2 bg-[#B8FF00] text-[#1a1a2e] font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6">
        {(['all', 'unread'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
              filter === f
                ? 'bg-[#1a1a2e] text-white shadow-[2px_2px_0px_#FF2E97]'
                : 'bg-white text-[#1a1a2e] hover:bg-[#FFF8F0]'
            }`}
          >
            {f === 'all' ? 'All' : `Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e]">
          <div className="w-16 h-16 bg-[#C8A2FF] border-[3px] border-[#1a1a2e] flex items-center justify-center mx-auto mb-4 rotate-[-5deg]">
            <BellOff className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-headline font-black uppercase tracking-tight text-[#1a1a2e] mb-2">
            {filter === 'unread' ? 'All Caught Up!' : 'No Notifications Yet'}
          </h2>
          <p className="font-body text-[#666]">
            {filter === 'unread' ? 'u read everything, nice' : 'start swapping skills to get updates here'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((notification, index) => {
            const color = getColor(notification.type)
            return (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => !notification.isRead && markRead(notification.id)}
                className={`bg-card border-[3px] border-[#1a1a2e] p-4 relative cursor-pointer transition-all hover:translate-x-[2px] hover:translate-y-[2px] ${
                  notification.isRead
                    ? 'shadow-[3px_3px_0px_#e0e0e0] opacity-70'
                    : 'shadow-[4px_4px_0px_#1a1a2e]'
                }`}
              >
                {/* Unread indicator */}
                {!notification.isRead && (
                  <div className="absolute top-3 right-3 w-3 h-3 border-[2px] border-[#1a1a2e]" style={{ backgroundColor: color }} />
                )}

                <div className="flex items-start gap-3">
                  <div
                    className="w-10 h-10 border-[2px] border-[#1a1a2e] flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${color}30`, color }}
                  >
                    {getIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-headline font-bold text-sm uppercase tracking-tight text-[#1a1a2e] leading-tight">
                      {notification.title}
                    </h3>
                    <p className="font-body text-sm text-[#666] mt-0.5">{notification.body}</p>
                    <p className="font-label text-[10px] text-[#999] uppercase tracking-wider mt-2">
                      {formatTime(notification.createdAt)}
                    </p>
                  </div>
                  {notification.isRead && (
                    <Check className="w-4 h-4 text-[#B8FF00] flex-shrink-0 mt-1" />
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
