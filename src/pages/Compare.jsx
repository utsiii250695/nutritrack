import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, subDays } from 'date-fns'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useApp } from '../lib/AppContext'
import { useMealLogs } from '../hooks/useMealLogs'

export default function Compare() {
  const { currentUser, USERS } = useApp()
  const navigate = useNavigate()
  const { getDailySummaries } = useMealLogs()

  const [range, setRange] = useState(7)
  const [utsavData, setUtsavData] = useState([])
  const [aanchalData, setAanchalData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!currentUser) { navigate('/'); return }
    load()
  }, [currentUser, range])

  const load = async () => {
    setLoading(true)
    try {
      const [u, a] = await Promise.all([
        getDailySummaries('utsav', range),
        getDailySummaries('aanchal', range),
      ])
      setUtsavData(u)
      setAanchalData(a)
    } finally {
      setLoading(false)
    }
  }

  const filled = Array.from({ length: range }, (_, i) => {
    const date = format(subDays(new Date(), range - 1 - i), 'yyyy-MM-dd')
    const u = utsavData.find(s => s.date === date)
    const a = aanchalData.find(s => s.date === date)
    return {
      date,
      utsav: u ? Math.round(u.total_calories) : 0,
      aanchal: a ? Math.round(a.total_calories) : 0,
    }
  })

  const avgCal = (data) => {
    const active = data.filter(d => d.total_calories > 0)
    return active.length ? Math.round(active.reduce((s, d) => s + d.total_calories, 0) / active.length) : 0
  }

  const daysLogged = (data) => data.filter(d => d.total_calories > 0).length

  const stats = {
    utsav: { avg: avgCal(utsavData), days: daysLogged(utsavData), color: USERS.utsav.color },
    aanchal: { avg: avgCal(aanchalData), days: daysLogged(aanchalData), color: USERS.aanchal.color },
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
      <div style={{
        background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '0.5rem', padding: '0.5rem 0.75rem', fontSize: '0.8rem',
      }}>
        <p style={{ margin: '0 0 4px', color: 'rgba(255,255,255,0.5)' }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ margin: 0, color: p.color, fontWeight: 700 }}>
            {p.name}: {p.value} kcal
          </p>
        ))}
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#0a0a14',
      paddingBottom: '90px',
      fontFamily: '"Nunito", system-ui, sans-serif', color: '#fff',
    }}>
      {/* Header */}
      <div style={{
        padding: '1.25rem 1.25rem 1rem',
        background: '#111827',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>Compare</h2>
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.07)', borderRadius: '0.6rem', padding: '3px', gap: '2px' }}>
            {[7, 14, 30].map(r => (
              <button key={r} onClick={() => setRange(r)} style={{
                background: range === r ? '#555' : 'none',
                border: 'none', borderRadius: '0.4rem',
                padding: '0.3rem 0.6rem', color: '#fff',
                fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
              }}>{r}d</button>
            ))}
          </div>
        </div>

        {/* Head to head stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.5rem', alignItems: 'center' }}>
          {['utsav', 'aanchal'].map((uid, idx) => {
            const user = USERS[uid]
            const stat = stats[uid]
            const isLeft = idx === 0
            return (
              <div key={uid} style={{ textAlign: isLeft ? 'left' : 'right' }}>
                <div style={{
                  display: 'flex', alignItems: 'center',
                  gap: '0.5rem',
                  flexDirection: isLeft ? 'row' : 'row-reverse',
                }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '50%',
                    background: `linear-gradient(135deg, ${user.color}, ${user.accent})`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: '0.9rem',
                  }}>{user.initial}</div>
                  <span style={{ fontWeight: 700, fontSize: '1rem' }}>{user.name}</span>
                </div>
                <p style={{ margin: '0.4rem 0 0', fontWeight: 800, fontSize: '1.5rem', color: user.color }}>
                  {stat.avg}
                </p>
                <p style={{ margin: 0, fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)' }}>
                  avg kcal/day
                </p>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>
                  {stat.days}/{range} days logged
                </p>
              </div>
            )
          })}
          <div style={{ textAlign: 'center', padding: '0 0.5rem' }}>
            <span style={{ fontSize: '1.5rem' }}>⚖️</span>
            {stats.utsav.avg !== stats.aanchal.avg && (
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)' }}>
                {Math.abs(stats.utsav.avg - stats.aanchal.avg)} kcal diff
              </p>
            )}
          </div>
        </div>
      </div>

      <div style={{ padding: '1.25rem' }}>
        {loading && <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', marginTop: '2rem' }}>Loading…</p>}

        {!loading && (
          <>
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>
              Daily Calories — Last {range} Days
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={filled}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={d => d.slice(5)}
                  tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }}
                  axisLine={false} tickLine={false}
                />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="utsav" name="Utsav"
                  stroke={USERS.utsav.color} strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="aanchal" name="Aanchal"
                  stroke={USERS.aanchal.color} strokeWidth={2} dot={{ r: 3 }} strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>

            {/* Legend */}
            <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center', marginTop: '0.75rem' }}>
              {[USERS.utsav, USERS.aanchal].map(u => (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '12px', height: '3px', background: u.color, borderRadius: '2px' }} />
                  <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)' }}>{u.name}</span>
                </div>
              ))}
            </div>

            {/* Day-by-day comparison */}
            <h3 style={{ margin: '1.5rem 0 0.75rem', fontSize: '0.9rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>
              Day by Day
            </h3>
            {filled.map(d => {
              const total = d.utsav + d.aanchal
              return (
                <div key={d.date} style={{
                  background: '#111827',
                  border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: '0.75rem',
                  padding: '0.75rem 1rem',
                  marginBottom: '0.4rem',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)' }}>{d.date.slice(5)}</span>
                    {total === 0 && <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.25)' }}>Neither logged</span>}
                  </div>
                  {total > 0 && (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      {/* Utsav bar */}
                      <span style={{ fontSize: '0.7rem', color: USERS.utsav.color, minWidth: '35px', fontWeight: 700 }}>
                        {d.utsav || '—'}
                      </span>
                      <div style={{ flex: 1, height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${d.utsav ? (d.utsav / Math.max(d.utsav, d.aanchal, 1)) * 100 : 0}%`,
                          background: USERS.utsav.color,
                          borderRadius: '4px',
                          transition: 'width 0.3s ease',
                        }} />
                      </div>
                      <div style={{ flex: 1, height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden', transform: 'scaleX(-1)' }}>
                        <div style={{
                          height: '100%',
                          width: `${d.aanchal ? (d.aanchal / Math.max(d.utsav, d.aanchal, 1)) * 100 : 0}%`,
                          background: USERS.aanchal.color,
                          borderRadius: '4px',
                        }} />
                      </div>
                      <span style={{ fontSize: '0.7rem', color: USERS.aanchal.color, minWidth: '35px', textAlign: 'right', fontWeight: 700 }}>
                        {d.aanchal || '—'}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}
