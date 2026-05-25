import { Schema, model, Document } from 'mongoose'

export interface IExercise extends Document {
  exercise_id: string
  name: string
  name_vi: string
  location: string[]
  muscle_group: string
  equipment: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  calories_burn_per_min: number
  suitable_goals: string[]
  suitable_level: string[]
  movement_type: string
  alternatives: string[]
  instructions: string
  image_url: string
}

const ExerciseSchema = new Schema<IExercise>({
  exercise_id:           { type: String, required: true },
  name:                  { type: String, required: true },
  name_vi:               { type: String, default: '' },
  location:              [{ type: String }],
  muscle_group:          { type: String, default: '' },
  equipment:             { type: String, default: '' },
  difficulty:            { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
  calories_burn_per_min: { type: Number, default: 0 },
  suitable_goals:        [{ type: String }],
  suitable_level:        [{ type: String }],
  movement_type:         { type: String, default: '' },
  alternatives:          [{ type: String }],
  instructions:          { type: String, default: '' },
  image_url:             { type: String, default: '' },
}, { timestamps: true })

ExerciseSchema.index({ exercise_id: 1 })
ExerciseSchema.index({ muscle_group: 1 })
ExerciseSchema.index({ difficulty: 1 })
ExerciseSchema.index({ suitable_goals: 1 })
ExerciseSchema.index({ equipment: 1 })

export default model<IExercise>('Exercise', ExerciseSchema)
