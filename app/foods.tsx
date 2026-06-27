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
import { normalizeImageUrl } from "../lib/images";

const { width: SCREEN_W } = Dimensions.get("window");
const ITEM_W = (SCREEN_W - 32 - 12) / 2;

// ─── Types & constants ───────────────────────────────────────────────────────

type Food = {
  _id: string;
  name: string;
  calories_100g: number;
  protein_100g: number;
  carb_100g: number;
  fat_100g: number;
  fiber_100g: number;
  suitable_meal: string[];
  category: string;
  goal_suitability: string[];
  image_url: string;
  ingredients: string;
};

type FoodChip = {
  label: string;
  param: "suitable_meal" | "category" | "";
  value: string;
};

const FOOD_CHIPS: FoodChip[] = [
  { label: "Tất cả", param: "", value: "" },
  { label: "Sáng", param: "suitable_meal", value: "breakfast" },
  { label: "Trưa", param: "suitable_meal", value: "lunch" },
  { label: "Tối", param: "suitable_meal", value: "dinner" },
  { label: "Món chính", param: "category", value: "main_dish" },
];

const GOAL_FILTERS = [
  { label: "Tất cả", value: "" },
  { label: "Giảm mỡ", value: "fat_loss" },
  { label: "Tăng cơ", value: "muscle_gain" },
  { label: "Duy trì", value: "maintain" },
];

type FoodTypeInfo = {
  label: string;
  bg: string;
  tag: string;
  tagText: string;
  icon: string;
};

function getFoodTypeInfo(food: Food): FoodTypeInfo {
  const cat = (food.category ?? "").toLowerCase();
  const meal = (food.suitable_meal?.[0] ?? "").toLowerCase();
  if (cat === "drink")
    return {
      label: "Nước uống",
      bg: "#CFFAFE",
      tag: "#0891B2",
      tagText: "#fff",
      icon: "water-outline",
    };
  if (cat === "dessert")
    return {
      label: "Tráng miệng",
      bg: colors.iconPink,
      tag: "#F472B6",
      tagText: "#fff",
      icon: "ice-cream-outline",
    };
  if (cat === "vegetable")
    return {
      label: "Món rau",
      bg: colors.iconGreen,
      tag: "#10B981",
      tagText: "#fff",
      icon: "leaf-outline",
    };
  if (meal === "breakfast")
    return {
      label: "Sáng",
      bg: colors.iconYellow,
      tag: "#F59E0B",
      tagText: "#fff",
      icon: "sunny-outline",
    };
  if (meal === "lunch")
    return {
      label: "Trưa",
      bg: colors.iconGreen,
      tag: "#10B981",
      tagText: "#fff",
      icon: "restaurant-outline",
    };
  if (meal === "dinner")
    return {
      label: "Tối",
      bg: colors.iconTeal,
      tag: "#0891B2",
      tagText: "#fff",
      icon: "cafe-outline",
    };
  return {
    label: "Món chính",
    bg: colors.iconOrange,
    tag: "#F59E0B",
    tagText: "#fff",
    icon: "restaurant-outline",
  };
}

const PAGE_SIZE = 20;

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function FoodsScreen() {
  const router = useRouter();

  const [activeFoodChip, setActiveFoodChip] = useState<FoodChip>(FOOD_CHIPS[0]);
  const [goalFilter, setGoalFilter] = useState("");
  const [search, setSearch] = useState("");

  const [items, setItems] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadMore, setLoadMore] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchData = useCallback(
    async (
      chip: FoodChip,
      goal: string,
      q: string,
      pg: number,
      append = false,
    ) => {
      if (!append) setLoading(true);
      else setLoadMore(true);
      try {
        const params = new URLSearchParams();
        if (chip.param && chip.value) params.set(chip.param, chip.value);
        if (goal) params.set("goal_suitability", goal);
        if (q) params.set("name", q);
        params.set("limit", String(PAGE_SIZE));
        params.set("page", String(pg));

        const res = await fetch(`${API_URL}/api/foods?${params.toString()}`);
        const data = await res.json();
        const newItems: Food[] = data.items ?? [];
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
    fetchData(activeFoodChip, goalFilter, search, 1, false);
  }, [activeFoodChip, goalFilter]);

  const onSearchChange = (text: string) => {
    setSearch(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      fetchData(activeFoodChip, goalFilter, text, 1, false);
    }, 400);
  };

  const handleLoadMore = () => {
    if (loadMore || items.length >= total) return;
    const nextPage = page + 1;
    setPage(nextPage);
    fetchData(activeFoodChip, goalFilter, search, nextPage, true);
  };

  const openFoodDetail = useCallback(
    (item: Food) => {
      router.push({
        pathname: "/food-detail",
        params: {
          id: item._id,
          name: item.name,
          category: item.category,
          calories: String(item.calories_100g ?? 0),
          protein: String(item.protein_100g ?? 0),
          carbs: String(item.carb_100g ?? 0),
          fat: String(item.fat_100g ?? 0),
          fiber: String(item.fiber_100g ?? 0),
          imageUrl: normalizeImageUrl(item.image_url) ?? "",
          isPerHundredG: "true",
        },
      } as any);
    },
    [router],
  );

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
        <Text style={s.headerTitle}>Thực đơn</Text>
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
          placeholder="Tìm món ăn..."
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

      {/* Food type chips */}
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 4,
          marginLeft: 10,
        }}
      >
        {FOOD_CHIPS.map((chip) => (
          <TouchableOpacity
            key={chip.label}
            style={[
              s.chip,
              activeFoodChip.label === chip.label && s.chipActive,
            ]}
            onPress={() => setActiveFoodChip(chip)}
          >
            <Text
              style={[
                s.chipText,
                activeFoodChip.label === chip.label && s.chipTextActive,
              ]}
            >
              {chip.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Goal chips */}
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 4,
          marginLeft: 10,
          marginTop: 10,
        }}
      >
        {GOAL_FILTERS.map((f) => (
          <TouchableOpacity
            key={f.value + "_goal"}
            style={[s.chipSm, goalFilter === f.value && s.chipSmActive]}
            onPress={() => setGoalFilter(f.value)}
          >
            <Text
              style={[s.chipSmText, goalFilter === f.value && s.chipTextActive]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Count */}
      {!loading && <Text style={s.countText}>{total} món ăn</Text>}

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
                name="restaurant-outline"
                size={48}
                color={colors.textMuted}
                style={{ opacity: 0.35 }}
              />
              <Text style={s.emptyText}>Không tìm thấy món ăn nào</Text>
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
            <FoodItem
              item={item}
              onPress={() => openFoodDetail(item)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────

function FoodItem({ item, onPress }: { item: Food; onPress: () => void }) {
  const { label, bg, tag, tagText, icon } = getFoodTypeInfo(item);
  const imageUrl = normalizeImageUrl(item.image_url);

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[s.card, { width: ITEM_W }]}
      onPress={onPress}
    >
      {/* Image zone */}
      <View style={[s.cardImg, { backgroundColor: bg }]}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={s.coverImage}
            resizeMode="cover"
          />
        ) : (
          <Ionicons
            name={icon as any}
            size={52}
            color="rgba(0,0,0,0.15)"
          />
        )}
        <View style={[s.typeTag, { backgroundColor: tag }]}>
          <Text style={[s.typeTagText, { color: tagText }]}>{label}</Text>
        </View>
      </View>

      {/* Info */}
      <View style={s.cardInfo}>
        <Text
          style={s.cardName}
          numberOfLines={2}
        >
          {item.name}
        </Text>

        <View style={s.calRow}>
          <Ionicons
            name="flame-outline"
            size={11}
            color={colors.orange}
          />
          <Text
            style={s.calText}
            numberOfLines={1}
          >
            {" "}
            {Math.round(item.calories_100g)} kcal/100g
          </Text>
        </View>

        <View style={s.divider} />

        <View style={s.macroRow}>
          <MacroCol
            label="P"
            value={Math.round(item.protein_100g)}
            color="#4ADE80"
          />
          <MacroCol
            label="C"
            value={Math.round(item.carb_100g)}
            color="#FBBF24"
          />
          <MacroCol
            label="F"
            value={Math.round(item.fat_100g)}
            color="#F87171"
          />
        </View>
      </View>
    </TouchableOpacity>
  );
}

function MacroCol({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={s.macroItem}>
      <Text style={[s.macroLabel, { color }]}>{label}</Text>
      <Text style={[s.macroValue, { color }]}>{value}g</Text>
    </View>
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
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: "#E8E4F5",
  },
  chipActive: { backgroundColor: "#1E1B4B", borderColor: "#1E1B4B" },
  chipText: { fontSize: 12, fontWeight: "600", color: colors.textMuted },
  chipTextActive: { color: "#fff" },

  chipSm: {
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
    height: 120,
    overflow: "hidden",
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  coverImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  typeTag: {
    position: "absolute",
    top: 8,
    left: 8,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  typeTagText: { fontSize: 9, fontWeight: "800" },

  cardInfo: { padding: 10 },
  cardName: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.dark,
    lineHeight: 17,
    marginBottom: 6,
  },

  calRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  calText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: "600",
    flexShrink: 1,
  },

  divider: {
    height: 1,
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: "#E8E4F5",
    marginBottom: 8,
  },

  macroRow: { flexDirection: "row", justifyContent: "space-between" },
  macroItem: { alignItems: "center", flex: 1 },
  macroLabel: { fontSize: 9, fontWeight: "700", marginBottom: 2 },
  macroValue: { fontSize: 11, fontWeight: "800" },
});
