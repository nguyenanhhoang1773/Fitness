import { Schema, model, Document } from 'mongoose'

interface IDayCompletion extends Document {
  userId: string
  date: string          // 'YYYY-MM-DD'
  completedExerciseIds: string[]
}

const DayCompletionSchema = new Schema<IDayCompletion>({
  userId:               { type: String, required: true },
  date:                 { type: String, required: true },
  completedExerciseIds: [{ type: String }],
}, { timestamps: true })

DayCompletionSchema.index({ userId: 1, date: 1 }, { unique: true })

export default model<IDayCompletion>('DayCompletion', DayCompletionSchema)
