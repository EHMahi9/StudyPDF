import os
import sys
import ast
import pypdf

sys.stdout.reconfigure(encoding='utf-8')

DUAL_LAYER_PATH = r'D:\Code\Node\study-pdf-navy\artifacts\code-audit-dual-layer.pdf'
BROWSER_PRINT_PATH = r'D:\Code\Node\study-pdf-navy\artifacts\code-audit-browser-print.pdf'

ORIGINAL_PYTHON = """class Solution:
    \"\"\"
    Binary Search across a sorted 2D matrix.
    Rows are sorted, and the first integer of each row is greater than the last of the previous.
    \"\"\"
    def search_matrix(self, matrix: list[list[int]], target: int) -> bool:
        if not matrix or not matrix[0]:
            return False

        rows, cols = len(matrix), len(matrix[0])
        low, high = 0, rows * cols - 1

        while low <= high:
            mid = (low + high) // 2
            mid_value = matrix[mid // cols][mid % cols]

            if mid_value == target:
                return True
            elif mid_value < target:
                low = mid + 1
            else:
                high = mid - 1

        return False"""

ORIGINAL_JAVA = """public class PriorityTaskQueue<T extends Comparable<T>> {
    private final PriorityQueue<T> heap;
    private final Object lock = new Object();

    public PriorityTaskQueue() {
        this.heap = new PriorityQueue<>();
    }

    public void enqueue(T item) {
        synchronized (lock) {
            if (item == null) {
                throw new IllegalArgumentException("Task item cannot be null");
            }
            heap.offer(item);
        }
    }

    public Optional<T> dequeue() {
        synchronized (lock) {
            return Optional.ofNullable(heap.poll());
        }
    }
}"""

ORIGINAL_CPP = """#include <iostream>
#include <vector>
#include <algorithm>

template <typename T>
class SegmentTree {
private:
    std::vector<T> tree;
    size_t n;

    void build(const std::vector<T>& data, size_t node, size_t start, size_t end) {
        if (start == end) {
            tree[node] = data[start];
            return;
        }
        size_t mid = start + (end - start) / 2;
        build(data, 2 * node, start, mid);
        build(data, 2 * node + 1, mid + 1, end);
        tree[node] = std::max(tree[2 * node], tree[2 * node + 1]);
    }

public:
    explicit SegmentTree(const std::vector<T>& data) {
        n = data.size();
        tree.resize(4 * n, 0);
        if (n > 0) build(data, 1, 0, n - 1);
    }
};"""

ORIGINAL_JS = """async function fetchUserStudyNotes(userId, options = {}) {
  const { includeTrash = false, limit = 50 } = options;
  const endpoint = `/api/v2/users/${encodeURIComponent(userId)}/documents`;

  try {
    const response = await fetch(`${endpoint}?includeTrash=${includeTrash}&limit=${limit}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const payload = await response.json();
    return payload.items.map((doc) => ({
      id: doc.id,
      title: doc.title?.trim() || 'Untitled Document',
      wordCount: doc.wordCount ?? 0,
      isArchived: Boolean(doc.deletedAt),
    }));
  } catch (error) {
    console.error('Failed to load study notes:', error);
    throw error;
  }
}"""

def extract_pdf_pages(path):
    reader = pypdf.PdfReader(path)
    pages = []
    for idx, page in enumerate(reader.pages):
        pages.append(page.extract_text() or '')
    return pages

def analyze_code_block_fidelity(name, original_code, extracted_text):
    print(f"\n=======================================================")
    print(f" AUDIT: {name}")
    print(f"=======================================================")
    
    orig_lines = [l for l in original_code.split('\n')]
    orig_indented_lines = [l for l in orig_lines if l.startswith(' ') or l.startswith('\t')]
    
    print(f"Original total lines: {len(orig_lines)}")
    print(f"Original indented lines: {len(orig_indented_lines)}")
    
    # Locate code block in extracted text
    # We look for first line
    first_line_clean = orig_lines[0].strip()
    last_line_clean = orig_lines[-1].strip()
    
    start_pos = extracted_text.find(first_line_clean)
    if start_pos == -1:
        print(f"FAIL: Could not locate starting line '{first_line_clean}' in extracted PDF text!")
        return {
            'found': False,
            'indentation_preserved': False,
            'blank_lines_preserved': False,
            'ast_valid': False
        }
    
    # Locate snippet end: avoid premature termination on internal braces or returns
    if "Python" in name:
        # Find the final 'return False' at the end of search_matrix
        first_return = extracted_text.find(last_line_clean, start_pos)
        second_return = extracted_text.find(last_line_clean, first_return + 10) if first_return != -1 else -1
        end_pos = second_return if second_return != -1 else first_return
    elif "JavaScript" in name:
        # Find the 2nd closing brace after 'console.error' (closing catch, then closing function)
        err_pos = extracted_text.find("console.error", start_pos)
        if err_pos != -1:
            b1 = extracted_text.find("}", err_pos)
            b2 = extracted_text.find("}", b1 + 1) if b1 != -1 else -1
            end_pos = b2 if b2 != -1 else b1
        else:
            end_pos = extracted_text.find(last_line_clean, start_pos)
    elif "Java" in name:
        # Find the 3rd closing brace after 'dequeue' (closing synchronized, closing dequeue, then closing class)
        dequeue_pos = extracted_text.find("dequeue", start_pos)
        if dequeue_pos != -1:
            b1 = extracted_text.find("}", dequeue_pos)
            b2 = extracted_text.find("}", b1 + 1) if b1 != -1 else -1
            b3 = extracted_text.find("}", b2 + 1) if b2 != -1 else -1
            end_pos = b3 if b3 != -1 else (b2 if b2 != -1 else b1)
        else:
            end_pos = extracted_text.find(last_line_clean, start_pos)
    else:
        end_pos = extracted_text.find(last_line_clean, start_pos)

    if end_pos == -1:
        extracted_snippet = extracted_text[start_pos:start_pos + 1200]
    else:
        extracted_snippet = extracted_text[start_pos:end_pos + len(last_line_clean)]
        
    extracted_lines = [l for l in extracted_snippet.split('\n')]
    # Filter running headers/footers stamped at page boundaries
    clean_lines = [l for l in extracted_lines if not l.startswith('StudyPDF') and not l.startswith('Page ')]
    print(f"Extracted block lines captured: {len(clean_lines)}")
    
    # 1. Order-Preserving Indentation Check (Sequential Alignment)
    orig_non_blank = [ol for ol in orig_lines if ol.strip()]
    ext_non_blank = [el for el in clean_lines if el.strip()]

    preserved_indent_count = 0
    lost_indent_count = 0
    mismatched_indent_count = 0

    for ol, el in zip(orig_non_blank, ext_non_blank):
        orig_leading_spaces = len(ol) - len(ol.lstrip())
        ext_leading_spaces = len(el) - len(el.lstrip())
        if orig_leading_spaces > 0:
            if ext_leading_spaces == 0:
                lost_indent_count += 1
            elif ext_leading_spaces == orig_leading_spaces:
                preserved_indent_count += 1
            else:
                mismatched_indent_count += 1
                    
    print(f"Indented lines preserved: {preserved_indent_count} / {len(orig_indented_lines)}")
    print(f"Indented lines stripped (0 leading spaces): {lost_indent_count}")
    if mismatched_indent_count > 0:
        print(f"Indented lines mismatched: {mismatched_indent_count}")
    
    # 2. Blank lines check
    orig_blank_count = sum(1 for l in orig_lines if not l.strip())
    ext_blank_count = sum(1 for l in clean_lines if not l.strip())
    print(f"Blank lines -> Original: {orig_blank_count}, Extracted: {ext_blank_count}")
    
    # 3. Syntax / AST parse check
    ast_valid = None
    if 'Python' in name:
        try:
            ast.parse(extracted_snippet)
            ast_valid = True
            print("Python AST Validation: SUCCESS (Parsable Python code)")
        except IndentationError as e:
            ast_valid = False
            print(f"Python AST Validation: FAILED with IndentationError: {e}")
        except Exception as e:
            ast_valid = False
            print(f"Python AST Validation: FAILED with error: {e}")
    elif 'JavaScript' in name:
        # Validate JavaScript syntax via Node.js
        import subprocess
        clean_js = "\n".join(clean_lines)
        try:
            res = subprocess.run(
                ["node", "--input-type=module", "-e", clean_js],
                capture_output=True,
                text=True,
                timeout=5
            )
            if res.returncode == 0:
                ast_valid = True
                print("JavaScript Syntax Validation: SUCCESS (Valid ES6+ JavaScript code)")
            else:
                ast_valid = False
                print(f"JavaScript Syntax Validation: FAILED: {res.stderr.strip()[:100]}")
        except Exception as ex:
            # Fallback balance check
            ast_valid = clean_js.count('{') == clean_js.count('}') and clean_js.count('(') == clean_js.count(')')
            print(f"JavaScript Balance Validation: {'SUCCESS' if ast_valid else 'FAILED'}")
    elif 'Java' in name:
        clean_java = "\n".join(clean_lines)
        brace_balanced = clean_java.count('{') == clean_java.count('}')
        paren_balanced = clean_java.count('(') == clean_java.count(')')
        ast_valid = brace_balanced and paren_balanced
        print(f"Java Structural Syntax Validation: {'SUCCESS (Balanced braces & methods)' if ast_valid else 'FAILED'}")
    elif 'C++' in name:
        clean_cpp = "\n".join(clean_lines)
        brace_balanced = clean_cpp.count('{') == clean_cpp.count('}')
        paren_balanced = clean_cpp.count('(') == clean_cpp.count(')')
        ast_valid = brace_balanced and paren_balanced
        print(f"C++ Structural Syntax Validation: {'SUCCESS (Balanced braces & templates)' if ast_valid else 'FAILED'}")
            
    print("\nExtracted Snippet Preview (First 8 lines):")
    for l in extracted_lines[:8]:
        print(f"  |{repr(l)}|")
        
    return {
        'found': True,
        'preserved_indent_count': preserved_indent_count,
        'lost_indent_count': lost_indent_count,
        'orig_blank_count': orig_blank_count,
        'ext_blank_count': ext_blank_count,
        'ast_valid': ast_valid
    }

def main():
    print("#######################################################")
    print(" StudyPDF Code Block Rendering & Copy Fidelity Audit")
    print("#######################################################")
    
    if not os.path.exists(DUAL_LAYER_PATH):
        print(f"ERROR: {DUAL_LAYER_PATH} not found!")
        sys.exit(1)
    if not os.path.exists(BROWSER_PRINT_PATH):
        print(f"ERROR: {BROWSER_PRINT_PATH} not found!")
        sys.exit(1)
        
    print(f"\nTarget 1 (Dual-Layer PDF): {DUAL_LAYER_PATH}")
    print(f"Size: {os.path.getsize(DUAL_LAYER_PATH)} bytes")
    print(f"\nTarget 2 (Browser-Print PDF): {BROWSER_PRINT_PATH}")
    print(f"Size: {os.path.getsize(BROWSER_PRINT_PATH)} bytes")
    
    dual_pages = extract_pdf_pages(DUAL_LAYER_PATH)
    browser_pages = extract_pdf_pages(BROWSER_PRINT_PATH)
    
    print(f"\nDual-Layer Page Count: {len(dual_pages)}")
    print(f"Browser-Print Page Count: {len(browser_pages)}")
    
    dual_full_text = "\n".join(dual_pages)
    browser_full_text = "\n".join(browser_pages)
    
    # =========================================================
    # PART 1: DUAL-LAYER PDF AUDIT
    # =========================================================
    print("\n=======================================================")
    print(" >>> PART 1: EVALUATING CURRENT DUAL-LAYER PDF PIPELINE")
    print("=======================================================")
    
    dual_py = analyze_code_block_fidelity("Dual-Layer: Python search_matrix", ORIGINAL_PYTHON, dual_full_text)
    dual_java = analyze_code_block_fidelity("Dual-Layer: Java PriorityTaskQueue", ORIGINAL_JAVA, dual_full_text)
    dual_cpp = analyze_code_block_fidelity("Dual-Layer: C++ SegmentTree", ORIGINAL_CPP, dual_full_text)
    dual_js = analyze_code_block_fidelity("Dual-Layer: JavaScript fetchUserStudyNotes", ORIGINAL_JS, dual_full_text)
    
    # =========================================================
    # PART 2: BROWSER-PRINT PDF AUDIT
    # =========================================================
    print("\n=======================================================")
    print(" >>> PART 2: EVALUATING BROWSER-PRINT VECTOR PDF PIPELINE")
    print("=======================================================")
    
    browser_py = analyze_code_block_fidelity("Browser-Print: Python search_matrix", ORIGINAL_PYTHON, browser_full_text)
    browser_java = analyze_code_block_fidelity("Browser-Print: Java PriorityTaskQueue", ORIGINAL_JAVA, browser_full_text)
    browser_cpp = analyze_code_block_fidelity("Browser-Print: C++ SegmentTree", ORIGINAL_CPP, browser_full_text)
    browser_js = analyze_code_block_fidelity("Browser-Print: JavaScript fetchUserStudyNotes", ORIGINAL_JS, browser_full_text)

    # =========================================================
    # PART 3: LONG CODE BLOCK & PAGE BOUNDARY BEHAVIOR
    # =========================================================
    print("\n=======================================================")
    print(" >>> PART 3: MULTI-PAGE BOUNDARY & SLICE DISTRIBUTION")
    print("=======================================================")
    
    # DeepFeedForwardNetwork contains methods:
    # __init__, _initialize_parameters, forward_propagation, compute_loss, backward_propagation
    print("\nChecking Dual-Layer Distribution across Pages:")
    for idx, page_text in enumerate(dual_pages):
        has_header = "class DeepFeedForwardNetwork" in page_text
        has_init = "_initialize_parameters" in page_text
        has_forward = "forward_propagation" in page_text
        has_loss = "compute_loss" in page_text
        has_backprop = "backward_propagation" in page_text
        print(f"Dual-Layer Page {idx + 1}:")
        print(f"  class DeepFeedForwardNetwork: {has_header}")
        print(f"  forward_propagation: {has_forward}")
        print(f"  compute_loss: {has_loss}")
        print(f"  backward_propagation: {has_backprop}")
        
    print("\nChecking Browser-Print Distribution across Pages:")
    for idx, page_text in enumerate(browser_pages):
        has_header = "class DeepFeedForwardNetwork" in page_text
        has_init = "_initialize_parameters" in page_text
        has_forward = "forward_propagation" in page_text
        has_loss = "compute_loss" in page_text
        has_backprop = "backward_propagation" in page_text
        print(f"Browser-Print Page {idx + 1}:")
        print(f"  class DeepFeedForwardNetwork: {has_header}")
        print(f"  forward_propagation: {has_forward}")
        print(f"  compute_loss: {has_loss}")
        print(f"  backward_propagation: {has_backprop}")

    # =========================================================
    # PART 4: IDENTIFIER SEARCHABILITY
    # =========================================================
    print("\n=======================================================")
    print(" >>> PART 4: CODE IDENTIFIER SEARCHABILITY")
    print("=======================================================")
    
    identifiers = [
        "search_matrix",
        "PriorityTaskQueue",
        "SegmentTree",
        "fetchUserStudyNotes",
        "DeepFeedForwardNetwork",
        "Comparable",
        "synchronized",
        "IllegalArgumentException",
        "vector",
        "algorithm",
        "encodeURIComponent",
        "backward_propagation",
        "activations",
        "learning_rate"
    ]
    
    print("Testing Identifier Search in Dual-Layer vs Browser-Print:")
    for ident in identifiers:
        in_dual = ident in dual_full_text
        in_browser = ident in browser_full_text
        print(f"  - '{ident}': Dual-Layer: {'FOUND' if in_dual else 'MISSING'} | Browser-Print: {'FOUND' if in_browser else 'MISSING'}")

    # =========================================================
    # PART 5: BENGALI, MARKDOWN & KATEX COEXISTENCE
    # =========================================================
    print("\n=======================================================")
    print(" >>> PART 5: BENGALI, MARKDOWN & KATEX COEXISTENCE")
    print("=======================================================")
    
    coexist_checks = [
        ("বাংলা লিপি ও সমীকরণ সহাবস্থান পরীক্ষা", "Bengali Heading"),
        ("সালোকসংশ্লেষণ", "Bengali Complex Term"),
        ("ক্ষমা", "Bengali Conjunct: kshama"),
        ("বিজ্ঞান", "Bengali Conjunct: bijnan"),
        ("সত্ত্ব", "Bengali Conjunct: sattva"),
        ("অঙ্ক", "Bengali Conjunct: angka"),
        ("কাণ্ড", "Bengali Conjunct: kanda"),
        ("উষ্ণ", "Bengali Conjunct: ushna"),
        ("ব্রাহ্মণ", "Bengali Conjunct: brahman"),
        ("আত্মবিশ্বাস", "Bengali Conjunct: atmabiswas"),
        ("Delta G", "KaTeX Delta G"),
        ("-2870", "KaTeX Value"),
        ("kJ/mol", "KaTeX Unit"),
        ("Verification Checkpoints Table", "Markdown Table Header"),
        ("Expected Indentation", "Markdown Table Column Header"),
    ]
    
    for needle, label in coexist_checks:
        found_dual = needle in dual_full_text
        found_browser = needle in browser_full_text
        print(f"  - [{label}] '{needle}': Dual-Layer: {'PASS' if found_dual else 'FAIL'} | Browser-Print: {'PASS' if found_browser else 'FAIL'}")

    # =========================================================
    # PART 6: SUMMARY METRICS COMPARISON
    # =========================================================
    print("\n=======================================================")
    print(" >>> PART 6: COMPARATIVE SUMMARY")
    print("=======================================================")
    print(f"Python Indentation Preserved: Dual-Layer = {dual_py.get('preserved_indent_count', 0)} / {len([l for l in ORIGINAL_PYTHON.splitlines() if l.startswith(' ')])} | Browser-Print = {browser_py.get('preserved_indent_count', 0)} / {len([l for l in ORIGINAL_PYTHON.splitlines() if l.startswith(' ')])}")
    print(f"Python AST Parseable on Copy: Dual-Layer = {dual_py.get('ast_valid')} | Browser-Print = {browser_py.get('ast_valid')}")
    print(f"Java Indentation Preserved: Dual-Layer = {dual_java.get('preserved_indent_count', 0)} | Browser-Print = {browser_java.get('preserved_indent_count', 0)}")
    print(f"C++ Indentation Preserved: Dual-Layer = {dual_cpp.get('preserved_indent_count', 0)} | Browser-Print = {browser_cpp.get('preserved_indent_count', 0)}")
    print(f"JavaScript Indentation Preserved: Dual-Layer = {dual_js.get('preserved_indent_count', 0)} | Browser-Print = {browser_js.get('preserved_indent_count', 0)}")

if __name__ == '__main__':
    main()
