/**
 * Benchmark Test Fixture Content
 * Covers all evaluation criteria:
 * 1. Bengali script conjuncts & reordered vowels
 * 2. Standard Markdown structures (headings, paragraphs, lists, quotes, links)
 * 3. GFM tables with alignment
 * 4. Code blocks with long lines (>150 chars)
 * 5. Multi-page content to test pagination and orphan protection
 * 6. Mathematical notation snippet
 */

export const BENCHMARK_MARKDOWN = `# CS 301: Algorithms & Data Structures (স্টাডি নোটস)

## 1. Bengali Script Fidelity Test (বাংলা লিপি ও যুক্তাক্ষর পরীক্ষা)
বাংলা ভাষার জটিল যুক্তবর্ণ এবং স্বরবর্ণের অবস্থান সঠিকভাবে প্রদর্শিত হচ্ছে কিনা তা যাচাই করা অত্যন্ত গুরুত্বপূর্ণ।

- **স্বরচিহ্ন ও অবস্থান (Pre-base & Post-base Vowels):** কি (ki), কী (kee), কে (ke), কৈ (koi), কো (ko), কৌ (kou), কৃ (kri).
- **কঠিন যুক্তাক্ষর (Complex Conjuncts):** 
  - ক্ষ (ক্ষমা, পরীক্ষা, শিক্ষক) [k + ss]
  - জ্ঞ (জ্ঞান, বিজ্ঞান, অজ্ঞ) [j + nya]
  - ত্ত (উত্তর, সত্ত্ব) [t + t]
  - ঙ্ক (অঙ্ক, অঙ্কন) [ng + k]
  - ণ্ড (কাণ্ড, খণ্ড) [nn + d]
  - ষ্ণ (উষ্ণ, কৃষ্ণ) [ss + nn]
  - হ্ম (ব্রাহ্মণ, ব্রহ্মপুত্র) [h + m]
  - ক্ত (রক্ত, ভক্তি) [k + t]
  - শ্চ (আশ্চর্য, নিশ্চয়) [sh + ch]
  - ষ্ঠ (শ্রেষ্ঠ, জ্যেষ্ঠ) [ss + tth]

> **গুরুত্বপূর্ণ পর্যবেক্ষণ (Important Note):** যদি PDF রেন্ডারারে হরফ বিন্যাস ইঞ্জিন (HarfBuzz / OpenType Complex Text Shaping) না থাকে, তবে 'বিজ্ঞান' শব্দটি ভেঙে 'ব ি জ ্ ঞ া ন' অথবা উল্টো দেখাবে।

---

## 2. Asymptotic Complexity & Analysis (অ্যালগরিদম জটিলতা)
Algorithm analysis provides theoretical estimates for the resources needed by an algorithm which solves a specific computational problem.

### Key Master Theorem Formula
Given a recurrence relation:
\`T(n) = a * T(n / b) + f(n)\`
where \`a >= 1\` and \`b > 1\`:
1. If \`f(n) = O(n^(log_b(a) - ε))\`, then \`T(n) = Θ(n^(log_b(a)))\`.
2. If \`f(n) = Θ(n^(log_b(a)) * log^k(n))\`, then \`T(n) = Θ(n^(log_b(a)) * log^(k+1)(n))\`.
3. If \`f(n) = Ω(n^(log_b(a) + ε))\`, then \`T(n) = Θ(f(n))\`.

Mathematical Notation Snippet:
$$E = mc^2 \\quad \\text{and} \\quad \\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}$$

---

## 3. Comparison of Sorting Algorithms (GFM Table)

| Algorithm | Best Case | Average Case | Worst Case | Space Complexity | Stable? |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Quicksort** | \`O(n \\log n)\` | \`O(n \\log n)\` | \`O(n^2)\` | \`O(\\log n)\` | No |
| **Mergesort** | \`O(n \\log n)\` | \`O(n \\log n)\` | \`O(n \\log n)\` | \`O(n)\` | Yes |
| **Heapsort** | \`O(n \\log n)\` | \`O(n \\log n)\` | \`O(n \\log n)\` | \`O(1)\` | No |
| **Timsort** | \`O(n)\` | \`O(n \\log n)\` | \`O(n \\log n)\` | \`O(n)\` | Yes |
| **Bubble Sort (বাবল সর্ট)** | \`O(n)\` | \`O(n^2)\` | \`O(n^2)\` | \`O(1)\` | Yes |

---

## 4. Code Block with Long Lines & Syntax Simulation

Here is a modern TypeScript implementation demonstrating priority queue scheduling with very long single-line configurations:

\`\`\`typescript
export class PriorityTaskScheduler<TTaskPayload extends { id: string; priority: number; timestamp: number; metadata?: Record<string, unknown> }> {
  private readonly taskQueue: Array<TTaskPayload> = [];
  
  // This is an exceptionally long comment line intended to test horizontal line wrapping, clipping, and page boundary overflow inside the PDF rendering engine without truncation
  public enqueueWithAutomaticPreemptionThreshold(task: TTaskPayload, options: { bypassQueueIfHighPriority: boolean; maxQueueRetentionDurationMs: number; errorTelemetryCallback: (error: Error, payload: TTaskPayload) => void }): boolean {
    if (task.priority > 9000 && options.bypassQueueIfHighPriority) {
      console.log(\`[CRITICAL_EMERGENCY] Bypassing scheduler queue for task ID=\${task.id} with priority \${task.priority} at timestamp \${task.timestamp}\`);
      return true;
    }
    this.taskQueue.push(task);
    this.taskQueue.sort((a, b) => b.priority - a.priority || a.timestamp - b.timestamp);
    return false;
  }
}
\`\`\`

---

## 5. Multi-Page Extended Study Notes (Pagination & Page-Break Test)

### Section 5.1: Graph Theory Fundamentals
A graph \`G = (V, E)\` consists of a set of vertices \`V\` and a set of edges \`E\`. Graphs can be directed or undirected, weighted or unweighted, cyclic or acyclic.

#### Depth-First Search (DFS)
- Traverses as deep as possible before backtracking.
- Time Complexity: \`O(V + E)\`.
- Applications: Topological sorting, cycle detection, strongly connected components (Kosaraju / Tarjan).

#### Breadth-First Search (BFS)
- Explores neighbor vertices level by level.
- Time Complexity: \`O(V + E)\`.
- Applications: Shortest path in unweighted graphs, peer-to-peer torrent discovery, web crawlers.

### Section 5.2: Dynamic Programming Paradigms
Dynamic programming solves problems by combining solutions to subproblems, storing results in a lookup table (memoization or tabulation) to avoid recalculating overlapping subproblems.

1. **Optimal Substructure:** An optimal solution to the problem contains within it optimal solutions to subproblems.
2. **Overlapping Subproblems:** The space of subproblems is small; a recursive algorithm visits the same subproblems repeatedly.

#### Classic Problems & Recurrences:
- **0/1 Knapsack:** \`dp[i][w] = max(dp[i-1][w], dp[i-1][w-wt[i]] + val[i])\`
- **Longest Common Subsequence (LCS):** \`dp[i][j] = (X[i] == Y[j]) ? 1 + dp[i-1][j-1] : max(dp[i-1][j], dp[i][j-1])\`
- **Matrix Chain Multiplication:** Finding the optimal parenthesization order to minimize scalar multiplications.

### Section 5.3: Memory Management & Operating System Concurrency
Virtual memory abstracts physical storage, providing each process with a contiguous, private address space.

- **Paging:** Divides virtual memory into fixed-size pages (typically 4KB) mapped to physical frames via a page table.
- **Page Fault Handling:** Trap to OS kernel -> allocate physical frame -> read from swap/disk -> update page table entry -> restart instruction.
- **Deadlock Conditions (Coffman Conditions):**
  1. Mutual Exclusion
  2. Hold and Wait
  3. No Preemption
  4. Circular Wait

### Section 5.4: Review Summary & Exam Checklist
- [x] Verify asymptotic growth rates (\`O(1) < O(\\log n) < O(n) < O(n \\log n) < O(n^2) < O(2^n) < O(n!)\`)
- [x] Master Theorem case identification
- [x] Bengali language terminology test: উপাত্ত কাঠামো (Data Structure), অ্যালগরিদম (Algorithm), অনুসন্ধান (Search)
- [x] Page margin, header, and footer numbering validation (\`Page X of Y\`)
`;
