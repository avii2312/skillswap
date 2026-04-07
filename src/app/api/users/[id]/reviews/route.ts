import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET - Fetch reviews received by a specific user
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params

    const reviews = await db.sessionReview.findMany({
      where: { revieweeId: userId },
      include: {
        reviewer: true,
      },
    })

    // Calculate average rating
    const avgOverall = reviews.length > 0
      ? reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length
      : 0

    return NextResponse.json({
      reviews,
      statistics: {
        averageRating: Math.round(avgOverall * 10) / 10,
        totalReviews: reviews.length,
      },
    })
  } catch (error) {
    console.error('Error fetching user reviews:', error)
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    )
  }
}
