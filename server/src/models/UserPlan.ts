import { Schema, model, Document, Types } from 'mongoose'

interface IScheduledWorkout {
  workoutId: Types.ObjectId
  scheduledTime?: string
  completed: boolean
  completedAt?: Date
}

interface IScheduledMeal {
  mealId: Types.ObjectId
  scheduledTime?: string
  eaten: boolean
  eatenAt?: Date
}

interface IDay {
  date: Date
  workouts: IScheduledWorkout[]
  meals: IScheduledMeal[]
  note?: string
}

export interface IUserPlan extends Document {
  userId: string
  weekStart: Date
  planType?: string
  planLabel?: string
  confidence?: number
  targetCalories?: number
  macro?: { proteinG?: number; carbG?: number; fatG?: number }
  days: IDay[]
  isAIGenerated: boolean
}

const ScheduledWorkoutSchema = new Schema<IScheduledWorkout>({
  workoutId:     { type: Schema.Types.ObjectId, ref: 'Workout', required: true },
  scheduledTime: String,
  completed:     { type: Boolean, default: false },
  completedAt:   Date,
}, { _id: false })

const ScheduledMealSchema = new Schema<IScheduledMeal>({
  mealId:        { type: Schema.Types.ObjectId, ref: 'Meal', required: true },
  scheduledTime: String,
  eaten:         { type: Boolean, default: false },
  eatenAt:       Date,
}, { _id: false })

const DaySchema = new Schema<IDay>({
  date:     { type: Date, required: true },
  workouts: [ScheduledWorkoutSchema],
  meals:    [ScheduledMealSchema],
  note:     String,
}, { _id: false })

const UserPlanSchema = new Schema<IUserPlan>({
  userId:         { type: String, required: true },
  weekStart:      { type: Date, required: true },
  planType:       String,
  planLabel:      String,
  confidence:     Number,
  targetCalories: Number,
  macro: {
    proteinG: Number,
    carbG:    Number,
    fatG:     Number,
  },
  days:          [DaySchema],
  isAIGenerated: { type: Boolean, default: false },
}, { timestamps: true })

UserPlanSchema.index({ userId: 1, weekStart: -1 })
UserPlanSchema.index({ userId: 1 })

export default model<IUserPlan>('UserPlan', UserPlanSchema)
