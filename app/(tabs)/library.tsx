import React, { useState, useEffect, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  StatusBar, Dimensions, ScrollView, Image, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { colors } from '../../constants/colors'
import { API_URL } from '../../lib/api'
import ExerciseDetailSheet from '../../components/detail/ExerciseDetailSheet'
import FoodDetailSheet from '../../components/detail/FoodDetailSheet'
import type { ExerciseDetailItem } from '../../components/detail/ExerciseDetailSheet'
import type { FoodDetailItem } from '../../components/detail/FoodDetailSheet'

const { width: SCREEN_W } = Dimensions.get('window')
const CARD_W   = (SCREEN_W - 32 - 12) / 2
const CARD_GAP = 12

// ─── API Types ───────────────────────────────────────────────────────────────

type Exercise = {
  _id: string; name: string; name_vi: string
  muscle_group: string; difficulty: 'beginner' | 'intermediate' | 'advanced'
  calories_burn_per_min: number; movement_type: string
  location: string[]; suitable_level: string[]; equipment: string
  image_url: string
}

type Food = {
  _id: string; name: string
  calories_100g: number; protein_100g: number; carb_100g: number; fat_100g: number
  suitable_meal: string[]; category: string; image_url: string
}

// ─── Filter definitions ───────────────────────────────────────────────────────

const EX_LOCATION_CHIPS = [
  { label: 'Tất cả',    value: '' },
  { label: 'Phòng tập', value: 'Phòng tập' },
  { label: 'Ở nhà',     value: 'Ở nhà' },
]
const EX_LEVEL_CHIPS = [
  { label: 'Tất cả',     value: '' },
  { label: 'Cơ bản',     value: 'beginner' },
  { label: 'Trung bình', value: 'intermediate' },
  { label: 'Nâng cao',   value: 'advanced' },
]

type FoodChip = { label: string; param: 'suitable_meal' | 'category' | ''; value: string }
const FOOD_CHIPS: FoodChip[] = [
  { label: 'Tất cả',    param: '',              value: '' },
  { label: 'Sáng',      param: 'suitable_meal',  value: 'breakfast' },
  { label: 'Trưa',      param: 'suitable_meal',  value: 'lunch' },
  { label: 'Tối',       param: 'suitable_meal',  value: 'dinner' },
  { label: 'Món chính', param: 'category',        value: 'main_dish' },
  { label: 'Món phụ',   param: 'suitable_meal',   value: 'snack' },
]

// ─── Visual helpers ───────────────────────────────────────────────────────────

const DIFF_LABEL: Record<string, string> = {
  beginner: 'Cơ bản', intermediate: 'Trung bình', advanced: 'Nâng cao',
}
const DIFF_BG: Record<string, string> = {
  beginner: '#D1FAE5', intermediate: '#FEF3C7', advanced: '#FCE7F3',
}
const DIFF_COLOR: Record<string, string> = {
  beginner: '#10B981', intermediate: '#F59E0B', advanced: '#EC4899',
}

function getMuscleStyle(mg: string): { bg: string; iconColor: string; icon: string } {
  const m = (mg ?? '').toLowerCase()
  if (m.includes('chest') || m.includes('ngực') || m.includes('pec'))
    return { bg: colors.iconBlue,   iconColor: '#3B82F6', icon: 'barbell-outline' }
  if (m.includes('back') || m.includes('lưng') || m.includes('lat'))
    return { bg: colors.iconPurple, iconColor: colors.primary, icon: 'body-outline' }
  if (m.includes('shoulder') || m.includes('vai') || m.includes('delt'))
    return { bg: colors.iconOrange, iconColor: '#F59E0B', icon: 'fitness-outline' }
  if (m.includes('bicep') || m.includes('tricep') || m.includes('arm') || m.includes('tay'))
    return { bg: colors.iconYellow, iconColor: '#D97706', icon: 'barbell-outline' }
  if (m.includes('leg') || m.includes('chân') || m.includes('quad') || m.includes('glute') || m.includes('mông'))
    return { bg: colors.iconGreen,  iconColor: '#10B981', icon: 'walk-outline' }
  if (m.includes('core') || m.includes('bụng') || m.includes('abs'))
    return { bg: colors.iconPink,   iconColor: '#EC4899', icon: 'flash-outline' }
  if (m.includes('cardio') || m.includes('full'))
    return { bg: '#CFFAFE',         iconColor: '#06B6D4', icon: 'heart-outline' }
  return { bg: colors.iconPurple, iconColor: colors.primary, icon: 'body-outline' }
}

function getFoodTypeInfo(food: Food) {
  const cat  = (food.category ?? '').toLowerCase()
  const meal = (food.suitable_meal?.[0] ?? '').toLowerCase()
  if (cat === 'drink')
    return { label: 'Nước uống',   bg: '#CFFAFE',         tag: '#0891B2', tagText: '#fff', icon: 'water-outline' }
  if (cat === 'dessert')
    return { label: 'Tráng miệng', bg: colors.iconPink,   tag: '#F472B6', tagText: '#fff', icon: 'ice-cream-outline' }
  if (cat === 'vegetable')
    return { label: 'Món rau',     bg: colors.iconGreen,  tag: '#10B981', tagText: '#fff', icon: 'leaf-outline' }
  if (meal === 'breakfast')
    return { label: 'Sáng',        bg: colors.iconYellow, tag: '#F59E0B', tagText: '#fff', icon: 'sunny-outline' }
  if (meal === 'lunch')
    return { label: 'Trưa',        bg: colors.iconGreen,  tag: '#10B981', tagText: '#fff', icon: 'restaurant-outline' }
  if (meal === 'dinner')
    return { label: 'Tối',         bg: colors.iconTeal,   tag: '#0891B2', tagText: '#fff', icon: 'cafe-outline' }
  if (meal === 'snack')
    return { label: 'Món phụ',     bg: colors.iconPink,   tag: '#EC4899', tagText: '#fff', icon: 'leaf-outline' }
  return   { label: 'Món chính',   bg: colors.iconOrange, tag: '#F59E0B', tagText: '#fff', icon: 'restaurant-outline' }
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function LibraryScreen() {
  const router = useRouter()

  const [exLocation,     setExLocation]     = useState('')
  const [exLevel,        setExLevel]        = useState('')
  const [activeFoodChip, setActiveFoodChip] = useState<FoodChip>(FOOD_CHIPS[0])

  const [exercises,   setExercises]   = useState<Exercise[]>([])
  const [foods,       setFoods]       = useState<Food[]>([])
  const [loadingEx,   setLoadingEx]   = useState(true)
  const [loadingFood, setLoadingFood] = useState(true)

  const [selectedExercise, setSelectedExercise] = useState<ExerciseDetailItem | null>(null)
  const [selectedFood,     setSelectedFood]     = useState<FoodDetailItem | null>(null)

  const fetchExercises = useCallback(async (location: string, level: string) => {
    setLoadingEx(true)
    try {
      const p = new URLSearchParams({ limit: '8' })
      if (location) p.set('location', location)
      if (level)    p.set('suitable_level', level)
      const res  = await fetch(`${API_URL}/api/exercises?${p}`)
      const data = await res.json()
      setExercises(data.items ?? [])
    } catch { setExercises([]) }
    finally { setLoadingEx(false) }
  }, [])

  const fetchFoods = useCallback(async (chip: FoodChip) => {
    setLoadingFood(true)
    try {
      const p = new URLSearchParams({ limit: '8' })
      if (chip.param && chip.value) p.set(chip.param, chip.value)
      const res  = await fetch(`${API_URL}/api/foods?${p}`)
      const data = await res.json()
      setFoods(data.items ?? [])
    } catch { setFoods([]) }
    finally { setLoadingFood(false) }
  }, [])

  useEffect(() => { fetchExercises(exLocation, exLevel) }, [exLocation, exLevel])
  useEffect(() => { fetchFoods(activeFoodChip) },          [activeFoodChip])

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* ── Page header ────────────────────────────────────────────── */}
        <View style={s.pageHeader}>
          <View style={{ flex: 1 }}>
            <Text style={s.pageTitle}>Thư viện</Text>
            <Text style={s.pageSub}>Khám phá bài tập và thực đơn phù hợp{'\n'}với mục tiêu của bạn.</Text>
          </View>
          <View style={s.avatarWrap}>
            <View style={s.avatarCircle}>
              <Ionicons name="person-outline" size={20} color={colors.primary} />
            </View>
            <View style={s.avatarDot} />
          </View>
        </View>

        {/* ══════════ BÀI TẬP ══════════ */}
        <View style={s.sectionHeader}>
          <View style={s.sectionIconCircle}>
            <Ionicons name="barbell-outline" size={16} color={colors.primary} />
          </View>
          <Text style={s.sectionTitle}>Bài tập</Text>
          <TouchableOpacity style={s.seeAllBtn} onPress={() => router.push('/exercises')}>
            <Text style={s.seeAll}>Xem tất cả</Text>
            <Ionicons name="chevron-forward" size={13} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Location chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={s.filterScroll} contentContainerStyle={s.filterContent}>
          {EX_LOCATION_CHIPS.map(f => (
            <TouchableOpacity key={f.value + '_loc'}
              style={[s.chip, exLocation === f.value && s.chipActive]}
              onPress={() => setExLocation(f.value)}>
              <Text style={[s.chipText, exLocation === f.value && s.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Level chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={[s.filterScroll, { marginTop: -4 }]} contentContainerStyle={s.filterContent}>
          {EX_LEVEL_CHIPS.map(f => (
            <TouchableOpacity key={f.value + '_lvl'}
              style={[s.chipSm, exLevel === f.value && s.chipSmActive]}
              onPress={() => setExLevel(f.value)}>
              <Text style={[s.chipSmText, exLevel === f.value && s.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loadingEx ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : (
          <FlatList
            data={exercises}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={item => item._id}
            snapToInterval={CARD_W + CARD_GAP}
            decelerationRate="fast"
            contentContainerStyle={s.listContent}
            style={s.flatList}
            ListEmptyComponent={<Text style={s.emptyText}>Không có dữ liệu</Text>}
            renderItem={({ item }) => (
              <ExerciseCard item={item} onPress={() => setSelectedExercise({
                name:             item.name_vi || item.name,
                muscle:           item.muscle_group,
                difficulty:       item.difficulty,
                equipment:        item.equipment,
                calories_per_min: item.calories_burn_per_min,
                location:         item.location?.[0],
                movement_type:    item.movement_type,
                image_url:        item.image_url,
              })} />
            )}
          />
        )}

        {/* ══════════ THỰC ĐƠN ══════════ */}
        <View style={[s.sectionHeader, { marginTop: 28 }]}>
          <View style={s.sectionIconCircle}>
            <Ionicons name="restaurant-outline" size={16} color={colors.primary} />
          </View>
          <Text style={s.sectionTitle}>Thực đơn</Text>
          <TouchableOpacity style={s.seeAllBtn} onPress={() => router.push('/foods')}>
            <Text style={s.seeAll}>Xem tất cả</Text>
            <Ionicons name="chevron-forward" size={13} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Food type chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={s.filterScroll} contentContainerStyle={s.filterContent}>
          {FOOD_CHIPS.map(chip => (
            <TouchableOpacity key={chip.label}
              style={[s.chip, activeFoodChip.label === chip.label && s.chipActive]}
              onPress={() => setActiveFoodChip(chip)}>
              <Text style={[s.chipText, activeFoodChip.label === chip.label && s.chipTextActive]}>
                {chip.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loadingFood ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : (
          <FlatList
            data={foods}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={item => item._id}
            snapToInterval={CARD_W + CARD_GAP}
            decelerationRate="fast"
            contentContainerStyle={s.listContent}
            style={s.flatList}
            ListEmptyComponent={<Text style={s.emptyText}>Không có dữ liệu</Text>}
            renderItem={({ item }) => (
              <FoodCard item={item} onPress={() => setSelectedFood({
                name:          item.name,
                category:      item.category,
                calories:      item.calories_100g,
                protein_g:     item.protein_100g,
                carb_g:        item.carb_100g,
                fat_g:         item.fat_100g,
                suitable_meal: item.suitable_meal,
                image_url:     item.image_url,
                isPerHundredG: true,
              })} />
            )}
          />
        )}

        <View style={{ height: 110 }} />
      </ScrollView>

      <ExerciseDetailSheet item={selectedExercise} onClose={() => setSelectedExercise(null)} />
      <FoodDetailSheet     item={selectedFood}     onClose={() => setSelectedFood(null)} />
    </SafeAreaView>
  )
}

// ─── Exercise Card ────────────────────────────────────────────────────────────

function ExerciseCard({ item, onPress }: { item: Exercise; onPress: () => void }) {
  const { bg, iconColor, icon } = getMuscleStyle(item.muscle_group)
  const diffBg    = DIFF_BG[item.difficulty]    ?? '#D1FAE5'
  const diffColor = DIFF_COLOR[item.difficulty] ?? '#10B981'
  const diffLabel = DIFF_LABEL[item.difficulty] ?? item.difficulty
  const name      = item.name_vi || item.name
  const loc       = item.location?.[0]

  return (
    <TouchableOpacity activeOpacity={0.85} style={[s.card, { width: CARD_W }]} onPress={onPress}>

      {/* Image zone */}
      <View style={[s.cardImg, { backgroundColor: bg }]}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }}
            style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        ) : (
          <Ionicons name={icon as any} size={64} color={iconColor} style={{ opacity: 0.2 }} />
        )}
        <View style={s.ghostWrap} pointerEvents="none">
          <Ionicons name={icon as any} size={100} color={iconColor} style={{ opacity: 0.1 }} />
        </View>
        {/* Difficulty badge top-right */}
        <View style={[s.diffBadge, { backgroundColor: diffBg }]}>
          <Text style={[s.diffBadgeText, { color: diffColor }]}>{diffLabel}</Text>
        </View>
      </View>

      {/* Info */}
      <View style={s.cardInfo}>
        <Text style={s.cardName} numberOfLines={2}>{name}</Text>

        {/* Tags row */}
        <View style={s.tagRow}>
          {loc && (
            <View style={[s.tagPill, { backgroundColor: colors.iconPurple }]}>
              <Ionicons name="fitness-outline" size={10} color={colors.primary} />
              <Text style={[s.tagPillText, { color: colors.primary }]} numberOfLines={1}> {loc}</Text>
            </View>
          )}
          <View style={[s.tagPill, { backgroundColor: diffBg }]}>
            <Text style={[s.tagPillText, { color: diffColor }]}>{diffLabel}</Text>
          </View>
        </View>

        {/* Calorie row */}
        {item.calories_burn_per_min > 0 && (
          <View style={s.metaRow}>
            <Ionicons name="flame-outline" size={12} color={colors.orange} />
            <Text style={s.metaText} numberOfLines={1}> {item.calories_burn_per_min} kcal/phút</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  )
}

// ─── Food Card ────────────────────────────────────────────────────────────────

function FoodCard({ item, onPress }: { item: Food; onPress: () => void }) {
  const { label, bg, tag, tagText, icon } = getFoodTypeInfo(item)

  return (
    <TouchableOpacity activeOpacity={0.85} style={[s.card, { width: CARD_W }]} onPress={onPress}>

      {/* Image zone */}
      <View style={[s.foodImg, { backgroundColor: bg }]}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }}
            style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        ) : (
          <Ionicons name={icon as any} size={52} color="rgba(0,0,0,0.15)" />
        )}
        <View style={[s.typeTag, { backgroundColor: tag }]}>
          <Text style={[s.typeTagText, { color: tagText }]}>{label}</Text>
        </View>
      </View>

      {/* Info */}
      <View style={s.cardInfo}>
        <Text style={s.cardName} numberOfLines={2}>{item.name}</Text>
        <Text style={s.calText} numberOfLines={1}>{Math.round(item.calories_100g)} kcal/100g</Text>
        <View style={s.divider} />
        <View style={s.macroRow}>
          <MacroCol label="P" value={Math.round(item.protein_100g)} color="#4ADE80" />
          <MacroCol label="C" value={Math.round(item.carb_100g)}    color="#FBBF24" />
          <MacroCol label="F" value={Math.round(item.fat_100g)}     color="#F87171" />
        </View>
      </View>
    </TouchableOpacity>
  )
}

function MacroCol({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={s.macroItem}>
      <Text style={[s.macroLabel, { color }]}>{label}</Text>
      <Text style={[s.macroValue, { color }]}>{value}g</Text>
    </View>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingTop: 8 },

  // Page header
  pageHeader: {
    flexDirection: 'row', alignItems: 'flex-start',
    paddingHorizontal: 16, marginBottom: 24,
  },
  pageTitle: { fontSize: 30, fontWeight: '900', color: colors.dark, marginBottom: 5 },
  pageSub:   { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  avatarWrap:   { position: 'relative', marginTop: 4 },
  avatarCircle: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: colors.iconPurple, alignItems: 'center', justifyContent: 'center',
  },
  avatarDot: {
    position: 'absolute', top: 1, right: 1,
    width: 11, height: 11, borderRadius: 6,
    backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.bg,
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, marginBottom: 12,
  },
  sectionIconCircle: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.iconPurple,
    alignItems: 'center', justifyContent: 'center', marginRight: 8,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.dark, flex: 1 },
  seeAllBtn:    { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAll:       { fontSize: 13, fontWeight: '600', color: colors.primary },

  // Chips
  filterScroll:  { marginBottom: 10 },
  filterContent: { paddingHorizontal: 16, gap: 8 },

  chip:           { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: '#E8E4F5' },
  chipActive:     { backgroundColor: '#1E1B4B', borderColor: '#1E1B4B' },
  chipText:       { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  chipTextActive: { color: '#fff' },

  chipSm:       { paddingHorizontal: 13, paddingVertical: 6, borderRadius: 18, backgroundColor: '#F3F0FF', borderWidth: 1, borderColor: '#DDD6FE' },
  chipSmActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipSmText:   { fontSize: 12, fontWeight: '600', color: colors.primary },

  // Lists
  flatList:    { paddingLeft: 16 },
  listContent: { gap: CARD_GAP, paddingRight: 16 },
  emptyText:   { color: colors.textMuted, fontSize: 13, marginVertical: 16 },

  // Card shell
  card: {
    borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surface,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 4,
  },

  // Exercise image zone
  cardImg: {
    height: 175, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  ghostWrap:     { position: 'absolute', bottom: -18, right: -18 },
  diffBadge:     { position: 'absolute', top: 10, right: 10, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 },
  diffBadgeText: { fontSize: 10, fontWeight: '800' },

  // Food image zone
  foodImg: {
    height: 150, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  typeTag:     { position: 'absolute', top: 10, left: 10, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 },
  typeTagText: { fontSize: 10, fontWeight: '800' },

  // Card info
  cardInfo: { padding: 12 },
  cardName: { fontSize: 14, fontWeight: '800', color: colors.dark, lineHeight: 19, marginBottom: 8 },

  tagRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 6 },
  tagPill: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4,
  },
  tagPillText: { fontSize: 11, fontWeight: '700', flexShrink: 1 },

  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaText:{ fontSize: 12, color: colors.textMuted, fontWeight: '500', flexShrink: 1 },

  calText:   { fontSize: 12, color: colors.textMuted, fontWeight: '500', marginBottom: 8 },
  divider:   { height: 1, borderStyle: 'dashed', borderWidth: 1, borderColor: '#E8E4F5', marginBottom: 8 },
  macroRow:  { flexDirection: 'row', justifyContent: 'space-between' },
  macroItem: { alignItems: 'center', flex: 1 },
  macroLabel:{ fontSize: 10, fontWeight: '700', marginBottom: 2 },
  macroValue:{ fontSize: 12, fontWeight: '800' },
})
