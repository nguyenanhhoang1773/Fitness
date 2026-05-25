import { Schema, model, Document } from 'mongoose'

export interface IProgress extends Document {
  userId: string
  date: Date
  weight?: number
  caloriesEaten?: number
  caloriesBurned?: number
  workoutsCompleted?: number
  mealsFollowed?: number
  notes?: string
  mood?: number
}

const ProgressSchema = new Schema<IProgress>({
  userId:             { type: String, required: true },
  date:               { type: Date, required: true },
  weight:             Number,
  caloriesEaten:      Number,
  caloriesBurned:     Number,
  workoutsCompleted:  Number,
  mealsFollowed:      Number,
  notes:              String,
  mood:               { type: Number, min: 1, max: 5 },
}, { timestamps: true })

ProgressSchema.index({ userId: 1, date: -1 })
ProgressSchema.index({ userId: 1 })

export default model<IProgress>('Progress', ProgressSchema)
