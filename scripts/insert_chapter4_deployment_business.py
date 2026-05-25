from __future__ import annotations

import copy
import shutil
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET


TARGET = Path("BaoCao_DATN_NguyenHau_AnhHoang2.docx")
BACKUP = Path("BaoCao_DATN_NguyenHau_AnhHoang2.backup_before_chapter4.docx")
FALLBACK = Path("BaoCao_DATN_NguyenHau_AnhHoang2_with_chapter4.docx")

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
            ET.SubElement(tc_pr, q("tcW"), {q("w"): "3600", q("type"): "dxa"})
            tc.append(para(cell))
    return tbl


def text_of(el: ET.Element) -> str:
    return "".join(t.text or "" for t in el.findall(".//w:t", NS)).strip()


def style_of(el: ET.Element) -> str | None:
    p_style = el.find("./w:pPr/w:pStyle", NS)
    return p_style.attrib.get(q("val")) if p_style is not None else None


def chapter4() -> list[ET.Element]:
    els: list[ET.Element] = []
    add = els.append

    add(para("DEPLOYMENT AND BUSINESS MODELS", "Heading1"))

    add(para("4.1. Deployment Results", "Heading2"))
    add(para(
        "The FitnessApp prototype was deployed and tested in a local development environment with three main runtime components: the Expo React Native mobile application, the Node.js Express backend API, and the Python FastAPI plan generation service. MongoDB was used as the main database for storing user-related data, exercise data, food data, saved AI plans, schedules, and completion records.",
        "NormalWeb",
    ))
    add(table([
        ["Component", "Deployment Result"],
        ["Mobile Application", "Expo React Native application with tab navigation, authentication, AI plan generation modal, home plan view, library, my plan, profile, and chatbot UI."],
        ["Backend API", "Node.js Express server running REST APIs for users, exercises, foods, schedules, saved AI plans, completions, progress, and chatbot."],
        ["AI Plan Service", "FastAPI service that receives user input, calculates health metrics, and generates seven-day workout and meal plans."],
        ["Database", "MongoDB collections for User, Exercise, Food, SavedAIPlan, UserSchedule, Progress, and DayCompletion."],
    ]))
    add(caption("Figure 4.1 Deployment architecture of FitnessApp prototype"))
    add(para(
        "The deployed prototype demonstrates the core user journey: signing in, entering personal information, generating an AI plan, viewing daily workouts and meals, marking workout completion, browsing exercise and food libraries, and interacting with the AI assistant.",
        "NormalWeb",
    ))

    add(para("4.2. Functional Demo and Case Study", "Heading2"))
    add(para(
        "The main demo scenario focuses on a beginner user who wants to lose weight and train at home. The user provides basic body information and selects the goal, activity level, training level, workout location, and number of workout days per week. The system then generates a personalized weekly plan.",
        "NormalWeb",
    ))
    add(table([
        ["Demo Step", "Expected Result"],
        ["Sign in", "The user is authenticated through Clerk and enters the main application."],
        ["Generate AI plan", "The app sends user input to the FastAPI service and receives health metrics, workout plan, and meal plan."],
        ["View Home screen", "The selected day displays workout exercises, meal items, calories, and completion controls."],
        ["View My Plan", "The full weekly workout and meal plan is displayed with BMI, BMR, TDEE, target calories, macros, and weekly summary."],
        ["Browse Library", "Exercises and foods can be filtered, searched, and opened in detail sheets."],
        ["Use Chatbot", "The user can ask fitness, nutrition, or app-related questions and receive AI-generated answers."],
    ]))
    add(caption("Figure 4.2 Demo flow of FitnessApp core functions"))
    add(para(
        "Case study result: with the selected goal and profile information, FitnessApp calculates the user's target calories and macro distribution, then creates a plan that combines workout days, rest days, and meal suggestions. This reduces the manual effort required to research exercises and build a meal plan from scratch.",
        "NormalWeb",
    ))

    add(para("4.3. Testing, Evaluation, and User Feedback", "Heading2"))
    add(para(
        "Testing was performed based on the main MVP workflows. The objective was to verify that the system can generate plans correctly, persist data, display content properly, and support daily usage scenarios. Since the product is still at prototype stage, feedback was collected mainly through internal testing and scenario-based evaluation.",
        "NormalWeb",
    ))
    add(table([
        ["Test Scenario", "Evaluation Result"],
        ["Authentication", "The application can obtain a Clerk session token and send authenticated API requests."],
        ["AI plan generation", "The FastAPI service returns BMI, BMR, TDEE, target calories, workout plan, meal plan, weekly summary, and explanation."],
        ["Saved plan loading", "The latest AI plan can be saved to MongoDB and loaded again when the application restarts."],
        ["Daily completion", "Completed exercise IDs are stored by user and date."],
        ["Library filtering", "Exercise and food lists can be filtered by location, level, meal type, category, and goal suitability."],
        ["Chatbot", "The chatbot can answer application usage and basic fitness/nutrition questions when API keys are configured."],
    ]))
    add(para(
        "The prototype feedback indicates that the most valuable function is the ability to generate a complete workout and meal plan in one flow. Users can quickly see what to train and what to eat without manually combining data from multiple applications.",
        "NormalWeb",
    ))

    add(para("4.4. Efficiency Analysis", "Heading2"))
    add(para(
        "FitnessApp improves efficiency by automating several tasks that users normally perform manually, such as calculating target calories, selecting exercises, estimating workout calories, choosing meals, and organizing a weekly schedule.",
        "NormalWeb",
    ))
    add(table([
        ["Aspect", "Effectiveness"],
        ["Time saving", "A weekly workout and meal plan can be generated in a few seconds instead of requiring manual research and planning."],
        ["Productivity improvement", "Users can focus on executing the daily plan rather than designing the plan themselves."],
        ["Cost reduction", "The application provides basic guidance without requiring an immediate personal trainer or nutrition coach for every user."],
        ["Accuracy improvement", "BMI, BMR, TDEE, target calories, macros, and food nutrition values are calculated consistently instead of relying on manual estimation."],
    ]))
    add(para(
        "Although the application does not replace professional medical or coaching advice, it provides a structured starting point for users who need practical and personalized fitness guidance.",
        "NormalWeb",
    ))

    add(para("4.5. Startup and Commercialization Orientation", "Heading2"))
    add(para(
        "FitnessApp has commercialization potential in the HealthTech and FitnessTech markets. The startup direction can follow Lean Startup, Business Model Canvas, and Design Thinking principles to validate product-market fit before scaling.",
        "NormalWeb",
    ))
    add(para("Lean Startup orientation:", "NormalWeb"))
    for item in [
        "Build: release an MVP with AI plan generation, daily tracking, libraries, and chatbot support.",
        "Measure: track active users, plan generation rate, weekly plan completion, library usage, chatbot usage, and user retention.",
        "Learn: improve model recommendations, user onboarding, meal personalization, and progress tracking based on feedback.",
    ]:
        add(list_para(item))
    add(para("Business Model Canvas summary:", "NormalWeb"))
    add(table([
        ["Canvas Block", "FitnessApp Direction"],
        ["Customer Segments", "Beginners, busy office workers, students, people wanting fat loss, weight gain, or body recomposition."],
        ["Value Proposition", "Personalized AI workout and meal plans, Vietnamese food data, simple daily guidance, and AI assistant support."],
        ["Channels", "Mobile app stores, social media, fitness communities, universities, gyms, and online marketing."],
        ["Customer Relationships", "Self-service app, chatbot support, personalized reminders, and future community features."],
        ["Revenue Streams", "Freemium model, premium AI plans, advanced analytics, coach marketplace, gym partnerships, and nutrition packages."],
        ["Key Resources", "Mobile app, backend platform, AI models, food/exercise datasets, user data, and brand trust."],
        ["Key Activities", "Model improvement, content enrichment, user acquisition, customer support, and data privacy management."],
        ["Key Partners", "Gyms, personal trainers, nutritionists, universities, health communities, and cloud providers."],
        ["Cost Structure", "Cloud hosting, AI API usage, development, marketing, data collection, and maintenance."],
    ]))
    add(para("Design Thinking orientation:", "NormalWeb"))
    for item in [
        "Empathize: understand the difficulty of beginners in choosing exercises and meals.",
        "Define: users need a simple plan that combines training and nutrition without complex setup.",
        "Ideate: generate personalized plans, meal serving adjustment, chatbot support, and progress tracking.",
        "Prototype: build the current Expo, Express, MongoDB, and FastAPI MVP.",
        "Test: collect feedback, measure retention, and improve the recommendation workflow.",
    ]:
        add(list_para(item))

    add(para("4.6. Summary", "Heading2"))
    add(para(
        "This chapter presented the deployment results, demo workflow, testing evaluation, efficiency analysis, and business model orientation of FitnessApp. The prototype proves that an AI-based fitness application can generate practical personalized workout and meal plans, reduce planning effort, and support users in daily execution. The proposed startup direction can begin with a Lean Startup MVP and gradually expand toward a commercial HealthTech platform.",
        "NormalWeb",
    ))
    return els


def main() -> None:
    if not TARGET.exists():
        raise FileNotFoundError(TARGET)
    if not BACKUP.exists():
        shutil.copy2(TARGET, BACKUP)

    with zipfile.ZipFile(TARGET, "r") as zin:
        files = {name: zin.read(name) for name in zin.namelist()}
    root = ET.fromstring(files["word/document.xml"])
    body = root.find("w:body", NS)
    if body is None:
        raise RuntimeError("Cannot find document body")
    children = list(body)

    if any(text_of(c) == "DEPLOYMENT AND BUSINESS MODELS" for c in children if c.tag == q("p")):
        print("Chapter 4 already exists; no changes made.")
        return

    insert_at = None
    for i, child in enumerate(children):
        if child.tag == q("p") and style_of(child) == "Title" and text_of(child).upper() == "CONCLUSIONS AND SUGGESTIONS":
            insert_at = i
            break
    if insert_at is None:
        raise RuntimeError("Cannot locate CONCLUSIONS AND SUGGESTIONS")

    body[:] = [copy.deepcopy(c) for c in (children[:insert_at] + chapter4() + children[insert_at:])]
    files["word/document.xml"] = ET.tostring(root, encoding="utf-8", xml_declaration=True)

    if "word/settings.xml" in files:
        settings = ET.fromstring(files["word/settings.xml"])
    else:
        settings = ET.Element(q("settings"))
    upd = settings.find(q("updateFields"))
    if upd is None:
        upd = ET.SubElement(settings, q("updateFields"))
    upd.set(q("val"), "true")
    files["word/settings.xml"] = ET.tostring(settings, encoding="utf-8", xml_declaration=True)

    tmp = TARGET.with_suffix(".tmp.docx")
    with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED) as zout:
        for name, data in files.items():
            zout.writestr(name, data)

    try:
        tmp.replace(TARGET)
        print(TARGET.resolve())
    except PermissionError:
        shutil.copy2(tmp, FALLBACK)
        tmp.unlink(missing_ok=True)
        print(f"Target is locked. Wrote fallback: {FALLBACK.resolve()}")
    print(BACKUP.resolve())


if __name__ == "__main__":
    main()
