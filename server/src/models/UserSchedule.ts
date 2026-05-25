import { Schema, model, Document, Types } from 'mongoose'

export interface IScheduledExercise {
  exerciseId: Types.ObjectId
  scheduledTime: string
  completed: boolean
  completedAt?: Date
}

export interface IScheduledFood {
  foodId: Types.ObjectId
  mealType: string
  scheduledTime: string
  servingG: number
  eaten: boolean
  eatenAt?: Date
}

export interface IScheduleDay {
  date: Date
  dayLabel: string
  isRestDay: boolean
  exercises: IScheduledExercise[]
  foods: IScheduledFood[]
}

export interface IUserSchedule extends Document {
  userId: string
  weekStart: Date
  fitnessLevel: string
  location: string
  days: IScheduleDay[]
}

const ScheduledExerciseSchema = new Schema<IScheduledExercise>({
  exerciseId:    { type: Schema.Types.ObjectId, ref: 'Exercise', required: true },
  scheduledTime: { type: String, default: '07:00' },
  completed:     { type: Boolean, default: false },
  completedAt:   { type: Date },
}, { _id: false })

const ScheduledFoodSchema = new Schema<IScheduledFood>({
  foodId:        { type: Schema.Types.ObjectId, ref: 'Food', required: true },
  mealType:      { type: String, default: 'breakfast' },
  scheduledTime: { type: String, default: '07:00' },
  servingG:      { type: Number, default: 200 },
  eaten:         { type: Boolean, default: false },
  eatenAt:       { type: Date },
}, { _id: false })

const ScheduleDaySchema = new Schema<IScheduleDay>({
  date:      { type: Date, required: true },
  dayLabel:  { type: String, required: true },
  isRestDay: { type: Boolean, default: false },
  exercises: [ScheduledExerciseSchema],
  foods:     [ScheduledFoodSchema],
}, { _id: false })

const UserScheduleSchema = new Schema<IUserSchedule>({
  userId:       { type: String, required: true },
  weekStart:    { type: Date, required: true },
  fitnessLevel: { type: String, default: 'beginner' },
  location:     { type: String, default: 'Phòng tập' },
  days:         [ScheduleDaySchema],
}, { timestamps: true })

UserScheduleSchema.index({ userId: 1, weekStart: -1 })

export default model<IUserSchedule>('UserSchedule', UserScheduleSchema)
