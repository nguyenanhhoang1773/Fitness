import { create } from 'zustand'

// ─── Shared AI Plan types ─────────────────────────────────────────────────────

export type Exercise = {
  id: string; name: string; muscle: string; difficulty: string
  equipment: string; duration_min: number; calories_burn: number
}

export type WorkoutDay = {
  label: string; num: number; date?: string; type: 'workout' | 'rest'
  focus: string; duration: number; calBurn: number; exercises: Exercise[]
}

export type FoodItem = {
  food_id: number; name: string; serving_g: number; calories: number
  protein_g: number; carb_g: number; fat_g: number; fiber_g: number
  category: string
}

export type DayMeals = {
  label: string; num: number; date?: string
  breakfast: FoodItem[]; lunch: FoodItem[]; dinner: FoodItem[]
  total_calories: number; total_protein_g: number; total_carb_g: number
  total_fat_g: number; total_fiber_g: number
  eating_target: number; workout_calories: number; net_calories: number
}

export type WeeklySummary = {
  avg_intake: number; avg_net: number; avg_workout_cal: number
  avg_error_pct: number; target_calories: number
}

export type AIPlan = {
  week_start?: string
  created_at?: string
  health_metrics: {
    bmi: number; bmi_status: string; bmr: number; tdee: number
    target_calories: number
    macro: { protein_g: number; carbs_g: number; fat_g: number }
  }
  goal: string
  plan_label: string
  workout_location: string
  workout_days: WorkoutDay[]
  meal_days: DayMeals[]
  weekly_summary?: WeeklySummary
  explanation?: string
  warning?: string
}

// ─── Store ────────────────────────────────────────────────────────────────────

type AppState = {
  aiPlan: AIPlan | null
  setAIPlan: (plan: AIPlan | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  aiPlan:    null,
  setAIPlan: (plan) => set({ aiPlan: plan }),
}))
