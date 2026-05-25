import React from "react";
import { View, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Svg, Path, Rect, Circle } from "react-native-svg";

function HomeIcon({ active }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 12L12 3L21 12V21H15V15H9V21H3V12Z"
        stroke={active ? "#fff" : "#8A8A9A"}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function GridIcon({ active }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={3} width={7} height={7} rx={2} stroke={active ? "#fff" : "#8A8A9A"} strokeWidth={2} />
      <Rect x={14} y={3} width={7} height={7} rx={2} stroke={active ? "#fff" : "#8A8A9A"} strokeWidth={2} />
      <Rect x={3} y={14} width={7} height={7} rx={2} stroke={active ? "#fff" : "#8A8A9A"} strokeWidth={2} />
      <Rect x={14} y={14} width={7} height={7} rx={2} stroke={active ? "#fff" : "#8A8A9A"} strokeWidth={2} />
    </Svg>
  );
}

function ChartIcon({ active }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={12} width={4} height={9} rx={1} fill={active ? "#fff" : "#8A8A9A"} />
      <Rect x={10} y={6} width={4} height={15} rx={1} fill={active ? "#fff" : "#8A8A9A"} />
      <Rect x={17} y={3} width={4} height={18} rx={1} fill={active ? "#fff" : "#8A8A9A"} />
    </Svg>
  );
}

function ProfileIcon({ active }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={8} r={4} stroke={active ? "#fff" : "#8A8A9A"} strokeWidth={2} />
      <Path
        d="M4 20C4 16.686 7.582 14 12 14C16.418 14 20 16.686 20 20"
        stroke={active ? "#fff" : "#8A8A9A"}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const TABS = [
  { name: "Home", icon: HomeIcon },
  { name: "Workouts", icon: GridIcon },
  { name: "Stats", icon: ChartIcon },
  { name: "Profile", icon: ProfileIcon },
];

export default function BottomTabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        backgroundColor: "#1A1A2E",
        flexDirection: "row",
        paddingTop: 12,
        paddingBottom: 12 + insets.bottom,
        paddingHorizontal: 16,
        borderTopWidth: 0,
      }}
    >
      {TABS.map((tab, index) => {
        const isFocused = state.index === index;
        const IconComponent = tab.icon;

        return (
          <TouchableOpacity
            key={tab.name}
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
            onPress={() => navigation.navigate(tab.name)}
            activeOpacity={0.8}
          >
            <View
              style={
                isFocused
                  ? {
                      backgroundColor: "#FFFFFF22",
                      borderRadius: 999,
                      padding: 10,
                    }
                  : { padding: 10 }
              }
            >
              <IconComponent active={isFocused} />
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
