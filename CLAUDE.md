# AI Fitness App — CLAUDE.md

## Project Overview

AI-powered fitness mobile app built with Expo 54 (React Native). Provides personalized AI-guided workouts, nutrition plans, and progress tracking. Auth via Clerk. Backend: Node.js + Express + MongoDB.

Target: iOS & Android via Expo Go / EAS Build.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile Framework | Expo SDK 54 (React Native, TypeScript) |
| Navigation | Expo Router v4 (file-based) |
| Styling | NativeWind v4 (Tailwind for RN) |
| UI Components | Custom components + React Native Reanimated |
| Animation | React Native Reanimated 3 + Moti |
| State Management | Zustand |
| Auth | Clerk (Expo SDK) |
| AI | Anthropic Claude API (`claude-sonnet-4-6`) |
| Backend | Node.js + Express (TypeScript) |
| Database | MongoDB + Mongoose |
| HTTP Client | Axios |
| Charts | Victory Native XL |
| Icons | Expo Vector Icons (Ionicons) |
| 3D / Lottie | Lottie React Native |
| Build & Deploy | EAS Build + EAS Submit |

---

## Design System

### Color Palette

```ts
export const colors = {
  bg:      '#F5F4FF',  // very light lavender background
  surface: '#FFFFFF',  // card / list item surface
  dark:    '#1A1A2E',  // primary text, dark nav pill
  primary: '#7C5CFC',  // main purple — active tabs, CTAs, "Xem tất cả" links, outlined buttons, icon tint (yoga, empty state)

  // Accent cards (used as full card backgrounds)
  purple:  '#C4B5F4',  // light purple card
  yellow:  '#F5C542',  // medium intensity / calories card
  mint:    '#A8E6CF',  // goal / weight card
  blue:    '#A8D8EA',  // light intensity card
  pink:    '#F9A8D4',  // meal / social card
  orange:  '#FB923C',  // dot indicators, streaks

  // Icon circle backgrounds (used for 40–48px circle containers)
  iconYellow: '#FEF9C3',  // Sáng / morning meal icon bg
  iconGreen:  '#D1FAE5',  // Trưa / lunch icon bg
  iconTeal:   '#CFFAFE',  // Tối / dinner icon bg
  iconPink:   '#FCE7F3',  // Phụ / snack icon bg
  iconPurple: '#EDE9FE',  // Yoga / balance workout icon bg
  iconBlue:   '#DBEAFE',  // Strength workout icon bg
  iconOrange: '#FEF3C7',  // Cardio workout icon bg

  // Semantic
  success:   '#4ADE80',
  warning:   '#FACC15',
  error:     '#F87171',
  textMuted: '#9CA3AF',
}
```

### Typography

- Font: `Inter` via `expo-font` (weights: 400, 500, 600, 700, 900)
- Headings: bold 700–900, left-aligned
- Body: Regular 400–500, `#1A1A2E`
- Muted labels: 400, `#9CA3AF`

### Component Rules

- All cards: `rounded-2xl` or `rounded-3xl`, soft drop shadow, padding 14–16px
- Schedule items (Home): white card, left = colored circle icon (44px), time above name
- Workout library cards: pastel bg, ghost watermark icon (absolute, bottom-right, opacity 0.13), solid circle icon top-left, `rounded-2xl`, width = `(screenW - 32 - 20) / 3`
- Meal library cards: white surface, top photo zone (~95px pastel bg + centered icon), type tag overlay (absolute top-left), dashed divider, macro row (P/C/F), `rounded-2xl`
- Buttons: `rounded-full` pill, min height 52px; outlined variant = transparent bg + border
- Difficulty/type tags: `rounded-full`, small pill, colored bg inline with item name
- Bottom Tab Bar: dark pill `bg-[#1A1A2E]`, **shows labels**, active = `primary` color icon + label, inactive = muted white
- Avatar: circular, no border needed in list views
- Summary chips (Home): white card, row of icon-circle + bold value + muted label
- 8px spacing grid throughout

---

## Project Architecture

```
FitnessApp/
│
├── app/                          # Expo Router (file-based navigation)
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── sign-in.tsx
│   │   └── sign-up.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Bottom tab navigator (dark pill, 4 tabs)
│   │   ├── index.tsx             # Tab 1: Trang chủ (Home)
│   │   ├── library.tsx           # Tab 2: Thư viện (Workout & Meal library)
│   │   ├── my-plan.tsx           # Tab 3: Kế hoạch của tôi (My weekly plan)
│   │   └── profile.tsx           # Tab 4: Hồ sơ (Profile)
│   ├── onboarding/
│   │   ├── _layout.tsx
│   │   ├── goals.tsx
│   │   ├── body-stats.tsx
│   │   └── activity-level.tsx
│   ├── workout/
│   │   └── [id].tsx              # Workout detail screen
│   ├── meal/
│   │   └── [id].tsx              # Meal detail screen
│   ├── ai-coach.tsx              # AI chat coach (full screen)
│   └── _layout.tsx               # Root layout with ClerkProvider
│
├── components/
│   ├── layout/
│   │   ├── ScreenWrapper.tsx
│   │   └── TopBar.tsx
│   ├── home/
│   │   ├── WeekCalendar.tsx      # Horizontal week strip (tap to select day)
│   │   ├── MealScheduleCard.tsx  # Single meal entry card (time + name + macros)
│   │   ├── WorkoutScheduleCard.tsx # Single workout entry card (time + name + duration)
│   │   └── DayScheduleSection.tsx  # Combined meal + workout list for selected day
│   ├── library/
│   │   ├── WorkoutLibraryList.tsx  # Horizontal FlatList, 3 items visible
│   │   ├── MealLibraryList.tsx     # Horizontal FlatList, 3 items visible
│   │   ├── WorkoutLibraryCard.tsx  # Card: name, category, difficulty, duration
│   │   └── MealLibraryCard.tsx     # Card: name, type, calories, macros preview
│   ├── my-plan/
│   │   ├── WeeklyWorkoutList.tsx   # All workouts for the week grouped by day
│   │   └── WeeklyMealList.tsx      # All meals for the week grouped by day
│   ├── ai/
│   │   ├── AIChatBubble.tsx
│   │   ├── AITypingIndicator.tsx
│   │   └── SuggestedPrompts.tsx
│   ├── profile/
│   │   ├── ProfileHeader.tsx
│   │   ├── GoalStatCard.tsx
│   │   └── MenuRow.tsx
│   └── ui/
│       ├── Button.tsx
│       ├── Card.tsx
│       ├── Badge.tsx
│       ├── Avatar.tsx
│       └── SkeletonLoader.tsx
│
├── lib/
│   ├── api.ts
│   ├── anthropic.ts
│   └── utils.ts
│
├── hooks/
│   ├── useWorkouts.ts
│   ├── useMeals.ts
│   ├── useMyPlan.ts
│   ├── useUser.ts
│   └── useAIStream.ts
│
├── store/
│   └── useAppStore.ts            # Zustand: selected day, cached workouts/meals
│
├── types/
│   └── index.ts
│
├── constants/
│   ├── colors.ts
│   └── layout.ts
│
├── assets/
│   ├── fonts/
│   ├── lottie/
│   └── images/
│
├── app.json
├── eas.json
└── package.json
│
└── server/
    ├── plan_service/             # Python FastAPI — ML plan generation
    │   ├── app.py                # POST /generate, GET /health
    │   └── requirements.txt
    ├── src/
    │   ├── index.ts
    │   ├── routes/
    │   │   ├── users.ts
    │   │   ├── workouts.ts
    │   │   ├── meals.ts
    │   │   ├── my-plan.ts        # User's weekly plan CRUD
    │   │   └── ai.ts
    │   ├── controllers/
    │   │   ├── userController.ts
    │   │   ├── workoutController.ts
    │   │   ├── mealController.ts
    │   │   └── aiController.ts
    │   ├── models/
    │   │   ├── User.ts
    │   │   ├── Workout.ts
    │   │   ├── Meal.ts
    │   │   ├── UserPlan.ts       # Weekly plan: workouts + meals per day
    │   │   └── Progress.ts
    │   ├── middleware/
    │   │   ├── auth.ts
    │   │   └── errorHandler.ts
    │   └── lib/
    │       ├── mongodb.ts
    │       └── anthropic.ts
    ├── package.json
    └── tsconfig.json
```

---

## Features

### Tab 1 — Trang chủ (Home)
- Top bar: avatar + greeting + search icon
- **Weekly Calendar strip** — horizontal ScrollView, 7 days, tap to select a day
  - Selected day: dark pill background
  - Dot indicator: days that have scheduled items
- **Bữa ăn hôm nay** section — meal schedule for the selected day
  - Each entry: time + meal name + calorie count + color-coded type tag (Sáng/Trưa/Tối/Phụ)
  - Tap to view meal detail
- **Lịch tập hôm nay** section — workout schedule for the selected day
  - Each entry: time + workout name + duration + difficulty badge
  - Tap to view workout detail
- If no items scheduled: empty state card with CTA to add from library

### Tab 2 — Thư viện (Workout & Meal Library)
- Page title "Thư viện" at top (28px, fontWeight 900)
- **Workout library** section
  - Title "Bài tập" + "Xem tất cả" link (orange)
  - Filter chips: active = `#1E1B4B` dark filled + white text; inactive = white bg + `#E8E4F5` border
  - Chips: Tất cả / Yoga / Sức mạnh / Cardio / Cân bằng
  - "Xem tất cả" link: `colors.primary` (#7C5CFC)
  - Horizontal FlatList — `CARD_W = (screenW - 32 - 20) / 3`, 3 cards visible, snap scroll
  - **WorkoutLibraryCard** design — uses same tokens as Home's `CATEGORY_ICON`:
    - Card bg: `colors.iconPurple` (Yoga), `colors.iconBlue` (Sức mạnh), `colors.iconOrange` (Cardio), `colors.iconGreen` (Cân bằng)
    - Circle icon color: `colors.primary` (Yoga), `#3B82F6` (Sức mạnh), `#F59E0B` (Cardio), `#10B981` (Cân bằng)
    - Ghost watermark icon: `position: absolute`, bottom-right, size 88, opacity 0.13 (same icon as circle)
    - Solid colored circle icon (38px) top-left — white icon inside
    - Bold name (13px, fontWeight 800)
    - Difficulty pill: `colors.mint` (Nhẹ), `colors.yellow` (Trung bình), `colors.pink` (Nặng)
    - Clock icon + duration text at bottom
- **Thực đơn** section
  - Title "Thực đơn" + "Xem tất cả" link
  - Filter chips: same active/inactive style as workout chips
  - Chips: Tất cả / Sáng / Trưa / Tối / Phụ
  - Horizontal FlatList — same CARD_W, 3 visible, snap scroll
  - **MealLibraryCard** design:
    - White surface card (`colors.surface`), `borderRadius: 22`
    - Top zone (~95px tall): pastel bg per type (`colors.iconYellow` Sáng, `colors.iconGreen` Trưa, `colors.iconTeal` Tối, `colors.iconPink` Phụ) with centered food icon matching Home's `MEAL_ICON`
    - Type tag (Sáng/Trưa/Tối/Phụ): positioned `absolute` top-left over photo zone, colored pill (`colors.yellow/mint/blue/pink`)
    - Below: bold meal name (12px, fontWeight 800), calories in muted text
    - Dashed divider line (`borderStyle: 'dashed'`)
    - Macro row: P (green `#4ADE80`) / C (yellow `#FBBF24`) / F (red `#F87171`) — each column: label above, colored value below
- Both FlatLists use `snapToInterval={CARD_W + 10}` + `decelerationRate="fast"`

### Tab 3 — Kế hoạch của tôi (My Plan)
- **Week navigator**: circular arrow buttons ← Tuần này → with shadow, subtitle shows date range
- **Stats row** — 3 large pastel cards with ghost watermark icon (same pattern as WorkoutLibraryCard):
  - Workouts: `colors.iconPurple` bg, `#DDD6FE` icon circle, `colors.primary` icon, leaf ghost
  - Time: `colors.iconOrange` bg, `#FDE68A` icon circle, `#F59E0B` icon, clock ghost
  - Calories: `colors.iconGreen` bg, `#A7F3D0` icon circle, `#10B981` icon, flame ghost
  - Each card: 44px circle icon top, large bold value (26px 900), muted label below
- **Tab switch**: full-width pill, active = `#1E1B4B` dark fill + white text, inactive = transparent + `colors.primary` text
- **Day list** — simple row per day (no accordion), tappable with chevron:
  - Left: 50px circle badge with `colors.iconPurple` bg, day label (`colors.primary`) + number (dark bold)
  - Middle: "X mục" or "Nghỉ ngơi" text (bold, dark)
  - Right: `>` chevron (muted)
  - White card with subtle shadow, `borderRadius: 20`

### Tab 4 — Hồ sơ (Profile)
- **Header**: circular white shadow button (back) + bold "Hồ sơ" + circular white shadow button (settings)
- **Avatar**: 80px circle, 3px `#DDD6FE` ring border, image inside
- **User row**: avatar left + name (22px 800) + location (muted) right
- **Follow row**: bold count + muted label + `#DDE3EF` vertical divider + repeat, then spacer, then share/edit circle buttons (white, `#E8E4F5` border)
- **Stat cards** — 3 equal-width cards with colored labels and ghost watermarks:
  - Cân ban đầu: `#D1FAE5` bg, `#10B981` green label, ghost `scale-outline` + `leaf-outline` bottom
  - Mục tiêu: `#DBEAFE` bg, `#3B82F6` blue label, ghost `navigate-circle-outline` bottom-right
  - Calo / ngày: `#FEF3C7` bg, `#F59E0B` orange label, ghost `flame-outline` bottom-right
  - Value: 20px fontWeight 900 dark; ghost icons opacity 0.15–0.18
- **Menu** — all 5 rows inside ONE white card (`borderRadius: 24`), rows separated by `#F1F5F9` 1px line:
  - Hoạt động thể chất | `#10B981` on `colors.iconGreen` | 2 ngày trước
  - Thống kê | `colors.primary` on `colors.iconPurple` | Năm nay: 109 km
  - Lộ trình | `#3B82F6` on `colors.iconBlue` | 7
  - Kỷ lục | `#F59E0B` on `colors.iconOrange` | Xem tất cả
  - Thiết bị | `colors.primary` on `colors.iconPurple` | Nike Pegasus 3000: 130.4 km
  - Icon circles: `borderRadius: 14` (rounded square, not full circle)

### AI Coach (from Home or modal)
- Full-screen streaming chat powered by Claude API
- Context: user's profile + current week plan
- Suggested prompts: "Tạo kế hoạch 4 tuần", "Gợi ý bữa ăn trước tập"

---

## Authentication Flow

```ts
// app/_layout.tsx
import { ClerkProvider } from '@clerk/clerk-expo'
import * as SecureStore from 'expo-secure-store'

const tokenCache = {
  async getToken(key: string) { return SecureStore.getItemAsync(key) },
  async saveToken(key: string, value: string) { return SecureStore.setItemAsync(key, value) },
}

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!} tokenCache={tokenCache}>
      <Slot />
    </ClerkProvider>
  )
}
```

---

## Database — MongoDB Schemas

### User

```ts
// server/src/models/User.ts
const UserSchema = new Schema({
  clerkId:       { type: String, required: true, unique: true },
  name:          { type: String, required: true },
  email:         { type: String, required: true, unique: true },
  avatarUrl:     String,
  location:      String,
  // Body stats
  startWeight:   Number,          // kg
  currentWeight: Number,          // kg — cập nhật mỗi lần check-in
  goalWeight:    Number,          // kg
  height:        Number,          // cm
  age:           Number,
  gender:        { type: String, enum: ['male', 'female'] },
  // Fitness profile
  dailyCalories: Number,          // kcal mục tiêu/ngày (từ plan service)
  fitnessLevel:  { type: String, enum: ['beginner','intermediate','advanced'], default: 'beginner' },
  activityLevel: { type: String, enum: ['sedentary','light','moderate','active','very_active'], default: 'moderate' },
  goal:          { type: String, enum: ['fat_loss','muscle_gain','maintain','endurance'], default: 'maintain' },
  // Social
  followers:     [{ type: Schema.Types.ObjectId, ref: 'User' }],
  following:     [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true })

UserSchema.index({ clerkId: 1 })
UserSchema.index({ email: 1 })
```

### Workout

```ts
// server/src/models/Workout.ts
const ExerciseSchema = new Schema({
  name:        { type: String, required: true },
  muscleGroup: String,
  sets:        Number,
  reps:        String,          // "12-15" hoặc "30s"
  restSeconds: Number,
  durationMin: Number,          // cho bài cardio
  note:        String,
}, { _id: false })

const WorkoutSchema = new Schema({
  name:          { type: String, required: true },
  description:   String,
  category:      { type: String, enum: ['yoga','strength','cardio','balance'], required: true },
  difficulty:    { type: String, enum: ['light','medium','hard'], required: true },
  durationMin:   Number,
  caloriesBurn:  Number,
  exercises:     [ExerciseSchema],
  thumbnailUrl:  String,
  isAIGenerated: { type: Boolean, default: false },
  createdBy:     String,        // clerkId — null nếu là data gốc
}, { timestamps: true })

WorkoutSchema.index({ category: 1, difficulty: 1 })
WorkoutSchema.index({ isAIGenerated: 1 })
```

### Meal

```ts
// server/src/models/Meal.ts
const FoodItemSchema = new Schema({
  foodName:   { type: String, required: true },
  servingG:   Number,
  calories:   Number,
  proteinG:   Number,
  carbG:      Number,
  fatG:       Number,
  fiberG:     Number,
}, { _id: false })

const MealSchema = new Schema({
  name:          { type: String, required: true },
  type:          { type: String, enum: ['breakfast','lunch','dinner','snack'], required: true },
  totalCalories: Number,
  totalProtein:  Number,
  totalCarb:     Number,
  totalFat:      Number,
  foods:         [FoodItemSchema],
  thumbnailUrl:  String,
  isAIGenerated: { type: Boolean, default: false },
  createdBy:     String,        // clerkId
}, { timestamps: true })

MealSchema.index({ type: 1 })
MealSchema.index({ isAIGenerated: 1 })
```

### UserPlan

```ts
// server/src/models/UserPlan.ts  — kế hoạch tuần của user
const ScheduledWorkoutSchema = new Schema({
  workoutId:     { type: Schema.Types.ObjectId, ref: 'Workout', required: true },
  scheduledTime: String,         // "07:00"
  completed:     { type: Boolean, default: false },
  completedAt:   Date,
}, { _id: false })

const ScheduledMealSchema = new Schema({
  mealId:        { type: Schema.Types.ObjectId, ref: 'Meal', required: true },
  scheduledTime: String,         // "12:00"
  eaten:         { type: Boolean, default: false },
  eatenAt:       Date,
}, { _id: false })

const DaySchema = new Schema({
  date:     { type: Date, required: true },
  workouts: [ScheduledWorkoutSchema],
  meals:    [ScheduledMealSchema],
  note:     String,
}, { _id: false })

const UserPlanSchema = new Schema({
  userId:        { type: String, required: true },   // clerkId
  weekStart:     { type: Date, required: true },      // Monday 00:00:00
  planType:      String,                              // fat_loss_cardio_strength | full_body | ...
  planLabel:     String,                              // Giảm mỡ | Toàn thân | ...
  confidence:    Number,
  targetCalories: Number,
  macro: {
    proteinG: Number,
    carbG:    Number,
    fatG:     Number,
  },
  days:         [DaySchema],
  isAIGenerated: { type: Boolean, default: false },
}, { timestamps: true })

UserPlanSchema.index({ userId: 1, weekStart: -1 })
UserPlanSchema.index({ userId: 1 })
```

### Progress

```ts
// server/src/models/Progress.ts  — lịch sử check-in hàng ngày
const ProgressSchema = new Schema({
  userId:        { type: String, required: true },   // clerkId
  date:          { type: Date, required: true },
  weight:        Number,          // kg — cân đo ngày hôm đó
  caloriesEaten: Number,
  caloriesBurned: Number,
  workoutsCompleted: Number,
  mealsFollowed:  Number,
  notes:          String,
  mood:           { type: Number, min: 1, max: 5 },  // 1–5 rating
}, { timestamps: true })

ProgressSchema.index({ userId: 1, date: -1 })
ProgressSchema.index({ userId: 1 })
```

---

## Backend — Express Server

### Entry point

```ts
// server/src/index.ts
import express from 'express'
import cors from 'cors'
import { connectDB } from './lib/mongodb'
import { errorHandler } from './middleware/errorHandler'
import usersRouter    from './routes/users'
import workoutsRouter from './routes/workouts'
import mealsRouter    from './routes/meals'
import myPlanRouter   from './routes/my-plan'
import aiRouter       from './routes/ai'
import progressRouter from './routes/progress'

const app = express()
app.use(cors({ origin: '*' }))
app.use(express.json())

app.use('/api/users',    usersRouter)
app.use('/api/workouts', workoutsRouter)
app.use('/api/meals',    mealsRouter)
app.use('/api/plan',     myPlanRouter)
app.use('/api/ai',       aiRouter)
app.use('/api/progress', progressRouter)

app.use(errorHandler)

connectDB().then(() => app.listen(process.env.PORT ?? 3001,
  () => console.log(`Server running on port ${process.env.PORT ?? 3001}`)))
```

### Auth middleware

```ts
// server/src/middleware/auth.ts
import { clerkClient } from '@clerk/clerk-sdk-node'
import { Request, Response, NextFunction } from 'express'

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Unauthorized' })
  try {
    const { sub } = await clerkClient.verifyToken(token)
    (req as any).userId = sub
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}
```

### Error handler

```ts
// server/src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express'

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error(err)
  res.status(err.status ?? 500).json({ error: err.message ?? 'Internal server error' })
}
```

### MongoDB connection

```ts
// server/src/lib/mongodb.ts
import mongoose from 'mongoose'

export async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI!, {
    dbName: 'fitnessapp',
  })
  console.log('MongoDB connected')
}
```

---

## Backend — API Endpoints

> Tất cả routes có `requireAuth` trừ khi ghi rõ `public`.  
> Base URL: `http://localhost:3001/api`

### Users — `/api/users`

| Method | Path | Mô tả |
|---|---|---|
| `POST` | `/` | Tạo user mới sau khi Clerk sign-up (body: `clerkId`, `name`, `email`) |
| `GET` | `/me` | Lấy profile của user hiện tại |
| `PATCH` | `/me` | Cập nhật profile (name, location, height, weight, goal, …) |
| `GET` | `/:id` | Lấy profile public của user khác |
| `POST` | `/:id/follow` | Follow user |
| `DELETE` | `/:id/follow` | Unfollow user |

### Workouts — `/api/workouts`

| Method | Path | Mô tả |
|---|---|---|
| `GET` | `/` | Lấy danh sách bài tập (query: `category`, `difficulty`, `limit`, `page`) |
| `GET` | `/:id` | Chi tiết một bài tập |
| `POST` | `/` | Tạo bài tập mới (admin hoặc AI-generated) |
| `PATCH` | `/:id` | Cập nhật bài tập |
| `DELETE` | `/:id` | Xoá bài tập |

### Meals — `/api/meals`

| Method | Path | Mô tả |
|---|---|---|
| `GET` | `/` | Lấy danh sách thực đơn (query: `type`, `limit`, `page`) |
| `GET` | `/:id` | Chi tiết một bữa ăn |
| `POST` | `/` | Tạo bữa ăn mới |
| `PATCH` | `/:id` | Cập nhật bữa ăn |
| `DELETE` | `/:id` | Xoá bữa ăn |

### My Plan — `/api/plan`

| Method | Path | Mô tả |
|---|---|---|
| `GET` | `/current` | Lấy kế hoạch tuần hiện tại của user |
| `GET` | `/?weekStart=YYYY-MM-DD` | Lấy kế hoạch theo tuần cụ thể |
| `POST` | `/generate` | **Gọi Python plan service** → lưu kết quả vào DB → trả về `UserPlan` |
| `PATCH` | `/:planId/days/:date/workouts/:workoutId` | Đánh dấu bài tập hoàn thành |
| `PATCH` | `/:planId/days/:date/meals/:mealId` | Đánh dấu bữa ăn đã ăn |
| `DELETE` | `/:planId` | Xoá kế hoạch |

### Progress — `/api/progress`

| Method | Path | Mô tả |
|---|---|---|
| `GET` | `/` | Lịch sử check-in (query: `from`, `to`) |
| `POST` | `/checkin` | Check-in ngày hôm nay (weight, mood, notes) |
| `GET` | `/summary` | Tổng hợp 30 ngày (calo, cân nặng, số buổi tập) |

### AI — `/api/ai`

| Method | Path | Mô tả |
|---|---|---|
| `POST` | `/chat` | Streaming SSE — gửi message tới Claude AI coach |

---

## Backend — Route Implementations

### `POST /api/plan/generate`

Node.js server làm **proxy** sang Python plan service:

```ts
// server/src/routes/my-plan.ts (generate handler)
import axios from 'axios'
import UserPlan from '../models/UserPlan'
import Workout  from '../models/Workout'
import Meal     from '../models/Meal'

router.post('/generate', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const PLAN_SERVICE = process.env.PLAN_SERVICE_URL ?? 'http://localhost:8000'

    // 1. Gọi Python service
    const { data } = await axios.post(`${PLAN_SERVICE}/generate`, req.body)

    // 2. Tính weekStart (thứ 2 tuần hiện tại)
    const now = new Date()
    const diff = now.getDay() === 0 ? -6 : 1 - now.getDay()
    const weekStart = new Date(now)
    weekStart.setDate(now.getDate() + diff)
    weekStart.setHours(0, 0, 0, 0)

    // 3. Lưu vào DB
    const plan = await UserPlan.findOneAndUpdate(
      { userId, weekStart },
      {
        userId, weekStart,
        planType:      data.workout_prediction.plan_type,
        planLabel:     data.workout_prediction.plan_type,
        confidence:    data.workout_prediction.confidence,
        targetCalories: data.health_metrics.target_calories,
        macro:         data.health_metrics.macro,
        isAIGenerated: true,
        days:          [], // map từ data.workout_plan.weekly_schedule nếu cần
      },
      { upsert: true, new: true }
    )

    res.json({ plan, raw: data })
  } catch (err) { next(err) }
})
```

### `POST /api/ai/chat` (SSE streaming)

```ts
// server/src/routes/ai.ts
import { anthropic } from '../lib/anthropic'

router.post('/chat', requireAuth, async (req, res, next) => {
  try {
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const stream = await anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: FITNESS_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: req.body.message }],
    })

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta')
        res.write(`data: ${JSON.stringify(chunk.delta)}\n\n`)
    }
    res.write('data: [DONE]\n\n')
    res.end()
  } catch (err) { next(err) }
})
```

---

## AI Plan Model (scikit-learn)

Trained Python model at `assets/workout_plan_model.joblib`.  
Served by `server/plan_service/app.py` (FastAPI, port **8000**).

### Input fields

| Field | Type | Values |
|---|---|---|
| age | int | 10–100 |
| gender | str | `male` / `female` |
| height_cm | float | cm |
| weight_kg | float | kg |
| activity_level | str | `sedentary` / `light` / `moderate` / `active` / `very_active` |
| workout_days_per_week | int | 1–7 |
| goal | str | `fat_loss` / `muscle_gain` / `maintain` / `endurance` |
| training_level | str | `beginner` / `intermediate` / `advanced` |
| favorite_exercises | str[] | e.g. `["push up", "squat", "plank"]` |
| favorite_ingredients | str[] | e.g. `["ức gà", "trứng", "khoai lang"]` |

### Predicted plan types

| plan_type | Description |
|---|---|
| `fat_loss_cardio_strength` | Cardio + strength alternating, 4 active days |
| `full_body` | Full-body 3×/week + light cardio |
| `upper_lower` | Upper/Lower split 4×/week |
| `balanced_fitness` | Mixed strength, cardio, mobility |

### Response structure

```json
{
  "user_input": { ... },
  "health_metrics": {
    "bmi": 25.95, "bmi_status": "overweight",
    "bmr": 1707.5, "tdee": 2646.62, "target_calories": 2246.62,
    "macro": { "protein_g": 150.0, "carb_g": 271.2, "fat_g": 62.4 }
  },
  "workout_prediction": {
    "plan_type": "fat_loss_cardio_strength", "confidence": 0.86,
    "top_3": [{ "plan_type": "...", "probability": 0.86 }, ...]
  },
  "workout_plan": {
    "plan_type": "fat_loss_cardio_strength",
    "workout_days_per_week": 4,
    "weekly_schedule": [
      {
        "day": "Day 1", "focus": "Strength toàn thân",
        "estimated_duration_min": 24, "estimated_calories_burn": 82,
        "exercises": [
          { "exercise_name": "push up", "muscle_group": "chest",
            "sets": 3, "reps": "12-15", "rest_seconds": 60, "note": "..." }
        ]
      }
    ]
  },
  "meal_plan": {
    "target_calories": 2246.62,
    "macro_target": { "protein_g": 150.0, "carb_g": 271.2, "fat_g": 62.4 },
    "weekly_meal_plan": [
      {
        "day": "Day 1",
        "meals": {
          "breakfast": [{ "food_name": "ức gà luộc", "serving_g": 170, "calories": 280.5,
                          "protein_g": 52.7, "carb_g": 0, "fat_g": 6.1, "fiber_g": 0 }],
          "lunch": [...], "dinner": [...], "snack": [...]
        },
        "total_calories": 2302.2, "total_protein_g": 210.7,
        "total_carb_g": 110.7, "total_fat_g": 110.9,
        "calorie_difference": 55.6, "calorie_diff_percent": 2.5
      }
    ]
  }
}
```

### Food dataset (`assets/cleaned_food_dataset.csv`)

136 Vietnamese foods. Key columns:

| Column | Description |
|---|---|
| food_name | Vietnamese food name |
| food_category | protein / carb / vegetable / fruit / fat / etc. |
| calories_100g | kcal per 100g |
| protein_100g | g per 100g |
| carb_100g | g per 100g |
| fat_100g | g per 100g |
| fiber_100g | g per 100g |
| suitable_meal | sáng / trưa / tối / phụ |
| goal_suitability | fat_loss / muscle_gain / maintain / all |

### Running the plan service

```bash
cd server/plan_service
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
# POST http://localhost:8000/generate
# GET  http://localhost:8000/health
```

### Mobile integration (My Plan tab)

- **`handleGenerate()`** in `app/(tabs)/my-plan.tsx` calls `POST ${API_URL}/generate`
- Response maps to `AIPlan` type: `health_metrics`, `workout_prediction`, `workout_plan`, `meal_plan`
- UI shows: health metrics bar (BMI pill, target calories, plan type + confidence %), stats row (workouts/time/calories), tabbed day list (Bài tập / Thực đơn), expandable day rows with exercise or meal details
- Empty state CTA ("Tạo kế hoạch AI") shown when no plan; "Tạo lại kế hoạch" outline button shown when plan exists

---

## AI Integration (Anthropic)

```ts
// server/src/lib/anthropic.ts
import Anthropic from '@anthropic-ai/sdk'

export const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export const FITNESS_SYSTEM_PROMPT = `Bạn là huấn luyện viên AI thể dục chuyên nghiệp.
Tạo kế hoạch tập luyện và dinh dưỡng cá nhân hóa dựa trên mục tiêu, cấp độ thể lực
và yêu cầu của người dùng. Khi tạo kế hoạch, trả lời bằng JSON có cấu trúc.
Hãy thúc đẩy, rõ ràng và dựa trên bằng chứng khoa học.`

export async function streamWorkoutPlan(req, res) {
  res.setHeader('Content-Type', 'text/event-stream')
  const stream = await anthropic.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    system: [{ type: 'text', text: FITNESS_SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: req.body.message }],
  })
  for await (const chunk of stream) {
    if (chunk.type === 'content_block_delta')
      res.write(`data: ${JSON.stringify(chunk.delta)}\n\n`)
  }
  res.end()
}
```

---

## Environment Variables

```env
# Expo App (.env)
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=
EXPO_PUBLIC_API_URL=http://localhost:3001
EXPO_PUBLIC_PLAN_SERVICE_URL=http://localhost:8000

# Server (server/.env)
ANTHROPIC_API_KEY=
CLERK_SECRET_KEY=
MONGODB_URI=mongodb+srv://...
PORT=3001
NODE_ENV=development
```

---

## Coding Conventions

- TypeScript strict mode
- Expo Router file-based navigation
- NativeWind v4 for styling — no `StyleSheet.create` unless dynamic values
- `colors.ts` — never hardcode hex in components
- API calls through `lib/api.ts` (auto-attaches Clerk Bearer token)
- Zustand for global state (selected day, user profile, cached plan)
- All AI responses streamed via SSE; use `useAIStream` hook
- Zod for validating API request bodies on server
- FlatLists with `snapToInterval` for horizontal card carousels
- Use `getItemLayout` on FlatLists with fixed-size items for performance

---

## Getting Started

```bash
# Mobile app
npx create-expo-app@latest FitnessApp --template blank-typescript
cd FitnessApp
npx expo install expo-router expo-secure-store expo-font expo-image
npm install @clerk/clerk-expo nativewind zustand axios lottie-react-native
npm install react-native-reanimated moti victory-native

# Server
mkdir server && cd server
npm install express mongoose @anthropic-ai/sdk @clerk/clerk-sdk-node zod cors dotenv
npm install -D typescript ts-node @types/express @types/node nodemon
```

---

## EAS Build Config (`eas.json`)

```json
{
  "cli": { "version": ">= 10.0.0" },
  "build": {
    "development": { "developmentClient": true, "distribution": "internal" },
    "preview": { "distribution": "internal" },
    "production": {}
  },
  "submit": { "production": {} }
}
```
