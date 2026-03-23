import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, addDays, subDays, isToday } from 'date-fns'
import { useApp } from '../lib/AppContext'
import { useMealLogs } from '../hooks/useMealLogs'
import FoodSearchDrawer from '../components/FoodSearchDrawer'

const MEALS = [
  { id: 'breakfast', label: 'Breakfast', icon: '🌅', time: '6am–11am' },
  { id: 'lunch', label: 'Lunch', icon: '☀️', time: '11am–4pm' },
  { id: 'snacks', label: 'Snacks', icon: '🍎', time: '4pm–7pm' },
  { id: 'dinner', label: 'Dinner', icon: '🌙', time: '7pm–12am' },
]

export default function Dashboard() {
  const { currentUser } = useApp()
  const navigate = useNavigate()
  const { getLogsForDate, addLog, deleteLog, updatePortions } = useMealLogs()

  const [date, setDate] = useState(new Date())
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [activeMealSlot, setActiveMealSlot] = useState(null)
  const [expandedMeals, setExpandedMeals] = useState({ breakfast: true, lunch: true, snacks: true, dinner: true })

  useEffect(() => {
    if (!currentUser) { navigate('/'); return }
    fetchLogs()
  }, [currentUser, date])

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const data = await getLogsForDate(currentUser.id, date)
      setLogs(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleAddFood = async (food, portions) => {
    try {
      const newLog = await addLog(currentUser.id, date, activeMealSlot, food, portions)
      setLogs(prev => [...prev, newLog])
      setDrawerOpen(false)
    } catch (e) {
      console.error(e)
    }
  }

  const handleDelete = async (logId) => {
    try {
      await deleteLog(logId)
      setLogs(prev => prev.filter(l => l.id !== logId))
    } catch (e) {
      console.error(e)
    }
  }

  const handlePortionChange = async (log, delta) => {
    const steps = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5]
    const idx = steps.indexOf(log.portions)
    const newPortions = delta > 0
      ? steps[Math.min(idx + 1, steps.length - 1)]
      : steps[Math.max(idx - 1, 0)]
    if (newPortions === log.portions) return
    try {
      const updated = await updatePortions(log.id, newPortions)
      setLogs(prev => prev.map(l => l.id === log.id ? updated : l))
    } catch (e) {
      console.error(e)
    }
  }

  const openDrawer = (mealSlot) => {
    if (!isToday(date)) return
    setActiveMealSlot(mealSlot)
    setDrawerOpen(true)
  }

  const logsForSlot = (slot) => logs.filter(l => l.meal_slot === slot)

  const totalCal = logs.reduce((sum, l) => sum + (l.total_calories || 0), 0)
  const totalProtein = logs.reduce((sum, l) => sum + (l.total_protein_g || 0), 0)
  const totalCarbs = logs.reduce((sum, l) => sum + (l.total_carbs_g || 0), 0)
  const totalFat = logs.reduce((sum, l) => sum + (l.total_fat_g || 0), 0)

  const isCurrentDay = isToday(date)

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0a0a14',
      paddingBottom: '80px',
      fontFamily: '"Nunito", system-ui, sans-serif',
      color: '#fff',
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(180deg, #111827 0%, #0a0a14 100%)',
        padding: '1rem 1.25rem 0',
        position: 'sticky', top: 0, zIndex: 50,
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        {/* User + date nav */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '50%',
              background: `linear-gradient(135deg, ${currentUser?.color}, ${currentUser?.accent})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: '0.9rem',
            }}>
              {currentUser?.initial}
            </div>
            <div>
              <p style={{ margin: 0, fontWeight: 700, fontSize: '1rem' }}>{currentUser?.name}</p>
              <p style={{ margin: 0, fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)' }}>
                {isCurrentDay ? 'Today' : format(date, 'EEE, d MMM')}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button onClick={() => setDate(d => subDays(d, 1))} style={navBtnStyle}>‹</button>
            {!isCurrentDay && (
              <button onClick={() => setDate(new Date())} style={{ ...navBtnStyle, fontSize: '0.65rem', padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>
                Today
              </button>
            )}
            <button
              onClick={() => setDate(d => addDays(d, 1))}
              disabled={isCurrentDay}
              style={{ ...navBtnStyle, opacity: isCurrentDay ? 0.3 : 1 }}
            >›</button>
          </div>
        </div>

        {/* Daily total */}
        <div style={{
          background: 'rgba(255,255,255,0.04)',
          borderRadius: '1rem',
          padding: '0.85rem 1rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div>
            <span style={{ fontSize: '2rem', fontWeight: 800, color: currentUser?.color }}>
              {Math.round(totalCal)}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', marginLeft: '4px' }}>kcal</span>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            {[
              { label: 'Protein', val: totalProtein, unit: 'g' },
              { label: 'Carbs', val: totalCarbs, unit: 'g' },
              { label: 'Fat', val: totalFat, unit: 'g' },
            ].map(m => (
              <div key={m.label} style={{ textAlign: 'center' }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: '#fff' }}>
                  {Math.round(m.val * 10) / 10}{m.unit}
                </p>
                <p style={{ margin: 0, fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)' }}>{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Meal cards */}
      <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {MEALS.map(meal => {
          const mealLogs = logsForSlot(meal.id)
          const mealCal = mealLogs.reduce((s, l) => s + (l.total_calories || 0), 0)
          const expanded = expandedMeals[meal.id]

          return (
            <div key={meal.id} style={{
              background: '#111827',
              borderRadius: '1.25rem',
              border: '1px solid rgba(255,255,255,0.08)',
              overflow: 'hidden',
            }}>
              {/* Meal header */}
              <div
                onClick={() => setExpandedMeals(e => ({ ...e, [meal.id]: !e[meal.id] }))}
                style={{
                  padding: '0.85rem 1rem',
                  display: 'flex', alignItems: 'center',
                  cursor: 'pointer',
                  gap: '0.75rem',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>{meal.icon}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem' }}>{meal.label}</p>
                  <p style={{ margin: 0, fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)' }}>{meal.time}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  {mealCal > 0 && (
                    <span style={{ fontWeight: 700, color: currentUser?.color, fontSize: '0.95rem' }}>
                      {Math.round(mealCal)} kcal
                    </span>
                  )}
                  {mealLogs.length > 0 && (
                    <p style={{ margin: 0, fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)' }}>
                      {mealLogs.length} item{mealLogs.length !== 1 ? 's' : ''}
                    </p>
                  )}
                </div>
                <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', marginLeft: '0.25rem' }}>
                  {expanded ? '▲' : '▼'}
                </span>
              </div>

              {/* Items list */}
              {expanded && (
                <div style={{ padding: '0 1rem' }}>
                  {mealLogs.map(log => (
                    <div key={log.id} style={{
                      display: 'flex', alignItems: 'center',
                      padding: '0.6rem 0',
                      borderTop: '1px solid rgba(255,255,255,0.05)',
                      gap: '0.5rem',
                    }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{
                          margin: 0, fontSize: '0.85rem', fontWeight: 600,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                        }}>{log.food_name}</p>
                        <p style={{ margin: 0, fontSize: '0.68rem', color: 'rgba(255,255,255,0.35)' }}>
                          {log.portion_desc}
                        </p>
                      </div>

                      {/* Portion stepper */}
                      {isCurrentDay && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <button
                            onClick={() => handlePortionChange(log, -1)}
                            style={smallBtnStyle}
                          >−</button>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, minWidth: '1.5rem', textAlign: 'center' }}>
                            ×{log.portions}
                          </span>
                          <button
                            onClick={() => handlePortionChange(log, 1)}
                            style={{ ...smallBtnStyle, background: `${currentUser?.color}30` }}
                          >+</button>
                        </div>
                      )}
                      {!isCurrentDay && (
                        <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>×{log.portions}</span>
                      )}

                      <div style={{ textAlign: 'right', minWidth: '52px' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: currentUser?.color }}>
                          {Math.round(log.total_calories)}
                        </span>
                        <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)' }}> kcal</span>
                      </div>

                      {isCurrentDay && (
                        <button
                          onClick={() => handleDelete(log.id)}
                          style={{
                            background: 'rgba(255,59,48,0.15)', border: 'none',
                            borderRadius: '0.4rem', padding: '0.3rem 0.45rem',
                            cursor: 'pointer', color: '#FF3B30', fontSize: '0.75rem',
                          }}
                        >🗑</button>
                      )}
                    </div>
                  ))}

                  {/* Add button */}
                  {isCurrentDay && (
                    <button
                      onClick={() => openDrawer(meal.id)}
                      style={{
                        width: '100%',
                        background: 'none',
                        border: `1px dashed ${currentUser?.color}50`,
                        borderRadius: '0.75rem',
                        padding: '0.6rem',
                        cursor: 'pointer',
                        color: currentUser?.color,
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        margin: '0.5rem 0 0.75rem',
                        fontFamily: 'inherit',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                      }}
                    >
                      <span style={{ fontSize: '1rem' }}>+</span> Add food
                    </button>
                  )}
                  {!isCurrentDay && mealLogs.length === 0 && (
                    <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.8rem', padding: '0.5rem 0 0.75rem', textAlign: 'center' }}>
                      Nothing logged
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <FoodSearchDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onAdd={handleAddFood}
        mealSlot={activeMealSlot}
        userColor={currentUser?.color}
      />
    </div>
  )
}

const navBtnStyle = {
  background: 'rgba(255,255,255,0.08)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '0.5rem',
  color: '#fff',
  fontSize: '1.1rem',
  width: '32px', height: '32px',
  cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}

const smallBtnStyle = {
  width: '24px', height: '24px',
  background: 'rgba(255,255,255,0.08)',
  border: 'none', borderRadius: '4px',
  color: '#fff', fontSize: '0.9rem',
  cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}
