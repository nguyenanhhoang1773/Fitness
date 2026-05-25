import React from "react";
import { View, Image, Text } from "react-native";
import { colors } from "../../constants";

export default function Avatar({ uri, name, size = 44, className = "" }) {
  const initials = name
    ? name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  return (
    <View
      className={`items-center justify-center overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.primaryLight,
      }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
        />
      ) : (
        <Text style={{ color: "#fff", fontWeight: "700", fontSize: size * 0.35 }}>
          {initials}
        </Text>
      )}
    </View>
  );
}
