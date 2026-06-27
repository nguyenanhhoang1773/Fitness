import { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useUser, useAuth } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { colors } from "../../constants/colors";
import { useApi } from "../../lib/api";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

type DbUser = {
  name: string;
  email: string;
  avatarUrl?: string;
  location?: string;
  startWeight?: number;
  goalWeight?: number;
  dailyCalories?: number;
  followers: unknown[];
  following: unknown[];
};

type CalendarExercise = {
  id: string;
  name: string;
  muscle?: string;
  duration_min: number;
  calories_burn: number;
  completed: boolean;
};

type CalendarDay = {
  date: string;
  day: number;
  weekday: string;
  focus: string;
  type: "workout" | "rest";
  totalExercises: number;
  completedExercises: number;
  completedDay: boolean;
  duration: number;
  calBurn: number;
  exercises: CalendarExercise[];
};

type MonthlySummary = {
  totalWorkouts: number;
  activeWorkoutDays: number;
  completedExercises: number;
  plannedWorkouts30d: number;
  totalCaloriesBurned: number;
  avgCaloriesEaten: number;
  daysWithNutritionLog: number;
  nutritionSource: "progress" | "plan";
  avgPlanCalories: number;
  avgProtein: number;
  avgCarbs: number;
  avgFat: number;
  weightChange: number | null;
  calendar: {
    month: number;
    year: number;
    firstWeekday: number;
    days: CalendarDay[];
  };
};

type MenuItem = {
  icon: IoniconName;
  iconColor: string;
  iconBg: string;
  label: string;
  subtitle: string;
};

const MENU: MenuItem[] = [
  {
    icon: "body-outline",
    iconColor: "#10B981",
    iconBg: colors.iconGreen,
    label: "Hoạt động thể chất",
    subtitle: "Theo dõi lịch sử vận động",
  },
  {
    icon: "bar-chart-outline",
    iconColor: colors.primary,
    iconBg: colors.iconPurple,
    label: "Thống kê",
    subtitle: "Tập luyện và dinh dưỡng 30 ngày",
  },
  {
    icon: "map-outline",
    iconColor: "#3B82F6",
    iconBg: colors.iconBlue,
    label: "Lộ trình",
    subtitle: "Kế hoạch và mục tiêu",
  },
  {
    icon: "trophy-outline",
    iconColor: "#F59E0B",
    iconBg: colors.iconOrange,
    label: "Kỷ lục",
    subtitle: "Xem thành tích cá nhân",
  },
  {
    icon: "flash-outline",
    iconColor: colors.primary,
    iconBg: colors.iconPurple,
    label: "Thiết bị",
    subtitle: "Thiết bị tập luyện",
  },
];

const WEEK_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addMonths(d: Date, months: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + months, 1);
}

function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export default function ProfileScreen() {
  const { user: clerkUser } = useUser();
  const { signOut } = useAuth();
  const router = useRouter();
  const { authFetch } = useApi();
  const authFetchRef = useRef(authFetch);

  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [monthlySummary, setMonthlySummary] = useState<MonthlySummary | null>(
    null,
  );
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [showStats, setShowStats] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [summaryMonth, setSummaryMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    authFetchRef.current = authFetch;
  }, [authFetch]);

  const loadSummary = useCallback((monthDate: Date) => {
    setLoadingSummary(true);
    const month = monthDate.getMonth() + 1;
    const year = monthDate.getFullYear();
    authFetchRef
      .current<MonthlySummary>(
        `/api/progress/summary?month=${month}&year=${year}`,
      )
      .then((data) => {
        setMonthlySummary(data);
        const now = new Date();
        const todayKey = toDateKey(now);
        const defaultDate = isSameMonth(monthDate, now)
          ? data.calendar.days.find((day) => day.date === todayKey)?.date
          : undefined;
        setSelectedDate(defaultDate ?? data.calendar.days[0]?.date ?? null);
      })
      .catch(() => setMonthlySummary(null))
      .finally(() => setLoadingSummary(false));
  }, []);

  const changeSummaryMonth = useCallback((offset: number) => {
    setSummaryMonth((prev) => addMonths(prev, offset));
  }, []);

  useEffect(() => {
    authFetchRef
      .current<DbUser>("/api/users/me")
      .then(setDbUser)
      .catch(() => setDbUser(null))
      .finally(() => setLoadingProfile(false));
  }, []);

  useEffect(() => {
    loadSummary(summaryMonth);
  }, [loadSummary, summaryMonth]);

  const displayName =
    clerkUser?.fullName ?? clerkUser?.firstName ?? dbUser?.name ?? "Người dùng";
  const avatarUrl = clerkUser?.imageUrl ?? dbUser?.avatarUrl;
  const location =
    dbUser?.location ?? clerkUser?.primaryEmailAddress?.emailAddress ?? "";
  const startWeight = dbUser?.startWeight;
  const goalWeight = dbUser?.goalWeight;
  const dailyCalories = dbUser?.dailyCalories;
  const followingCount = dbUser?.following?.length ?? 0;
  const followerCount = dbUser?.followers?.length ?? 0;
  const nutritionAvg =
    monthlySummary?.avgCaloriesEaten || monthlySummary?.avgPlanCalories || 0;
  const selectedDay =
    monthlySummary?.calendar.days.find((day) => day.date === selectedDate) ??
    monthlySummary?.calendar.days[0];
  const canGoNextMonth = !isSameMonth(summaryMonth, new Date());

  return (
    <SafeAreaView style={s.root}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={colors.bg}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >
        <View style={s.userRow}>
          <View style={s.avatarWrap}>
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={s.avatar}
              />
            ) : (
              <View style={[s.avatar, s.avatarFallback]}>
                <Text style={s.avatarInitial}>
                  {displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
          <View style={s.userText}>
            {loadingProfile && !clerkUser ? (
              <ActivityIndicator
                size="small"
                color={colors.primary}
              />
            ) : (
              <>
                <Text style={s.userName}>{displayName}</Text>
                <Text style={s.userLocation}>{location}</Text>
              </>
            )}
          </View>
        </View>

        <View style={s.followRow}>
          <Text style={s.followCount}>{followingCount}</Text>
          <Text style={s.followLabel}>Đang theo</Text>
          <View style={s.followDivider} />
          <Text style={s.followCount}>{followerCount}</Text>
          <Text style={s.followLabel}>Người theo dõi</Text>
          <View style={{ flex: 1 }} />
          <TouchableOpacity style={s.actionBtn}>
            <Ionicons
              name="share-outline"
              size={18}
              color={colors.dark}
            />
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn}>
            <Ionicons
              name="pencil-outline"
              size={18}
              color={colors.dark}
            />
          </TouchableOpacity>
        </View>

        <View style={s.menuCard}>
          {MENU.map((item, i) => (
            <TouchableOpacity
              key={item.label}
              style={[s.menuRow, i < MENU.length - 1 && s.menuRowBorder]}
              activeOpacity={0.65}
              onPress={() => {
                if (item.icon !== "bar-chart-outline") return;
                setShowStats(true);
                loadSummary(summaryMonth);
              }}
            >
              <View
                style={[s.menuIconCircle, { backgroundColor: item.iconBg }]}
              >
                <Ionicons
                  name={item.icon}
                  size={20}
                  color={item.iconColor}
                />
              </View>
              <View style={s.menuText}>
                <Text style={s.menuLabel}>{item.label}</Text>
                <Text style={s.menuSub}>{item.subtitle}</Text>
              </View>
              {item.icon === "bar-chart-outline" && loadingSummary ? (
                <ActivityIndicator
                  size="small"
                  color={colors.primary}
                />
              ) : (
                <Ionicons
                  name="chevron-forward-outline"
                  size={18}
                  color={colors.textMuted}
                />
              )}
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={s.signOutBtn}
          onPress={() => signOut()}
          activeOpacity={0.75}
        >
          <Ionicons
            name="log-out-outline"
            size={20}
            color={colors.error}
          />
          <Text style={s.signOutText}>Đăng xuất</Text>
        </TouchableOpacity>

        <View style={{ height: 110 }} />
      </ScrollView>

      <Modal
        visible={showStats}
        animationType="slide"
      >
        <SafeAreaView style={s.modalRoot}>
          <StatusBar
            barStyle="dark-content"
            backgroundColor={colors.bg}
          />
          <View style={s.modalHeader}>
            <TouchableOpacity
              style={s.closeBtn}
              onPress={() => setShowStats(false)}
            >
              <Ionicons
                name="chevron-back-outline"
                size={22}
                color={colors.dark}
              />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={s.modalTitle}>Thống kê</Text>
              <Text style={s.modalSub}>
                Tập luyện và dinh dưỡng 30 ngày gần đây
              </Text>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={s.modalScroll}
          >
            <View style={s.monthNav}>
              <TouchableOpacity
                style={s.monthNavBtn}
                onPress={() => changeSummaryMonth(-1)}
                activeOpacity={0.75}
              >
                <Ionicons
                  name="chevron-back-outline"
                  size={19}
                  color={colors.dark}
                />
              </TouchableOpacity>
              <View style={s.monthNavTextWrap}>
                <Text style={s.monthNavTitle}>
                  Tháng{" "}
                  {monthlySummary?.calendar.month ??
                    summaryMonth.getMonth() + 1}
                  /{monthlySummary?.calendar.year ?? summaryMonth.getFullYear()}
                </Text>
                {loadingSummary && (
                  <Text style={s.monthNavSub}>Đang tải...</Text>
                )}
              </View>
              <TouchableOpacity
                style={[
                  s.monthNavBtn,
                  !canGoNextMonth && s.monthNavBtnDisabled,
                ]}
                onPress={() => changeSummaryMonth(1)}
                activeOpacity={0.75}
                disabled={!canGoNextMonth}
              >
                <Ionicons
                  name="chevron-forward-outline"
                  size={19}
                  color={canGoNextMonth ? colors.dark : colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            <View style={s.monthGrid}>
              <View
                style={[s.monthMetric, { backgroundColor: colors.iconPurple }]}
              >
                <Ionicons
                  name="barbell-outline"
                  size={18}
                  color={colors.primary}
                />
                <Text style={s.monthMetricValue}>
                  {monthlySummary?.totalWorkouts ?? 0}
                </Text>
                <Text style={s.monthMetricLabel}>ngày hoàn thành</Text>
              </View>
              <View
                style={[s.monthMetric, { backgroundColor: colors.iconBlue }]}
              >
                <Ionicons
                  name="checkmark-done-outline"
                  size={18}
                  color="#3B82F6"
                />
                <Text style={s.monthMetricValue}>
                  {monthlySummary?.completedExercises ?? 0}
                </Text>
                <Text style={s.monthMetricLabel}>bài đã xong</Text>
              </View>
              <View
                style={[s.monthMetric, { backgroundColor: colors.iconOrange }]}
              >
                <Ionicons
                  name="flame-outline"
                  size={18}
                  color="#F59E0B"
                />
                <Text style={s.monthMetricValue}>
                  {Math.round(monthlySummary?.totalCaloriesBurned ?? 0)}
                </Text>
                <Text style={s.monthMetricLabel}>kcal đốt</Text>
              </View>
            </View>

            <View style={s.nutritionBox}>
              <View style={s.nutritionTop}>
                <View
                  style={[
                    s.nutritionIcon,
                    { backgroundColor: colors.iconGreen },
                  ]}
                >
                  <Ionicons
                    name="nutrition-outline"
                    size={17}
                    color="#10B981"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.nutritionTitle}>Dinh dưỡng trung bình</Text>
                  <Text style={s.nutritionSub}>
                    {monthlySummary?.nutritionSource === "progress"
                      ? `${monthlySummary.daysWithNutritionLog} ngày có ghi nhận`
                      : "Ước tính theo kế hoạch hiện tại"}
                  </Text>
                </View>
                <Text style={s.nutritionCalories}>
                  {nutritionAvg || "—"} kcal
                </Text>
              </View>
              <View style={s.macroRow}>
                <Text style={s.macroText}>
                  P{" "}
                  <Text style={{ color: "#10B981", fontWeight: "800" }}>
                    {monthlySummary?.avgProtein ?? 0}g
                  </Text>
                </Text>
                <Text style={s.macroText}>
                  C{" "}
                  <Text style={{ color: "#F59E0B", fontWeight: "800" }}>
                    {monthlySummary?.avgCarbs ?? 0}g
                  </Text>
                </Text>
                <Text style={s.macroText}>
                  F{" "}
                  <Text style={{ color: colors.error, fontWeight: "800" }}>
                    {monthlySummary?.avgFat ?? 0}g
                  </Text>
                </Text>
                <Text style={s.macroText}>
                  Kế hoạch{" "}
                  <Text style={{ color: colors.primary, fontWeight: "800" }}>
                    {monthlySummary?.plannedWorkouts30d ?? 0}
                  </Text>{" "}
                  buổi
                </Text>
              </View>
            </View>

            <View style={s.calendarCard}>
              <View style={s.calendarHeader}>
                <Text style={s.calendarTitle}>
                  Tháng{" "}
                  {monthlySummary?.calendar.month ?? new Date().getMonth() + 1}/
                  {monthlySummary?.calendar.year ?? new Date().getFullYear()}
                </Text>
                <View style={s.legendRow}>
                  <View style={s.legendDot} />
                  <Text style={s.legendText}>Hoàn thành ngày tập</Text>
                </View>
              </View>

              <View style={s.weekRow}>
                {WEEK_LABELS.map((label) => (
                  <Text
                    key={label}
                    style={s.weekText}
                  >
                    {label}
                  </Text>
                ))}
              </View>
              <View style={s.calendarGrid}>
                {Array.from({
                  length: monthlySummary?.calendar.firstWeekday ?? 0,
                }).map((_, idx) => (
                  <View
                    key={`blank-${idx}`}
                    style={s.dayCell}
                  />
                ))}
                {monthlySummary?.calendar.days.map((day) => {
                  const isSelected = selectedDay?.date === day.date;
                  return (
                    <TouchableOpacity
                      key={day.date}
                      style={[
                        s.dayCell,
                        day.totalExercises > 0 && s.dayCellWorkout,
                        day.completedDay && s.dayCellDone,
                        isSelected && s.dayCellSelected,
                      ]}
                      onPress={() => setSelectedDate(day.date)}
                      activeOpacity={0.72}
                    >
                      <Text
                        style={[
                          s.dayCellText,
                          isSelected && s.dayCellTextSelected,
                        ]}
                      >
                        {day.day}
                      </Text>
                      {day.totalExercises > 0 && (
                        <View
                          style={[s.dayDot, day.completedDay && s.dayDotDone]}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {selectedDay && (
              <View style={s.dayDetailCard}>
                <View style={s.dayDetailHeader}>
                  <View>
                    <Text style={s.dayDetailTitle}>
                      {selectedDay.weekday}, ngày {selectedDay.day}
                    </Text>
                    <Text style={s.dayDetailSub}>{selectedDay.focus}</Text>
                  </View>
                  <View
                    style={[
                      s.statusChip,
                      selectedDay.completedDay && s.statusChipDone,
                    ]}
                  >
                    <Text
                      style={[
                        s.statusText,
                        selectedDay.completedDay && s.statusTextDone,
                      ]}
                    >
                      {selectedDay.completedDay
                        ? "Hoàn thành"
                        : `${selectedDay.completedExercises}/${selectedDay.totalExercises}`}
                    </Text>
                  </View>
                </View>

                {selectedDay.totalExercises === 0 ? (
                  <View style={s.restBox}>
                    <Ionicons
                      name="moon-outline"
                      size={24}
                      color={colors.textMuted}
                    />
                    <Text style={s.restText}>
                      Ngày nghỉ hoặc chưa có lịch tập.
                    </Text>
                  </View>
                ) : (
                  selectedDay.exercises.map((ex) => (
                    <TouchableOpacity
                      key={ex.id}
                      style={s.exerciseRow}
                      activeOpacity={0.75}
                      onPress={() =>
                        router.push({
                          pathname: "/exercise-detail",
                          params: {
                            name: ex.name,
                            muscle: ex.muscle ?? "",
                            duration: String(ex.duration_min ?? 0),
                            caloriesBurn: String(ex.calories_burn ?? 0),
                          },
                        } as any)
                      }
                    >
                      <Ionicons
                        name={
                          ex.completed ? "checkmark-circle" : "ellipse-outline"
                        }
                        size={20}
                        color={ex.completed ? colors.primary : colors.textMuted}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={s.exerciseName}>{ex.name}</Text>
                        <Text style={s.exerciseMeta}>
                          {ex.muscle ?? "Bài tập"} · {ex.duration_min} phút ·{" "}
                          {Math.round(ex.calories_burn)} kcal
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 10 },
  userRow: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  avatarWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: "#DDD6FE",
    padding: 2,
  },
  avatar: { width: "100%", height: "100%", borderRadius: 36 },
  avatarFallback: {
    backgroundColor: colors.iconPurple,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontSize: 30, fontWeight: "800", color: colors.primary },
  userText: { marginLeft: 16, flex: 1 },
  userName: { fontSize: 22, fontWeight: "800", color: colors.dark },
  userLocation: { fontSize: 13, color: colors.textMuted, marginTop: 3 },
  followRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 24,
  },
  followCount: { fontSize: 20, fontWeight: "900", color: colors.dark },
  followLabel: { fontSize: 12, color: colors.textMuted, marginRight: 4 },
  followDivider: {
    width: 1,
    height: 22,
    backgroundColor: "#DDE3EF",
    marginHorizontal: 4,
  },
  actionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#E8E4F5",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  statRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  statCard: {
    flex: 1,
    borderRadius: 22,
    padding: 14,
    overflow: "hidden",
    minHeight: 130,
  },
  statCardLabel: { fontSize: 11, fontWeight: "700", marginBottom: 6 },
  statCardValue: { fontSize: 20, fontWeight: "900", color: colors.dark },
  statCardUnit: { fontSize: 13, fontWeight: "500", color: colors.dark },
  statGhostRow: {
    position: "absolute",
    bottom: 4,
    left: 4,
    right: 4,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statGhostCenter: { position: "absolute", bottom: -8, right: -8 },
  menuCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    paddingHorizontal: 16,
    overflow: "hidden",
    shadowColor: "#1A1A2E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    gap: 14,
  },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  menuIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: { flex: 1 },
  menuLabel: { fontSize: 15, fontWeight: "700", color: colors.dark },
  menuSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 20,
    paddingVertical: 14,
    backgroundColor: "#FFF1F2",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FECDD3",
  },
  signOutText: { fontSize: 15, fontWeight: "700", color: colors.error },
  modalRoot: { flex: 1, backgroundColor: colors.bg },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: { fontSize: 22, fontWeight: "900", color: colors.dark },
  modalSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  modalScroll: { paddingHorizontal: 16, paddingBottom: 32 },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 10,
    marginBottom: 12,
  },
  monthNavBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  monthNavBtnDisabled: { opacity: 0.45 },
  monthNavTextWrap: { flex: 1, alignItems: "center" },
  monthNavTitle: { fontSize: 15, fontWeight: "900", color: colors.dark },
  monthNavSub: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: "700",
    marginTop: 2,
  },
  monthGrid: { flexDirection: "row", gap: 8, marginBottom: 12 },
  monthMetric: {
    flex: 1,
    minHeight: 96,
    borderRadius: 18,
    padding: 12,
    justifyContent: "space-between",
  },
  monthMetricValue: { fontSize: 22, fontWeight: "900", color: colors.dark },
  monthMetricLabel: {
    fontSize: 10,
    color: colors.dark,
    opacity: 0.58,
    fontWeight: "700",
  },
  nutritionBox: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 14,
    marginBottom: 14,
  },
  nutritionTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  nutritionIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  nutritionTitle: { fontSize: 14, fontWeight: "800", color: colors.dark },
  nutritionSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  nutritionCalories: { fontSize: 16, fontWeight: "900", color: colors.primary },
  macroRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  macroText: { fontSize: 12, color: colors.textMuted, fontWeight: "700" },
  calendarCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 14,
    marginBottom: 14,
  },
  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  calendarTitle: { fontSize: 16, fontWeight: "900", color: colors.dark },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  legendText: { fontSize: 10, color: colors.textMuted, fontWeight: "700" },
  weekRow: { flexDirection: "row", marginBottom: 6 },
  weekText: {
    flex: 1,
    textAlign: "center",
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: "800",
  },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: {
    width: "14.285%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  dayCellWorkout: { backgroundColor: "#F8FAFC" },
  dayCellDone: { backgroundColor: colors.iconPurple },
  dayCellSelected: { backgroundColor: colors.primary },
  dayCellText: { fontSize: 13, fontWeight: "800", color: colors.dark },
  dayCellTextSelected: { color: "#fff" },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#CBD5E1",
    marginTop: 3,
  },
  dayDotDone: { backgroundColor: colors.primary },
  dayDetailCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
  },
  dayDetailHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  dayDetailTitle: { fontSize: 16, fontWeight: "900", color: colors.dark },
  dayDetailSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  statusChip: {
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusChipDone: { backgroundColor: colors.iconPurple },
  statusText: { fontSize: 11, fontWeight: "800", color: colors.textMuted },
  statusTextDone: { color: colors.primary },
  restBox: { alignItems: "center", gap: 8, paddingVertical: 18 },
  restText: { fontSize: 13, color: colors.textMuted, fontWeight: "700" },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  exerciseName: { fontSize: 13, color: colors.dark, fontWeight: "800" },
  exerciseMeta: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
});
