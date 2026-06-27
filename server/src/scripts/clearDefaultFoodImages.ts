import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../lib/mongodb'
import Food from '../models/Food'

const DEFAULT_FOOD_IMAGE_RE =
  /res\.cloudinary\.com\/demo\/image\/upload\/.*\/samples\/food\/spices\.jpg/i

async function main() {
  await connectDB()

  const foods = await Food.find({
    image_url: { $regex: DEFAULT_FOOD_IMAGE_RE },
  }).select('_id name image_url')

  if (!foods.length) {
    console.log('No default food image URLs found.')
    return
  }

  const result = await Food.updateMany(
    { image_url: { $regex: DEFAULT_FOOD_IMAGE_RE } },
    { $set: { image_url: '' } },
  )

  console.log(`Cleared default image_url from ${result.modifiedCount} food(s).`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
