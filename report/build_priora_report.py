"""
Master Build Script for Priora Academic Project Report.
Assembles Front Matter, Chapters 1-5, References, and Appendices into Priora_Project_Report.docx.
Converts to Priora_Project_Report.pdf via Apple Pages AppleScript.
"""

import os
import sys
import subprocess
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

from generate_full_report import add_page_number_field
from chapters_frontmatter import (
    build_title_page, build_certificate_page, build_declaration_page,
    build_acknowledgment_page, build_abstract_page, build_toc_page,
    build_lot_page, build_lof_page
)
from chapter_1 import build_chapter_1
from chapter_2 import build_chapter_2
from chapter_3 import build_chapter_3
from chapter_4 import build_chapter_4
from chapter_5_and_backmatter import (
    build_chapter_5, build_references, build_appendix_1, build_appendix_2
)

REPORT_DIR = os.path.dirname(os.path.abspath(__file__))
DOCX_PATH = os.path.join(REPORT_DIR, "Priora_Project_Report.docx")
PDF_PATH = os.path.join(REPORT_DIR, "Priora_Project_Report.pdf")

def configure_section(section, page_fmt="lowerRoman", start_num=1):
    section.page_width = Inches(8.27)   # A4
    section.page_height = Inches(11.69) # A4
    section.top_margin = Inches(1.0)
    section.bottom_margin = Inches(1.0)
    section.left_margin = Inches(1.0)
    section.right_margin = Inches(1.0)

    sectPr = section._sectPr
    pgNumType = sectPr.find(qn('w:pgNumType'))
    if pgNumType is None:
        pgNumType = OxmlElement('w:pgNumType')
        sectPr.append(pgNumType)
    pgNumType.set(qn('w:fmt'), page_fmt)
    if start_num is not None:
        pgNumType.set(qn('w:start'), str(start_num))

    footer = section.footer
    footer.is_linked_to_previous = False
    p_ft = footer.paragraphs[0]
    p_ft.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_ft.text = ""
    r_num = p_ft.add_run()
    r_num.font.name = 'Times New Roman'
    r_num.font.size = Pt(10)
    r_num.font.color.rgb = RGBColor(100, 116, 139)
    add_page_number_field(r_num)

def generate_docx():
    print("[1/3] Initializing Word document...")
    doc = docx.Document()

    # Section 1: Front Matter (Roman page numbers i, ii, iii...)
    sect1 = doc.sections[0]
    configure_section(sect1, page_fmt="lowerRoman", start_num=1)

    print("  -> Adding Title Page...")
    build_title_page(doc)
    print("  -> Adding Certificate...")
    build_certificate_page(doc)
    print("  -> Adding Declaration...")
    build_declaration_page(doc)
    print("  -> Adding Acknowledgment...")
    build_acknowledgment_page(doc)
    print("  -> Adding Abstract...")
    build_abstract_page(doc)
    print("  -> Adding Table of Contents...")
    build_toc_page(doc)
    print("  -> Adding List of Tables...")
    build_lot_page(doc)
    print("  -> Adding List of Figures...")
    build_lof_page(doc)

    # Section 2: Main Body (Arabic page numbers 1, 2, 3...)
    print("[2/3] Adding Section 2 (Main Report Chapters)...")
    sect2 = doc.add_section()
    configure_section(sect2, page_fmt="decimal", start_num=1)

    print("  -> Building Chapter 1: Introduction...")
    build_chapter_1(doc)
    print("  -> Building Chapter 2: Literature and Technology Review...")
    build_chapter_2(doc)
    print("  -> Building Chapter 3: Methodology and System Design...")
    build_chapter_3(doc)
    print("  -> Building Chapter 4: Results and Discussion...")
    build_chapter_4(doc)
    print("  -> Building Chapter 5: Conclusion and Future Work...")
    build_chapter_5(doc)
    print("  -> Building References (IEEE Style)...")
    build_references(doc)
    print("  -> Building Appendix I: Architectural Diagrams...")
    build_appendix_1(doc)
    print("  -> Building Appendix II: Technical Details & Schemas...")
    build_appendix_2(doc)

    print(f"  -> Saving document to {DOCX_PATH}...")
    doc.save(DOCX_PATH)
    file_size_kb = os.path.getsize(DOCX_PATH) / 1024
    print(f"[SUCCESS] Priora_Project_Report.docx created successfully ({file_size_kb:.1f} KB).")

def convert_docx_to_pdf_pages():
    print("[3/3] Exporting DOCX to PDF via Apple Pages...")
    applescript = f'''
set docPath to POSIX file "{DOCX_PATH}"
set pdfPath to POSIX file "{PDF_PATH}"
tell application "Pages"
    set theDoc to open docPath
    export theDoc to pdfPath as PDF
    close theDoc saving no
end tell
'''
    try:
        res = subprocess.run(["osascript", "-e", applescript], capture_output=True, text=True, check=True)
        if os.path.exists(PDF_PATH):
            pdf_size_kb = os.path.getsize(PDF_PATH) / 1024
            print(f"[SUCCESS] Priora_Project_Report.pdf created via Pages ({pdf_size_kb:.1f} KB).")
            return True
        else:
            print("[WARN] Pages script finished but PDF not found.")
            return False
    except Exception as e:
        print(f"[ERROR] Pages conversion failed: {e}")
        return False

if __name__ == "__main__":
    generate_docx()
    convert_docx_to_pdf_pages()
