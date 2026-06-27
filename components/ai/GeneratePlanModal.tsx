import React, { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  ScrollView, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { useApi } from '../../lib/api'
import type { AIPlan, Exercise, WorkoutDay, FoodItem, DayMeals } from '../../store/useAppStore'

// ─── Constants ────────────────────────────────────────────────────────────────

const PLAN_SERVICE_URL = process.env.EXPO_PUBLIC_PLAN_SERVICE_URL ?? 'http://localhost:8000'
const DAY_LABELS       = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

const GOAL_OPTIONS = [
  { key: 'giảm cân',        label: 'Giảm cân' },
  { key: 'tăng cân',        label: 'Tăng cân' },
  { key: 'tăng cơ giảm mỡ', label: 'Tăng cơ giảm mỡ' },
  { key: 'duy trì',         label: 'Duy trì' },
]
const ACTIVITY_OPTIONS = [
  { key: 'nhẹ',        label: 'Nhẹ' },
  { key: 'trung bình', label: 'Vừa phải' },
  { key: 'cao',        label: 'Cao' },
]
const TRAINING_OPTIONS = [
  { key: 'người mới',     label: 'Người mới' },
  { key: 'biết cơ bản',   label: 'Cơ bản' },
  { key: 'đã thành thạo', label: 'Thành thạo' },
]
const LOCATION_OPTIONS = [
  { key: 'ở nhà',     label: 'Ở nhà' },
  { key: 'phòng tập', label: 'Phòng tập' },
]

// ─── Utilities (shared plan mapping logic) ────────────────────────────────────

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

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getDayLabel(d: Date): string {
  return DAY_LABELS[d.getDay()]
}

function translateMuscle(group: string): string {
  const map: Record<string, string> = {
    chest: 'Ngực', legs: 'Chân', core: 'Core', back: 'Lưng',
    cardio: 'Cardio', mobility: 'Toàn thân', shoulders: 'Vai',
    glutes: 'Mông', biceps: 'Tay', triceps: 'Tay', arms: 'Tay',
  }
  return map[group] ?? group
}

function mapFoodItems(items: any[]): FoodItem[] {
  return (items ?? []).map(item => ({
    food_id:   item.food_id ?? 0,
    name:      item.ten_mon,
    serving_g: item.grams,
    calories:  item.calories,
    protein_g: item.protein_g,
    carb_g:    item.carbs_g,
    fat_g:     item.fat_g ?? 0,
    fiber_g:   item.fiber_g ?? 0,
    category:  item.loai_do_an ?? 'Món chính',
  }))
}

function deriveFocus(exercises: Exercise[]): string {
  if (exercises.length === 0) return 'Nghỉ ngơi'
  const muscles = [...new Set(exercises.map(e => e.muscle))]
  if (muscles.includes('Cardio') && muscles.length > 1) return 'Cardio + Sức mạnh'
  if (muscles.includes('Cardio')) return 'Cardio'
  if (muscles.length === 1) return muscles[0]
  return 'Toàn thân'
}

export function mapApiResponse(data: any, planStart = new Date()): AIPlan {
  const startDate = startOfDay(planStart)

  const workout_days: WorkoutDay[] = Object.entries(data.workout_plan)
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .map(([, d]: [string, any], idx) => {
      const date    = addDays(startDate, idx)
      const isRest  = d.type === 'rest'
      const exercises: Exercise[] = isRest ? [] : (d.exercises ?? []).map((ex: any) => ({
        id:            ex.exercise_id ?? '',
        name:          ex.exercise_name_vi,
        muscle:        translateMuscle(ex.muscle_group),
        difficulty:    ex.difficulty ?? 'beginner',
        equipment:     ex.equipment ?? 'bodyweight',
        duration_min:  ex.duration_min ?? 0,
        calories_burn: ex.calories_burn ?? 0,
      }))
      return {
        label:    getDayLabel(date),
        num:      date.getDate(),
        date:     toDateStr(date),
        type:     d.type,
        focus:    isRest ? 'Nghỉ ngơi' : deriveFocus(exercises),
        duration: exercises.reduce((s, e) => s + e.duration_min, 0),
        calBurn:  d.total_workout_calories ?? 0,
        exercises,
      }
    })

  const meal_days: DayMeals[] = Object.entries(data.meal_plan)
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .map(([, d]: [string, any], idx) => {
      const date = addDays(startDate, idx)
      return {
        label:            getDayLabel(date),
        num:              date.getDate(),
        date:             toDateStr(date),
        breakfast:        mapFoodItems(d.breakfast),
        lunch:            mapFoodItems(d.lunch),
        dinner:           mapFoodItems(d.dinner),
        total_calories:   d.total_calories_intake,
        total_protein_g:  d.total_protein_g,
        total_carb_g:     d.total_carb_g,
        total_fat_g:      d.total_fat_g,
        total_fiber_g:    d.total_fiber_g ?? 0,
        eating_target:    d.eating_target ?? d.target_calories ?? 0,
        workout_calories: d.workout_calories ?? 0,
        net_calories:     d.net_calories ?? d.total_calories_intake,
      }
    })

  return {
    week_start: toDateStr(startDate),
    created_at: new Date().toISOString(),
    health_metrics: {
      bmi:             data.health_metrics.bmi,
      bmi_status:      data.health_metrics.bmi_status,
      target_calories: data.health_metrics.target_calories,
      bmr:             data.health_metrics.bmr,
      tdee:            data.health_metrics.tdee,
      macro:           data.health_metrics.macro,
    },
    goal:             data.user_input?.goal ?? '',
    plan_label:       data.plan_info?.plan_label ?? '—',
    workout_location: data.plan_info?.workout_location ?? '',
    workout_days,
    meal_days,
    weekly_summary: data.weekly_summary,
    explanation:    data.explanation,
    warning:        data.warning,
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

type Props = {
  visible:   boolean
  onClose:   () => void
  onSuccess: (plan: AIPlan) => void
}

export default function GeneratePlanModal({ visible, onClose, onSuccess }: Props) {
  const { authFetch }              = useApi()
  const [generating, setGenerating] = useState(false)
  const [error,      setError]      = useState<string | null>(null)

  const [goal,     setGoal]     = useState('giảm cân')
  const [gender,   setGender]   = useState('nam')
  const [activity, setActivity] = useState('trung bình')
  const [training, setTraining] = useState('người mới')
  const [location, setLocation] = useState('ở nhà')
  const [age,      setAge]      = useState('22')
  const [weight,   setWeight]   = useState('70')
  const [height,   setHeight]   = useState('170')
  const [days,     setDays]     = useState('4')

  const handleGenerate = async () => {
    setGenerating(true)
    setError(null)
    try {
      const resp = await fetch(`${PLAN_SERVICE_URL}/generate`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          age:                   parseInt(age)     || 22,
          gender,
          height_cm:             parseFloat(height) || 170,
          weight_kg:             parseFloat(weight) || 70,
          activity_level:        activity,
          workout_days_per_week: parseInt(days)    || 4,
          goal,
          training_level:        training,
          workout_location:      location,
        }),
      })
      if (!resp.ok) {
        const errBody = await resp.json().catch(() => ({}))
        throw new Error(errBody.detail ?? `Lỗi server (${resp.status})`)
      }
      const data   = await resp.json()
      const mapped = mapApiResponse(data)
      const saved = await authFetch<{ planData: AIPlan }>('/api/ai-plan', {
        method: 'POST',
        body:   JSON.stringify({ planData: mapped }),
      })
      onSuccess(saved.planData ?? mapped)
    } catch (err: any) {
      setError(err.message ?? 'Không thể kết nối đến server. Kiểm tra plan service đang chạy.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <View style={s.handle} />
            <Text style={s.title}>Tạo kế hoạch AI</Text>

            <ScrollView showsVerticalScrollIndicator={false}>

              {error && (
                <View style={s.errorBanner}>
                  <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
                  <Text style={s.errorText}>{error}</Text>
                </View>
              )}

              <Text style={s.fieldLabel}>Mục tiêu</Text>
              <View style={s.optionRow}>
                {GOAL_OPTIONS.map(o => (
                  <TouchableOpacity key={o.key} style={[s.chip, goal === o.key && s.chipActive]} onPress={() => setGoal(o.key)}>
                    <Text style={[s.chipText, goal === o.key && s.chipTextActive]}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.fieldLabel}>Giới tính</Text>
              <View style={s.optionRow}>
                {[{ key: 'nam', label: 'Nam' }, { key: 'nữ', label: 'Nữ' }].map(o => (
                  <TouchableOpacity key={o.key} style={[s.chip, gender === o.key && s.chipActive]} onPress={() => setGender(o.key)}>
                    <Text style={[s.chipText, gender === o.key && s.chipTextActive]}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.fieldLabel}>Mức hoạt động</Text>
              <View style={s.optionRow}>
                {ACTIVITY_OPTIONS.map(o => (
                  <TouchableOpacity key={o.key} style={[s.chip, activity === o.key && s.chipActive]} onPress={() => setActivity(o.key)}>
                    <Text style={[s.chipText, activity === o.key && s.chipTextActive]}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.fieldLabel}>Trình độ tập luyện</Text>
              <View style={s.optionRow}>
                {TRAINING_OPTIONS.map(o => (
                  <TouchableOpacity key={o.key} style={[s.chip, training === o.key && s.chipActive]} onPress={() => setTraining(o.key)}>
                    <Text style={[s.chipText, training === o.key && s.chipTextActive]}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.fieldLabel}>Nơi tập luyện</Text>
              <View style={s.optionRow}>
                {LOCATION_OPTIONS.map(o => (
                  <TouchableOpacity key={o.key} style={[s.chip, location === o.key && s.chipActive]} onPress={() => setLocation(o.key)}>
                    <Text style={[s.chipText, location === o.key && s.chipTextActive]}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.fieldLabel}>Thông tin cơ thể</Text>
              <View style={s.inputGrid}>
                <View style={s.inputItem}>
                  <Text style={s.inputLabel}>Tuổi</Text>
                  <TextInput style={s.input} value={age} onChangeText={setAge} keyboardType="numeric" placeholder="22" />
                </View>
                <View style={s.inputItem}>
                  <Text style={s.inputLabel}>Cân nặng (kg)</Text>
                  <TextInput style={s.input} value={weight} onChangeText={setWeight} keyboardType="numeric" placeholder="70" />
                </View>
                <View style={s.inputItem}>
                  <Text style={s.inputLabel}>Chiều cao (cm)</Text>
                  <TextInput style={s.input} value={height} onChangeText={setHeight} keyboardType="numeric" placeholder="170" />
                </View>
                <View style={s.inputItem}>
                  <Text style={s.inputLabel}>Buổi tập/tuần</Text>
                  <TextInput style={s.input} value={days} onChangeText={setDays} keyboardType="numeric" placeholder="4" />
                </View>
              </View>

              <TouchableOpacity style={s.submitBtn} onPress={handleGenerate} disabled={generating} activeOpacity={0.85}>
                {generating ? (
                  <>
                    <ActivityIndicator color="#fff" size="small" />
                    <Text style={s.submitText}>Đang tạo kế hoạch...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="sparkles-outline" size={18} color="#fff" />
                    <Text style={s.submitText}>Tạo kế hoạch</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity style={s.cancelBtn} onPress={onClose}>
                <Text style={s.cancelText}>Huỷ</Text>
              </TouchableOpacity>

              <View style={{ height: 24 }} />
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet:      { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxHeight: '90%' },
  handle:     { width: 40, height: 4, borderRadius: 2, backgroundColor: '#DDE3EF', alignSelf: 'center', marginBottom: 16 },
  title:      { fontSize: 20, fontWeight: '900', color: colors.dark, marginBottom: 8 },

  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FEF2F2', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10,
    marginBottom: 8, borderWidth: 1, borderColor: '#FECACA',
  },
  errorText: { flex: 1, fontSize: 13, color: '#DC2626', fontWeight: '600' },

  fieldLabel:     { fontSize: 13, fontWeight: '700', color: colors.dark, marginBottom: 8, marginTop: 16 },
  optionRow:      { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip:           { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.bg, borderWidth: 1.5, borderColor: '#E8E4F5' },
  chipActive:     { backgroundColor: '#1E1B4B', borderColor: '#1E1B4B' },
  chipText:       { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  chipTextActive: { color: '#fff' },

  inputGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  inputItem:  { width: '47%' },
  inputLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600', marginBottom: 4 },
  input:      {
    backgroundColor: colors.bg, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 16, fontWeight: '700', color: colors.dark, borderWidth: 1.5, borderColor: '#E8E4F5',
  },
  submitBtn:  {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.primary, borderRadius: 28, paddingVertical: 16, marginTop: 24,
  },
  submitText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  cancelBtn:  { alignItems: 'center', paddingVertical: 14 },
  cancelText: { fontSize: 15, fontWeight: '600', color: colors.textMuted },
})
