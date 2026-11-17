"""
Script untuk menghasilkan 2 file formulir / lembar pengujian (Tester Sheet) BLANGKO / BELUM DIISI dalam format Microsoft Word (.docx):
1. GameTester/Laporan_Testing_Mobile.docx (Lembar Pengujian Khusus Smartphone / Mobile untuk Tester)
2. GameTester/Laporan_Testing_Multiplayer.docx (Lembar Pengujian Khusus Mabar / Multiplayer Co-op untuk Tester)

File ini siap dibagikan kepada teman-teman penguji (tester) untuk diisi saat sesi uji coba.

Proyek: Gim Edukasi Horor 3D "Ketiduran" (Escape School PAI Quiz)
Mata Pelajaran: Sistem Informatika, Jaringan, dan Aplikasi (SIJA) - SMK
Guru Pembimbing: Bu Kuri
Lead Developer: Alif & Tim Siswa SIJA
"""

import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

def set_cell_background(cell, hex_color):
    """Mengatur warna latar belakang sel tabel."""
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    """Mengatur padding margin dalam sel tabel (dalam dxa, 20 dxa = 1 pt)."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)

def set_table_borders(table, color="CBD5E1", sz="4", val="single"):
    """Mengatur border tipis rapi pada tabel."""
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)

def format_doc_defaults(doc, header_subtitle):
    """Menyetel margin, header, dan footer dokumen."""
    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.8)
        section.right_margin = Inches(0.8)
        
        # Header
        header = section.header
        hp = header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run(f"Gim 3D Ketiduran (SMK SIJA) | {header_subtitle}")
        hrun.font.name = "Calibri"
        hrun.font.size = Pt(8.5)
        hrun.font.color.rgb = RGBColor(148, 163, 184)
        
        # Footer
        footer = section.footer
        fp = footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.LEFT
        frun = fp.add_run("Lembar Pengujian Pengguna (Tester Worksheet) - Tugas Game SMK SIJA (Bu Kuri)")
        frun.font.name = "Calibri"
        frun.font.size = Pt(8.5)
        frun.font.color.rgb = RGBColor(148, 163, 184)

def add_heading_1(doc, text):
    """Menambahkan Heading 1 profesional bernuansa biru navy SMK SIJA."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.bold = True
    run.font.name = "Calibri"
    run.font.size = Pt(12.5)
    run.font.color.rgb = RGBColor(15, 76, 129)
    return p

def add_heading_2(doc, text):
    """Menambahkan Heading 2."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(9)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.bold = True
    run.font.name = "Calibri"
    run.font.size = Pt(11)
    run.font.color.rgb = RGBColor(30, 58, 138)
    return p

def add_body(doc, text, space_after=3, bold_prefix=None):
    """Menambahkan teks paragraf isi dengan tipografi standar."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        r_pre.bold = True
        r_pre.font.name = "Calibri"
        r_pre.font.size = Pt(9.5)
        r_pre.font.color.rgb = RGBColor(15, 23, 42)
    r = p.add_run(text)
    r.font.name = "Calibri"
    r.font.size = Pt(9.5)
    r.font.color.rgb = RGBColor(51, 65, 85)
    return p

def add_bullet(doc, text, bold_prefix=None):
    """Menambahkan item daftar bullet."""
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.15
    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        r_pre.bold = True
        r_pre.font.name = "Calibri"
        r_pre.font.size = Pt(9.5)
        r_pre.font.color.rgb = RGBColor(15, 23, 42)
    r = p.add_run(text)
    r.font.name = "Calibri"
    r.font.size = Pt(9.5)
    r.font.color.rgb = RGBColor(51, 65, 85)
    return p

def make_callout_box(doc, text, title="PETUNJUK PENGISIAN UNTUK TESTER", box_type="info"):
    """Membuat callout box berbingkai tebal di sisi kiri."""
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    
    cell = table.cell(0, 0)
    cell.width = Inches(6.9)
    
    if box_type == "info":
        bg_color = "EFF6FF"     # light blue
        border_color = "2563EB"
        title_color = RGBColor(30, 64, 175)
    elif box_type == "warning":
        bg_color = "FFFBEB"     # light amber
        border_color = "D97706"
        title_color = RGBColor(146, 64, 14)
    else:
        bg_color = "F8FAFC"
        border_color = "475569"
        title_color = RGBColor(51, 65, 85)

    set_cell_background(cell, bg_color)
    set_cell_margins(cell, top=120, bottom=120, left=180, right=180)
    
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:left w:val="single" w:sz="24" w:space="0" w:color="{border_color}"/>'
        f'<w:top w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'<w:bottom w:val="none"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    run_title = p.add_run(f"📋 {title}\n")
    run_title.bold = True
    run_title.font.size = Pt(9.5)
    run_title.font.name = "Calibri"
    run_title.font.color.rgb = title_color
    
    run_text = p.add_run(text)
    run_text.font.size = Pt(9)
    run_text.font.name = "Calibri"
    run_text.font.color.rgb = RGBColor(30, 41, 59)
    
    doc.add_paragraph().paragraph_format.space_after = Pt(4)

def add_header_block(doc, title, subtitle, doc_tag):
    """Membuat kop judul lembar formulir pengujian."""
    p_tag = doc.add_paragraph()
    p_tag.paragraph_format.space_before = Pt(0)
    p_tag.paragraph_format.space_after = Pt(2)
    run_tag = p_tag.add_run(f"FORMULIR PENGUJIAN LAPANGAN SISWA SMK SIJA | {doc_tag.upper()}")
    run_tag.bold = True
    run_tag.font.name = "Calibri"
    run_tag.font.size = Pt(9)
    run_tag.font.color.rgb = RGBColor(15, 76, 129)
    
    p_title = doc.add_paragraph()
    p_title.paragraph_format.space_before = Pt(0)
    p_title.paragraph_format.space_after = Pt(2)
    run_title = p_title.add_run(title)
    run_title.bold = True
    run_title.font.name = "Calibri"
    run_title.font.size = Pt(15)
    run_title.font.color.rgb = RGBColor(15, 76, 129)
    
    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.space_before = Pt(0)
    p_sub.paragraph_format.space_after = Pt(8)
    run_sub = p_sub.add_run(subtitle)
    run_sub.font.name = "Calibri"
    run_sub.font.size = Pt(10)
    run_sub.font.color.rgb = RGBColor(71, 85, 105)

def add_fillable_tester_profile(doc, fields):
    """Membuat tabel identitas tester yang siap diisi/diketik oleh penguji."""
    table = doc.add_table(rows=len(fields), cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color="CBD5E1", sz="4")
    
    col_widths = [Inches(2.3), Inches(4.6)]
    for i, (label, placeholder) in enumerate(fields):
        row = table.rows[i]
        
        c0 = row.cells[0]
        c0.width = col_widths[0]
        set_cell_background(c0, "F1F5F9")
        set_cell_margins(c0, top=70, bottom=70, left=120, right=120)
        p0 = c0.paragraphs[0]
        p0.paragraph_format.space_after = Pt(0)
        r0 = p0.add_run(label)
        r0.bold = True
        r0.font.name = "Calibri"
        r0.font.size = Pt(9)
        r0.font.color.rgb = RGBColor(30, 41, 59)
        
        c1 = row.cells[1]
        c1.width = col_widths[1]
        set_cell_background(c1, "FFFFFF")
        set_cell_margins(c1, top=70, bottom=70, left=120, right=120)
        p1 = c1.paragraphs[0]
        p1.paragraph_format.space_after = Pt(0)
        r1 = p1.add_run(placeholder)
        r1.font.name = "Calibri"
        r1.font.size = Pt(9)
        r1.font.color.rgb = RGBColor(100, 116, 139) # Muted gray for placeholder / blank
        
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

def add_checklist_table(doc, headers, data, col_widths, center_cols=None):
    """Membuat tabel pengujian checklist kosong siap diisi centang dan catatan oleh tester."""
    if center_cols is None:
        center_cols = []
    
    table = doc.add_table(rows=len(data) + 1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color="CBD5E1", sz="4")
    
    # Header Row
    hdr_row = table.rows[0]
    hdr_trPr = hdr_row._tr.get_or_add_trPr()
    hdr_trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
    hdr_trPr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
    
    for i, title in enumerate(headers):
        cell = hdr_row.cells[i]
        cell.width = col_widths[i]
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_background(cell, "0F4C81")
        set_cell_margins(cell, top=90, bottom=90, left=100, right=100)
        
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i in center_cols else WD_ALIGN_PARAGRAPH.LEFT
        run = p.add_run(title)
        run.bold = True
        run.font.name = "Calibri"
        run.font.size = Pt(9)
        run.font.color.rgb = RGBColor(255, 255, 255)
        
    # Data Rows
    for r_idx, row_data in enumerate(data):
        row = table.rows[r_idx + 1]
        row_trPr = row._tr.get_or_add_trPr()
        row_trPr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        bg_col = "FFFFFF" if r_idx % 2 == 0 else "F8FAFC"
        
        for c_idx, val in enumerate(row_data):
            cell = row.cells[c_idx]
            cell.width = col_widths[c_idx]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_background(cell, bg_col)
            set_cell_margins(cell, top=70, bottom=70, left=100, right=100)
            
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if c_idx in center_cols else WD_ALIGN_PARAGRAPH.LEFT
            
            run = p.add_run(str(val))
            run.font.name = "Calibri"
            run.font.size = Pt(8.5)
            
            # Styling khusus untuk checkbox kosong
            if "☐" in val or "[  ]" in val:
                run.bold = True
                run.font.color.rgb = RGBColor(30, 58, 138)
            else:
                run.font.color.rgb = RGBColor(30, 41, 59)
                
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

def add_blank_bug_table(doc, num_rows=5):
    """Menambahkan tabel kosong untuk mencatat bug baru yang ditemukan tester."""
    headers = ["No.", "Lokasi / Lantai", "Deskripsi Kendala / Glitch yang Ditemukan", "Tingkat Keparahan", "Paraf Tester"]
    widths = [Inches(0.5), Inches(1.4), Inches(3.2), Inches(1.1), Inches(0.7)]
    
    table = doc.add_table(rows=num_rows + 1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color="CBD5E1", sz="4")
    
    # Header
    hdr = table.rows[0]
    for i, title in enumerate(headers):
        c = hdr.cells[i]
        c.width = widths[i]
        set_cell_background(c, "1E3A8A")
        set_cell_margins(c, top=80, bottom=80, left=90, right=90)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i in [0, 3, 4] else WD_ALIGN_PARAGRAPH.LEFT
        r = p.add_run(title)
        r.bold = True
        r.font.name = "Calibri"
        r.font.size = Pt(8.5)
        r.font.color.rgb = RGBColor(255, 255, 255)
        
    for r_idx in range(num_rows):
        row = table.rows[r_idx + 1]
        for c_idx in range(len(headers)):
            cell = row.cells[c_idx]
            cell.width = widths[c_idx]
            set_cell_background(cell, "FFFFFF" if r_idx % 2 == 0 else "F8FAFC")
            set_cell_margins(cell, top=90, bottom=90, left=90, right=90)
            p = cell.paragraphs[0]
            if c_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(f"{r_idx + 1}.")
                r.font.name = "Calibri"
                r.font.size = Pt(8.5)
                r.font.color.rgb = RGBColor(100, 116, 139)
            elif c_idx == 3:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run("☐ Ringan\n☐ Sedang\n☐ Fatal")
                r.font.name = "Calibri"
                r.font.size = Pt(7.5)
                r.font.color.rgb = RGBColor(100, 116, 139)
            else:
                p.add_run("")
                
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

def add_rating_questionnaire(doc, questions):
    """Menambahkan tabel kuisioner kepuasan tester berskala 1 - 5 yang siap dicentang."""
    headers = ["No.", "Pernyataan / Aspek yang Dinilai", "1 (Sangat Kurang)", "2 (Kurang)", "3 (Cukup)", "4 (Bagus)", "5 (Sangat Bagus)"]
    widths = [Inches(0.4), Inches(3.5), Inches(0.6), Inches(0.6), Inches(0.6), Inches(0.6), Inches(0.6)]
    
    table = doc.add_table(rows=len(questions) + 1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color="CBD5E1", sz="4")
    
    hdr = table.rows[0]
    for i, title in enumerate(headers):
        c = hdr.cells[i]
        c.width = widths[i]
        set_cell_background(c, "1E3A8A")
        set_cell_margins(c, top=70, bottom=70, left=70, right=70)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i != 1 else WD_ALIGN_PARAGRAPH.LEFT
        r = p.add_run(title)
        r.bold = True
        r.font.name = "Calibri"
        r.font.size = Pt(8)
        r.font.color.rgb = RGBColor(255, 255, 255)
        
    for q_idx, q_text in enumerate(questions):
        row = table.rows[q_idx + 1]
        for c_idx in range(len(headers)):
            cell = row.cells[c_idx]
            cell.width = widths[c_idx]
            set_cell_background(cell, "FFFFFF" if q_idx % 2 == 0 else "F8FAFC")
            set_cell_margins(cell, top=60, bottom=60, left=70, right=70)
            p = cell.paragraphs[0]
            if c_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(f"{q_idx + 1}.")
                r.font.name = "Calibri"
                r.font.size = Pt(8.5)
            elif c_idx == 1:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                r = p.add_run(q_text)
                r.font.name = "Calibri"
                r.font.size = Pt(8.5)
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run("☐")
                r.font.name = "Calibri"
                r.font.size = Pt(10)
                r.font.color.rgb = RGBColor(71, 85, 105)
                
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

def add_blank_feedback_box(doc, prompt_text="Catatan, Masukan, dan Saran dari Tester:"):
    """Menambahkan kotak kosong untuk catatan dan saran tester."""
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    
    cell = table.cell(0, 0)
    cell.width = Inches(6.9)
    set_cell_background(cell, "FFFFFF")
    set_cell_margins(cell, top=100, bottom=100, left=120, right=120)
    
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>'
        f'<w:left w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>'
        f'<w:bottom w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>'
        f'<w:right w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(f"✍ {prompt_text}\n\n\n\n\n")
    r.font.name = "Calibri"
    r.font.size = Pt(9)
    r.font.color.rgb = RGBColor(100, 116, 139)
    
    doc.add_paragraph().paragraph_format.space_after = Pt(8)

def add_signatures_block(doc):
    """Menambahkan kolom tanda tangan tester dan guru pembimbing."""
    sig_table = doc.add_table(rows=3, cols=2)
    sig_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    sig_table.autofit = False
    set_table_borders(sig_table, color="FFFFFF", sz="0", val="none")
    
    col_w = [Inches(3.4), Inches(3.5)]
    
    r0 = sig_table.rows[0]
    r0.cells[0].width = col_w[0]
    r0.cells[1].width = col_w[1]
    
    p0 = r0.cells[0].paragraphs[0]
    p0.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run0 = p0.add_run("Mengetahui,\nGuru Pembimbing SIJA")
    run0.font.name = "Calibri"
    run0.font.size = Pt(9.5)
    
    p1 = r0.cells[1].paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run1 = p1.add_run("Tanda Tangan Penguji (Tester),\nSiswa Penguji SIJA SMK")
    run1.font.name = "Calibri"
    run1.font.size = Pt(9.5)
    
    r1 = sig_table.rows[1]
    r1.cells[0].paragraphs[0].add_run("\n\n\n")
    r1.cells[1].paragraphs[0].add_run("\n\n\n")
    
    r2 = sig_table.rows[2]
    p_n0 = r2.cells[0].paragraphs[0]
    p_n0.alignment = WD_ALIGN_PARAGRAPH.CENTER
    rn0 = p_n0.add_run("( Ibu Kuri )")
    rn0.bold = True
    rn0.font.name = "Calibri"
    rn0.font.size = Pt(10)
    
    p_n1 = r2.cells[1].paragraphs[0]
    p_n1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    rn1 = p_n1.add_run("( ............................................................ )")
    rn1.font.name = "Calibri"
    rn1.font.size = Pt(10)

# ==============================================================================
# 1. GENERATOR LEMBAR TESTER MOBILE (BELUM DIISI)
# ==============================================================================
def build_blank_mobile_tester_sheet():
    doc = docx.Document()
    format_doc_defaults(doc, "Formulir Uji Coba Mobile (Smartphone)")
    
    add_header_block(
        doc,
        title="LEMBAR PENGUJIAN PENGGUNA (TESTER SHEET) - PLATFORM MOBILE",
        subtitle="Formulir Checklist Pengujian Responsivitas UI/UX, Kontrol Sentuh, Visibilitas 3D, dan Performa Smartphone pada Gim 'Ketiduran'",
        doc_tag="Mobile Tester Sheet"
    )
    
    # 1. Identitas Tester (Siap Diisi)
    add_heading_1(doc, "A. IDENTITAS PENGUJI (TESTER PROFILE)")
    add_body(doc, "Silakan isi data identitas dan perangkat smartphone yang Anda gunakan untuk pengujian:")
    
    fields = [
        ("Nama Lengkap Tester", "..........................................................................................................."),
        ("Kelas / Program Keahlian", "SIJA SMK ( .................................................................................... )"),
        ("Nomor Presensi (Absen)", "..........................................................................................................."),
        ("Merek & Tipe Smartphone", "................................................................... (Contoh: Redmi Note 12 / Samsung A54)"),
        ("Sistem Operasi Smartphone", "☐ Android (Versi: ...........)        ☐ iOS / iPhone (Versi: ...........)"),
        ("Peramban Web (Browser)", "☐ Google Chrome Mobile        ☐ Safari Mobile        ☐ Lainnya: ....................."),
        ("Tanggal & Waktu Pengujian", "Tanggal: ....... November 2026   |   Pukul: ............... WIB")
    ]
    add_fillable_tester_profile(doc, fields)
    
    # 2. Petunjuk Pengisian
    make_callout_box(
        doc,
        "1. Buka tautan gim 'Ketiduran' pada browser smartphone Anda, pastikan koneksi internet stabil.\n"
        "2. Putar posisi smartphone menjadi mendatar / LANDSCAPE (horizontal).\n"
        "3. Ikuti setiap langkah instruksi skenario pengujian pada Tabel B di bawah ini secara berurutan.\n"
        "4. Berikan tanda centang (✔) pada kolom '☐ PASS' jika fitur berhasil berjalan lancar, atau '☐ FAIL' jika terjadi eror/macet.\n"
        "5. Tuliskan kendala yang Anda rasakan pada kolom 'Catatan / Temuan Khusus'.",
        title="PETUNJUK PENGERJAAN UNTUK TESTER",
        box_type="info"
    )
    
    # 3. Tabel Checklist Skenario Pengujian Mobile (Blangko Siap Centang)
    add_heading_1(doc, "B. TABEL CHECKLIST SKENARIO PENGUJIAN MOBILE")
    add_body(doc, "Lakukan pengujian berikut dan beri tanda centang pada status pengujian:")
    
    headers = ["No.", "Komponen Uji", "Instruksi Langkah Pengujian", "Hasil yang Diharapkan", "Status Hasil", "Catatan / Temuan Khusus"]
    col_widths = [Inches(0.4), Inches(1.2), Inches(1.7), Inches(1.6), Inches(0.9), Inches(1.1)]
    
    test_cases = [
        [
            "1",
            "Virtual Joystick\n(Analog Kiri)",
            "Sentuh dan geser jempol kiri di area lingkaran analog bawah untuk maju, mundur, dan menyamping.",
            "Karakter berjalan mulus sesuai arah drag jempol, tidak tersendat atau bergerak sendiri (drifting).",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "2",
            "Touch Look Kamera\n(Usapan Kanan)",
            "Usap jempol kanan pada area layar sebelah kanan (di atas tombol aksi) untuk memutar kamera 360°.",
            "Sudut pandang kamera berputar bebas, halus, dan responsif mengikuti usapan jari.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "3",
            "Tombol Senter",
            "Ketuk tombol ikon senter di sisi kanan bawah layar berulang kali.",
            "Lampu senter menyala dan padam seketika tanpa delay sentuhan atau macet.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "4",
            "Tombol Lari\n(Sprint)",
            "Tekan dan tahan tombol ikon petir/sepatu lari sembari menggerakkan analog virtual.",
            "Kecepatan karakter meningkat signifikan saat lari dan normal kembali saat dilepas.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "5",
            "Tombol Petunjuk\n(Hint)",
            "Ketuk tombol ikon lampu/tanda tanya petunjuk objektif misi.",
            "Muncul teks petunjuk misi yang jelas dan tidak menghalangi kontrol navigasi.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "6",
            "Letak Nametag\n(Badge Nama)",
            "Amati posisi teks nama pemain saat kedua jempol Anda aktif memegang analog dan kamera.",
            "Nama pemain berada di tengah bawah layar dan TIDAK tertutup oleh jempol kiri atau analog.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "7",
            "Modal Soal PAI",
            "Dekati papan/terminal kuis PAI di Lantai 2 dan tekan tombol interaksi sentuh.",
            "Kotak kuis tampil proporsional, teks soal terbaca jelas, tombol opsi A/B/C/D nyaman ditekan.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "8",
            "Pop-up Kemenangan\n(Victory Modal)",
            "Selesaikan gim hingga berhasil mencapai dan membuka gerbang keluar sekolah.",
            "Layar kemenangan pas di layar HP (tidak terpotong ke bawah) dan tombol 'Main Lagi' dapat diklik.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "9",
            "Pop-up Kekalahan\n(Game Over)",
            "Biarkan karakter didekati robot pengawas hingga tertangkap pada mode uji mandiri.",
            "Layar Game Over tampil utuh dengan tombol 'Coba Lagi' yang mudah ditekan.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "10",
            "Visibilitas Lantai 1",
            "Amati area rumput luar dan koridor Lantai 1 pada kondisi malam hari.",
            "Lantai rumput berwarna hijau cerah alami (#1e5429), lingkungan tidak gelap gulita dan jelas dilihat.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "11",
            "Spawning Kunci Master",
            "Mulai ulang permainan 2-3 kali dan cari posisi kunci master Lantai 1.",
            "Kunci master berpindah acak di salah satu landmark (Pos Satpam/Meja Piket/Kantin/Lapangan).",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "12",
            "Audio Speaker HP",
            "Nyalakan volume HP sekitar 50% dan dengarkan efek langkah kaki, senter, dan peringatan robot.",
            "Audio jernih melalui speaker HP, tidak ada suara kresek-kresek atau keterlambatan bunyi.",
            "☐ PASS\n☐ FAIL",
            ""
        ]
    ]
    add_checklist_table(doc, headers, test_cases, col_widths, center_cols=[0, 4])
    
    # 4. Formulir Evaluasi Performa Smartphone
    add_heading_1(doc, "C. EVALUASI PERFORMA & KELANCARAN SMARTPHONE (DIISI OLEH TESTER)")
    add_body(doc, "Beri tanda centang pada kondisi performa yang Anda rasakan selama bermain di smartphone:")
    
    perf_fields = [
        ("Kelancaran Gerakan (FPS)", "☐ Sangat Mulus (60 FPS)       ☐ Cukup Lancar (30 - 45 FPS)       ☐ Patah-patah (< 30 FPS)"),
        ("Respon Layar Sentuh (Touch)", "☐ Sangat Cepat / Instan       ☐ Ada Sedikit Keterlambatan       ☐ Sering Meleset / Macet"),
        ("Suhu HP Setelah 15 Menit", "☐ Dingin / Hangat Normal      ☐ Terasa Agak Panas               ☐ Sangat Panas (Overheat)"),
        ("Konsumsi Baterai", "Baterai Sebelum Main: ......... %   |   Baterai Sesudah Main: ......... %   |   Durasi: ........ Menit"),
        ("Catatan Khusus Performa", "...............................................................................................................................................")
    ]
    add_fillable_tester_profile(doc, perf_fields)
    
    # 5. Tabel Catatan Kendala / Bug Baru (Blangko Kosong)
    add_heading_1(doc, "D. TEMUAN KENDALA / GLITCH / BUG BARU (JIKA ADA)")
    add_body(doc, "Tuliskan kendala teknis atau kejanggalan tampilan baru yang Anda temui selama pengujian:")
    add_blank_bug_table(doc, num_rows=4)
    
    # 6. Kuisioner UX & Kenyamanan Bermain
    add_heading_1(doc, "E. KUISIONER KENYAMANAN BERMAIN (USABILITY SCORING)")
    add_body(doc, "Berikan penilaian Anda dari angka 1 (Sangat Buruk) sampai 5 (Sangat Bagus):")
    
    mobile_questions = [
        "Kemudahan mengendalikan arah jalan karakter dengan analog jempol kiri",
        "Kenyamanan mengarahkan sudut pandang kamera dengan usapan jempol kanan",
        "Kejelasan teks soal Pendidikan Agama Islam (PAI) pada layar ponsel",
        "Tingkat kecerahan dan kontras visual lingkungan sekolah pada Lantai 1",
        "Ketepatan ukuran pop-up menu kemenangan dan tombol-tombol antarmuka",
        "Keseruan dan tantangan suasana horor edukatif secara keseluruhan di HP"
    ]
    add_rating_questionnaire(doc, mobile_questions)
    
    # 7. Kotak Saran & Masukan
    add_heading_1(doc, "F. SARAN & MASUKAN PENGEMBANGAN DARI TESTER")
    add_blank_feedback_box(doc, "Tuliskan saran, ide, atau kritik Anda untuk penyempurnaan gim ini:")
    
    # 8. Lembar Tanda Tangan
    add_heading_1(doc, "G. PENGESAHAN PENYERAHAN LEMBAR PENGUJIAN")
    add_signatures_block(doc)
    
    file_path = os.path.abspath("GameTester/Laporan_Testing_Mobile.docx")
    doc.save(file_path)
    print(f"Berhasil membuat lembar tester mobile blangko di: {file_path}")

# ==============================================================================
# 2. GENERATOR LEMBAR TESTER MULTIPLAYER (BELUM DIISI)
# ==============================================================================
def build_blank_multiplayer_tester_sheet():
    doc = docx.Document()
    format_doc_defaults(doc, "Formulir Uji Coba Mabar (Multiplayer)")
    
    add_header_block(
        doc,
        title="LEMBAR PENGUJIAN PENGGUNA (TESTER SHEET) - FITUR MULTIPLAYER REALTIME",
        subtitle="Formulir Checklist Pengujian Sesi Mabar, Sinkronisasi Gerak, Mekanik Stun & Revive, AI Robot Recharge 3 Detik, dan Anti-Solo Escape",
        doc_tag="Multiplayer Tester Sheet"
    )
    
    # 1. Identitas Tim Tester (Siap Diisi)
    add_heading_1(doc, "A. IDENTITAS TIM PENGUJI (MULTIPLAYER SQUAD)")
    add_body(doc, "Silakan isi data identitas Anda beserta teman-teman satu tim yang bermain bersama dalam satu room:")
    
    mp_fields = [
        ("Nama Lengkap Tester", "..........................................................................................................."),
        ("Peran Utama dalam Tim", "☐ Runner (Umpan)   ☐ Scout (Pencari Kunci)   ☐ Scholar (Penjawab PAI)   ☐ Medic (Penyelamat)"),
        ("Kode Kamar (Room Code)", "................................................................... (Contoh: SIJA01)"),
        ("Nama Rekan 1 (Teman Satu Tim)", "..........................................................................................................."),
        ("Nama Rekan 2 (Teman Satu Tim)", "..........................................................................................................."),
        ("Model Karakter yang Dipilih", "☐ Siswa Putra (Kemeja Putih SMK)        ☐ Siswi Putri (Seragam Hijab Putih)"),
        ("Koneksi Internet yang Digunakan", "☐ Wi-Fi Sekolah / Laboratorium SIJA        ☐ Tethering / Hotspot Seluler (4G/5G)"),
        ("Tanggal & Waktu Sesi Mabar", "Tanggal: ....... November 2026   |   Pukul: ............... WIB")
    ]
    add_fillable_tester_profile(doc, mp_fields)
    
    # 2. Petunjuk Pengisian
    make_callout_box(
        doc,
        "1. Tentukan 1 orang teman sebagai Host Kamar untuk membuat Room Code, lalu anggota lainnya bergabung (Join Room).\n"
        "2. Pastikan seluruh teman satu tim memilih karakter dan telah berkumpul di lobi sebelum Host menekan tombol mulai.\n"
        "3. Ujilah skenario kerjasama tim sesuai langkah-langkah pada Tabel B di bawah ini.\n"
        "4. Berikan tanda centang (✔) pada '☐ PASS' jika fitur sinkronisasi dan penyelamatan tim berfungsi dengan baik.\n"
        "5. Berikan tanda centang (✔) pada '☐ FAIL' jika terjadi desinkronisasi atau bug, lalu tulis penjelasannya pada kolom catatan.",
        title="PETUNJUK PENGERJAAN PENGUJIAN MULTIPLAYER",
        box_type="info"
    )
    
    # 3. Tabel Checklist Skenario Pengujian Multiplayer (Blangko Siap Centang)
    add_heading_1(doc, "B. TABEL CHECKLIST SKENARIO PENGUJIAN MULTIPLAYER")
    add_body(doc, "Jalankan skenario kolaborasi berikut bersama tim dan beri tanda centang pada status hasil uji:")
    
    mp_headers = ["No.", "Skenario Uji Co-op", "Instruksi Langkah Pengujian Bersama Teman", "Hasil yang Diharapkan", "Status Hasil", "Catatan / Temuan Khusus"]
    mp_widths = [Inches(0.4), Inches(1.3), Inches(1.7), Inches(1.6), Inches(0.9), Inches(1.0)]
    
    mp_test_cases = [
        [
            "1",
            "Kamar & Kode Room\n(Room Code)",
            "Host membuat kode kamar acak, lalu rekan tim memasukkan kode kamar tersebut untuk masuk.",
            "Seluruh pemain berhasil berkumpul di ruang tunggu yang sama dalam waktu singkat (<3 detik).",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "2",
            "Kustomisasi Siswa &\nSiswi Berhijab",
            "Minta teman memilih karakter Siswi Berhijab dan perhatikan tampilan 3D-nya di layar Anda.",
            "Model 3D seragam putih abu-abu dan jilbab/hijab teman terlihat jelas dan rapi di layar Anda.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "3",
            "Kelancaran Gerak\n(Realtime Sync)",
            "Minta rekan tim berlari mengitari lorong sekolah dan amati kelancaran langkah kakinya.",
            "Gerakan teman terlihat mengalir mulus (interpolasi 60Hz), tidak patah-patah atau melompat kasar.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "4",
            "Sinkronisasi Kunci\nLantai 1",
            "Biarkan salah satu rekan memungut kunci master di Lantai 1.",
            "Kunci di lantai langsung lenyap di seluruh layar pemain, ada bunyi klik, dan pintu dapat dibuka.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "5",
            "Zona Kumpul Tangga\n(Gathering Zone)",
            "Satu pemain berdiri di lingkaran kuning tangga sementara rekan lainnya sengaja berdiri di luar.",
            "Tangga menolak transisi dan menampilkan pesan bahwa seluruh pemain harus berada di lingkaran.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "6",
            "Sistem Pingsan\n(Stun Mechanism)",
            "Sengaja biarkan salah satu rekan tertangkap oleh robot, sementara pemain lain menjaga jarak aman.",
            "Pemain yang tertangkap jatuh pingsan (ter-stun), dan game TIDAK langsung berakhir Game Over.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "7",
            "Robot Mengisi Daya\n(Recharge 3 Detik)",
            "Perhatikan tingkah robot tepat setelah ia berhasil melumpuhkan rekan Anda.",
            "Robot membeku diam selama 3 detik, dan pada HUD pemain muncul status countdown 'Robot Recharge'.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "8",
            "Robot Respawn Acak\n(Random Teleport)",
            "Amati posisi robot setelah hitungan 3 detik recharge selesai.",
            "Robot berpindah/respawn secara acak ke waypoint jauh, tidak menunggui (camping) tubuh korban.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "9",
            "Menolong Teman\n(Revive Mechanism)",
            "Dekati teman yang sedang pingsan (<2.5 meter) dan tekan tombol 'E' di keyboard atau tap 'Bantu' di HP.",
            "Teman yang pingsan pulih, berdiri kembali, dan dapat langsung melanjutkan permainan bersama.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "10",
            "Larangan Kabur\n(Anti-Solo Escape)",
            "Saat seorang rekan sedang pingsan (ter-stun), cobalah membuka gerbang keluar sekolah sendirian.",
            "Gerbang terkunci dan muncul notifikasi peringatan di kanan atas: '❌ Tolong temanmu yang pingsan!'.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "11",
            "Kondisi Tim Kalah\n(Team Game Over)",
            "Biarkan robot melumpuhkan SELURUH anggota tim hingga semuanya dalam kondisi pingsan bersamaan.",
            "Layar Game Over tim muncul secara serempak di seluruh layar gawai pemain dengan opsi ulangi.",
            "☐ PASS\n☐ FAIL",
            ""
        ],
        [
            "12",
            "Kuis PAI & Menang\nBersama Tim",
            "Diskusikan jawaban soal PAI bersama tim di Lantai 2, selesaikan kuis, lalu lari bersama ke gerbang luar.",
            "Jawaban benar membuka tangga bagi seluruh tim, dan jika semua tiba di luar, layar Victory muncul serempak.",
            "☐ PASS\n☐ FAIL",
            ""
        ]
    ]
    add_checklist_table(doc, mp_headers, mp_test_cases, mp_widths, center_cols=[0, 4])
    
    # 4. Formulir Evaluasi Kualitas Jaringan & Sinkronisasi
    add_heading_1(doc, "C. EVALUASI KUALITAS JARINGAN REALTIME (DIISI OLEH TESTER)")
    add_body(doc, "Beri tanda centang pada kondisi stabilitas koneksi yang Anda rasakan selama bermain bersama teman:")
    
    net_fields = [
        ("Kestabilan Sesi Mabar", "☐ Sangat Stabil (Lancar Terus)    ☐ Kadang Delay Sedikit (1-2 detik)    ☐ Pernah Terputus / DC"),
        ("Sinkronisasi Gerak Rekan", "☐ Sangat Mulus / Mengalir         ☐ Sedikit Patah-patah                ☐ Sering Teleportasi Kasar"),
        ("Respon Menolong (Revive)", "☐ Instan Langsung Berdiri         ☐ Butuh Menekan Tombol Berulang Kali  ☐ Gagal Menolong"),
        ("Kecepatan Notifikasi Toast", "☐ Langsung Muncul di Kanan Atas   ☐ Ada Keterlambatan Tampil            ☐ Tidak Muncul"),
        ("Catatan Khusus Jaringan", "...............................................................................................................................................")
    ]
    add_fillable_tester_profile(doc, net_fields)
    
    # 5. Tabel Catatan Kendala / Glitch Multiplayer (Blangko Kosong)
    add_heading_1(doc, "D. TEMUAN KENDALA MULTIPLAYER / DESINKRONISASI (JIKA ADA)")
    add_body(doc, "Tuliskan kendala sinkronisasi atau perilaku ganjil yang Anda alami saat bermain bersama:")
    add_blank_bug_table(doc, num_rows=4)
    
    # 6. Kuisioner Pengalaman Mabar & Kerjasama Tim
    add_heading_1(doc, "E. KUISIONER KERJASAMA TIM & GAMEPLAY (TEAMWORK SCORING)")
    add_body(doc, "Berikan penilaian Anda dari angka 1 (Sangat Kurang) sampai 5 (Sangat Memuaskan):")
    
    mp_questions = [
        "Keseruan dan ketegangan mekanik tolong-menolong saat rekan pingsan tertangkap robot",
        "Keadilan sistem jeda 3 detik (recharge) dan respawn acak robot agar tidak terjadi spawn-camping",
        "Efektivitas peringatan larangan kabur sendirian dalam memupuk rasa solidaritas sesama teman",
        "Manfaat diskusi bersama teman dalam memecahkan soal-soal Pendidikan Agama Islam (PAI)",
        "Kemudahan proses pembuatan kamar (Room Code) dan bergabung ke room teman sekelas",
        "Tingkat kepuasan dan keseruan bermain mode mabar kooperatif secara keseluruhan"
    ]
    add_rating_questionnaire(doc, mp_questions)
    
    # 7. Kotak Saran & Masukan
    add_heading_1(doc, "F. SARAN & MASUKAN UNTUK MODE MULTIPLAYER")
    add_blank_feedback_box(doc, "Tuliskan usulan fitur baru, kritik, atau strategi perbaikan untuk sesi mabar berikutnya:")
    
    # 8. Lembar Tanda Tangan
    add_heading_1(doc, "G. PENGESAHAN PENYERAHAN LEMBAR PENGUJIAN")
    add_signatures_block(doc)
    
    file_path = os.path.abspath("GameTester/Laporan_Testing_Multiplayer.docx")
    doc.save(file_path)
    print(f"Berhasil membuat lembar tester multiplayer blangko di: {file_path}")

if __name__ == "__main__":
    os.makedirs("GameTester", exist_ok=True)
    print("Mulai menghasilkan lembar tester mobile blangko...")
    build_blank_mobile_tester_sheet()
    print("Mulai menghasilkan lembar tester multiplayer blangko...")
    build_blank_multiplayer_tester_sheet()
    print("Selesai! Seluruh file tester sheet blangko siap dibagikan.")
