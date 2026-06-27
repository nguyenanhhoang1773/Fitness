import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { colors } from "../constants/colors";
import { API_URL } from "../lib/api";
import { normalizeImageUrl } from "../lib/images";

type FoodDoc = {
  _id?: string;
  name?: string;
  category?: string;
  calories_100g?: number;
  protein_100g?: number;
  carb_100g?: number;
  fat_100g?: number;
  fiber_100g?: number;
  suitable_meal?: string[];
  goal_suitability?: string[];
  ingredients?: string;
  recipe?: string;
  image_url?: string;
  notes?: string;
};

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function num(value: string | string[] | undefined, fallback = 0): number {
  const parsed = Number(one(value));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getFoodConfig(category: string, meals?: string[]) {
  const c = category.toLowerCase();
  if (c.includes("drink") || c.includes("nước"))
    return {
      bg: "#CFFAFE",
      color: "#0891B2",
      icon: "water-outline" as const,
      label: "Nước uống",
    };
  if (c.includes("dessert") || c.includes("tráng"))
    return {
      bg: colors.iconPink,
      color: "#EC4899",
      icon: "ice-cream-outline" as const,
      label: "Tráng miệng",
    };
  if (c.includes("vegetable") || c.includes("rau"))
    return {
      bg: colors.iconGreen,
      color: "#10B981",
      icon: "leaf-outline" as const,
      label: "Rau/Salad",
    };
  if (c.includes("fruit") || c.includes("trái"))
    return {
      bg: "#ECFDF5",
      color: "#10B981",
      icon: "nutrition-outline" as const,
      label: "Trái cây",
    };
  if (c.includes("protein"))
    return {
      bg: colors.iconBlue,
      color: "#3B82F6",
      icon: "restaurant-outline" as const,
      label: "Protein",
    };
  if (c.includes("carb") || c.includes("tinh bột"))
    return {
      bg: colors.iconYellow,
      color: "#D97706",
      icon: "grid-outline" as const,
      label: "Tinh bột",
    };

  const meal = (meals?.[0] ?? "").toLowerCase();
  if (meal === "breakfast" || meal === "sáng")
    return {
      bg: colors.iconYellow,
      color: "#F59E0B",
      icon: "sunny-outline" as const,
      label: "Bữa sáng",
    };
  if (meal === "lunch" || meal === "trưa")
    return {
      bg: colors.iconGreen,
      color: "#10B981",
      icon: "restaurant-outline" as const,
      label: "Bữa trưa",
    };
  if (meal === "dinner" || meal === "tối")
    return {
      bg: colors.iconTeal,
      color: "#0891B2",
      icon: "cafe-outline" as const,
      label: "Bữa tối",
    };
  if (meal === "snack")
    return {
      bg: colors.iconPink,
      color: "#EC4899",
      icon: "leaf-outline" as const,
      label: "Bữa phụ",
    };
  return {
    bg: colors.iconOrange,
    color: "#F59E0B",
    icon: "restaurant-outline" as const,
    label: "Món ăn",
  };
}

const MEAL_LABEL: Record<string, string> = {
  breakfast: "Bữa sáng",
  lunch: "Bữa trưa",
  dinner: "Bữa tối",
  snack: "Bữa phụ",
  sáng: "Bữa sáng",
  trưa: "Bữa trưa",
  tối: "Bữa tối",
};

const GOAL_LABEL: Record<string, string> = {
  fat_loss: "Giảm mỡ",
  muscle_gain: "Tăng cơ",
  maintain: "Duy trì",
};

function splitText(text: string): string[] {
  return text
    .split(/\r?\n|(?:\d+\.\s*)|\. /)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 8);
}

export default function FoodDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const initialName = one(params.name);
  const [detail, setDetail] = useState<FoodDoc | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const id = one(params.id);
    const name = one(params.name);
    if (!id && !name) return;

    setLoading(true);
    const url = id
      ? `${API_URL}/api/foods/${encodeURIComponent(id)}`
      : `${API_URL}/api/foods?name=${encodeURIComponent(name)}&limit=1`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        return setDetail(id ? data : (data.items?.[0] ?? null));
      })
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [params.id, params.name]);

  const food = useMemo(() => {
    const isPerHundredG = one(params.isPerHundredG) !== "false";
    const serving = num(params.serving);
    const fallbackCalories = num(params.calories);
    const fallbackProtein = num(params.protein);
    const fallbackCarbs = num(params.carbs);
    const fallbackFat = num(params.fat);
    const fallbackFiber = num(params.fiber);

    const rawImageUrl = detail?.image_url ?? one(params.imageUrl);
    const imageUrl = normalizeImageUrl(rawImageUrl);

    return {
      name: detail?.name || initialName,
      category: detail?.category || one(params.category),
      calories: isPerHundredG
        ? (detail?.calories_100g ?? fallbackCalories)
        : fallbackCalories,
      protein: isPerHundredG
        ? (detail?.protein_100g ?? fallbackProtein)
        : fallbackProtein,
      carbs: isPerHundredG
        ? (detail?.carb_100g ?? fallbackCarbs)
        : fallbackCarbs,
      fat: isPerHundredG ? (detail?.fat_100g ?? fallbackFat) : fallbackFat,
      fiber: isPerHundredG
        ? (detail?.fiber_100g ?? fallbackFiber)
        : fallbackFiber,
      serving,
      isPerHundredG,
      meals: detail?.suitable_meal ?? [],
      goals: detail?.goal_suitability ?? [],
      ingredients: detail?.ingredients ?? "",
      recipe: detail?.recipe ?? "",
      notes: detail?.notes ?? "",
      imageUrl,
    };
  }, [
    detail,
    initialName,
    params.isPerHundredG,
    params.serving,
    params.calories,
    params.protein,
    params.carbs,
    params.fat,
    params.fiber,
    params.category,
    params.imageUrl,
  ]);

  const cfg = getFoodConfig(food.category, food.meals);
  const pKcal = food.protein * 4;
  const cKcal = food.carbs * 4;
  const fKcal = food.fat * 9;
  const totalMacroKcal = pKcal + cKcal + fKcal || 1;
  const pPct = Math.round((pKcal / totalMacroKcal) * 100);
  const cPct = Math.round((cKcal / totalMacroKcal) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);
  const recipeLines = splitText(food.recipe);
  const ingredientLines = splitText(food.ingredients);
  const searchName = food.name || initialName;
  const youtubeQueries = [
    {
      title: "Video cách làm",
      icon: "logo-youtube" as const,
      q: `${searchName} cách làm healthy`,
    },
    {
      title: "Công thức món ăn",
      icon: "restaurant-outline" as const,
      q: `${searchName} recipe healthy`,
    },
    {
      title: "Dinh dưỡng",
      icon: "analytics-outline" as const,
      q: `${searchName} nutrition calories`,
    },
  ];

  const openYoutube = (query: string) => {
    WebBrowser.openBrowserAsync(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
    );
  };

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
        <View style={s.topBar}>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => router.back()}
          >
            <Ionicons
              name="chevron-back-outline"
              size={22}
              color={colors.dark}
            />
          </TouchableOpacity>
          <Text style={s.topTitle}>Chi tiết món ăn</Text>
          <View style={s.iconBtn} />
        </View>

        <View style={[s.hero, { backgroundColor: cfg.bg }]}>
          {food.imageUrl ? (
            <Image
              source={{ uri: food.imageUrl }}
              style={{ width: "100%", height: "100%", position: "absolute" }}
              resizeMode="cover"
              onError={(e) =>
                console.warn("FoodDetail image error:", e.nativeEvent.error)
              }
            />
          ) : (
            <Ionicons
              name={cfg.icon}
              size={90}
              color={cfg.color}
              style={{ opacity: 0.28 }}
            />
          )}
          {loading && (
            <ActivityIndicator
              color={colors.primary}
              style={s.loading}
            />
          )}
        </View>

        <Text style={s.name}>{food.name || "Món ăn"}</Text>
        <View style={s.pillRow}>
          <View style={[s.pill, { backgroundColor: cfg.bg }]}>
            <Ionicons
              name={cfg.icon}
              size={12}
              color={cfg.color}
            />
            <Text style={[s.pillText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
          {food.meals.map((meal) => (
            <View
              key={meal}
              style={s.pill}
            >
              <Ionicons
                name="time-outline"
                size={12}
                color={colors.primary}
              />
              <Text style={s.pillText}>
                {MEAL_LABEL[meal.toLowerCase()] ?? meal}
              </Text>
            </View>
          ))}
          {food.goals.map((goal) => (
            <View
              key={goal}
              style={s.pill}
            >
              <Ionicons
                name="flag-outline"
                size={12}
                color={colors.primary}
              />
              <Text style={s.pillText}>{GOAL_LABEL[goal] ?? goal}</Text>
            </View>
          ))}
        </View>

        <View style={s.servingRow}>
          <Ionicons
            name="scale-outline"
            size={14}
            color={colors.textMuted}
          />
          <Text style={s.servingText}>
            {food.isPerHundredG
              ? "Giá trị dinh dưỡng tính trên 100g"
              : food.serving
                ? `Khẩu phần: ${food.serving}g`
                : "Dinh dưỡng theo khẩu phần trong kế hoạch"}
          </Text>
        </View>

        <View style={s.calCard}>
          <Text style={[s.calValue, { color: cfg.color }]}>
            {Math.round(food.calories)}
          </Text>
          <Text style={s.calLabel}>
            kcal{food.isPerHundredG ? " / 100g" : ""}
          </Text>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Thành phần dinh dưỡng</Text>
          <MacroBar
            label="Protein"
            grams={food.protein}
            pct={pPct}
            color="#4ADE80"
          />
          <MacroBar
            label="Carbs"
            grams={food.carbs}
            pct={cPct}
            color="#FBBF24"
          />
          <MacroBar
            label="Fat"
            grams={food.fat}
            pct={fPct}
            color="#F87171"
          />
          {food.fiber > 0 ? (
            <View style={s.fiberRow}>
              <Ionicons
                name="leaf-outline"
                size={14}
                color="#10B981"
              />
              <Text style={s.fiberText}>
                Chất xơ: <Text style={s.fiberStrong}>{food.fiber}g</Text>
                {food.isPerHundredG ? " / 100g" : ""}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Video YouTube</Text>
          {youtubeQueries.map((item) => (
            <TouchableOpacity
              key={item.title}
              style={s.videoRow}
              onPress={() => openYoutube(item.q)}
              activeOpacity={0.78}
            >
              <View style={s.youtubeIcon}>
                <Ionicons
                  name={item.icon}
                  size={20}
                  color="#EF4444"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.videoTitle}>{item.title}</Text>
                <Text style={s.videoSub}>{searchName}</Text>
              </View>
              <Ionicons
                name="open-outline"
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          ))}
        </View>

        {ingredientLines.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Nguyên liệu</Text>
            {ingredientLines.map((line, idx) => (
              <Bullet
                key={`${line}-${idx}`}
                color={cfg.color}
                text={line}
              />
            ))}
          </View>
        )}

        {recipeLines.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Cách chế biến</Text>
            {recipeLines.map((line, idx) => (
              <View
                key={`${line}-${idx}`}
                style={s.stepRow}
              >
                <View style={[s.stepNo, { backgroundColor: cfg.bg }]}>
                  <Text style={[s.stepNoText, { color: cfg.color }]}>
                    {idx + 1}
                  </Text>
                </View>
                <Text style={s.stepText}>
                  {line.endsWith(".") ? line : `${line}.`}
                </Text>
              </View>
            ))}
          </View>
        )}

        {food.notes ? (
          <View style={s.noteBox}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={colors.primary}
            />
            <Text style={s.noteText}>{food.notes}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function MacroBar({
  label,
  grams,
  pct,
  color,
}: {
  label: string;
  grams: number;
  pct: number;
  color: string;
}) {
  return (
    <View style={s.macroRow}>
      <Text style={[s.macroLabel, { color }]}>{label}</Text>
      <View style={s.macroTrack}>
        <View
          style={[
            s.macroFill,
            { width: `${Math.max(pct, 2)}%` as any, backgroundColor: color },
          ]}
        />
      </View>
      <Text style={s.macroValue}>{Math.round(grams * 10) / 10}g</Text>
      <Text style={[s.macroPct, { color }]}>{pct}%</Text>
    </View>
  );
}

function Bullet({ color, text }: { color: string; text: string }) {
  return (
    <View style={s.bulletRow}>
      <View style={[s.bulletDot, { backgroundColor: color }]} />
      <Text style={s.bulletText}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: { fontSize: 16, fontWeight: "900", color: colors.dark },
  hero: {
    height: 230,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 18,
  },
  loading: { position: "absolute", right: 16, top: 16 },
  name: {
    fontSize: 25,
    lineHeight: 32,
    color: colors.dark,
    fontWeight: "900",
    marginBottom: 12,
  },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.iconPurple,
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pillText: { fontSize: 12, color: colors.primary, fontWeight: "800" },
  servingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  servingText: { fontSize: 12, color: colors.textMuted, fontWeight: "700" },
  calCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    alignItems: "center",
    marginBottom: 14,
  },
  calValue: { fontSize: 42, fontWeight: "900", lineHeight: 48 },
  calLabel: { fontSize: 13, color: colors.textMuted, fontWeight: "800" },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.dark,
    marginBottom: 12,
  },
  macroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  macroLabel: { fontSize: 12, fontWeight: "800", width: 54 },
  macroTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#F1F5F9",
    overflow: "hidden",
  },
  macroFill: { height: 10, borderRadius: 5 },
  macroValue: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.dark,
    width: 42,
    textAlign: "right",
  },
  macroPct: { fontSize: 11, fontWeight: "800", width: 32, textAlign: "right" },
  fiberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  fiberText: { fontSize: 13, color: colors.dark, opacity: 0.75 },
  fiberStrong: { color: "#10B981", fontWeight: "900" },
  videoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  youtubeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  videoTitle: { fontSize: 14, color: colors.dark, fontWeight: "800" },
  videoSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 9,
  },
  bulletDot: { width: 7, height: 7, borderRadius: 4, marginTop: 7 },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: colors.dark,
    opacity: 0.78,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 10,
  },
  stepNo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepNoText: { fontSize: 12, fontWeight: "900" },
  stepText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: colors.dark,
    opacity: 0.82,
  },
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: colors.iconPurple,
    borderRadius: 18,
    padding: 14,
  },
  noteText: { flex: 1, color: colors.dark, fontSize: 13, lineHeight: 19 },
});
