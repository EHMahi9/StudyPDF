export const VERIFICATION_MARKDOWN = `# CS 402: Advanced Algorithms & Data Structures (উন্নত অ্যালগরিদম ও ডেটা স্ট্রাকচার)

## 1. Bengali Script & Typography Fidelity Test (বাংলা লিপি ও জটিল যুক্তাক্ষর)
বাংলা ভাষার জটিল যুক্তবর্ণ, হসন্ত, কার-চিহ্ন এবং মিশ্র টেক্সট সঠিক অবস্থানে রেন্ডার হচ্ছে কিনা তা পরীক্ষা করা হচ্ছে।
- **জটিল যুক্তাক্ষর পরীক্ষা**: বিজ্ঞান (Jñā / Gyāna), ব্রাহ্মণ (Hma), ক্ষমা (Kṣa), এবং কৃ (Kṛ-kāra)।
- **অন্যান্য যুক্তবর্ণ**: সত্ত্ব, অঙ্ক, কাণ্ড, উষ্ণ, রক্ত, নিশ্চয়, শ্রেষ্ঠ, রাষ্ট্র, শৃঙ্খলা, আহ্লাদ।
- **কার-চিহ্নের অবস্থান ও মাত্রা**: কি (ki), কী (kee), কে (ke), কৈ (koi), কো (ko), কৌ (kou), কৃ (kri), ক্র (kra)।
- **মিশ্র বাক্য (Mixed Bengali & English)**: অ্যালগরিদমের Time Complexity হলো \`O(n log n)\` এবং Space Complexity \`O(n)\`। বিস্তারিত জানতে দেখুন [StudyPDF Specification](https://studypdf.local)।

> **গুরুত্বপূর্ণ পর্যবেক্ষণ (Notice):** এই নথিটি ব্রাউজারের আসল প্রিন্ট ইঞ্জিনের মাধ্যমে ভেক্টর কোয়ালিটিতে সেভ হবে এবং সমস্ত বাংলা হরফ সিলেক্ট ও সার্চ করা যাবে।

## 2. Advanced Mathematical Equations (KaTeX Vector Formulas)
Einstein's Mass-Energy Relation in inline format: $E = mc^2$, where $c \\approx 3 \\times 10^8 \\text{ m/s}$.

The Gaussian Probability Integral:
$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$

Master Theorem Recurrence Relation for Divide-and-Conquer:
\\[
T(n) = a T\\left(\\frac{n}{b}\\right) + f(n) \\implies T(n) = \\Theta(n^{\\log_b a}) \\quad \\text{if } f(n) = O(n^{\\log_b a - \\epsilon})
\\]

Discrete Fourier Transform (DFT) Definition:
$$
X_k = \\sum_{n=0}^{N-1} x_n \\cdot e^{-i 2\\pi k n / N} = \\sum_{n=0}^{N-1} x_n \\left[ \\cos\\left(\\frac{2\\pi k n}{N}\\right) - i \\sin\\left(\\frac{2\\pi k n}{N}\\right) \\right]
$$

## 3. Algorithm Benchmark & Asymptotic Bounds (GFM Table)

| Algorithm Name (নাম) | Best Case | Average Case | Worst Case | Memory / Space | Stable Sort? | Bengali Annotation |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Quicksort (কুইকসর্ট)** | $O(n \\log n)$ | $O(n \\log n)$ | $O(n^2)$ | $O(\\log n)$ | No | বিভাজন ও জয় (Divide and Conquer) |
| **Mergesort (মার্জসর্ট)** | $O(n \\log n)$ | $O(n \\log n)$ | $O(n \\log n)$ | $O(n)$ | Yes | ধারাবাহিক মেমরি প্রয়োজন |
| **Heapsort (হিপসর্ট)** | $O(n \\log n)$ | $O(n \\log n)$ | $O(n \\log n)$ | $O(1)$ | No | ইন-প্লেস সিলেকশন ট্রি |
| **Bubble Sort (বাবল সর্ট)** | $O(n)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ | Yes | সরল বিনিময় অ্যালগরিদম |
| **Radix Sort (রেডিক্স সর্ট)** | $O(nk)$ | $O(nk)$ | $O(nk)$ | $O(n + k)$ | Yes | অঙ্কভিত্তিক অরৈখিক সর্টিং |

## 4. Code Implementation with Long Lines (>150 Characters)

\`\`\`typescript
export class ConcurrentDistributedPriorityQueue<TPriorityItem extends { id: string; priorityScore: number; timestampEpochMs: number; metadataPayload?: Record<string, unknown> }> {
  private readonly internalExecutionRingBuffer: Array<TPriorityItem> = [];
  
  // This is an exceptionally long comment line exceeding 150 characters designed specifically to test whether the production print stylesheet correctly wraps preformatted code blocks without clipping or horizontal overflow off the printable A4 page
  public dispatchHighestPrecedenceTaskWithAutomaticWorkerReallocation(taskItem: TPriorityItem, executionContextOptions: { bypassQueueIfHighPriority: boolean; maxQueueRetentionDurationMs: number; errorTelemetryCallback: (error: Error, payload: TPriorityItem) => void }): boolean {
    if (taskItem.priorityScore > 9000 && executionContextOptions.bypassQueueIfHighPriority) {
      console.log(\`[CRITICAL_EMERGENCY] Dispatching task immediately: ID=\${taskItem.id}, score=\${taskItem.priorityScore}, timestamp=\${taskItem.timestampEpochMs}\`);
      return true;
    }
    this.internalExecutionRingBuffer.push(taskItem);
    return false;
  }
}
\`\`\`

## 5. Extended Multi-Page Academic Revision Content

### 5.1 Dynamic Programming on Trees
Tree DP computes subtree solutions bottom-up using post-order depth-first traversal. For any node $u$ with children $v \\in \\text{children}(u)$, the optimal state transitions depend strictly on subtree optimality.

1. **State Definition**: Let $dp[u][0]$ be the max independent set without node $u$, and $dp[u][1]$ be the max set including node $u$.
2. **Transition Formula**:
   $$
   dp[u][0] = \\sum_{v \\in \\text{children}(u)} \\max(dp[v][0], dp[v][1])
   $$
   $$
   dp[u][1] = 1 + \\sum_{v \\in \\text{children}(u)} dp[v][0]
   $$

### 5.2 Network Flow & Cut Theorems
The Max-Flow Min-Cut theorem establishes that the maximum amount of flow passing from source $s$ to sink $t$ equals the total capacity of the edges in the minimum cut separating $s$ and $t$.

- Edmonds-Karp implementation uses BFS augmenting paths in $O(V E^2)$.
- Dinic's blocking flow algorithm achieves $O(V^2 E)$ in general networks and $O(E \\sqrt{V})$ in unit networks.

### 5.3 Exam Checklist & Terminology
- [x] Bengali Conjuncts verified: বিজ্ঞান, ব্রাহ্মণ, ক্ষমা, কৃ
- [x] Asymptotic Complexity: $O(1) < O(\\log n) < O(\\sqrt{n}) < O(n) < O(n \\log n) < O(n^2) < O(2^n)$
- [x] Zero network transmission confirmed (100% Client-Side Privacy)
`;
