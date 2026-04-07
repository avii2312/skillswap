'use client'

import { useEffect, useState, useCallback } from 'react'
import { Calendar, Clock, Video, Sparkles, X, Check, ExternalLink, Monitor, ArrowRight, Star, MessageSquare, Hourglass, ThumbsUp, ThumbsDown } from 'lucide-react'
import { format } from 'date-fns'
import { motion, AnimatePresence } from 'framer-motion'
import * as api from '@/lib/api'
import { useAuth } from '@/lib/auth-context'

interface Session {
  id: string
  skillTaught: string
  skillLearned: string
  date: string
  duration: number
  status: string
  auraEarned: number
  meetLink?: string | null
  teacher?: {
    id: string
    name: string
    avatar: string | null
  }
  learner?: {
    id: string
    name: string
    avatar: string | null
  }
}

interface Review {
  id: string
  rating: number
  comment: string | null
  reviewer: { id: string; name: string; avatar: string | null }
  reviewee: { id: string; name: string; avatar: string | null }
}

interface SessionReviews {
  reviews: Review[]
  averageRating: number
  totalReviews: number
}

// Star Rating Component
function StarRating({ rating, onRate, interactive = false, size = 'md' }: {
  rating: number
  onRate?: (r: number) => void
  interactive?: boolean
  size?: 'sm' | 'md' | 'lg'
}) {
  const [hovered, setHovered] = useState(0)
  const sizeClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6'

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => onRate?.(star)}
          onMouseEnter={() => interactive && setHovered(star)}
          onMouseLeave={() => interactive && setHovered(0)}
          className={`${interactive ? 'cursor-pointer hover:scale-125' : 'cursor-default'} transition-transform`}
        >
          <Star
            className={`${sizeClass} transition-colors ${
              star <= (hovered || rating)
                ? 'fill-[#FFE600] text-[#1a1a2e] stroke-[2.5]'
                : 'fill-transparent text-[#ccc] stroke-[2]'
            }`}
          />
        </button>
      ))}
    </div>
  )
}

// Review Modal Component
function ReviewModal({ session, userId, onClose, onSubmitted }: {
  session: Session
  userId: string
  onClose: () => void
  onSubmitted: () => void
}) {
  const [rating, setRating] = useState(0)
  const [reviewText, setReviewText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const partner = session.teacher?.id === userId ? session.learner : session.teacher
  const revieweeId = partner?.id || ''

  const handleSubmit = async () => {
    if (rating === 0) {
      setError('pls pick a rating bestie!')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await api.createSessionReview(session.id, {
        revieweeId,
        rating,
        reviewText: reviewText.trim() || undefined,
      })
      onSubmitted()
    } catch (err: any) {
      setError(err.message || 'something went wrong, try again!')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1a2e]/50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.7, rotate: -5, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        exit={{ scale: 0.7, rotate: 5, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="bg-white border-[3px] border-[#FF2E97] shadow-[8px_8px_0px_#FF2E97] p-8 w-full max-w-md relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Washi tape decoration */}
        <div className="absolute -top-3 left-8 w-24 h-6 opacity-70 rotate-[-5deg]" style={{
          background: 'repeating-linear-gradient(45deg, #FF2E97, #FF2E97 4px, #FF6BB5 4px, #FF6BB5 8px)'
        }} />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center border-[2px] border-[#1a1a2e] bg-white hover:bg-[#FFF0F5] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="text-2xl font-headline font-black uppercase tracking-tight mb-1">
          Leave a Review
        </h3>
        <p className="font-body text-sm text-[#666] mb-6">
          how was ur sesh with {partner?.name || 'your partner'}? be real rn
        </p>

        {/* Star Rating */}
        <div className="mb-6">
          <label className="font-label text-[10px] font-bold uppercase tracking-widest text-[#999] mb-2 block">
            Rating
          </label>
          <div className="flex items-center gap-3">
            <StarRating rating={rating} onRate={setRating} interactive size="lg" />
            {rating > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="px-2 py-0.5 bg-[#FFE600] font-label font-bold text-[10px] uppercase border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] rotate-[-2deg]"
              >
                {rating === 5 ? 'slay!!' : rating === 4 ? 'fire' : rating === 3 ? 'decent' : rating === 2 ? 'meh' : 'oof'}
              </motion.span>
            )}
          </div>
        </div>

        {/* Review Text */}
        <div className="mb-6">
          <label className="absolute -mt-3 ml-3 bg-[#C8A2FF] text-white px-2 py-0.5 font-label text-[10px] font-bold uppercase border-[2px] border-[#1a1a2e] z-10 relative inline-block">
            Your Review (optional)
          </label>
          <textarea
            value={reviewText}
            onChange={e => setReviewText(e.target.value)}
            placeholder="tell us how it went bestie..."
            rows={3}
            className="w-full px-4 py-3 border-[3px] border-[#1a1a2e] font-body font-medium focus:outline-none focus:ring-2 focus:ring-[#FF2E97] focus:border-transparent transition-all bg-white resize-none -mt-2"
          />
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 p-3 bg-[#FFF0F5] border-[2px] border-[#FF2E97] font-label text-xs text-[#FF2E97] font-bold uppercase">
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={submitting || rating === 0}
          className="w-full bg-[#FF2E97] text-white py-3 font-headline font-black text-base uppercase tracking-wider border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#1a1a2e] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#1a1a2e] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <span className="animate-spin">
              <Star className="w-5 h-5" />
            </span>
          ) : (
            <>
              <Star className="w-5 h-5" />
              Drop Review
            </>
          )}
        </button>
      </motion.div>
    </motion.div>
  )
}

// Reviews Display Component
function ReviewsDisplay({ reviews }: { reviews: SessionReviews }) {
  if (reviews.totalReviews === 0) return null

  return (
    <div className="mt-4 pt-4 border-t-[2px] border-dashed border-[#C8A2FF]">
      <div className="flex items-center gap-3 mb-3">
        <StarRating rating={Math.round(reviews.averageRating)} size="sm" />
        <span className="font-label text-[10px] font-bold uppercase tracking-widest text-[#999]">
          {reviews.averageRating.toFixed(1)} avg ({reviews.totalReviews} {reviews.totalReviews === 1 ? 'review' : 'reviews'})
        </span>
      </div>
      <div className="space-y-2">
        {reviews.reviews.map(review => (
          <div key={review.id} className="bg-[#FFF8F0] p-3 border-[2px] border-dashed border-[#C8A2FF]">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-6 h-6 bg-gradient-to-br from-[#FF2E97] via-[#C8A2FF] to-[#00D4FF] border-[1.5px] border-[#1a1a2e] flex items-center justify-center text-white font-headline font-bold text-[10px] overflow-hidden">
                {review.reviewer.avatar?.startsWith('http') ? (
                  <img src={review.reviewer.avatar} alt={review.reviewer.name} className="w-full h-full object-cover" />
                ) : (
                  review.reviewer.name?.charAt(0) || '?'
                )}
              </div>
              <span className="font-headline font-bold text-xs uppercase tracking-tight">{review.reviewer.name}</span>
              <StarRating rating={review.rating} size="sm" />
            </div>
            {review.comment && (
              <p className="font-body text-sm text-[#666] ml-8">"{review.comment}"</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SessionsPage() {
  const { user } = useAuth()
  const [sessions, setSessions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'confirmed' | 'completed' | 'cancelled'>('all')
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [acceptingId, setAcceptingId] = useState<string | null>(null)
  const [decliningId, setDecliningId] = useState<string | null>(null)
  const [generatingMeet, setGeneratingMeet] = useState<string | null>(null)
  const [reviewModalSession, setReviewModalSession] = useState<Session | null>(null)
  const [sessionReviews, setSessionReviews] = useState<Record<string, SessionReviews>>({})

  useEffect(() => {
    if (user) loadSessions()
  }, [user])

  const loadSessions = async () => {
    try {
      const data = await api.getSessions()
      setSessions(data)
      // Load reviews for completed sessions
      const completedSessions = data.filter((s: any) => s.status === 'completed')
      completedSessions.forEach((s: any) => loadReviews(s.id))
    } catch (error) {
      console.error('Error loading sessions:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadReviews = async (sessionId: string) => {
    try {
      const data = await api.getSessionReviews(sessionId)
      setSessionReviews(prev => ({ ...prev, [sessionId]: data }))
    } catch (error) {
      console.error('Error loading reviews for session:', sessionId, error)
    }
  }

  const handleAcceptSession = async (sessionId: string) => {
    setAcceptingId(sessionId)
    try {
      await api.updateSession(sessionId, { status: 'confirmed' })
      loadSessions()
    } catch (error) {
      console.error('Error accepting session:', error)
    } finally {
      setAcceptingId(null)
    }
  }

  const handleDeclineSession = async (sessionId: string) => {
    setDecliningId(sessionId)
    try {
      await api.updateSession(sessionId, { status: 'cancelled' })
      loadSessions()
    } catch (error) {
      console.error('Error declining session:', error)
    } finally {
      setDecliningId(null)
    }
  }

  const handleCancelSession = async (sessionId: string) => {
    setCancellingId(sessionId)
    try {
      await api.updateSession(sessionId, { status: 'cancelled' })
      loadSessions()
    } catch (error) {
      console.error('Error cancelling session:', error)
    } finally {
      setCancellingId(null)
    }
  }

  const handleGenerateMeet = async (sessionId: string) => {
    setGeneratingMeet(sessionId)
    try {
      const meetId = `meet_${Date.now()}_${Math.random().toString(36).substring(7)}`
      const meetLink = `https://meet.skillswap.app/${meetId}`

      await api.updateSession(sessionId, {
        meetLink: meetLink
      })
      loadSessions()
    } catch (error) {
      console.error('Error generating meet link:', error)
    } finally {
      setGeneratingMeet(null)
    }
  }

  const handleCompleteSession = async (sessionId: string) => {
    try {
      await api.updateSession(sessionId, { status: 'completed', auraEarned: 50 })
      loadSessions()
    } catch (error) {
      console.error('Error completing session:', error)
    }
  }

  const handleReviewSubmitted = useCallback(() => {
    setReviewModalSession(null)
    // Reload reviews for that session
    if (reviewModalSession) {
      loadReviews(reviewModalSession.id)
    }
    loadSessions()
  }, [reviewModalSession])

  const hasUserReviewed = (sessionId: string): boolean => {
    const reviews = sessionReviews[sessionId]
    if (!reviews || !user) return false
    return reviews.reviews.some(r => r.reviewer.id === user.id)
  }

  const filteredSessions = sessions.filter(session => {
    if (filter === 'upcoming') {
      return (session.status === 'scheduled' || session.status === 'confirmed') && new Date(session.date) > new Date()
    }
    if (filter === 'confirmed') {
      return session.status === 'confirmed'
    }
    if (filter === 'completed') {
      return session.status === 'completed'
    }
    if (filter === 'cancelled') {
      return session.status === 'cancelled'
    }
    return true
  })

  const upcomingCount = sessions.filter(s => (s.status === 'scheduled' || s.status === 'confirmed') && new Date(s.date) > new Date()).length
  const completedCount = sessions.filter(s => s.status === 'completed').length
  const totalAura = sessions.filter(s => s.status === 'completed').reduce((sum, s) => sum + (s.auraEarned || 0), 0)

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <span className="inline-block bg-[#00D4FF] text-white px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
            Sessions
          </span>
          <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Your Sessions</h1>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#e0e0e0] p-6 animate-pulse">
              <div className="h-5 bg-gray-100 w-1/3 mb-3" />
              <div className="h-3 bg-gray-100 w-1/2 mb-2" />
              <div className="h-3 bg-gray-100 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Review Modal */}
      <AnimatePresence>
        {reviewModalSession && user && (
          <ReviewModal
            session={reviewModalSession}
            userId={user.id}
            onClose={() => setReviewModalSession(null)}
            onSubmitted={handleReviewSubmitted}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="mb-8">
        <span className="inline-block bg-[#00D4FF] text-white px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] border-[#1a1a2e] shadow-[2px_2px_0px_#1a1a2e] mb-3">
          Sessions
        </span>
        <h1 className="text-4xl font-headline font-black uppercase tracking-tighter">Your Sessions</h1>
        <p className="font-body text-[#666] mt-1">Manage your skill swap sessions</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#00D4FF] p-4 text-center">
          <Calendar className="w-6 h-6 mx-auto mb-2 text-[#00D4FF]" />
          <p className="text-3xl font-headline font-black tracking-tight">{upcomingCount}</p>
          <p className="font-label text-[10px] uppercase tracking-widest text-[#999]">Upcoming</p>
        </div>
        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#B8FF00] p-4 text-center">
          <Check className="w-6 h-6 mx-auto mb-2 text-[#B8FF00]" />
          <p className="text-3xl font-headline font-black tracking-tight">{completedCount}</p>
          <p className="font-label text-[10px] uppercase tracking-widest text-[#999]">Completed</p>
        </div>
        <div className="bg-card border-[3px] border-[#1a1a2e] shadow-[4px_4px_0px_#FF2E97] p-4 text-center">
          <Sparkles className="w-6 h-6 mx-auto mb-2 text-[#FF2E97]" />
          <p className="text-3xl font-headline font-black tracking-tight">{totalAura}</p>
          <p className="font-label text-[10px] uppercase tracking-widest text-[#999]">Aura Earned</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-8 flex-wrap">
        {([
          { key: 'all' as const, label: 'All', color: '#1a1a2e' },
          { key: 'upcoming' as const, label: 'Upcoming', color: '#00D4FF' },
          { key: 'confirmed' as const, label: 'Confirmed', color: '#C8A2FF' },
          { key: 'completed' as const, label: 'Completed', color: '#B8FF00' },
          { key: 'cancelled' as const, label: 'Cancelled', color: '#FF2E97' },
        ]).map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-5 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] transition-all ${
              filter === f.key
                ? 'text-white shadow-[3px_3px_0px_#1a1a2e]'
                : 'bg-white text-[#1a1a2e] hover:bg-[#FFF0F5]'
            }`}
            style={filter === f.key ? { backgroundColor: f.color } : undefined}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Sessions List */}
      {filteredSessions.length === 0 ? (
        <div className="text-center py-16 bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e]">
          <div className="w-16 h-16 bg-[#00D4FF] border-[3px] border-[#1a1a2e] flex items-center justify-center mx-auto mb-4 rotate-[-5deg]">
            <Calendar className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-headline font-black uppercase tracking-tight text-[#1a1a2e] mb-2">No Sessions Found</h2>
          <p className="font-body text-[#666]">Start matching with people to schedule sessions!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSessions.map((session) => {
            const statusConfig = {
              completed: { bg: '#B8FF00', text: '#1a1a2e', label: 'Completed' },
              cancelled: { bg: '#FF2E97', text: '#fff', label: 'Cancelled' },
              scheduled: { bg: '#FFE600', text: '#1a1a2e', label: 'Pending Acceptance' },
              confirmed: { bg: '#C8A2FF', text: '#fff', label: 'Confirmed' },
              pending: { bg: '#FFE600', text: '#1a1a2e', label: 'Pending' },
            }[session.status] || { bg: '#999', text: '#fff', label: session.status }

            const isTeacher = session.teacher?.id === user?.id
            const isLearner = session.learner?.id === user?.id
            const sessionTimePassed = new Date(session.date) < new Date()

            const partner = session.teacher?.id === user?.id ? session.learner : session.teacher
            const reviews = sessionReviews[session.id]
            const userAlreadyReviewed = hasUserReviewed(session.id)

            return (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-card border-[3px] border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] p-6 hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[8px_8px_0px_#1a1a2e] transition-all ${
                  session.status === 'cancelled' ? 'opacity-60' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    {/* Skill swap title */}
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="px-2 py-0.5 bg-[#00D4FF] text-white font-label font-bold text-[10px] uppercase border-[1px] border-[#1a1a2e]">
                        {session.skillTaught}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#999]" />
                      <span className="px-2 py-0.5 bg-[#FF2E97] text-white font-label font-bold text-[10px] uppercase border-[1px] border-[#1a1a2e]">
                        {session.skillLearned}
                      </span>
                    </div>
                    {/* Date & Duration */}
                    <div className="flex items-center gap-4 text-[#999]">
                      <span className="flex items-center gap-1 font-label text-xs uppercase">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(session.date), 'MMM d, yyyy h:mm a')}
                      </span>
                      <span className="flex items-center gap-1 font-label text-xs uppercase">
                        <Clock className="w-3 h-3" />
                        {session.duration} min
                      </span>
                    </div>
                  </div>
                  {/* Status Badge - stamp style */}
                  <div
                    className="px-3 py-1 font-label font-bold text-[10px] uppercase tracking-widest border-[2px] rotate-[-3deg]"
                    style={{
                      backgroundColor: statusConfig.bg,
                      color: statusConfig.text,
                      borderColor: '#1a1a2e',
                    }}
                  >
                    {statusConfig.label}
                  </div>
                </div>

                {/* Partner Info */}
                {partner && (
                  <div className="flex items-center gap-3 mb-4 p-3 bg-[#FFF8F0] border-[2px] border-dashed border-[#1a1a2e]">
                    <span className="font-label text-[10px] text-[#999] uppercase">With</span>
                    <div className="w-8 h-8 bg-gradient-to-br from-[#FF2E97] via-[#C8A2FF] to-[#00D4FF] border-[2px] border-[#1a1a2e] flex items-center justify-center text-white font-headline font-bold text-sm overflow-hidden">
                      {partner.avatar?.startsWith('http') ? (
                        <img src={partner.avatar} alt={partner.name} className="w-full h-full object-cover" />
                      ) : (
                        partner.name?.charAt(0) || '?'
                      )}
                    </div>
                    <span className="font-headline font-bold text-sm uppercase tracking-tight">{partner.name}</span>
                  </div>
                )}

                {/* Aura Earned */}
                {session.status === 'completed' && session.auraEarned > 0 && (
                  <div className="flex items-center gap-2 bg-[#FFF0F5] p-3 border-[2px] border-[#FF2E97] mb-4">
                    <Sparkles className="w-5 h-5 text-[#FF2E97]" />
                    <span className="font-label font-bold text-xs text-[#FF2E97] uppercase tracking-wider">
                      +{session.auraEarned} Aura Points Earned!
                    </span>
                  </div>
                )}

                {/* Meet Link */}
                {session.meetLink ? (
                  <div className="flex items-center gap-2 bg-[#E8F4FD] p-3 border-[2px] border-[#00D4FF] mb-4">
                    <Monitor className="w-5 h-5 text-[#00D4FF]" />
                    <a
                      href={session.meetLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 font-label font-bold text-xs text-[#00D4FF] uppercase tracking-wider hover:underline flex items-center gap-1"
                    >
                      Join Video Call (Jitsi)
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ) : (session.status === 'scheduled' || session.status === 'confirmed') && (
                  <div className="flex items-center gap-2 bg-[#FFF8F0] p-3 border-[2px] border-dashed border-[#999] mb-4">
                    <Monitor className="w-5 h-5 text-[#999]" />
                    <span className="font-body text-sm text-[#999]">No video link yet</span>
                  </div>
                )}

                {/* Reviews Display for completed sessions */}
                {session.status === 'completed' && reviews && (
                  <ReviewsDisplay reviews={reviews} />
                )}

                {/* Actions - Scheduled (Pending Acceptance) */}
                {session.status === 'scheduled' && (
                  <div className="mt-4 pt-4 border-t-[2px] border-dashed border-[#1a1a2e]">
                    {/* Learner sees Accept/Decline buttons */}
                    {isLearner && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 bg-[#FFF8F0] p-3 border-[2px] border-dashed border-[#FFE600]">
                          <Hourglass className="w-4 h-4 text-[#FFE600]" />
                          <span className="font-label font-bold text-xs text-[#999] uppercase tracking-wider">
                            {session.teacher?.name || 'Someone'} wants to swap skills with u!
                          </span>
                        </div>
                        <div className="flex gap-3 flex-wrap">
                          <button
                            onClick={() => handleAcceptSession(session.id)}
                            disabled={acceptingId === session.id}
                            className="flex items-center justify-center gap-2 bg-[#B8FF00] text-[#1a1a2e] px-5 py-2.5 font-label font-bold text-xs uppercase tracking-wider border-2 border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all rounded-xl disabled:opacity-50"
                          >
                            <ThumbsUp className="w-4 h-4" />
                            {acceptingId === session.id ? 'Accepting...' : 'Accept'}
                          </button>
                          <button
                            onClick={() => handleDeclineSession(session.id)}
                            disabled={decliningId === session.id}
                            className="flex items-center justify-center gap-2 bg-red-100 text-red-600 px-5 py-2.5 font-label font-bold text-xs uppercase tracking-wider border-2 border-red-300 hover:bg-red-200 transition-all rounded-xl disabled:opacity-50"
                          >
                            <ThumbsDown className="w-4 h-4" />
                            {decliningId === session.id ? 'Declining...' : 'Decline'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Teacher sees waiting status + cancel */}
                    {isTeacher && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 bg-[#FFF8F0] p-3 border-[2px] border-dashed border-[#FFE600]">
                          <Hourglass className="w-4 h-4 text-[#FFE600] animate-pulse" />
                          <span className="font-label font-bold text-xs text-[#999] uppercase tracking-wider">
                            Waiting for {session.learner?.name || 'them'} to accept...
                          </span>
                        </div>
                        <div className="flex gap-3 flex-wrap">
                          <button
                            onClick={() => handleCancelSession(session.id)}
                            disabled={cancellingId === session.id}
                            className="flex items-center justify-center gap-2 bg-white text-[#FF2E97] px-5 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#FF2E97] hover:bg-[#FFF0F5] transition-all disabled:opacity-50"
                          >
                            <X className="w-4 h-4" />
                            {cancellingId === session.id ? 'Cancelling...' : 'Cancel Request'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Actions - Confirmed */}
                {session.status === 'confirmed' && (
                  <div className="mt-4 pt-4 border-t-[2px] border-dashed border-[#C8A2FF] flex gap-3 flex-wrap">
                    {/* Generate meet link */}
                    {!session.meetLink && (
                      <button
                        onClick={() => handleGenerateMeet(session.id)}
                        disabled={generatingMeet === session.id}
                        className="flex items-center justify-center gap-2 bg-[#1a1a2e] text-white px-5 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[3px_3px_0px_#00D4FF] hover:shadow-[1px_1px_0px_#00D4FF] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50"
                      >
                        <Monitor className="w-4 h-4" />
                        {generatingMeet === session.id ? 'Generating...' : 'Generate Meet Link'}
                      </button>
                    )}
                    {/* Join session button */}
                    {session.meetLink && (
                      <a
                        href={session.meetLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 bg-[#00D4FF] text-white px-5 py-2.5 font-label font-bold text-xs uppercase tracking-wider border-2 border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all rounded-xl"
                      >
                        <Video className="w-4 h-4" />
                        Join Session
                      </a>
                    )}
                    {/* Complete button - only after session time passed */}
                    {sessionTimePassed && (
                      <button
                        onClick={() => handleCompleteSession(session.id)}
                        className="flex items-center justify-center gap-2 bg-[#B8FF00] text-[#1a1a2e] px-5 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[3px_3px_0px_#1a1a2e] hover:shadow-[1px_1px_0px_#1a1a2e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
                      >
                        <Check className="w-4 h-4" />
                        Complete Session
                      </button>
                    )}
                    {/* Cancel button */}
                    <button
                      onClick={() => handleCancelSession(session.id)}
                      disabled={cancellingId === session.id}
                      className="flex items-center justify-center gap-2 bg-white text-[#FF2E97] px-5 py-2 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#FF2E97] hover:bg-[#FFF0F5] transition-all disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                      {cancellingId === session.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  </div>
                )}

                {/* Leave Review button for completed sessions */}
                {session.status === 'completed' && !userAlreadyReviewed && (
                  <div className="mt-4 pt-4 border-t-[2px] border-dashed border-[#1a1a2e]">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setReviewModalSession(session)}
                      className="flex items-center justify-center gap-2 bg-[#FFE600] text-[#1a1a2e] px-5 py-2.5 font-label font-bold text-xs uppercase tracking-wider border-[2px] border-[#1a1a2e] shadow-[3px_3px_0px_#FF2E97] hover:shadow-[1px_1px_0px_#FF2E97] hover:translate-x-[2px] hover:translate-y-[2px] transition-all w-full"
                    >
                      <Star className="w-4 h-4" />
                      Leave a Review
                      <MessageSquare className="w-4 h-4" />
                    </motion.button>
                  </div>
                )}

                {/* Already reviewed indicator */}
                {session.status === 'completed' && userAlreadyReviewed && (
                  <div className="mt-4 pt-4 border-t-[2px] border-dashed border-[#B8FF00] text-center">
                    <span className="font-label font-bold text-xs text-[#B8FF00] uppercase tracking-wider flex items-center justify-center gap-1">
                      <Check className="w-4 h-4" />
                      u already reviewed this sesh!
                    </span>
                  </div>
                )}

                {/* Cancelled indicator */}
                {session.status === 'cancelled' && (
                  <div className="mt-4 pt-4 border-t-[2px] border-dashed border-[#FF2E97] text-center">
                    <span className="font-label font-bold text-xs text-[#FF2E97] uppercase tracking-wider">This session was cancelled</span>
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
