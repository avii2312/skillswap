import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const userId = verifyAuth(request);

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const now = new Date();

    await db.user.update({
      where: { id: userId },
      data: { acceptedTermsAt: now },
    });

    return NextResponse.json({ success: true, acceptedTermsAt: now.toISOString() });

  } catch (error) {
    console.error('Accept terms error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
