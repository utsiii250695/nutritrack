import { useState, useEffect, useRef, useCallback } from 'react'
import { useFoodDB } from '../hooks/useFoodDB'

const PORTION_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5]

export default function FoodSearchDrawer({ isOpen, onClose, onAdd, mealSlot, userColor }) {
  const { search, categories, loading } = useFoodDB()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [selectedFood, setSelectedFood] = useState(null)
  const [portions, setPortions] = useState(1)
  const [activeCategory, setActiveCategory] = useState(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setResults([])
      setSelectedFood(null)
      setPortions(1)
      setActiveCategory(null)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed && !activeCategory) {
      setResults([])
      return
    }
    const res = search(trimmed, activeCategory, 30)
    setResults(res)
  }, [query, activeCategory, search])

  const handleAdd = () => {
    if (!selectedFood) return
    onAdd(selectedFood, portions)
    setSelectedFood(null)
    setQuery('')
    setResults([])
    setPortions(1)
  }

  const adjustPortions = (delta) => {
    const idx = PORTION_STEPS.indexOf(portions)
    if (delta > 0) setPortions(PORTION_STEPS[Math.min(idx + 1, PORTION_STEPS.length - 1)])
    else setPortions(PORTION_STEPS[Math.max(idx - 1, 0)])
  }

  const MEAL_LABELS = { breakfast: 'Breakfast', lunch: 'Lunch', snacks: 'Snacks', dinner: 'Dinner' }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.7)',
          zIndex: 200,
          backdropFilter: 'blur(4px)',
        }}
      />

      {/* Drawer */}
      <div style={{
        position: 'fixed',
        bottom: 0, left: 0, right: 0,
        background: '#111827',
        borderRadius: '1.5rem 1.5rem 0 0',
        zIndex: 201,
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: '"Nunito", system-ui, sans-serif',
        paddingBottom: 'env(safe-area-inset-bottom)',
        animation: 'slideUp 0.25s ease',
      }}>
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '0.75rem 0 0' }}>
          <div style={{ width: '40px', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.2)' }} />
        </div>

        {/* Header */}
        <div style={{ padding: '0.75rem 1.25rem 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ margin: 0, color: '#fff', fontSize: '1.1rem', fontWeight: 700 }}>
              Add to {MEAL_LABELS[mealSlot]}
            </h3>
            <p style={{ margin: '0.1rem 0 0', color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem' }}>
              970 Indian veg foods
            </p>
          </div>
          <button onClick={onClose} style={{
            background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%',
            width: '32px', height: '32px', cursor: 'pointer', color: '#fff', fontSize: '1rem',
          }}>✕</button>
        </div>

        {/* Search input */}
        <div style={{ padding: '0.75rem 1.25rem' }}>
          <div style={{
            background: 'rgba(255,255,255,0.07)',
            borderRadius: '0.75rem',
            display: 'flex', alignItems: 'center',
            padding: '0 1rem',
            border: '1px solid rgba(255,255,255,0.1)',
          }}>
            <span style={{ fontSize: '1rem', opacity: 0.5, marginRight: '0.5rem' }}>🔍</span>
            <input
              ref={inputRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search dal, paratha, thepla..."
              style={{
                flex: 1, background: 'none', border: 'none', outline: 'none',
                color: '#fff', fontSize: '1rem', padding: '0.75rem 0',
                fontFamily: 'inherit',
              }}
            />
            {query && (
              <button onClick={() => setQuery('')} style={{
                background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)',
                cursor: 'pointer', fontSize: '1rem', padding: 0,
              }}>✕</button>
            )}
          </div>
        </div>

        {/* Category chips */}
        <div style={{
          display: 'flex', gap: '0.5rem',
          padding: '0 1.25rem 0.75rem',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}>
          <button
            onClick={() => setActiveCategory(null)}
            style={{
              flexShrink: 0,
              padding: '0.35rem 0.85rem',
              borderRadius: '2rem',
              border: 'none',
              background: !activeCategory ? userColor : 'rgba(255,255,255,0.08)',
              color: !activeCategory ? '#fff' : 'rgba(255,255,255,0.6)',
              fontSize: '0.75rem', fontWeight: 600,
              cursor: 'pointer', transition: 'all 0.15s',
            }}
          >All</button>
          {categories.map(cat => (
            <button
              key={cat.name}
              onClick={() => setActiveCategory(activeCategory === cat.name ? null : cat.name)}
              style={{
                flexShrink: 0,
                padding: '0.35rem 0.85rem',
                borderRadius: '2rem',
                border: 'none',
                background: activeCategory === cat.name ? userColor : 'rgba(255,255,255,0.08)',
                color: activeCategory === cat.name ? '#fff' : 'rgba(255,255,255,0.6)',
                fontSize: '0.75rem', fontWeight: 600,
                cursor: 'pointer', transition: 'all 0.15s',
              }}
            >
              {cat.emoji} {cat.name}
            </button>
          ))}
        </div>

        {/* Selected food — portion picker */}
        {selectedFood && (
          <div style={{
            margin: '0 1.25rem 0.75rem',
            background: `${userColor}20`,
            border: `1px solid ${userColor}50`,
            borderRadius: '1rem',
            padding: '1rem',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
              <div>
                <p style={{ margin: 0, color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>{selectedFood.name}</p>
                <p style={{ margin: '0.15rem 0 0', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem' }}>
                  {selectedFood.portion_desc}
                </p>
              </div>
              <button onClick={() => setSelectedFood(null)} style={{
                background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)',
                cursor: 'pointer', fontSize: '0.9rem',
              }}>✕</button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button onClick={() => adjustPortions(-1)} style={{
                  width: '36px', height: '36px', borderRadius: '50%',
                  background: 'rgba(255,255,255,0.1)', border: 'none',
                  color: '#fff', fontSize: '1.2rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>−</button>
                <span style={{ color: '#fff', fontWeight: 800, fontSize: '1.3rem', minWidth: '2rem', textAlign: 'center' }}>
                  {portions}
                </span>
                <button onClick={() => adjustPortions(1)} style={{
                  width: '36px', height: '36px', borderRadius: '50%',
                  background: userColor, border: 'none',
                  color: '#fff', fontSize: '1.2rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>+</button>
              </div>

              <div style={{ flex: 1, textAlign: 'right' }}>
                <span style={{ color: userColor, fontWeight: 800, fontSize: '1.4rem' }}>
                  {Math.round(selectedFood.calories * portions)}
                </span>
                <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', marginLeft: '4px' }}>kcal</span>
              </div>

              <button onClick={handleAdd} style={{
                background: userColor, border: 'none', borderRadius: '0.75rem',
                padding: '0.6rem 1.2rem', color: '#fff',
                fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                fontFamily: 'inherit',
              }}>Add ✓</button>
            </div>
          </div>
        )}

        {/* Results list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 1.25rem 1rem' }}>
          {loading && (
            <p style={{ color: 'rgba(255,255,255,0.4)', textAlign: 'center', padding: '2rem' }}>Loading foods…</p>
          )}

          {!loading && results.length === 0 && (query || activeCategory) && (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <p style={{ color: 'rgba(255,255,255,0.4)', margin: 0 }}>No results for "{query}"</p>
              <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.8rem', margin: '0.5rem 0 0' }}>
                Try: dal, paratha, sabzi, mithai…
              </p>
            </div>
          )}

          {!loading && results.length === 0 && !query && !activeCategory && (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <p style={{ color: 'rgba(255,255,255,0.3)', margin: 0, fontSize: '0.9rem' }}>
                Type to search or pick a category above
              </p>
            </div>
          )}

          {results.map(food => (
            <button
              key={food.id}
              onClick={() => setSelectedFood(food)}
              style={{
                width: '100%',
                background: selectedFood?.id === food.id
                  ? `${userColor}20`
                  : 'rgba(255,255,255,0.03)',
                border: selectedFood?.id === food.id
                  ? `1px solid ${userColor}60`
                  : '1px solid rgba(255,255,255,0.06)',
                borderRadius: '0.75rem',
                padding: '0.75rem 1rem',
                cursor: 'pointer',
                marginBottom: '0.4rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                textAlign: 'left',
                transition: 'all 0.15s',
                fontFamily: 'inherit',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  margin: 0, color: '#fff', fontWeight: 600,
                  fontSize: '0.9rem', whiteSpace: 'nowrap',
                  overflow: 'hidden', textOverflow: 'ellipsis',
                }}>{food.name}</p>
                <p style={{
                  margin: '0.15rem 0 0',
                  color: 'rgba(255,255,255,0.4)',
                  fontSize: '0.72rem',
                }}>{food.category} · {food.portion_desc}</p>
              </div>
              <div style={{ textAlign: 'right', marginLeft: '1rem', flexShrink: 0 }}>
                <span style={{ color: userColor, fontWeight: 700, fontSize: '1rem' }}>
                  {food.calories}
                </span>
                <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.7rem', display: 'block' }}>kcal</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </>
  )
}
