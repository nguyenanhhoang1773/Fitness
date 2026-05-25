import React from "react";
import { TouchableOpacity, Text, ActivityIndicator } from "react-native";

const variants = {
  primary: "bg-primary",
  secondary: "bg-secondary",
  outline: "bg-transparent border-2 border-primary",
  ghost: "bg-transparent",
  dark: "bg-dark",
};

const textVariants = {
  primary: "text-white",
  secondary: "text-dark",
  outline: "text-primary",
  ghost: "text-primary",
  dark: "text-white",
};

const sizes = {
  sm: { btn: "py-2 px-4 rounded-xl", text: "text-sm font-semibold" },
  md: { btn: "py-3 px-6 rounded-2xl", text: "text-base font-semibold" },
  lg: { btn: "py-4 px-8 rounded-2xl", text: "text-lg font-bold" },
};

export default function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
}) {
  const btnClass = `${variants[variant]} ${sizes[size].btn} items-center justify-center ${disabled || loading ? "opacity-60" : ""} ${className}`;
  const textClass = `${textVariants[variant]} ${sizes[size].text}`;

  return (
    <TouchableOpacity
      className={btnClass}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#fff" : "#7B6CF6"} />
      ) : (
        <Text className={textClass}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}
