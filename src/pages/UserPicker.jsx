import { useApp } from '../lib/AppContext'
import { useNavigate } from 'react-router-dom'

export default function UserPicker() {
  const { USERS, selectUser } = useApp()
  const navigate = useNavigate()

  const handleSelect = (userId) => {
    selectUser(userId)
    navigate('/dashboard')
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      fontFamily: '"Nunito", system-ui, sans-serif',
    }}>
      {/* Logo */}
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div style={{
          fontSize: '3rem',
          marginBottom: '0.5rem',
          filter: 'drop-shadow(0 0 20px rgba(230,92,0,0.5))',
        }}>🥗</div>
        <h1 style={{
          margin: 0,
          fontSize: '2.2rem',
          fontWeight: 800,
          background: 'linear-gradient(135deg, #FF6D00, #FFB300)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.5px',
        }}>NutriTrack</h1>
        <p style={{
          margin: '0.4rem 0 0',
          color: 'rgba(255,255,255,0.5)',
          fontSize: '0.95rem',
          letterSpacing: '0.05em',
        }}>Indian Vegetarian Calorie Tracker</p>
      </div>

      <p style={{
        color: 'rgba(255,255,255,0.4)',
        fontSize: '0.85rem',
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        marginBottom: '1.5rem',
      }}>Who's tracking today?</p>

      <div style={{
        display: 'flex',
        gap: '1.5rem',
        flexWrap: 'wrap',
        justifyContent: 'center',
      }}>
        {Object.values(USERS).map(user => (
          <button
            key={user.id}
            onClick={() => handleSelect(user.id)}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: `2px solid rgba(255,255,255,0.1)`,
              borderRadius: '1.5rem',
              padding: '2rem 2.5rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1rem',
              minWidth: '160px',
              backdropFilter: 'blur(10px)',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)'
              e.currentTarget.style.borderColor = user.color
              e.currentTarget.style.background = `rgba(${user.id === 'utsav' ? '230,92,0' : '21,101,192'},0.15)`
              e.currentTarget.style.boxShadow = `0 20px 40px rgba(0,0,0,0.3), 0 0 0 1px ${user.color}40`
            }}
            onMouseLeave={e => {
              e.currentTarget.style.transform = 'none'
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'
              e.currentTarget.style.background = 'rgba(255,255,255,0.05)'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${user.color}, ${user.accent})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.8rem',
              fontWeight: 800,
              color: '#fff',
              boxShadow: `0 8px 24px ${user.color}60`,
            }}>
              {user.initial}
            </div>
            <span style={{
              color: '#fff',
              fontSize: '1.2rem',
              fontWeight: 700,
              letterSpacing: '0.02em',
            }}>{user.name}</span>
          </button>
        ))}
      </div>

      <p style={{
        marginTop: '3rem',
        color: 'rgba(255,255,255,0.2)',
        fontSize: '0.75rem',
        textAlign: 'center',
      }}>970 Indian veg foods · Gujarati & Punjabi cuisine · Real-time sync</p>
    </div>
  )
}
