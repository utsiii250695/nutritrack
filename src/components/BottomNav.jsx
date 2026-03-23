import { useNavigate, useLocation } from 'react-router-dom'
import { useApp } from '../lib/AppContext'

const NAV = [
  { path: '/dashboard', icon: '🏠', label: 'Today' },
  { path: '/history', icon: '📅', label: 'History' },
  { path: '/analytics', icon: '📊', label: 'Analytics' },
  { path: '/compare', icon: '⚖️', label: 'Compare' },
]

export default function BottomNav() {
  const navigate = useNavigate()
  const location = useLocation()
  const { currentUser, logout } = useApp()

  if (!currentUser) return null

  return (
    <nav style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      background: 'rgba(15,15,25,0.95)',
      backdropFilter: 'blur(20px)',
      borderTop: '1px solid rgba(255,255,255,0.08)',
      display: 'flex',
      alignItems: 'center',
      padding: '0.5rem 0.25rem calc(0.5rem + env(safe-area-inset-bottom))',
      zIndex: 100,
      fontFamily: '"Nunito", system-ui, sans-serif',
    }}>
      {NAV.map(item => {
        const active = location.pathname === item.path
        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '2px',
              padding: '0.4rem 0',
              transition: 'opacity 0.15s',
            }}
          >
            <span style={{ fontSize: '1.3rem', lineHeight: 1, filter: active ? 'none' : 'grayscale(1) opacity(0.5)' }}>
              {item.icon}
            </span>
            <span style={{
              fontSize: '0.65rem',
              fontWeight: active ? 700 : 400,
              color: active ? currentUser.color : 'rgba(255,255,255,0.35)',
              letterSpacing: '0.03em',
            }}>
              {item.label}
            </span>
            {active && (
              <div style={{
                width: '4px', height: '4px', borderRadius: '50%',
                background: currentUser.color, marginTop: '1px',
              }} />
            )}
          </button>
        )
      })}

      {/* User avatar / switch */}
      <button
        onClick={logout}
        style={{
          flex: 1,
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '2px',
          padding: '0.4rem 0',
        }}
      >
        <div style={{
          width: '26px', height: '26px', borderRadius: '50%',
          background: `linear-gradient(135deg, ${currentUser.color}, ${currentUser.accent})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.75rem', fontWeight: 800, color: '#fff',
        }}>
          {currentUser.initial}
        </div>
        <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)' }}>Switch</span>
      </button>
    </nav>
  )
}
