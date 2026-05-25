from __future__ import annotations

import html
import zipfile
from pathlib import Path


OUT = Path("Chuong_3_Thiet_ke_va_phat_trien_san_pham_FitnessApp.docx")


def esc(text: str) -> str:
    return html.escape(text, quote=False)


def p(text: str = "", style: str | None = None) -> str:
    style_xml = f'<w:pStyle w:val="{style}"/>' if style else ""
    return (
        "<w:p>"
        f"<w:pPr>{style_xml}</w:pPr>"
        f"<w:r><w:t xml:space=\"preserve\">{esc(text)}</w:t></w:r>"
        "</w:p>"
    )


def bullet(text: str) -> str:
    return (
        "<w:p>"
        '<w:pPr><w:pStyle w:val="ListBullet"/></w:pPr>'
        f"<w:r><w:t xml:space=\"preserve\">{esc(text)}</w:t></w:r>"
        "</w:p>"
    )


def table(rows: list[list[str]]) -> str:
    xml = [
        "<w:tbl>",
        "<w:tblPr><w:tblW w:w=\"0\" w:type=\"auto\"/><w:tblBorders>"
        "<w:top w:val=\"single\" w:sz=\"4\"/><w:left w:val=\"single\" w:sz=\"4\"/>"
        "<w:bottom w:val=\"single\" w:sz=\"4\"/><w:right w:val=\"single\" w:sz=\"4\"/>"
        "<w:insideH w:val=\"single\" w:sz=\"4\"/><w:insideV w:val=\"single\" w:sz=\"4\"/>"
        "</w:tblBorders></w:tblPr>",
    ]
    for row in rows:
        xml.append("<w:tr>")
        for cell in row:
            xml.append(f"<w:tc><w:tcPr><w:tcW w:w=\"4500\" w:type=\"dxa\"/></w:tcPr>{p(cell)}</w:tc>")
        xml.append("</w:tr>")
    xml.append("</w:tbl>")
    return "".join(xml)


def code_block(text: str) -> str:
    paras = []
    for line in text.splitlines():
        paras.append(
            "<w:p>"
            '<w:pPr><w:shd w:fill="F2F2F2"/></w:pPr>'
            f"<w:r><w:rPr><w:rFonts w:ascii=\"Courier New\" w:hAnsi=\"Courier New\"/></w:rPr>"
            f"<w:t xml:space=\"preserve\">{esc(line)}</w:t></w:r></w:p>"
        )
    return "".join(paras)


content: list[str] = []

content += [
    p("CHƯƠNG 3. THIẾT KẾ VÀ PHÁT TRIỂN SẢN PHẨM", "Title"),
    p("3.1. Tổng quan sản phẩm", "Heading1"),
    p(
        "FitnessApp là ứng dụng di động hỗ trợ người dùng xây dựng lối sống lành mạnh "
        "thông qua hai nhóm chức năng chính: quản lý tập luyện và quản lý dinh dưỡng. "
        "Ứng dụng cho phép người dùng tạo kế hoạch tập luyện và thực đơn cá nhân hóa "
        "trong 7 ngày dựa trên tuổi, giới tính, chiều cao, cân nặng, mục tiêu thể hình, "
        "mức độ vận động, trình độ tập luyện và địa điểm tập luyện."
    ),
    p("Sản phẩm được phát triển theo hướng MVP, tập trung vào các giá trị cốt lõi:"),
    bullet("Cá nhân hóa kế hoạch tập luyện và ăn uống bằng AI."),
    bullet("Cung cấp thư viện bài tập và món ăn có thể tra cứu, lọc và xem chi tiết."),
    bullet("Theo dõi lịch tập, thực đơn theo từng ngày trong tuần."),
    bullet("Lưu kế hoạch AI của người dùng để sử dụng lại."),
    bullet("Hỗ trợ người dùng thông qua chatbot tư vấn thể hình và dinh dưỡng."),
    p(
        "FitnessApp hướng đến nhóm người dùng phổ thông, đặc biệt là người mới bắt đầu "
        "tập luyện, người có nhu cầu giảm cân, tăng cân, tăng cơ giảm mỡ hoặc duy trì vóc dáng."
    ),
    p("3.2. Kiến trúc hệ thống", "Heading1"),
    p("3.2.1. Mô hình kiến trúc tổng thể", "Heading2"),
    p(
        "FitnessApp được thiết kế theo kiến trúc nhiều lớp, kết hợp giữa ứng dụng di động, "
        "backend API, cơ sở dữ liệu và microservice AI. Các thành phần chính gồm:"
    ),
    bullet("Mobile Client: ứng dụng Expo React Native dùng để đăng nhập, tạo kế hoạch, xem lịch tập, thực đơn, thư viện và chatbot."),
    bullet("Backend API Server: Node.js, Express và TypeScript, xử lý API, xác thực, lưu dữ liệu và tích hợp AI."),
    bullet("Plan Generation Service: microservice Python FastAPI tạo kế hoạch tập luyện và thực đơn 7 ngày."),
    bullet("Database: MongoDB lưu người dùng, bài tập, món ăn, kế hoạch, tiến độ và trạng thái hoàn thành."),
    bullet("Authentication Provider: Clerk dùng để xác thực người dùng trên ứng dụng di động."),
    bullet("AI Chatbot Service: tích hợp OpenAI và Anthropic để hỗ trợ hỏi đáp về ứng dụng, tập luyện và dinh dưỡng."),
    p("3.2.2. Sơ đồ kiến trúc hệ thống", "Heading2"),
    code_block(
        "Người dùng\n"
        "   |\n"
        "   v\n"
        "Mobile App - Expo React Native\n"
        "   |\n"
        "   | REST API + JWT token\n"
        "   v\n"
        "Node.js Express API Server\n"
        "   |-----------------------------|\n"
        "   |                             |\n"
        "   v                             v\n"
        "MongoDB Database          Python FastAPI Plan Service\n"
        "   |                             |\n"
        "   |                             v\n"
        "   |                     ML models, joblib,\n"
        "   |                     food/exercise metadata\n"
        "   v\n"
        "OpenAI / Anthropic API\n"
        "Chatbot tư vấn"
    ),
    p("Luồng hoạt động chính của hệ thống:"),
    bullet("Người dùng đăng nhập bằng Clerk trên ứng dụng di động."),
    bullet("Ứng dụng gọi API đến backend Node.js kèm JWT token."),
    bullet("Backend kiểm tra token, lấy userId từ trường sub trong JWT."),
    bullet("Khi tạo kế hoạch AI, ứng dụng gửi dữ liệu đến FastAPI Plan Service."),
    bullet("Plan Service tính toán chỉ số sức khỏe và sinh kế hoạch 7 ngày."),
    bullet("Ứng dụng hiển thị kết quả và lưu kế hoạch vào MongoDB thông qua backend."),
]

content += [
    p("3.3. Thiết kế Backend API", "Heading1"),
    p(
        "Backend API được xây dựng bằng Express theo mô hình route-based. Mỗi nhóm chức năng "
        "được tách thành một route riêng, giúp hệ thống dễ mở rộng và bảo trì."
    ),
    table([
        ["Nhóm API", "Chức năng"],
        ["/api/users", "Quản lý thông tin người dùng"],
        ["/api/exercises", "Lấy danh sách và chi tiết bài tập"],
        ["/api/foods", "Lấy danh sách và chi tiết món ăn"],
        ["/api/schedule", "Tạo và quản lý lịch tập, thực đơn theo tuần"],
        ["/api/ai-plan", "Lưu và lấy kế hoạch AI gần nhất"],
        ["/api/completions", "Lưu trạng thái hoàn thành bài tập theo ngày"],
        ["/api/progress", "Quản lý tiến độ người dùng"],
        ["/api/chatbot", "Chatbot tư vấn bằng OpenAI"],
        ["/api/ai/chat", "Chat streaming bằng Anthropic"],
    ]),
    p("3.3.1. Xác thực người dùng", "Heading2"),
    p(
        "FitnessApp sử dụng Clerk để xác thực. Ở phía client, token được lấy thông qua Clerk SDK "
        "và gửi vào header Authorization. Backend dùng middleware requireAuth để kiểm tra token, "
        "giải mã JWT, lấy trường sub làm userId ổn định và gắn userId vào request."
    ),
    p("3.3.2. API tạo và lưu kế hoạch AI", "Heading2"),
    p(
        "Luồng tạo kế hoạch AI gồm hai phần. Đầu tiên, ứng dụng gọi FastAPI Plan Service tại "
        "endpoint POST /generate với dữ liệu đầu vào của người dùng. Sau khi nhận kết quả, "
        "ứng dụng lưu kế hoạch vào backend qua POST /api/ai-plan. Khi mở lại ứng dụng, client "
        "gọi GET /api/ai-plan/latest để lấy kế hoạch gần nhất."
    ),
]

content += [
    p("3.4. Thiết kế Microservice AI tạo kế hoạch", "Heading1"),
    p("3.4.1. Vai trò của Plan Service", "Heading2"),
    p(
        "Plan Service là thành phần quan trọng nhất trong MVP của FitnessApp. Service này chịu "
        "trách nhiệm tạo kế hoạch tập luyện và thực đơn cá nhân hóa cho người dùng. Service được "
        "xây dựng bằng FastAPI và chạy độc lập với backend chính."
    ),
    bullet("Dễ phát triển và thử nghiệm mô hình machine learning."),
    bullet("Không làm backend chính phụ thuộc vào thư viện Python."),
    bullet("Có thể scale riêng phần tạo kế hoạch khi số lượng người dùng tăng."),
    bullet("Dễ thay thế hoặc nâng cấp mô hình trong tương lai."),
    p("3.4.2. Dữ liệu đầu vào", "Heading2"),
    table([
        ["Trường", "Ý nghĩa"],
        ["age", "Tuổi người dùng"],
        ["gender", "Giới tính"],
        ["height_cm", "Chiều cao"],
        ["weight_kg", "Cân nặng"],
        ["activity_level", "Mức độ vận động"],
        ["workout_days_per_week", "Số buổi tập mỗi tuần"],
        ["goal", "Mục tiêu: giảm cân, tăng cân, tăng cơ giảm mỡ hoặc duy trì"],
        ["training_level", "Trình độ: người mới, cơ bản hoặc thành thạo"],
        ["workout_location", "Địa điểm tập: ở nhà hoặc phòng tập"],
    ]),
    p("3.4.3. Tính toán chỉ số sức khỏe", "Heading2"),
    p(
        "Trước khi sinh kế hoạch, hệ thống tính BMI, BMR, TDEE, target calories và macro. "
        "BMR được tính theo công thức khác nhau cho nam và nữ. TDEE bằng BMR nhân với hệ số "
        "vận động. Target calories được điều chỉnh theo mục tiêu thể hình."
    ),
    code_block(
        "Nam: BMR = 10 * weight + 6.25 * height - 5 * age + 5\n"
        "Nữ:  BMR = 10 * weight + 6.25 * height - 5 * age - 161\n"
        "TDEE = BMR * activity_factor"
    ),
    table([
        ["Mục tiêu", "Điều chỉnh calo"],
        ["Giảm cân", "-400 kcal"],
        ["Tăng cân", "+350 kcal"],
        ["Tăng cơ giảm mỡ", "-100 kcal"],
        ["Duy trì", "0 kcal"],
    ]),
    p("3.4.4. Sinh kế hoạch tập luyện", "Heading2"),
    p(
        "Plan Service sử dụng mô hình machine learning đã huấn luyện kết hợp metadata bài tập "
        "để chọn bài phù hợp. Các yếu tố được xét gồm mục tiêu, trình độ, địa điểm tập, nhóm cơ, "
        "độ khó, thiết bị, calo đốt mỗi phút và số buổi tập mỗi tuần."
    ),
    p("3.4.5. Sinh thực đơn dinh dưỡng", "Heading2"),
    p(
        "Thực đơn được tạo theo ba bữa chính: sáng, trưa và tối. Mỗi món ăn có thông tin khẩu phần, "
        "calo, protein, carb, fat và fiber. Tổng calo mỗi ngày được điều chỉnh theo calo mục tiêu "
        "và lượng calo đã đốt trong buổi tập."
    ),
]

content += [
    p("3.5. Thiết kế cơ sở dữ liệu", "Heading1"),
    p(
        "FitnessApp sử dụng MongoDB vì dữ liệu của ứng dụng có cấu trúc linh hoạt, phù hợp với dạng "
        "document như kế hoạch tuần, danh sách bài tập, danh sách món ăn và lịch theo từng ngày."
    ),
    p("3.5.1. Collection User", "Heading2"),
    table([
        ["Trường", "Mô tả"],
        ["clerkId", "ID người dùng từ Clerk"],
        ["name, email, avatarUrl", "Thông tin tài khoản"],
        ["startWeight, currentWeight, goalWeight", "Thông tin cân nặng"],
        ["height, age, gender", "Thông tin cơ thể"],
        ["dailyCalories", "Calo mục tiêu mỗi ngày"],
        ["fitnessLevel, activityLevel, goal", "Thông tin thể lực và mục tiêu"],
    ]),
    p("3.5.2. Collection Exercise", "Heading2"),
    table([
        ["Trường", "Mô tả"],
        ["exercise_id", "Mã bài tập"],
        ["name, name_vi", "Tên tiếng Anh và tiếng Việt"],
        ["location", "Địa điểm phù hợp"],
        ["muscle_group", "Nhóm cơ"],
        ["equipment", "Thiết bị"],
        ["difficulty", "Độ khó"],
        ["calories_burn_per_min", "Calo đốt mỗi phút"],
        ["suitable_goals, suitable_level", "Mục tiêu và trình độ phù hợp"],
        ["instructions, image_url", "Hướng dẫn và ảnh minh họa"],
    ]),
    p("3.5.3. Collection Food", "Heading2"),
    table([
        ["Trường", "Mô tả"],
        ["name", "Tên món ăn"],
        ["category", "Loại món"],
        ["calories_100g", "Calo trên 100g"],
        ["protein_100g, carb_100g, fat_100g, fiber_100g", "Giá trị dinh dưỡng trên 100g"],
        ["suitable_meal", "Bữa phù hợp"],
        ["goal_suitability", "Mục tiêu phù hợp"],
        ["ingredients, recipe, image_url", "Thành phần, cách chế biến và ảnh món ăn"],
    ]),
    p("3.5.4. Collection SavedAIPlan", "Heading2"),
    p("Collection này lưu kế hoạch AI gần nhất của người dùng với các trường userId, planData, createdAt và updatedAt."),
    p("3.5.5. Collection UserSchedule", "Heading2"),
    p(
        "Collection UserSchedule lưu lịch tập và thực đơn theo tuần. Mỗi document gồm userId, "
        "weekStart, fitnessLevel, location và danh sách days. Trong mỗi ngày có ngày, nhãn ngày, "
        "trạng thái ngày nghỉ, danh sách bài tập, danh sách món ăn và trạng thái hoàn thành."
    ),
    p("3.5.6. Collection Progress", "Heading2"),
    p("Collection Progress lưu cân nặng, calo đã ăn, calo đã đốt, số buổi tập hoàn thành, số bữa ăn tuân thủ, ghi chú và tâm trạng theo ngày."),
    p("3.5.7. Collection DayCompletion", "Heading2"),
    p("Collection DayCompletion lưu trạng thái hoàn thành bài tập trong từng ngày với userId, date và completedExerciseIds."),
]

content += [
    p("3.6. Thiết kế chức năng", "Heading1"),
    p("3.6.1. Chức năng đăng nhập và hồ sơ", "Heading2"),
    p("Người dùng đăng nhập thông qua Clerk. Sau khi đăng nhập, ứng dụng hiển thị tên, email, ảnh đại diện, cân nặng ban đầu, cân nặng mục tiêu, calo mỗi ngày và nút đăng xuất."),
    p("3.6.2. Chức năng tạo kế hoạch AI", "Heading2"),
    p("Người dùng nhập mục tiêu, giới tính, mức độ vận động, trình độ tập luyện, nơi tập, tuổi, cân nặng, chiều cao và số buổi tập mỗi tuần. Hệ thống trả về kế hoạch 7 ngày gồm chỉ số sức khỏe, lịch tập, thực đơn, macro và tóm tắt tuần."),
    p("3.6.3. Chức năng xem kế hoạch hằng ngày", "Heading2"),
    p("Tại màn hình Home, người dùng chọn từng ngày trong tuần để xem bài tập, thời lượng, calo đốt, thực đơn và tổng calo ăn vào. Người dùng có thể đánh dấu hoàn thành bài tập."),
    p("3.6.4. Chức năng xem kế hoạch tuần", "Heading2"),
    p("Màn hình My Plan hiển thị toàn bộ kế hoạch tuần, cho phép chuyển giữa tab lịch tập và thực đơn, xem phân tích AI, macro và tóm tắt tuần. Người dùng có thể chỉnh khẩu phần món ăn và hệ thống tự tính lại calo, macro."),
    p("3.6.5. Chức năng thư viện bài tập", "Heading2"),
    p("Thư viện bài tập cho phép xem danh sách, lọc theo địa điểm, lọc theo trình độ, tìm kiếm theo tên và xem chi tiết bài tập."),
    p("3.6.6. Chức năng thư viện món ăn", "Heading2"),
    p("Thư viện món ăn cho phép xem danh sách, lọc theo bữa, loại món, mục tiêu, tìm kiếm theo tên và xem chi tiết dinh dưỡng."),
    p("3.6.7. Chức năng chatbot", "Heading2"),
    p("Chatbot hỗ trợ người dùng hỏi đáp về ứng dụng, tập luyện, dinh dưỡng, calo, macro, BMR, TDEE, giảm cân, tăng cơ và cách sử dụng các tính năng trong FitnessApp."),
]

content += [
    p("3.7. Thiết kế giao diện UI/UX", "Heading1"),
    p("3.7.1. Nguyên tắc thiết kế", "Heading2"),
    bullet("Ưu tiên thao tác nhanh trên màn hình nhỏ."),
    bullet("Sử dụng tab navigation để phân chia chức năng rõ ràng."),
    bullet("Dùng thẻ thông tin, chip lọc, biểu tượng và màu sắc để người dùng dễ nhận biết."),
    bullet("Hiển thị dữ liệu sức khỏe bằng số liệu trực quan."),
    bullet("Tập trung vào trải nghiệm hằng ngày: hôm nay tập gì, ăn gì, hoàn thành được bao nhiêu."),
    p("3.7.2. Cấu trúc điều hướng", "Heading2"),
    table([
        ["Tab", "Chức năng"],
        ["Home", "Xem kế hoạch trong ngày"],
        ["Library", "Xem thư viện bài tập và món ăn"],
        ["My Plan", "Xem toàn bộ kế hoạch tuần"],
        ["Profile", "Xem hồ sơ người dùng"],
    ]),
    p("3.7.3. Màn hình Home", "Heading2"),
    p("Màn hình Home là màn hình chính sau khi đăng nhập. Nếu chưa có kế hoạch, hệ thống hiển thị nút tạo kế hoạch AI. Nếu đã có kế hoạch, màn hình hiển thị thanh chọn ngày, tóm tắt ngày, bài tập, checkbox hoàn thành, thực đơn và nút tạo lại kế hoạch."),
    p("3.7.4. Màn hình My Plan", "Heading2"),
    p("Màn hình My Plan phục vụ nhu cầu xem tổng quan kế hoạch, gồm số buổi tập, tổng thời lượng, tổng calo đốt, BMI, BMR, TDEE, calo mục tiêu, macro và tóm tắt trung bình tuần."),
    p("3.7.5. Màn hình Library", "Heading2"),
    p("Màn hình Library gồm hai phần bài tập và thực đơn. Mỗi phần có card ngang, chip lọc, nút xem tất cả và màn hình danh sách đầy đủ có tìm kiếm."),
    p("3.7.6. Màn hình Profile", "Heading2"),
    p("Màn hình Profile hiển thị thông tin tài khoản, chỉ số cá nhân và chức năng đăng xuất."),
]

content += [
    p("3.8. Công nghệ sử dụng", "Heading1"),
    p("3.8.1. Frontend", "Heading2"),
    table([
        ["Công nghệ", "Vai trò"],
        ["Expo", "Nền tảng phát triển ứng dụng React Native"],
        ["React Native", "Xây dựng giao diện mobile"],
        ["TypeScript", "Tăng độ an toàn kiểu dữ liệu"],
        ["Expo Router", "Điều hướng theo cấu trúc file"],
        ["Clerk Expo", "Xác thực người dùng"],
        ["Zustand", "Quản lý state cục bộ"],
        ["NativeWind / StyleSheet", "Xây dựng giao diện"],
        ["Ionicons", "Biểu tượng giao diện"],
    ]),
    p("3.8.2. Backend", "Heading2"),
    table([
        ["Công nghệ", "Vai trò"],
        ["Node.js", "Môi trường chạy backend"],
        ["Express", "Xây dựng REST API"],
        ["TypeScript", "Phát triển backend an toàn hơn"],
        ["Mongoose", "Kết nối và thao tác MongoDB"],
        ["CORS", "Cho phép client gọi API"],
        ["dotenv", "Quản lý biến môi trường"],
        ["OpenAI SDK", "Chatbot và embeddings"],
        ["Anthropic SDK", "AI fitness coach streaming"],
    ]),
    p("3.8.3. AI Microservice", "Heading2"),
    table([
        ["Công nghệ", "Vai trò"],
        ["Python", "Xử lý machine learning"],
        ["FastAPI", "Xây dựng microservice tạo kế hoạch"],
        ["Uvicorn", "Chạy FastAPI server"],
        ["scikit-learn", "Mô hình machine learning"],
        ["joblib", "Load model đã huấn luyện"],
        ["pandas", "Xử lý dữ liệu dạng bảng"],
        ["numpy", "Tính toán số học"],
        ["Pydantic", "Validate dữ liệu đầu vào"],
    ]),
    p("3.8.4. Database", "Heading2"),
    table([
        ["Công nghệ", "Vai trò"],
        ["MongoDB", "Lưu dữ liệu ứng dụng"],
        ["Mongoose Schema", "Định nghĩa cấu trúc document"],
        ["Index", "Tối ưu truy vấn theo user, ngày và danh mục"],
    ]),
]

content += [
    p("3.9. Xây dựng MVP", "Heading1"),
    p("3.9.1. Mục tiêu MVP", "Heading2"),
    p(
        "MVP của FitnessApp tập trung chứng minh giá trị cốt lõi: người dùng có thể tạo và "
        "sử dụng một kế hoạch tập luyện, dinh dưỡng cá nhân hóa một cách nhanh chóng."
    ),
    code_block("Đăng nhập -> Nhập thông tin -> Tạo kế hoạch AI -> Xem lịch tập/thực đơn -> Theo dõi hoàn thành"),
    p("3.9.2. Chức năng cốt lõi của MVP", "Heading2"),
    bullet("Đăng nhập và định danh người dùng bằng Clerk."),
    bullet("Tạo kế hoạch AI 7 ngày với lịch tập và thực đơn."),
    bullet("Xem kế hoạch theo ngày tại màn hình Home."),
    bullet("Xem kế hoạch theo tuần tại màn hình My Plan."),
    bullet("Tra cứu thư viện bài tập và món ăn."),
    bullet("Lưu kế hoạch AI vào MongoDB để sử dụng lại."),
    bullet("Chatbot hỗ trợ hỏi đáp về ứng dụng, tập luyện và dinh dưỡng."),
    p("3.9.3. Giá trị nổi bật của MVP", "Heading2"),
    bullet("Cá nhân hóa dựa trên tuổi, giới tính, chiều cao, cân nặng, mục tiêu và trình độ."),
    bullet("Kết hợp tập luyện và dinh dưỡng trong cùng một kế hoạch."),
    bullet("Tính toán minh bạch BMI, BMR, TDEE, calo mục tiêu và macro."),
    bullet("Dữ liệu món ăn phù hợp người Việt, dễ áp dụng trong thực tế."),
    bullet("Kiến trúc dễ mở rộng nhờ tách backend chính và AI service riêng."),
    p("3.9.4. Giới hạn của MVP", "Heading2"),
    bullet("Chưa có hệ thống biểu đồ tiến độ dài hạn nâng cao."),
    bullet("Chưa tích hợp thiết bị đeo như smartwatch."),
    bullet("Chưa có nhận diện động tác hoặc phân tích hình ảnh cơ thể."),
    bullet("Chưa có cơ chế đánh giá chất lượng kế hoạch từ người dùng."),
    bullet("Chatbot mới hỗ trợ tư vấn cơ bản, chưa thay thế chuyên gia sức khỏe."),
]

content += [
    p("3.10. Định hướng triển khai Cloud", "Heading1"),
    p(
        "Trong giai đoạn phát triển, hệ thống có thể chạy cục bộ với Expo development server, "
        "backend API tại localhost:3001, Plan Service tại localhost:8000 và MongoDB local hoặc MongoDB Atlas."
    ),
    table([
        ["Thành phần", "Nền tảng triển khai đề xuất"],
        ["Mobile app", "Expo Application Services hoặc build APK/IPA"],
        ["Backend Node.js", "Render, Railway, Fly.io hoặc AWS EC2"],
        ["FastAPI Plan Service", "Render, Railway, Docker container hoặc AWS ECS"],
        ["MongoDB", "MongoDB Atlas"],
        ["File/Image assets", "Cloudinary hoặc Firebase Storage"],
        ["Secrets", "Environment variables trên cloud provider"],
    ]),
    code_block(
        "Mobile App\n"
        "   |\n"
        "   v\n"
        "HTTPS API Gateway / Backend URL\n"
        "   |\n"
        "   |----------------------|\n"
        "   v                      v\n"
        "Node.js API Server     FastAPI AI Service\n"
        "   |                      |\n"
        "   v                      v\n"
        "MongoDB Atlas          ML Model Artifacts"
    ),
    p("Ở môi trường production, cần bổ sung HTTPS, cấu hình CORS theo domain cụ thể, quản lý secrets an toàn, logging, monitoring, rate limit cho API AI và backup dữ liệu MongoDB."),
    p("3.11. Kết luận chương", "Heading1"),
    p(
        "Chương này đã trình bày quá trình thiết kế và phát triển FitnessApp từ góc nhìn kiến trúc "
        "hệ thống, thiết kế API, cơ sở dữ liệu, giao diện người dùng, công nghệ sử dụng và phạm vi MVP. "
        "Sản phẩm được xây dựng theo kiến trúc tách lớp rõ ràng, trong đó ứng dụng Expo React Native "
        "giao tiếp với backend Node.js Express, MongoDB và microservice FastAPI phục vụ chức năng tạo kế hoạch AI."
    ),
    p(
        "MVP của FitnessApp đã đáp ứng được luồng giá trị cốt lõi: người dùng đăng nhập, nhập thông tin "
        "cá nhân, tạo kế hoạch tập luyện và dinh dưỡng 7 ngày, xem kế hoạch theo ngày/tuần, tra cứu thư viện "
        "bài tập/món ăn và theo dõi hoàn thành bài tập. Đây là nền tảng để tiếp tục mở rộng sản phẩm trong "
        "các phiên bản sau, hướng đến một ứng dụng fitness cá nhân hóa toàn diện hơn."
    ),
]


document_xml = f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    {''.join(content)}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>
'''

styles_xml = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr>
    <w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:pPr><w:jc w:val="center"/><w:spacing w:after="240"/></w:pPr>
    <w:rPr><w:b/><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="32"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:pPr><w:spacing w:before="240" w:after="160"/></w:pPr>
    <w:rPr><w:b/><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="30"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:pPr><w:spacing w:before="160" w:after="120"/></w:pPr>
    <w:rPr><w:b/><w:i/><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="28"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="ListBullet">
    <w:name w:val="List Bullet"/>
    <w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr>
    <w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="26"/></w:rPr>
  </w:style>
</w:styles>
'''

content_types = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>
'''

rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>
'''

doc_rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>
'''


with zipfile.ZipFile(OUT, "w", compression=zipfile.ZIP_DEFLATED) as z:
    z.writestr("[Content_Types].xml", content_types)
    z.writestr("_rels/.rels", rels)
    z.writestr("word/_rels/document.xml.rels", doc_rels)
    z.writestr("word/document.xml", document_xml)
    z.writestr("word/styles.xml", styles_xml)

print(OUT.resolve())
