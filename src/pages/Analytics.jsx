import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import { format, parseISO, subDays } from 'date-fns'
import { useApp } from '../lib/AppContext'
import { useMealLogs } from '../hooks/useMealLogs'

const SLOT_COLORS = { breakfast: '#FF9F0A', lunch: '#34C759', snacks: '#5AC8FA', dinner: '#7C5CBF' }
const MACRO_COLORS = ['#FF6D00', '#34C759', '#FF3B30', '#5AC8FA']

export default function Analytics() {
  const { currentUser } = useApp()
  const navigate = useNavigate()
  const { getDailySummaries, getTopFoods, getMealSlotStats } = useMealLogs()

  const [range, setRange] = useState(7)
  const [summaries, setSummaries] = useState([])
  const [topFoods, setTopFoods] = useState([])
  const [slotStats, setSlotStats] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('trends')

  useEffect(() => {
    if (!currentUser) { navigate('/'); return }
    load()
  }, [currentUser, range])

  const load = async () => {
    setLoading(true)
    try {
      const [s, t, sl] = await Promise.all([
        getDailySummaries(currentUser.id, range),
        getTopFoods(currentUser.id, 10),
        getMealSlotStats(currentUser.id, range),
      ])
      setSummaries(s)
      setTopFoods(t)
      setSlotStats(sl)
    } finally {
      setLoading(false)
    }
  }

  // Fill missing days with 0
  const filledSummaries = Array.from({ length: range }, (_, i) => {
    const date = format(subDays(new Date(), range - 1 - i), 'yyyy-MM-dd')
    const found = summaries.find(s => s.date === date)
    return found || { date, total_calories: 0, total_protein_g: 0, total_carbs_g: 0, total_fat_g: 0 }
  })

  const avg7 = summaries.length
    ? Math.round(summaries.slice(-7).reduce((s, d) => s + d.total_calories, 0) / Math.min(summaries.slice(-7).filter(d => d.total_calories > 0).length, 7))
    : 0

  const daysLogged = summaries.filter(s => s.total_calories > 0).length
  const avgMacros = summaries.length ? {
    protein: Math.round(summaries.reduce((s, d) => s + d.total_protein_g, 0) / daysLogged || 0),
    carbs: Math.round(summaries.reduce((s, d) => s + d.total_carbs_g, 0) / daysLogged || 0),
    fat: Math.round(summaries.reduce((s, d) => s + d.total_fat_g, 0) / daysLogged || 0),
  } : { protein: 0, carbs: 0, fat: 0 }

  const macroPie = [
    { name: 'Carbs', value: avgMacros.carbs * 4 },
    { name: 'Protein', value: avgMacros.protein * 4 },
    { name: 'Fat', value: avgMacros.fat * 9 },
  ].filter(m => m.value > 0)

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
      <div style={{
        background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '0.5rem', padding: '0.5rem 0.75rem',
        fontSize: '0.8rem',
      }}>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.5)', marginBottom: '2px' }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ margin: 0, color: p.color, fontWeight: 700 }}>
            {Math.round(p.value)} {p.name}
          </p>
        ))}
      </div>
    )
  }

  const TABS = ['trends', 'meals', 'macros', 'top foods']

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>Analytics</h2>
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.07)', borderRadius: '0.6rem', padding: '3px', gap: '2px' }}>
            {[7, 14, 30].map(r => (
              <button key={r} onClick={() => setRange(r)} style={{
                background: range === r ? currentUser?.color : 'none',
                border: 'none', borderRadius: '0.4rem',
                padding: '0.3rem 0.6rem', color: '#fff',
                fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
              }}>{r}d</button>
            ))}
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
          {[
            { label: `Avg Daily`, val: avg7, unit: 'kcal' },
            { label: 'Days Logged', val: daysLogged, unit: `/ ${range}` },
            { label: 'Avg Protein', val: avgMacros.protein, unit: 'g' },
          ].map(s => (
            <div key={s.label} style={{
              flex: 1, background: 'rgba(255,255,255,0.04)',
              borderRadius: '0.75rem', padding: '0.65rem 0.5rem', textAlign: 'center',
            }}>
              <p style={{ margin: 0, fontWeight: 800, fontSize: '1.1rem', color: currentUser?.color }}>{s.val}</p>
              <p style={{ margin: '1px 0 0', fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)' }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, background: 'none', border: 'none',
              color: tab === t ? currentUser?.color : 'rgba(255,255,255,0.4)',
              fontWeight: tab === t ? 700 : 500,
              padding: '0.5rem 0.25rem',
              fontSize: '0.72rem', cursor: 'pointer',
              borderBottom: tab === t ? `2px solid ${currentUser?.color}` : '2px solid transparent',
              textTransform: 'capitalize', fontFamily: 'inherit',
            }}>{t}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: '1.25rem' }}>
        {loading && <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', marginTop: '3rem' }}>Loading…</p>}

        {/* TRENDS TAB */}
        {!loading && tab === 'trends' && (
          <div>
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>
              Daily Calories — Last {range} Days
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={filledSummaries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={d => format(parseISO(d), range <= 7 ? 'EEE' : 'd/M')}
                  tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11 }}
                  axisLine={false} tickLine={false}
                />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone" dataKey="total_calories" name="kcal"
                  stroke={currentUser?.color} strokeWidth={2.5}
                  dot={{ fill: currentUser?.color, r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* MEALS TAB */}
        {!loading && tab === 'meals' && (
          <div>
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>
              Avg Calories per Meal Slot
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={slotStats} barSize={40}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="slot" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }} axisLine={false} tickLine={false}
                  tickFormatter={s => s.charAt(0).toUpperCase() + s.slice(1)} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="avg" name="kcal" radius={[6, 6, 0, 0]}>
                  {slotStats.map(s => (
                    <Cell key={s.slot} fill={SLOT_COLORS[s.slot] || currentUser?.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
              {slotStats.map(s => (
                <div key={s.slot} style={{
                  background: 'rgba(255,255,255,0.04)', borderRadius: '0.75rem',
                  padding: '0.6rem 0.75rem', flex: '1', minWidth: '80px',
                }}>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: SLOT_COLORS[s.slot], fontWeight: 700, textTransform: 'capitalize' }}>
                    {s.slot}
                  </p>
                  <p style={{ margin: '0.15rem 0 0', fontWeight: 800, fontSize: '1rem' }}>{s.avg}</p>
                  <p style={{ margin: 0, fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)' }}>
                    {s.days_logged} days
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MACROS TAB */}
        {!loading && tab === 'macros' && (
          <div>
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>
              Avg Macro Split (by calories)
            </p>
            {macroPie.length > 0 ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <PieChart width={200} height={200}>
                    <Pie data={macroPie} cx={100} cy={100} innerRadius={55} outerRadius={90}
                      dataKey="value" paddingAngle={3}>
                      {macroPie.map((entry, i) => (
                        <Cell key={i} fill={MACRO_COLORS[i]} />
                      ))}
                    </Pie>
                  </PieChart>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '0.5rem' }}>
                  {macroPie.map((m, i) => (
                    <div key={m.name} style={{ textAlign: 'center' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: MACRO_COLORS[i], margin: '0 auto 4px' }} />
                      <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 700 }}>{m.name}</p>
                      <p style={{ margin: 0, fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)' }}>
                        {Math.round(m.value / macroPie.reduce((s, x) => s + x.value, 0) * 100)}%
                      </p>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                  {[
                    { label: 'Carbs', val: avgMacros.carbs, color: MACRO_COLORS[0] },
                    { label: 'Protein', val: avgMacros.protein, color: MACRO_COLORS[1] },
                    { label: 'Fat', val: avgMacros.fat, color: MACRO_COLORS[2] },
                  ].map(m => (
                    <div key={m.label} style={{
                      flex: 1, background: 'rgba(255,255,255,0.04)',
                      borderRadius: '0.75rem', padding: '0.75rem', textAlign: 'center',
                    }}>
                      <p style={{ margin: 0, fontWeight: 800, fontSize: '1.1rem', color: m.color }}>{m.val}g</p>
                      <p style={{ margin: 0, fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)' }}>avg {m.label}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.3)', marginTop: '2rem' }}>Not enough data yet</p>
            )}
          </div>
        )}

        {/* TOP FOODS TAB */}
        {!loading && tab === 'top foods' && (
          <div>
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>
              Most Logged Foods (all time)
            </p>
            {topFoods.length === 0 && (
              <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.3)', marginTop: '2rem' }}>
                No data yet. Start logging!
              </p>
            )}
            {topFoods.map((f, i) => (
              <div key={f.food_id} style={{
                display: 'flex', alignItems: 'center',
                background: '#111827',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: '0.75rem', padding: '0.75rem 1rem',
                marginBottom: '0.4rem', gap: '0.75rem',
              }}>
                <span style={{
                  width: '24px', height: '24px', borderRadius: '50%',
                  background: i === 0 ? '#FFD700' : i === 1 ? '#C0C0C0' : i === 2 ? '#CD7F32' : 'rgba(255,255,255,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.7rem', fontWeight: 800, color: i < 3 ? '#000' : 'rgba(255,255,255,0.5)',
                  flexShrink: 0,
                }}>{i + 1}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: '0.9rem' }}>{f.food_name}</p>
                  <p style={{ margin: 0, fontSize: '0.68rem', color: 'rgba(255,255,255,0.35)' }}>
                    {f.category} · avg {f.avg_cal} kcal
                  </p>
                </div>
                <div style={{
                  background: `${currentUser?.color}20`,
                  borderRadius: '0.5rem', padding: '0.2rem 0.5rem',
                }}>
                  <span style={{ color: currentUser?.color, fontWeight: 700, fontSize: '0.85rem' }}>
                    {f.count}×
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
