import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyAuth } from '@/lib/auth'
import { NextRequest } from 'next/server'

// GET - Fetch rewards, or claimed reward IDs if ?mine=true
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const mine = searchParams.get('mine')

    if (mine === 'true') {
      const userId = verifyAuth(request)
      if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const claims = await db.rewardClaim.findMany({ where: { userId } })
      return NextResponse.json({ claimedRewardIds: claims.map((c: any) => c.rewardId) })
    }

    const rewards = await db.reward.findMany({
      where: { available: true },
      orderBy: { cost: 'asc' }
    })

    return NextResponse.json(rewards)
  } catch (error) {
    console.error('Error fetching rewards:', error)
    return NextResponse.json({ error: 'Failed to fetch rewards' }, { status: 500 })
  }
}

// POST - Claim a reward
export async function POST(request: NextRequest) {
  try {
    // SECURITY: Get userId from auth token, not from request body
    const userId = verifyAuth(request)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { rewardId } = body

    // Validate input
    if (!rewardId) {
      return NextResponse.json(
        { error: 'Missing required field: rewardId is required' },
        { status: 400 }
      )
    }

    // Get the reward
    const reward = await db.reward.findUnique({
      where: { id: rewardId }
    })

    if (!reward) {
      return NextResponse.json({ error: 'Reward not found' }, { status: 404 })
    }

    if (!reward.available) {
      return NextResponse.json({ error: 'This reward is no longer available' }, { status: 400 })
    }

    // Get the user
    const user = await db.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if user has enough aura
    if (user.auraPoints < reward.cost) {
      return NextResponse.json({ error: 'Not enough aura points', code: 'INSUFFICIENT_AURA' }, { status: 400 })
    }

    // Check if user already claimed this reward
    const existingClaim = await db.rewardClaim.findFirst({
      where: {
        userId,
        rewardId
      }
    })

    if (existingClaim) {
      return NextResponse.json(
        { error: 'You have already claimed this reward' },
        { status: 400 }
      )
    }

    // Create the claim and update user aura in transaction
    await db.$transaction([
      db.rewardClaim.create({
        data: {
          userId,
          rewardId
        }
      }),
      db.user.update({
        where: { id: userId },
        data: {
          auraPoints: user.auraPoints - reward.cost
        }
      })
    ])

    return NextResponse.json({ success: true, reward })
  } catch (error) {
    console.error('Error claiming reward:', error)
    return NextResponse.json({ error: 'Failed to claim reward' }, { status: 500 })
  }
}
