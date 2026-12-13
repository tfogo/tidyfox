import { TidyFoxLogoHorizontal } from '@vulpes/index'
import '@vulpes/components/TidyFoxLogo/TidyFoxLogo.css'

export default function OgCardPage() {
  return (
    <div style={{
      background: 'var(--bg-primary)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
    }}>
      <div style={{
        width: 1200,
        height: 630,
        background: '#111111',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}>
        <div style={{
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingTop: 48,
          paddingBottom: 24,
        }}>
          <TidyFoxLogoHorizontal logoSize={112} />
        </div>
        <div style={{
          flexShrink: 0,
          width: 1060,
          filter: 'drop-shadow(0 -2px 30px rgba(0, 0, 0, 0.4))',
        }}>
          <img
            src="/og-screenshot.png"
            alt="TidyFox Disk Explorer"
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              borderRadius: '12px 12px 0 0',
            }}
          />
        </div>
      </div>
    </div>
  )
}
