from __future__ import annotations

import copy
import importlib.util
import shutil
import zipfile
from pathlib import Path
import xml.etree.ElementTree as ET


TARGET = Path("BaoCao_DATN_NguyenHau_AnhHoang1.backup_before_usecases.docx")
BACKUP = Path("BaoCao_DATN_NguyenHau_AnhHoang1.backup_before_usecases.before_plantuml_mermaid.docx")
FALLBACK = Path("BaoCao_DATN_NguyenHau_AnhHoang1.backup_before_usecases_with_plantuml_mermaid.docx")
GEN_SCRIPT = Path("scripts/generate_chapter3_uml_docs.py")
DOCS = Path("docs/chapter3_uml")

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
NS = {"w": W}
ET.register_namespace("w", W)


def q(name: str) -> str:
    return f"{{{W}}}{name}"


def load_generator():
    spec = importlib.util.spec_from_file_location("chapter3_uml_generator", GEN_SCRIPT)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load {GEN_SCRIPT}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def para(text: str, style: str | None = None) -> ET.Element:
    p = ET.Element(q("p"))
    if style:
        ppr = ET.SubElement(p, q("pPr"))
        ET.SubElement(ppr, q("pStyle"), {q("val"): style})
    r = ET.SubElement(p, q("r"))
    t = ET.SubElement(r, q("t"), {"{http://www.w3.org/XML/1998/namespace}space": "preserve"})
    t.text = text
    return p


def code_para(text: str) -> ET.Element:
    p = ET.Element(q("p"))
    ppr = ET.SubElement(p, q("pPr"))
    ET.SubElement(ppr, q("shd"), {q("fill"): "F2F2F2"})
    ET.SubElement(ppr, q("spacing"), {q("after"): "0", q("line"): "220", q("lineRule"): "auto"})
    r = ET.SubElement(p, q("r"))
    rpr = ET.SubElement(r, q("rPr"))
    ET.SubElement(rpr, q("rFonts"), {q("ascii"): "Courier New", q("hAnsi"): "Courier New"})
    ET.SubElement(rpr, q("sz"), {q("val"): "18"})
    t = ET.SubElement(r, q("t"), {"{http://www.w3.org/XML/1998/namespace}space": "preserve"})
    t.text = text
    return p


def code_block(text: str) -> list[ET.Element]:
    return [code_para(line) for line in text.splitlines()]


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
            ET.SubElement(tc_pr, q("tcW"), {q("w"): "3200", q("type"): "dxa"})
            tc.append(para(cell))
    return tbl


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


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8").strip()


def spec_table(uc: dict) -> ET.Element:
    return table([
        ["Use Case ID", uc["id"]],
        ["Use Case Name", uc["name"]],
        ["Primary Actor", uc["actor"]],
        ["Goal", uc["goal"]],
        ["Preconditions", uc["pre"]],
        ["Postconditions", uc["post"]],
        ["Main Flow", "\n".join(f"{i}. {s}" for i, s in enumerate(uc["main"], 1))],
        ["Alternative / Exception Flow", "\n".join(f"- {s}" for s in uc["alt"])],
        ["Related Components", ", ".join(uc["components"])],
    ])


def additions(mod) -> list[ET.Element]:
    els: list[ET.Element] = []
    add = els.append

    add(para("3.7. Use Case Modeling and Specification", "Heading2"))
    add(para(
        "This section describes the main use cases of FitnessApp and provides formal use case specifications. The diagrams are provided in both PlantUML and Mermaid syntax so that they can be rendered into images or edited later.",
        "NormalWeb",
    ))
    add(table([
        ["Use Case ID", "Use Case Name", "Primary Actor", "Related Components"],
        *[[uc["id"], uc["name"], uc["actor"], ", ".join(uc["components"])] for uc in mod.USECASES],
    ]))
    for uc in mod.USECASES:
        add(para(f"{uc['id']}. {uc['name']}", "Heading2"))
        add(spec_table(uc))

    add(para("3.8. PlantUML Diagrams", "Heading2"))
    add(para(
        "The following PlantUML source blocks define the use case overview, activity diagrams, sequence diagrams, and ERD for FitnessApp.",
        "NormalWeb",
    ))
    add(para("3.8.1. Use Case Overview - PlantUML", "Heading2"))
    els.extend(code_block(read_text(DOCS / "plantuml/usecase_overview.puml")))
    for uc in mod.USECASES:
        uc_slug = mod.slug(uc)
        add(para(f"3.8.{int(uc['id'][2:]) + 1}. {uc['id']} Activity Diagram - PlantUML", "Heading2"))
        els.extend(code_block(read_text(DOCS / f"plantuml/{uc_slug}_activity.puml")))
        add(para(f"3.8.{int(uc['id'][2:]) + 1}. {uc['id']} Sequence Diagram - PlantUML", "Heading2"))
        els.extend(code_block(read_text(DOCS / f"plantuml/{uc_slug}_sequence.puml")))
    add(para("3.8.8. Entity Relationship Diagram - PlantUML", "Heading2"))
    els.extend(code_block(read_text(DOCS / "plantuml/erd.puml")))

    add(para("3.9. Mermaid Diagrams", "Heading2"))
    add(para(
        "The following Mermaid source blocks provide the same diagrams in Mermaid syntax. These can be rendered directly in Markdown tools that support Mermaid.",
        "NormalWeb",
    ))
    add(para("3.9.1. Use Case Overview - Mermaid", "Heading2"))
    els.extend(code_block(read_text(DOCS / "mermaid/usecase_overview.mmd")))
    for uc in mod.USECASES:
        uc_slug = mod.slug(uc)
        add(para(f"3.9.{int(uc['id'][2:]) + 1}. {uc['id']} Activity Diagram - Mermaid", "Heading2"))
        els.extend(code_block(read_text(DOCS / f"mermaid/{uc_slug}_activity.mmd")))
        add(para(f"3.9.{int(uc['id'][2:]) + 1}. {uc['id']} Sequence Diagram - Mermaid", "Heading2"))
        els.extend(code_block(read_text(DOCS / f"mermaid/{uc_slug}_sequence.mmd")))
    add(para("3.9.8. Entity Relationship Diagram - Mermaid", "Heading2"))
    els.extend(code_block(read_text(DOCS / "mermaid/erd.mmd")))

    return els


def main() -> None:
    if not TARGET.exists():
        raise FileNotFoundError(TARGET)
    if not DOCS.exists():
        raise FileNotFoundError(DOCS)
    mod = load_generator()

    if not BACKUP.exists():
        shutil.copy2(TARGET, BACKUP)

    with zipfile.ZipFile(TARGET, "r") as zin:
        files = {name: zin.read(name) for name in zin.namelist()}

    root = ET.fromstring(files["word/document.xml"])
    body = root.find("w:body", NS)
    if body is None:
        raise RuntimeError("Cannot find document body")
    children = list(body)

    if any(text_of(c) == "3.7. Use Case Modeling and Specification" for c in children if c.tag == q("p")):
        print("PlantUML/Mermaid section already exists; no changes made.")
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

    new_children = children[:insert_at] + additions(mod) + children[insert_at:]
    body[:] = [copy.deepcopy(child) for child in new_children]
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
