from __future__ import annotations

import copy
import shutil
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET


DOCX = Path("BaoCao_DATN_NguyenHau_AnhHoang1.docx")
BACKUP = Path("BaoCao_DATN_NguyenHau_AnhHoang1.backup_before_usecases.docx")

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
NS = {"w": W}
ET.register_namespace("w", W)


def q(name: str) -> str:
    return f"{{{W}}}{name}"


def para(text: str, style: str | None = None) -> ET.Element:
    p = ET.Element(q("p"))
    if style:
        ppr = ET.SubElement(p, q("pPr"))
        ET.SubElement(ppr, q("pStyle"), {q("val"): style})
    r = ET.SubElement(p, q("r"))
    t = ET.SubElement(r, q("t"), {"{http://www.w3.org/XML/1998/namespace}space": "preserve"})
    t.text = text
    return p


def list_para(text: str) -> ET.Element:
    return para(text, "ListParagraph")


def caption(text: str) -> ET.Element:
    return para(text, "Caption")


def text_of(el: ET.Element) -> str:
    return "".join(t.text or "" for t in el.findall(".//w:t", NS)).strip()


def style_of(el: ET.Element) -> str | None:
    p_style = el.find("./w:pPr/w:pStyle", NS)
    return p_style.attrib.get(q("val")) if p_style is not None else None


def set_text(el: ET.Element, value: str) -> None:
    texts = el.findall(".//w:t", NS)
    if not texts:
        return
    texts[0].text = value
    for t in texts[1:]:
        t.text = ""


def table(rows: list[list[str]]) -> ET.Element:
    tbl = ET.Element(q("tbl"))
    tbl_pr = ET.SubElement(tbl, q("tblPr"))
    ET.SubElement(tbl_pr, q("tblW"), {q("w"): "0", q("type"): "auto"})
    borders = ET.SubElement(tbl_pr, q("tblBorders"))
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        ET.SubElement(borders, q(edge), {q("val"): "single", q("sz"): "4", q("space"): "0", q("color"): "auto"})
    for row in rows:
        tr = ET.SubElement(tbl, q("tr"))
        for cell in row:
            tc = ET.SubElement(tr, q("tc"))
            tc_pr = ET.SubElement(tc, q("tcPr"))
            ET.SubElement(tc_pr, q("tcW"), {q("w"): "4200", q("type"): "dxa"})
            tc.append(para(cell))
    return tbl


def code_block(text: str) -> list[ET.Element]:
    out: list[ET.Element] = []
    for line in text.splitlines():
        p = ET.Element(q("p"))
        ppr = ET.SubElement(p, q("pPr"))
        ET.SubElement(ppr, q("shd"), {q("fill"): "F2F2F2"})
        r = ET.SubElement(p, q("r"))
        rpr = ET.SubElement(r, q("rPr"))
        ET.SubElement(rpr, q("rFonts"), {q("ascii"): "Courier New", q("hAnsi"): "Courier New"})
        ET.SubElement(rpr, q("sz"), {q("val"): "20"})
        t = ET.SubElement(r, q("t"), {"{http://www.w3.org/XML/1998/namespace}space": "preserve"})
        t.text = line
        out.append(p)
    return out


def usecase_spec(code: str, name: str, actor: str, goal: str, pre: str, post: str, main: str, alt: str) -> ET.Element:
    return table([
        ["Use Case ID", code],
        ["Use Case Name", name],
        ["Primary Actor", actor],
        ["Goal", goal],
        ["Preconditions", pre],
        ["Postconditions", post],
        ["Main Flow", main],
        ["Alternative / Exception Flow", alt],
    ])


def diagram_pair(uc: str, activity: str, sequence: str) -> list[ET.Element]:
    els: list[ET.Element] = []
    els.append(caption(f"Figure 3 - Activity Diagram for {uc}"))
    els.extend(code_block(activity))
    els.append(caption(f"Figure 3 - Sequence Diagram for {uc}"))
    els.extend(code_block(sequence))
    return els


def additions() -> list[ET.Element]:
    els: list[ET.Element] = []
    add = els.append

    add(para("3.7. Use Case Modeling", "Heading2"))
    add(para(
        "Use case modeling is used to describe how external actors interact with FitnessApp. The main actor is the authenticated mobile user. External systems include Clerk for authentication, the Node.js API server, MongoDB, the FastAPI plan generation service, and AI providers such as OpenAI and Anthropic.",
        "NormalWeb",
    ))
    add(table([
        ["Use Case ID", "Use Case Name", "Primary Actor", "Main System Components"],
        ["UC01", "Register and Login", "User", "Mobile App, Clerk, Backend API"],
        ["UC02", "Generate AI Workout and Meal Plan", "User", "Mobile App, FastAPI Plan Service, Backend API, MongoDB"],
        ["UC03", "View Daily Plan and Complete Workout", "User", "Mobile App, Backend API, MongoDB"],
        ["UC04", "View Weekly Plan and Edit Meal Serving", "User", "Mobile App, Zustand Store, Backend API"],
        ["UC05", "Browse Exercise and Food Library", "User", "Mobile App, Backend API, MongoDB"],
        ["UC06", "Chat with AI Fitness Assistant", "User", "Mobile App, Backend API, OpenAI / Anthropic"],
    ]))

    specs = [
        ("UC01", "Register and Login", "User",
         "Allow the user to securely access FitnessApp.",
         "The user has installed the mobile application and has an internet connection.",
         "The user is authenticated and can access protected features.",
         "1. User opens the application. 2. User chooses sign in or sign up. 3. Clerk verifies credentials. 4. Mobile app receives session token. 5. Backend identifies the user from the JWT subject.",
         "Invalid credentials or expired token causes the application to request login again."),
        ("UC02", "Generate AI Workout and Meal Plan", "User",
         "Generate a personalized seven-day workout and meal plan.",
         "The user is authenticated and provides body information, goal, activity level, training level, and workout location.",
         "The generated plan is displayed in the app and saved as the latest AI plan.",
         "1. User opens Generate Plan modal. 2. User enters profile and goal information. 3. App sends input to FastAPI Plan Service. 4. Service calculates BMI, BMR, TDEE, target calories, macros, workout plan, and meal plan. 5. App maps response and displays it. 6. App saves the plan through the backend API.",
         "If the plan service is unavailable, the app displays an error message and allows the user to retry."),
        ("UC03", "View Daily Plan and Complete Workout", "User",
         "Allow the user to follow the workout and meal plan for a selected day.",
         "The user has an existing AI plan.",
         "The selected day is displayed and completed exercises are saved.",
         "1. User opens Home screen. 2. App loads the latest saved plan if needed. 3. User selects a day from the week strip. 4. App displays exercises and meals. 5. User marks exercises as completed. 6. Completion data is saved by date.",
         "If completion saving fails, the app keeps the UI responsive and can retry when the API is available."),
        ("UC04", "View Weekly Plan and Edit Meal Serving", "User",
         "Allow the user to review the full weekly plan and adjust meal serving sizes.",
         "The user has an existing AI plan.",
         "The weekly plan is displayed and edited meal nutrition values are recalculated locally.",
         "1. User opens My Plan. 2. App displays metrics, weekly summary, workout tab, and meal tab. 3. User selects a meal item. 4. User edits serving grams. 5. App recalculates calories and macros according to the serving ratio.",
         "Invalid serving values are ignored or reset by closing the edit modal."),
        ("UC05", "Browse Exercise and Food Library", "User",
         "Allow the user to search and filter exercises and foods.",
         "Exercise and food datasets are available in MongoDB.",
         "The user sees matching library items and can open item details.",
         "1. User opens Library, Exercises, or Foods screen. 2. User applies filters or search keyword. 3. App calls the corresponding API. 4. Backend queries MongoDB. 5. App displays paginated cards and detail sheets.",
         "If no item matches, the application shows an empty state message."),
        ("UC06", "Chat with AI Fitness Assistant", "User",
         "Allow the user to ask questions about the app, workout, nutrition, and fitness concepts.",
         "The backend has access to the configured AI provider API key.",
         "The chatbot returns a useful response to the user.",
         "1. User opens the chat bubble. 2. User sends a message. 3. Backend retrieves relevant knowledge context. 4. Backend calls OpenAI or Anthropic. 5. Response is returned to the mobile app.",
         "If the AI provider is unavailable, the backend returns an error and the app can show a failure message."),
    ]
    for spec in specs:
        add(para(f"{spec[0]}. {spec[1]}", "Heading2"))
        add(usecase_spec(*spec))

    add(para("3.8. Activity and Sequence Diagrams", "Heading2"))
    add(para(
        "The following diagrams describe the main workflows of each use case. They are represented in UML-style textual notation so that they can be edited directly inside the report document.",
        "NormalWeb",
    ))

    diagrams = [
        ("UC01 - Register and Login",
         """Start
  |
  v
Open FitnessApp
  |
  v
Select Sign In / Sign Up
  |
  v
Enter credentials
  |
  v
[Clerk validates credentials]
  |-- invalid --> Show authentication error --> End
  |
  v
Receive session token
  |
  v
Backend decodes JWT subject as userId
  |
  v
Navigate to main tabs
  |
 End""",
         """User -> Mobile App: Open app and submit credentials
Mobile App -> Clerk: Authenticate user
Clerk -> Mobile App: Return session token
Mobile App -> Backend API: Request protected data with JWT
Backend API -> Backend API: Decode token and extract sub as userId
Backend API -> Mobile App: Return user-specific data
Mobile App -> User: Show main application"""),
        ("UC02 - Generate AI Workout and Meal Plan",
         """Start
  |
  v
Open Generate Plan modal
  |
  v
Enter age, gender, height, weight, goal, level, location
  |
  v
Submit generation request
  |
  v
FastAPI validates input
  |
  v
Calculate BMI, BMR, TDEE, target calories, macros
  |
  v
Generate workout plan and meal plan
  |
  v
[Generation success?]
  |-- no --> Show error and allow retry --> End
  |
  v
Display generated plan
  |
  v
Save latest plan to backend
  |
 End""",
         """User -> Mobile App: Fill plan form and tap Generate
Mobile App -> FastAPI Plan Service: POST /generate
FastAPI Plan Service -> ML Artifacts: Load/use trained models and metadata
FastAPI Plan Service -> Mobile App: Return health metrics, workout plan, meal plan
Mobile App -> Mobile App: Map response to AIPlan structure
Mobile App -> Backend API: POST /api/ai-plan
Backend API -> MongoDB: Upsert SavedAIPlan
MongoDB -> Backend API: Save result
Backend API -> Mobile App: Success
Mobile App -> User: Show plan"""),
        ("UC03 - View Daily Plan and Complete Workout",
         """Start
  |
  v
Open Home screen
  |
  v
[AI plan exists in local state?]
  |-- no --> Load latest plan from backend
  |
  v
Select day in week strip
  |
  v
Display exercises and meals
  |
  v
User checks completed exercise
  |
  v
Save completed exercise IDs by date
  |
  v
[All exercises completed?]
  |-- yes --> Show congratulation modal
  |-- no  --> Continue daily plan
  |
 End""",
         """User -> Mobile App: Open Home screen
Mobile App -> Backend API: GET /api/ai-plan/latest if local plan is empty
Backend API -> MongoDB: Find latest SavedAIPlan
MongoDB -> Backend API: Return plan
Backend API -> Mobile App: Return planData
User -> Mobile App: Select day and mark exercise complete
Mobile App -> Backend API: POST /api/completions
Backend API -> MongoDB: Upsert DayCompletion
Backend API -> Mobile App: Return success
Mobile App -> User: Update completion UI"""),
        ("UC04 - View Weekly Plan and Edit Meal Serving",
         """Start
  |
  v
Open My Plan screen
  |
  v
Load latest AI plan if needed
  |
  v
Display health metrics and weekly summary
  |
  v
Select Workout or Meal tab
  |
  v
Open meal serving editor
  |
  v
Enter new serving grams
  |
  v
[Valid serving?]
  |-- no --> Close editor without update --> End
  |
  v
Recalculate calories and macros
  |
  v
Update plan in local state
  |
 End""",
         """User -> Mobile App: Open My Plan
Mobile App -> Backend API: GET /api/ai-plan/latest if needed
Backend API -> MongoDB: Retrieve SavedAIPlan
MongoDB -> Backend API: Return planData
Backend API -> Mobile App: Return plan
User -> Mobile App: Edit food serving size
Mobile App -> Mobile App: Recalculate nutrition by serving ratio
Mobile App -> User: Display updated meal values"""),
        ("UC05 - Browse Exercise and Food Library",
         """Start
  |
  v
Open Library / Exercises / Foods screen
  |
  v
Select filters or enter keyword
  |
  v
Send list query to backend
  |
  v
Backend builds MongoDB filter
  |
  v
MongoDB returns matching items
  |
  v
[Items found?]
  |-- no --> Show empty state --> End
  |
  v
Display item cards
  |
  v
Open detail sheet
  |
 End""",
         """User -> Mobile App: Apply filters/search
Mobile App -> Backend API: GET /api/exercises or GET /api/foods
Backend API -> MongoDB: Query with filters, pagination, sorting
MongoDB -> Backend API: Return matching documents
Backend API -> Mobile App: Return items and total count
Mobile App -> User: Render cards
User -> Mobile App: Tap item
Mobile App -> User: Show detail sheet"""),
        ("UC06 - Chat with AI Fitness Assistant",
         """Start
  |
  v
Open chat bubble
  |
  v
Enter question
  |
  v
Send message to backend
  |
  v
Retrieve relevant knowledge context
  |
  v
Call AI provider
  |
  v
[AI response success?]
  |-- no --> Show failure message --> End
  |
  v
Return assistant answer
  |
  v
Display answer in chat UI
  |
 End""",
         """User -> Mobile App: Send chat message
Mobile App -> Backend API: POST /api/chatbot or /api/ai/chat
Backend API -> Backend API: Retrieve relevant knowledge chunks
Backend API -> OpenAI / Anthropic: Send prompt and context
OpenAI / Anthropic -> Backend API: Return assistant response
Backend API -> Mobile App: Return reply or stream
Mobile App -> User: Display chatbot answer"""),
    ]
    for uc, act, seq in diagrams:
        add(para(uc, "Heading2"))
        els.extend(diagram_pair(uc, act, seq))

    add(para("3.9. Entity Relationship Diagram", "Heading2"))
    add(para(
        "The ERD below summarizes the main data entities of FitnessApp and their relationships. Since MongoDB is a document database, some relationships are represented as embedded documents, while others are stored as ObjectId references.",
        "NormalWeb",
    ))
    els.extend(code_block(
        """+----------------+        +-------------------+
| User           | 1    * | SavedAIPlan       |
|----------------|--------|-------------------|
| _id            |        | _id               |
| clerkId        |        | userId            |
| name           |        | planData          |
| email          |        | createdAt         |
| height, age    |        | updatedAt         |
| goal, level    |        +-------------------+
+----------------+
        | 1
        | *
+----------------+        +-------------------+
| UserSchedule   | *    1 | Exercise          |
|----------------|--------|-------------------|
| _id            |        | _id               |
| userId         |        | exercise_id       |
| weekStart      |        | name, name_vi     |
| days[]         |        | muscle_group      |
| exercises[] ---+------> | difficulty        |
| foods[] -------+---+    | equipment         |
+----------------+   |    +-------------------+
                     |
                     | *    1
                     |    +-------------------+
                     +--> | Food              |
                          |-------------------|
                          | _id               |
                          | name              |
                          | category          |
                          | calories_100g     |
                          | protein_100g      |
                          | carb_100g         |
                          | fat_100g          |
                          +-------------------+

+----------------+        +-------------------+
| Progress       | *    1 | User              |
|----------------|--------|-------------------|
| _id            |        | userId/clerkId    |
| userId         |        +-------------------+
| date           |
| weight         |
| caloriesEaten  |
| caloriesBurned |
+----------------+

+----------------+        +-------------------+
| DayCompletion  | *    1 | User              |
|----------------|--------|-------------------|
| _id            |        | userId/clerkId    |
| userId         |        +-------------------+
| date           |
| completedIds[] |
+----------------+"""
    ))
    add(caption("Figure 3 - Entity Relationship Diagram of FitnessApp"))
    add(table([
        ["Relationship", "Description"],
        ["User - SavedAIPlan", "One user can have one latest saved AI plan that is updated over time."],
        ["User - UserSchedule", "One user can have multiple weekly schedules."],
        ["UserSchedule - Exercise", "A schedule day contains multiple scheduled exercises that reference Exercise documents."],
        ["UserSchedule - Food", "A schedule day contains multiple scheduled foods that reference Food documents."],
        ["User - Progress", "One user can create many daily progress records."],
        ["User - DayCompletion", "One user can have one completion record per date."],
    ]))
    return els


def main() -> None:
    if not DOCX.exists():
        raise FileNotFoundError(DOCX)
    if not BACKUP.exists():
        shutil.copy2(DOCX, BACKUP)

    with zipfile.ZipFile(DOCX, "r") as zin:
        files = {name: zin.read(name) for name in zin.namelist()}
    root = ET.fromstring(files["word/document.xml"])
    body = root.find("w:body", NS)
    if body is None:
        raise RuntimeError("Cannot find document body")
    children = list(body)

    # Avoid duplicate insertion if the script is run again.
    if any(text_of(c) == "3.7. Use Case Modeling" for c in children if c.tag == q("p")):
        print("Use case section already exists; no changes made.")
        return

    insert_at = None
    for i, child in enumerate(children):
        if child.tag == q("p") and style_of(child) == "Heading2" and text_of(child) == "3.7. UI/UX Design":
            insert_at = i
            break
    if insert_at is None:
        raise RuntimeError("Cannot locate insertion point: 3.7. UI/UX Design")

    replacements = {
        "3.7. UI/UX Design": "3.10. UI/UX Design",
        "3.8. Technologies Used": "3.11. Technologies Used",
        "3.9. MVP Development": "3.12. MVP Development",
        "3.10. Cloud Deployment Orientation": "3.13. Cloud Deployment Orientation",
        "3.11. Summary": "3.14. Summary",
    }
    for child in children:
        txt = text_of(child)
        if txt in replacements:
            set_text(child, replacements[txt])

    new_children = children[:insert_at] + additions() + children[insert_at:]
    body[:] = [copy.deepcopy(child) for child in new_children]
    files["word/document.xml"] = ET.tostring(root, encoding="utf-8", xml_declaration=True)

    # Ask Word to refresh fields such as table of contents.
    if "word/settings.xml" in files:
        settings = ET.fromstring(files["word/settings.xml"])
    else:
        settings = ET.Element(q("settings"))
    upd = settings.find(q("updateFields"))
    if upd is None:
        upd = ET.SubElement(settings, q("updateFields"))
    upd.set(q("val"), "true")
    files["word/settings.xml"] = ET.tostring(settings, encoding="utf-8", xml_declaration=True)

    tmp = DOCX.with_suffix(".tmp.docx")
    with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED) as zout:
        for name, data in files.items():
            zout.writestr(name, data)
    tmp.replace(DOCX)
    print(DOCX.resolve())
    print(BACKUP.resolve())


if __name__ == "__main__":
    main()
