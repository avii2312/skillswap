import { NextResponse } from 'next/server';

// Error codes used throughout the application
export type ErrorCode =
  | 'AUTH_REQUIRED'
  | 'INVALID_CREDENTIALS'
  | 'TOKEN_EXPIRED'
  | 'PASSWORD_MISMATCH'
  | 'VALIDATION_FAILED'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'INSUFFICIENT_AURA'
  | 'AURA_COOLDOWN'
  | 'DAILY_CAP_REACHED'
  | 'SESSION_NOT_COMPLETED'
  | 'DUPLICATE_ENTRY'
  | 'FORBIDDEN'
  | 'SELF_ACTION'
  | 'INTERNAL_ERROR';

/**
 * Structured application error with status code, error code, and optional details.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: ErrorCode;
  public readonly details?: any;

  constructor(
    message: string,
    statusCode: number,
    errorCode: ErrorCode,
    details?: any
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
  }
}

/**
 * Convert any error into a consistent NextResponse.
 * Returns JSON body: { error: string, code: string, details?: any }
 */
export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    const body: { error: string; code: string; details?: any } = {
      error: error.message,
      code: error.errorCode,
    };
    if (error.details !== undefined) {
      body.details = error.details;
    }
    return NextResponse.json(body, { status: error.statusCode });
  }

  // Generic Error
  if (error instanceof Error) {
    console.error('Unhandled error:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' as ErrorCode },
      { status: 500 }
    );
  }

  // Unknown
  console.error('Unknown error:', error);
  return NextResponse.json(
    { error: 'Internal server error', code: 'INTERNAL_ERROR' as ErrorCode },
    { status: 500 }
  );
}

// ---------------------------------------------------------------------------
// Factory functions
// ---------------------------------------------------------------------------

export function unauthorizedError(message = 'Authentication required'): AppError {
  return new AppError(message, 401, 'AUTH_REQUIRED');
}

export function notFoundError(resource = 'Resource'): AppError {
  return new AppError(`${resource} not found`, 404, 'NOT_FOUND');
}

export function validationError(details?: any): AppError {
  return new AppError('Validation failed', 400, 'VALIDATION_FAILED', details);
}

export function rateLimitError(message = 'Too many requests. Please try again later.'): AppError {
  return new AppError(message, 429, 'RATE_LIMITED');
}

export function forbiddenError(message = 'You do not have permission to perform this action'): AppError {
  return new AppError(message, 403, 'FORBIDDEN');
}

export function duplicateError(resource = 'Resource'): AppError {
  return new AppError(`${resource} already exists`, 409, 'DUPLICATE_ENTRY');
}

export function insufficientAuraError(message = 'Insufficient aura points'): AppError {
  return new AppError(message, 400, 'INSUFFICIENT_AURA');
}

export function internalError(message = 'Internal server error'): AppError {
  return new AppError(message, 500, 'INTERNAL_ERROR');
}

export function invalidCredentialsError(message = 'Invalid email or password'): AppError {
  return new AppError(message, 401, 'INVALID_CREDENTIALS');
}

export function tokenExpiredError(message = 'Token has expired'): AppError {
  return new AppError(message, 401, 'TOKEN_EXPIRED');
}

export function passwordMismatchError(message = 'Current password is incorrect'): AppError {
  return new AppError(message, 400, 'PASSWORD_MISMATCH');
}

export function auraCooldownError(message = 'Aura action on cooldown'): AppError {
  return new AppError(message, 429, 'AURA_COOLDOWN');
}

export function dailyCapError(message = 'Daily aura cap reached'): AppError {
  return new AppError(message, 429, 'DAILY_CAP_REACHED');
}

export function sessionNotCompletedError(message = 'Session must be completed first'): AppError {
  return new AppError(message, 400, 'SESSION_NOT_COMPLETED');
}

export function selfActionError(message = 'Cannot perform this action on yourself'): AppError {
  return new AppError(message, 403, 'SELF_ACTION');
}
