// ════════════════════════════════════════════════════════════
// Seekho Sticker Registry
// ════════════════════════════════════════════════════════════
// Avatar stickers: preset profile pictures users can pick
// Badge stickers: earned through rewards / achievements

export interface StickerDef {
  key: string
  label: string
  category: 'avatar' | 'badge'
  color: string
  svg: string // inline SVG markup
}

// ── Avatar Stickers (free preset profile pics) ──────────────
export const AVATAR_STICKERS: StickerDef[] = [
  {
    key: 'cat',
    label: 'Cool Cat',
    category: 'avatar',
    color: '#FF2E97',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#FFF0F5"/>
      <path d="M20 55 Q20 35 28 28 L32 18 L36 28 Q40 25 44 28 L48 18 L52 28 Q60 35 60 55 Q60 65 40 65 Q20 65 20 55Z" fill="#FF2E97" stroke="#1a1a2e" stroke-width="2.5"/>
      <circle cx="33" cy="42" r="4" fill="white"/><circle cx="33" cy="42" r="2" fill="#1a1a2e"/>
      <circle cx="47" cy="42" r="4" fill="white"/><circle cx="47" cy="42" r="2" fill="#1a1a2e"/>
      <ellipse cx="40" cy="50" rx="3" ry="2" fill="#FFB6C1"/>
      <path d="M37 50 Q40 54 43 50" stroke="#1a1a2e" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  {
    key: 'bear',
    label: 'Study Bear',
    category: 'avatar',
    color: '#FFE600',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#FFFDE6"/>
      <circle cx="25" cy="25" r="10" fill="#FFE600" stroke="#1a1a2e" stroke-width="2.5"/>
      <circle cx="55" cy="25" r="10" fill="#FFE600" stroke="#1a1a2e" stroke-width="2.5"/>
      <ellipse cx="40" cy="45" rx="22" ry="24" fill="#FFE600" stroke="#1a1a2e" stroke-width="2.5"/>
      <circle cx="33" cy="40" r="3" fill="#1a1a2e"/>
      <circle cx="47" cy="40" r="3" fill="#1a1a2e"/>
      <ellipse cx="40" cy="48" rx="5" ry="4" fill="#FFC107"/>
      <circle cx="40" cy="47" r="2" fill="#1a1a2e"/>
      <path d="M36 52 Q40 56 44 52" stroke="#1a1a2e" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  {
    key: 'alien',
    label: 'Space Brain',
    category: 'avatar',
    color: '#B8FF00',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#F0FFF0"/>
      <ellipse cx="40" cy="42" rx="22" ry="26" fill="#B8FF00" stroke="#1a1a2e" stroke-width="2.5"/>
      <ellipse cx="31" cy="38" rx="7" ry="9" fill="white" stroke="#1a1a2e" stroke-width="2"/>
      <ellipse cx="49" cy="38" rx="7" ry="9" fill="white" stroke="#1a1a2e" stroke-width="2"/>
      <ellipse cx="31" cy="39" rx="3" ry="4" fill="#1a1a2e"/>
      <ellipse cx="49" cy="39" rx="3" ry="4" fill="#1a1a2e"/>
      <path d="M36 54 Q40 57 44 54" stroke="#1a1a2e" stroke-width="2" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  {
    key: 'robot',
    label: 'Robo Tutor',
    category: 'avatar',
    color: '#00D4FF',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#E6FAFF"/>
      <rect x="22" y="26" width="36" height="32" rx="4" fill="#00D4FF" stroke="#1a1a2e" stroke-width="2.5"/>
      <line x1="40" y1="16" x2="40" y2="26" stroke="#1a1a2e" stroke-width="2.5"/>
      <circle cx="40" cy="14" r="4" fill="#FFE600" stroke="#1a1a2e" stroke-width="2"/>
      <rect x="30" y="36" width="8" height="6" rx="1" fill="white" stroke="#1a1a2e" stroke-width="2"/>
      <rect x="42" y="36" width="8" height="6" rx="1" fill="white" stroke="#1a1a2e" stroke-width="2"/>
      <rect x="33" y="48" width="14" height="4" rx="2" fill="#1a1a2e"/>
      <rect x="14" y="34" width="8" height="4" rx="2" fill="#00D4FF" stroke="#1a1a2e" stroke-width="2"/>
      <rect x="58" y="34" width="8" height="4" rx="2" fill="#00D4FF" stroke="#1a1a2e" stroke-width="2"/>
    </svg>`,
  },
  {
    key: 'fox',
    label: 'Clever Fox',
    category: 'avatar',
    color: '#C8A2FF',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#F5F0FF"/>
      <path d="M20 55 Q20 35 28 30 L24 14 L36 26 Q40 24 44 26 L56 14 L52 30 Q60 35 60 55 Q60 66 40 66 Q20 66 20 55Z" fill="#C8A2FF" stroke="#1a1a2e" stroke-width="2.5"/>
      <path d="M28 50 Q28 60 40 62 Q52 60 52 50 Q52 44 40 44 Q28 44 28 50Z" fill="white" stroke="#1a1a2e" stroke-width="2"/>
      <circle cx="33" cy="40" r="3" fill="#1a1a2e"/>
      <circle cx="47" cy="40" r="3" fill="#1a1a2e"/>
      <circle cx="40" cy="50" r="2.5" fill="#FF6B9D"/>
      <path d="M36 54 Q40 57 44 54" stroke="#1a1a2e" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  {
    key: 'panda',
    label: 'Chill Panda',
    category: 'avatar',
    color: '#1a1a2e',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#F8F8F8"/>
      <circle cx="26" cy="26" r="10" fill="#1a1a2e"/>
      <circle cx="54" cy="26" r="10" fill="#1a1a2e"/>
      <ellipse cx="40" cy="44" rx="22" ry="24" fill="white" stroke="#1a1a2e" stroke-width="2.5"/>
      <ellipse cx="32" cy="40" rx="7" ry="6" fill="#1a1a2e"/>
      <ellipse cx="48" cy="40" rx="7" ry="6" fill="#1a1a2e"/>
      <circle cx="32" cy="39" r="2.5" fill="white"/>
      <circle cx="48" cy="39" r="2.5" fill="white"/>
      <ellipse cx="40" cy="49" rx="4" ry="3" fill="#1a1a2e"/>
      <path d="M36 53 Q40 56 44 53" stroke="#1a1a2e" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
]

// ── Badge Stickers (earned via reward shop) ─────────────────
export const BADGE_STICKERS: StickerDef[] = [
  {
    key: 'polyglot',
    label: 'Polyglot',
    category: 'badge',
    color: '#00D4FF',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#E6FAFF"/>
      <circle cx="40" cy="38" r="22" fill="#00D4FF" stroke="#1a1a2e" stroke-width="2.5"/>
      <text x="40" y="34" text-anchor="middle" font-size="14" font-weight="900" fill="white" font-family="sans-serif">A文</text>
      <text x="40" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="#1a1a2e" font-family="sans-serif">あ</text>
      <path d="M28 62 L40 68 L52 62" stroke="#FFE600" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  {
    key: 'quick-learner',
    label: 'Quick Learner',
    category: 'badge',
    color: '#B8FF00',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#F0FFF0"/>
      <path d="M40 12 L46 30 H66 L50 42 L56 60 L40 48 L24 60 L30 42 L14 30 H34 Z" fill="#B8FF00" stroke="#1a1a2e" stroke-width="2.5"/>
      <circle cx="40" cy="38" r="8" fill="white" stroke="#1a1a2e" stroke-width="2"/>
      <path d="M37 38 L39 40 L44 35" stroke="#1a1a2e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    key: 'session-king',
    label: 'Session King',
    category: 'badge',
    color: '#FFE600',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#FFFDE6"/>
      <path d="M16 52 L24 30 L34 42 L40 22 L46 42 L56 30 L64 52 Z" fill="#FFE600" stroke="#1a1a2e" stroke-width="2.5"/>
      <rect x="16" y="52" width="48" height="14" rx="2" fill="#FFE600" stroke="#1a1a2e" stroke-width="2.5"/>
      <circle cx="28" cy="59" r="3" fill="#FF2E97"/><circle cx="40" cy="59" r="3" fill="#00D4FF"/><circle cx="52" cy="59" r="3" fill="#B8FF00"/>
    </svg>`,
  },
  {
    key: 'helpful-hero',
    label: 'Helpful Hero',
    category: 'badge',
    color: '#FF2E97',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#FFF0F5"/>
      <path d="M40 64 C20 48 12 36 12 28 C12 20 18 14 26 14 C32 14 36 18 40 22 C44 18 48 14 54 14 C62 14 68 20 68 28 C68 36 60 48 40 64Z" fill="#FF2E97" stroke="#1a1a2e" stroke-width="2.5"/>
      <path d="M34 34 L38 38 L46 30" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    key: 'night-owl',
    label: 'Night Owl',
    category: 'badge',
    color: '#C8A2FF',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#F5F0FF"/>
      <ellipse cx="40" cy="42" rx="20" ry="24" fill="#C8A2FF" stroke="#1a1a2e" stroke-width="2.5"/>
      <path d="M24 30 L20 18 L32 28" fill="#C8A2FF" stroke="#1a1a2e" stroke-width="2.5"/>
      <path d="M56 30 L60 18 L48 28" fill="#C8A2FF" stroke="#1a1a2e" stroke-width="2.5"/>
      <circle cx="33" cy="40" r="7" fill="white" stroke="#1a1a2e" stroke-width="2"/>
      <circle cx="47" cy="40" r="7" fill="white" stroke="#1a1a2e" stroke-width="2"/>
      <circle cx="33" cy="40" r="3" fill="#1a1a2e"/><circle cx="47" cy="40" r="3" fill="#1a1a2e"/>
      <path d="M37 52 L40 55 L43 52" fill="#FFE600" stroke="#1a1a2e" stroke-width="2"/>
    </svg>`,
  },
  {
    key: 'streak-master',
    label: 'Streak Master',
    category: 'badge',
    color: '#FF6B6B',
    svg: `<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="80" height="80" rx="8" fill="#FFF0F0"/>
      <path d="M40 10 C44 24 56 28 56 44 C56 56 48 66 40 66 C32 66 24 56 24 44 C24 28 36 24 40 10Z" fill="#FF6B6B" stroke="#1a1a2e" stroke-width="2.5"/>
      <path d="M40 30 C42 38 48 40 48 48 C48 54 44 58 40 58 C36 58 32 54 32 48 C32 40 38 38 40 30Z" fill="#FFE600" stroke="#1a1a2e" stroke-width="2"/>
      <text x="40" y="52" text-anchor="middle" font-size="10" font-weight="900" fill="#1a1a2e" font-family="sans-serif">7+</text>
    </svg>`,
  },
]

// ── Helpers ─────────────────────────────────────────────────

export const ALL_STICKERS = [...AVATAR_STICKERS, ...BADGE_STICKERS]

/** Find a sticker by its key */
export function getSticker(key: string): StickerDef | undefined {
  return ALL_STICKERS.find(s => s.key === key)
}

/** Check if an avatar value is a sticker reference */
export function isStickerAvatar(avatar: string | null | undefined): boolean {
  return !!avatar && avatar.startsWith('sticker:')
}

/** Extract sticker key from avatar string */
export function getStickerKey(avatar: string): string {
  return avatar.replace('sticker:', '')
}
