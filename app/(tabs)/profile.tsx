import { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  Image, StyleSheet, SafeAreaView, StatusBar, ActivityIndicator,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useUser, useAuth } from '@clerk/clerk-expo'
import { colors } from '../../constants/colors'
import { useApi } from '../../lib/api'

type IoniconName = React.ComponentProps<typeof Ionicons>['name']

type DbUser = {
  name: string
  email: string
  avatarUrl?: string
  location?: string
  startWeight?: number
  goalWeight?: number
  dailyCalories?: number
  followers: unknown[]
  following: unknown[]
}

type MenuItem = {
  icon: IoniconName; iconColor: string; iconBg: string
  label: string; subtitle: string
}

const MENU: MenuItem[] = [
  { icon: 'body-outline',      iconColor: '#10B981', iconBg: colors.iconGreen,  label: 'Hoạt động thể chất', subtitle: '2 ngày trước'                },
  { icon: 'bar-chart-outline', iconColor: colors.primary, iconBg: colors.iconPurple, label: 'Thống kê',     subtitle: 'Năm nay: 109 km'             },
  { icon: 'map-outline',       iconColor: '#3B82F6', iconBg: colors.iconBlue,   label: 'Lộ trình',          subtitle: '7'                           },
  { icon: 'trophy-outline',    iconColor: '#F59E0B', iconBg: colors.iconOrange, label: 'Kỷ lục',            subtitle: 'Xem tất cả'                  },
  { icon: 'flash-outline',     iconColor: colors.primary, iconBg: colors.iconPurple, label: 'Thiết bị',     subtitle: 'Nike Pegasus 3000: 130.4 km' },
]

export default function ProfileScreen() {
  const { user: clerkUser } = useUser()
  const { signOut } = useAuth()
  const { authFetch } = useApi()

  const [dbUser, setDbUser] = useState<DbUser | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)

  useEffect(() => {
    authFetch<DbUser>('/api/users/me')
      .then(setDbUser)
      .catch(() => setDbUser(null))
      .finally(() => setLoadingProfile(false))
  }, [])

  // Prefer Clerk data (always up-to-date), fall back to DB
  const displayName = clerkUser?.fullName ?? clerkUser?.firstName ?? dbUser?.name ?? 'Người dùng'
  const avatarUrl   = clerkUser?.imageUrl ?? dbUser?.avatarUrl
  const location    = dbUser?.location ?? clerkUser?.primaryEmailAddress?.emailAddress ?? ''

  const startWeight   = dbUser?.startWeight
  const goalWeight    = dbUser?.goalWeight
  const dailyCalories = dbUser?.dailyCalories
  const followingCount = dbUser?.following?.length ?? 0
  const followerCount  = dbUser?.followers?.length ?? 0

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* ── Avatar + tên ── */}
        <View style={s.userRow}>
          <View style={s.avatarWrap}>
            {avatarUrl
              ? <Image source={{ uri: avatarUrl }} style={s.avatar} />
              : <View style={[s.avatar, s.avatarFallback]}>
                  <Text style={s.avatarInitial}>
                    {displayName.charAt(0).toUpperCase()}
                  </Text>
                </View>
            }
          </View>
          <View style={s.userText}>
            {loadingProfile && !clerkUser
              ? <ActivityIndicator size="small" color={colors.primary} />
              : <>
                  <Text style={s.userName}>{displayName}</Text>
                  <Text style={s.userLocation}>{location}</Text>
                </>
            }
          </View>
        </View>

        {/* ── Follow + actions ── */}
        <View style={s.followRow}>
          <Text style={s.followCount}>{followingCount}</Text>
          <Text style={s.followLabel}>Đang theo</Text>
          <View style={s.followDivider} />
          <Text style={s.followCount}>{followerCount}</Text>
          <Text style={s.followLabel}>Người theo dõi</Text>
          <View style={{ flex: 1 }} />
          <TouchableOpacity style={s.actionBtn}>
            <Ionicons name="share-outline" size={18} color={colors.dark} />
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn}>
            <Ionicons name="pencil-outline" size={18} color={colors.dark} />
          </TouchableOpacity>
        </View>

        {/* ── Thẻ chỉ số ── */}
        <View style={s.statRow}>
          <View style={[s.statCard, { backgroundColor: '#D1FAE5' }]}>
            <Text style={[s.statCardLabel, { color: '#10B981' }]}>Cân ban đầu</Text>
            <Text style={s.statCardValue}>
              {startWeight != null ? `${startWeight}` : '—'}
              {startWeight != null && <Text style={s.statCardUnit}> kg</Text>}
            </Text>
            <View style={s.statGhostRow} pointerEvents="none">
              <Ionicons name="scale-outline" size={52} color="#10B981" style={{ opacity: 0.18 }} />
              <Ionicons name="leaf-outline"  size={52} color="#10B981" style={{ opacity: 0.18 }} />
            </View>
          </View>

          <View style={[s.statCard, { backgroundColor: '#DBEAFE' }]}>
            <Text style={[s.statCardLabel, { color: '#3B82F6' }]}>Mục tiêu</Text>
            <Text style={s.statCardValue}>
              {goalWeight != null ? `${goalWeight}` : '—'}
              {goalWeight != null && <Text style={s.statCardUnit}> kg</Text>}
            </Text>
            <View style={s.statGhostCenter} pointerEvents="none">
              <Ionicons name="navigate-circle-outline" size={72} color="#3B82F6" style={{ opacity: 0.15 }} />
            </View>
          </View>

          <View style={[s.statCard, { backgroundColor: '#FEF3C7' }]}>
            <Text style={[s.statCardLabel, { color: '#F59E0B' }]}>Calo / ngày</Text>
            <Text style={s.statCardValue}>
              {dailyCalories != null ? `${dailyCalories}` : '—'}
              {dailyCalories != null && <Text style={s.statCardUnit}> kcal</Text>}
            </Text>
            <View style={s.statGhostCenter} pointerEvents="none">
              <Ionicons name="flame-outline" size={72} color="#F59E0B" style={{ opacity: 0.18 }} />
            </View>
          </View>
        </View>

        {/* ── Menu ── */}
        <View style={s.menuCard}>
          {MENU.map(({ icon, iconColor, iconBg, label, subtitle }, i) => (
            <TouchableOpacity
              key={label}
              style={[s.menuRow, i < MENU.length - 1 && s.menuRowBorder]}
              activeOpacity={0.65}
            >
              <View style={[s.menuIconCircle, { backgroundColor: iconBg }]}>
                <Ionicons name={icon} size={20} color={iconColor} />
              </View>
              <View style={s.menuText}>
                <Text style={s.menuLabel}>{label}</Text>
                <Text style={s.menuSub}>{subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward-outline" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Đăng xuất ── */}
        <TouchableOpacity style={s.signOutBtn} onPress={() => signOut()} activeOpacity={0.75}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={s.signOutText}>Đăng xuất</Text>
        </TouchableOpacity>

        <View style={{ height: 110 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 10 },

  // Avatar
  userRow:      { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  avatarWrap:   { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: '#DDD6FE', padding: 2 },
  avatar:       { width: '100%', height: '100%', borderRadius: 36 },
  avatarFallback: {
    backgroundColor: colors.iconPurple,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInitial: { fontSize: 30, fontWeight: '800', color: colors.primary },
  userText:     { marginLeft: 16, flex: 1 },
  userName:     { fontSize: 22, fontWeight: '800', color: colors.dark },
  userLocation: { fontSize: 13, color: colors.textMuted, marginTop: 3 },

  // Follow
  followRow:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 24 },
  followCount:  { fontSize: 20, fontWeight: '900', color: colors.dark },
  followLabel:  { fontSize: 12, color: colors.textMuted, marginRight: 4 },
  followDivider:{ width: 1, height: 22, backgroundColor: '#DDE3EF', marginHorizontal: 4 },
  actionBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: '#E8E4F5',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },

  // Stat cards
  statRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: { flex: 1, borderRadius: 22, padding: 14, overflow: 'hidden', minHeight: 130 },
  statCardLabel: { fontSize: 11, fontWeight: '700', marginBottom: 6 },
  statCardValue: { fontSize: 20, fontWeight: '900', color: colors.dark },
  statCardUnit:  { fontSize: 13, fontWeight: '500', color: colors.dark },
  statGhostRow: {
    position: 'absolute', bottom: 4, left: 4, right: 4,
    flexDirection: 'row', justifyContent: 'space-between',
  },
  statGhostCenter: { position: 'absolute', bottom: -8, right: -8 },

  // Menu
  menuCard: {
    backgroundColor: colors.surface, borderRadius: 24,
    paddingHorizontal: 16, overflow: 'hidden',
    shadowColor: '#1A1A2E', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 10, elevation: 2,
  },
  menuRow:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, gap: 14 },
  menuRowBorder:  { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  menuIconCircle: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  menuText:       { flex: 1 },
  menuLabel:      { fontSize: 15, fontWeight: '700', color: colors.dark },
  menuSub:        { fontSize: 12, color: colors.textMuted, marginTop: 2 },

  // Sign out
  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, marginTop: 20, paddingVertical: 14,
    backgroundColor: '#FFF1F2', borderRadius: 16,
    borderWidth: 1, borderColor: '#FECDD3',
  },
  signOutText: { fontSize: 15, fontWeight: '700', color: colors.error },
})
