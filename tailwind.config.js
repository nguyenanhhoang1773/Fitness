/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#7B6CF6",
        "primary-light": "#A89AF8",
        "primary-dark": "#5A4ED4",
        secondary: "#F5C842",
        "secondary-light": "#FAE07A",
        accent: "#A8E8D0",
        "accent-dark": "#6DD5B0",
        soft: "#F4A7C0",
        "soft-dark": "#EF7DA5",
        background: "#F2F0F8",
        surface: "#FFFFFF",
        dark: "#1A1A2E",
        "text-primary": "#1A1A2E",
        "text-secondary": "#8A8A9A",
        border: "#E8E6F0",
      },
      borderRadius: {
        "2xl": "16px",
        "3xl": "24px",
        "4xl": "32px",
      },
      fontFamily: {
        sans: ["System"],
      },
    },
  },
  plugins: [],
};
