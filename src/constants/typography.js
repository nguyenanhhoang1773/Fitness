import { Platform } from "react-native";

const fontFamily = Platform.select({
  ios: "System",
  android: "Roboto",
  default: "System",
});

export const typography = {
  displayLg: { fontSize: 32, fontWeight: "800", lineHeight: 38, fontFamily },
  displayMd: { fontSize: 24, fontWeight: "700", lineHeight: 30, fontFamily },
  heading: { fontSize: 20, fontWeight: "700", lineHeight: 26, fontFamily },
  subheading: { fontSize: 16, fontWeight: "600", lineHeight: 22, fontFamily },
  body: { fontSize: 14, fontWeight: "400", lineHeight: 20, fontFamily },
  caption: { fontSize: 12, fontWeight: "400", lineHeight: 16, fontFamily },
  label: { fontSize: 11, fontWeight: "600", lineHeight: 14, letterSpacing: 0.5, fontFamily },
};
