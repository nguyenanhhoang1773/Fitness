from __future__ import annotations

from pathlib import Path


BASE = Path("docs/chapter3_uml")
PUML = BASE / "plantuml"
MMD = BASE / "mermaid"


USECASES = [
    {
        "id": "UC01",
        "name": "Đăng ký / Đăng nhập",
        "actor": "Người dùng",
        "goal": "Cho phép người dùng truy cập an toàn vào FitnessApp.",
        "pre": "Người dùng đã cài ứng dụng và có kết nối Internet.",
        "post": "Người dùng được xác thực và có thể sử dụng các chức năng chính.",
        "main": [
            "Người dùng mở ứng dụng.",
            "Người dùng chọn đăng nhập hoặc đăng ký.",
            "Ứng dụng chuyển yêu cầu xác thực đến Clerk.",
            "Clerk xác thực thông tin đăng nhập.",
            "Ứng dụng nhận session token.",
            "Backend giải mã JWT và lấy userId từ trường sub.",
            "Ứng dụng chuyển người dùng vào màn hình chính.",
        ],
        "alt": [
            "Thông tin đăng nhập sai: hệ thống hiển thị lỗi xác thực.",
            "Token hết hạn: người dùng cần đăng nhập lại.",
        ],
        "components": ["Mobile App", "Clerk", "Backend API"],
    },
    {
        "id": "UC02",
        "name": "Tạo kế hoạch tập luyện và thực đơn bằng AI",
        "actor": "Người dùng",
        "goal": "Sinh kế hoạch tập luyện và dinh dưỡng cá nhân hóa trong 7 ngày.",
        "pre": "Người dùng đã đăng nhập và nhập đầy đủ tuổi, giới tính, chiều cao, cân nặng, mục tiêu, mức độ vận động, trình độ và nơi tập.",
        "post": "Kế hoạch AI được hiển thị trên ứng dụng và lưu vào MongoDB.",
        "main": [
            "Người dùng mở modal tạo kế hoạch AI.",
            "Người dùng nhập thông tin cá nhân và mục tiêu.",
            "Ứng dụng gửi dữ liệu đến FastAPI Plan Service.",
            "Plan Service tính BMI, BMR, TDEE, target calories và macro.",
            "Plan Service tạo lịch tập và thực đơn 7 ngày.",
            "Ứng dụng ánh xạ response thành cấu trúc AIPlan.",
            "Ứng dụng lưu kế hoạch mới nhất qua Backend API.",
            "Ứng dụng hiển thị kế hoạch cho người dùng.",
        ],
        "alt": [
            "Plan Service không phản hồi: ứng dụng hiển thị thông báo lỗi và cho phép thử lại.",
            "Dữ liệu không hợp lệ: service trả về lỗi validation.",
        ],
        "components": ["Mobile App", "FastAPI Plan Service", "ML Artifacts", "Backend API", "MongoDB"],
    },
    {
        "id": "UC03",
        "name": "Xem kế hoạch trong ngày và đánh dấu hoàn thành bài tập",
        "actor": "Người dùng",
        "goal": "Cho phép người dùng theo dõi bài tập và thực đơn của từng ngày.",
        "pre": "Người dùng đã có kế hoạch AI.",
        "post": "Trạng thái hoàn thành bài tập được lưu theo ngày.",
        "main": [
            "Người dùng mở màn hình Home.",
            "Ứng dụng tải kế hoạch AI mới nhất nếu local state chưa có dữ liệu.",
            "Người dùng chọn ngày trên thanh tuần.",
            "Ứng dụng hiển thị bài tập và thực đơn của ngày được chọn.",
            "Người dùng tick hoàn thành bài tập.",
            "Ứng dụng gửi danh sách bài tập đã hoàn thành đến Backend API.",
            "Backend lưu hoặc cập nhật DayCompletion trong MongoDB.",
            "Nếu hoàn thành tất cả bài tập, ứng dụng hiển thị modal chúc mừng.",
        ],
        "alt": [
            "Không có kế hoạch: ứng dụng hiển thị trạng thái rỗng và nút tạo kế hoạch AI.",
            "Lưu completion thất bại: giao diện vẫn cập nhật tạm thời và có thể đồng bộ lại sau.",
        ],
        "components": ["Mobile App", "Backend API", "MongoDB"],
    },
    {
        "id": "UC04",
        "name": "Xem kế hoạch tuần và chỉnh khẩu phần món ăn",
        "actor": "Người dùng",
        "goal": "Cho phép người dùng xem tổng quan kế hoạch tuần và điều chỉnh khẩu phần ăn.",
        "pre": "Người dùng đã có kế hoạch AI.",
        "post": "Thông tin calo và macro của món ăn/ngày được tính lại theo khẩu phần mới.",
        "main": [
            "Người dùng mở màn hình My Plan.",
            "Ứng dụng hiển thị chỉ số sức khỏe, thống kê tuần và kế hoạch.",
            "Người dùng chuyển giữa tab Workout và Meal.",
            "Người dùng chọn một món ăn để chỉnh khẩu phần.",
            "Người dùng nhập số gram mới.",
            "Ứng dụng tính lại calories, protein, carbs và fat theo tỷ lệ khẩu phần.",
            "Ứng dụng cập nhật kế hoạch trong state cục bộ.",
        ],
        "alt": [
            "Số gram không hợp lệ: ứng dụng bỏ qua thay đổi hoặc đóng modal.",
            "Chưa có kế hoạch: ứng dụng hiển thị nút tạo kế hoạch AI.",
        ],
        "components": ["Mobile App", "Zustand Store", "Backend API", "MongoDB"],
    },
    {
        "id": "UC05",
        "name": "Tra cứu thư viện bài tập và món ăn",
        "actor": "Người dùng",
        "goal": "Cho phép người dùng tìm kiếm, lọc và xem chi tiết bài tập/món ăn.",
        "pre": "Cơ sở dữ liệu đã có dữ liệu Exercise và Food.",
        "post": "Danh sách kết quả và chi tiết item được hiển thị.",
        "main": [
            "Người dùng mở Library, Exercises hoặc Foods screen.",
            "Người dùng nhập từ khóa hoặc chọn filter.",
            "Ứng dụng gửi request đến /api/exercises hoặc /api/foods.",
            "Backend tạo filter truy vấn MongoDB.",
            "MongoDB trả về danh sách phù hợp.",
            "Ứng dụng hiển thị kết quả dạng card.",
            "Người dùng chọn item để xem detail sheet.",
        ],
        "alt": [
            "Không có kết quả: ứng dụng hiển thị empty state.",
            "API lỗi: ứng dụng hiển thị trạng thái không có dữ liệu hoặc loading kết thúc.",
        ],
        "components": ["Mobile App", "Backend API", "MongoDB"],
    },
    {
        "id": "UC06",
        "name": "Chat với AI Fitness Assistant",
        "actor": "Người dùng",
        "goal": "Hỗ trợ người dùng hỏi đáp về ứng dụng, tập luyện và dinh dưỡng.",
        "pre": "Backend đã cấu hình API key cho OpenAI hoặc Anthropic.",
        "post": "Người dùng nhận được phản hồi từ chatbot.",
        "main": [
            "Người dùng mở chat bubble.",
            "Người dùng nhập câu hỏi.",
            "Ứng dụng gửi message và history đến Backend API.",
            "Backend truy xuất knowledge context liên quan.",
            "Backend gọi OpenAI hoặc Anthropic.",
            "AI provider trả về câu trả lời.",
            "Ứng dụng hiển thị câu trả lời trong giao diện chat.",
        ],
        "alt": [
            "Thiếu API key hoặc AI provider lỗi: backend trả lỗi và ứng dụng hiển thị thông báo thất bại.",
            "Message rỗng: backend từ chối request.",
        ],
        "components": ["Mobile App", "Backend API", "OpenAI / Anthropic"],
    },
]


def write(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content.strip() + "\n", encoding="utf-8")


def slug(uc: dict) -> str:
    return uc["id"].lower()


def plantuml_usecase() -> str:
    lines = [
        "@startuml",
        "left to right direction",
        "skinparam packageStyle rectangle",
        "actor \"Người dùng\" as User",
        "rectangle \"FitnessApp\" {",
    ]
    for uc in USECASES:
        lines.append(f"  usecase \"{uc['id']}\\n{uc['name']}\" as {uc['id']}")
    lines += [
        "}",
    ]
    for uc in USECASES:
        lines.append(f"User --> {uc['id']}")
    lines += [
        "UC02 ..> UC01 : <<include>>",
        "UC03 ..> UC02 : <<extend>>",
        "UC04 ..> UC02 : <<extend>>",
        "UC05 ..> UC01 : <<include>>",
        "UC06 ..> UC01 : <<include>>",
        "@enduml",
    ]
    return "\n".join(lines)


def mermaid_usecase() -> str:
    lines = [
        "flowchart LR",
        "  User([Người dùng])",
        "  subgraph App[FitnessApp]",
    ]
    for uc in USECASES:
        lines.append(f"    {uc['id']}([\"{uc['id']}<br/>{uc['name']}\"])")
    lines.append("  end")
    for uc in USECASES:
        lines.append(f"  User --> {uc['id']}")
    lines += [
        "  UC02 -. include .-> UC01",
        "  UC03 -. extend .-> UC02",
        "  UC04 -. extend .-> UC02",
        "  UC05 -. include .-> UC01",
        "  UC06 -. include .-> UC01",
    ]
    return "\n".join(lines)


ACTIVITY = {
    "UC01": [
        "Mở FitnessApp",
        "Chọn đăng nhập / đăng ký",
        "Nhập thông tin xác thực",
        "Clerk xác thực thông tin",
        "Ứng dụng nhận session token",
        "Backend giải mã JWT và lấy userId",
        "Điều hướng vào màn hình chính",
    ],
    "UC02": [
        "Mở modal tạo kế hoạch AI",
        "Nhập thông tin cá nhân và mục tiêu",
        "Gửi request đến FastAPI Plan Service",
        "Validate input",
        "Tính BMI, BMR, TDEE, target calories, macro",
        "Sinh workout plan và meal plan",
        "Map response thành AIPlan",
        "Lưu kế hoạch qua Backend API",
        "Hiển thị kế hoạch",
    ],
    "UC03": [
        "Mở Home screen",
        "Tải latest AI plan nếu cần",
        "Chọn ngày trong tuần",
        "Hiển thị bài tập và thực đơn",
        "Tick hoàn thành bài tập",
        "Lưu completedExerciseIds theo ngày",
        "Kiểm tra đã hoàn thành tất cả bài tập",
        "Hiển thị modal chúc mừng nếu hoàn thành",
    ],
    "UC04": [
        "Mở My Plan screen",
        "Hiển thị chỉ số sức khỏe và thống kê tuần",
        "Chọn tab Workout hoặc Meal",
        "Mở editor khẩu phần món ăn",
        "Nhập số gram mới",
        "Kiểm tra giá trị hợp lệ",
        "Tính lại calories và macro",
        "Cập nhật state cục bộ",
    ],
    "UC05": [
        "Mở Library / Exercises / Foods",
        "Nhập keyword hoặc chọn filter",
        "Gửi request đến Backend API",
        "Backend tạo MongoDB filter",
        "MongoDB trả về kết quả",
        "Hiển thị danh sách dạng card",
        "Mở detail sheet của item",
    ],
    "UC06": [
        "Mở chat bubble",
        "Nhập câu hỏi",
        "Gửi message đến Backend API",
        "Truy xuất knowledge context",
        "Gọi OpenAI hoặc Anthropic",
        "Nhận phản hồi AI",
        "Hiển thị câu trả lời",
    ],
}


def plantuml_activity(uc: dict) -> str:
    lines = ["@startuml", f"title Activity Diagram - {uc['id']} {uc['name']}", "start"]
    for step in ACTIVITY[uc["id"]]:
        lines.append(f":{step};")
        if uc["id"] == "UC01" and step == "Clerk xác thực thông tin":
            lines += ['if (Thông tin hợp lệ?) then (Có)', 'else (Không)', ':Hiển thị lỗi xác thực;', 'stop', 'endif']
        if uc["id"] == "UC02" and step == "Validate input":
            lines += ['if (Dữ liệu hợp lệ?) then (Có)', 'else (Không)', ':Trả lỗi validation;', 'stop', 'endif']
        if uc["id"] == "UC03" and step == "Tải latest AI plan nếu cần":
            lines += ['if (Có kế hoạch?) then (Có)', 'else (Không)', ':Hiển thị nút tạo kế hoạch AI;', 'stop', 'endif']
        if uc["id"] == "UC04" and step == "Kiểm tra giá trị hợp lệ":
            lines += ['if (Serving hợp lệ?) then (Có)', 'else (Không)', ':Đóng editor hoặc bỏ qua thay đổi;', 'stop', 'endif']
        if uc["id"] == "UC05" and step == "MongoDB trả về kết quả":
            lines += ['if (Có kết quả?) then (Có)', 'else (Không)', ':Hiển thị empty state;', 'stop', 'endif']
        if uc["id"] == "UC06" and step == "Gọi OpenAI hoặc Anthropic":
            lines += ['if (AI provider phản hồi?) then (Có)', 'else (Không)', ':Hiển thị lỗi chatbot;', 'stop', 'endif']
    lines += ["stop", "@enduml"]
    return "\n".join(lines)


def mermaid_activity(uc: dict) -> str:
    lines = ["flowchart TD", "  Start([Start])"]
    prev = "Start"
    for i, step in enumerate(ACTIVITY[uc["id"]], 1):
        node = f"S{i}"
        lines.append(f'  {node}["{step}"]')
        lines.append(f"  {prev} --> {node}")
        prev = node
    lines.append("  End([End])")
    lines.append(f"  {prev} --> End")
    return "\n".join(lines)


SEQUENCES = {
    "UC01": [
        ("User", "MobileApp", "Mở app và nhập thông tin đăng nhập"),
        ("MobileApp", "Clerk", "Authenticate"),
        ("Clerk", "MobileApp", "Return session token"),
        ("MobileApp", "BackendAPI", "Request protected data with JWT"),
        ("BackendAPI", "BackendAPI", "Decode JWT and extract sub"),
        ("BackendAPI", "MobileApp", "Return user data"),
        ("MobileApp", "User", "Show main tabs"),
    ],
    "UC02": [
        ("User", "MobileApp", "Submit plan form"),
        ("MobileApp", "PlanService", "POST /generate"),
        ("PlanService", "MLArtifacts", "Use trained models and metadata"),
        ("PlanService", "MobileApp", "Return generated plan"),
        ("MobileApp", "MobileApp", "Map response to AIPlan"),
        ("MobileApp", "BackendAPI", "POST /api/ai-plan"),
        ("BackendAPI", "MongoDB", "Upsert SavedAIPlan"),
        ("MongoDB", "BackendAPI", "Save result"),
        ("BackendAPI", "MobileApp", "Success"),
        ("MobileApp", "User", "Display plan"),
    ],
    "UC03": [
        ("User", "MobileApp", "Open Home screen"),
        ("MobileApp", "BackendAPI", "GET /api/ai-plan/latest if needed"),
        ("BackendAPI", "MongoDB", "Find SavedAIPlan"),
        ("MongoDB", "BackendAPI", "Return plan"),
        ("BackendAPI", "MobileApp", "Return planData"),
        ("User", "MobileApp", "Select day and complete exercise"),
        ("MobileApp", "BackendAPI", "POST /api/completions"),
        ("BackendAPI", "MongoDB", "Upsert DayCompletion"),
        ("BackendAPI", "MobileApp", "Return success"),
        ("MobileApp", "User", "Update UI"),
    ],
    "UC04": [
        ("User", "MobileApp", "Open My Plan"),
        ("MobileApp", "BackendAPI", "GET /api/ai-plan/latest if needed"),
        ("BackendAPI", "MongoDB", "Retrieve SavedAIPlan"),
        ("MongoDB", "BackendAPI", "Return planData"),
        ("BackendAPI", "MobileApp", "Return plan"),
        ("User", "MobileApp", "Edit food serving"),
        ("MobileApp", "ZustandStore", "Update AIPlan state"),
        ("MobileApp", "MobileApp", "Recalculate nutrition by ratio"),
        ("MobileApp", "User", "Show updated meal"),
    ],
    "UC05": [
        ("User", "MobileApp", "Apply filters/search"),
        ("MobileApp", "BackendAPI", "GET /api/exercises or /api/foods"),
        ("BackendAPI", "MongoDB", "Query with filters and pagination"),
        ("MongoDB", "BackendAPI", "Return matching documents"),
        ("BackendAPI", "MobileApp", "Return items and total"),
        ("MobileApp", "User", "Render cards"),
        ("User", "MobileApp", "Tap item"),
        ("MobileApp", "User", "Show detail sheet"),
    ],
    "UC06": [
        ("User", "MobileApp", "Send chat message"),
        ("MobileApp", "BackendAPI", "POST /api/chatbot or /api/ai/chat"),
        ("BackendAPI", "BackendAPI", "Retrieve knowledge context"),
        ("BackendAPI", "AIProvider", "Send prompt and context"),
        ("AIProvider", "BackendAPI", "Return response"),
        ("BackendAPI", "MobileApp", "Return reply/stream"),
        ("MobileApp", "User", "Display answer"),
    ],
}


def plantuml_sequence(uc: dict) -> str:
    names = {
        "User": "Người dùng",
        "MobileApp": "Mobile App",
        "Clerk": "Clerk",
        "BackendAPI": "Backend API",
        "MongoDB": "MongoDB",
        "PlanService": "FastAPI Plan Service",
        "MLArtifacts": "ML Artifacts",
        "ZustandStore": "Zustand Store",
        "AIProvider": "OpenAI / Anthropic",
    }
    actors = []
    for a, b, _ in SEQUENCES[uc["id"]]:
        actors.extend([a, b])
    unique = []
    for a in actors:
        if a not in unique:
            unique.append(a)
    lines = ["@startuml", f"title Sequence Diagram - {uc['id']} {uc['name']}"]
    for a in unique:
        kw = "actor" if a == "User" else "participant"
        lines.append(f'{kw} "{names[a]}" as {a}')
    for a, b, msg in SEQUENCES[uc["id"]]:
        lines.append(f"{a} -> {b}: {msg}")
    lines.append("@enduml")
    return "\n".join(lines)


def mermaid_sequence(uc: dict) -> str:
    lines = ["sequenceDiagram"]
    for a, b, msg in SEQUENCES[uc["id"]]:
        lines.append(f"  {a}->>{b}: {msg}")
    return "\n".join(lines)


def plantuml_erd() -> str:
    return """@startuml
hide circle
skinparam linetype ortho
entity "User" as User {
  * _id : ObjectId
  --
  * clerkId : string
  * name : string
  * email : string
  height : number
  age : number
  gender : string
  fitnessLevel : string
  activityLevel : string
  goal : string
}

entity "SavedAIPlan" as SavedAIPlan {
  * _id : ObjectId
  --
  * userId : string
  * planData : Mixed
  createdAt : Date
  updatedAt : Date
}

entity "Exercise" as Exercise {
  * _id : ObjectId
  --
  * exercise_id : string
  name : string
  name_vi : string
  location : string[]
  muscle_group : string
  equipment : string
  difficulty : string
  calories_burn_per_min : number
}

entity "Food" as Food {
  * _id : ObjectId
  --
  * name : string
  category : string
  calories_100g : number
  protein_100g : number
  carb_100g : number
  fat_100g : number
  fiber_100g : number
}

entity "UserSchedule" as UserSchedule {
  * _id : ObjectId
  --
  * userId : string
  * weekStart : Date
  days[] : ScheduleDay
}

entity "Progress" as Progress {
  * _id : ObjectId
  --
  * userId : string
  * date : Date
  weight : number
  caloriesEaten : number
  caloriesBurned : number
}

entity "DayCompletion" as DayCompletion {
  * _id : ObjectId
  --
  * userId : string
  * date : string
  completedExerciseIds : string[]
}

User ||--o{ SavedAIPlan : saves
User ||--o{ UserSchedule : owns
User ||--o{ Progress : tracks
User ||--o{ DayCompletion : completes
UserSchedule }o--o{ Exercise : references
UserSchedule }o--o{ Food : references
@enduml"""


def mermaid_erd() -> str:
    return """erDiagram
  USER ||--o{ SAVED_AI_PLAN : saves
  USER ||--o{ USER_SCHEDULE : owns
  USER ||--o{ PROGRESS : tracks
  USER ||--o{ DAY_COMPLETION : completes
  USER_SCHEDULE }o--o{ EXERCISE : references
  USER_SCHEDULE }o--o{ FOOD : references

  USER {
    string _id
    string clerkId
    string name
    string email
    number height
    number age
    string gender
    string fitnessLevel
    string activityLevel
    string goal
  }

  SAVED_AI_PLAN {
    string _id
    string userId
    mixed planData
    date createdAt
    date updatedAt
  }

  EXERCISE {
    string _id
    string exercise_id
    string name
    string name_vi
    string muscle_group
    string equipment
    string difficulty
    number calories_burn_per_min
  }

  FOOD {
    string _id
    string name
    string category
    number calories_100g
    number protein_100g
    number carb_100g
    number fat_100g
    number fiber_100g
  }

  USER_SCHEDULE {
    string _id
    string userId
    date weekStart
    array days
  }

  PROGRESS {
    string _id
    string userId
    date date
    number weight
    number caloriesEaten
    number caloriesBurned
  }

  DAY_COMPLETION {
    string _id
    string userId
    string date
    array completedExerciseIds
  }"""


def markdown_specs() -> str:
    lines = [
        "# Chapter 3 UML Diagrams - FitnessApp",
        "",
        "Tài liệu này liệt kê use case, đặc tả use case và các file diagram tương ứng bằng PlantUML và Mermaid.",
        "",
        "## Danh Sách Use Case",
        "",
        "| ID | Use case | Actor | Thành phần liên quan |",
        "|---|---|---|---|",
    ]
    for uc in USECASES:
        lines.append(f"| {uc['id']} | {uc['name']} | {uc['actor']} | {', '.join(uc['components'])} |")
    lines += ["", "## Đặc Tả Use Case", ""]
    for uc in USECASES:
        lines += [
            f"### {uc['id']}. {uc['name']}",
            "",
            f"- **Actor chính:** {uc['actor']}",
            f"- **Mục tiêu:** {uc['goal']}",
            f"- **Điều kiện trước:** {uc['pre']}",
            f"- **Điều kiện sau:** {uc['post']}",
            "- **Luồng chính:**",
        ]
        for i, step in enumerate(uc["main"], 1):
            lines.append(f"  {i}. {step}")
        lines.append("- **Luồng thay thế / ngoại lệ:**")
        for item in uc["alt"]:
            lines.append(f"  - {item}")
        lines += [
            "- **File PlantUML:**",
            f"  - `plantuml/{slug(uc)}_activity.puml`",
            f"  - `plantuml/{slug(uc)}_sequence.puml`",
            "- **File Mermaid:**",
            f"  - `mermaid/{slug(uc)}_activity.mmd`",
            f"  - `mermaid/{slug(uc)}_sequence.mmd`",
            "",
        ]
    lines += [
        "## Diagram Tổng Quan",
        "",
        "- Use case overview:",
        "  - `plantuml/usecase_overview.puml`",
        "  - `mermaid/usecase_overview.mmd`",
        "- ERD:",
        "  - `plantuml/erd.puml`",
        "  - `mermaid/erd.mmd`",
    ]
    return "\n".join(lines)


def main() -> None:
    BASE.mkdir(parents=True, exist_ok=True)
    PUML.mkdir(parents=True, exist_ok=True)
    MMD.mkdir(parents=True, exist_ok=True)

    write(BASE / "README.md", markdown_specs())
    write(PUML / "usecase_overview.puml", plantuml_usecase())
    write(MMD / "usecase_overview.mmd", mermaid_usecase())
    write(PUML / "erd.puml", plantuml_erd())
    write(MMD / "erd.mmd", mermaid_erd())

    for uc in USECASES:
        s = slug(uc)
        write(PUML / f"{s}_activity.puml", plantuml_activity(uc))
        write(PUML / f"{s}_sequence.puml", plantuml_sequence(uc))
        write(MMD / f"{s}_activity.mmd", mermaid_activity(uc))
        write(MMD / f"{s}_sequence.mmd", mermaid_sequence(uc))

    print(BASE.resolve())


if __name__ == "__main__":
    main()
