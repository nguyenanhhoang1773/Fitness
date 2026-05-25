import { Schema, model, Document } from 'mongoose'

export interface IFood extends Document {
  name: string
  category: string
  calories_100g: number
  protein_100g: number
  carb_100g: number
  fat_100g: number
  fiber_100g: number
  suitable_meal: string[]
  goal_suitability: string[]
  ingredients: string
  recipe: string
  image_url: string
  notes: string
  name_norm: string
}

const FoodSchema = new Schema<IFood>({
  name:            { type: String, required: true },
  category:        { type: String, default: '' },
  calories_100g:   { type: Number, default: 0 },
  protein_100g:    { type: Number, default: 0 },
  carb_100g:       { type: Number, default: 0 },
  fat_100g:        { type: Number, default: 0 },
  fiber_100g:      { type: Number, default: 0 },
  suitable_meal:   [{ type: String }],
  goal_suitability:[{ type: String }],
  ingredients:     { type: String, default: '' },
  recipe:          { type: String, default: '' },
  image_url:       { type: String, default: '' },
  notes:           { type: String, default: '' },
  name_norm:       { type: String, default: '' },
}, { timestamps: true })

FoodSchema.index({ category: 1 })
FoodSchema.index({ suitable_meal: 1 })
FoodSchema.index({ goal_suitability: 1 })
FoodSchema.index({ name_norm: 1 })

export default model<IFood>('Food', FoodSchema)
