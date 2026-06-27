import React, { useEffect, useMemo, useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Image, StatusBar, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { colors } from '../constants/colors'
import { API_URL } from '../lib/api'

type ExerciseDoc = {
  _id?: string
  name?: string
  name_vi?: string
  muscle_group?: string
  difficulty?: string
  equipment?: string
  calories_burn_per_min?: number
  movement_type?: string
  instructions?: string
  image_url?: string
  location?: string[]
}

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? ''
}

function getMuscleStyle(muscle: string) {
  const m = muscle.toLowerCase()
  if (m.includes('ngực') || m.includes('chest')) return { bg: colors.iconBlue, color: '#3B82F6', icon: 'barbell-outline' as const, label: 'Ngực' }
  if (m.includes('lưng') || m.includes('back')) return { bg: colors.iconPurple, color: colors.primary, icon: 'body-outline' as const, label: 'Lưng' }
  if (m.includes('vai') || m.includes('shoulder')) return { bg: colors.iconOrange, color: '#F59E0B', icon: 'fitness-outline' as const, label: 'Vai' }
  if (m.includes('tay') || m.includes('bicep') || m.includes('tricep')) return { bg: colors.iconYellow, color: '#D97706', icon: 'barbell-outline' as const, label: 'Tay' }
  if (m.includes('chân') || m.includes('mông') || m.includes('leg') || m.includes('glute')) return { bg: colors.iconGreen, color: '#10B981', icon: 'walk-outline' as const, label: 'Chân/Mông' }
  if (m.includes('core') || m.includes('bụng') || m.includes('abs')) return { bg: colors.iconPink, color: '#EC4899', icon: 'flash-outline' as const, label: 'Core' }
  if (m.includes('cardio')) return { bg: colors.iconTeal, color: '#06B6D4', icon: 'heart-outline' as const, label: 'Cardio' }
  return { bg: colors.iconPurple, color: colors.primary, icon: 'accessibility-outline' as const, label: 'Toàn thân' }
}

const DIFFICULTY_LABEL: Record<string, string> = {
  beginner: 'Cơ bản',
  intermediate: 'Trung bình',
  advanced: 'Nâng cao',
}

const EQUIPMENT_LABEL: Record<string, string> = {
  bodyweight: 'Tự thân',
  dumbbell: 'Tạ đơn',
  barbell: 'Tạ đòn',
  machine: 'Máy tập',
  cable: 'Cáp',
  cardio_machine: 'Máy cardio',
  resistance_band: 'Dây kháng lực',
  kettlebell: 'Kettlebell',
  pull_up_bar: 'Xà đơn',
  none: 'Không cần',
}

const DEFAULT_TIPS = [
  'Khởi động kỹ trước khi tập và tăng cường độ từ từ.',
  'Ưu tiên form đúng hơn tốc độ hoặc mức tạ nặng.',
  'Dừng lại nếu có đau nhói bất thường ở khớp hoặc lưng.',
]

export default function ExerciseDetailScreen() {
  const router = useRouter()
  const params = useLocalSearchParams()
  const initialName = one(params.name)
  const [detail, setDetail] = useState<ExerciseDoc | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const id = one(params.id)
    const name = one(params.name)
    if (!id && !name) return

    setLoading(true)
    const url = id
      ? `${API_URL}/api/exercises/${encodeURIComponent(id)}`
      : `${API_URL}/api/exercises?name=${encodeURIComponent(name)}&limit=1`

    fetch(url)
      .then(res => res.json())
      .then(data => setDetail(id ? data : data.items?.[0] ?? null))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false))
  }, [params.id, params.name])

  const exercise = useMemo(() => {
    const name = detail?.name_vi || detail?.name || initialName
    return {
      name,
      rawName: detail?.name || one(params.rawName) || name,
      muscle: detail?.muscle_group || one(params.muscle),
      difficulty: detail?.difficulty || one(params.difficulty) || 'beginner',
      equipment: detail?.equipment || one(params.equipment),
      duration: Number(one(params.duration)) || 0,
      caloriesBurn: Number(one(params.caloriesBurn)) || 0,
      caloriesPerMin: detail?.calories_burn_per_min ?? Number(one(params.caloriesPerMin)) ?? 0,
      movementType: detail?.movement_type || one(params.movementType),
      imageUrl: detail?.image_url || one(params.imageUrl),
      location: detail?.location?.[0] || one(params.location),
      instructions: detail?.instructions || '',
    }
  }, [detail, initialName, params])

  const muscleCfg = getMuscleStyle(exercise.muscle)
  const searchName = exercise.rawName || exercise.name
  const youtubeQueries = [
    { title: 'Video hướng dẫn', icon: 'logo-youtube' as const, q: `${searchName} exercise tutorial proper form` },
    { title: 'Form đúng', icon: 'body-outline' as const, q: `${searchName} correct form exercise` },
    { title: 'Lỗi thường gặp', icon: 'alert-circle-outline' as const, q: `${searchName} common mistakes exercise` },
  ]
  const instructionLines = exercise.instructions
    ? exercise.instructions.split(/\n|\. /).map(line => line.trim()).filter(Boolean).slice(0, 5)
    : DEFAULT_TIPS

  const openYoutube = (query: string) => {
    WebBrowser.openBrowserAsync(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`)
  }

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <View style={s.topBar}>
          <TouchableOpacity style={s.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back-outline" size={22} color={colors.dark} />
          </TouchableOpacity>
          <Text style={s.topTitle}>Chi tiết bài tập</Text>
          <View style={s.iconBtn} />
        </View>

        <View style={[s.hero, { backgroundColor: muscleCfg.bg }]}>
          {exercise.imageUrl ? (
            <Image source={{ uri: exercise.imageUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
          ) : (
            <Ionicons name={muscleCfg.icon} size={92} color={muscleCfg.color} style={{ opacity: 0.28 }} />
          )}
          {loading && <ActivityIndicator color={colors.primary} style={s.loading} />}
        </View>

        <Text style={s.name}>{exercise.name}</Text>
        <View style={s.pillRow}>
          <View style={[s.pill, { backgroundColor: muscleCfg.bg }]}>
            <Ionicons name={muscleCfg.icon} size={12} color={muscleCfg.color} />
            <Text style={[s.pillText, { color: muscleCfg.color }]}>{exercise.muscle || muscleCfg.label}</Text>
          </View>
          <View style={s.pill}>
            <Ionicons name="speedometer-outline" size={12} color={colors.primary} />
            <Text style={s.pillText}>{DIFFICULTY_LABEL[exercise.difficulty] ?? exercise.difficulty}</Text>
          </View>
          {exercise.equipment ? (
            <View style={s.pill}>
              <Ionicons name="barbell-outline" size={12} color={colors.primary} />
              <Text style={s.pillText}>{EQUIPMENT_LABEL[exercise.equipment] ?? exercise.equipment}</Text>
            </View>
          ) : null}
        </View>

        <View style={s.statsRow}>
          <Stat icon="time-outline" label="Thời lượng" value={exercise.duration ? `${exercise.duration} phút` : 'Theo set'} color="#F59E0B" bg={colors.iconOrange} />
          <Stat icon="flame-outline" label="Calo" value={exercise.caloriesBurn ? `${Math.round(exercise.caloriesBurn)} kcal` : `${exercise.caloriesPerMin || 0} kcal/phút`} color="#EF4444" bg="#FEE2E2" />
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Video YouTube</Text>
          {youtubeQueries.map(item => (
            <TouchableOpacity key={item.title} style={s.videoRow} onPress={() => openYoutube(item.q)} activeOpacity={0.78}>
              <View style={s.youtubeIcon}>
                <Ionicons name={item.icon} size={20} color="#EF4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.videoTitle}>{item.title}</Text>
                <Text style={s.videoSub}>{searchName}</Text>
              </View>
              <Ionicons name="open-outline" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Hướng dẫn và lưu ý</Text>
          {instructionLines.map((line, idx) => (
            <View key={`${line}-${idx}`} style={s.tipRow}>
              <View style={[s.tipDot, { backgroundColor: muscleCfg.color }]} />
              <Text style={s.tipText}>{line.endsWith('.') ? line : `${line}.`}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function Stat({ icon, label, value, color, bg }: {
  icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string; color: string; bg: string
}) {
  return (
    <View style={[s.statCard, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[s.statValue, { color }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 16, fontWeight: '900', color: colors.dark },
  hero: { height: 230, borderRadius: 24, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 18 },
  loading: { position: 'absolute', right: 16, top: 16 },
  name: { fontSize: 25, lineHeight: 32, color: colors.dark, fontWeight: '900', marginBottom: 12 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.iconPurple, borderRadius: 18, paddingHorizontal: 10, paddingVertical: 6 },
  pillText: { fontSize: 12, color: colors.primary, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: { flex: 1, minHeight: 94, borderRadius: 18, padding: 14, justifyContent: 'space-between' },
  statValue: { fontSize: 18, fontWeight: '900' },
  statLabel: { fontSize: 11, color: colors.dark, opacity: 0.58, fontWeight: '700' },
  section: { backgroundColor: colors.surface, borderRadius: 22, padding: 16, marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: colors.dark, marginBottom: 12 },
  videoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  youtubeIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  videoTitle: { fontSize: 14, color: colors.dark, fontWeight: '800' },
  videoSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 9 },
  tipDot: { width: 7, height: 7, borderRadius: 4, marginTop: 7 },
  tipText: { flex: 1, fontSize: 13, lineHeight: 20, color: colors.dark, opacity: 0.78 },
})
