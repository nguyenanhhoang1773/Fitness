import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import Avatar from "../ui/Avatar";

export default function DailyChallengeCard({ challenge, participants, onPress }) {
  const { title, subtitle, deadline, imageUri } = challenge || {};

  return (
    <TouchableOpacity
      className="rounded-3xl p-5 overflow-hidden"
      style={{ backgroundColor: "#D6CFFF" }}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View className="flex-row justify-between items-start">
        <View className="flex-1 pr-4">
          <Text className="text-3xl font-extrabold text-dark" style={{ lineHeight: 36 }}>
            {title || "Daily\nchallenge"}
          </Text>
          {subtitle && (
            <Text className="text-sm text-dark opacity-70 mt-2">{subtitle}</Text>
          )}

          {participants && participants.length > 0 && (
            <View className="flex-row items-center mt-4">
              {participants.slice(0, 3).map((p, i) => (
                <View key={i} style={{ marginLeft: i === 0 ? 0 : -10 }}>
                  <Avatar uri={p.avatarUri} name={p.name} size={30} />
                </View>
              ))}
              {participants.length > 3 && (
                <View
                  className="items-center justify-center"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: "#7B6CF6",
                    marginLeft: -10,
                  }}
                >
                  <Text className="text-white text-xs font-bold">
                    +{participants.length - 3}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {imageUri && (
          <Image
            source={{ uri: imageUri }}
            style={{ width: 100, height: 100 }}
            resizeMode="contain"
          />
        )}
      </View>
    </TouchableOpacity>
  );
}
