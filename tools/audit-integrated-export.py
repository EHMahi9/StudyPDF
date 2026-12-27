import os
import sys
import pypdf

# Ensure clean UTF-8 console output
sys.stdout.reconfigure(encoding='utf-8')

PDF_PATH = r'D:\Code\Node\study-pdf-navy\artifacts\integrated-export-validation.pdf'

def audit_integrated_export():
    print('=== AUDITING INTEGRATED EXPORT VALIDATION PDF ===')
    print(f'Target: {PDF_PATH}')

    if not os.path.exists(PDF_PATH):
        print(f'FAIL: File does not exist at {PDF_PATH}')
        sys.exit(1)

    file_size = os.path.getsize(PDF_PATH)
    print(f'File size: {file_size} bytes ({file_size / 1024:.2f} KB)')

    # 1. Structural inspection
    with open(PDF_PATH, 'rb') as f:
        data = f.read()

    header = data[:8].decode('ascii', errors='ignore')
    print(f'PDF Header: {header.strip()}')
    assert header.startswith('%PDF-1.'), f'Invalid header: {header}'

    has_eof = b'%%EOF' in data[-128:]
    print(f'Valid %%EOF marker: {has_eof}')
    assert has_eof, 'Missing %%EOF marker'

    # 2. Text Stream Operators inspection
    raw_str = data.decode('latin1')
    has_bt = 'BT' in raw_str
    has_et = 'ET' in raw_str
    has_tj = 'Tj' in raw_str or 'TJ' in raw_str
    has_3tr = '3 Tr' in raw_str
    print(f'Stream Operators -> BT: {has_bt}, ET: {has_et}, Tj/TJ: {has_tj}, 3 Tr (Selectable Mode): {has_3tr}')
    assert has_bt and has_et and has_tj, 'Missing standard PDF text stream operators'
    assert has_3tr, 'Missing 3 Tr selectable text rendering mode'

    # 3. pypdf Text Extraction & Page Count
    reader = pypdf.PdfReader(PDF_PATH)
    num_pages = len(reader.pages)
    print(f'Number of pages: {num_pages}')
    assert num_pages == 2, f'Expected 2 pages, got {num_pages}'

    page1_text = reader.pages[0].extract_text()
    page2_text = reader.pages[1].extract_text()
    full_text = page1_text + '\n' + page2_text

    print('\n--- PAGE 1 EXTRACTED TEXT ---')
    print(page1_text)

    print('\n--- PAGE 2 EXTRACTED TEXT ---')
    print(page2_text)

    # 4. Anti-Regression & Cleanliness Checks
    print('\n=== ANTI-REGRESSION & CLEANLINESS CHECKS ===')
    # Check that KaTeX MathML duplication (e.g. 222 or repeated TeX annotations) is absent
    assert '222' not in full_text, 'Found "222" math duplication bug in extracted text'
    print('PASS: No "222" math duplication bug detected.')

    # 5. Targeted Content Verification Checks
    checks = [
        # Page 1: English Headings & Prose
        ('Molecular Biology & Bioenergetics', page1_text, 'Page 1 Title'),
        ('Cellular respiration is the biochemical process', page1_text, 'Page 1 Intro Prose'),
        ('adenosine triphosphate (ATP)', page1_text, 'Page 1 ATP Term'),

        # Page 1: Complex Bengali Script & Conjuncts
        ('বাংলা লিপি ও জটিল যুক্তাক্ষর পরীক্ষা', page1_text, 'Bengali Heading'),
        ('সালোকসংশ্লেষণ প্রক্রিয়ায় সূর্যালোক ও ক্লোরোফিলের উপস্থিতিতে শর্করা তৈরি হয়', page1_text, 'Bengali Sentence'),
        ('ক্ষমা', page1_text, 'Bengali Conjunct: kshama'),
        ('বিজ্ঞান', page1_text, 'Bengali Conjunct: bijnan'),
        ('সত্ত্ব', page1_text, 'Bengali Conjunct: sattva'),
        ('অঙ্ক', page1_text, 'Bengali Conjunct: angka'),
        ('কাণ্ড', page1_text, 'Bengali Conjunct: kanda'),
        ('উষ্ণ', page1_text, 'Bengali Conjunct: ushna'),
        ('ব্রাহ্মণ', page1_text, 'Bengali Conjunct: brahman'),
        ('আত্মবিশ্বাস', page1_text, 'Bengali Conjunct: atmabiswas'),

        # Page 1: Core Formulae & Math
        ('Core Thermodynamic Equations', page1_text, 'H2 Heading'),
        ('The general balanced equation of aerobic respiration is:', page1_text, 'Intro to equation'),
        ('6CO', page1_text, 'Respiration equation terms'),
        ('C6H12O6', page1_text, 'Glucose formula'),
        ('Gibbs Free Energy', page1_text, 'Gibbs Free Energy prose'),
        ('Delta G', page1_text, 'Delta G symbol intact'),
        ('-2870', page1_text, 'Delta G value'),
        ('kJ/mol', page1_text, 'Delta G units'),

        # Page 1: Checkpoints & Lists
        ('Key Metabolic Checkpoints', page1_text, 'H3 Heading'),
        ('Glycolysis occurs in the cytoplasm and produces a net of 2 ATP', page1_text, 'List item 1'),
        ('Krebs Cycle occurs in the mitochondrial matrix', page1_text, 'List item 2'),
        ('Oxidative Phosphorylation utilizes ATP Synthase', page1_text, 'List item 3'),

        # Page 1 & 2: GFM Table
        ('Metabolic Pathway', full_text, 'Table Header 1'),
        ('Cellular Location', full_text, 'Table Header 2'),
        ('Oxygen Requirement', full_text, 'Table Header 3'),
        ('Net ATP Yield', full_text, 'Table Header 4'),
        ('Glycolysis', full_text, 'Table Row 1 Pathway'),
        ('Cytoplasm', full_text, 'Table Row 1 Location'),
        ('Anaerobic', full_text, 'Table Row 1 O2'),
        ('Citric Acid Cycle', full_text, 'Table Row 2 Pathway'),
        ('Mitochondrial Matrix', full_text, 'Table Row 2 Location'),
        ('Aerobic', full_text, 'Table Row 2 O2'),
        ('Inner Mitochondrial Membrane', full_text, 'Table Row 3 Location'),

        # Page 2: Second Section & Regulation
        ('Second Section: Biochemical Regulation & Code Analysis', page2_text, 'Page 2 Section Heading'),
        ('allosteric enzyme feedback inhibition', page2_text, 'Page 2 Prose'),
        ('phosphofructokinase-1 (PFK-1)', page2_text, 'Page 2 Enzyme term'),

        # Page 2: Code Block
        ('function calculateTheoreticalATP(glucoseMoles)', page2_text, 'Code function declaration'),
        ('const glycolysisYield = 2;', page2_text, 'Code statement 1'),
        ('const krebsYield = 2;', page2_text, 'Code statement 2'),
        ('oxidativePhosphorylationYield', page2_text, 'Code variable'),

        # Page 2: Second Math Formula
        ('Michaelis-Menten dynamics', page2_text, 'Michaelis-Menten text'),
        ('Vmax', page2_text, 'Vmax symbol'),
        ('Km', page2_text, 'Km symbol'),

        # Footers
        ('StudyPDF • Client-side document', page1_text, 'Page 1 Product Label'),
        ('Page 1 of 2', page1_text, 'Page 1 Pagination Label'),
        ('Page 2 of 2', page2_text, 'Page 2 Pagination Label'),
    ]

    print('\n=== ASSERTION CHECK RESULTS ===')
    passed = 0
    failed = 0
    for needle, haystack, label in checks:
        found = needle in haystack
        status = 'PASS' if found else 'FAIL'
        if found:
            passed += 1
            print(f'[{status}] {label}: found "{needle}"')
        else:
            failed += 1
            print(f'[{status}] {label}: MISSING "{needle}"')

    print(f'\nTotal checks: {len(checks)} | Passed: {passed} | Failed: {failed}')

    if failed > 0:
        print(f'\nERROR: {failed} validation checks failed!')
        sys.exit(1)

    print('\nSUCCESS: All validation checks passed cleanly!')

if __name__ == '__main__':
    audit_integrated_export()
