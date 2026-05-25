# Chapter 3 UML Diagrams - FitnessApp

Tài liệu này liệt kê use case, đặc tả use case và các file diagram tương ứng bằng PlantUML và Mermaid.

## Danh Sách Use Case

| ID | Use case | Actor | Thành phần liên quan |
|---|---|---|---|
| UC01 | Đăng ký / Đăng nhập | Người dùng | Mobile App, Clerk, Backend API |
| UC02 | Tạo kế hoạch tập luyện và thực đơn bằng AI | Người dùng | Mobile App, FastAPI Plan Service, ML Artifacts, Backend API, MongoDB |
| UC03 | Xem kế hoạch trong ngày và đánh dấu hoàn thành bài tập | Người dùng | Mobile App, Backend API, MongoDB |
| UC04 | Xem kế hoạch tuần và chỉnh khẩu phần món ăn | Người dùng | Mobile App, Zustand Store, Backend API, MongoDB |
| UC05 | Tra cứu thư viện bài tập và món ăn | Người dùng | Mobile App, Backend API, MongoDB |
| UC06 | Chat với AI Fitness Assistant | Người dùng | Mobile App, Backend API, OpenAI / Anthropic |

## Đặc Tả Use Case

### UC01. Đăng ký / Đăng nhập

- **Actor chính:** Người dùng
- **Mục tiêu:** Cho phép người dùng truy cập an toàn vào FitnessApp.
- **Điều kiện trước:** Người dùng đã cài ứng dụng và có kết nối Internet.
- **Điều kiện sau:** Người dùng được xác thực và có thể sử dụng các chức năng chính.
- **Luồng chính:**
  1. Người dùng mở ứng dụng.
  2. Người dùng chọn đăng nhập hoặc đăng ký.
  3. Ứng dụng chuyển yêu cầu xác thực đến Clerk.
  4. Clerk xác thực thông tin đăng nhập.
  5. Ứng dụng nhận session token.
  6. Backend giải mã JWT và lấy userId từ trường sub.
  7. Ứng dụng chuyển người dùng vào màn hình chính.
- **Luồng thay thế / ngoại lệ:**
  - Thông tin đăng nhập sai: hệ thống hiển thị lỗi xác thực.
  - Token hết hạn: người dùng cần đăng nhập lại.
- **File PlantUML:**
  - `plantuml/uc01_activity.puml`
  - `plantuml/uc01_sequence.puml`
- **File Mermaid:**
  - `mermaid/uc01_activity.mmd`
  - `mermaid/uc01_sequence.mmd`

### UC02. Tạo kế hoạch tập luyện và thực đơn bằng AI

- **Actor chính:** Người dùng
- **Mục tiêu:** Sinh kế hoạch tập luyện và dinh dưỡng cá nhân hóa trong 7 ngày.
- **Điều kiện trước:** Người dùng đã đăng nhập và nhập đầy đủ tuổi, giới tính, chiều cao, cân nặng, mục tiêu, mức độ vận động, trình độ và nơi tập.
- **Điều kiện sau:** Kế hoạch AI được hiển thị trên ứng dụng và lưu vào MongoDB.
- **Luồng chính:**
  1. Người dùng mở modal tạo kế hoạch AI.
  2. Người dùng nhập thông tin cá nhân và mục tiêu.
  3. Ứng dụng gửi dữ liệu đến FastAPI Plan Service.
  4. Plan Service tính BMI, BMR, TDEE, target calories và macro.
  5. Plan Service tạo lịch tập và thực đơn 7 ngày.
  6. Ứng dụng ánh xạ response thành cấu trúc AIPlan.
  7. Ứng dụng lưu kế hoạch mới nhất qua Backend API.
  8. Ứng dụng hiển thị kế hoạch cho người dùng.
- **Luồng thay thế / ngoại lệ:**
  - Plan Service không phản hồi: ứng dụng hiển thị thông báo lỗi và cho phép thử lại.
  - Dữ liệu không hợp lệ: service trả về lỗi validation.
- **File PlantUML:**
  - `plantuml/uc02_activity.puml`
  - `plantuml/uc02_sequence.puml`
- **File Mermaid:**
  - `mermaid/uc02_activity.mmd`
  - `mermaid/uc02_sequence.mmd`

### UC03. Xem kế hoạch trong ngày và đánh dấu hoàn thành bài tập

- **Actor chính:** Người dùng
- **Mục tiêu:** Cho phép người dùng theo dõi bài tập và thực đơn của từng ngày.
- **Điều kiện trước:** Người dùng đã có kế hoạch AI.
- **Điều kiện sau:** Trạng thái hoàn thành bài tập được lưu theo ngày.
- **Luồng chính:**
  1. Người dùng mở màn hình Home.
  2. Ứng dụng tải kế hoạch AI mới nhất nếu local state chưa có dữ liệu.
  3. Người dùng chọn ngày trên thanh tuần.
  4. Ứng dụng hiển thị bài tập và thực đơn của ngày được chọn.
  5. Người dùng tick hoàn thành bài tập.
  6. Ứng dụng gửi danh sách bài tập đã hoàn thành đến Backend API.
  7. Backend lưu hoặc cập nhật DayCompletion trong MongoDB.
  8. Nếu hoàn thành tất cả bài tập, ứng dụng hiển thị modal chúc mừng.
- **Luồng thay thế / ngoại lệ:**
  - Không có kế hoạch: ứng dụng hiển thị trạng thái rỗng và nút tạo kế hoạch AI.
  - Lưu completion thất bại: giao diện vẫn cập nhật tạm thời và có thể đồng bộ lại sau.
- **File PlantUML:**
  - `plantuml/uc03_activity.puml`
  - `plantuml/uc03_sequence.puml`
- **File Mermaid:**
  - `mermaid/uc03_activity.mmd`
  - `mermaid/uc03_sequence.mmd`

### UC04. Xem kế hoạch tuần và chỉnh khẩu phần món ăn

- **Actor chính:** Người dùng
- **Mục tiêu:** Cho phép người dùng xem tổng quan kế hoạch tuần và điều chỉnh khẩu phần ăn.
- **Điều kiện trước:** Người dùng đã có kế hoạch AI.
- **Điều kiện sau:** Thông tin calo và macro của món ăn/ngày được tính lại theo khẩu phần mới.
- **Luồng chính:**
  1. Người dùng mở màn hình My Plan.
  2. Ứng dụng hiển thị chỉ số sức khỏe, thống kê tuần và kế hoạch.
  3. Người dùng chuyển giữa tab Workout và Meal.
  4. Người dùng chọn một món ăn để chỉnh khẩu phần.
  5. Người dùng nhập số gram mới.
  6. Ứng dụng tính lại calories, protein, carbs và fat theo tỷ lệ khẩu phần.
  7. Ứng dụng cập nhật kế hoạch trong state cục bộ.
- **Luồng thay thế / ngoại lệ:**
  - Số gram không hợp lệ: ứng dụng bỏ qua thay đổi hoặc đóng modal.
  - Chưa có kế hoạch: ứng dụng hiển thị nút tạo kế hoạch AI.
- **File PlantUML:**
  - `plantuml/uc04_activity.puml`
  - `plantuml/uc04_sequence.puml`
- **File Mermaid:**
  - `mermaid/uc04_activity.mmd`
  - `mermaid/uc04_sequence.mmd`

### UC05. Tra cứu thư viện bài tập và món ăn

- **Actor chính:** Người dùng
- **Mục tiêu:** Cho phép người dùng tìm kiếm, lọc và xem chi tiết bài tập/món ăn.
- **Điều kiện trước:** Cơ sở dữ liệu đã có dữ liệu Exercise và Food.
- **Điều kiện sau:** Danh sách kết quả và chi tiết item được hiển thị.
- **Luồng chính:**
  1. Người dùng mở Library, Exercises hoặc Foods screen.
  2. Người dùng nhập từ khóa hoặc chọn filter.
  3. Ứng dụng gửi request đến /api/exercises hoặc /api/foods.
  4. Backend tạo filter truy vấn MongoDB.
  5. MongoDB trả về danh sách phù hợp.
  6. Ứng dụng hiển thị kết quả dạng card.
  7. Người dùng chọn item để xem detail sheet.
- **Luồng thay thế / ngoại lệ:**
  - Không có kết quả: ứng dụng hiển thị empty state.
  - API lỗi: ứng dụng hiển thị trạng thái không có dữ liệu hoặc loading kết thúc.
- **File PlantUML:**
  - `plantuml/uc05_activity.puml`
  - `plantuml/uc05_sequence.puml`
- **File Mermaid:**
  - `mermaid/uc05_activity.mmd`
  - `mermaid/uc05_sequence.mmd`

### UC06. Chat với AI Fitness Assistant

- **Actor chính:** Người dùng
- **Mục tiêu:** Hỗ trợ người dùng hỏi đáp về ứng dụng, tập luyện và dinh dưỡng.
- **Điều kiện trước:** Backend đã cấu hình API key cho OpenAI hoặc Anthropic.
- **Điều kiện sau:** Người dùng nhận được phản hồi từ chatbot.
- **Luồng chính:**
  1. Người dùng mở chat bubble.
  2. Người dùng nhập câu hỏi.
  3. Ứng dụng gửi message và history đến Backend API.
  4. Backend truy xuất knowledge context liên quan.
  5. Backend gọi OpenAI hoặc Anthropic.
  6. AI provider trả về câu trả lời.
  7. Ứng dụng hiển thị câu trả lời trong giao diện chat.
- **Luồng thay thế / ngoại lệ:**
  - Thiếu API key hoặc AI provider lỗi: backend trả lỗi và ứng dụng hiển thị thông báo thất bại.
  - Message rỗng: backend từ chối request.
- **File PlantUML:**
  - `plantuml/uc06_activity.puml`
  - `plantuml/uc06_sequence.puml`
- **File Mermaid:**
  - `mermaid/uc06_activity.mmd`
  - `mermaid/uc06_sequence.mmd`

## Diagram Tổng Quan

- Use case overview:
  - `plantuml/usecase_overview.puml`
  - `mermaid/usecase_overview.mmd`
- ERD:
  - `plantuml/erd.puml`
  - `mermaid/erd.mmd`
