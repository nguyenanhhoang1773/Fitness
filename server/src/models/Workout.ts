import { Schema, model, Document } from 'mongoose'

interface IExercise {
  name: string
  muscleGroup?: string
  sets?: number
  reps?: string
  restSeconds?: number
  durationMin?: number
  note?: string
}

export interface IWorkout extends Document {
  name: string
  description?: string
  category: 'yoga' | 'strength' | 'cardio' | 'balance'
  difficulty: 'light' | 'medium' | 'hard'
  durationMin?: number
  caloriesBurn?: number
  exercises: IExercise[]
  thumbnailUrl?: string
  isAIGenerated: boolean
  createdBy?: string
}

const ExerciseSchema = new Schema<IExercise>({
  name:        { type: String, required: true },
  muscleGroup: String,
  sets:        Number,
  reps:        String,
  restSeconds: Number,
  durationMin: Number,
  note:        String,
}, { _id: false })

const WorkoutSchema = new Schema<IWorkout>({
  name:          { type: String, required: true },
  description:   String,
  category:      { type: String, enum: ['yoga', 'strength', 'cardio', 'balance'], required: true },
  difficulty:    { type: String, enum: ['light', 'medium', 'hard'], required: true },
  durationMin:   Number,
  caloriesBurn:  Number,
  exercises:     [ExerciseSchema],
  thumbnailUrl:  String,
  isAIGenerated: { type: Boolean, default: false },
  createdBy:     String,
}, { timestamps: true })

WorkoutSchema.index({ category: 1, difficulty: 1 })
WorkoutSchema.index({ isAIGenerated: 1 })

export default model<IWorkout>('Workout', WorkoutSchema)
