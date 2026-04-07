// Image upload validation utilities

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const MAX_AVATAR_SIZE = 2 * 1024 * 1024 // 2MB
const MAX_DIMENSION = 4096 // pixels

interface ValidationResult {
  valid: boolean
  error?: string
}

/**
 * Validate a base64-encoded image string.
 */
export function validateBase64Image(
  base64: string,
  options?: { maxSize?: number }
): ValidationResult {
  const maxSize = options?.maxSize ?? MAX_FILE_SIZE

  // Check if it's a data URI
  const match = base64.match(/^data:([^;]+);base64,(.+)$/)
  if (!match) {
    // Might be raw base64 — check size only
    const sizeBytes = Math.ceil(base64.length * 0.75)
    if (sizeBytes > maxSize) {
      return { valid: false, error: `Image exceeds maximum size of ${Math.round(maxSize / 1024 / 1024)}MB` }
    }
    return { valid: true }
  }

  const mimeType = match[1]
  const data = match[2]

  // Validate MIME type
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    return {
      valid: false,
      error: `Invalid image format: ${mimeType}. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}`,
    }
  }

  // Validate size
  const sizeBytes = Math.ceil(data.length * 0.75)
  if (sizeBytes > maxSize) {
    return {
      valid: false,
      error: `Image exceeds maximum size of ${Math.round(maxSize / 1024 / 1024)}MB`,
    }
  }

  return { valid: true }
}

/**
 * Validate an avatar image (stricter limits).
 */
export function validateAvatar(base64: string): ValidationResult {
  return validateBase64Image(base64, { maxSize: MAX_AVATAR_SIZE })
}

/**
 * Validate a URL-based avatar (dicebear, gravatar, etc).
 */
export function validateAvatarUrl(url: string): ValidationResult {
  try {
    const parsed = new URL(url)
    const allowedHosts = [
      'api.dicebear.com',
      'gravatar.com',
      'www.gravatar.com',
      'avatars.githubusercontent.com',
      'lh3.googleusercontent.com',
    ]
    if (!allowedHosts.some(host => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`))) {
      return { valid: false, error: 'Avatar URL must be from an allowed provider' }
    }
    if (parsed.protocol !== 'https:') {
      return { valid: false, error: 'Avatar URL must use HTTPS' }
    }
    return { valid: true }
  } catch {
    return { valid: false, error: 'Invalid avatar URL' }
  }
}

/**
 * Validate avatar input — accepts either a URL or base64 string.
 */
export function validateAvatarInput(input: string): ValidationResult {
  if (input.startsWith('http://') || input.startsWith('https://')) {
    return validateAvatarUrl(input)
  }
  // Short strings (< 100 chars) that aren't URLs are likely initials/emoji avatars
  if (input.length < 100 && !input.startsWith('data:')) {
    return { valid: true }
  }
  return validateAvatar(input)
}

export { ALLOWED_MIME_TYPES, MAX_FILE_SIZE, MAX_AVATAR_SIZE }
