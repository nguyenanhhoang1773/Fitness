import { Schema, model, Document, Types } from 'mongoose'

export interface IUser extends Document {
  clerkId: string
  name: string
  email: string
  avatarUrl?: string
  location?: string
  startWeight?: number
  currentWeight?: number
  goalWeight?: number
  height?: number
  age?: number
  gender?: 'male' | 'female'
  dailyCalories?: number
  fitnessLevel: 'beginner' | 'intermediate' | 'advanced'
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
  goal: 'fat_loss' | 'muscle_gain' | 'maintain' | 'endurance'
  followers: Types.ObjectId[]
  following: Types.ObjectId[]
}

const UserSchema = new Schema<IUser>({
  clerkId:       { type: String, required: true, unique: true },
  name:          { type: String, required: true },
  email:         { type: String, required: true, unique: true },
  avatarUrl:     String,
  location:      String,
  startWeight:   Number,
  currentWeight: Number,
  goalWeight:    Number,
  height:        Number,
  age:           Number,
  gender:        { type: String, enum: ['male', 'female'] },
  dailyCalories: Number,
  fitnessLevel:  { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
  activityLevel: { type: String, enum: ['sedentary', 'light', 'moderate', 'active', 'very_active'], default: 'moderate' },
  goal:          { type: String, enum: ['fat_loss', 'muscle_gain', 'maintain', 'endurance'], default: 'maintain' },
  followers:     [{ type: Schema.Types.ObjectId, ref: 'User' }],
  following:     [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true })


export default model<IUser>('User', UserSchema)
