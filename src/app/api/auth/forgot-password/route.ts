import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { checkRateLimit, getRateLimitIdentifier, RATE_LIMITS } from '@/lib/rate-limit';
import { z } from 'zod';
import crypto from 'crypto';

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email format'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters'),
});

/**
 * POST /api/auth/forgot-password
 * Generate a password reset token and (in production) send it via email.
 * For now, returns the token in the response for dev/testing.
 */
export async function POST(request: NextRequest) {
  try {
    const identifier = getRateLimitIdentifier(request);
    const rateLimit = checkRateLimit(`pwd-reset:${identifier}`, RATE_LIMITS.passwordReset);

    if (rateLimit.isRateLimited) {
      return NextResponse.json(
        { error: 'Too many reset attempts. Please try again later.', code: 'RATE_LIMITED' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const validationResult = forgotPasswordSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', code: 'VALIDATION_FAILED', details: validationResult.error.format() },
        { status: 400 }
      );
    }

    const { email } = validationResult.data;

    const user = await db.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json({
        message: 'If an account with that email exists, a reset link has been sent.',
      });
    }

    // Generate a random reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store token on user record
    await db.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpiry: resetExpiry,
      },
    });

    // TODO: Send email with reset link in production
    // await sendPasswordResetEmail(email, resetToken);

    const response: Record<string, string> = {
      message: 'If an account with that email exists, a reset link has been sent.',
    };

    // In development, include the token for testing
    if (process.env.NODE_ENV !== 'production') {
      response.resetToken = resetToken;
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/auth/forgot-password
 * Reset password using the token
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const validationResult = resetPasswordSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', code: 'VALIDATION_FAILED', details: validationResult.error.format() },
        { status: 400 }
      );
    }

    const { token, newPassword } = validationResult.data;

    // Find user with this reset token
    const user = await db.user.findFirst({
      where: { resetToken: token },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid or expired reset token', code: 'AUTH_REQUIRED' },
        { status: 400 }
      );
    }

    // Check token expiry
    if (user.resetTokenExpiry && new Date(user.resetTokenExpiry) < new Date()) {
      // Clear expired token
      await db.user.update({
        where: { id: user.id },
        data: { resetToken: null, resetTokenExpiry: null },
      });
      return NextResponse.json(
        { error: 'Reset token has expired. Please request a new one.', code: 'TOKEN_EXPIRED' },
        { status: 400 }
      );
    }

    // Hash new password and update
    const hashedPassword = await hashPassword(newPassword);
    await db.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    // Invalidate all existing sessions
    await db.refreshToken.deleteMany({
      where: { userId: user.id },
    });

    return NextResponse.json({
      message: 'Password reset successfully. Please log in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
