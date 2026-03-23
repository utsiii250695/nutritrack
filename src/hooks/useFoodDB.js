import { useState, useEffect, useCallback, useRef } from 'react'

let cachedData = null

export function useFoodDB() {
  const [foods, setFoods] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const indexRef = useRef({})

  useEffect(() => {
    if (cachedData) {
      setFoods(cachedData.foods)
      setCategories(cachedData.categories)
      indexRef.current = cachedData.search_index
      setLoading(false)
      return
    }
    fetch('/nutritrack/foods.json')
      .then(r => r.json())
      .then(data => {
        cachedData = data
        setFoods(data.foods)
        setCategories(data.categories)
        indexRef.current = data.search_index
        setLoading(false)
      })
  }, [])

  const search = useCallback((query, category = null, limit = 20) => {
    if (!query && !category) return []
    const q = query.toLowerCase().trim()
    const tokens = q.split(/\s+/).filter(Boolean)

    const results = []
    for (const food of foods) {
      if (category && food.category !== category) continue

      const nameLower = food.name.toLowerCase()
      const foodTokens = indexRef.current[food.id] || []

      let score = 0
      if (!q) {
        score = 1
      } else if (nameLower === q) {
        score = 200
      } else if (nameLower.startsWith(q)) {
        score = 150
      } else if (nameLower.includes(q)) {
        score = 100
      } else {
        // token overlap
        const matched = tokens.filter(t =>
          foodTokens.some(ft => ft.startsWith(t))
        )
        score = matched.length * 20
        // partial name match per token
        for (const t of tokens) {
          if (nameLower.includes(t)) score += 30
        }
      }

      if (score > 0) results.push({ score, food })
    }

    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(r => r.food)
  }, [foods])

  const getById = useCallback((id) => {
    return foods.find(f => f.id === id) || null
  }, [foods])

  return { foods, categories, loading, search, getById }
}
