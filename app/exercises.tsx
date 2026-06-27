import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
  ScrollView,
  Image,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors } from "../constants/colors";
import { API_URL } from "../lib/api";

const { width: SCREEN_W } = Dimensions.get("window");
const ITEM_W = (SCREEN_W - 32 - 12) / 2;

// ─── Types & constants ───────────────────────────────────────────────────────

type Exercise = {
  _id: string;
  name: string;
  name_vi: string;
  muscle_group: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  calories_burn_per_min: number;
  movement_type: string;
  equipment: string;
  instructions: string;
  image_url: string;
  location?: string[];
};

const LOCATION_FILTERS = [
  { label: "Tất cả", value: "" },
  { label: "Phòng tập", value: "Phòng tập" },
  { label: "Ở nhà", value: "Ở nhà" },
];

const LEVEL_FILTERS = [
  { label: "Tất cả", value: "" },
  { label: "Cơ bản", value: "beginner" },
  { label: "Trung bình", value: "intermediate" },
  { label: "Nâng cao", value: "advanced" },
];

const DIFF_LABEL: Record<string, string> = {
  beginner: "Cơ bản",
  intermediate: "Trung bình",
  advanced: "Nâng cao",
};
const DIFF_BG: Record<string, string> = {
  beginner: "#D1FAE5",
  intermediate: "#FEF3C7",
  advanced: "#FCE7F3",
};
const DIFF_COLOR: Record<string, string> = {
  beginner: "#10B981",
  intermediate: "#F59E0B",
  advanced: "#EC4899",
};

function getMuscleStyle(mg: string): {
  bg: string;
  iconColor: string;
  icon: string;
} {
  const m = (mg ?? "").toLowerCase();
  if (m.includes("chest") || m.includes("ngực") || m.includes("pec"))
    return {
      bg: colors.iconBlue,
      iconColor: "#3B82F6",
      icon: "barbell-outline",
    };
  if (m.includes("back") || m.includes("lưng") || m.includes("lat"))
    return {
      bg: colors.iconPurple,
      iconColor: colors.primary,
      icon: "body-outline",
    };
  if (m.includes("shoulder") || m.includes("vai") || m.includes("delt"))
    return {
      bg: colors.iconOrange,
      iconColor: "#F59E0B",
      icon: "fitness-outline",
    };
  if (
    m.includes("bicep") ||
    m.includes("tricep") ||
    m.includes("arm") ||
    m.includes("tay") ||
    m.includes("nhị đầu") ||
    m.includes("tam đầu")
  )
    return {
      bg: colors.iconYellow,
      iconColor: "#D97706",
      icon: "barbell-outline",
    };
  if (
    m.includes("leg") ||
    m.includes("chân") ||
    m.includes("quad") ||
    m.includes("hamstring") ||
    m.includes("glute") ||
    m.includes("mông")
  )
    return { bg: colors.iconGreen, iconColor: "#10B981", icon: "walk-outline" };
  if (m.includes("core") || m.includes("bụng") || m.includes("abs"))
    return { bg: colors.iconPink, iconColor: "#EC4899", icon: "flash-outline" };
  if (m.includes("cardio") || m.includes("tim") || m.includes("full"))
    return { bg: "#CFFAFE", iconColor: "#06B6D4", icon: "heart-outline" };
  return {
    bg: colors.iconPurple,
    iconColor: colors.primary,
    icon: "body-outline",
  };
}

const PAGE_SIZE = 20;

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function ExercisesScreen() {
  const router = useRouter();

  const [locationFilter, setLocationFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [search, setSearch] = useState("");

  const [items, setItems] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadMore, setLoadMore] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchData = useCallback(
    async (
      location: string,
      level: string,
      q: string,
      pg: number,
      append = false,
    ) => {
      if (!append) setLoading(true);
      else setLoadMore(true);
      try {
        const params = new URLSearchParams();
        if (location) params.set("location", location);
        if (level) params.set("suitable_level", level);
        if (q) params.set("name", q);
        params.set("limit", String(PAGE_SIZE));
        params.set("page", String(pg));

        const res = await fetch(
          `${API_URL}/api/exercises?${params.toString()}`,
        );
        const data = await res.json();
        const newItems: Exercise[] = data.items ?? [];
        setItems((prev) => (append ? [...prev, ...newItems] : newItems));
        setTotal(data.total ?? 0);
      } catch {
        if (!append) setItems([]);
      } finally {
        setLoading(false);
        setLoadMore(false);
      }
    },
    [],
  );

  React.useEffect(() => {
    setPage(1);
    fetchData(locationFilter, levelFilter, search, 1, false);
  }, [locationFilter, levelFilter]);

  const onSearchChange = (text: string) => {
    setSearch(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      fetchData(locationFilter, levelFilter, text, 1, false);
    }, 400);
  };

  const handleLoadMore = () => {
    if (loadMore || items.length >= total) return;
    const nextPage = page + 1;
    setPage(nextPage);
    fetchData(locationFilter, levelFilter, search, nextPage, true);
  };

  return (
    <SafeAreaView style={s.root}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={colors.bg}
      />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => router.back()}
        >
          <Ionicons
            name="chevron-back"
            size={22}
            color={colors.dark}
          />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Bài tập</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search */}
      <View style={s.searchWrap}>
        <Ionicons
          name="search-outline"
          size={16}
          color={colors.textMuted}
          style={{ marginRight: 8 }}
        />
        <TextInput
          style={s.searchInput}
          placeholder="Tìm bài tập..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={onSearchChange}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => onSearchChange("")}>
            <Ionicons
              name="close-circle"
              size={16}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        )}
      </View>

      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 4,
          marginLeft: 10,
        }}
      >
        {LOCATION_FILTERS.map((f) => (
          <TouchableOpacity
            key={f.value + "_loc"}
            style={[s.chip, locationFilter === f.value && s.chipActive]}
            onPress={() => setLocationFilter(f.value)}
          >
            <Text
              style={[
                s.chipText,
                locationFilter === f.value && s.chipTextActive,
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Level chips */}
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 4,
          marginLeft: 10,
        }}
      >
        {LEVEL_FILTERS.map((f) => (
          <TouchableOpacity
            key={f.value + "_lvl"}
            style={[s.chipSm, levelFilter === f.value && s.chipSmActive]}
            onPress={() => setLevelFilter(f.value)}
          >
            <Text
              style={[
                s.chipSmText,
                levelFilter === f.value && s.chipTextActive,
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Count */}
      {!loading && <Text style={s.countText}>{total} bài tập</Text>}

      {/* Grid */}
      {loading ? (
        <ActivityIndicator
          color={colors.primary}
          style={{ marginTop: 48 }}
          size="large"
        />
      ) : (
        <FlatList
          data={items}
          numColumns={2}
          keyExtractor={(item) => item._id}
          contentContainerStyle={s.grid}
          columnWrapperStyle={s.row}
          showsVerticalScrollIndicator={false}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <View style={s.emptyWrap}>
              <Ionicons
                name="barbell-outline"
                size={48}
                color={colors.textMuted}
                style={{ opacity: 0.35 }}
              />
              <Text style={s.emptyText}>Không tìm thấy bài tập nào</Text>
            </View>
          }
          ListFooterComponent={
            loadMore ? (
              <ActivityIndicator
                color={colors.primary}
                style={{ marginVertical: 16 }}
              />
            ) : null
          }
          renderItem={({ item }) => (
            <ExerciseItem
              item={item}
              onPress={() =>
                router.push({
                  pathname: "/exercise-detail",
                  params: {
                    id: item._id,
                    name: item.name_vi || item.name,
                    rawName: item.name,
                    muscle: item.muscle_group,
                    difficulty: item.difficulty,
                    equipment: item.equipment,
                    caloriesPerMin: String(item.calories_burn_per_min ?? 0),
                    movementType: item.movement_type,
                    imageUrl: item.image_url,
                  },
                } as any)
              }
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────

function ExerciseItem({
  item,
  onPress,
}: {
  item: Exercise;
  onPress: () => void;
}) {
  const { bg, iconColor, icon } = getMuscleStyle(item.muscle_group);
  const diffBg = DIFF_BG[item.difficulty] ?? "#D1FAE5";
  const diffColor = DIFF_COLOR[item.difficulty] ?? "#10B981";
  const diffLabel = DIFF_LABEL[item.difficulty] ?? item.difficulty;
  const name = item.name_vi || item.name;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[s.card, { width: ITEM_W }]}
      onPress={onPress}
    >
      {/* Image zone */}
      <View style={[s.cardImg, { backgroundColor: bg }]}>
        {/* Ghost renders first so Image covers it */}
        <View
          style={s.ghostWrap}
          pointerEvents="none"
        >
          <Ionicons
            name={icon as any}
            size={88}
            color={iconColor}
            style={{ opacity: 0.1 }}
          />
        </View>
        {item.image_url ? (
          <Image
            source={{ uri: item.image_url }}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
          />
        ) : (
          <Ionicons
            name={icon as any}
            size={60}
            color={iconColor}
            style={{ opacity: 0.2 }}
          />
        )}
        <View style={[s.diffBadge, { backgroundColor: diffBg }]}>
          <Text style={[s.diffBadgeText, { color: diffColor }]}>
            {diffLabel}
          </Text>
        </View>
      </View>

      {/* Info */}
      <View style={s.cardInfo}>
        <Text
          style={s.cardName}
          numberOfLines={2}
        >
          {name}
        </Text>

        {item.muscle_group ? (
          <View style={[s.muscleChip, { backgroundColor: bg }]}>
            <Ionicons
              name={icon as any}
              size={10}
              color={iconColor}
            />
            <Text
              style={[s.muscleChipText, { color: iconColor }]}
              numberOfLines={1}
            >
              {" "}
              {item.muscle_group}
            </Text>
          </View>
        ) : null}

        {item.calories_burn_per_min > 0 && (
          <View style={s.metaRow}>
            <Ionicons
              name="flame-outline"
              size={11}
              color={colors.orange}
            />
            <Text
              style={s.metaText}
              numberOfLines={1}
            >
              {" "}
              {item.calories_burn_per_min} kcal/phút
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: { fontSize: 20, fontWeight: "800", color: colors.dark },

  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 14,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.dark, padding: 0 },

  filterScroll: { marginBottom: 8 },
  filterContent: { paddingHorizontal: 16, gap: 8 },

  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    height: 32,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: "#E8E4F5",
    marginBottom: 20,
  },
  chipActive: { backgroundColor: "#1E1B4B", borderColor: "#1E1B4B" },
  chipText: { fontSize: 12, fontWeight: "600", color: colors.textMuted },
  chipTextActive: { color: "#fff" },

  chipSm: {
    height: 26,
    marginBottom: 20,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: "#F3F0FF",
    borderWidth: 1,
    borderColor: "#DDD6FE",
  },
  chipSmActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipSmText: { fontSize: 11, fontWeight: "600", color: colors.primary },

  countText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: "500",
    paddingHorizontal: 16,
    marginBottom: 8,
  },

  emptyWrap: { alignItems: "center", marginTop: 60, gap: 12 },
  emptyText: { color: colors.textMuted, fontSize: 14, fontWeight: "500" },

  grid: { paddingHorizontal: 16, paddingBottom: 120 },
  row: { justifyContent: "space-between", marginBottom: 12 },

  card: {
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: colors.surface,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  cardImg: {
    height: 130,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  ghostWrap: { position: "absolute", bottom: -16, right: -16 },
  diffBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  diffBadgeText: { fontSize: 9, fontWeight: "800" },

  cardInfo: { padding: 10 },
  cardName: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.dark,
    lineHeight: 18,
    marginBottom: 6,
  },

  muscleChip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
    alignSelf: "flex-start",
    marginBottom: 5,
    maxWidth: "100%",
  },
  muscleChipText: { fontSize: 10, fontWeight: "600", flexShrink: 1 },

  metaRow: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  metaText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: "500",
    flexShrink: 1,
  },
});
