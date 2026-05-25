import React from "react";
import { View, Text } from "react-native";

export default function StatCard({ label, value, unit, color = "#A8E8D0" }) {
  return (
    <View
      className="flex-1 rounded-2xl p-4"
      style={{ backgroundColor: color }}
    >
      <Text className="text-xs font-semibold text-dark opacity-70 mb-1">
        {label}
      </Text>
      <Text className="text-2xl font-bold text-dark">
        {value}
        <Text className="text-sm font-semibold"> {unit}</Text>
      </Text>
    </View>
  );
}
