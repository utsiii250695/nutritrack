import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { format } from 'date-fns'

export function useMealLogs() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Fetch all logs for a user on a specific date
  const getLogsForDate = useCallback(async (userId, date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    const { data, error } = await supabase
      .from('meal_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('date', dateStr)
      .order('logged_at', { ascending: true })
    if (error) throw error
    return data || []
  }, [])

  // Fetch logs for both users on a date (for comparison)
  const getAllLogsForDate = useCallback(async (date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    const { data, error } = await supabase
      .from('meal_logs')
      .select('*')
      .eq('date', dateStr)
      .order('logged_at', { ascending: true })
    if (error) throw error
    return data || []
  }, [])

  // Add a food item to a meal slot
  const addLog = useCallback(async (userId, date, mealSlot, food, portions) => {
    setLoading(true)
    setError(null)
    try {
      const dateStr = format(date, 'yyyy-MM-dd')
      const { data, error } = await supabase
        .from('meal_logs')
        .insert({
          user_id: userId,
          date: dateStr,
          meal_slot: mealSlot,
          food_id: food.id,
          food_name: food.name,
          category: food.category,
          portion_desc: food.portion_desc,
          base_calories: food.calories,
          base_protein_g: food.protein_g,
          base_carbs_g: food.carbs_g,
          base_fat_g: food.fat_g,
          base_fiber_g: food.fiber_g,
          portions: portions,
        })
        .select()
        .single()
      if (error) throw error
      return data
    } catch (e) {
      setError(e.message)
      throw e
    } finally {
      setLoading(false)
    }
  }, [])

  // Update portions for an existing log entry
  const updatePortions = useCallback(async (logId, portions) => {
    setLoading(true)
    setError(null)
    try {
      const { data, error } = await supabase
        .from('meal_logs')
        .update({ portions })
        .eq('id', logId)
        .select()
        .single()
      if (error) throw error
      return data
    } catch (e) {
      setError(e.message)
      throw e
    } finally {
      setLoading(false)
    }
  }, [])

  // Delete a log entry
  const deleteLog = useCallback(async (logId) => {
    setLoading(true)
    setError(null)
    try {
      const { error } = await supabase
        .from('meal_logs')
        .delete()
        .eq('id', logId)
      if (error) throw error
    } catch (e) {
      setError(e.message)
      throw e
    } finally {
      setLoading(false)
    }
  }, [])

  // Get daily summaries for last N days for a user
  const getDailySummaries = useCallback(async (userId, days = 30) => {
    const since = format(
      new Date(Date.now() - days * 24 * 60 * 60 * 1000),
      'yyyy-MM-dd'
    )
    const { data, error } = await supabase
      .from('meal_logs')
      .select('date, total_calories, total_protein_g, total_carbs_g, total_fat_g, total_fiber_g, meal_slot')
      .eq('user_id', userId)
      .gte('date', since)
      .order('date', { ascending: true })
    if (error) throw error

    // Group by date
    const byDate = {}
    for (const row of data || []) {
      if (!byDate[row.date]) {
        byDate[row.date] = {
          date: row.date,
          total_calories: 0,
          total_protein_g: 0,
          total_carbs_g: 0,
          total_fat_g: 0,
          total_fiber_g: 0,
          meals_logged: new Set(),
        }
      }
      byDate[row.date].total_calories += row.total_calories
      byDate[row.date].total_protein_g += row.total_protein_g
      byDate[row.date].total_carbs_g += row.total_carbs_g
      byDate[row.date].total_fat_g += row.total_fat_g
      byDate[row.date].total_fiber_g += row.total_fiber_g
      byDate[row.date].meals_logged.add(row.meal_slot)
    }

    return Object.values(byDate).map(d => ({
      ...d,
      total_calories: Math.round(d.total_calories * 10) / 10,
      total_protein_g: Math.round(d.total_protein_g * 10) / 10,
      total_carbs_g: Math.round(d.total_carbs_g * 10) / 10,
      total_fat_g: Math.round(d.total_fat_g * 10) / 10,
      total_fiber_g: Math.round(d.total_fiber_g * 10) / 10,
      meals_logged: d.meals_logged.size,
    }))
  }, [])

  // Get top foods for a user
  const getTopFoods = useCallback(async (userId, limit = 10) => {
    const { data, error } = await supabase
      .from('meal_logs')
      .select('food_id, food_name, category, total_calories')
      .eq('user_id', userId)
    if (error) throw error

    const counts = {}
    for (const row of data || []) {
      if (!counts[row.food_id]) {
        counts[row.food_id] = { food_name: row.food_name, category: row.category, count: 0, total_cal: 0 }
      }
      counts[row.food_id].count++
      counts[row.food_id].total_cal += row.total_calories
    }
    return Object.entries(counts)
      .map(([id, v]) => ({ food_id: id, ...v, avg_cal: Math.round(v.total_cal / v.count) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
  }, [])

  // Get meal slot breakdown (avg calories per slot)
  const getMealSlotStats = useCallback(async (userId, days = 30) => {
    const since = format(new Date(Date.now() - days * 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
    const { data, error } = await supabase
      .from('meal_logs')
      .select('date, meal_slot, total_calories')
      .eq('user_id', userId)
      .gte('date', since)
    if (error) throw error

    const slots = { breakfast: [], lunch: [], snacks: [], dinner: [] }
    const byDateSlot = {}
    for (const row of data || []) {
      const key = `${row.date}_${row.meal_slot}`
      if (!byDateSlot[key]) byDateSlot[key] = { slot: row.meal_slot, total: 0 }
      byDateSlot[key].total += row.total_calories
    }
    for (const v of Object.values(byDateSlot)) {
      if (slots[v.slot]) slots[v.slot].push(v.total)
    }
    return Object.entries(slots).map(([slot, vals]) => ({
      slot,
      avg: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0,
      days_logged: vals.length,
    }))
  }, [])

  return {
    loading, error,
    getLogsForDate, getAllLogsForDate,
    addLog, updatePortions, deleteLog,
    getDailySummaries, getTopFoods, getMealSlotStats,
  }
}
