'use client'

import { getSticker, getStickerKey, isStickerAvatar } from '@/lib/stickers'

interface AvatarDisplayProps {
  avatar: string | null | undefined
  name: string | null | undefined
  size?: number // px, default 40
  className?: string
}

export default function AvatarDisplay({ avatar, name, size = 40, className = '' }: AvatarDisplayProps) {
  // Sticker avatar
  if (isStickerAvatar(avatar)) {
    const sticker = getSticker(getStickerKey(avatar!))
    if (sticker) {
      return (
        <div
          className={`flex items-center justify-center overflow-hidden ${className}`}
          style={{ width: size, height: size }}
          dangerouslySetInnerHTML={{ __html: sticker.svg }}
        />
      )
    }
  }

  // Image URL or base64
  if (avatar && (avatar.startsWith('http') || avatar.startsWith('data:'))) {
    return (
      <img
        src={avatar}
        alt={name || ''}
        className={`object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    )
  }

  // Initials fallback
  const initial = name?.charAt(0)?.toUpperCase() || '?'
  const fontSize = Math.max(size * 0.4, 12)
  return (
    <div
      className={`flex items-center justify-center bg-gradient-to-br from-[#FF2E97] via-[#C8A2FF] to-[#00D4FF] text-white font-headline font-bold ${className}`}
      style={{ width: size, height: size, fontSize }}
    >
      {initial}
    </div>
  )
}
