import { Schema, model } from 'mongoose'

const SavedAIPlanSchema = new Schema({
  userId:   { type: String, required: true, index: true },
  planData: { type: Schema.Types.Mixed, required: true },
}, { timestamps: true })

export default model('SavedAIPlan', SavedAIPlanSchema)
