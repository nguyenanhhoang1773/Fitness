import { Schema, model, Document } from 'mongoose'

interface IFoodItem {
  foodName: string
  servingG?: number
  calories?: number
  proteinG?: number
  carbG?: number
  fatG?: number
  fiberG?: number
}

export interface IMeal extends Document {
  name: string
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  totalCalories?: number
  totalProtein?: number
  totalCarb?: number
  totalFat?: number
  foods: IFoodItem[]
  thumbnailUrl?: string
  isAIGenerated: boolean
  createdBy?: string
}

const FoodItemSchema = new Schema<IFoodItem>({
  foodName: { type: String, required: true },
  servingG: Number,
  calories: Number,
  proteinG: Number,
  carbG:    Number,
  fatG:     Number,
  fiberG:   Number,
}, { _id: false })

const MealSchema = new Schema<IMeal>({
  name:          { type: String, required: true },
  type:          { type: String, enum: ['breakfast', 'lunch', 'dinner', 'snack'], required: true },
  totalCalories: Number,
  totalProtein:  Number,
  totalCarb:     Number,
  totalFat:      Number,
  foods:         [FoodItemSchema],
  thumbnailUrl:  String,
  isAIGenerated: { type: Boolean, default: false },
  createdBy:     String,
}, { timestamps: true })

MealSchema.index({ type: 1 })
MealSchema.index({ isAIGenerated: 1 })

export default model<IMeal>('Meal', MealSchema)
