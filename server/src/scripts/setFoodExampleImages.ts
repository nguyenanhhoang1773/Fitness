import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../lib/mongodb'
import Food from '../models/Food'

const EXAMPLE_FOOD_IMAGE_URL = 'https://res.cloudinary.com/demo/image/upload/samples/food/spices.jpg'
const shouldOverwrite = process.argv.includes('--overwrite')
const shouldConfirmDemo = process.argv.includes('--confirm-demo')

if (!shouldConfirmDemo) {
  console.error(
    'This script writes the same demo image to foods. Re-run with --confirm-demo if that is intentional.',
  )
  process.exit(1)
}

async function main() {
  await connectDB()

  const missingFilter = {
    $or: [
      { image_url: { $exists: false } },
      { image_url: null },
      { image_url: '' },
    ],
  }

  const total = await Food.countDocuments()
  const updateFilter = shouldOverwrite ? {} : missingFilter
  const missingBefore = await Food.countDocuments(missingFilter)
  const result = await Food.updateMany(updateFilter, {
    $set: { image_url: EXAMPLE_FOOD_IMAGE_URL },
  })
  const missingAfter = await Food.countDocuments(missingFilter)

  console.log(`Foods total: ${total}`)
  console.log(`Overwrite all: ${shouldOverwrite ? 'yes' : 'no'}`)
  console.log(`Missing image_url before: ${missingBefore}`)
  console.log(`Modified: ${result.modifiedCount}`)
  console.log(`Missing image_url after: ${missingAfter}`)
  console.log(`Example URL: ${EXAMPLE_FOOD_IMAGE_URL}`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
