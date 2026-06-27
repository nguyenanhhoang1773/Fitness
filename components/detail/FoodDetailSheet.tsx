import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/colors";
import { API_URL } from "../../lib/api";
import { normalizeImageUrl } from "../../lib/images";

// ─── Public types ─────────────────────────────────────────────────────────────

export type FoodDetailItem = {
  name: string;
  category?: string;
  serving_g?: number;
  calories: number;
  protein_g: number;
  carb_g: number;
  fat_g: number;
  fiber_g?: number;
  suitable_meal?: string[];
  image_url?: string;
  isPerHundredG?: boolean;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getFoodConfig(category: string, suitable_meal?: string[]) {
  const c = (category ?? "").toLowerCase();
  if (c === "drink" || c === "nước uống")
    return {
      bg: "#CFFAFE",
      iconColor: "#0891B2",
      icon: "water-outline" as const,
      label: "Nước uống",
    };
  if (c === "dessert" || c === "tráng miệng" || c === "món tráng miệng")
    return {
      bg: colors.iconPink,
      iconColor: "#EC4899",
      icon: "ice-cream-outline" as const,
      label: "Tráng miệng",
    };
  if (c === "vegetable" || c === "rau" || c === "món rau")
    return {
      bg: colors.iconGreen,
      iconColor: "#10B981",
      icon: "leaf-outline" as const,
      label: "Rau/Salad",
    };
  if (c === "fruit" || c === "trái cây")
    return {
      bg: "#ECFDF5",
      iconColor: "#10B981",
      icon: "nutrition-outline" as const,
      label: "Trái cây",
    };
  if (c === "protein")
    return {
      bg: colors.iconBlue,
      iconColor: "#3B82F6",
      icon: "restaurant-outline" as const,
      label: "Protein",
    };
  if (c === "carb" || c === "tinh bột")
    return {
      bg: colors.iconYellow,
      iconColor: "#D97706",
      icon: "grid-outline" as const,
      label: "Tinh bột",
    };
  const meal = (suitable_meal?.[0] ?? "").toLowerCase();
  if (meal === "breakfast" || meal === "sáng")
    return {
      bg: colors.iconYellow,
      iconColor: "#F59E0B",
      icon: "sunny-outline" as const,
      label: "Sáng",
    };
  if (meal === "lunch" || meal === "trưa")
    return {
      bg: colors.iconGreen,
      iconColor: "#10B981",
      icon: "restaurant-outline" as const,
      label: "Trưa",
    };
  if (meal === "dinner" || meal === "tối")
    return {
      bg: colors.iconTeal,
      iconColor: "#0891B2",
      icon: "cafe-outline" as const,
      label: "Tối",
    };
  return {
    bg: colors.iconOrange,
    iconColor: "#F59E0B",
    icon: "restaurant-outline" as const,
    label: "Món chính",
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

const MEAL_COLOR: Record<string, { bg: string; text: string }> = {
  breakfast: { bg: colors.iconYellow, text: "#F59E0B" },
  lunch: { bg: colors.iconGreen, text: "#10B981" },
  dinner: { bg: colors.iconTeal, text: "#0891B2" },
  snack: { bg: colors.iconPink, text: "#EC4899" },
  sáng: { bg: colors.iconYellow, text: "#F59E0B" },
  trưa: { bg: colors.iconGreen, text: "#10B981" },
  tối: { bg: colors.iconTeal, text: "#0891B2" },
};

// ─── Component ────────────────────────────────────────────────────────────────

type Props = {
  item: FoodDetailItem | null;
  onClose: () => void;
};

export default function FoodDetailSheet({ item, onClose }: Props) {
  const [fetchedImgUrl, setFetchedImgUrl] = useState<string | null>(null);

  useEffect(() => {
    setFetchedImgUrl(null);
    if (!item?.name || item.image_url) return;
    fetch(`${API_URL}/api/foods?name=${encodeURIComponent(item.name)}&limit=1`)
      .then((r) => r.json())
      .then((data) => {
        const imageUrl = normalizeImageUrl(data.items?.[0]?.image_url);
        if (imageUrl) setFetchedImgUrl(imageUrl);
      })
      .catch(() => {});
  }, [item?.name, item?.image_url]);

  if (!item) return null;

  const imgUrl = normalizeImageUrl(item.image_url) || fetchedImgUrl;
  const cfg = getFoodConfig(item.category ?? "", item.suitable_meal);

  const pKcal = item.protein_g * 4;
  const cKcal = item.carb_g * 4;
  const fKcal = item.fat_g * 9;
  const total = pKcal + cKcal + fKcal || 1;
  const pPct = Math.round((pKcal / total) * 100);
  const cPct = Math.round((cKcal / total) * 100);
  const fPct = 100 - pPct - cPct;

  return (
    <Modal
      visible
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <View style={s.sheet}>
          <View style={s.handle} />

          {/* ── Header zone ──────────────────────────────────────── */}
          {imgUrl ? (
            <View style={s.headerZone}>
              <Image
                source={{ uri: imgUrl }}
                style={StyleSheet.absoluteFillObject}
                resizeMode="cover"
              />
              <View style={s.imgOverlay} />
              <View
                style={[s.catBadge, { backgroundColor: cfg.iconColor + "CC" }]}
              >
                <Text style={[s.catText, { color: "#fff" }]}>{cfg.label}</Text>
              </View>
              <TouchableOpacity
                style={[s.closeBtn, s.closeBtnDark]}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="close"
                  size={18}
                  color="#fff"
                />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[s.headerZone, { backgroundColor: cfg.bg }]}>
              <View
                style={s.ghost}
                pointerEvents="none"
              >
                <Ionicons
                  name={cfg.icon}
                  size={160}
                  color={cfg.iconColor}
                  style={{ opacity: 0.13 }}
                />
              </View>
              <View
                style={[
                  s.mainIcon,
                  {
                    backgroundColor: cfg.iconColor + "22",
                    borderColor: cfg.iconColor + "55",
                  },
                ]}
              >
                <Ionicons
                  name={cfg.icon}
                  size={46}
                  color={cfg.iconColor}
                />
              </View>
              <View
                style={[s.catBadge, { backgroundColor: cfg.iconColor + "22" }]}
              >
                <Text style={[s.catText, { color: cfg.iconColor }]}>
                  {cfg.label}
                </Text>
              </View>
              <TouchableOpacity
                style={s.closeBtn}
                onPress={onClose}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="close"
                  size={18}
                  color={colors.dark}
                />
              </TouchableOpacity>
            </View>
          )}

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={s.content}
          >
            {/* ── Name ─────────────────────────────────────────── */}
            <Text style={s.name}>{item.name}</Text>

            {/* ── Serving note ──────────────────────────────────── */}
            <View style={s.servingRow}>
              <Ionicons
                name="scale-outline"
                size={13}
                color={colors.textMuted}
              />
              <Text style={s.servingText}>
                {item.isPerHundredG
                  ? "Giá trị dinh dưỡng / 100g"
                  : item.serving_g
                    ? `Khẩu phần: ${item.serving_g}g`
                    : "Dinh dưỡng ước tính"}
              </Text>
            </View>

            {/* ── Calorie highlight ────────────────────────────── */}
            <View style={[s.calCard, { borderColor: cfg.iconColor + "33" }]}>
              <View style={{ alignItems: "center" }}>
                <Text style={[s.calBig, { color: cfg.iconColor }]}>
                  {Math.round(item.calories)}
                </Text>
                <Text style={s.calUnit}>
                  kcal{item.isPerHundredG ? " /100g" : ""}
                </Text>
              </View>
              <View style={s.calDivider} />
              <View style={s.calMiniRow}>
                <View style={s.calMini}>
                  <Text style={[s.calMiniVal, { color: "#4ADE80" }]}>
                    {Math.round(item.protein_g * 4)}
                  </Text>
                  <Text style={s.calMiniLbl}>P kcal</Text>
                </View>
                <View style={s.calMini}>
                  <Text style={[s.calMiniVal, { color: "#FBBF24" }]}>
                    {Math.round(item.carb_g * 4)}
                  </Text>
                  <Text style={s.calMiniLbl}>C kcal</Text>
                </View>
                <View style={s.calMini}>
                  <Text style={[s.calMiniVal, { color: "#F87171" }]}>
                    {Math.round(item.fat_g * 9)}
                  </Text>
                  <Text style={s.calMiniLbl}>F kcal</Text>
                </View>
              </View>
            </View>

            {/* ── Macro bars ───────────────────────────────────── */}
            <View style={s.macroSection}>
              <Text style={s.macroTitle}>Thành phần dinh dưỡng</Text>
              <MacroBar
                label="Protein"
                grams={item.protein_g}
                pct={pPct}
                color="#4ADE80"
                unit={item.isPerHundredG ? "/100g" : "g"}
              />
              <MacroBar
                label="Carbs"
                grams={item.carb_g}
                pct={cPct}
                color="#FBBF24"
                unit={item.isPerHundredG ? "/100g" : "g"}
              />
              <MacroBar
                label="Fat"
                grams={item.fat_g}
                pct={fPct}
                color="#F87171"
                unit={item.isPerHundredG ? "/100g" : "g"}
              />
              {(item.fiber_g ?? 0) > 0 && (
                <View style={s.fiberRow}>
                  <Ionicons
                    name="leaf-outline"
                    size={13}
                    color="#10B981"
                  />
                  <Text style={s.fiberText}>
                    Chất xơ:{" "}
                    <Text style={{ color: "#10B981", fontWeight: "700" }}>
                      {item.fiber_g}g
                    </Text>
                    {item.isPerHundredG ? " /100g" : ""}
                  </Text>
                </View>
              )}
            </View>

            {/* ── Suitable meals ───────────────────────────────── */}
            {item.suitable_meal && item.suitable_meal.length > 0 && (
              <View style={s.mealsSection}>
                <Text style={s.mealsSectionTitle}>Phù hợp cho bữa</Text>
                <View style={s.mealsRow}>
                  {item.suitable_meal.map((m) => {
                    const mc = MEAL_COLOR[m.toLowerCase()] ?? {
                      bg: colors.iconOrange,
                      text: "#F59E0B",
                    };
                    return (
                      <View
                        key={m}
                        style={[s.mealChip, { backgroundColor: mc.bg }]}
                      >
                        <Text style={[s.mealChipText, { color: mc.text }]}>
                          {MEAL_LABEL[m.toLowerCase()] ?? m}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            <View style={{ height: 28 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MacroBar({
  label,
  grams,
  pct,
  color,
  unit,
}: {
  label: string;
  grams: number;
  pct: number;
  color: string;
  unit: string;
}) {
  return (
    <View style={mb.row}>
      <Text style={[mb.label, { color }]}>{label}</Text>
      <View style={mb.barBg}>
        <View
          style={[
            mb.barFill,
            { width: `${Math.max(pct, 2)}%` as any, backgroundColor: color },
          ]}
        />
      </View>
      <Text style={mb.grams}>
        {grams}
        {unit}
      </Text>
      <Text style={[mb.pct, { color }]}>{pct}%</Text>
    </View>
  );
}

const mb = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  label: { fontSize: 12, fontWeight: "800", width: 56 },
  barBg: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#F1F5F9",
    overflow: "hidden",
  },
  barFill: { height: 10, borderRadius: 5 },
  grams: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.dark,
    width: 42,
    textAlign: "right",
  },
  pct: { fontSize: 11, fontWeight: "700", width: 34, textAlign: "right" },
});

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: "88%",
    overflow: "hidden",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#DDE3EF",
    alignSelf: "center",
    marginTop: 12,
  },

  headerZone: {
    height: 175,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  imgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  ghost: { position: "absolute", right: -24, bottom: -24 },
  mainIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  catBadge: {
    position: "absolute",
    top: 14,
    right: 14,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  catText: { fontSize: 11, fontWeight: "800" },
  closeBtn: {
    position: "absolute",
    top: 12,
    left: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.75)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnDark: { backgroundColor: "rgba(0,0,0,0.45)" },

  content: { paddingHorizontal: 20, paddingTop: 16 },

  name: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.dark,
    marginBottom: 6,
    lineHeight: 28,
  },

  servingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 16,
  },
  servingText: { fontSize: 12, color: colors.textMuted, fontWeight: "500" },

  calCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAFAFA",
    borderRadius: 20,
    borderWidth: 1.5,
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 20,
    gap: 16,
  },
  calBig: { fontSize: 44, fontWeight: "900", lineHeight: 50 },
  calUnit: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: "600",
    marginTop: 2,
  },
  calDivider: { width: 1, height: 52, backgroundColor: "#E8E4F5" },
  calMiniRow: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  calMini: { alignItems: "center", gap: 3 },
  calMiniVal: { fontSize: 16, fontWeight: "800" },
  calMiniLbl: { fontSize: 9, color: colors.textMuted, fontWeight: "600" },

  macroSection: { marginBottom: 18 },
  macroTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    opacity: 0.6,
  },
  fiberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
    backgroundColor: "#D1FAE5",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  fiberText: { fontSize: 13, color: colors.dark, fontWeight: "500" },

  mealsSection: { marginBottom: 4 },
  mealsSectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.dark,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    opacity: 0.6,
  },
  mealsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  mealChip: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 },
  mealChipText: { fontSize: 13, fontWeight: "700" },
});
