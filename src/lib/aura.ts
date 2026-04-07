import { db } from '@/lib/db'

// Aura anti-farming configuration
const AURA_CONFIG = {
  // Daily caps
  DAILY_SESSION_CAP: 300,      // Max aura from sessions per day
  DAILY_REVIEW_CAP: 100,       // Max aura from reviews per day
  DAILY_STREAK_CAP: 50,        // Max aura from streaks per day

  // Per-action amounts
  SESSION_COMPLETE: 50,        // Aura for completing a session
  REVIEW_GIVEN: 10,            // Aura for leaving a review
  REVIEW_RECEIVED_5STAR: 25,   // Bonus aura for receiving a 5-star review
  STREAK_BONUS: 10,            // Aura per day of streak

  // Cooldowns (ms)
  SESSION_COOLDOWN: 30 * 60 * 1000,  // 30 min between session completions
  REVIEW_COOLDOWN: 5 * 60 * 1000,    // 5 min between reviews

  // Decay
  DECAY_DAYS_INACTIVE: 14,    // Start decay after 14 days inactive
  DECAY_RATE: 0.02,           // Lose 2% of aura per day after threshold
  DECAY_FLOOR: 50,            // Never decay below this amount
}

interface AuraAction {
  type: 'session_complete' | 'review_given' | 'review_received' | 'streak_bonus'
  userId: string
  amount?: number
}

interface AuraResult {
  granted: boolean
  amount: number
  reason?: string
  newTotal?: number
}

/**
 * Get the total aura earned by a user today for a given category.
 */
async function getDailyAuraEarned(userId: string, type: string): Promise<number> {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Use sessions table for session-based aura
  if (type === 'session_complete') {
    const sessions = await db.session.findMany({
      where: {
        OR: [{ teacherId: userId }, { learnerId: userId }],
        status: 'completed',
      },
    })
    // Count sessions completed today
    const todaySessions = sessions.filter((s: any) => {
      const sessionDate = new Date(s.updatedAt || s.date)
      return sessionDate >= today
    })
    return todaySessions.reduce((sum: number, s: any) => sum + (s.auraEarned || 0), 0)
  }

  // For reviews, count review aura earned today
  if (type === 'review_given') {
    const reviews = await db.sessionReview.findMany({
      where: { reviewerId: userId },
    })
    const todayReviews = reviews.filter((r: any) => {
      const reviewDate = new Date(r.createdAt)
      return reviewDate >= today
    })
    return todayReviews.length * AURA_CONFIG.REVIEW_GIVEN
  }

  return 0
}

/**
 * Check if a user can earn aura for a given action, applying anti-farming rules.
 */
export async function canEarnAura(action: AuraAction): Promise<AuraResult> {
  const { type, userId, amount } = action

  // Determine the cap and base amount
  let cap: number
  let baseAmount: number

  switch (type) {
    case 'session_complete':
      cap = AURA_CONFIG.DAILY_SESSION_CAP
      baseAmount = amount ?? AURA_CONFIG.SESSION_COMPLETE
      break
    case 'review_given':
      cap = AURA_CONFIG.DAILY_REVIEW_CAP
      baseAmount = amount ?? AURA_CONFIG.REVIEW_GIVEN
      break
    case 'review_received':
      cap = AURA_CONFIG.DAILY_REVIEW_CAP
      baseAmount = amount ?? AURA_CONFIG.REVIEW_RECEIVED_5STAR
      break
    case 'streak_bonus':
      cap = AURA_CONFIG.DAILY_STREAK_CAP
      baseAmount = amount ?? AURA_CONFIG.STREAK_BONUS
      break
    default:
      return { granted: false, amount: 0, reason: 'Unknown action type' }
  }

  // Check daily cap
  const earnedToday = await getDailyAuraEarned(userId, type)
  if (earnedToday >= cap) {
    return {
      granted: false,
      amount: 0,
      reason: `Daily aura cap reached (${cap}). Come back tomorrow!`,
    }
  }

  // Clamp to remaining daily allowance
  const remaining = cap - earnedToday
  const grantedAmount = Math.min(baseAmount, remaining)

  return {
    granted: true,
    amount: grantedAmount,
  }
}

/**
 * Award aura to a user after passing anti-farming checks.
 */
export async function awardAura(action: AuraAction): Promise<AuraResult> {
  const check = await canEarnAura(action)
  if (!check.granted) return check

  const user = await db.user.findUnique({ where: { id: action.userId } })
  if (!user) return { granted: false, amount: 0, reason: 'User not found' }

  const newTotal = (user.auraPoints || 0) + check.amount

  await db.user.update({
    where: { id: action.userId },
    data: { auraPoints: newTotal },
  })

  return {
    granted: true,
    amount: check.amount,
    newTotal,
  }
}

/**
 * Apply aura decay for inactive users.
 * Should be called periodically (e.g. daily cron job).
 */
export async function applyAuraDecay(): Promise<{ decayed: number }> {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - AURA_CONFIG.DECAY_DAYS_INACTIVE)

  // Find users who haven't been seen since the cutoff
  // and have aura above the floor
  const users = await db.user.findMany({
    where: {
      lastSeenAt: { lt: cutoff },
    },
  })

  let decayedCount = 0
  for (const user of users) {
    if ((user.auraPoints || 0) <= AURA_CONFIG.DECAY_FLOOR) continue

    const decayAmount = Math.floor((user.auraPoints || 0) * AURA_CONFIG.DECAY_RATE)
    const newPoints = Math.max(AURA_CONFIG.DECAY_FLOOR, (user.auraPoints || 0) - decayAmount)

    await db.user.update({
      where: { id: user.id },
      data: { auraPoints: newPoints },
    })
    decayedCount++
  }

  return { decayed: decayedCount }
}

export { AURA_CONFIG }
