import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyAuth } from '@/lib/auth'
import { awardAura } from '@/lib/aura'
import { z } from 'zod'

// Zod validation schema for creating a review
const createReviewSchema = z.object({
  revieweeId: z.string(),
  rating: z.number().min(1, 'Rating must be at least 1').max(5, 'Rating cannot exceed 5'),
  reviewText: z.string().optional(),
})

// GET - Fetch reviews for a specific session
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await params

    const reviews = await db.sessionReview.findMany({
      where: { sessionId },
      include: {
        reviewer: true,
        reviewee: true,
      },
    })

    // Calculate average rating for this session
    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0

    return NextResponse.json({
      reviews,
      averageRating: avgRating,
      totalReviews: reviews.length,
    })
  } catch (error) {
    console.error('Error fetching session reviews:', error)
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    )
  }
}

// POST - Create a new review for a session
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = verifyAuth(request)
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()

    // Validate input with Zod
    const validationResult = createReviewSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.format() },
        { status: 400 }
      )
    }

    const { id: sessionId } = await params
    const { revieweeId, rating, reviewText } = validationResult.data

    // Prevent self-review
    if (userId === revieweeId) {
      return NextResponse.json(
        { error: 'You cannot rate yourself' },
        { status: 400 }
      )
    }

    // Check if session exists and is completed
    const session = await db.session.findUnique({
      where: { id: sessionId },
    })

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      )
    }

    if (session.status !== 'completed') {
      return NextResponse.json(
        { error: 'Session must be completed before leaving a review' },
        { status: 400 }
      )
    }

    // Check if user was part of this session
    if (session.teacherId !== userId && session.learnerId !== userId) {
      return NextResponse.json(
        { error: 'You were not part of this session' },
        { status: 403 }
      )
    }

    // Check if user already reviewed this session
    const existingReview = await db.sessionReview.findUnique({
      where: {
        sessionId_reviewerId: {
          sessionId,
          reviewerId: userId,
        },
      },
    })

    if (existingReview) {
      return NextResponse.json(
        { error: 'You have already reviewed this session' },
        { status: 409 }
      )
    }

    // Create the review
    const review = await db.sessionReview.create({
      data: {
        sessionId,
        reviewerId: userId,
        revieweeId,
        rating,
        comment: reviewText || null,
      },
    })

    // Award aura for giving a review (anti-farming checked inside awardAura)
    await awardAura({ type: 'review_given', userId })

    // Bonus aura for the reviewee if they received a 5-star review
    if (rating === 5) {
      await awardAura({ type: 'review_received', userId: revieweeId })
    }

    // Notify the reviewee about the new review
    const reviewer = await db.user.findUnique({ where: { id: userId } })
    await db.notification.create({
      data: {
        userId: revieweeId,
        type: 'review_received',
        title: 'New Review',
        body: `${reviewer?.name || 'Someone'} left you a ${rating}-star review!`,
        link: `/app/sessions`,
      },
    })

    return NextResponse.json(review, { status: 201 })
  } catch (error) {
    console.error('Error creating session review:', error)
    return NextResponse.json(
      { error: 'Failed to create review' },
      { status: 500 }
    )
  }
}
