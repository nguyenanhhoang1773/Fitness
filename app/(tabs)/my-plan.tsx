import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, SafeAreaView, StatusBar, Modal, KeyboardAvoidingView, Platform,
  ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { useAuth } from '@clerk/clerk-expo'
import { useRouter } from 'expo-router'
import { colors } from '../../constants/colors'
import { useApi } from '../../lib/api'
import { useAppStore } from '../../store/useAppStore'
import type { AIPlan, Exercise, FoodItem } from '../../store/useAppStore'
import GeneratePlanModal from '../../components/ai/GeneratePlanModal'

// ─── Local types ──────────────────────────────────────────────────────────────

type EditMealState = {
  dayLabel: string; mealType: 'breakfast' | 'lunch' | 'dinner'
  itemIdx: number; serving: string; originalItem: FoodItem
}

type ReplaceState =
  | { kind: 'exercise'; dayLabel: string; itemIdx: number; originalItem: Exercise }
  | { kind: 'food'; dayLabel: string; mealType: 'breakfast' | 'lunch' | 'dinner'; itemIdx: number; originalItem: FoodItem }

type ExerciseCandidate = {
  _id: string; name: string; name_vi?: string; muscle_group: string; difficulty: string
  equipment: string; calories_burn_per_min: number
}

type FoodCandidate = {
  _id?: string; food_id?: number; name: string; category: string
  calories_100g: number; protein_100g: number; carb_100g: number; fat_100g: number; fiber_100g?: number
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

function startOfDay(from = new Date()): Date {
  const d = new Date(from)
  d.setHours(0, 0, 0, 0)
  return d
}

function addDays(from: Date, days: number): Date {
  const d = new Date(from)
  d.setDate(from.getDate() + days)
  return d
}

function dateFromKey(value?: string): Date | null {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

function getPlanDates(plan: AIPlan | null, fallback = new Date()): Date[] {
  const firstDate = dateFromKey(plan?.week_start)
    ?? dateFromKey(plan?.workout_days?.[0]?.date)
    ?? startOfDay(fallback)
  return Array.from({ length: 7 }, (_, idx) => addDays(firstDate, idx))
}

function getDateIdxInPlan(dates: Date[], date = new Date()): number {
  const key = toDateStr(date)
  return dates.findIndex(day => toDateStr(day) === key)
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function toShortDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

const GOAL_ADJUSTMENT: Record<string, number> = {
  'giảm cân': -400, 'tăng cân': +350, 'tăng cơ giảm mỡ': -100, 'duy trì': 0,
}

const MEAL_LABELS: Record<string, { label: string; color: string; iconColor: string }> = {
  breakfast: { label: 'Sáng', color: colors.iconYellow, iconColor: '#F59E0B' },
  lunch:     { label: 'Trưa', color: colors.iconGreen,  iconColor: '#10B981' },
  dinner:    { label: 'Tối',  color: colors.iconTeal,   iconColor: '#0891B2' },
}

const FOCUS_CFG: Record<string, { icon: React.ComponentProps<typeof Ionicons>['name']; color: string }> = {
  'Nghỉ ngơi':         { icon: 'moon-outline',         color: colors.textMuted },
  'Cardio':            { icon: 'heart-outline',         color: '#F59E0B' },
  'Cardio + Sức mạnh': { icon: 'fitness-outline',       color: '#F59E0B' },
  'Ngực':              { icon: 'barbell-outline',        color: '#3B82F6' },
  'Chân':              { icon: 'walk-outline',           color: '#10B981' },
  'Core':              { icon: 'fitness-outline',        color: colors.primary },
  'Lưng':              { icon: 'body-outline',           color: '#3B82F6' },
  'Vai':               { icon: 'body-outline',           color: '#3B82F6' },
  'Mông':              { icon: 'walk-outline',           color: '#10B981' },
  'Tay':               { icon: 'barbell-outline',        color: '#3B82F6' },
  'Toàn thân':         { icon: 'accessibility-outline',  color: colors.primary },
}

const MUSCLE_ICON: Record<string, React.ComponentProps<typeof Ionicons>['name']> = {
  'Ngực': 'barbell-outline', 'Chân': 'walk-outline', 'Core': 'fitness-outline',
  'Lưng': 'body-outline', 'Cardio': 'heart-outline', 'Toàn thân': 'accessibility-outline',
  'Vai': 'body-outline', 'Mông': 'walk-outline', 'Tay': 'barbell-outline',
}

type FoodCategoryCfg = {
  label: string; icon: React.ComponentProps<typeof Ionicons>['name']
  iconBg: string; iconColor: string; badgeColor: string; badgeText: string
}
const FOOD_CATEGORY_CFG: Record<string, FoodCategoryCfg> = {
  'Món chính':       { label: 'Món chính',   icon: 'restaurant-outline', iconBg: '#DBEAFE', iconColor: '#3B82F6', badgeColor: '#DBEAFE', badgeText: '#3B82F6' },
  'Nước uống':       { label: 'Nước uống',   icon: 'cafe-outline',       iconBg: '#E0F2FE', iconColor: '#0284C7', badgeColor: '#E0F2FE', badgeText: '#0284C7' },
  'Món rau':         { label: 'Rau / Salad', icon: 'leaf-outline',       iconBg: '#D1FAE5', iconColor: '#10B981', badgeColor: '#D1FAE5', badgeText: '#10B981' },
  'Món tráng miệng': { label: 'Tráng miệng', icon: 'nutrition-outline',  iconBg: '#FCE7F3', iconColor: '#DB2777', badgeColor: '#FCE7F3', badgeText: '#DB2777' },
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MyPlanScreen() {
  const { aiPlan, setAIPlan } = useAppStore()
  const { authFetch }         = useApi()
  const { isSignedIn }        = useAuth()
  const router                = useRouter()
  const authFetchRef          = useRef(authFetch)

  const [now, setNow] = useState(() => new Date())
  const todayKey      = toDateStr(now)
  const weekDates     = getPlanDates(aiPlan, now)
  const todayIdx      = getDateIdxInPlan(weekDates, now)
  const weekRange     = `${toShortDate(weekDates[0])} - ${toShortDate(weekDates[6])}`

  const [tab,          setTab]          = useState<'workout' | 'meal'>('workout')
  const [expandedDay,  setExpanded]     = useState<number | null>(0)
  const [showModal,    setShowModal]    = useState(false)
  const [editMeal,     setEditMeal]     = useState<EditMealState | null>(null)
  const [replaceItem,  setReplaceItem]  = useState<ReplaceState | null>(null)
  const [replaceQuery, setReplaceQuery] = useState('')
  const [replaceLoading, setReplaceLoading] = useState(false)
  const [exerciseOptions, setExerciseOptions] = useState<ExerciseCandidate[]>([])
  const [foodOptions, setFoodOptions] = useState<FoodCandidate[]>([])
  const [showInsights, setShowInsights] = useState(false)

  useEffect(() => {
    authFetchRef.current = authFetch
  }, [authFetch])

  const refreshLatestPlan = useCallback(() => {
    if (!isSignedIn) return
    authFetchRef.current<{ planData: AIPlan }>('/api/ai-plan/latest')
      .then(data => { if (data?.planData) setAIPlan(data.planData) })
      .catch(() => {})
  }, [isSignedIn, setAIPlan])

  useFocusEffect(useCallback(() => {
    const freshNow = new Date()
    setNow(freshNow)
    refreshLatestPlan()
    const refreshTimer = setInterval(refreshLatestPlan, 30000)
    return () => clearInterval(refreshTimer)
  }, [refreshLatestPlan]))

  useEffect(() => {
    const timer = setInterval(() => {
      const freshNow = new Date()
      setNow(prev => toDateStr(prev) === toDateStr(freshNow) ? prev : freshNow)
    }, 60000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const idx = getDateIdxInPlan(weekDates, now)
    setExpanded(idx >= 0 ? idx : 0)
  }, [todayKey, aiPlan?.week_start])

  // ── Derived stats ─────────────────────────────────────────────────────────
  const totalWorkoutDays = aiPlan?.workout_days.filter(d => d.type === 'workout').length ?? 0
  const totalMins        = aiPlan?.workout_days.reduce((s, d) => s + d.duration, 0) ?? 0
  const totalCalBurn     = Math.round(aiPlan?.workout_days.reduce((s, d) => s + d.calBurn, 0) ?? 0)

  const insights = aiPlan ? {
    bmr:             Math.round(aiPlan.health_metrics.bmr),
    tdee:            Math.round(aiPlan.health_metrics.tdee),
    target_calories: Math.round(aiPlan.health_metrics.target_calories),
    adjustment:      Math.round(GOAL_ADJUSTMENT[aiPlan.goal] ?? 0),
    macro:           aiPlan.health_metrics.macro,
    bmi:             aiPlan.health_metrics.bmi,
    bmi_status:      aiPlan.health_metrics.bmi_status,
    plan_label:      aiPlan.plan_label,
    weekly_summary:  aiPlan.weekly_summary,
    explanation:     aiPlan.explanation,
    warning:         aiPlan.warning,
  } : null

  // ── Meal editing ──────────────────────────────────────────────────────────

  function openEditMeal(dayLabel: string, mealType: 'breakfast' | 'lunch' | 'dinner', itemIdx: number, item: FoodItem) {
    setEditMeal({ dayLabel, mealType, itemIdx, serving: String(item.serving_g), originalItem: item })
  }

  function openReplaceItem(state: ReplaceState) {
    setReplaceItem(state)
    setReplaceQuery('')
    setExerciseOptions([])
    setFoodOptions([])
  }

  useEffect(() => {
    if (!replaceItem) return
    let cancelled = false
    const timer = setTimeout(() => {
      setReplaceLoading(true)
      const path = replaceItem.kind === 'exercise'
        ? `/api/exercises?${new URLSearchParams({
            limit: '30',
            ...(replaceQuery ? { name: replaceQuery } : {}),
          })}`
        : `/api/foods?${new URLSearchParams({
            limit: '30',
            ...(replaceQuery ? { name: replaceQuery } : {}),
          })}`

      authFetchRef.current<any>(path)
        .then(data => {
          if (cancelled) return
          if (replaceItem.kind === 'exercise') setExerciseOptions(data.items ?? [])
          else setFoodOptions(data.items ?? [])
        })
        .catch(() => {
          if (cancelled) return
          if (replaceItem.kind === 'exercise') setExerciseOptions([])
          else setFoodOptions([])
        })
        .finally(() => { if (!cancelled) setReplaceLoading(false) })
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [replaceItem, replaceQuery])

  function applyMealEdit() {
    if (!editMeal || !aiPlan) return
    const newServing = parseFloat(editMeal.serving)
    if (isNaN(newServing) || newServing <= 0) { setEditMeal(null); return }
    const ratio    = newServing / editMeal.originalItem.serving_g
    const round1   = (n: number) => Math.round(n * 10) / 10
    const updItem: FoodItem = {
      ...editMeal.originalItem,
      serving_g: newServing,
      calories:  round1(editMeal.originalItem.calories  * ratio),
      protein_g: round1(editMeal.originalItem.protein_g * ratio),
      carb_g:    round1(editMeal.originalItem.carb_g    * ratio),
      fat_g:     round1(editMeal.originalItem.fat_g     * ratio),
    }
    const newPlan: AIPlan = {
      ...aiPlan,
      meal_days: aiPlan.meal_days.map(day => {
        if (day.label !== editMeal.dayLabel) return day
        const updated = day[editMeal.mealType].map((item, idx) =>
          idx === editMeal.itemIdx ? updItem : item,
        )
        const updDay = { ...day, [editMeal.mealType]: updated }
        const all    = [...updDay.breakfast, ...updDay.lunch, ...updDay.dinner]
        return {
          ...updDay,
          total_calories:  round1(all.reduce((s, f) => s + f.calories,  0)),
          total_protein_g: round1(all.reduce((s, f) => s + f.protein_g, 0)),
          total_carb_g:    round1(all.reduce((s, f) => s + f.carb_g,    0)),
          total_fat_g:     round1(all.reduce((s, f) => s + f.fat_g,     0)),
        }
      }),
    }
    setAIPlan(newPlan)
    setEditMeal(null)
  }

  function applyExerciseReplace(candidate: ExerciseCandidate) {
    if (!replaceItem || replaceItem.kind !== 'exercise' || !aiPlan) return
    const duration = replaceItem.originalItem.duration_min
    const calPerMin = Number(candidate.calories_burn_per_min) || 0
    const updatedExercise: Exercise = {
      id: candidate._id,
      name: candidate.name_vi || candidate.name,
      muscle: candidate.muscle_group || replaceItem.originalItem.muscle,
      difficulty: candidate.difficulty || replaceItem.originalItem.difficulty,
      equipment: candidate.equipment || replaceItem.originalItem.equipment,
      duration_min: duration,
      calories_burn: Math.round(calPerMin * duration),
    }
    const newPlan: AIPlan = {
      ...aiPlan,
      workout_days: aiPlan.workout_days.map(day => {
        if (day.label !== replaceItem.dayLabel) return day
        const exercises = day.exercises.map((ex, idx) =>
          idx === replaceItem.itemIdx ? updatedExercise : ex,
        )
        return {
          ...day,
          exercises,
          calBurn: exercises.reduce((sum, ex) => sum + ex.calories_burn, 0),
        }
      }),
    }
    setAIPlan(newPlan)
    setReplaceItem(null)
  }

  function applyFoodReplace(candidate: FoodCandidate) {
    if (!replaceItem || replaceItem.kind !== 'food' || !aiPlan) return
    const serving = replaceItem.originalItem.serving_g
    const ratio = serving / 100
    const round1 = (n: number) => Math.round(n * 10) / 10
    const updatedFood: FoodItem = {
      food_id: candidate.food_id ?? replaceItem.originalItem.food_id,
      name: candidate.name,
      serving_g: serving,
      calories: round1((candidate.calories_100g ?? 0) * ratio),
      protein_g: round1((candidate.protein_100g ?? 0) * ratio),
      carb_g: round1((candidate.carb_100g ?? 0) * ratio),
      fat_g: round1((candidate.fat_100g ?? 0) * ratio),
      fiber_g: round1((candidate.fiber_100g ?? 0) * ratio),
      category: candidate.category || replaceItem.originalItem.category,
    }
    const newPlan: AIPlan = {
      ...aiPlan,
      meal_days: aiPlan.meal_days.map(day => {
        if (day.label !== replaceItem.dayLabel) return day
        const updated = day[replaceItem.mealType].map((item, idx) =>
          idx === replaceItem.itemIdx ? updatedFood : item,
        )
        const updDay = { ...day, [replaceItem.mealType]: updated }
        const all = [...updDay.breakfast, ...updDay.lunch, ...updDay.dinner]
        return {
          ...updDay,
          total_calories: round1(all.reduce((s, f) => s + f.calories, 0)),
          total_protein_g: round1(all.reduce((s, f) => s + f.protein_g, 0)),
          total_carb_g: round1(all.reduce((s, f) => s + f.carb_g, 0)),
          total_fat_g: round1(all.reduce((s, f) => s + f.fat_g, 0)),
          total_fiber_g: round1(all.reduce((s, f) => s + (f.fiber_g ?? 0), 0)),
        }
      }),
    }
    setAIPlan(newPlan)
    setReplaceItem(null)
  }

  const previewCalories = editMeal
    ? Math.round(editMeal.originalItem.calories * (parseFloat(editMeal.serving) / editMeal.originalItem.serving_g) * 10) / 10
    : 0

  const openExerciseDetail = useCallback((ex: {
    name: string; muscle: string; difficulty: string; equipment: string; duration_min: number; calories_burn: number
  }) => {
    router.push({
      pathname: '/exercise-detail',
      params: {
        name: ex.name,
        muscle: ex.muscle,
        difficulty: ex.difficulty,
        equipment: ex.equipment,
        duration: String(ex.duration_min ?? 0),
        caloriesBurn: String(ex.calories_burn ?? 0),
      },
    } as any)
  }, [router])

  const openFoodDetail = useCallback((food: FoodItem) => {
    router.push({
      pathname: '/food-detail',
      params: {
        name: food.name,
        category: food.category ?? '',
        serving: String(food.serving_g ?? 0),
        calories: String(food.calories ?? 0),
        protein: String(food.protein_g ?? 0),
        carbs: String(food.carb_g ?? 0),
        fat: String(food.fat_g ?? 0),
        fiber: String(food.fiber_g ?? 0),
        isPerHundredG: 'false',
      },
    } as any)
  }, [router])

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity style={s.weekArrow}>
            <Ionicons name="chevron-back-outline" size={20} color={colors.dark} />
          </TouchableOpacity>
          <View style={{ alignItems: 'center' }}>
            <Text style={s.weekLabel}>Kế hoạch của tôi</Text>
            {aiPlan && <Text style={s.weekRange}>{weekRange} · {aiPlan.workout_location}</Text>}
          </View>
          <TouchableOpacity style={s.weekArrow}>
            <Ionicons name="chevron-forward-outline" size={20} color={colors.dark} />
          </TouchableOpacity>
        </View>

        {/* Health Metrics pills */}
        {aiPlan && (
          <View style={s.metricsRow}>
            <View style={s.metricPill}>
              <Ionicons name="body-outline" size={12} color={colors.primary} />
              <Text style={s.metricText}>BMI <Text style={s.metricBold}>{aiPlan.health_metrics.bmi}</Text></Text>
              <Text style={[s.metricBadge, { backgroundColor: '#FEF3C7', color: '#F59E0B' }]}>{aiPlan.health_metrics.bmi_status}</Text>
            </View>
            <View style={s.metricPill}>
              <Ionicons name="flame-outline" size={12} color="#10B981" />
              <Text style={s.metricText}><Text style={s.metricBold}>{aiPlan.health_metrics.target_calories}</Text> kcal</Text>
            </View>
            <View style={[s.metricPill, { backgroundColor: colors.iconPurple }]}>
              <Ionicons name="sparkles-outline" size={12} color={colors.primary} />
              <Text style={[s.metricText, { color: colors.primary, fontWeight: '700' }]}>{aiPlan.plan_label}</Text>
            </View>
          </View>
        )}

        {/* Stats */}
        <View style={s.statsRow}>
          <StatCard bg={colors.iconPurple} iconBg="#DDD6FE" iconColor={colors.primary}
            icon="barbell-outline" ghost="leaf-outline"
            value={totalWorkoutDays} label="buổi tập" />
          <StatCard bg={colors.iconOrange} iconBg="#FDE68A" iconColor="#F59E0B"
            icon="time-outline" ghost="time-outline"
            value={totalMins} label="phút" />
          <StatCard bg={colors.iconGreen} iconBg="#A7F3D0" iconColor="#10B981"
            icon="flame-outline" ghost="flame-outline"
            value={totalCalBurn} label="kcal đốt" />
        </View>

        {/* Model Insights */}
        {aiPlan && insights && (
          <View style={s.insightCard}>
            <TouchableOpacity style={s.insightHeader} onPress={() => setShowInsights(v => !v)} activeOpacity={0.8}>
              <View style={s.insightHeaderLeft}>
                <View style={[s.insightIconCircle, { backgroundColor: colors.iconPurple }]}>
                  <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
                </View>
                <Text style={s.insightTitle}>Mô hình AI phân tích</Text>
              </View>
              <Ionicons name={showInsights ? 'chevron-up-outline' : 'chevron-down-outline'} size={18} color={colors.textMuted} />
            </TouchableOpacity>

            {showInsights && (
              <View style={s.insightBody}>
                <View style={s.planLabelRow}>
                  <Ionicons name="flag-outline" size={14} color={colors.primary} />
                  <Text style={s.planLabelText}>Mục tiêu: <Text style={{ color: colors.primary, fontWeight: '800' }}>{insights.plan_label}</Text></Text>
                  <View style={[s.bmiChip, { backgroundColor: '#FEF3C7' }]}>
                    <Text style={[s.bmiChipText, { color: '#F59E0B' }]}>BMI {insights.bmi} · {insights.bmi_status}</Text>
                  </View>
                </View>

                <View style={s.insightDivider} />
                <Text style={s.insightSectionLabel}>Tính toán calo mục tiêu</Text>
                <View style={s.metricTable}>
                  <MetricRow icon="bed-outline"  iconColor="#6B7280" label="BMR (nghỉ ngơi)"
                    value={`${insights.bmr.toLocaleString()} kcal`} sub="Nhu cầu calo cơ bản" />
                  <MetricRow icon="walk-outline" iconColor="#3B82F6" label="TDEE (hoạt động)"
                    value={`${insights.tdee.toLocaleString()} kcal`} sub="Thực tế tiêu thụ mỗi ngày" />
                  <MetricRow
                    icon={insights.adjustment < 0 ? 'trending-down-outline' : insights.adjustment > 0 ? 'trending-up-outline' : 'remove-outline'}
                    iconColor={insights.adjustment < 0 ? '#F59E0B' : '#10B981'}
                    label="Điều chỉnh mục tiêu"
                    value={`${insights.adjustment > 0 ? '+' : ''}${insights.adjustment} kcal`}
                    sub={insights.plan_label}
                    valueColor={insights.adjustment < 0 ? '#F59E0B' : '#10B981'}
                  />
                </View>
                <View style={s.targetCalRow}>
                  <Ionicons name="flame-outline" size={16} color="#10B981" />
                  <Text style={s.targetCalLabel}>Calo mục tiêu / ngày</Text>
                  <Text style={s.targetCalValue}>{insights.target_calories.toLocaleString()} kcal</Text>
                </View>

                <View style={s.insightDivider} />
                <Text style={s.insightSectionLabel}>Phân bổ Macro</Text>
                {(() => {
                  const { protein_g, carbs_g, fat_g } = insights.macro
                  const pKcal = protein_g * 4, cKcal = carbs_g * 4, fKcal = fat_g * 9
                  const total = pKcal + cKcal + fKcal || 1
                  return (
                    <View style={s.macroBarSection}>
                      <MacroBar label="Protein" grams={protein_g} pct={Math.round(pKcal / total * 100)} color="#4ADE80" />
                      <MacroBar label="Carbs"   grams={carbs_g}   pct={Math.round(cKcal / total * 100)} color="#FBBF24" />
                      <MacroBar label="Fat"     grams={fat_g}     pct={Math.round(fKcal / total * 100)} color="#F87171" />
                    </View>
                  )
                })()}

                {insights.explanation ? (
                  <>
                    <View style={s.insightDivider} />
                    <Text style={s.insightSectionLabel}>Phân tích từ model</Text>
                    <Text style={s.explanationText}>{insights.explanation}</Text>
                  </>
                ) : null}
                {insights.warning ? (
                  <View style={s.warningRow}>
                    <Ionicons name="information-circle-outline" size={13} color={colors.textMuted} />
                    <Text style={s.warningText}>{insights.warning}</Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>
        )}

        {/* Weekly summary */}
        {aiPlan?.weekly_summary && (
          <View style={s.weeklySummaryCard}>
            <View style={s.weeklySummaryHeader}>
              <Ionicons name="bar-chart-outline" size={15} color={colors.primary} />
              <Text style={s.weeklySummaryTitle}>Tóm tắt tuần</Text>
            </View>
            <View style={s.weeklySummaryRow}>
              <View style={s.weeklyStat}>
                <Text style={s.weeklyStatVal}>{aiPlan.weekly_summary.avg_intake.toLocaleString()}</Text>
                <Text style={s.weeklyStatLabel}>kcal ăn TB</Text>
              </View>
              <View style={[s.weeklyStat, s.weeklyStatBorder]}>
                <Text style={[s.weeklyStatVal, { color: colors.primary }]}>{aiPlan.weekly_summary.avg_net.toLocaleString()}</Text>
                <Text style={s.weeklyStatLabel}>kcal net TB</Text>
              </View>
              <View style={[s.weeklyStat, s.weeklyStatBorder]}>
                <Text style={[s.weeklyStatVal, { color: '#F59E0B' }]}>{aiPlan.weekly_summary.avg_workout_cal}</Text>
                <Text style={s.weeklyStatLabel}>kcal đốt TB</Text>
              </View>
              <View style={[s.weeklyStat, s.weeklyStatBorder]}>
                <Text style={[s.weeklyStatVal, { color: '#10B981' }]}>{aiPlan.weekly_summary.avg_error_pct}%</Text>
                <Text style={s.weeklyStatLabel}>sai số TB</Text>
              </View>
            </View>
          </View>
        )}

        {/* Tab switch — only when plan exists */}
        {aiPlan && (
          <View style={s.tabSwitch}>
            <TouchableOpacity style={[s.tabBtn, tab === 'workout' && s.tabBtnActive]} onPress={() => setTab('workout')}>
              <Text style={[s.tabBtnText, tab === 'workout' && s.tabBtnTextActive]}>Bài tập</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.tabBtn, tab === 'meal' && s.tabBtnActive]} onPress={() => setTab('meal')}>
              <Text style={[s.tabBtnText, tab === 'meal' && s.tabBtnTextActive]}>Thực đơn</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Day list */}
        {aiPlan?.workout_days.map((wDay, idx) => {
          const currentDate = weekDates[idx] ?? new Date()
          const mDay   = aiPlan.meal_days[idx] ?? aiPlan.meal_days.find(m => m.label === wDay.label)
          const isOpen = expandedDay === idx
          const isRest = wDay.type === 'rest' || wDay.focus === 'Nghỉ ngơi'
          const count  = tab === 'workout'
            ? (isRest ? 0 : wDay.exercises.length)
            : (mDay ? mDay.breakfast.length + mDay.lunch.length + mDay.dinner.length : 0)
          const focusCfg = FOCUS_CFG[wDay.focus] ?? { icon: 'ellipse-outline' as any, color: colors.textMuted }

          return (
            <View key={`${wDay.label}-${idx}`} style={[s.dayCard, idx === todayIdx && s.dayCardToday]}>
              <TouchableOpacity
                style={s.dayRow}
                onPress={() => setExpanded(isOpen ? null : idx)}
                activeOpacity={0.72}
              >
                <View style={[s.dayBadge, !isRest && { backgroundColor: '#1E1B4B' }]}>
                  <Text style={[s.dayBadgeLabel, !isRest && { color: '#a78bfa' }]}>{wDay.label ?? DAY_LABELS[currentDate.getDay()]}</Text>
                  <Text style={[s.dayBadgeNum,   !isRest && { color: '#fff' }]}>{currentDate.getDate()}</Text>
                </View>
                <View style={s.dayMid}>
                  <View style={s.focusRow}>
                    <Ionicons name={focusCfg.icon} size={13} color={focusCfg.color} />
                    <Text style={[s.dayFocus, { color: isRest ? colors.textMuted : colors.dark }]}>{wDay.focus}</Text>
                  </View>
                  <Text style={s.dayMeta}>
                    {tab === 'workout'
                      ? `${wDay.duration} phút · ${Math.round(wDay.calBurn)} kcal`
                      : mDay ? `${mDay.total_calories} kcal · P${mDay.total_protein_g}g` : '—'
                    }
                  </Text>
                </View>
                <Ionicons
                  name={isOpen ? 'chevron-up-outline' : 'chevron-down-outline'}
                  size={16} color={colors.textMuted}
                />
              </TouchableOpacity>

              {isOpen && (
                <View style={s.detail}>
                  {tab === 'workout' ? (
                    wDay.exercises.map((ex, i) => (
                      <ExerciseRow
                        key={i}
                        ex={ex}
                        onPress={() => openExerciseDetail(ex)}
                        onReplace={() => openReplaceItem({ kind: 'exercise', dayLabel: wDay.label, itemIdx: i, originalItem: ex })}
                      />
                    ))
                  ) : (
                    mDay && (
                      <>
                        {(['breakfast', 'lunch', 'dinner'] as const).map(type => {
                          const items = mDay[type]
                          if (!items.length) return null
                          const cfg = MEAL_LABELS[type]
                          return (
                            <View key={type} style={s.mealSection}>
                              <View style={s.mealTypeHeader}>
                                <View style={[s.mealTypeIconCircle, { backgroundColor: cfg.color }]}>
                                  <Ionicons
                                    name={type === 'breakfast' ? 'sunny-outline' : type === 'lunch' ? 'partly-sunny-outline' : 'moon-outline'}
                                    size={13} color={cfg.iconColor}
                                  />
                                </View>
                                <Text style={[s.mealTypeText, { color: cfg.iconColor }]}>{cfg.label}</Text>
                                <View style={[s.mealCountBadge, { backgroundColor: cfg.color }]}>
                                  <Text style={[s.mealCountText, { color: cfg.iconColor }]}>{items.length} món</Text>
                                </View>
                              </View>
                              {items.map((f, i) => {
                                const cat     = f.category ?? 'Món chính'
                                const foodCfg = FOOD_CATEGORY_CFG[cat] ?? FOOD_CATEGORY_CFG['Món chính']
                                return (
                                  <TouchableOpacity
                                    key={i} style={s.foodCard} activeOpacity={0.78}
                                    onPress={() => openFoodDetail(f)}
                                  >
                                    <View style={[s.foodIconCircle, { backgroundColor: foodCfg.iconBg }]}>
                                      <Ionicons name={foodCfg.icon} size={16} color={foodCfg.iconColor} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                      <View style={s.foodNameRow}>
                                        <Text style={s.foodName} numberOfLines={1}>{f.name}</Text>
                                        <View style={[s.foodCatBadge, { backgroundColor: foodCfg.badgeColor }]}>
                                          <Text style={[s.foodCatText, { color: foodCfg.badgeText }]}>{foodCfg.label}</Text>
                                        </View>
                                      </View>
                                      <Text style={s.foodMacroLine}>
                                        {'P '}<Text style={{ color: '#4ADE80' }}>{f.protein_g}g</Text>
                                        {'   C '}<Text style={{ color: '#FBBF24' }}>{f.carb_g}g</Text>
                                        {'   F '}<Text style={{ color: '#F87171' }}>{f.fat_g}g</Text>
                                      </Text>
                                    </View>
                                    <View style={s.foodRight}>
                                      <Text style={s.foodMeta}>{f.serving_g}g</Text>
                                      <Text style={s.foodCal}>{f.calories} kcal</Text>
                                      <TouchableOpacity
                                        style={s.swapBtn}
                                        onPress={(e) => { e.stopPropagation?.(); openReplaceItem({ kind: 'food', dayLabel: mDay.label, mealType: type, itemIdx: i, originalItem: f }) }}
                                        activeOpacity={0.7}
                                      >
                                        <Ionicons name="swap-horizontal-outline" size={13} color="#10B981" />
                                      </TouchableOpacity>
                                      <TouchableOpacity
                                        style={s.editBtn}
                                        onPress={(e) => { e.stopPropagation?.(); openEditMeal(mDay.label, type, i, f) }}
                                        activeOpacity={0.7}
                                      >
                                        <Ionicons name="pencil-outline" size={13} color={colors.primary} />
                                      </TouchableOpacity>
                                    </View>
                                  </TouchableOpacity>
                                )
                              })}
                            </View>
                          )
                        })}
                        {(() => {
                          const baseTarget = aiPlan.health_metrics.target_calories || 0
                          const snackCalories = Math.max(
                            0,
                            Math.round(baseTarget - (mDay.total_calories || 0) + (mDay.workout_calories || 0)),
                          )
                          return (
                            <View style={s.mealSection}>
                              <View style={s.mealTypeHeader}>
                                <View style={[s.mealTypeIconCircle, { backgroundColor: colors.iconPink }]}>
                                  <Ionicons name="nutrition-outline" size={13} color="#DB2777" />
                                </View>
                                <Text style={[s.mealTypeText, { color: '#DB2777' }]}>Bữa phụ</Text>
                                <View style={[s.mealCountBadge, { backgroundColor: colors.iconPink }]}>
                                  <Text style={[s.mealCountText, { color: '#DB2777' }]}>gợi ý</Text>
                                </View>
                              </View>
                              <View style={s.snackCard}>
                                <View style={s.snackIconCircle}>
                                  <Ionicons name="add-circle-outline" size={18} color="#DB2777" />
                                </View>
                                <View style={{ flex: 1 }}>
                                  <Text style={s.snackTitle}>Calo có thể nạp thêm</Text>
                                  <Text style={s.snackFormula}>
                                    Mục tiêu {Math.round(baseTarget)} - đã ăn {Math.round(mDay.total_calories || 0)} + tập {Math.round(mDay.workout_calories || 0)}
                                  </Text>
                                </View>
                                <View style={s.snackRight}>
                                  <Text style={s.snackCalories}>{snackCalories}</Text>
                                  <Text style={s.snackUnit}>kcal</Text>
                                </View>
                              </View>
                            </View>
                          )
                        })()}
                        <View style={s.macroSummary}>
                          <Text style={s.macroItem}>P <Text style={{ color: '#4ADE80', fontWeight: '700' }}>{mDay.total_protein_g}g</Text></Text>
                          <Text style={s.macroItem}>C <Text style={{ color: '#FBBF24', fontWeight: '700' }}>{mDay.total_carb_g}g</Text></Text>
                          <Text style={s.macroItem}>F <Text style={{ color: '#F87171', fontWeight: '700' }}>{mDay.total_fat_g}g</Text></Text>
                          <Text style={s.macroItem}>Tổng <Text style={{ color: colors.primary, fontWeight: '700' }}>{Math.round(mDay.total_calories)} kcal</Text></Text>
                        </View>
                      </>
                    )
                  )}
                </View>
              )}
            </View>
          )
        })}

        {/* CTA when no plan */}
        {!aiPlan && (
          <TouchableOpacity style={s.generateCard} onPress={() => setShowModal(true)} activeOpacity={0.85}>
            <View style={[s.generateIcon, { backgroundColor: colors.iconPurple }]}>
              <Ionicons name="sparkles-outline" size={26} color={colors.primary} />
            </View>
            <Text style={s.generateTitle}>Tạo kế hoạch AI</Text>
            <Text style={s.generateSub}>Nhập thông tin cơ thể để nhận lịch tập & thực đơn 7 ngày cá nhân hóa</Text>
            <View style={s.generateBtn}>
              <Text style={s.generateBtnText}>Bắt đầu ngay</Text>
              <Ionicons name="arrow-forward-outline" size={16} color="#fff" />
            </View>
          </TouchableOpacity>
        )}

        {aiPlan && (
          <TouchableOpacity style={s.regenBtn} onPress={() => setShowModal(true)} activeOpacity={0.8}>
            <Ionicons name="refresh-outline" size={16} color={colors.primary} />
            <Text style={s.regenText}>Tạo lại kế hoạch</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* ── Generate Plan Modal ─────────────────────────────────────────── */}
      <GeneratePlanModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={(plan) => {
          setAIPlan(plan)
          setShowInsights(true)
          setShowModal(false)
        }}
      />

      {/* ── Edit Meal Modal ─────────────────────────────────────────────── */}
      <Modal visible={editMeal !== null} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={s.modalOverlay}>
            <View style={[s.modalSheet, { maxHeight: '50%' }]}>
              <View style={s.modalHandle} />
              <Text style={s.modalTitle} numberOfLines={1}>{editMeal?.originalItem.name}</Text>

              <Text style={s.fieldLabel}>Khẩu phần (g)</Text>
              <TextInput
                style={[s.input, { marginBottom: 8 }]}
                value={editMeal?.serving ?? ''}
                onChangeText={v => setEditMeal(prev => prev ? { ...prev, serving: v } : null)}
                keyboardType="numeric"
                autoFocus
              />

              {editMeal && !isNaN(parseFloat(editMeal.serving)) && parseFloat(editMeal.serving) > 0 && (
                <View style={s.caloriePreview}>
                  <Ionicons name="flame-outline" size={14} color="#10B981" />
                  <Text style={s.caloriePreviewText}>
                    {isNaN(previewCalories) ? '—' : previewCalories} kcal
                    {' '}<Text style={{ color: colors.textMuted }}>(từ {editMeal.originalItem.calories} kcal / {editMeal.originalItem.serving_g}g)</Text>
                  </Text>
                </View>
              )}

              <View style={s.editActions}>
                <TouchableOpacity style={s.editSaveBtn} onPress={applyMealEdit} activeOpacity={0.85}>
                  <Text style={s.editSaveText}>Lưu</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.editCancelBtn} onPress={() => setEditMeal(null)}>
                  <Text style={s.editCancelText}>Huỷ</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={replaceItem !== null} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={[s.modalSheet, { maxHeight: '82%' }]}>
            <View style={s.modalHandle} />
            <View style={s.replaceHeader}>
              <View style={{ flex: 1 }}>
                <Text style={s.modalTitle}>
                  {replaceItem?.kind === 'exercise' ? 'Thay doi bai tap' : 'Thay doi mon an'}
                </Text>
                <Text style={s.replaceSub} numberOfLines={1}>
                  {replaceItem?.originalItem.name}
                </Text>
              </View>
              <TouchableOpacity style={s.closeCircle} onPress={() => setReplaceItem(null)}>
                <Ionicons name="close-outline" size={20} color={colors.dark} />
              </TouchableOpacity>
            </View>

            <View style={s.replaceSearch}>
              <Ionicons name="search-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={s.replaceSearchInput}
                placeholder={replaceItem?.kind === 'exercise' ? 'Tim bai tap...' : 'Tim mon an...'}
                placeholderTextColor={colors.textMuted}
                value={replaceQuery}
                onChangeText={setReplaceQuery}
              />
              {replaceQuery.length > 0 ? (
                <TouchableOpacity onPress={() => setReplaceQuery('')}>
                  <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            {replaceLoading ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.replaceList}>
                {replaceItem?.kind === 'exercise' ? (
                  exerciseOptions.length ? exerciseOptions.map(item => {
                    const name = item.name_vi || item.name
                    const diffCfg = DIFFICULTY_CFG[item.difficulty] ?? DIFFICULTY_CFG.beginner
                    return (
                      <TouchableOpacity key={item._id} style={s.replaceOption} onPress={() => applyExerciseReplace(item)} activeOpacity={0.78}>
                        <View style={[s.replaceIcon, { backgroundColor: colors.iconBlue }]}>
                          <Ionicons name="barbell-outline" size={16} color="#3B82F6" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={s.replaceName} numberOfLines={1}>{name}</Text>
                          <Text style={s.replaceMeta} numberOfLines={1}>
                            {item.muscle_group || 'Workout'} · {EQUIPMENT_LABEL[item.equipment] || item.equipment || 'No equipment'}
                          </Text>
                        </View>
                        <View style={[s.equipBadge, { backgroundColor: diffCfg.bg }]}>
                          <Text style={[s.equipText, { color: diffCfg.text }]}>{diffCfg.label}</Text>
                        </View>
                      </TouchableOpacity>
                    )
                  }) : <Text style={s.replaceEmpty}>Khong co bai tap phu hop</Text>
                ) : (
                  foodOptions.length ? foodOptions.map(item => {
                    const cat = item.category ?? 'Mon chinh'
                    return (
                      <TouchableOpacity key={item._id ?? item.name} style={s.replaceOption} onPress={() => applyFoodReplace(item)} activeOpacity={0.78}>
                        <View style={[s.replaceIcon, { backgroundColor: colors.iconGreen }]}>
                          <Ionicons name="restaurant-outline" size={16} color="#10B981" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={s.replaceName} numberOfLines={1}>{item.name}</Text>
                          <Text style={s.replaceMeta} numberOfLines={1}>
                            {Math.round(item.calories_100g ?? 0)} kcal/100g · P{Math.round(item.protein_100g ?? 0)} C{Math.round(item.carb_100g ?? 0)} F{Math.round(item.fat_100g ?? 0)}
                          </Text>
                        </View>
                        <View style={s.foodCatBadge}>
                          <Text style={s.foodCatText}>{cat}</Text>
                        </View>
                      </TouchableOpacity>
                    )
                  }) : <Text style={s.replaceEmpty}>Khong co mon an phu hop</Text>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ bg, iconBg, iconColor, icon, ghost, value, label }: {
  bg: string; iconBg: string; iconColor: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  ghost: React.ComponentProps<typeof Ionicons>['name']
  value: number; label: string
}) {
  return (
    <View style={[s.statCard, { backgroundColor: bg }]}>
      <View style={s.statGhost} pointerEvents="none">
        <Ionicons name={ghost} size={72} color={iconColor} style={{ opacity: 0.13 }} />
      </View>
      <View style={[s.statIconCircle, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  )
}

const EQUIPMENT_LABEL: Record<string, string> = {
  bodyweight: 'Tự nặng', dumbbell: 'Tạ đơn', barbell: 'Tạ đòn',
  machine: 'Máy', cable: 'Cáp', cardio_machine: 'Máy cardio', none: '',
}

const DIFFICULTY_CFG: Record<string, { label: string; bg: string; text: string }> = {
  beginner:     { label: 'Cơ bản',    bg: colors.iconGreen,  text: '#10B981' },
  intermediate: { label: 'Trung bình', bg: colors.iconOrange, text: '#F59E0B' },
  advanced:     { label: 'Nâng cao',  bg: colors.pink,        text: '#DB2777' },
}

function ExerciseRow({ ex, onPress, onReplace }: {
  ex: { name: string; muscle: string; difficulty: string; equipment: string; duration_min: number; calories_burn: number }
  onPress?: () => void
  onReplace?: () => void
}) {
  const icon     = MUSCLE_ICON[ex.muscle] ?? 'fitness-outline'
  const isCardio = ex.muscle === 'Cardio'
  const iconBg   = isCardio ? colors.iconOrange : colors.iconBlue
  const iconColor= isCardio ? '#F59E0B'         : '#3B82F6'
  const diffCfg  = DIFFICULTY_CFG[ex.difficulty] ?? DIFFICULTY_CFG.beginner

  return (
    <TouchableOpacity style={s.exerciseCard} onPress={onPress} activeOpacity={0.78}>
      <View style={s.exHeaderRow}>
        <View style={[s.exIconWrap, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={15} color={iconColor} />
        </View>
        <Text style={[s.exName, { flex: 1 }]}>{ex.name}</Text>
        <View style={[s.equipBadge, { backgroundColor: diffCfg.bg }]}>
          <Text style={[s.equipText, { color: diffCfg.text }]}>{diffCfg.label}</Text>
        </View>
        {onReplace ? (
          <TouchableOpacity
            style={s.exSwapBtn}
            onPress={(e) => { e.stopPropagation?.(); onReplace() }}
            activeOpacity={0.75}
          >
            <Ionicons name="swap-horizontal-outline" size={14} color="#10B981" />
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={s.exStatsRow}>
        {ex.duration_min > 0 && (
          <View style={s.exStatChip}>
            <Ionicons name="time-outline" size={11} color="#F59E0B" />
            <Text style={[s.exStatText, { color: '#F59E0B' }]}>{ex.duration_min} phút</Text>
          </View>
        )}
        {ex.calories_burn > 0 && (
          <View style={s.exStatChip}>
            <Ionicons name="flame-outline" size={11} color="#F87171" />
            <Text style={[s.exStatText, { color: '#F87171' }]}>{Math.round(ex.calories_burn)} kcal</Text>
          </View>
        )}
        {ex.muscle && (
          <View style={s.exStatChip}>
            <Ionicons name="body-outline" size={11} color={iconColor} />
            <Text style={[s.exStatText, { color: iconColor }]}>{ex.muscle}</Text>
          </View>
        )}
        {EQUIPMENT_LABEL[ex.equipment] ? (
          <View style={[s.exStatChip, { backgroundColor: '#EDE9FE' }]}>
            <Ionicons name="barbell-outline" size={11} color={colors.primary} />
            <Text style={[s.exStatText, { color: colors.primary }]}>{EQUIPMENT_LABEL[ex.equipment]}</Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  )
}

function MetricRow({ icon, iconColor, label, value, sub, valueColor }: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  iconColor: string; label: string; value: string; sub: string; valueColor?: string
}) {
  return (
    <View style={s.metricTableRow}>
      <View style={[s.metricTableIcon, { backgroundColor: iconColor + '22' }]}>
        <Ionicons name={icon} size={13} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.metricTableLabel}>{label}</Text>
        <Text style={s.metricTableSub}>{sub}</Text>
      </View>
      <Text style={[s.metricTableValue, valueColor ? { color: valueColor } : {}]}>{value}</Text>
    </View>
  )
}

function MacroBar({ label, grams, pct, color }: { label: string; grams: number; pct: number; color: string }) {
  return (
    <View style={s.macroBarRow}>
      <Text style={[s.macroBarLabel, { color }]}>{label}</Text>
      <View style={s.macroBarBg}>
        <View style={[s.macroBarFill, { width: `${pct}%` as any, backgroundColor: color }]} />
      </View>
      <Text style={s.macroBarGrams}>{grams}g</Text>
      <Text style={[s.macroBarPct, { color }]}>{pct}%</Text>
    </View>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 16 },

  header:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  weekArrow: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
  },
  weekLabel: { fontSize: 20, fontWeight: '800', color: colors.dark },
  weekRange: { fontSize: 12, color: colors.textMuted, marginTop: 2 },

  metricsRow: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  metricPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.surface, borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 7,
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  metricText:  { fontSize: 12, color: colors.dark },
  metricBold:  { fontWeight: '800' },
  metricBadge: { fontSize: 9, fontWeight: '700', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },

  statsRow:      { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard:      { flex: 1, borderRadius: 22, padding: 14, overflow: 'hidden', alignItems: 'flex-start', gap: 6, minHeight: 140 },
  statGhost:     { position: 'absolute', bottom: -10, right: -10 },
  statIconCircle:{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  statValue:     { fontSize: 26, fontWeight: '900', color: colors.dark },
  statLabel:     { fontSize: 11, color: colors.dark, opacity: 0.6, fontWeight: '600' },

  tabSwitch:       { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 28, padding: 4, marginBottom: 14 },
  tabBtn:          { flex: 1, paddingVertical: 12, borderRadius: 24, alignItems: 'center' },
  tabBtnActive:    { backgroundColor: '#1E1B4B' },
  tabBtnText:      { fontSize: 15, fontWeight: '700', color: colors.primary },
  tabBtnTextActive:{ color: '#FFFFFF' },

  dayCard: {
    backgroundColor: colors.surface, borderRadius: 20, marginBottom: 10, overflow: 'hidden',
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  dayCardToday: { borderWidth: 1.5, borderColor: colors.primary },
  dayRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, gap: 14 },
  dayBadge:     { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.iconPurple, alignItems: 'center', justifyContent: 'center' },
  dayBadgeLabel:{ fontSize: 10, fontWeight: '600', color: colors.primary },
  dayBadgeNum:  { fontSize: 17, fontWeight: '800', color: colors.dark },
  dayMid:       { flex: 1 },
  focusRow:     { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dayFocus:     { fontSize: 14, fontWeight: '700' },
  dayMeta:      { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  detail:       { paddingHorizontal: 16, paddingBottom: 14, gap: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },

  exerciseCard: { backgroundColor: '#FAFAFA', borderRadius: 14, padding: 12, marginBottom: 2, borderWidth: 1, borderColor: '#F1F5F9' },
  exHeaderRow:  { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  exIconWrap:   { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  exName:       { fontSize: 13, fontWeight: '700', color: colors.dark },
  equipBadge:   { backgroundColor: '#EDE9FE', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, flexShrink: 0 },
  equipText:    { fontSize: 9, fontWeight: '700', color: colors.primary },
  exSwapBtn:    { width: 28, height: 28, borderRadius: 14, backgroundColor: '#D1FAE5', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  exStatsRow:   { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  exStatChip:   {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.surface, borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  exStatText:   { fontSize: 11, fontWeight: '600', color: colors.primary },

  mealSection:        { marginTop: 10 },
  mealTypeHeader:     { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
  mealTypeIconCircle: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  mealTypeText:       { fontSize: 13, fontWeight: '800', color: colors.dark },
  mealCountBadge:     { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginLeft: 2 },
  mealCountText:      { fontSize: 10, fontWeight: '700' },
  foodCard:       {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#FAFAFA', borderRadius: 14, padding: 10,
    marginBottom: 6, borderWidth: 1, borderColor: '#F1F5F9',
  },
  foodIconCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  foodNameRow:    { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 },
  foodName:       { fontSize: 13, color: colors.dark, fontWeight: '700' },
  foodCatBadge:   { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  foodCatText:    { fontSize: 9, fontWeight: '700' },
  foodMacroLine:  { fontSize: 10, color: colors.textMuted, fontWeight: '500', lineHeight: 15 },
  foodRight:      { alignItems: 'flex-end', gap: 2, flexShrink: 0 },
  foodMeta:       { fontSize: 10, color: colors.textMuted },
  foodCal:        { fontSize: 12, fontWeight: '700', color: colors.primary },
  swapBtn:        { width: 28, height: 28, borderRadius: 14, backgroundColor: '#D1FAE5', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  editBtn:        { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.iconPurple, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  snackCard:      {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#FDF2F8', borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: '#FCE7F3',
  },
  snackIconCircle:{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#FCE7F3', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  snackTitle:     { fontSize: 13, fontWeight: '800', color: colors.dark, marginBottom: 3 },
  snackFormula:   { fontSize: 10, color: colors.textMuted, fontWeight: '600', lineHeight: 15 },
  snackRight:     { alignItems: 'flex-end', flexShrink: 0 },
  snackCalories:  { fontSize: 22, fontWeight: '900', color: '#DB2777', lineHeight: 26 },
  snackUnit:      { fontSize: 10, color: '#DB2777', fontWeight: '800' },
  macroSummary:   { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, paddingTop: 8, marginTop: 4, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  macroItem:      { fontSize: 12, color: colors.textMuted },

  generateCard: {
    backgroundColor: colors.surface, borderRadius: 24, padding: 20,
    alignItems: 'center', marginTop: 8, marginBottom: 10,
    borderWidth: 1.5, borderColor: '#E8E4F5',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 3,
  },
  generateIcon:    { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  generateTitle:   { fontSize: 18, fontWeight: '900', color: colors.dark, marginBottom: 6 },
  generateSub:     { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 19, marginBottom: 18 },
  generateBtn:     { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: 28, paddingHorizontal: 24, paddingVertical: 13 },
  generateBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  regenBtn:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 28, paddingVertical: 13, marginTop: 4 },
  regenText:       { fontSize: 14, fontWeight: '700', color: colors.primary },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  modalSheet:   { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxHeight: '90%' },
  modalHandle:  { width: 40, height: 4, borderRadius: 2, backgroundColor: '#DDE3EF', alignSelf: 'center', marginBottom: 16 },
  modalTitle:   { fontSize: 20, fontWeight: '900', color: colors.dark, marginBottom: 20 },
  fieldLabel:   { fontSize: 13, fontWeight: '700', color: colors.dark, marginBottom: 8, marginTop: 16 },
  input:        { backgroundColor: colors.bg, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, fontWeight: '700', color: colors.dark, borderWidth: 1.5, borderColor: '#E8E4F5' },

  caloriePreview:     { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#D1FAE5', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 16 },
  caloriePreviewText: { fontSize: 13, fontWeight: '700', color: '#065F46' },
  editActions:        { flexDirection: 'row', gap: 12, marginTop: 8 },
  editSaveBtn:        { flex: 1, backgroundColor: colors.primary, borderRadius: 20, paddingVertical: 14, alignItems: 'center' },
  editSaveText:       { fontSize: 15, fontWeight: '800', color: '#fff' },
  editCancelBtn:      { flex: 1, borderWidth: 1.5, borderColor: '#E8E4F5', borderRadius: 20, paddingVertical: 14, alignItems: 'center' },
  editCancelText:     { fontSize: 15, fontWeight: '700', color: colors.textMuted },
  replaceHeader:      { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  replaceSub:         { fontSize: 12, color: colors.textMuted, fontWeight: '600', marginTop: -12 },
  closeCircle:        { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  replaceSearch:      {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.bg, borderRadius: 14,
    paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 1.5, borderColor: '#E8E4F5',
    marginBottom: 12,
  },
  replaceSearchInput: { flex: 1, fontSize: 14, color: colors.dark, padding: 0 },
  replaceList:        { gap: 8, paddingBottom: 18 },
  replaceOption:      {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#FAFAFA', borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  replaceIcon:        { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  replaceName:        { fontSize: 13, fontWeight: '800', color: colors.dark },
  replaceMeta:        { fontSize: 11, color: colors.textMuted, fontWeight: '600', marginTop: 3 },
  replaceEmpty:       { textAlign: 'center', color: colors.textMuted, fontSize: 13, fontWeight: '600', marginVertical: 28 },

  // Insight card
  insightCard:       { backgroundColor: colors.surface, borderRadius: 22, marginBottom: 14, overflow: 'hidden', shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  insightHeader:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  insightHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  insightIconCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  insightTitle:      { fontSize: 15, fontWeight: '800', color: colors.dark },
  insightBody:       { paddingHorizontal: 16, paddingBottom: 16 },
  insightDivider:    { height: 1, backgroundColor: '#F1F5F9', marginVertical: 14 },
  insightSectionLabel:{ fontSize: 11, fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  planLabelRow:      { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 },
  planLabelText:     { fontSize: 13, fontWeight: '600', color: colors.dark, flex: 1 },
  bmiChip:           { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  bmiChipText:       { fontSize: 10, fontWeight: '700' },
  explanationText:   { fontSize: 12, lineHeight: 18, color: colors.dark, opacity: 0.75, marginTop: 4 },
  warningRow:        { flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  warningText:       { fontSize: 11, color: colors.textMuted, flex: 1, lineHeight: 16 },

  weeklySummaryCard:   { backgroundColor: colors.surface, borderRadius: 20, marginBottom: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  weeklySummaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  weeklySummaryTitle:  { fontSize: 14, fontWeight: '800', color: colors.dark },
  weeklySummaryRow:    { flexDirection: 'row' },
  weeklyStat:          { flex: 1, alignItems: 'center', gap: 3 },
  weeklyStatBorder:    { borderLeftWidth: 1, borderLeftColor: '#F1F5F9' },
  weeklyStatVal:       { fontSize: 18, fontWeight: '900', color: colors.dark },
  weeklyStatLabel:     { fontSize: 10, color: colors.textMuted, fontWeight: '500', textAlign: 'center' },

  metricTable:      { gap: 6 },
  metricTableRow:   { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F8F9FA' },
  metricTableIcon:  { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  metricTableLabel: { fontSize: 13, fontWeight: '700', color: colors.dark },
  metricTableSub:   { fontSize: 10, color: colors.textMuted, marginTop: 1 },
  metricTableValue: { fontSize: 13, fontWeight: '800', color: colors.dark },

  targetCalRow:   { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, backgroundColor: '#D1FAE5', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  targetCalLabel: { flex: 1, fontSize: 13, fontWeight: '700', color: '#065F46' },
  targetCalValue: { fontSize: 16, fontWeight: '900', color: '#065F46' },

  macroBarSection: { gap: 10 },
  macroBarRow:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
  macroBarLabel:   { fontSize: 12, fontWeight: '800', width: 52 },
  macroBarBg:      { flex: 1, height: 10, borderRadius: 5, backgroundColor: '#F1F5F9', overflow: 'hidden' },
  macroBarFill:    { height: 10, borderRadius: 5 },
  macroBarGrams:   { fontSize: 12, fontWeight: '700', color: colors.dark, width: 40, textAlign: 'right' },
  macroBarPct:     { fontSize: 11, fontWeight: '700', width: 32, textAlign: 'right' },
})
