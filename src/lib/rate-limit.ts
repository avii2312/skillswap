/**
 * Rate limiter with file-based persistence for single-server deployments.
 * Falls back to in-memory if file I/O fails.
 * For production multi-instance: use Redis instead.
 */

import fs from 'fs'
import path from 'path'

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

type RateLimitStore = Record<string, RateLimitEntry>

const STORE_PATH = path.join(process.cwd(), '.rate-limit-store.json')

// In-memory cache of the store
let storeCache: RateLimitStore = {}
let storeDirty = false

// Load persisted store on startup
function loadStore(): RateLimitStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const data = fs.readFileSync(STORE_PATH, 'utf-8')
      return JSON.parse(data)
    }
  } catch {
    // Corrupted or inaccessible file — start fresh
  }
  return {}
}

// Persist store to disk (debounced)
function persistStore() {
  storeDirty = true
}

// Initialize store from disk
storeCache = loadStore()

// Flush dirty store to disk every 10 seconds
setInterval(() => {
  if (storeDirty) {
    try {
      fs.writeFileSync(STORE_PATH, JSON.stringify(storeCache), 'utf-8')
      storeDirty = false
    } catch {
      // File I/O failed — continue with in-memory only
    }
  }
}, 10000)

// Clean up expired entries every 60 seconds
setInterval(() => {
  const now = Date.now()
  let cleaned = false
  for (const key of Object.keys(storeCache)) {
    if (now > storeCache[key].resetTime) {
      delete storeCache[key]
      cleaned = true
    }
  }
  if (cleaned) persistStore()
}, 60000)

/**
 * Check if request exceeds rate limit
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig = { windowMs: 60000, maxRequests: 100 }
): { isRateLimited: boolean; remaining: number; resetTime: number } {
  const now = Date.now()
  const key = `ratelimit:${identifier}`

  let entry = storeCache[key]

  if (!entry || now > entry.resetTime) {
    entry = {
      count: 0,
      resetTime: now + config.windowMs,
    }
    storeCache[key] = entry
  }

  entry.count++
  persistStore()

  const remaining = Math.max(0, config.maxRequests - entry.count)
  const isRateLimited = entry.count > config.maxRequests

  return {
    isRateLimited,
    remaining,
    resetTime: entry.resetTime,
  }
}

/**
 * Get rate limit identifier from request
 */
export function getRateLimitIdentifier(request: Request): string {
  const authHeader = request.headers.get('Authorization')
  if (authHeader) {
    return `user:${authHeader.substring(0, 50)}`
  }

  const forwarded = request.headers.get('x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0] : 'unknown'
  return `ip:${ip}`
}

/**
 * Rate limit configurations for different endpoints
 */
export const RATE_LIMITS = {
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,
  },
  write: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30,
  },
  read: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
  },
  passwordReset: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 3,
  },
} as const
