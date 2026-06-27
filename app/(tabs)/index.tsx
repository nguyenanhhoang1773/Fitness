import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar, Modal,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { useUser, useAuth } from '@clerk/clerk-expo'
import { useRouter } from 'expo-router'
import { colors } from '../../constants/colors'
import { useApi } from '../../lib/api'
import { useAppStore } from '../../store/useAppStore'
import type { WorkoutDay, DayMeals, AIPlan } from '../../store/useAppStore'
import GeneratePlanModal from '../../components/ai/GeneratePlanModal'
import ChatBubble from '../../components/chatbot/ChatBubble'

// ─── Helpers ──────────────────────────────────────────────────────────────────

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

function getMealStyle(type: string) {
  switch (type) {
    case 'breakfast': return { bg: colors.iconYellow, icon: 'sunny-outline'      as const, color: '#F59E0B', label: 'Sáng', time: '07:00' }
    case 'lunch':     return { bg: colors.iconGreen,  icon: 'restaurant-outline' as const, color: '#10B981', label: 'Trưa', time: '12:00' }
    case 'dinner':    return { bg: colors.iconTeal,   icon: 'cafe-outline'       as const, color: '#0891B2', label: 'Tối',  time: '19:00' }
    default:          return { bg: colors.iconPink,   icon: 'leaf-outline'       as const, color: '#EC4899', label: 'Phụ',  time: '15:00' }
  }
}

function getMuscleStyle(muscle: string) {
  const m = muscle.toLowerCase()
  if (m.includes('ngực')  || m.includes('chest'))                  return { bg: colors.iconBlue,   icon: 'barbell-outline'   as const, color: '#3B82F6' }
  if (m.includes('lưng')  || m.includes('back'))                   return { bg: colors.iconPurple, icon: 'body-outline'      as const, color: colors.primary }
  if (m.includes('vai'))                                            return { bg: colors.iconOrange, icon: 'fitness-outline'   as const, color: '#F59E0B' }
  if (m.includes('tay')   || m.includes('bicep'))                  return { bg: colors.iconYellow, icon: 'barbell-outline'   as const, color: '#D97706' }
  if (m.includes('chân')  || m.includes('mông') || m.includes('leg') || m.includes('glut')) return { bg: colors.iconGreen, icon: 'walk-outline' as const, color: '#10B981' }
  if (m.includes('core'))                                           return { bg: colors.iconPink,   icon: 'flash-outline'     as const, color: '#EC4899' }
  if (m.includes('cardio'))                                         return { bg: '#CFFAFE',         icon: 'heart-outline'     as const, color: '#06B6D4' }
  return { bg: colors.iconPurple, icon: 'body-outline' as const, color: colors.primary }
}

const DIFFICULTY_LABEL: Record<string, string> = {
  beginner: 'Cơ bản', intermediate: 'Trung bình', advanced: 'Nâng cao',
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function WeekStrip({
  weekDates, selectedIdx, todayIdx, workout_days, onSelect,
}: {
  weekDates: Date[]; selectedIdx: number; todayIdx: number
  workout_days?: WorkoutDay[]; onSelect: (i: number) => void
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.stripRow}>
      {weekDates.map((date, idx) => {
        const isSelected = idx === selectedIdx
        const isToday    = idx === todayIdx
        const wDay       = workout_days?.[idx]
        const hasDot     = wDay?.type === 'workout' && wDay.exercises.length > 0
        return (
          <TouchableOpacity
            key={idx}
            style={[s.stripDay, isSelected && s.stripDayActive, isToday && !isSelected && s.stripDayToday]}
            onPress={() => onSelect(idx)}
            activeOpacity={0.75}
          >
            <Text style={[s.stripLabel, isSelected && s.stripLabelActive]}>{wDay?.label ?? DAY_LABELS[date.getDay()]}</Text>
            <Text style={[s.stripNum,   isSelected && s.stripNumActive]}>{date.getDate()}</Text>
            {hasDot
              ? <View style={[s.stripDot, isSelected && { backgroundColor: '#fff' }]} />
              : <View style={{ height: 6 }} />
            }
          </TouchableOpacity>
        )
      })}
    </ScrollView>
  )
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { user }               = useUser()
  const { isSignedIn }         = useAuth()
  const { aiPlan, setAIPlan }  = useAppStore()
  const { authFetch }          = useApi()
  const router                 = useRouter()
  const authFetchRef           = useRef(authFetch)
  const [now, setNow]          = useState(() => new Date())
  const todayKey               = toDateStr(now)
  const weekDates              = getPlanDates(aiPlan, now)
  const todayIdx               = getDateIdxInPlan(weekDates, now)
  const [selectedIdx, setSelectedIdx] = useState(0)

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
    setSelectedIdx(idx >= 0 ? idx : 0)
  }, [todayKey, aiPlan?.week_start])

  const [showGenerate, setShowGenerate]         = useState(false)
  const [completedSet,     setCompletedSet]     = useState<Set<string>>(new Set())
  const [showCongrats,     setShowCongrats]     = useState(false)

  const selectedDate = weekDates[selectedIdx] ? toDateStr(weekDates[selectedIdx]) : ''
  const canCheckToday = selectedDate === todayKey

  // Load completions for selected day
  useEffect(() => {
    setCompletedSet(new Set())
    if (!isSignedIn || !selectedDate) return
    authFetch<{ completedExerciseIds: string[] }>(`/api/completions?date=${selectedDate}`)
      .then(data => setCompletedSet(new Set(data?.completedExerciseIds ?? [])))
      .catch(() => {})
  }, [isSignedIn, selectedDate])

  const toggleExercise = useCallback((exId: string, total: number) => {
    if (selectedDate !== todayKey) return
    setCompletedSet(prev => {
      const next = new Set(prev)
      if (next.has(exId)) {
        next.delete(exId)
      } else {
        next.add(exId)
        if (next.size === total) setShowCongrats(true)
      }
      authFetch('/api/completions', {
        method: 'POST',
        body: JSON.stringify({ date: selectedDate, completedExerciseIds: Array.from(next) }),
      }).catch(() => {})
      return next
    })
  }, [selectedDate, todayKey, authFetch])

  const wDay = aiPlan?.workout_days?.[selectedIdx]
  const mDay = aiPlan?.meal_days?.[selectedIdx]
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

  const openFoodDetail = useCallback((food: {
    name: string; category?: string; serving_g?: number; calories?: number; protein_g?: number; carb_g?: number; fat_g?: number; fiber_g?: number
  }) => {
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

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <View style={s.topBar}>
        <View>
          <Text style={s.greeting}>Xin chào{user?.firstName ? `, ${user.firstName}` : ''}! 👋</Text>
          <Text style={s.subGreeting}>
            {aiPlan
              ? `${aiPlan.plan_label} · ${aiPlan.health_metrics.target_calories} kcal/ngày`
              : 'Bắt đầu hành trình thể lực của bạn'}
          </Text>
        </View>
        <View style={s.avatarCircle}>
          <Ionicons name="person-outline" size={20} color={colors.primary} />
        </View>
      </View>

      {!aiPlan ? (
        /* ── Empty state ─────────────────────────────────────────────────── */
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

          {/* ── Main empty card ── */}
          <View style={s.emptyCard}>
            {/* Decorative dots top-left */}
            <View style={s.decoTL} pointerEvents="none">
              <View style={s.dotLg} /><View style={s.dotSm} />
            </View>
            {/* Decorative sparkles right */}
            <View style={s.decoTR} pointerEvents="none">
              <Ionicons name="sparkles" size={14} color={colors.primary} style={{ opacity: 0.25 }} />
            </View>
            <View style={s.decoBR} pointerEvents="none">
              <Ionicons name="star" size={10} color={colors.primary} style={{ opacity: 0.2 }} />
            </View>

            <View style={s.emptyIconCircle}>
              <Ionicons name="sparkles-outline" size={38} color={colors.primary} />
            </View>
            <Text style={s.emptyTitle}>Chưa có kế hoạch</Text>
            <Text style={s.emptySub}>
              Tạo kế hoạch AI để nhận lịch tập và thực đơn 7 ngày{'\n'}được cá nhân hóa theo mục tiêu của bạn.
            </Text>
            <TouchableOpacity style={s.generateBtn} onPress={() => setShowGenerate(true)} activeOpacity={0.85}>
              <Ionicons name="sparkles-outline" size={18} color="#fff" />
              <Text style={s.generateBtnText}>Tạo kế hoạch AI</Text>
            </TouchableOpacity>
          </View>

          {/* ── Quick start section ── */}
          <Text style={s.quickTitle}>Bắt đầu nhanh</Text>
          <View style={s.quickRow}>
            <TouchableOpacity style={s.quickCard} activeOpacity={0.8} onPress={() => setShowGenerate(true)}>
              <View style={s.quickIconCircle}>
                <Ionicons name="trophy-outline" size={22} color={colors.primary} />
              </View>
              <Text style={s.quickCardTitle}>Xác định mục tiêu</Text>
              <Text style={s.quickCardSub}>Thiết lập mục tiêu của bạn</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.quickCard} activeOpacity={0.8} onPress={() => router.push('/(tabs)/library')}>
              <View style={s.quickIconCircle}>
                <Ionicons name="barbell-outline" size={22} color={colors.primary} />
              </View>
              <Text style={s.quickCardTitle}>Gợi ý bài tập</Text>
              <Text style={s.quickCardSub}>Khám phá các bài tập phù hợp</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.quickCard} activeOpacity={0.8} onPress={() => router.push('/(tabs)/library')}>
              <View style={s.quickIconCircle}>
                <Ionicons name="nutrition-outline" size={22} color={colors.primary} />
              </View>
              <Text style={s.quickCardTitle}>Gợi ý dinh dưỡng</Text>
              <Text style={s.quickCardSub}>Thực đơn khoa học, đủ dinh dưỡng</Text>
            </TouchableOpacity>
          </View>

          {/* ── Motivation banner ── */}
          <View style={s.motiveBanner}>
            <Text style={s.motiveEmoji}>🔥</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.motiveTitle}>Kiên trì hôm nay, khỏe mạnh ngày mai!</Text>
              <Text style={s.motiveSub}>Mỗi bước nhỏ bạn làm đều tạo nên sự khác biệt.</Text>
            </View>
            <View style={s.motiveDecoRight} pointerEvents="none">
              <Ionicons name="sparkles" size={14} color={colors.primary} style={{ opacity: 0.3 }} />
              <Ionicons name="star" size={9} color={colors.primary} style={{ opacity: 0.2, marginTop: 6 }} />
            </View>
          </View>

          <View style={{ height: 110 }} />
        </ScrollView>
      ) : (
        /* ── Plan view ───────────────────────────────────────────────────── */
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

          {/* Week strip */}
          <WeekStrip
            weekDates={weekDates}
            selectedIdx={selectedIdx}
            todayIdx={todayIdx}
            workout_days={aiPlan.workout_days}
            onSelect={setSelectedIdx}
          />

          {/* Day summary chips */}
          <View style={s.chipRow}>
            <View style={[s.summaryChip, { backgroundColor: colors.iconPurple }]}>
              <Ionicons name="fitness-outline" size={13} color={colors.primary} />
              <Text style={[s.summaryChipText, { color: colors.primary }]}>
                {wDay?.type === 'rest' ? 'Nghỉ ngơi' : `${wDay?.exercises.length ?? 0} bài · ${wDay?.duration ?? 0} phút`}
              </Text>
            </View>
            {mDay && (
              <View style={[s.summaryChip, { backgroundColor: colors.iconGreen }]}>
                <Ionicons name="flame-outline" size={13} color="#10B981" />
                <Text style={[s.summaryChipText, { color: '#10B981' }]}>
                  {Math.round(mDay.total_calories)} kcal
                </Text>
              </View>
            )}
            {wDay?.type === 'workout' && (wDay?.calBurn ?? 0) > 0 && (
              <View style={[s.summaryChip, { backgroundColor: colors.iconOrange }]}>
                <Ionicons name="bonfire-outline" size={13} color="#F59E0B" />
                <Text style={[s.summaryChipText, { color: '#F59E0B' }]}>
                  {Math.round(wDay.calBurn)} kcal đốt
                </Text>
              </View>
            )}
          </View>

          {/* Rest day card */}
          {wDay?.type === 'rest' && (
            <View style={s.restCard}>
              <Ionicons name="moon-outline" size={36} color={colors.textMuted} />
              <Text style={s.restTitle}>Ngày nghỉ ngơi</Text>
              <Text style={s.restSub}>Hãy để cơ thể hồi phục cho buổi tập tiếp theo</Text>
            </View>
          )}

          {/* Exercises */}
          {wDay?.type === 'workout' && wDay.exercises.length > 0 && (
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <Text style={s.sectionTitle}>Lịch tập</Text>
                <View style={s.sectionSubRow}>
                  <Text style={s.sectionSub}>{wDay.focus}</Text>
                  {completedSet.size > 0 && (
                    <Text style={s.completionCount}>
                      {completedSet.size}/{wDay.exercises.length}
                    </Text>
                  )}
                </View>
              </View>
              {!canCheckToday && (
                <View style={s.todayOnlyNote}>
                  <Ionicons name="lock-closed-outline" size={13} color={colors.textMuted} />
                  <Text style={s.todayOnlyText}>Chỉ có thể tick hoàn thành bài tập trong ngày hôm nay.</Text>
                </View>
              )}
              {wDay.exercises.map((ex, i) => {
                const st      = getMuscleStyle(ex.muscle)
                const exId    = String(i)
                const isDone  = completedSet.has(exId)
                const total   = wDay.exercises.length
                return (
                  <TouchableOpacity
                    key={i}
                    style={[s.exCard, isDone && s.exCardDone]}
                    activeOpacity={0.78}
                    onPress={() => openExerciseDetail(ex)}
                  >
                    <View style={[s.exIcon, { backgroundColor: st.bg }, isDone && s.exIconDone]}>
                      <Ionicons name={st.icon} size={18} color={st.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.exName, isDone && s.exNameDone]}>{ex.name}</Text>
                      <Text style={[s.exMeta, isDone && { opacity: 0.4 }]}>
                        {ex.muscle} · {DIFFICULTY_LABEL[ex.difficulty] ?? ex.difficulty}
                      </Text>
                    </View>
                    <View style={s.exRight}>
                      <Text style={[s.exDuration, isDone && { opacity: 0.35 }]}>{ex.duration_min} phút</Text>
                      {ex.calories_burn > 0 && (
                        <Text style={[s.exCal, isDone && { opacity: 0.35 }]}>{Math.round(ex.calories_burn)} kcal</Text>
                      )}
                    </View>
                    <TouchableOpacity
                      style={[s.checkboxWrap, !canCheckToday && s.checkboxDisabled]}
                      onPress={() => toggleExercise(exId, total)}
                      disabled={!canCheckToday}
                      activeOpacity={0.7}
                      hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                    >
                      {isDone
                        ? <Ionicons name="checkmark-circle" size={26} color={canCheckToday ? colors.primary : colors.textMuted} />
                        : <View style={s.checkboxEmpty} />
                      }
                    </TouchableOpacity>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}

          {/* Meals */}
          {mDay && (
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <Text style={s.sectionTitle}>Thực đơn</Text>
                <Text style={s.sectionSub}>{Math.round(mDay.total_calories)} kcal</Text>
              </View>
              {(['breakfast', 'lunch', 'dinner'] as const).map(mealType => {
                const items = mDay[mealType]
                if (!items.length) return null
                const cfg = getMealStyle(mealType)
                return (
                  <View key={mealType} style={s.mealGroup}>
                    <View style={s.mealGroupHeader}>
                      <View style={[s.mealTypeCircle, { backgroundColor: cfg.bg }]}>
                        <Ionicons name={cfg.icon} size={14} color={cfg.color} />
                      </View>
                      <Text style={[s.mealTypeLabel, { color: cfg.color }]}>{cfg.label}</Text>
                      <Text style={s.mealTime}>{cfg.time}</Text>
                    </View>
                    {items.map((food, i) => (
                      <TouchableOpacity
                        key={i} style={s.foodRow} activeOpacity={0.72}
                        onPress={() => openFoodDetail(food)}
                      >
                        <Text style={s.foodName} numberOfLines={1}>{food.name}</Text>
                        <View style={s.foodRight}>
                          <Text style={s.foodGrams}>{food.serving_g}g</Text>
                          <Text style={s.foodCal}>{Math.round(food.calories)} kcal</Text>
                          <Ionicons name="chevron-forward-outline" size={12} color={colors.textMuted} />
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )
              })}
            </View>
          )}

          <TouchableOpacity style={s.regenBtn} onPress={() => setShowGenerate(true)} activeOpacity={0.8}>
            <Ionicons name="refresh-outline" size={15} color={colors.primary} />
            <Text style={s.regenText}>Tạo lại kế hoạch</Text>
          </TouchableOpacity>

          <View style={{ height: 110 }} />
        </ScrollView>
      )}

      {/* ── Congrats modal ───────────────────────────────────────────── */}
      <Modal visible={showCongrats} transparent animationType="fade" onRequestClose={() => setShowCongrats(false)}>
        <View style={s.congratsOverlay}>
          <View style={s.congratsCard}>
            <View style={s.congratsDecoTL} pointerEvents="none">
              <Ionicons name="sparkles" size={16} color={colors.primary} style={{ opacity: 0.3 }} />
            </View>
            <View style={s.congratsDecoBR} pointerEvents="none">
              <Ionicons name="star" size={12} color={colors.primary} style={{ opacity: 0.2 }} />
            </View>
            <Text style={s.congratsTrophy}>🏆</Text>
            <Text style={s.congratsTitle}>Xuất sắc!</Text>
            <Text style={s.congratsSub}>
              Bạn đã hoàn thành tất cả{'\n'}bài tập hôm nay!
            </Text>
            <View style={s.congratsDivider} />
            <Text style={s.congratsMotiv}>Kiên trì hôm nay, khỏe mạnh ngày mai 💪</Text>
            <TouchableOpacity
              style={s.congratsBtn}
              onPress={() => setShowCongrats(false)}
              activeOpacity={0.85}
            >
              <Text style={s.congratsBtnText}>Tuyệt vời!</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <GeneratePlanModal
        visible={showGenerate}
        onClose={() => setShowGenerate(false)}
        onSuccess={(plan) => {
          setAIPlan(plan)
          setShowGenerate(false)
        }}
      />

      <ChatBubble />
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:  { flex: 1, backgroundColor: colors.bg },
  scroll:{ paddingHorizontal: 16, paddingTop: 8 },

  topBar:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
  greeting:    { fontSize: 24, fontWeight: '900', color: colors.dark },
  subGreeting: { fontSize: 13, color: colors.textMuted, marginTop: 3 },
  avatarCircle:{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.iconPurple, alignItems: 'center', justifyContent: 'center' },

  // Week strip
  stripRow:       { paddingHorizontal: 0, gap: 8, paddingBottom: 4 },
  stripDay:       {
    width: 46, height: 70, borderRadius: 23, backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center', gap: 2,
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  stripDayActive: { backgroundColor: colors.dark },
  stripDayToday:  { borderWidth: 1.5, borderColor: colors.primary },
  stripLabel:     { fontSize: 10, fontWeight: '600', color: colors.textMuted },
  stripLabelActive: { color: '#a78bfa' },
  stripNum:       { fontSize: 18, fontWeight: '800', color: colors.dark },
  stripNumActive: { color: '#fff' },
  stripDot:       { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary },

  // Summary chips
  chipRow:        { flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 16, flexWrap: 'wrap' },
  summaryChip:    { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  summaryChipText:{ fontSize: 12, fontWeight: '700' },

  // Rest card
  restCard: {
    backgroundColor: colors.surface, borderRadius: 24, padding: 28,
    alignItems: 'center', marginBottom: 16,
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 1,
  },
  restTitle:{ fontSize: 18, fontWeight: '800', color: colors.dark, marginTop: 12, marginBottom: 6 },
  restSub:  { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },

  // Sections
  section:        { marginBottom: 16 },
  sectionHeader:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle:   { fontSize: 17, fontWeight: '800', color: colors.dark },
  sectionSubRow:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionSub:     { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  completionCount:{ fontSize: 11, fontWeight: '700', color: colors.primary, backgroundColor: colors.iconPurple, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10 },

  // Exercise cards
  exCard:    {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: 16, padding: 12, marginBottom: 8, gap: 12,
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  exCardDone: { opacity: 0.5 },
  exIcon:     { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  exIconDone: { opacity: 0.45 },
  exName:     { fontSize: 14, fontWeight: '700', color: colors.dark, marginBottom: 3 },
  exNameDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  exMeta:     { fontSize: 11, color: colors.textMuted },
  exRight:    { alignItems: 'flex-end', gap: 2 },
  exDuration: { fontSize: 13, fontWeight: '700', color: colors.primary },
  exCal:      { fontSize: 11, color: colors.textMuted },

  // Checkbox
  checkboxWrap:  { padding: 2, marginLeft: 4 },
  checkboxEmpty: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#DDD6FE' },
  checkboxDisabled: { opacity: 0.45 },
  todayOnlyNote: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#F8FAFC', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 8,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  todayOnlyText: { flex: 1, fontSize: 11, color: colors.textMuted, fontWeight: '600' },

  // Congrats modal
  congratsOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 32 },
  congratsCard: {
    backgroundColor: colors.surface, borderRadius: 32, padding: 32,
    alignItems: 'center', width: '100%', overflow: 'hidden',
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 24, elevation: 16,
  },
  congratsDecoTL: { position: 'absolute', top: 18, left: 20 },
  congratsDecoBR: { position: 'absolute', bottom: 80, right: 24 },
  congratsTrophy: { fontSize: 72, marginBottom: 12 },
  congratsTitle:  { fontSize: 28, fontWeight: '900', color: colors.dark, marginBottom: 10 },
  congratsSub:    { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  congratsDivider:{ width: 48, height: 3, borderRadius: 2, backgroundColor: colors.iconPurple, marginBottom: 16 },
  congratsMotiv:  { fontSize: 13, color: colors.primary, fontWeight: '700', textAlign: 'center', marginBottom: 24 },
  congratsBtn:    {
    backgroundColor: colors.primary, borderRadius: 28, paddingVertical: 14, paddingHorizontal: 40,
  },
  congratsBtnText:{ fontSize: 16, fontWeight: '800', color: '#fff' },

  // Meal groups
  mealGroup:      {
    backgroundColor: colors.surface, borderRadius: 20, padding: 14, marginBottom: 10,
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  mealGroupHeader:{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  mealTypeCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  mealTypeLabel:  { fontSize: 14, fontWeight: '800' },
  mealTime:       { marginLeft: 'auto' as any, fontSize: 12, color: colors.textMuted },
  foodRow:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  foodName:       { flex: 1, fontSize: 13, fontWeight: '600', color: colors.dark },
  foodRight:      { flexDirection: 'row', gap: 8, alignItems: 'center' },
  foodGrams:      { fontSize: 11, color: colors.textMuted },
  foodCal:        { fontSize: 12, fontWeight: '700', color: colors.primary },

  // Empty state card
  emptyCard: {
    backgroundColor: colors.surface, borderRadius: 28, padding: 28,
    alignItems: 'center', marginTop: 8, marginBottom: 24,
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07, shadowRadius: 14, elevation: 4,
    overflow: 'hidden',
  },
  // Decorative elements inside card
  decoTL: { position: 'absolute', top: 18, left: 18, flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  dotLg:  { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.iconPurple },
  dotSm:  { width: 6,  height: 6,  borderRadius: 3, backgroundColor: '#DDD6FE' },
  decoTR: { position: 'absolute', top: 16, right: 22 },
  decoBR: { position: 'absolute', bottom: 72, right: 20 },

  emptyIconCircle: {
    width: 88, height: 88, borderRadius: 44, backgroundColor: colors.iconPurple,
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  emptyTitle:     { fontSize: 22, fontWeight: '900', color: colors.dark, marginBottom: 10 },
  emptySub:       { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 21, marginBottom: 24 },
  generateBtn:    {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.primary, borderRadius: 28, paddingVertical: 15, width: '100%',
  },
  generateBtnText:{ fontSize: 15, fontWeight: '700', color: '#fff' },

  // Quick start
  quickTitle: { fontSize: 18, fontWeight: '800', color: colors.dark, marginBottom: 14 },
  quickRow:   { flexDirection: 'row', gap: 10, marginBottom: 16 },
  quickCard:  {
    flex: 1, backgroundColor: colors.iconPurple, borderRadius: 20,
    paddingVertical: 16, paddingHorizontal: 10, alignItems: 'center',
  },
  quickIconCircle: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#DDD6FE',
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
  },
  quickCardTitle: { fontSize: 11, fontWeight: '800', color: colors.dark, textAlign: 'center', marginBottom: 4, lineHeight: 15 },
  quickCardSub:   { fontSize: 10, color: colors.textMuted, textAlign: 'center', lineHeight: 14 },

  // Motivation banner
  motiveBanner: {
    backgroundColor: colors.iconPurple, borderRadius: 20, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden',
  },
  motiveEmoji:     { fontSize: 30 },
  motiveTitle:     { fontSize: 13, fontWeight: '800', color: colors.dark, marginBottom: 4 },
  motiveSub:       { fontSize: 11, color: colors.textMuted, lineHeight: 16 },
  motiveDecoRight: { alignItems: 'center', paddingLeft: 4 },

  // Regen button
  regenBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1.5, borderColor: colors.primary, borderRadius: 28, paddingVertical: 13, marginTop: 4,
  },
  regenText: { fontSize: 14, fontWeight: '700', color: colors.primary },
})
