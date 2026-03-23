import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, parseISO } from 'date-fns'
import { useApp } from '../lib/AppContext'
import { useMealLogs } from '../hooks/useMealLogs'

export default function History() {
  const { currentUser } = useApp()
  const navigate = useNavigate()
  const { getDailySummaries, getLogsForDate } = useMealLogs()

  const [view, setView] = useState('calendar') // 'calendar' | 'list'
  const [summaries, setSummaries] = useState([])
  const [calMonth, setCalMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(null)
  const [dayLogs, setDayLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!currentUser) { navigate('/'); return }
    loadSummaries()
  }, [currentUser])

  const loadSummaries = async () => {
    setLoading(true)
    try {
      const data = await getDailySummaries(currentUser.id, 90)
      setSummaries(data)
    } finally {
      setLoading(false)
    }
  }

  const getSummaryForDate = (dateStr) =>
    summaries.find(s => s.date === dateStr) || null

  const calDays = eachDayOfInterval({
    start: startOfMonth(calMonth),
    end: endOfMonth(calMonth),
  })

  const calColor = (cal) => {
    if (!cal) return null
    if (cal < 1200) return '#34C759'
    if (cal < 1800) return '#FF9F0A'
    if (cal < 2500) return '#FF6D00'
    return '#FF3B30'
  }

  const openDay = async (date) => {
    setSelectedDate(date)
    const logs = await getLogsForDate(currentUser.id, date)
    setDayLogs(logs)
  }

  const MEALS = ['breakfast', 'lunch', 'snacks', 'dinner']
  const MEAL_ICONS = { breakfast: '🌅', lunch: '☀️', snacks: '🍎', dinner: '🌙' }

  return (
    <div style={{
      minHeight: '100vh', background: '#0a0a14',
      paddingBottom: '90px',
      fontFamily: '"Nunito", system-ui, sans-serif', color: '#fff',
    }}>
      {/* Header */}
      <div style={{
        padding: '1.25rem 1.25rem 0',
        background: '#111827',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>History</h2>
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.07)', borderRadius: '0.6rem', padding: '3px' }}>
            {['calendar', 'list'].map(v => (
              <button key={v} onClick={() => setView(v)} style={{
                background: view === v ? currentUser?.color : 'none',
                border: 'none', borderRadius: '0.4rem',
                padding: '0.3rem 0.75rem',
                color: '#fff', fontSize: '0.8rem', fontWeight: 600,
                cursor: 'pointer', textTransform: 'capitalize',
              }}>{v === 'calendar' ? '📅 Cal' : '📋 List'}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Day detail modal */}
      {selectedDate && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 300,
          display: 'flex', alignItems: 'flex-end',
          backdropFilter: 'blur(4px)',
        }} onClick={() => setSelectedDate(null)}>
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#111827', borderRadius: '1.5rem 1.5rem 0 0',
              width: '100%', maxHeight: '80vh', overflow: 'hidden',
              display: 'flex', flexDirection: 'column',
            }}
          >
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
                <div style={{ width: '40px', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.2)' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{format(selectedDate, 'EEEE, d MMMM')}</h3>
                  <p style={{ margin: '0.2rem 0 0', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem' }}>
                    {Math.round(dayLogs.reduce((s, l) => s + l.total_calories, 0))} kcal total
                  </p>
                </div>
                <button onClick={() => setSelectedDate(null)} style={{
                  background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%',
                  width: '32px', height: '32px', color: '#fff', cursor: 'pointer',
                }}>✕</button>
              </div>
            </div>
            <div style={{ overflowY: 'auto', padding: '1rem 1.25rem 2rem' }}>
              {MEALS.map(slot => {
                const slotLogs = dayLogs.filter(l => l.meal_slot === slot)
                if (slotLogs.length === 0) return null
                const slotCal = slotLogs.reduce((s, l) => s + l.total_calories, 0)
                return (
                  <div key={slot} style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        {MEAL_ICONS[slot]} {slot.charAt(0).toUpperCase() + slot.slice(1)}
                      </span>
                      <span style={{ color: currentUser?.color, fontWeight: 700, fontSize: '0.85rem' }}>
                        {Math.round(slotCal)} kcal
                      </span>
                    </div>
                    {slotLogs.map(log => (
                      <div key={log.id} style={{
                        display: 'flex', justifyContent: 'space-between',
                        padding: '0.4rem 0',
                        borderTop: '1px solid rgba(255,255,255,0.05)',
                      }}>
                        <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.8)' }}>
                          {log.food_name} <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.75rem' }}>×{log.portions}</span>
                        </span>
                        <span style={{ fontSize: '0.85rem', color: currentUser?.color, fontWeight: 600 }}>
                          {Math.round(log.total_calories)}
                        </span>
                      </div>
                    ))}
                  </div>
                )
              })}
              {dayLogs.length === 0 && (
                <p style={{ color: 'rgba(255,255,255,0.3)', textAlign: 'center', marginTop: '2rem' }}>Nothing logged on this day</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div style={{ padding: '1rem 1.25rem' }}>
        {view === 'calendar' ? (
          <div>
            {/* Month nav */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <button onClick={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth() - 1))} style={navBtn}>‹</button>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{format(calMonth, 'MMMM yyyy')}</h3>
              <button onClick={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth() + 1))} style={navBtn}>›</button>
            </div>

            {/* Day names */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '4px' }}>
              {['S','M','T','W','T','F','S'].map((d, i) => (
                <div key={i} style={{ textAlign: 'center', fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)', padding: '4px 0' }}>{d}</div>
              ))}
            </div>

            {/* Pad start */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
              {Array.from({ length: calDays[0].getDay() }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {calDays.map(day => {
                const dateStr = format(day, 'yyyy-MM-dd')
                const summary = getSummaryForDate(dateStr)
                const color = summary ? calColor(summary.total_calories) : null
                const today = isToday(day)
                return (
                  <button
                    key={dateStr}
                    onClick={() => summary && openDay(day)}
                    style={{
                      aspect: '1',
                      background: color ? `${color}25` : 'rgba(255,255,255,0.03)',
                      border: today ? `2px solid ${currentUser?.color}` : `1px solid ${color ? color + '40' : 'rgba(255,255,255,0.06)'}`,
                      borderRadius: '0.6rem',
                      cursor: summary ? 'pointer' : 'default',
                      display: 'flex', flexDirection: 'column',
                      alignItems: 'center', justifyContent: 'center',
                      gap: '2px',
                    }}
                  >
                    <span style={{
                      fontSize: '0.8rem',
                      fontWeight: today ? 800 : 500,
                      color: today ? currentUser?.color : '#fff',
                    }}>{format(day, 'd')}</span>
                    {summary && (
                      <span style={{ fontSize: '0.55rem', color: color, fontWeight: 700 }}>
                        {Math.round(summary.total_calories / 100) * 100}
                      </span>
                    )}
                    {summary && (
                      <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: color }} />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', justifyContent: 'center' }}>
              {[['<1200', '#34C759'], ['1200-1800', '#FF9F0A'], ['1800-2500', '#FF6D00'], ['>2500', '#FF3B30']].map(([label, color]) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }} />
                  <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)' }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div>
            {loading && <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>Loading…</p>}
            {summaries.length === 0 && !loading && (
              <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.3)', marginTop: '3rem' }}>
                No history yet. Start logging!
              </p>
            )}
            {[...summaries].reverse().map(s => (
              <button
                key={s.date}
                onClick={() => openDay(parseISO(s.date))}
                style={{
                  width: '100%', background: '#111827',
                  border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: '1rem', padding: '0.85rem 1rem',
                  marginBottom: '0.5rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  fontFamily: 'inherit',
                }}
              >
                <div style={{ textAlign: 'left' }}>
                  <p style={{ margin: 0, fontWeight: 700, color: '#fff', fontSize: '0.95rem' }}>
                    {format(parseISO(s.date), 'EEE, d MMM')}
                  </p>
                  <p style={{ margin: '0.15rem 0 0', fontSize: '0.7rem', color: 'rgba(255,255,255,0.35)' }}>
                    {s.meals_logged} meal slot{s.meals_logged !== 1 ? 's' : ''} logged
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.1rem', color: calColor(s.total_calories) }}>
                    {Math.round(s.total_calories)}
                  </span>
                  <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.75rem' }}> kcal</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const navBtn = {
  background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '0.5rem', color: '#fff', fontSize: '1.1rem',
  width: '32px', height: '32px', cursor: 'pointer',
}
