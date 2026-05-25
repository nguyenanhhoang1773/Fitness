/**
 * Enrichment script — thêm image_url + recipe/instructions cho Food và Exercise.
 *
 * Images   : Pexels API   (PEXELS_API_KEY trong server/.env)
 * Text     : Sinh nội bộ  (không cần Claude API)
 *
 * npm run enrich             — enrich tất cả
 * npm run enrich:foods       — chỉ food
 * npm run enrich:exs         — chỉ exercise
 * npm run enrich:reset       — xoá hết và làm lại
 */

import 'dotenv/config'
import axios from 'axios'
import { connectDB } from '../lib/mongodb'
import Food from '../models/Food'
import Exercise from '../models/Exercise'

// ── Config ────────────────────────────────────────────────────────────────────
const PEXELS_KEY   = process.env.PEXELS_API_KEY ?? ''
const DELAY_MS     = 700

const args       = process.argv.slice(2)
const ONLY_FOODS = args.includes('--foods')
const ONLY_EXS   = args.includes('--exs')
const RESET      = args.includes('--reset')

if (!PEXELS_KEY) {
  console.error('❌  PEXELS_API_KEY chưa được thiết lập trong server/.env')
  process.exit(1)
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

function bar(done: number, total: number, label: string) {
  const pct    = Math.floor((done / total) * 100)
  const filled = Math.floor(pct / 5)
  const b      = '█'.repeat(filled) + '░'.repeat(20 - filled)
  process.stdout.write(`\r  [${b}] ${pct}%  ${done}/${total}  ${label.slice(0, 28).padEnd(28)}`)
}

// ── Pexels ────────────────────────────────────────────────────────────────────
async function fetchImage(query: string): Promise<string> {
  try {
    const { data } = await axios.get('https://api.pexels.com/v1/search', {
      headers: { Authorization: PEXELS_KEY },
      params:  { query, per_page: 5, orientation: 'landscape' },
      timeout: 10_000,
    })
    return data.photos?.[0]?.src?.large ?? data.photos?.[0]?.src?.medium ?? ''
  } catch (e: any) {
    console.warn(`\n  ⚠ Pexels "${query}": ${e?.response?.status ?? e.message}`)
    return ''
  }
}

// ── Pexels query maps ─────────────────────────────────────────────────────────
const FOOD_IMG: Record<string, string> = {
  'pho bo tai':           'pho vietnamese beef noodle soup bowl',
  'pho ga':               'pho chicken vietnamese noodle soup',
  'pho xao':              'stir fried pho noodles beef',
  'com tam':              'com tam vietnamese broken rice plate',
  'com suon nuong':       'Vietnamese grilled pork ribs rice plate',
  'com ga xe':            'Vietnamese shredded chicken rice',
  'com chien trung':      'Vietnamese egg fried rice',
  'com rang dua bo':      'Vietnamese beef fried rice with pickled vegetables',
  'com gao lut':          'brown rice healthy meal',
  'hu tieu nam vang':     'hu tieu noodle soup Vietnamese',
  'hu tieu kho':          'dry noodle bowl Vietnamese',
  'hu tieu muc':          'squid noodle soup Vietnamese',
  'banh cuon cao bang':   'banh cuon steamed rice roll Vietnam',
  'bun thit nuong':       'bun thit nuong Vietnamese grilled pork vermicelli',
  'bun bo tai':           'Vietnamese beef noodle soup bowl',
  'bun cha ha noi':       'bun cha Hanoi grilled pork vermicelli',
  'bun mam nem':          'Vietnamese noodle dish fermented sauce',
  'bun man':              'Vietnamese noodle soup',
  'bun rieu':             'bun rieu Vietnamese crab tomato soup',
  'bun mang vit':         'Vietnamese duck noodle soup',
  'bun hen':              'Vietnamese clam noodle bowl',
  'bun long xao nghe':    'Vietnamese offal stir fry noodle',
  'bun gao lut':          'brown rice noodle healthy',
  'bun dau mam tom':      'bun dau mam tom Vietnamese dish',
  'banh canh':            'banh canh thick noodle soup Vietnam',
  'banh xeo':             'banh xeo Vietnamese sizzling crepe',
  'banh uot':             'banh uot steamed rice paper Vietnam',
  'banh mi thit cha':     'banh mi Vietnamese baguette sandwich',
  'banh mi trung':        'Vietnamese egg banh mi sandwich',
  'banh bao nhan thit':   'banh bao steamed bun pork',
  'banh pancake yen mach':'oat pancake healthy breakfast',
  'heo quay':             'Vietnamese roasted pork crispy skin',
  'ga nuong com lam':     'Vietnamese grilled chicken bamboo sticky rice',
  'nem chua':             'nem chua Vietnamese fermented pork',
  'goi ca trich':         'Vietnamese fish salad',
  'nom tai heo':          'Vietnamese pig ear salad',
  'goi cuon tom thit':    'goi cuon fresh spring rolls shrimp',
  'hamburger':            'hamburger beef patty meal',
  'cao lau':              'cao lau Hoi An noodle dish',
  'my quang':             'mi quang Vietnamese noodle dish turmeric',
  'chao vit':             'Vietnamese duck rice porridge',
  'chao bo':              'Vietnamese beef rice porridge',
  'chao ech':             'Vietnamese frog rice porridge',
  'mien ga':              'Vietnamese glass noodle chicken soup',
  'lau bo nam':           'Vietnamese beef mushroom hot pot',
  'trung vit lon':        'trung vit lon Vietnamese balut egg',
  'xoi man':              'xoi man Vietnamese savory sticky rice',
  'xoi gac':              'xoi gac Vietnamese red sticky rice',
  'sinh to':              'Vietnamese fresh fruit smoothie',
  'nuoc ep tao':          'fresh apple juice glass',
  'nuoc ep cam':          'fresh orange juice glass',
  'nuoc ep dua hau':      'fresh watermelon juice',
  'nuoc rau ma':          'Vietnamese pennywort green drink',
  'nuoc ca rot':          'fresh carrot juice',
  'tra trai cay':         'fruit tea iced drink',
  'sua bap':              'Vietnamese corn milk drink',
  'sua dau':              'Vietnamese soy milk',
  'sua bo':               'fresh cow milk glass',
  'sua hat':              'nut milk almond cashew',
  'sua chua yen mach':    'yogurt oat granola breakfast',
  'sua chua hy lap':      'Greek yogurt bowl',
  'sua tuoi khong duong': 'fresh milk glass healthy',
  'nuoc sam bo luong':    'Vietnamese herbal cooling drink',
  'whey protein':         'whey protein shake fitness gym',
  'canh cua':             'Vietnamese crab vegetable soup',
  'canh chua ca loc':     'Vietnamese sour fish soup tamarind',
  'canh chua':            'Vietnamese sour tamarind soup',
  'canh rau ma':          'Vietnamese vegetable soup',
  'canh rau den':         'Vietnamese green vegetable soup',
  'canh mong toi':        'Vietnamese malabar spinach soup',
  'canh rau ngot':        'Vietnamese sweet leaf soup',
  'canh bi do':           'Vietnamese pumpkin soup',
  'canh xu hao':          'Vietnamese kohlrabi soup',
  'canh bap cai':         'Vietnamese cabbage soup',
  'canh cai xanh':        'Vietnamese green vegetable soup',
  'canh kho qua nhoi thit':'bitter melon stuffed pork soup',
  'muc hap':              'steamed squid Vietnamese seafood',
  'muc xao hanh tay':     'stir fried squid onion',
  'tom rim mam':          'Vietnamese caramelized shrimp fish sauce',
  'tom hap':              'steamed fresh shrimp',
  'ca ro phi chien':      'fried tilapia fish Vietnamese',
  'ca thu sot ca thua':   'mackerel tomato sauce Vietnamese',
  'cang ghe rang me':     'crab tamarind stir fry Vietnamese',
  'ech xao sa ot':        'stir fried frog lemongrass chili',
  'ca loc kho to':        'braised snakehead fish clay pot',
  'luon xao sa':          'eel lemongrass stir fry Vietnamese',
  'ga xao sa':            'lemongrass chicken stir fry',
  'ca dieu hong sot ca':  'red tilapia tomato sauce',
  'ca basa kho':          'basa fish braised clay pot',
  'ca hoi ap chao':       'pan seared salmon fillet healthy',
  'goi cuon':             'Vietnamese fresh spring rolls',
  'bo xao hanh tay':      'beef onion stir fry Vietnamese',
  'bo xao nam':           'beef mushroom stir fry',
  'bo tai':               'Vietnamese rare beef salad',
  'thit kho to':          'Vietnamese pork belly braised clay pot',
  'trung kho to':         'Vietnamese braised egg clay pot',
  'rau muong xao toi':    'stir fried water spinach garlic',
  'rau cai xao':          'stir fried Chinese cabbage garlic',
  'rau lang xao toi':     'sweet potato leaves stir fry garlic',
  'rau lang luoc':        'boiled sweet potato leaves',
  'dau bap luoc':         'boiled okra vegetable',
  'dau ve xao':           'stir fried green beans',
  'su su xao':            'stir fried chayote carrot',
  'nam dui ga xao rau cu': 'stir fried king oyster mushroom vegetables',
  'salad cau vong':       'rainbow salad colorful vegetables',
  'salad trung':          'egg salad fresh vegetables',
  'salad tron ca chua':   'tomato salad dressing',
  'salad rau cai mam':    'sprouts salad healthy',
  'xu hao hap':           'steamed kohlrabi vegetable',
  'bap cai hap':          'steamed cabbage healthy',
  'dau leo':              'fresh cucumber sliced',
  'yen mach':             'oatmeal breakfast bowl healthy',
  'dau hu sot ca chua':   'tofu tomato sauce Vietnamese',
  'uc ga luoc':           'boiled chicken breast healthy protein',
  'bong cai xanh hap':    'steamed broccoli healthy green',
  'trung ga luoc':        'boiled eggs breakfast healthy',
  'khoai lang luoc':      'boiled sweet potato',
  'bo':                   'avocado sliced fresh',
  'dua':                  'coconut fresh young',
  'dua leo':              'fresh cucumber',
  'trai dua':             'fresh pineapple sliced',
  'dua hau':              'fresh watermelon sliced',
  'tao do':               'red apple fresh fruit',
  'tao xanh':             'green apple fresh',
  'xoai':                 'fresh mango sliced',
  'chuoi':                'banana fresh fruit',
  'oi':                   'guava fresh fruit',
  'cam':                  'fresh orange fruit',
  'buoi':                 'pomelo grapefruit fresh',
  'kiwi':                 'kiwi fruit sliced',
  'nho':                  'fresh grapes cluster',
  'dau tay':              'fresh strawberries',
  'chanh day':            'passion fruit',
  'man ha noi':           'plum fresh fruit',
  'roi':                  'tropical fruit fresh',
  'pho mai cheddar':      'cheddar cheese block',
  'hat dieu':             'cashew nuts roasted',
  'banh tao nuong':       'baked apple pastry',
}

const EX_IMG: Record<string, string> = {
  push:         'push up exercise workout chest',
  pull:         'pull up lat pulldown back exercise gym',
  squat:        'squat leg exercise workout gym',
  hinge:        'deadlift romanian deadlift hip hinge',
  lunge:        'lunge leg exercise workout',
  core:         'plank core exercise ab workout',
  cardio:       'cardio workout exercise jumping running',
  isolation:    'dumbbell isolation exercise bicep curl',
  cardio_core:  'mountain climber core cardio exercise',
  cardio_strength: 'burpee full body workout',
  mobility:     'stretching yoga flexibility exercise',
  recovery:     'foam rolling muscle recovery',
  isometric:    'wall sit isometric exercise legs',
  hinge_cardio: 'kettlebell swing workout',
}

function exImageQuery(ex: { name: string; movement_type: string; muscle_group: string }): string {
  const base = EX_IMG[ex.movement_type] ?? `${ex.name} exercise workout`
  return base
}

// ── Local recipe generator ────────────────────────────────────────────────────
function detectMethod(name: string): string {
  const n = name.toLowerCase()
  if (n.includes('xào'))   return 'xao'
  if (n.includes('hấp'))   return 'hap'
  if (n.includes('luộc'))  return 'luoc'
  if (n.includes('kho'))   return 'kho'
  if (n.includes('chiên')) return 'chien'
  if (n.includes('nướng')) return 'nuong'
  if (n.includes('rang'))  return 'rang'
  if (n.includes('rim'))   return 'rim'
  if (n.includes('áp chảo')) return 'ap_chao'
  if (n.includes('canh'))  return 'canh'
  if (n.includes('lẩu'))   return 'lau'
  if (n.includes('gỏi'))   return 'goi'
  if (n.includes('salad')) return 'salad'
  if (n.includes('phở'))   return 'pho'
  if (n.includes('bún') || n.includes('bun')) return 'bun'
  if (n.includes('hủ tiếu') || n.includes('miến') || n.includes('mì')) return 'noodle'
  if (n.includes('cháo'))  return 'chao'
  if (n.includes('cơm'))   return 'com'
  if (n.includes('bánh mì')) return 'banh_mi'
  if (n.includes('bánh'))  return 'banh'
  if (n.includes('xôi'))   return 'xoi'
  return 'other'
}

function formatIngredients(raw: string): string {
  if (!raw) return '• Nguyên liệu chính: xem ghi chú\n• Gia vị vừa đủ'
  return raw.split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, 7)
    .map(s => `• ${s}`)
    .join('\n')
}

const RECIPE_TIPS: Record<string, string> = {
  xao:     'Xào lửa lớn, đảo nhanh tay để giữ độ giòn và màu sắc đẹp.',
  hap:     'Hấp lửa vừa, không mở nắp giữa chừng để giữ nhiệt đều.',
  luoc:    'Thêm chút muối và gừng vào nước luộc để tăng hương vị.',
  kho:     'Kho lửa nhỏ, đảo nhẹ vài lần để gia vị thấm đều.',
  chien:   'Chiên dầu nóng già, lật một lần để vàng đều hai mặt.',
  nuong:   'Ướp ít nhất 30 phút để thấm gia vị, nướng lửa vừa.',
  rang:    'Rang không dầu hoặc ít dầu, lửa vừa, đảo liên tục.',
  rim:     'Rim lửa nhỏ đến khi nước cạn, thêm ít đường cho bóng.',
  ap_chao: 'Chảo thật nóng trước khi cho thực phẩm vào để không bị dính.',
  canh:    'Hầm xương trước 30 phút để có nước dùng ngọt tự nhiên.',
  pho:     'Nước dùng ngon là yếu tố quyết định, hầm xương 3-4 tiếng.',
  bun:     'Bún tươi ngon nhất khi chần qua nước sôi trước khi dùng.',
  noodle:  'Sợi nấu vừa chín tới, không để mềm quá sẽ mất độ dai.',
  chao:    'Khuấy đều trong lúc nấu để cháo không bị vón cục.',
  com:     'Cơm nóng dẻo khi dùng ngay sau khi nấu chín.',
  salad:   'Trộn sốt trước khi ăn để rau vẫn giòn tươi.',
  goi:     'Nước mắm chua ngọt pha đúng tỉ lệ là bí quyết của gỏi ngon.',
  xoi:     'Ngâm gạo nếp qua đêm để hạt nếp nở đều, mềm dẻo.',
  banh:    'Bột cần được ủ đủ thời gian để bánh nở đều.',
  banh_mi: 'Bánh mì nướng sơ trước khi kẹp để vỏ giòn hơn.',
  lau:     'Chuẩn bị nước dùng từ trước, thêm nguyên liệu khi đã sôi.',
  other:   'Nêm nếm vừa miệng, thưởng thức khi còn nóng.',
}

const RECIPE_STEPS: Record<string, string> = {
  xao: `1. Rửa sạch và sơ chế nguyên liệu, thái miếng vừa ăn.
2. Phi thơm tỏi (và hành nếu có) với dầu ăn trên lửa vừa-lớn.
3. Cho nguyên liệu chính vào xào nhanh tay trên lửa lớn 3–5 phút.
4. Nêm gia vị: nước mắm, muối, tiêu, chút đường cho vừa ăn.
5. Trình bày ra đĩa, ăn nóng cùng cơm.`,

  hap: `1. Làm sạch và sơ chế nguyên liệu.
2. Ướp nhẹ với gừng, muối, ít tiêu khoảng 10 phút.
3. Chuẩn bị xửng hấp, nước sôi mạnh.
4. Hấp nguyên liệu từ 10–20 phút tùy loại đến khi chín mềm.
5. Dùng kèm nước chấm gừng hoặc nước mắm pha loãng.`,

  luoc: `1. Rửa sạch nguyên liệu, để ráo.
2. Đun sôi nước, thêm muối và gừng tươi.
3. Cho nguyên liệu vào luộc đến khi chín (rau 2–3 phút, thịt 15–20 phút).
4. Vớt ra, để ráo, xếp ra đĩa.
5. Dùng kèm nước chấm hoặc muối tiêu chanh.`,

  kho: `1. Sơ chế và ướp nguyên liệu với nước mắm, đường, tiêu, tỏi 15 phút.
2. Phi thơm hành tỏi với ít dầu.
3. Cho nguyên liệu vào kho sơ trên lửa vừa đến khi săn lại.
4. Thêm nước dừa hoặc nước lọc, kho lửa nhỏ 20–30 phút.
5. Nêm lại, kho đến khi nước sệt, dùng với cơm trắng.`,

  chien: `1. Sơ chế nguyên liệu, lau khô hoặc tẩm ướp gia vị.
2. Đun dầu ăn đến khoảng 170–180°C (thử bằng đũa).
3. Chiên nguyên liệu cho đến vàng đều hai mặt.
4. Vớt ra giấy thấm dầu.
5. Dùng nóng kèm nước chấm chua ngọt.`,

  nuong: `1. Sơ chế và ướp nguyên liệu với sả, tỏi, nước mắm, mật ong ít nhất 30 phút.
2. Bật bếp nướng hoặc than hoa, làm nóng trước.
3. Nướng trên lửa vừa, lật đều hai mặt, phết ướt trong khi nướng.
4. Nướng đến khi có màu vàng nâu hấp dẫn (15–25 phút tùy loại).
5. Dùng kèm rau sống, bún hoặc cơm, nước chấm.`,

  rang: `1. Sơ chế nguyên liệu.
2. Pha sốt: me, tỏi, đường, nước mắm hoặc gia vị theo công thức.
3. Phi thơm tỏi và gia vị trong chảo khô.
4. Cho nguyên liệu vào rang cùng sốt trên lửa vừa, đảo đều.
5. Rang đến khi gia vị thấm đều và hơi khô mặt. Dùng nóng.`,

  rim: `1. Ướp nguyên liệu với nước mắm, đường, tỏi, tiêu 15 phút.
2. Cho vào chảo không dầu, đun lửa vừa.
3. Khi nguyên liệu bắt đầu sôi, hạ lửa nhỏ.
4. Rim đến khi nước cạn hết, sóng sánh bóng đẹp.
5. Rắc tiêu, hành lá lên trên. Dùng nóng với cơm.`,

  ap_chao: `1. Ướp nguyên liệu với muối, tiêu, tỏi, chanh 15–20 phút.
2. Lau khô bề mặt bằng giấy.
3. Đun chảo thật nóng rồi mới cho dầu vào.
4. Đặt nguyên liệu vào chảo, không di chuyển 3–4 phút để tạo lớp vàng.
5. Lật lại, áp chảo thêm 2–3 phút. Dùng kèm salad hoặc cơm.`,

  canh: `1. Ninh xương hoặc tôm khô để lấy nước dùng ngọt (30 phút).
2. Sơ chế rau củ, thái khúc vừa ăn.
3. Đun sôi nước dùng, cho nguyên liệu chính vào trước.
4. Cho rau vào sau khi thịt/tôm đã chín, đun thêm 3–5 phút.
5. Nêm muối, bột nêm, hạt tiêu. Dùng nóng trong bữa ăn.`,

  pho: `1. Hầm xương bò với gừng nướng, hành nướng, hoa hồi, quế 3–4 tiếng.
2. Lọc lấy nước dùng trong, nêm muối, đường phèn vừa miệng.
3. Trần bánh phở trong nước sôi, cho vào tô.
4. Xếp thịt bò/gà lên trên bánh phở.
5. Chan nước dùng sôi, thêm hành lá, tiêu, dùng kèm rau thơm.`,

  bun: `1. Chuẩn bị nước dùng: ninh xương hoặc nước sốt đặc trưng.
2. Chuẩn bị nguyên liệu ăn kèm: thịt/tôm, rau sống, đồ chua.
3. Trần bún tươi qua nước sôi, xếp vào tô.
4. Xếp các topping lên trên bún.
5. Chan nước dùng sôi, thêm rau thơm, nước mắm chua ngọt.`,

  noodle: `1. Nấu nước dùng theo công thức (xương, tôm hoặc gà).
2. Trần sợi nấu qua nước sôi đến khi vừa chín.
3. Xếp sợi vào tô, thêm các topping (thịt, tôm, rau giá).
4. Chan nước dùng nóng.
5. Thêm hành lá, tiêu, ăn kèm tương ớt.`,

  chao: `1. Vo gạo, cho vào nồi cùng nước dùng tỉ lệ 1:8.
2. Nấu sôi rồi hạ lửa nhỏ, khuấy đều tay.
3. Chuẩn bị nhân: thịt/cá/ếch thái nhỏ, ướp gia vị.
4. Cho nhân vào cháo khi cháo đã sệt, khuấy đều.
5. Nêm muối, nước mắm. Dùng với hành lá, tiêu, gừng.`,

  com: `1. Vo gạo, nấu cơm chín dẻo.
2. Chuẩn bị topping: thịt/cá nướng/chiên/kho theo công thức riêng.
3. Chuẩn bị đồ ăn kèm: đồ chua, rau sống, dưa leo.
4. Xếp cơm ra đĩa, bày các topping xung quanh.
5. Dùng kèm nước mắm pha chua ngọt.`,

  salad: `1. Rửa sạch rau củ, để ráo.
2. Thái mỏng hoặc cắt miếng vừa ăn.
3. Pha sốt: dầu olive/giấm/nước mắm + chanh + đường + tỏi.
4. Trộn đều rau củ với sốt.
5. Dùng ngay để giữ độ tươi giòn.`,

  goi: `1. Sơ chế nguyên liệu: luộc/trộn thịt/cá, thái sợi rau.
2. Pha nước mắm chua ngọt: nước mắm + đường + chanh + tỏi + ớt.
3. Trộn đều nguyên liệu với phần gia vị khô (đậu phộng, vừng).
4. Chan nước mắm chua ngọt vừa ăn.
5. Trang trí đậu phộng, rau thơm. Dùng ngay.`,

  xoi: `1. Ngâm gạo nếp 4–6 tiếng hoặc qua đêm.
2. Vớt ra để ráo, trộn với nguyên liệu màu (gấc, lá cẩm...) nếu có.
3. Hấp xôi 25–30 phút đến khi nếp mềm dẻo.
4. Trong khi hấp, chuẩn bị topping: chà bông, lạp xưởng, trứng cút.
5. Xôi chín, xếp ra bát, thêm topping và mỡ hành.`,

  banh: `1. Pha bột theo công thức, nhào kỹ hoặc khuấy đều.
2. Để bột nghỉ/lên men 15–30 phút (tùy loại bánh).
3. Tạo hình nhân (nếu có) và gói/đổ khuôn.
4. Hấp hoặc nướng theo nhiệt độ phù hợp.
5. Để nguội bớt trước khi thưởng thức.`,

  banh_mi: `1. Nướng bánh mì trong lò 5 phút ở 180°C cho vỏ giòn.
2. Phết pate/sốt mayonnaise vào bên trong bánh.
3. Xếp thịt nguội/chả lụa/trứng vào.
4. Thêm đồ chua, dưa leo thái mỏng, rau thơm.
5. Thêm tương ớt hoặc tương hoisin theo khẩu vị.`,

  lau: `1. Nấu nước dùng lẩu theo công thức, nêm gia vị vừa ăn.
2. Chuẩn bị các loại rau, nấm, đậu hũ, xếp ra đĩa riêng.
3. Chuẩn bị thịt/hải sản thái mỏng vừa ăn.
4. Đun sôi nước lẩu, nhúng nguyên liệu theo thứ tự chín chậm trước.
5. Dùng kèm bún/mì, nước chấm, rau sống.`,

  other: `1. Sơ chế và chuẩn bị nguyên liệu sạch sẽ.
2. Ướp gia vị cơ bản: muối, tiêu, nước mắm vừa ăn.
3. Chế biến theo phương pháp phù hợp với nguyên liệu.
4. Nêm nếm lại cho vừa khẩu vị.
5. Trình bày ra đĩa, dùng ngay khi còn nóng.`,
}

function generateRecipeLocal(food: { name: string; ingredients: string; category: string }): string {
  const method = detectMethod(food.name)
  const steps  = RECIPE_STEPS[method] ?? RECIPE_STEPS.other
  const tip    = RECIPE_TIPS[method]  ?? RECIPE_TIPS.other

  if (food.category === 'drink') {
    return `**Nguyên liệu (1 khẩu phần):**
${formatIngredients(food.ingredients)}
• Đá lạnh, đường hoặc mật ong (tùy khẩu vị)

**Cách làm:**
1. Rửa sạch nguyên liệu, gọt vỏ nếu cần.
2. Cho vào máy xay hoặc ép lấy nước.
3. Thêm đá lạnh, điều chỉnh độ ngọt.
4. Lọc qua rây nếu muốn mịn hơn.
5. Rót ra ly, dùng ngay.

**Mẹo:** Không thêm đường nếu muốn giữ nguyên hương vị tự nhiên.`
  }

  if (food.category === 'dessert') {
    return `**Nguyên liệu (1 khẩu phần):**
${formatIngredients(food.ingredients)}

**Cách thưởng thức:**
1. Chọn nguyên liệu tươi, chín đều.
2. Rửa sạch, để ráo nước.
3. Cắt hoặc bày ra đĩa trình bày đẹp.
4. Có thể kết hợp với sữa chua, mật ong hoặc ít muối ớt.
5. Dùng ngay sau khi chuẩn bị.

**Mẹo:** Để lạnh trước 30 phút cho thêm sảng khoái.`
  }

  return `**Nguyên liệu (1 khẩu phần):**
${formatIngredients(food.ingredients)}

**Cách làm:**
${steps}

**Mẹo:** ${tip}`
}

// ── Local exercise instructions generator ────────────────────────────────────
const EQUIP_VI: Record<string, string> = {
  bodyweight: 'tự trọng lượng cơ thể',
  dumbbell:   'tạ đơn',
  barbell:    'tạ đòn',
  machine:    'máy tập',
  cable:      'cáp (cable)',
  cardio_machine: 'máy cardio',
  none:       'không cần dụng cụ',
  resistance_band: 'dây kháng lực',
}

const MUSCLE_VI: Record<string, string> = {
  chest:     'ngực',
  back:      'lưng',
  shoulders: 'vai',
  arms:      'tay (nhị đầu/tam đầu)',
  legs:      'chân (đùi trước/sau)',
  glutes:    'mông',
  core:      'cơ trung tâm (bụng & lưng dưới)',
  cardio:    'tim phổi',
  full_body: 'toàn thân',
  mobility:  'linh hoạt khớp',
}

const INSTRUCTIONS_BY_TYPE: Record<string, (ex: { name_vi: string; muscle_group: string; equipment: string; difficulty: string }) => string> = {
  push: (ex) => `**Tư thế ban đầu:**
Nằm hoặc đứng thẳng, giữ cốt lõi vững chắc. Tay cầm ${EQUIP_VI[ex.equipment] ?? ex.equipment} hoặc chống đỡ theo tư thế bài tập.

**Các bước thực hiện:**
1. Hít một hơi sâu, siết chặt cơ bụng và mông để ổn định cột sống.
2. Hạ người xuống có kiểm soát trong 2–3 giây đến khi cơ ngực/vai giãn hoàn toàn.
3. Tạm dừng 0.5 giây ở vị trí thấp nhất.
4. Thở ra, đẩy lên mạnh mẽ về vị trí xuất phát.
5. Lặp lại, giữ nhịp thở đều: thở ra khi ép lên, hít vào khi hạ xuống.

**Lưu ý kỹ thuật:**
• Không khoá khuỷu tay ở điểm đỉnh — giữ nhẹ để bảo vệ khớp.
• Lưng thẳng, tránh ưỡn ngực quá mức hoặc cúi gập lưng.`,

  pull: (ex) => `**Tư thế ban đầu:**
Nắm thanh/dây/tay cầm rộng bằng vai trở lên. Cánh tay duỗi thẳng, vai mở rộng.

**Các bước thực hiện:**
1. Hít vào, siết chặt cơ lưng (cơ lưng rộng).
2. Kéo khuỷu tay xuống và ra sau, tưởng tượng bẻ cong thanh hoặc kéo khuỷu về phía túi quần.
3. Kéo đến khi thanh chạm ngực hoặc khuỷu tay tạo góc 90°.
4. Giữ 1 giây ở vị trí co tối đa, siết cơ lưng.
5. Thở ra, hạ chậm về vị trí xuất phát trong 2–3 giây.

**Lưu ý kỹ thuật:**
• Không dùng lực đà — chuyển động phải do cơ lưng chủ động.
• Giữ vai không bị nhún lên, hạ vai xuống trước khi kéo.`,

  squat: (ex) => `**Tư thế ban đầu:**
Đứng thẳng, chân rộng bằng vai hoặc hơn, ngón chân chỉ hơi hướng ra ngoài. ${ex.equipment !== 'bodyweight' ? `Cầm ${EQUIP_VI[ex.equipment] ?? ex.equipment} ở vị trí phù hợp.` : ''}

**Các bước thực hiện:**
1. Hít một hơi sâu, siết cơ bụng, ngực thẳng.
2. Đẩy hông ra sau và xuống — như ngồi vào ghế.
3. Hạ người đến khi đùi song song với sàn (hoặc sâu hơn nếu đủ linh hoạt).
4. Gối theo hướng ngón chân, không để gối đổ vào trong.
5. Đẩy gót chân xuống sàn, đứng lên mạnh mẽ. Thở ra khi đứng lên.

**Lưu ý kỹ thuật:**
• Gót chân không được nhấc lên — tập mở hông nếu bị như vậy.
• Lưng thẳng suốt chuyển động, không cúi gập.`,

  lunge: (ex) => `**Tư thế ban đầu:**
Đứng thẳng, chân chụm lại, cơ bụng được siết chặt. ${ex.equipment !== 'bodyweight' ? `Cầm ${EQUIP_VI[ex.equipment] ?? ex.equipment} hai bên.` : 'Tay thả tự nhiên hai bên.'}

**Các bước thực hiện:**
1. Bước chân trước ra hoặc ra sau (tùy biến thể), khoảng cách một bước lớn.
2. Hít vào, hạ hông xuống thẳng — gối sau gần chạm sàn (cách ~2 cm).
3. Giữ thân trên thẳng đứng, không nghiêng người.
4. Đẩy mạnh qua gót chân trước để trở về vị trí xuất phát.
5. Đổi chân. Lặp lại đều hai bên.

**Lưu ý kỹ thuật:**
• Gối trước không vượt quá ngón chân để giảm áp lực khớp gối.
• Cơ bụng siết liên tục để giữ thăng bằng.`,

  hinge: (ex) => `**Tư thế ban đầu:**
Đứng thẳng, chân rộng bằng vai. ${ex.equipment !== 'bodyweight' ? `Cầm ${EQUIP_VI[ex.equipment] ?? ex.equipment} trước người hoặc theo tư thế bài tập.` : ''}

**Các bước thực hiện:**
1. Hít sâu, tạo áp lực bụng (bracing), vai kéo ra sau và xuống.
2. Đẩy hông ra sau — gập người tại khớp háng (không gập lưng).
3. Hạ xuống đến khi cảm thấy căng cơ gân kheo/mông (lưng luôn thẳng).
4. Siết mông và đẩy hông về phía trước để đứng thẳng lại.
5. Thở ra khi đứng lên. Không dùng lưng để kéo lên.

**Lưu ý kỹ thuật:**
• Đây là chuyển động HÁng, không phải lưng — cột sống phải thẳng suốt.
• Thanh tạ hoặc vật nặng phải luôn sát người nhất có thể.`,

  core: (ex) => `**Tư thế ban đầu:**
${ex.name_vi.toLowerCase().includes('plank') ? 'Chống tay hoặc khuỷu tay trên sàn, cơ thể thành đường thẳng từ đầu đến gót.' : 'Nằm ngửa hoặc ngồi, lưng áp sàn hoặc thẳng.'}

**Các bước thực hiện:**
1. Siết chặt cơ bụng và mông — không nín thở, thở nhẹ bình thường.
2. ${ex.name_vi.toLowerCase().includes('plank') ? 'Giữ tư thế, hông không chạm xuống cũng không nhô lên.' : 'Thực hiện chuyển động có kiểm soát, hít vào khi chuẩn bị, thở ra khi gắng sức.'}
3. Tập trung vào cảm giác cơ bụng đang co — không dùng cổ hay vai.
4. Giữ đúng form trong suốt bài (không gian lận tốc độ).
5. ${ex.name_vi.toLowerCase().includes('plank') ? 'Tăng dần thời gian giữ khi đã quen.' : 'Hạ về từ từ, không thả rơi tự do.'}

**Lưu ý kỹ thuật:**
• Không nín thở — thở đều sẽ giúp duy trì được lâu hơn.
• Cổ thư giãn, không kéo cổ về phía trước.`,

  cardio: (ex) => `**Tư thế ban đầu:**
Đứng thẳng, hai tay thả tự nhiên bên người. Giày thể thao đúng cỡ để bảo vệ khớp.

**Các bước thực hiện:**
1. Khởi động nhẹ 2–3 phút với tốc độ chậm để làm ấm cơ thể.
2. Thực hiện ở cường độ vừa — có thể nói được vài từ nhưng không thoải mái hoàn toàn.
3. Duy trì tư thế tốt: thân thẳng, nhìn về phía trước, vai thư giãn.
4. Điều tiết hơi thở đều: hít 2 nhịp, thở ra 2 nhịp.
5. Kết thúc bằng 3–5 phút đi bộ chậm để hạ nhịp tim dần.

**Lưu ý kỹ thuật:**
• Theo dõi nhịp tim: vùng đốt mỡ tốt nhất là 60–70% nhịp tim tối đa.
• Uống nước trước, trong và sau khi tập.`,

  isolation: (ex) => `**Tư thế ban đầu:**
Ngồi hoặc đứng ổn định. Cầm ${EQUIP_VI[ex.equipment] ?? ex.equipment}, vai thư giãn, cơ bụng nhẹ nhàng được siết.

**Các bước thực hiện:**
1. Cố định phần còn lại của cơ thể — chỉ di chuyển khớp của nhóm cơ đang tập.
2. Hít vào ở vị trí bắt đầu.
3. Thực hiện chuyển động có kiểm soát trong 2 giây, siết cơ ở điểm co tối đa.
4. Giữ 1 giây ở đỉnh, cảm nhận cơ đang co.
5. Hạ về chậm rãi trong 2–3 giây (giai đoạn lệch tâm cũng quan trọng).

**Lưu ý kỹ thuật:**
• Trọng lượng vừa phải — quá nặng sẽ mất kiểm soát kỹ thuật.
• Không dùng lực đà để tạo chuyển động.`,

  mobility: (ex) => `**Tư thế ban đầu:**
Đứng hoặc ngồi thoải mái. Mặc đồ rộng rãi để không cản trở chuyển động.

**Các bước thực hiện:**
1. Bắt đầu bằng vài hơi thở sâu, thư giãn toàn thân.
2. Di chuyển từ từ vào vị trí căng giãn — không cố ép đến mức đau.
3. Giữ mỗi tư thế 20–30 giây, thở đều và thư giãn vào căng giãn.
4. Chú ý đến các điểm căng — hít vào để chuẩn bị, thở ra để đi sâu hơn.
5. Chuyển sang bên kia hoặc tư thế tiếp theo, lặp lại 2–3 lần mỗi bên.

**Lưu ý kỹ thuật:**
• Không bao giờ căng đến mức đau nhói — cảm giác căng tức là bình thường.
• Tập khi cơ đã ấm (sau tập hoặc sau tắm nóng) sẽ hiệu quả hơn.`,

  recovery: () => `**Tư thế ban đầu:**
Chuẩn bị con lăn bọt (foam roller) hoặc bóng massage. Nằm hoặc ngồi thoải mái trên sàn.

**Các bước thực hiện:**
1. Đặt bộ phận cơ thể cần hồi phục lên con lăn.
2. Dùng trọng lượng cơ thể để tạo áp lực vừa phải lên cơ.
3. Lăn chậm rãi dọc theo cơ (không lăn qua khớp), tốc độ 1 cm/giây.
4. Khi gặp điểm đau/căng, dừng lại và giữ 20–30 giây cho đến khi cơ thư giãn.
5. Lặp lại 2–3 lần mỗi nhóm cơ.

**Lưu ý kỹ thuật:**
• Không lăn trực tiếp lên khớp xương hay vùng bị chấn thương.
• Mức đau có thể chịu được là 6/10 — nếu đau hơn, giảm áp lực.`,

  isometric: (ex) => `**Tư thế ban đầu:**
Vào tư thế theo bài tập ${ex.name_vi.toLowerCase()}, cơ thể ổn định và cân bằng.

**Các bước thực hiện:**
1. Vào tư thế cần giữ — đảm bảo đúng góc độ khớp.
2. Siết chặt toàn bộ cơ liên quan — cảm nhận lực căng trong cơ.
3. Thở đều và liên tục — KHÔNG nín thở khi giữ tư thế.
4. Bắt đầu với 20–30 giây, tăng dần đến 60 giây khi đã quen.
5. Thư giãn từ từ sau khi hết thời gian, không thả đột ngột.

**Lưu ý kỹ thuật:**
• Nín thở làm tăng huyết áp nguy hiểm — thở bình thường là bắt buộc.
• Đúng góc độ khớp quan trọng hơn thời gian giữ.`,

  cardio_core: (ex) => `**Tư thế ban đầu:**
Vào tư thế plank hoặc phù hợp với bài ${ex.name_vi.toLowerCase()}, thân thẳng, cơ bụng siết.

**Các bước thực hiện:**
1. Siết cơ bụng và mông trước khi bắt đầu chuyển động.
2. Thực hiện chuyển động ở tốc độ kiểm soát — không phải nhanh nhất có thể.
3. Duy trì tư thế thân trên ổn định trong khi phần dưới di chuyển.
4. Thở đều: thở ra khi gắng sức nhất.
5. Thực hiện theo set/thời gian, nghỉ bằng ½ thời gian tập.

**Lưu ý kỹ thuật:**
• Hông không được chạm sàn hoặc nhô lên — giữ thẳng là ưu tiên.
• Nếu mất form, dừng ngay và nghỉ hơn là tiếp tục sai tư thế.`,

  cardio_strength: (ex) => `**Tư thế ban đầu:**
Đứng thẳng, chân rộng bằng vai, sẵn sàng cho bài ${ex.name_vi.toLowerCase()}.

**Các bước thực hiện:**
1. Thực hiện giai đoạn sức mạnh đầu tiên với tư thế chắc chắn.
2. Chuyển ngay sang giai đoạn cardio — nhanh nhưng vẫn kiểm soát.
3. Hít vào trước khi gắng sức lớn nhất, thở ra khi phóng người lên/đẩy.
4. Đáp đất nhẹ nhàng bằng mũi chân trước khi hạ gót — bảo vệ khớp gối.
5. Duy trì nhịp độ ổn định suốt set, không cố sprint ở đầu rồi dừng giữa chừng.

**Lưu ý kỹ thuật:**
• Khởi động kỹ trước bài tập cường độ cao này.
• Người mới nên làm phiên bản nhẹ hơn trước khi thử đầy đủ.`,

  hinge_cardio: (ex) => `**Tư thế ban đầu:**
Đứng chân rộng hơn vai một chút. ${ex.equipment !== 'none' ? `Cầm ${EQUIP_VI[ex.equipment] ?? ex.equipment} bằng hai tay.` : ''}

**Các bước thực hiện:**
1. Gập nhẹ gối, đẩy hông ra sau và hạ xuống (như deadlift) trong khi hít vào.
2. Khi đến điểm thấp nhất, bùng phát lực từ hông đẩy về phía trước-lên.
3. Dùng lực hông (không phải lưng) để tạo ra momentum đưa vật nặng/cánh tay lên cao.
4. Để vật nặng/cánh tay tự trở về kéo hông ra sau cho lần lặp tiếp theo.
5. Duy trì nhịp điệu liên tục: hip-hinge → bùng phát → hấp thụ → lặp lại.

**Lưu ý kỹ thuật:**
• Lực đến từ HÁng, không từ lưng hay vai.
• Cột sống trung lập (thẳng) suốt chuyển động.`,
}

function generateInstructionsLocal(ex: {
  name: string; name_vi: string; muscle_group: string
  equipment: string; difficulty: string; movement_type: string
}): string {
  const fn = INSTRUCTIONS_BY_TYPE[ex.movement_type] ?? INSTRUCTIONS_BY_TYPE.isolation
  const muscleVi   = MUSCLE_VI[ex.muscle_group]   ?? ex.muscle_group
  const equipVi    = EQUIP_VI[ex.equipment]         ?? ex.equipment
  const diffVi     = { beginner: 'Cơ bản', intermediate: 'Trung cấp', advanced: 'Nâng cao' }[ex.difficulty] ?? ex.difficulty

  return `*Nhóm cơ: ${muscleVi} · Dụng cụ: ${equipVi} · Cấp độ: ${diffVi}*\n\n${fn(ex)}`
}

// ── Enrich Foods ──────────────────────────────────────────────────────────────
async function enrichFoods() {
  if (RESET) {
    await Food.updateMany({}, { $set: { image_url: '', recipe: '' } })
    console.log('  🗑  Reset foods done')
  }

  const foods = await Food.find({ $or: [{ image_url: '' }, { recipe: '' }] }).lean()
  if (!foods.length) { console.log('\n  ✅ Foods already enriched'); return }

  console.log(`\n🍜  Enriching ${foods.length} food(s)...\n`)
  let ok = 0, skip = 0

  for (let i = 0; i < foods.length; i++) {
    const f = foods[i]
    bar(i, foods.length, f.name)

    const updates: Record<string, string> = {}

    if (!f.image_url) {
      const q = FOOD_IMG[f.name_norm ?? ''] ?? `${(f.name_norm ?? f.name).replace(/_/g, ' ')} vietnamese food`
      const url = await fetchImage(q)
      if (url) updates.image_url = url
      await sleep(DELAY_MS)
    }

    if (!f.recipe) {
      updates.recipe = generateRecipeLocal({ name: f.name, ingredients: f.ingredients, category: f.category })
    }

    if (Object.keys(updates).length) {
      await Food.updateOne({ _id: f._id }, { $set: updates })
      ok++
    } else {
      skip++
    }
  }

  bar(foods.length, foods.length, 'done ✓')
  console.log(`\n  ✅ Foods: ${ok} updated, ${skip} skipped\n`)
}

// ── Enrich Exercises ──────────────────────────────────────────────────────────
async function enrichExercises() {
  if (RESET) {
    await Exercise.updateMany({}, { $set: { image_url: '', instructions: '' } })
    console.log('  🗑  Reset exercises done')
  }

  const exercises = await Exercise.find({ $or: [{ image_url: '' }, { instructions: '' }] }).lean()
  if (!exercises.length) { console.log('\n  ✅ Exercises already enriched'); return }

  console.log(`\n🏋  Enriching ${exercises.length} exercise(s)...\n`)
  let ok = 0, skip = 0

  for (let i = 0; i < exercises.length; i++) {
    const ex = exercises[i]
    bar(i, exercises.length, ex.name_vi || ex.name)

    const updates: Record<string, string> = {}

    if (!ex.image_url) {
      const q = exImageQuery(ex)
      const url = await fetchImage(q)
      if (url) updates.image_url = url
      await sleep(DELAY_MS)
    }

    if (!ex.instructions) {
      updates.instructions = generateInstructionsLocal(ex)
    }

    if (Object.keys(updates).length) {
      await Exercise.updateOne({ _id: ex._id }, { $set: updates })
      ok++
    } else {
      skip++
    }
  }

  bar(exercises.length, exercises.length, 'done ✓')
  console.log(`\n  ✅ Exercises: ${ok} updated, ${skip} skipped\n`)
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  try {
    await connectDB()
    if (!ONLY_EXS)   await enrichFoods()
    if (!ONLY_FOODS) await enrichExercises()
    console.log('🎉 Enrichment hoàn tất!')
    process.exit(0)
  } catch (err) {
    console.error('\n❌ Lỗi:', err)
    process.exit(1)
  }
}

main()
