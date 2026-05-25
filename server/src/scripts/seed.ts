import 'dotenv/config'
import path from 'path'
import fs from 'fs'
import { connectDB } from '../lib/mongodb'
import Food from '../models/Food'
import Exercise from '../models/Exercise'

// ── CSV parser (handles quoted fields containing commas) ──────────────────────
function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

function parseCSV(content: string): Record<string, string>[] {
  const lines = content.replace(/\r/g, '').trim().split('\n')
  const headers = parseCSVLine(lines[0])
  return lines.slice(1)
    .filter(l => l.trim())
    .map(line => {
      const values = parseCSVLine(line)
      const row: Record<string, string> = {}
      headers.forEach((h, i) => { row[h.trim()] = values[i] ?? '' })
      return row
    })
}

function splitList(s: string): string[] {
  return s ? s.split(',').map(v => v.trim()).filter(Boolean) : []
}

// ── Seed Foods ────────────────────────────────────────────────────────────────
async function seedFoods() {
  const csvPath = path.join(__dirname, '../../../assets/cleaned_food_dataset.csv')
  const content = fs.readFileSync(csvPath, 'utf-8')
  const rows = parseCSV(content)

  // Map suitable_meal column → array (most rows have a single value)
  const docs = rows.map(r => ({
    name:             r.food_name,
    category:         r.food_category ?? '',
    calories_100g:    parseFloat(r.calories_100g) || 0,
    protein_100g:     parseFloat(r.protein_100g)  || 0,
    carb_100g:        parseFloat(r.carb_100g)      || 0,
    fat_100g:         parseFloat(r.fat_100g)       || 0,
    fiber_100g:       parseFloat(r.fiber_100g)     || 0,
    suitable_meal:    splitList(r.suitable_meal),
    goal_suitability: splitList(r.goal_suitability),
    ingredients:      r.nguyen_lieu ?? '',
    recipe:           '',
    image_url:        '',
    notes:            r.ghi_chu ?? '',
    name_norm:        r.food_name_norm ?? '',
  }))

  await Food.deleteMany({})
  const result = await Food.insertMany(docs)
  console.log(`✅ Foods: ${result.length} documents inserted`)
}

// ── Seed Exercises ────────────────────────────────────────────────────────────
async function seedExercises() {
  const csvPath = path.join(__dirname, '../../../assets/exercise_dataset_vi.csv')
  const content = fs.readFileSync(csvPath, 'utf-8')
  const rows = parseCSV(content)

  const docs = rows.map(r => ({
    exercise_id:           r.exercise_id,
    name:                  r.exercise_name,
    name_vi:               r.exercise_name_vi ?? '',
    location:              splitList(r.exercise_location),
    muscle_group:          r.muscle_group ?? '',
    equipment:             r.equipment ?? '',
    difficulty:            (r.difficulty as 'beginner' | 'intermediate' | 'advanced') ?? 'beginner',
    calories_burn_per_min: parseFloat(r.calories_burn_per_min) || 0,
    suitable_goals:        splitList(r.suitable_goals),
    suitable_level:        splitList(r.suitable_level),
    movement_type:         r.movement_type ?? '',
    alternatives:          splitList(r.alternatives),
    image_url:             '',
  }))

  await Exercise.deleteMany({})
  const result = await Exercise.insertMany(docs)
  console.log(`✅ Exercises: ${result.length} documents inserted`)
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  try {
    await connectDB()
    await seedFoods()
    await seedExercises()
    console.log('🎉 Seed completed successfully')
    process.exit(0)
  } catch (err) {
    console.error('❌ Seed failed:', err)
    process.exit(1)
  }
}

main()
