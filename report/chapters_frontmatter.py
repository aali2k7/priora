"""
Front matter modules for Priora Academic Report.
Includes Title Page, Certificate, Declaration, Acknowledgment, Abstract, TOC, LOT, LOF.
"""

from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from report_content import (
    STUDENT_NAME, ROLL_NUMBER, FACULTY_GUIDE, DEPARTMENT, UNIVERSITY, DEGREE,
    ACADEMIC_YEAR, SUBMISSION_DATE, TITLE, SUBTITLE, CERTIFICATE_TEXT,
    DECLARATION_TEXT, ACKNOWLEDGMENT_TEXT, ABSTRACT_TEXT, KEYWORDS,
    TOC_ITEMS, LOT_ITEMS, LOF_ITEMS
)
from generate_full_report import (
    format_paragraph, format_cell_p, add_body_p, add_heading_1, add_heading_2,
    set_cell_background, set_cell_padding, set_table_styling
)

COLOR_PRIMARY = RGBColor(15, 23, 42)
COLOR_HEADING = RGBColor(0, 0, 0)
COLOR_NAVY = RGBColor(30, 58, 138)
COLOR_MUTED = RGBColor(71, 85, 105)

def build_title_page(doc):
    # Spacing from top
    p_top = doc.add_paragraph()
    format_paragraph(p_top, space_after=18, space_before=24, align=WD_ALIGN_PARAGRAPH.CENTER)

    p_proj = doc.add_paragraph()
    format_paragraph(p_proj, space_after=12, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_proj = p_proj.add_run("PROJECT REPORT\nON")
    r_proj.font.name = 'Times New Roman'
    r_proj.font.size = Pt(13)
    r_proj.font.bold = True
    r_proj.font.color.rgb = COLOR_HEADING

    p_title = doc.add_paragraph()
    format_paragraph(p_title, space_after=12, line_spacing=1.2, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_title = p_title.add_run(f'"{TITLE}"')
    r_title.font.name = 'Times New Roman'
    r_title.font.size = Pt(17)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_NAVY

    p_sub = doc.add_paragraph()
    format_paragraph(p_sub, space_after=32, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_sub = p_sub.add_run(SUBTITLE)
    r_sub.font.name = 'Times New Roman'
    r_sub.font.size = Pt(11)
    r_sub.font.italic = True
    r_sub.font.color.rgb = COLOR_MUTED

    p_subm = doc.add_paragraph()
    format_paragraph(p_subm, space_after=12, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_subm = p_subm.add_run("Submitted in partial fulfillment of the requirements\nfor the award of the degree of")
    r_subm.font.name = 'Times New Roman'
    r_subm.font.size = Pt(11.5)
    r_subm.font.color.rgb = COLOR_PRIMARY

    p_deg = doc.add_paragraph()
    format_paragraph(p_deg, space_after=36, line_spacing=1.2, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_deg = p_deg.add_run(DEGREE)
    r_deg.font.name = 'Times New Roman'
    r_deg.font.size = Pt(13)
    r_deg.font.bold = True
    r_deg.font.color.rgb = COLOR_HEADING

    # Student and Guide Table
    tbl = doc.add_table(rows=1, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(3.2)
    tbl.columns[1].width = Inches(3.2)

    cell_left = tbl.cell(0, 0)
    p_l = cell_left.paragraphs[0]
    format_paragraph(p_l, space_after=4, align=WD_ALIGN_PARAGRAPH.LEFT)
    r_l1 = p_l.add_run("Submitted by:\n")
    r_l1.font.name = 'Times New Roman'
    r_l1.font.size = Pt(11)
    r_l1.font.italic = True
    r_l2 = p_l.add_run(f"{STUDENT_NAME}\n")
    r_l2.font.name = 'Times New Roman'
    r_l2.font.size = Pt(12)
    r_l2.font.bold = True
    r_l3 = p_l.add_run(f"Roll No: {ROLL_NUMBER}")
    r_l3.font.name = 'Times New Roman'
    r_l3.font.size = Pt(11)

    cell_right = tbl.cell(0, 1)
    p_r = cell_right.paragraphs[0]
    format_paragraph(p_r, space_after=4, align=WD_ALIGN_PARAGRAPH.RIGHT)
    r_r1 = p_r.add_run("Under the guidance of:\n")
    r_r1.font.name = 'Times New Roman'
    r_r1.font.size = Pt(11)
    r_r1.font.italic = True
    r_r2 = p_r.add_run(f"{FACULTY_GUIDE}\n")
    r_r2.font.name = 'Times New Roman'
    r_r2.font.size = Pt(12)
    r_r2.font.bold = True
    r_r3 = p_r.add_run(f"{DEPARTMENT}")
    r_r3.font.name = 'Times New Roman'
    r_r3.font.size = Pt(11)

    p_bot_sp = doc.add_paragraph()
    format_paragraph(p_bot_sp, space_after=36, align=WD_ALIGN_PARAGRAPH.CENTER)

    p_inst = doc.add_paragraph()
    format_paragraph(p_inst, space_after=4, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_inst1 = p_inst.add_run(f"{DEPARTMENT}\n{UNIVERSITY}\n")
    r_inst1.font.name = 'Times New Roman'
    r_inst1.font.size = Pt(13)
    r_inst1.font.bold = True
    r_inst1.font.color.rgb = COLOR_HEADING

    p_date = doc.add_paragraph()
    format_paragraph(p_date, space_after=0, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_date = p_date.add_run(f"Academic Year {ACADEMIC_YEAR} • {SUBMISSION_DATE}")
    r_date.font.name = 'Times New Roman'
    r_date.font.size = Pt(11)
    r_date.font.italic = True
    r_date.font.color.rgb = COLOR_MUTED

    doc.add_page_break()

def build_certificate_page(doc):
    p_inst = doc.add_paragraph()
    format_paragraph(p_inst, space_after=6, space_before=12, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_inst = p_inst.add_run(f"{UNIVERSITY.upper()}\n{DEPARTMENT.upper()}")
    r_inst.font.name = 'Times New Roman'
    r_inst.font.size = Pt(13)
    r_inst.font.bold = True
    r_inst.font.color.rgb = COLOR_HEADING

    p_title = doc.add_paragraph()
    format_paragraph(p_title, space_after=24, space_before=18, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_title = p_title.add_run("CERTIFICATE")
    r_title.font.name = 'Times New Roman'
    r_title.font.size = Pt(16)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_HEADING

    add_body_p(doc, CERTIFICATE_TEXT, space_after=48)

    # Signatures table
    tbl = doc.add_table(rows=1, cols=3)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(2.1)
    tbl.columns[1].width = Inches(2.1)
    tbl.columns[2].width = Inches(2.1)

    sigs = [
        (tbl.cell(0, 0), f"_____________________\n{FACULTY_GUIDE}\nProject Guide\n{DEPARTMENT}"),
        (tbl.cell(0, 1), f"_____________________\n[Head of Department]\nHead of Department\n{DEPARTMENT}"),
        (tbl.cell(0, 2), f"_____________________\n[Dean, SoT]\nDean\n{DEPARTMENT}"),
    ]
    for cell, text in sigs:
        p = cell.paragraphs[0]
        format_paragraph(p, space_after=0, line_spacing=1.2, align=WD_ALIGN_PARAGRAPH.CENTER)
        r = p.add_run(text)
        r.font.name = 'Times New Roman'
        r.font.size = Pt(10.5)
        r.font.color.rgb = COLOR_PRIMARY

    p_sp = doc.add_paragraph()
    format_paragraph(p_sp, space_after=24)

    p_ext = doc.add_paragraph()
    format_paragraph(p_ext, space_after=0, align=WD_ALIGN_PARAGRAPH.LEFT)
    r_ext = p_ext.add_run("External Examiner: _____________________________      Date: ______________")
    r_ext.font.name = 'Times New Roman'
    r_ext.font.size = Pt(11)

    doc.add_page_break()

def build_declaration_page(doc):
    p_title = doc.add_paragraph()
    format_paragraph(p_title, space_after=24, space_before=18, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_title = p_title.add_run("DECLARATION")
    r_title.font.name = 'Times New Roman'
    r_title.font.size = Pt(16)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_HEADING

    add_body_p(doc, DECLARATION_TEXT, space_after=36)

    p_sig = doc.add_paragraph()
    format_paragraph(p_sig, space_after=6, align=WD_ALIGN_PARAGRAPH.RIGHT)
    r_sig = p_sig.add_run(f"_____________________________\n{STUDENT_NAME}\nRoll Number: {ROLL_NUMBER}\n{DEPARTMENT}\n{UNIVERSITY}")
    r_sig.font.name = 'Times New Roman'
    r_sig.font.size = Pt(11)
    r_sig.font.color.rgb = COLOR_PRIMARY

    p_dt = doc.add_paragraph()
    format_paragraph(p_dt, space_after=0, align=WD_ALIGN_PARAGRAPH.LEFT)
    r_dt = p_dt.add_run(f"Place: Hyderabad, Telangana\nDate: {SUBMISSION_DATE}")
    r_dt.font.name = 'Times New Roman'
    r_dt.font.size = Pt(11)

    doc.add_page_break()

def build_acknowledgment_page(doc):
    p_title = doc.add_paragraph()
    format_paragraph(p_title, space_after=24, space_before=18, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_title = p_title.add_run("ACKNOWLEDGMENT")
    r_title.font.name = 'Times New Roman'
    r_title.font.size = Pt(16)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_HEADING

    add_body_p(doc, ACKNOWLEDGMENT_TEXT, space_after=36)

    p_sig = doc.add_paragraph()
    format_paragraph(p_sig, space_after=0, align=WD_ALIGN_PARAGRAPH.RIGHT)
    r_sig = p_sig.add_run(f"{STUDENT_NAME}\n(Roll No: {ROLL_NUMBER})")
    r_sig.font.name = 'Times New Roman'
    r_sig.font.size = Pt(11)
    r_sig.font.bold = True

    doc.add_page_break()

def build_abstract_page(doc):
    p_title = doc.add_paragraph()
    format_paragraph(p_title, space_after=14, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_title = p_title.add_run("ABSTRACT")
    r_title.font.name = 'Times New Roman'
    r_title.font.size = Pt(16)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_HEADING

    # Abstract paragraphs
    paras = ABSTRACT_TEXT.split("\n\n")
    for para in paras:
        add_body_p(doc, para, space_after=6)

    p_kw = doc.add_paragraph()
    format_paragraph(p_kw, space_after=0, space_before=8, align=WD_ALIGN_PARAGRAPH.LEFT)
    r_kw_title = p_kw.add_run("Keywords: ")
    r_kw_title.font.name = 'Times New Roman'
    r_kw_title.font.size = Pt(11)
    r_kw_title.font.bold = True
    r_kw_title.font.color.rgb = COLOR_NAVY

    r_kw = p_kw.add_run(KEYWORDS)
    r_kw.font.name = 'Times New Roman'
    r_kw.font.size = Pt(10)
    r_kw.font.italic = True
    r_kw.font.color.rgb = COLOR_PRIMARY

    doc.add_page_break()

def build_toc_page(doc):
    p_title = doc.add_paragraph()
    format_paragraph(p_title, space_after=12, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_title = p_title.add_run("TABLE OF CONTENTS")
    r_title.font.name = 'Times New Roman'
    r_title.font.size = Pt(16)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_HEADING

    tbl = doc.add_table(rows=len(TOC_ITEMS) + 1, cols=3)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(1.35)
    tbl.columns[1].width = Inches(4.35)
    tbl.columns[2].width = Inches(0.65)

    # Header Row
    headers = [("Chapter", Inches(1.35)), ("Title", Inches(4.35)), ("Page", Inches(0.65))]
    for i, (h, w) in enumerate(headers):
        cell = tbl.cell(0, i)
        cell.width = w
        set_cell_background(cell, "EBF3FA")
        set_cell_padding(cell, top=35, bottom=35, left=50, right=50)
        p = cell.paragraphs[0]
        format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if i!=1 else WD_ALIGN_PARAGRAPH.LEFT)
        r = p.add_run(h)
        r.font.name = 'Times New Roman'
        r.font.size = Pt(10)
        r.font.bold = True

    for row_idx, (num, name, page) in enumerate(TOC_ITEMS, start=1):
        c0 = tbl.cell(row_idx, 0)
        c1 = tbl.cell(row_idx, 1)
        c2 = tbl.cell(row_idx, 2)

        c0.width = Inches(1.35)
        c1.width = Inches(4.35)
        c2.width = Inches(0.65)

        set_cell_padding(c0, top=20, bottom=20, left=50, right=50)
        set_cell_padding(c1, top=20, bottom=20, left=50, right=50)
        set_cell_padding(c2, top=20, bottom=20, left=50, right=50)

        is_major = ("." not in num) or (num in ["REFERENCES", "APPENDIX I", "APPENDIX II"])

        p0 = c0.paragraphs[0]
        format_cell_p(p0, align=WD_ALIGN_PARAGRAPH.LEFT)
        r0 = p0.add_run(num)
        r0.font.name = 'Times New Roman'
        r0.font.size = Pt(9.5 if not is_major else 10)
        r0.font.bold = is_major

        p1 = c1.paragraphs[0]
        format_cell_p(p1, align=WD_ALIGN_PARAGRAPH.LEFT)
        r1 = p1.add_run(name)
        r1.font.name = 'Times New Roman'
        r1.font.size = Pt(9.5 if not is_major else 10)
        r1.font.bold = is_major

        p2 = c2.paragraphs[0]
        format_cell_p(p2, align=WD_ALIGN_PARAGRAPH.RIGHT)
        r2 = p2.add_run(page)
        r2.font.name = 'Times New Roman'
        r2.font.size = Pt(9.5 if not is_major else 10)
        r2.font.bold = is_major

    set_table_styling(tbl)
    doc.add_page_break()

def build_lot_page(doc):
    p_title = doc.add_paragraph()
    format_paragraph(p_title, space_after=8, space_before=0, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_title = p_title.add_run("LIST OF TABLES")
    r_title.font.name = 'Times New Roman'
    r_title.font.size = Pt(16)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_HEADING

    tbl = doc.add_table(rows=len(LOT_ITEMS) + 1, cols=3)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(1.2)
    tbl.columns[1].width = Inches(4.5)
    tbl.columns[2].width = Inches(0.8)

    headers = ["Table No.", "Title of the Table", "Page"]
    for i, h in enumerate(headers):
        cell = tbl.cell(0, i)
        set_cell_background(cell, "EBF3FA")
        set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
        p = cell.paragraphs[0]
        format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if i!=1 else WD_ALIGN_PARAGRAPH.LEFT)
        r = p.add_run(h)
        r.font.name = 'Times New Roman'
        r.font.size = Pt(9.5)
        r.font.bold = True

    for row_idx, (num, name, page) in enumerate(LOT_ITEMS, start=1):
        c0 = tbl.cell(row_idx, 0)
        c1 = tbl.cell(row_idx, 1)
        c2 = tbl.cell(row_idx, 2)
        set_cell_padding(c0, top=16, bottom=16, left=50, right=50)
        set_cell_padding(c1, top=16, bottom=16, left=50, right=50)
        set_cell_padding(c2, top=16, bottom=16, left=50, right=50)

        p0 = c0.paragraphs[0]
        format_cell_p(p0)
        r0 = p0.add_run(num)
        r0.font.name = 'Times New Roman'
        r0.font.size = Pt(9.0)

        p1 = c1.paragraphs[0]
        format_cell_p(p1)
        r1 = p1.add_run(name)
        r1.font.name = 'Times New Roman'
        r1.font.size = Pt(9.0)

        p2 = c2.paragraphs[0]
        format_cell_p(p2, align=WD_ALIGN_PARAGRAPH.RIGHT)
        r2 = p2.add_run(page)
        r2.font.name = 'Times New Roman'
        r2.font.size = Pt(9.0)

    set_table_styling(tbl)
    doc.add_page_break()

def build_lof_page(doc):
    p_title = doc.add_paragraph()
    format_paragraph(p_title, space_after=8, space_before=0, align=WD_ALIGN_PARAGRAPH.CENTER)
    r_title = p_title.add_run("LIST OF FIGURES")
    r_title.font.name = 'Times New Roman'
    r_title.font.size = Pt(16)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_HEADING

    tbl = doc.add_table(rows=len(LOF_ITEMS) + 1, cols=3)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.columns[0].width = Inches(1.2)
    tbl.columns[1].width = Inches(4.5)
    tbl.columns[2].width = Inches(0.8)

    headers = ["Figure No.", "Title of the Figure", "Page"]
    for i, h in enumerate(headers):
        cell = tbl.cell(0, i)
        set_cell_background(cell, "EBF3FA")
        set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
        p = cell.paragraphs[0]
        format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if i!=1 else WD_ALIGN_PARAGRAPH.LEFT)
        r = p.add_run(h)
        r.font.name = 'Times New Roman'
        r.font.size = Pt(9.5)
        r.font.bold = True

    for row_idx, (num, name, page) in enumerate(LOF_ITEMS, start=1):
        c0 = tbl.cell(row_idx, 0)
        c1 = tbl.cell(row_idx, 1)
        c2 = tbl.cell(row_idx, 2)
        set_cell_padding(c0, top=16, bottom=16, left=50, right=50)
        set_cell_padding(c1, top=16, bottom=16, left=50, right=50)
        set_cell_padding(c2, top=16, bottom=16, left=50, right=50)

        p0 = c0.paragraphs[0]
        format_cell_p(p0)
        r0 = p0.add_run(num)
        r0.font.name = 'Times New Roman'
        r0.font.size = Pt(9.0)

        p1 = c1.paragraphs[0]
        format_cell_p(p1)
        r1 = p1.add_run(name)
        r1.font.name = 'Times New Roman'
        r1.font.size = Pt(9.0)

        p2 = c2.paragraphs[0]
        format_cell_p(p2, align=WD_ALIGN_PARAGRAPH.RIGHT)
        r2 = p2.add_run(page)
        r2.font.name = 'Times New Roman'
        r2.font.size = Pt(9.0)

    set_table_styling(tbl)

print("Front matter generator compiled.")
