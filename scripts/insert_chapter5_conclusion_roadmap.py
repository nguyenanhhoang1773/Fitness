from __future__ import annotations

import copy
import shutil
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET


TARGET = Path("BaoCao_DATN_NguyenHau_AnhHoang3.docx")
BACKUP = Path("BaoCao_DATN_NguyenHau_AnhHoang3.backup_before_chapter5.docx")
FALLBACK = Path("BaoCao_DATN_NguyenHau_AnhHoang3_with_chapter5.docx")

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


def chapter5() -> list[ET.Element]:
    els: list[ET.Element] = []
    add = els.append

    add(para("CONCLUSION AND PRODUCT ROADMAP", "Heading1"))

    add(para("5.1. Main Achievements", "Heading2"))
    add(para(
        "The project successfully developed a working MVP of FitnessApp, an AI-powered mobile application that supports personalized workout and nutrition planning. The system combines a React Native mobile application, a Node.js Express backend, MongoDB database, and a Python FastAPI plan generation service. This architecture proves that the proposed solution can operate as an integrated fitness platform rather than a single standalone recommendation module.",
        "NormalWeb",
    ))
    add(table([
        ["Achievement", "Result"],
        ["Mobile application", "Implemented core screens including Home, Library, My Plan, Profile, plan generation modal, detail sheets, and chatbot UI."],
        ["Backend API", "Implemented APIs for users, exercises, foods, schedules, saved AI plans, completions, progress, and chatbot support."],
        ["AI plan generation", "Generated seven-day workout and meal plans based on user profile, goal, activity level, training level, and workout location."],
        ["Health metrics", "Calculated BMI, BMR, TDEE, target calories, and macronutrient distribution."],
        ["Data management", "Stored user data, food data, exercise data, saved plans, completion records, and progress records in MongoDB."],
        ["Startup orientation", "Proposed business model direction using Lean Startup, Business Model Canvas, and Design Thinking."],
    ]))

    add(para("5.2. Innovation Value and Practical Applicability", "Heading2"))
    add(para(
        "The innovation value of FitnessApp lies in combining workout planning and nutrition planning into one personalized AI-driven workflow. Instead of asking users to manually research exercises, calculate calories, and build meal plans, the system generates an initial structured plan automatically and presents it in a mobile-friendly daily interface.",
        "NormalWeb",
    ))
    for item in [
        "Personalization: recommendations are generated from user-specific information such as age, gender, height, weight, activity level, goal, training level, and workout location.",
        "Vietnamese context: the food dataset includes Vietnamese meals, making the product more practical for local users.",
        "Integrated workflow: the application supports plan generation, plan viewing, daily completion tracking, food/exercise discovery, and chatbot support in one product.",
        "Practical deployment: the system can run locally for testing and can be extended to cloud deployment with MongoDB Atlas and hosted backend services.",
    ]:
        add(list_para(item))
    add(para(
        "In practice, FitnessApp can support beginners, students, office workers, and general users who need a simple starting point for fitness planning. It is also suitable as a foundation for future HealthTech or FitnessTech commercialization.",
        "NormalWeb",
    ))

    add(para("5.3. Limitations", "Heading2"))
    add(para(
        "Although the MVP has achieved its core objectives, several limitations remain. These limitations are important for evaluating the current product honestly and defining the next development phase.",
        "NormalWeb",
    ))
    add(table([
        ["Limitation", "Description"],
        ["Recommendation accuracy", "The generated plans are useful as a starting point but have not been clinically validated or reviewed by certified trainers and nutritionists."],
        ["User feedback loop", "The current version does not yet include a complete mechanism for users to rate plan quality or provide structured feedback to improve recommendations."],
        ["Progress analytics", "Long-term analytics, trend charts, and goal achievement prediction are still limited."],
        ["Device integration", "The system has not integrated wearable devices such as smartwatches, step counters, or heart-rate sensors."],
        ["Exercise technique validation", "The application does not yet support movement recognition or form correction using computer vision."],
        ["Production hardening", "Security, monitoring, rate limiting, cloud deployment, and backup policies require further improvement before production release."],
    ]))

    add(para("5.4. Recommendations", "Heading2"))
    add(para(
        "To improve product quality, the next phase should focus on validating recommendation results, strengthening the feedback loop, improving deployment reliability, and expanding personalization. The following recommendations are proposed:",
        "NormalWeb",
    ))
    for item in [
        "Collect user feedback after each generated plan and use it to evaluate plan usefulness, difficulty, meal suitability, and adherence.",
        "Collaborate with fitness trainers and nutritionists to review the generated plans and improve safety and professional quality.",
        "Add progress dashboards with weight trends, calorie trends, workout completion rates, and weekly consistency scores.",
        "Improve the AI model by using more user behavior data, richer exercise metadata, and more localized food nutrition data.",
        "Prepare production deployment with secure environment variables, HTTPS, CORS restrictions, monitoring, logging, and database backups.",
    ]:
        add(list_para(item))

    add(para("5.5. Future Product Roadmap", "Heading2"))
    add(para(
        "The product roadmap is divided into short-term, mid-term, and long-term development stages. This roadmap follows the Lean Startup approach: build a focused MVP, measure user behavior and feedback, then improve the product based on validated learning.",
        "NormalWeb",
    ))
    add(table([
        ["Phase", "Roadmap"],
        ["Short-term", "Stabilize MVP, fix UI/API issues, improve onboarding, add user feedback forms, add better plan regeneration options, and prepare cloud deployment."],
        ["Mid-term", "Add progress charts, reminders, personalized notifications, plan rating, advanced filters, richer food/exercise images, and trainer-reviewed plan templates."],
        ["Long-term", "Integrate wearable devices, computer vision for exercise form checking, coach marketplace, community features, premium subscriptions, and B2B partnerships with gyms or wellness programs."],
    ]))
    add(para(
        "From a business perspective, FitnessApp can start with a freemium model. Basic plan generation and library browsing can remain free, while advanced AI plans, progress analytics, trainer-reviewed programs, and personalized coaching can become premium features.",
        "NormalWeb",
    ))

    add(para("5.6. Final Conclusion", "Heading2"))
    add(para(
        "In conclusion, FitnessApp demonstrates the feasibility of applying AI and mobile technologies to personalized fitness and nutrition planning. The project has delivered a working MVP with clear system architecture, practical features, and commercial potential. While the current product still has limitations in validation, analytics, and production readiness, it provides a strong foundation for future development into a scalable HealthTech and FitnessTech platform.",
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

    if any(text_of(c) == "CONCLUSION AND PRODUCT ROADMAP" for c in children if c.tag == q("p")):
        print("Chapter 5 already exists; no changes made.")
        return

    start = end = None
    for i, child in enumerate(children):
        if child.tag == q("p") and style_of(child) == "Title" and text_of(child).upper() == "CONCLUSIONS AND SUGGESTIONS":
            start = i
            break
    if start is None:
        for i, child in enumerate(children):
            if child.tag == q("p") and style_of(child) == "Title" and text_of(child).upper() == "REFERENCES":
                start = i
                break
    if start is None:
        raise RuntimeError("Cannot locate insertion point")

    for j in range(start + 1, len(children)):
        if children[j].tag == q("p") and style_of(children[j]) == "Title" and text_of(children[j]).upper() == "REFERENCES":
            end = j
            break
    if end is None:
        end = start

    body[:] = [copy.deepcopy(c) for c in (children[:start] + chapter5() + children[end:])]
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
