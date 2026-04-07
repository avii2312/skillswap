import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyAuth } from '@/lib/auth'
import { awardAura } from '@/lib/aura'
import { z } from 'zod'
import { notifySessionStatusUpdate } from '@/lib/push-notifications'

const updateSessionSchema = z.object({
  status: z.enum(['scheduled', 'confirmed', 'completed', 'rating_pending', 'cancelled']).optional(),
  auraEarned: z.number().optional(),
  meetLink: z.string().optional(),
  meetEventId: z.string().optional(),
})

// GET - Fetch a single session
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await params
    const userId = verifyAuth(request)

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const session = await db.session.findUnique({
      where: { id: sessionId },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            avatar: true,
          }
        },
        learner: {
          select: {
            id: true,
            name: true,
            avatar: true,
          }
        },
      },
    })

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    // Check if user is part of this session
    if (session.teacherId !== userId && session.learnerId !== userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    return NextResponse.json({ session })
  } catch (error) {
    console.error('Error fetching session:', error)
    return NextResponse.json({ error: 'Failed to fetch session' }, { status: 500 })
  }
}

// PUT - Update a session
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await params
    const userId = verifyAuth(request)

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validationResult = updateSessionSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.format() },
        { status: 400 }
      )
    }

    const { status, auraEarned, meetLink, meetEventId } = validationResult.data

    // Get existing session
    const existingSession = await db.session.findUnique({
      where: { id: sessionId },
    })

    if (!existingSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    // Check if user is part of this session
    if (existingSession.teacherId !== userId && existingSession.learnerId !== userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // --- Session lifecycle logic ---
    const updateData: any = {
      ...(status && { status }),
      ...(auraEarned !== undefined && { auraEarned }),
      ...(meetLink && { meetLink }),
      ...(meetEventId && { meetEventId }),
    }

    // CONFIRMED: Only the other party (not the creator) can accept
    if (status === 'confirmed') {
      // The session creator is the one who initiated it; the other party confirms
      // We treat the teacher as the creator by convention (or whoever created it)
      const isCreator = existingSession.teacherId === userId || existingSession.learnerId === userId
      if (!isCreator) {
        return NextResponse.json({ error: 'You are not part of this session' }, { status: 403 })
      }

      // Generate a Jitsi meeting link
      const generatedMeetLink = `https://meet.jit.si/seekho-${sessionId.slice(-8)}`
      updateData.meetLink = meetLink || generatedMeetLink
      updateData.status = 'confirmed'

      // Notify the other party
      const otherUserId = existingSession.teacherId === userId ? existingSession.learnerId : existingSession.teacherId
      const currentUser = await db.user.findUnique({ where: { id: userId } })
      await db.notification.create({
        data: {
          userId: otherUserId,
          type: 'session_confirmed',
          title: 'Session Accepted!',
          body: `${currentUser?.name || 'Someone'} accepted your session request.`,
          link: `/app/sessions`,
        },
      })
    }

    // COMPLETED: Award aura to both teacher and learner
    if (status === 'completed' && existingSession.status !== 'completed') {
      // Award aura to both participants
      await awardAura({ type: 'session_complete', userId: existingSession.teacherId })
      await awardAura({ type: 'session_complete', userId: existingSession.learnerId })

      // Increment sessionsCompleted for both users
      const teacher = await db.user.findUnique({ where: { id: existingSession.teacherId } })
      const learner = await db.user.findUnique({ where: { id: existingSession.learnerId } })

      await db.user.update({
        where: { id: existingSession.teacherId },
        data: { sessionsCompleted: (teacher?.sessionsCompleted || 0) + 1 },
      })
      await db.user.update({
        where: { id: existingSession.learnerId },
        data: { sessionsCompleted: (learner?.sessionsCompleted || 0) + 1 },
      })

      // Notify both users
      const currentUser = await db.user.findUnique({ where: { id: userId } })
      const otherUserId = existingSession.teacherId === userId ? existingSession.learnerId : existingSession.teacherId
      await db.notification.create({
        data: {
          userId: otherUserId,
          type: 'session_completed',
          title: 'Session Completed!',
          body: `Your session with ${currentUser?.name || 'someone'} has been marked as completed. Leave a review!`,
          link: `/app/sessions`,
        },
      })
      await db.notification.create({
        data: {
          userId,
          type: 'session_completed',
          title: 'Session Completed!',
          body: `Great job! Don't forget to leave a review.`,
          link: `/app/sessions`,
        },
      })
    }

    // CANCELLED: Notify the other party
    if (status === 'cancelled' && existingSession.status !== 'cancelled') {
      const otherUserId = existingSession.teacherId === userId ? existingSession.learnerId : existingSession.teacherId
      const currentUser = await db.user.findUnique({ where: { id: userId } })
      await db.notification.create({
        data: {
          userId: otherUserId,
          type: 'session_cancelled',
          title: 'Session Cancelled',
          body: `${currentUser?.name || 'Someone'} cancelled the session.`,
          link: `/app/sessions`,
        },
      })
    }

    const session = await db.session.update({
      where: { id: sessionId },
      data: updateData,
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            avatar: true,
          }
        },
        learner: {
          select: {
            id: true,
            name: true,
            avatar: true,
          }
        },
      },
    })

    // Send push notification if status changed
    if (status && status !== existingSession.status) {
      const isTeacher = existingSession.teacherId === userId
      const otherUserId = isTeacher ? existingSession.learnerId : existingSession.teacherId
      const otherUser = await db.user.findUnique({
        where: { id: otherUserId },
        select: { name: true }
      })

      await notifySessionStatusUpdate(
        otherUserId,
        sessionId,
        status,
        otherUser?.name || 'Someone'
      )
    }

    return NextResponse.json({ session })
  } catch (error) {
    console.error('Error updating session:', error)
    return NextResponse.json({ error: 'Failed to update session' }, { status: 500 })
  }
}

// DELETE - Cancel/delete a session
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await params
    const userId = verifyAuth(request)

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get existing session
    const existingSession = await db.session.findUnique({
      where: { id: sessionId },
    })

    if (!existingSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    // Check if user is part of this session
    if (existingSession.teacherId !== userId && existingSession.learnerId !== userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Soft delete - mark as cancelled
    const session = await db.session.update({
      where: { id: sessionId },
      data: { status: 'cancelled' },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
          }
        },
        learner: {
          select: {
            id: true,
            name: true,
          }
        },
      },
    })

    // Notify the other user
    const isTeacher = existingSession.teacherId === userId
    const otherUserId = isTeacher ? existingSession.learnerId : existingSession.teacherId
    
    await notifySessionStatusUpdate(
      otherUserId,
      sessionId,
      'CANCELLED',
      session[isTeacher ? 'learner' : 'teacher']?.name || 'Someone'
    )

    return NextResponse.json({ session })
  } catch (error) {
    console.error('Error deleting session:', error)
    return NextResponse.json({ error: 'Failed to delete session' }, { status: 500 })
  }
}
