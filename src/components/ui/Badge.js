import React from "react";
import { View, Text } from "react-native";
import { DIFFICULTY } from "../../constants";

export default function Badge({ difficulty, label, color, textColor }) {
  let bg = color;
  let txt = textColor || "#1A1A2E";
  let displayLabel = label;

  if (difficulty && DIFFICULTY[difficulty]) {
    bg = DIFFICULTY[difficulty].color;
    txt = DIFFICULTY[difficulty].textColor;
    displayLabel = DIFFICULTY[difficulty].label;
  }

  return (
    <View
      className="rounded-full px-3 py-1 self-start"
      style={{ backgroundColor: bg }}
    >
      <Text style={{ color: txt, fontSize: 11, fontWeight: "600" }}>
        {displayLabel}
      </Text>
    </View>
  );
}
