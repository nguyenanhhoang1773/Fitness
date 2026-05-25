import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getWeekDays(centerDate) {
  const days = [];
  const d = new Date(centerDate);
  const dayOfWeek = d.getDay();
  const startOfWeek = new Date(d);
  startOfWeek.setDate(d.getDate() - dayOfWeek);

  for (let i = 0; i < 7; i++) {
    const day = new Date(startOfWeek);
    day.setDate(startOfWeek.getDate() + i);
    days.push(day);
  }
  return days;
}

export default function WeekCalendar({ selectedDate, onSelectDate, markedDates = [] }) {
  const today = new Date();
  const center = selectedDate ? new Date(selectedDate) : today;
  const weekDays = getWeekDays(center);

  const isToday = (d) => d.toDateString() === today.toDateString();
  const isSelected = (d) =>
    selectedDate && d.toDateString() === new Date(selectedDate).toDateString();
  const isMarked = (d) =>
    markedDates.some((m) => new Date(m).toDateString() === d.toDateString());

  return (
    <View className="flex-row justify-between px-1">
      {weekDays.map((day, i) => {
        const selected = isSelected(day);
        const today_ = isToday(day);
        const marked = isMarked(day);

        return (
          <TouchableOpacity
            key={i}
            className="items-center py-2 px-1"
            style={{
              flex: 1,
              backgroundColor: selected ? "#1A1A2E" : "transparent",
              borderRadius: 20,
            }}
            onPress={() => onSelectDate && onSelectDate(day)}
            activeOpacity={0.7}
          >
            <Text
              className="text-xs mb-1"
              style={{
                color: selected ? "#fff" : "#8A8A9A",
                fontWeight: "500",
              }}
            >
              {DAY_LABELS[day.getDay()]}
            </Text>
            <Text
              style={{
                fontSize: 15,
                fontWeight: selected ? "700" : "500",
                color: selected ? "#fff" : "#1A1A2E",
              }}
            >
              {day.getDate()}
            </Text>
            {marked && !selected && (
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: "#7B6CF6",
                  marginTop: 3,
                }}
              />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
