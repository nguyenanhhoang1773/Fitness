import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import Badge from "../ui/Badge";
import Avatar from "../ui/Avatar";

const cardColors = {
  medium: "#F5C842",
  light: "#A8E8D0",
  intense: "#7B6CF6",
};

export default function WorkoutCard({ workout, onPress }) {
  const {
    title,
    date,
    timeRange,
    location,
    difficulty = "medium",
    trainer,
    imageUri,
  } = workout;

  const bgColor = cardColors[difficulty] || cardColors.medium;
  const isIntense = difficulty === "intense";

  return (
    <TouchableOpacity
      className="rounded-3xl p-5 overflow-hidden"
      style={{ backgroundColor: bgColor, flex: 1 }}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Badge difficulty={difficulty} />

      <Text
        className="text-2xl font-bold mt-3"
        style={{ color: isIntense ? "#fff" : "#1A1A2E" }}
        numberOfLines={2}
      >
        {title}
      </Text>

      <Text
        className="text-sm mt-2"
        style={{ color: isIntense ? "rgba(255,255,255,0.8)" : "#1A1A2E99" }}
      >
        {date}
      </Text>
      <Text
        className="text-sm font-semibold"
        style={{ color: isIntense ? "#fff" : "#1A1A2E" }}
      >
        {timeRange}
      </Text>
      <Text
        className="text-sm"
        style={{ color: isIntense ? "rgba(255,255,255,0.8)" : "#1A1A2E99" }}
      >
        {location}
      </Text>

      {trainer && (
        <View className="flex-row items-center mt-4 gap-2">
          <Avatar
            uri={trainer.avatarUri}
            name={trainer.name}
            size={32}
          />
          <View>
            <Text
              className="text-xs"
              style={{ color: isIntense ? "rgba(255,255,255,0.7)" : "#8A8A9A" }}
            >
              Trainer
            </Text>
            <Text
              className="text-sm font-semibold"
              style={{ color: isIntense ? "#fff" : "#1A1A2E" }}
            >
              {trainer.name}
            </Text>
          </View>
        </View>
      )}

      {imageUri && (
        <Image
          source={{ uri: imageUri }}
          className="absolute right-0 bottom-0 w-24 h-24"
          resizeMode="contain"
        />
      )}
    </TouchableOpacity>
  );
}
