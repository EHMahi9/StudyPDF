import os
import sys
import pypdf

# Ensure clean UTF-8 console output
sys.stdout.reconfigure(encoding='utf-8')

PDF_PATH = r'D:\Code\Node\study-pdf-navy\artifacts\proof-of-concept-selectable.pdf'

def audit_proof_of_concept():
    print('=== AUDITING PROOF OF CONCEPT SELECTABLE PDF ===')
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
    
    print('\n--- PAGE 1 EXTRACTED TEXT ---')
    print(page1_text)
    
    print('\n--- PAGE 2 EXTRACTED TEXT ---')
    print(page2_text)
    
    # 4. Content Verification Checks
    checks = [
        # Page 1: English Headings & Prose
        ('Cellular Respiration & Photosynthesis', page1_text),
        ('Executive Summary & Core Mechanisms', page1_text),
        ('thylakoid membrane', page1_text),
        # Page 1: Complex Bengali Script & Conjuncts
        ('বাংলা লিপি ও জটিল যুক্তাক্ষর পরীক্ষা', page1_text),
        ('সালোকসংশ্লেষণ প্রক্রিয়ায় সূর্যালোক ও ক্লোরোফিলের উপস্থিতিতে শর্করা তৈরি হয়', page1_text),
        ('ক্ষমা', page1_text),
        ('বিজ্ঞান', page1_text),
        ('সত্ত্ব', page1_text),
        ('অঙ্ক', page1_text),
        ('কাণ্ড', page1_text),
        ('উষ্ণ', page1_text),
        ('ব্রাহ্মণ', page1_text),
        ('আত্মবিশ্বাস', page1_text),
        # Page 1: Lists
        ('Glycolysis occurs in the cytoplasm', page1_text),
        ('Krebs Cycle', page1_text),
        ('Oxidative Phosphorylation', page1_text),
        
        # Page 2: KaTeX Mathematical Expressions
        ('Mathematical Formulation & KaTeX Formulae', page2_text),
        ('6CO2 + 6H2O + light -> C6H12O6 + 6O2', page2_text),
        ('Delta G = Delta H - T * Delta S = +2870 kJ/mol', page2_text),
        ('E = mc^2', page2_text),
        # Page 2: GFM Table
        ('Pathway', page2_text),
        ('Cellular Location', page2_text),
        ('Oxygen Requirement', page2_text),
        ('Net ATP Yield', page2_text),
        ('Anaerobic', page2_text),
        ('32-34 ATP', page2_text),
        # Page 2: Code Block
        ('function computeEnergyYield(glucoseMoles)', page2_text),
        ('console.log', page2_text),
    ]
    
    print('\n=== ASSERTION CHECK RESULTS ===')
    passed = 0
    for needle, haystack in checks:
        found = needle in haystack
        status = 'PASS' if found else 'FAIL'
        print(f'[{status}] Keyword/Phrase: "{needle}"')
        if not found:
            print(f'      Not found in target page text!')
        else:
            passed += 1
            
    print(f'\nTotal checks passed: {passed} / {len(checks)}')
    if passed == len(checks):
        print('ALL PROOF OF CONCEPT REQUIREMENTS SUCCESSFULLY AUDITED & VERIFIED!')
    else:
        sys.exit(1)

if __name__ == '__main__':
    audit_proof_of_concept()
