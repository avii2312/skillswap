import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const userId = verifyAuth(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        bio: true,
        auraPoints: true,
        sessionsCompleted: true,
        dayStreak: true,
        city: true,
        country: true,
        latitude: true,
        longitude: true,
        isOnline: true,
        lastSeenAt: true,
        acceptedTermsAt: true,
        createdAt: true,
        updatedAt: true,
        teachSkills: {
          include: { skill: true },
        },
        learnSkills: {
          include: { skill: true },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Aura decay for inactive users (check on login)
    if (user.lastSeenAt) {
      const daysSinceLastSeen = Math.floor((Date.now() - new Date(user.lastSeenAt).getTime()) / (1000 * 60 * 60 * 24));
      if (daysSinceLastSeen > 14 && user.auraPoints > 50) {
        const decayRate = 0.02;
        const decayAmount = Math.floor(user.auraPoints * decayRate);
        const newPoints = Math.max(50, user.auraPoints - decayAmount);
        if (newPoints < user.auraPoints) {
          await db.user.update({ where: { id: userId }, data: { auraPoints: newPoints } });
          user.auraPoints = newPoints;
        }
      }
    }

    // Update last seen
    await db.user.update({
      where: { id: userId },
      data: { lastSeenAt: new Date() },
    });

    // Streak tracking
    const today = new Date().toISOString().slice(0, 10);
    const lastStreak = user.lastStreakDate ? new Date(user.lastStreakDate).toISOString().slice(0, 10) : null;

    if (lastStreak !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const newStreak = lastStreak === yesterday ? (user.dayStreak || 0) + 1 : 1;

      await db.user.update({
        where: { id: userId },
        data: { dayStreak: newStreak, lastStreakDate: new Date() },
      });

      // Award streak bonus for consecutive days
      if (newStreak > 1) {
        const { awardAura } = await import('@/lib/aura');
        await awardAura({ type: 'streak_bonus', userId });
      }

      user.dayStreak = newStreak;
    }

    return NextResponse.json({ user });

  } catch (error) {
    console.error('Get current user error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
