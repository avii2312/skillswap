import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';

// Security: Environment variables must be set in production
const getRequiredEnv = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Required environment variable ${key} is not set`);
  }
  return value;
};

// JWT secrets - must be set via environment variables
const ACCESS_TOKEN_SECRET = getRequiredEnv('JWT_ACCESS_SECRET');
const REFRESH_TOKEN_SECRET = getRequiredEnv('JWT_REFRESH_SECRET');

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

export interface JWTPayload {
  userId: string;
  iat?: number;
  exp?: number;
}

// Generate access token (short-lived)
export function generateAccessToken(userId: string): string {
  if (!ACCESS_TOKEN_SECRET) {
    throw new Error('ACCESS_TOKEN_SECRET not configured');
  }
  return jwt.sign({ userId }, ACCESS_TOKEN_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

// Generate refresh token (long-lived)
export function generateRefreshToken(userId: string): string {
  if (!REFRESH_TOKEN_SECRET) {
    throw new Error('REFRESH_TOKEN_SECRET not configured');
  }
  return jwt.sign({ userId }, REFRESH_TOKEN_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });
}

// Verify access token
export function verifyAccessToken(token: string): JWTPayload | null {
  if (!ACCESS_TOKEN_SECRET) {
    console.error('Cannot verify token: ACCESS_TOKEN_SECRET not configured');
    return null;
  }
  try {
    return jwt.verify(token, ACCESS_TOKEN_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

// Verify refresh token
export function verifyRefreshToken(token: string): JWTPayload | null {
  if (!REFRESH_TOKEN_SECRET) {
    console.error('Cannot verify token: REFRESH_TOKEN_SECRET not configured');
    return null;
  }
  try {
    return jwt.verify(token, REFRESH_TOKEN_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

// Hash password
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// Verify password
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Extract token from Authorization header
export function extractBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}

// Verify auth and get user ID from request
export function verifyAuth(request: NextRequest): string | null {
  const token = extractBearerToken(request);
  if (!token) {
    return null;
  }
  const payload = verifyAccessToken(token);
  return payload?.userId || null;
}

// Calculate token expiration date
export function getRefreshTokenExpiry(): Date {
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
}
