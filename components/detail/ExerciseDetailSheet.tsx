import React, { useState, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView, Image,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../constants/colors'
import { API_URL } from '../../lib/api'

// ─── Public types ─────────────────────────────────────────────────────────────

export type ExerciseDetailItem = {
  name: string
  muscle: string
  difficulty: string
  equipment?: string
  duration_min?: number
  calories_burn?: number
  calories_per_min?: number
  location?: string
  movement_type?: string
  image_url?: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getMuscleConfig(muscle: string) {
  const m = (muscle ?? '').toLowerCase()
  if (m.includes('ngực') || m.includes('chest'))
    return { bg: colors.iconBlue,   iconColor: '#3B82F6',      icon: 'barbell-outline'       as const, label: 'Ngực' }
  if (m.includes('lưng') || m.includes('back'))
    return { bg: colors.iconPurple, iconColor: colors.primary, icon: 'body-outline'          as const, label: 'Lưng' }
  if (m.includes('vai') || m.includes('shoulder'))
    return { bg: colors.iconOrange, iconColor: '#F59E0B',      icon: 'fitness-outline'       as const, label: 'Vai' }
  if (m.includes('tay') || m.includes('bicep') || m.includes('arm') || m.includes('tricep'))
    return { bg: colors.iconYellow, iconColor: '#D97706',      icon: 'barbell-outline'       as const, label: 'Tay' }
  if (m.includes('chân') || m.includes('leg') || m.includes('mông') || m.includes('glut'))
    return { bg: colors.iconGreen,  iconColor: '#10B981',      icon: 'walk-outline'          as const, label: 'Chân/Mông' }
  if (m.includes('core') || m.includes('bụng') || m.includes('abs'))
    return { bg: colors.iconPink,   iconColor: '#EC4899',      icon: 'flash-outline'         as const, label: 'Core' }
  if (m.includes('cardio'))
    return { bg: '#CFFAFE',         iconColor: '#06B6D4',      icon: 'heart-outline'         as const, label: 'Cardio' }
  return   { bg: colors.iconPurple, iconColor: colors.primary, icon: 'accessibility-outline' as const, label: 'Toàn thân' }
}

const DIFF_CFG: Record<string, { label: string; bg: string; color: string }> = {
  beginner:     { label: 'Cơ bản',     bg: '#D1FAE5', color: '#10B981' },
  intermediate: { label: 'Trung bình', bg: '#FEF3C7', color: '#F59E0B' },
  advanced:     { label: 'Nâng cao',   bg: '#FCE7F3', color: '#EC4899' },
}

const EQUIP_LABEL: Record<string, string> = {
  bodyweight:      'Tự thân',       dumbbell:       'Tạ đơn',
  barbell:         'Tạ đòn',        machine:        'Máy tập',
  cable:           'Cáp',           cardio_machine: 'Máy Cardio',
  resistance_band: 'Dây kháng lực', kettlebell:     'Kettlebell',
  pull_up_bar:     'Xà đơn',        none:           'Không cần',
}

const MUSCLE_TIPS: Record<string, string[]> = {
  'Ngực':       ['Giữ vai ra sau, ngực mở rộng khi thực hiện.', 'Thở ra khi đẩy, thở vào khi hạ tạ.', 'Siết ngực ở điểm cao nhất của động tác.'],
  'Lưng':       ['Giữ lưng thẳng, tránh cong vẹo cột sống.', 'Kéo bằng cơ lưng, không dùng lực tay quá nhiều.', 'Kiểm soát chuyển động ở pha hạ xuống.'],
  'Vai':        ['Không nhún vai khi thực hiện động tác.', 'Giữ cùi chỏ hơi cong để bảo vệ khớp vai.', 'Tập trung vào cảm giác cơ vai co giãn.'],
  'Tay':        ['Giữ khuỷu tay cố định, chỉ di chuyển cẳng tay.', 'Siết cơ ở đỉnh động tác trong 1 giây.', 'Hạ tạ chậm để tăng hiệu quả bài tập.'],
  'Chân/Mông':  ['Đầu gối không vượt quá ngón chân khi squat.', 'Ngồi xuống sâu như ngồi vào ghế, giữ lưng thẳng.', 'Phân bổ trọng lượng đều ở cả hai chân.'],
  'Core':       ['Thở đều, không nín thở trong suốt bài tập.', 'Siết chặt cơ bụng trong toàn bộ chuyển động.', 'Giữ lưng dưới không cong khỏi mặt sàn.'],
  'Cardio':     ['Khởi động 5 phút trước khi bắt đầu.', 'Duy trì nhịp tim ở mức 60–80% nhịp tim tối đa.', 'Hạ nhiệt và giãn cơ sau khi hoàn thành buổi tập.'],
  'Toàn thân':  ['Nghỉ 60–90 giây giữa các set.', 'Uống đủ nước trong suốt buổi tập.', 'Ưu tiên form động tác đúng hơn trọng lượng nặng.'],
}

// ─── Component ────────────────────────────────────────────────────────────────

type Props = {
  item: ExerciseDetailItem | null
  onClose: () => void
}

export default function ExerciseDetailSheet({ item, onClose }: Props) {
  const [fetchedImgUrl, setFetchedImgUrl] = useState<string | null>(null)

  useEffect(() => {
    setFetchedImgUrl(null)
    if (!item?.name || item.image_url) return
    fetch(`${API_URL}/api/exercises?name=${encodeURIComponent(item.name)}&limit=1`)
      .then(r => r.json())
      .then(data => { if (data.items?.[0]?.image_url) setFetchedImgUrl(data.items[0].image_url) })
      .catch(() => {})
  }, [item?.name, item?.image_url])

  if (!item) return null

  const imgUrl = item.image_url || fetchedImgUrl

  const muscleCfg  = getMuscleConfig(item.muscle)
  const diffCfg    = DIFF_CFG[item.difficulty] ?? DIFF_CFG.beginner
  const equipLabel = item.equipment ? (EQUIP_LABEL[item.equipment] ?? item.equipment) : null
  const tips       = MUSCLE_TIPS[muscleCfg.label] ?? MUSCLE_TIPS['Toàn thân']
  const hasDuration = (item.duration_min ?? 0) > 0
  const hasCalBurn  = (item.calories_burn ?? 0) > 0
  const hasCalMin   = (item.calories_per_min ?? 0) > 0

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.sheet}>
          <View style={s.handle} />

          {/* ── Header: image or colored bg ──────────────────── */}
          {imgUrl ? (
            <View style={s.headerZone}>
              <Image source={{ uri: imgUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
              {/* Dark gradient overlay at bottom */}
              <View style={s.imgOverlay} />
              <View style={[s.diffBadge, { backgroundColor: diffCfg.bg }]}>
                <Text style={[s.diffText, { color: diffCfg.color }]}>{diffCfg.label}</Text>
              </View>
              <TouchableOpacity style={[s.closeBtn, s.closeBtnDark]} onPress={onClose} activeOpacity={0.7}>
                <Ionicons name="close" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[s.headerZone, { backgroundColor: muscleCfg.bg }]}>
              <View style={s.ghost} pointerEvents="none">
                <Ionicons name={muscleCfg.icon} size={160} color={muscleCfg.iconColor} style={{ opacity: 0.13 }} />
              </View>
              <View style={[s.mainIcon, { backgroundColor: muscleCfg.iconColor + '22', borderColor: muscleCfg.iconColor + '55' }]}>
                <Ionicons name={muscleCfg.icon} size={48} color={muscleCfg.iconColor} />
              </View>
              <View style={[s.diffBadge, { backgroundColor: diffCfg.bg }]}>
                <Text style={[s.diffText, { color: diffCfg.color }]}>{diffCfg.label}</Text>
              </View>
              <TouchableOpacity style={s.closeBtn} onPress={onClose} activeOpacity={0.7}>
                <Ionicons name="close" size={18} color={colors.dark} />
              </TouchableOpacity>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>

            {/* ── Name ─────────────────────────────────────────── */}
            <Text style={s.name}>{item.name}</Text>

            {/* ── Attribute pills ──────────────────────────────── */}
            <View style={s.pillRow}>
              <View style={[s.pill, { backgroundColor: muscleCfg.bg }]}>
                <Ionicons name={muscleCfg.icon} size={11} color={muscleCfg.iconColor} />
                <Text style={[s.pillText, { color: muscleCfg.iconColor }]}>{item.muscle}</Text>
              </View>
              {item.location ? (
                <View style={s.pill}>
                  <Ionicons
                    name={item.location.toLowerCase().includes('nhà') ? 'home-outline' : 'fitness-outline'}
                    size={11} color={colors.primary}
                  />
                  <Text style={s.pillText}>{item.location}</Text>
                </View>
              ) : null}
              {item.movement_type ? (
                <View style={s.pill}>
                  <Ionicons name="move-outline" size={11} color={colors.primary} />
                  <Text style={s.pillText}>{item.movement_type}</Text>
                </View>
              ) : null}
            </View>

            {/* ── Stats row ────────────────────────────────────── */}
            {(hasDuration || hasCalBurn || hasCalMin || equipLabel) ? (
              <View style={s.statsRow}>
                {hasDuration && (
                  <View style={[s.statCard, { backgroundColor: colors.iconOrange }]}>
                    <Ionicons name="time-outline" size={22} color="#F59E0B" />
                    <Text style={[s.statVal, { color: '#F59E0B' }]}>{item.duration_min}</Text>
                    <Text style={s.statLbl}>phút</Text>
                  </View>
                )}
                {hasCalBurn && (
                  <View style={[s.statCard, { backgroundColor: '#FECACA' }]}>
                    <Ionicons name="flame-outline" size={22} color="#EF4444" />
                    <Text style={[s.statVal, { color: '#EF4444' }]}>{Math.round(item.calories_burn!)}</Text>
                    <Text style={s.statLbl}>kcal đốt</Text>
                  </View>
                )}
                {hasCalMin && !hasCalBurn && (
                  <View style={[s.statCard, { backgroundColor: '#FECACA' }]}>
                    <Ionicons name="flame-outline" size={22} color="#EF4444" />
                    <Text style={[s.statVal, { color: '#EF4444' }]}>{item.calories_per_min}</Text>
                    <Text style={s.statLbl}>kcal/phút</Text>
                  </View>
                )}
                {equipLabel ? (
                  <View style={[s.statCard, { backgroundColor: colors.iconPurple }]}>
                    <Ionicons name="barbell-outline" size={22} color={colors.primary} />
                    <Text style={[s.statVal, { color: colors.primary, fontSize: 13 }]} numberOfLines={1}>{equipLabel}</Text>
                    <Text style={s.statLbl}>thiết bị</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={s.divider} />

            {/* ── Tips ─────────────────────────────────────────── */}
            <View style={s.tipsSection}>
              <View style={s.tipsTitleRow}>
                <View style={s.tipsIconCircle}>
                  <Ionicons name="bulb-outline" size={14} color="#F59E0B" />
                </View>
                <Text style={s.tipsTitle}>Lưu ý khi tập</Text>
              </View>
              {tips.map((tip, i) => (
                <View key={i} style={s.tipRow}>
                  <View style={[s.tipDot, { backgroundColor: muscleCfg.iconColor }]} />
                  <Text style={s.tipText}>{tip}</Text>
                </View>
              ))}
            </View>

            <View style={{ height: 28 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet:   {
    backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32,
    maxHeight: '90%', overflow: 'hidden',
  },
  handle: {
    width: 40, height: 4, borderRadius: 2, backgroundColor: '#DDE3EF',
    alignSelf: 'center', marginTop: 12, marginBottom: 0,
  },

  // Header
  headerZone:   { height: 210, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ghost:        { position: 'absolute', right: -24, bottom: -24 },
  mainIcon:     { width: 92, height: 92, borderRadius: 46, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  imgOverlay:   {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 80,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  diffBadge:    { position: 'absolute', top: 14, right: 14, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 },
  diffText:     { fontSize: 11, fontWeight: '800' },
  closeBtn:     {
    position: 'absolute', top: 12, left: 12,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center', justifyContent: 'center',
  },
  closeBtnDark: { backgroundColor: 'rgba(0,0,0,0.4)' },

  content: { paddingHorizontal: 20, paddingTop: 18 },
  name:    { fontSize: 22, fontWeight: '900', color: colors.dark, marginBottom: 10, lineHeight: 28 },

  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  pill:    {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.iconPurple, borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  pillText: { fontSize: 12, fontWeight: '700', color: colors.primary },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  statCard: { flex: 1, borderRadius: 18, padding: 14, alignItems: 'center', gap: 5, minHeight: 95 },
  statVal:  { fontSize: 20, fontWeight: '900' },
  statLbl:  { fontSize: 10, color: colors.dark, opacity: 0.6, fontWeight: '600' },

  divider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: 18 },

  tipsSection:    { backgroundColor: '#FFFBEB', borderRadius: 20, padding: 16 },
  tipsTitleRow:   { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  tipsIconCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' },
  tipsTitle:      { fontSize: 14, fontWeight: '800', color: colors.dark },
  tipRow:         { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
  tipDot:         { width: 7, height: 7, borderRadius: 4, marginTop: 6, flexShrink: 0 },
  tipText:        { fontSize: 13, color: colors.dark, lineHeight: 20, flex: 1, opacity: 0.8 },
})
