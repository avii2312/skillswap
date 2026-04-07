import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'Seekho — swap skills, grow together'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #fcf5ed 0%, #fff0f5 50%, #e6faff 100%)',
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Grid pattern */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.08,
            backgroundImage:
              'repeating-linear-gradient(#b2aca5 0px, #b2aca5 1px, transparent 1px, transparent 28px), repeating-linear-gradient(90deg, #b2aca5 0px, #b2aca5 1px, transparent 1px, transparent 28px)',
          }}
        />

        {/* Decorative stickers */}
        <div
          style={{
            position: 'absolute',
            top: 40,
            left: 60,
            width: 80,
            height: 80,
            background: '#FF2E97',
            borderRadius: 16,
            border: '3px solid #1a1a2e',
            transform: 'rotate(-12deg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 40,
          }}
        >
          🤝
        </div>
        <div
          style={{
            position: 'absolute',
            top: 60,
            right: 80,
            width: 70,
            height: 70,
            background: '#B8FF00',
            borderRadius: 14,
            border: '3px solid #1a1a2e',
            transform: 'rotate(8deg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 36,
          }}
        >
          ✨
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 60,
            left: 100,
            width: 65,
            height: 65,
            background: '#00D4FF',
            borderRadius: 12,
            border: '3px solid #1a1a2e',
            transform: 'rotate(-5deg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 32,
          }}
        >
          🎯
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 50,
            right: 120,
            width: 75,
            height: 75,
            background: '#FFE600',
            borderRadius: 14,
            border: '3px solid #1a1a2e',
            transform: 'rotate(10deg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 38,
          }}
        >
          🔥
        </div>

        {/* Main content */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            zIndex: 10,
          }}
        >
          {/* Logo badge */}
          <div
            style={{
              background: '#FF2E97',
              color: 'white',
              padding: '8px 24px',
              fontSize: 18,
              fontWeight: 900,
              textTransform: 'uppercase',
              letterSpacing: 4,
              border: '3px solid #1a1a2e',
              boxShadow: '4px 4px 0px #1a1a2e',
            }}
          >
            Seekho
          </div>

          {/* Title */}
          <div
            style={{
              fontSize: 72,
              fontWeight: 900,
              color: '#1a1a2e',
              textTransform: 'uppercase',
              letterSpacing: -2,
              lineHeight: 1,
              textAlign: 'center',
              maxWidth: 800,
            }}
          >
            swap skills,
          </div>
          <div
            style={{
              fontSize: 72,
              fontWeight: 900,
              color: '#FF2E97',
              textTransform: 'uppercase',
              letterSpacing: -2,
              lineHeight: 1,
            }}
          >
            grow together
          </div>

          {/* Subtitle */}
          <div
            style={{
              fontSize: 22,
              color: '#666',
              marginTop: 12,
              textAlign: 'center',
            }}
          >
            Match with people who teach what you wanna learn. No money needed.
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
