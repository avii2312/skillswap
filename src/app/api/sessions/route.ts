import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyAuth } from '@/lib/auth'
import { z } from 'zod'
import { notifySessionStatusUpdate, notifyNewMatch } from '@/lib/push-notifications'

// Zod validation schemas
const createSessionSchema = z.object({
  skillTaught: z.string(),
  skillLearned: z.string(),
  date: z.string().transform((str) => new Date(str)),
  duration: z.number().min(15, 'Duration must be at least 15 minutes'),
  teacherId: z.string(),
  learnerId: z.string(),
})

const updateSessionSchema = z.object({
  id: z.string(),
  status: z.enum(['scheduled', 'confirmed', 'completed', 'rating_pending', 'cancelled']).optional(),
  auraEarned: z.number().optional(),
  meetLink: z.string().url().optional(),
})

// GET - Fetch sessions for the authenticated user
export async function GET(request: NextRequest) {
  try {
    const userId = verifyAuth(request)

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const sessions = await db.session.findMany({
      where: {
        OR: [
          { teacherId: userId },
          { learnerId: userId }
        ]
      },
      include: {
        teacher: true,
        learner: true
      },
      orderBy: { date: 'desc' }
    })
    
    return NextResponse.json(sessions)
  } catch (error) {
    console.error('Error fetching sessions:', error)
    return NextResponse.json({ error: 'Failed to fetch sessions' }, { status: 500 })
  }
}

// POST - Create a new session
export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    // Validate input with Zod
    const validationResult = createSessionSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.format() },
        { status: 400 }
      )
    }
    
    const { skillTaught, skillLearned, date, duration, teacherId, learnerId } = validationResult.data

    const session = await db.session.create({
      data: {
        skillTaught,
        skillLearned,
        date,
        duration,
        teacherId,
        learnerId
      },
      include: {
        teacher: true,
        learner: true
      }
    })

    // Get teacher name for notification
    const teacher = await db.user.findUnique({
      where: { id: teacherId },
      select: { name: true }
    })

    // Notify the learner about the new session request
    await notifyNewMatch(learnerId, session.id, teacher?.name || 'Someone')

    return NextResponse.json(session, { status: 201 })
  } catch (error) {
    console.error('Error creating session:', error)
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })
  }
}

// PUT - Update session status
export async function PUT(request: Request) {
  try {
    const body = await request.json()
    
    // Validate input with Zod
    const validationResult = updateSessionSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.format() },
        { status: 400 }
      )
    }
    
    const { id, status, auraEarned, meetLink } = validationResult.data

    // Get existing session to check status change
    const existingSession = await db.session.findUnique({
      where: { id },
    })

    if (!existingSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    const session = await db.session.update({
      where: { id },
      data: {
        status,
        auraEarned,
        meetLink,
      },
      include: {
        teacher: true,
        learner: true
      }
    })

    // Send notification if status changed
    if (status && status !== existingSession.status) {
      const isTeacher = existingSession.teacherId === session.teacherId
      const otherUserId = isTeacher ? existingSession.learnerId : existingSession.teacherId
      const otherUser = await db.user.findUnique({
        where: { id: otherUserId },
        select: { name: true }
      })

      await notifySessionStatusUpdate(
        otherUserId,
        id,
        status,
        otherUser?.name || 'Someone'
      )
    }

    return NextResponse.json(session)
  } catch (error) {
    console.error('Error updating session:', error)
    return NextResponse.json({ error: 'Failed to update session' }, { status: 500 })
  }
}
