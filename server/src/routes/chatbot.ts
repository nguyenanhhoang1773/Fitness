import { Router } from 'express'
import OpenAI from 'openai'

const router = Router()

// ─── Knowledge base ───────────────────────────────────────────────────────────
// Each chunk covers a distinct topic so embeddings stay focused

const KNOWLEDGE_CHUNKS = [
  {
    id: 'overview',
    text: 'FitnessApp là ứng dụng thể dục AI trên Expo React Native. Cung cấp kế hoạch tập luyện và thực đơn dinh dưỡng cá nhân hóa bằng AI. Xác thực qua Clerk. Backend Node.js Express cổng 3001. Python FastAPI plan service cổng 8000. Database MongoDB.',
  },
  {
    id: 'tabs',
    text: 'Ứng dụng có 4 tab: Trang chủ (Home) xem lịch tập và thực đơn theo ngày. Thư viện (Library) xem danh sách bài tập và thực đơn mẫu. Kế hoạch (My Plan) tạo và xem kế hoạch AI 7 ngày. Hồ sơ (Profile) thông tin cá nhân.',
  },
  {
    id: 'ai_plan',
    text: 'Tạo kế hoạch AI: nhập tuổi, giới tính, chiều cao, cân nặng, mức hoạt động, số buổi tập/tuần, mục tiêu, trình độ, địa điểm tập. Hệ thống tính BMI, BMR, TDEE, target calories. Tạo lịch 7 ngày gồm bài tập và thực đơn cá nhân hóa. Mục tiêu: giảm cân, tăng cân, tăng cơ giảm mỡ, duy trì.',
  },
  {
    id: 'nutrition_basics',
    text: 'Dinh dưỡng cơ bản: Protein 4 kcal/g, Carbs 4 kcal/g, Fat 9 kcal/g. BMR là lượng calo cơ thể cần khi nghỉ ngơi. TDEE là lượng calo tiêu thụ thực tế mỗi ngày kể cả hoạt động. Giảm cân: deficit 400 kcal so với TDEE. Tăng cân: surplus 350 kcal so với TDEE.',
  },
  {
    id: 'macro_targets',
    text: 'Phân bổ macro: Protein 25–35% tổng calo, Carbs 40–50%, Fat 20–30%. Ví dụ người 70kg mục tiêu giảm cân: Protein ~150g (600 kcal), Carbs ~200g (800 kcal), Fat ~60g (540 kcal) = ~1940 kcal/ngày. Protein giúp giữ cơ khi giảm cân.',
  },
  {
    id: 'workout_tips',
    text: 'Lưu ý tập luyện: Khởi động 5–10 phút trước mỗi buổi. Nghỉ 60–90 giây giữa các set. Không tập cùng nhóm cơ 2 ngày liên tiếp. Uống 2–3 lít nước mỗi ngày. Ngủ đủ 7–9 tiếng để cơ phục hồi. Tăng dần trọng lượng (progressive overload) mỗi tuần.',
  },
  {
    id: 'muscle_groups',
    text: 'Các nhóm cơ chính: Ngực (chest) - đẩy tạ ngực, hít đất. Lưng (back) - kéo tạ, pull-up. Vai (shoulders) - ép vai, đẩy vai. Tay (bicep/tricep) - curl, extension. Chân (legs/glutes) - squat, deadlift, lunge. Core (bụng) - plank, crunch. Cardio - chạy bộ, đạp xe, nhảy.',
  },
  {
    id: 'meal_timing',
    text: 'Thời gian ăn uống: Bữa sáng (Sáng) 7:00 - cần đủ protein và carbs để có năng lượng. Bữa trưa (Trưa) 12:00 - bữa lớn nhất trong ngày. Bữa tối (Tối) 19:00 - ưu tiên protein và rau, hạn chế carbs. Trước tập 1–2 tiếng: carbs phức hợp + protein. Sau tập 30–60 phút: protein + carbs đơn giản.',
  },
  {
    id: 'db_user',
    text: 'Database User: lưu clerkId, tên, email, ảnh đại diện, địa điểm. Thông tin cơ thể: cân nặng ban đầu/hiện tại/mục tiêu (kg), chiều cao (cm), tuổi, giới tính. Thể lực: mức hoạt động (sedentary/light/moderate/active/very_active), trình độ (beginner/intermediate/advanced), mục tiêu (fat_loss/muscle_gain/maintain/endurance), calo mục tiêu ngày.',
  },
  {
    id: 'db_workout',
    text: 'Database Workout: lưu tên bài tập, mô tả, nhóm (yoga/strength/cardio/balance), độ khó (light/medium/hard), thời gian (phút), calo đốt, danh sách động tác (tên cơ bắp sets reps thời nghỉ). Có thể do AI tạo hoặc admin nhập.',
  },
  {
    id: 'db_meal',
    text: 'Database Meal: lưu tên bữa ăn, loại (breakfast/lunch/dinner/snack), tổng calo protein carb fat, danh sách thực phẩm (tên khẩu phần calo protein carb fat fiber). Có thể do AI tạo hoặc admin nhập.',
  },
  {
    id: 'db_userplan',
    text: 'Database UserPlan: lưu kế hoạch tuần của user gồm userId, weekStart (thứ 2 đầu tuần), loại kế hoạch, calo mục tiêu, macro mục tiêu. Mỗi ngày có danh sách bài tập đã lên lịch và bữa ăn đã lên lịch, ghi chú.',
  },
  {
    id: 'db_progress',
    text: 'Database Progress: lưu lịch sử check-in hàng ngày gồm userId, ngày, cân nặng hôm đó, calo đã ăn, calo đã đốt, số buổi tập hoàn thành, số bữa đã tuân thủ, tâm trạng (1–5), ghi chú.',
  },
  {
    id: 'api_endpoints',
    text: 'API endpoints: POST /api/users tạo tài khoản, GET/PATCH /api/users/me profile. GET /api/workouts danh sách bài tập (filter: category, difficulty). GET /api/foods danh sách thực phẩm. POST /api/plan/generate tạo kế hoạch AI. POST /api/progress/checkin check-in hàng ngày. GET /api/progress/summary tổng hợp 30 ngày.',
  },
  {
    id: 'food_library',
    text: 'Thư viện thực phẩm: 136 món ăn Việt Nam gồm protein (thịt gà, cá, trứng, đậu phụ), carbs (cơm, bánh mì, khoai lang, bún), rau củ (rau muống, cải xanh, cà chua), trái cây, nước uống, tráng miệng. Mỗi món có giá trị dinh dưỡng per 100g.',
  },
  {
    id: 'exercise_library',
    text: 'Thư viện bài tập: nhiều bài tập cho phòng tập và ở nhà, phân loại theo nhóm cơ và trình độ. Filter theo địa điểm (Ở nhà / Phòng tập) và trình độ (beginner/intermediate/advanced). Mỗi bài có tên tiếng Việt, nhóm cơ, calo đốt/phút, loại thiết bị.',
  },
  {
    id: 'weight_loss_guide',
    text: 'Hướng dẫn giảm cân: tạo deficit calo 300–500 kcal/ngày so với TDEE. Kết hợp cardio 3–4 lần/tuần và strength training 2–3 lần/tuần. Ăn đủ protein (1.6–2g/kg cân nặng) để giữ cơ. Giảm cân an toàn 0.5–1kg/tuần. Không bỏ bữa sáng, hạn chế đường và đồ chiên rán.',
  },
  {
    id: 'muscle_gain_guide',
    text: 'Hướng dẫn tăng cơ: ăn surplus calo 300–500 kcal/ngày. Protein 1.8–2.2g/kg cân nặng mỗi ngày. Tập strength training 4–5 lần/tuần, tập từng nhóm cơ 2 lần/tuần. Ngủ 8 tiếng để tiết hormone tăng trưởng. Bổ sung creatine có thể tăng hiệu quả.',
  },
  {
    id: 'beginner_guide',
    text: 'Dành cho người mới tập: bắt đầu với full-body workout 3 lần/tuần. Tập các bài cơ bản: squat, hít đất, plank, lunge, pull-up. Không cần tập quá dài, 30–45 phút là đủ. Ưu tiên form đúng hơn trọng lượng nặng. Nghỉ ít nhất 1 ngày giữa các buổi tập.',
  },
]

// ─── In-memory vector store ───────────────────────────────────────────────────

type EmbeddedChunk = { id: string; text: string; embedding: number[] }
let vectorStore: EmbeddedChunk[] = []
let storeReady = false

function cosine(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0
  for (let i = 0; i < a.length; i++) {
    dot  += a[i] * b[i]
    magA += a[i] * a[i]
    magB += b[i] * b[i]
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB) || 1)
}

async function ensureVectorStore(openai: OpenAI) {
  if (storeReady) return
  console.log('[chatbot] Embedding knowledge base...')
  try {
    const res = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: KNOWLEDGE_CHUNKS.map(c => c.text),
    })
    vectorStore = KNOWLEDGE_CHUNKS.map((chunk, i) => ({
      id:        chunk.id,
      text:      chunk.text,
      embedding: res.data[i].embedding,
    }))
    storeReady = true
    console.log(`[chatbot] Vector store ready: ${vectorStore.length} chunks`)
  } catch (err) {
    console.error('[chatbot] Failed to embed knowledge base:', err)
  }
}

async function retrieveContext(openai: OpenAI, query: string, topK = 3): Promise<string> {
  await ensureVectorStore(openai)
  if (vectorStore.length === 0) return ''

  const qRes = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: query,
  })
  const qVec = qRes.data[0].embedding

  const ranked = vectorStore
    .map(c => ({ text: c.text, score: cosine(qVec, c.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)

  return ranked.map(r => r.text).join('\n\n')
}

// ─── Route ────────────────────────────────────────────────────────────────────

router.post('/', async (req, res, next) => {
  try {
    const { message, history = [] } = req.body as {
      message: string
      history: Array<{ role: 'user' | 'assistant'; content: string }>
    }

    if (!message?.trim()) {
      return res.status(400).json({ error: 'message required' })
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

    const context = await retrieveContext(openai, message)

    const systemPrompt = `Bạn là AI Assistant của FitnessApp - ứng dụng thể dục thông minh.
Nhiệm vụ: giúp người dùng hiểu cách sử dụng app, giải đáp về tập luyện, dinh dưỡng và sức khỏe.
Trả lời bằng tiếng Việt, thân thiện, ngắn gọn (tối đa 3–4 đoạn). Dùng emoji phù hợp.
Nếu không biết, hãy thành thật nói không chắc thay vì bịa đặt.

Kiến thức hệ thống liên quan:
${context}`

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        ...history.slice(-8),
        { role: 'user', content: message },
      ],
      max_tokens: 512,
      temperature: 0.7,
    })

    res.json({ reply: completion.choices[0].message.content ?? 'Xin lỗi, có lỗi xảy ra.' })
  } catch (err: any) {
    next(err)
  }
})

export default router
