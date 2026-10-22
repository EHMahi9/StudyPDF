/**
 * A deliberately rich example used by the capture pane and empty preview.
 * It exercises GFM tables, code, KaTeX, task lists, and Bengali shaping.
 */
export const SAMPLE_CHATGPT_RESPONSE = `# Binary Search: A Study Note

> **Lecture recap** — how a sorted list can be searched in logarithmic time, and why the precondition matters.

## 1. The core idea

Binary search finds a target in a **sorted** collection by repeatedly halving the interval that could contain it. Each comparison removes roughly half of the remaining candidates, so the search space shrinks geometrically.

### Complexity comparison

| Algorithm | Best time | Average time | Worst time | Space |
| :--- | :---: | :---: | :---: | ---: |
| Linear search | O(1) | O(n) | O(n) | O(1) |
| Binary search | O(1) | O(log n) | O(log n) | O(1) |

The recurrence relation for the worst case is:

$$T(n) = T\\left(\\frac{n}{2}\\right) + O(1)$$

By the Master Theorem, with $a=1$, $b=2$, and $f(n)=O(1)$, the solution is $T(n) = \\Theta(\\log n)$.

## 2. Reference implementation

\`\`\`python
def binary_search(items, target):
    """Return the index of target in a sorted list, or -1."""
    left, right = 0, len(items) - 1

    while left <= right:
        mid = left + (right - left) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1
\`\`\`

## 3. What to remember

> **Precondition:** The collection must already be sorted. On an unsorted array, binary search gives an undefined result.

- **Midpoint safety:** Compute \`left + (right - left) // 2\` to avoid overflow in fixed-width integer languages.
- **Halving:** Every failed comparison eliminates half of the remaining search space.
- **Space:** The iterative form uses $O(1)$ auxiliary memory.

- [x] The input array must be sorted in ascending order.
- [ ] Re-derive the recurrence without notes.
- [ ] Practice the recursive variant before the exam.

## 4. দ্বিমুখী অনুসন্ধান (Bengali summary)

বাইনারি সার্চ একটি সাজানো তালিকার মধ্যবিন্দু নির্ণয় করে লক্ষ্য উপাদান খুঁজে বের করে। প্রতি ধাপে অনুসন্ধানের পরিধি অর্ধেক হয়ে যায়, তাই সময় জটিলতা $O(\\log n)$।

পরীক্ষার জন্য যুক্তবর্ণ: ক্ষমা, বিজ্ঞান, সত্ত্ব, অঙ্ক, কাণ্ড।`;
