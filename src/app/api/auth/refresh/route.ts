import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  verifyRefreshToken,
  generateAccessToken,
  generateRefreshToken,
  getRefreshTokenExpiry,
} from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Read refresh token from httpOnly cookie first, fall back to request body (for mobile clients)
    let refreshToken = request.cookies.get('refreshToken')?.value;

    if (!refreshToken) {
      const body = await request.json().catch(() => ({}));
      refreshToken = body.refreshToken;
    }

    if (!refreshToken) {
      return NextResponse.json(
        { error: 'Refresh token is required', code: 'AUTH_REQUIRED' },
        { status: 400 }
      );
    }

    // Verify refresh token JWT
    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid or expired refresh token', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // Check if token exists in database
    const storedToken = await db.refreshToken.findFirst({
      where: { token: refreshToken, userId: payload.userId },
    });

    if (!storedToken) {
      return NextResponse.json(
        { error: 'Refresh token not found', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    if (storedToken.expiresAt < new Date()) {
      // Delete expired token
      await db.refreshToken.delete({
        where: { id: storedToken.id },
      });
      return NextResponse.json(
        { error: 'Refresh token has expired', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // Delete old refresh token (token rotation)
    await db.refreshToken.delete({
      where: { id: storedToken.id },
    });

    // Generate new tokens
    const newAccessToken = generateAccessToken(storedToken.userId);
    const newRefreshToken = generateRefreshToken(storedToken.userId);

    // Store new refresh token in database
    await db.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId: storedToken.userId,
        expiresAt: getRefreshTokenExpiry(),
      },
    });

    const response = NextResponse.json({
      accessToken: newAccessToken,
    });

    // Set new refresh token as httpOnly cookie
    response.cookies.set('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;

  } catch (error) {
    console.error('Token refresh error:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
