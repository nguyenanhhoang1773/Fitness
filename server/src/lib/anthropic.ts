import Anthropic from '@anthropic-ai/sdk'

export const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? '' })

export const FITNESS_SYSTEM_PROMPT = `Bạn là huấn luyện viên AI thể dục chuyên nghiệp.
Tạo kế hoạch tập luyện và dinh dưỡng cá nhân hóa dựa trên mục tiêu, cấp độ thể lực
và yêu cầu của người dùng. Khi tạo kế hoạch, trả lời bằng JSON có cấu trúc.
Hãy thúc đẩy, rõ ràng và dựa trên bằng chứng khoa học.`
