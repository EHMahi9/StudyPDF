import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font, renderToFile } from '@react-pdf/renderer';
import path from 'node:path';
import fs from 'node:fs';

const fontAnekBangla = path.resolve('benchmark/fonts/AnekBangla.ttf');
console.log('Registering font:', fontAnekBangla);

Font.register({
  family: 'BengaliFont',
  src: fontAnekBangla,
});

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: 'BengaliFont',
    lineHeight: 1.5,
    color: '#1a1a1a',
  },
  header: {
    fontSize: 8,
    marginBottom: 20,
    textAlign: 'center',
    color: '#888',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 36,
    right: 36,
    fontSize: 8,
    textAlign: 'center',
    color: '#888',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 4,
  },
  docTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#0f172a',
  },
  h2: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 14,
    marginBottom: 6,
    color: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    paddingBottom: 2,
  },
  h3: {
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 4,
    color: '#334155',
  },
  paragraph: {
    marginBottom: 6,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 3,
    paddingLeft: 10,
  },
  bullet: {
    width: 12,
  },
  listContent: {
    flex: 1,
  },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: '#3b82f6',
    backgroundColor: '#f8fafc',
    padding: 8,
    marginBottom: 8,
  },
  table: {
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tableHeaderRow: {
    backgroundColor: '#f1f5f9',
    fontWeight: 'bold',
  },
  tableCell: {
    flex: 1,
    padding: 5,
    fontSize: 8,
  },
  tableCellCenter: {
    flex: 1,
    padding: 5,
    fontSize: 8,
    textAlign: 'center',
  },
  codeBlock: {
    backgroundColor: '#0f172a',
    color: '#f8fafc',
    padding: 8,
    borderRadius: 4,
    fontFamily: 'Courier',
    fontSize: 7.5,
    lineHeight: 1.3,
    marginVertical: 6,
  },
  mathBox: {
    backgroundColor: '#fdf4ff',
    borderColor: '#d946ef',
    borderWidth: 1,
    padding: 6,
    borderRadius: 4,
    marginVertical: 6,
    textAlign: 'center',
  },
});

export const BenchmarkPdfDocument: React.FC = () => (
  <Document
    title="CS 301 Study Notes Benchmark"
    author="StudyPDF Benchmark Suite"
    subject="React-PDF Evaluation Sample"
  >
    <Page size="A4" style={styles.page}>
      <Text style={styles.header} fixed>
        StudyPDF Pre-Phase 2 Benchmark Spike — Document Renderer Test
      </Text>

      <Text style={styles.docTitle}>CS 301: Algorithms & Data Structures (স্টাডি নোটস)</Text>

      <Text style={styles.h2}>1. Bengali Script Fidelity Test (বাংলা লিপি ও যুক্তাক্ষর পরীক্ষা)</Text>
      <Text style={styles.paragraph}>
        বাংলা ভাষার জটিল যুক্তবর্ণ এবং স্বরবর্ণের অবস্থান সঠিকভাবে প্রদর্শিত হচ্ছে কিনা তা যাচাই করা অত্যন্ত গুরুত্বপূর্ণ।
      </Text>

      <View style={styles.listItem}>
        <Text style={styles.bullet}>•</Text>
        <Text style={styles.listContent}>
          স্বরচিহ্ন ও অবস্থান (Pre-base & Post-base Vowels): কি (ki), কী (kee), কে (ke), কৈ (koi), কো (ko), কৌ (kou), কৃ (kri).
        </Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>•</Text>
        <Text style={styles.listContent}>
          কঠিন যুক্তাক্ষর (Complex Conjuncts):
        </Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>ক্ষ (ক্ষমা, পরীক্ষা, শিক্ষক) [k + ss]</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>জ্ঞ (জ্ঞান, বিজ্ঞান, অজ্ঞ) [j + nya]</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>ত্ত (উত্তর, সত্ত্ব) [t + t]</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>ঙ্ক (অঙ্ক, অঙ্কন) [ng + k]</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>ণ্ড (কাণ্ড, খণ্ড) [nn + d]</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>ষ্ণ (উষ্ণ, কৃষ্ণ) [ss + nn]</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>হ্ম (ব্রাহ্মণ, ব্রহ্মপুত্র) [h + m]</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>ক্ত (রক্ত, ভক্তি) [k + t]</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>শ্চ (আশ্চর্য, নিশ্চয়) [sh + ch]</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>-</Text>
        <Text style={styles.listContent}>ষ্ঠ (শ্রেষ্ঠ, জ্যেষ্ঠ) [ss + tth]</Text>
      </View>

      <View style={styles.blockquote}>
        <Text>
          গুরুত্বপূর্ণ পর্যবেক্ষণ (Important Note): যদি PDF রেন্ডারারে হরফ বিন্যাস ইঞ্জিন (HarfBuzz / OpenType Complex Text Shaping) না থাকে, তবে 'বিজ্ঞান' শব্দটি ভেঙে 'ব ি জ ্ ঞ া ন' অথবা উল্টো দেখাবে।
        </Text>
      </View>

      <Text style={styles.h2}>2. Asymptotic Complexity & Analysis (অ্যালগরিদম জটিলতা)</Text>
      <Text style={styles.paragraph}>
        Algorithm analysis provides theoretical estimates for the resources needed by an algorithm which solves a specific computational problem.
      </Text>

      <Text style={styles.h3}>Key Master Theorem Formula</Text>
      <Text style={styles.paragraph}>Given a recurrence relation: T(n) = a * T(n / b) + f(n) where a &gt;= 1 and b &gt; 1:</Text>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>1.</Text>
        <Text style={styles.listContent}>If f(n) = O(n^(log_b(a) - ε)), then T(n) = Θ(n^(log_b(a))).</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>2.</Text>
        <Text style={styles.listContent}>If f(n) = Θ(n^(log_b(a)) * log^k(n)), then T(n) = Θ(n^(log_b(a)) * log^(k+1)(n)).</Text>
      </View>
      <View style={styles.listItem}>
        <Text style={styles.bullet}>3.</Text>
        <Text style={styles.listContent}>If f(n) = Ω(n^(log_b(a) + ε)), then T(n) = Θ(f(n)).</Text>
      </View>

      <View style={styles.mathBox}>
        <Text>E = mc^2  and  ∫ e^(-x^2) dx = √π (Raw text representation due to no native KaTeX in React-PDF)</Text>
      </View>

      <Text style={styles.h2}>3. Comparison of Sorting Algorithms (GFM Table Simulation)</Text>
      <View style={styles.table}>
        <View style={[styles.tableRow, styles.tableHeaderRow]}>
          <Text style={styles.tableCell}>Algorithm</Text>
          <Text style={styles.tableCellCenter}>Best Case</Text>
          <Text style={styles.tableCellCenter}>Average Case</Text>
          <Text style={styles.tableCellCenter}>Worst Case</Text>
          <Text style={styles.tableCellCenter}>Space</Text>
          <Text style={styles.tableCellCenter}>Stable?</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.tableCell}>Quicksort</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(n^2)</Text>
          <Text style={styles.tableCellCenter}>O(log n)</Text>
          <Text style={styles.tableCellCenter}>No</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.tableCell}>Mergesort</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(n)</Text>
          <Text style={styles.tableCellCenter}>Yes</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.tableCell}>Heapsort</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(1)</Text>
          <Text style={styles.tableCellCenter}>No</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.tableCell}>Timsort</Text>
          <Text style={styles.tableCellCenter}>O(n)</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(n log n)</Text>
          <Text style={styles.tableCellCenter}>O(n)</Text>
          <Text style={styles.tableCellCenter}>Yes</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.tableCell}>Bubble Sort (বাবল সর্ট)</Text>
          <Text style={styles.tableCellCenter}>O(n)</Text>
          <Text style={styles.tableCellCenter}>O(n^2)</Text>
          <Text style={styles.tableCellCenter}>O(n^2)</Text>
          <Text style={styles.tableCellCenter}>O(1)</Text>
          <Text style={styles.tableCellCenter}>Yes</Text>
        </View>
      </View>

      <Text style={styles.h2}>4. Code Block with Long Lines & Wrapping Simulation</Text>
      <View style={styles.codeBlock}>
        <Text>
{`export class PriorityTaskScheduler<TTaskPayload extends { id: string; priority: number; timestamp: number }> {
  private readonly taskQueue: Array<TTaskPayload> = [];
  
  // This is an exceptionally long comment line intended to test horizontal line wrapping, clipping, and page boundary overflow inside the PDF rendering engine without truncation
  public enqueueWithAutomaticPreemptionThreshold(task: TTaskPayload, options: { bypassQueueIfHighPriority: boolean; maxQueueRetentionDurationMs: number }): boolean {
    if (task.priority > 9000 && options.bypassQueueIfHighPriority) {
      console.log(\`[CRITICAL_EMERGENCY] Bypassing scheduler queue for task ID=\${task.id} with priority \${task.priority}\`);
      return true;
    }
    this.taskQueue.push(task);
    return false;
  }
}`}
        </Text>
      </View>

      <Text style={styles.h2}>5. Multi-Page Extended Study Notes (Pagination & Page-Break Test)</Text>
      
      <Text style={styles.h3}>Section 5.1: Graph Theory Fundamentals</Text>
      <Text style={styles.paragraph}>
        A graph G = (V, E) consists of a set of vertices V and a set of edges E. Graphs can be directed or undirected, weighted or unweighted, cyclic or acyclic.
      </Text>
      <Text style={styles.paragraph}>
        • Depth-First Search (DFS): Traverses as deep as possible before backtracking. Time Complexity: O(V + E). Applications: Topological sorting, cycle detection.
      </Text>
      <Text style={styles.paragraph}>
        • Breadth-First Search (BFS): Explores neighbor vertices level by level. Time Complexity: O(V + E). Applications: Shortest path in unweighted graphs, peer-to-peer discovery.
      </Text>

      <Text style={styles.h3}>Section 5.2: Dynamic Programming Paradigms</Text>
      <Text style={styles.paragraph}>
        Dynamic programming solves problems by combining solutions to subproblems, storing results in a lookup table (memoization or tabulation) to avoid recalculating overlapping subproblems.
      </Text>
      <Text style={styles.paragraph}>
        1. Optimal Substructure: An optimal solution to the problem contains within it optimal solutions to subproblems.
      </Text>
      <Text style={styles.paragraph}>
        2. Overlapping Subproblems: The space of subproblems is small; a recursive algorithm visits the same subproblems repeatedly.
      </Text>
      <Text style={styles.paragraph}>
        • 0/1 Knapsack: dp[i][w] = max(dp[i-1][w], dp[i-1][w-wt[i]] + val[i])
      </Text>
      <Text style={styles.paragraph}>
        • Longest Common Subsequence (LCS): dp[i][j] = (X[i] == Y[j]) ? 1 + dp[i-1][j-1] : max(dp[i-1][j], dp[i][j-1])
      </Text>

      <Text style={styles.h3}>Section 5.3: Memory Management & Operating System Concurrency</Text>
      <Text style={styles.paragraph}>
        Virtual memory abstracts physical storage, providing each process with a contiguous, private address space.
      </Text>
      <Text style={styles.paragraph}>
        • Paging: Divides virtual memory into fixed-size pages (typically 4KB) mapped to physical frames via a page table.
      </Text>
      <Text style={styles.paragraph}>
        • Page Fault Handling: Trap to OS kernel -&gt; allocate physical frame -&gt; read from swap/disk -&gt; update page table entry -&gt; restart instruction.
      </Text>
      <Text style={styles.paragraph}>
        • Deadlock Conditions: 1. Mutual Exclusion, 2. Hold and Wait, 3. No Preemption, 4. Circular Wait.
      </Text>

      <Text style={styles.h3}>Section 5.4: Review Summary & Exam Checklist</Text>
      <Text style={styles.paragraph}>
        [x] Verify asymptotic growth rates (O(1) &lt; O(log n) &lt; O(n) &lt; O(n log n) &lt; O(n^2) &lt; O(2^n) &lt; O(n!))
      </Text>
      <Text style={styles.paragraph}>
        [x] Master Theorem case identification
      </Text>
      <Text style={styles.paragraph}>
        [x] Bengali language terminology test: উপাত্ত কাঠামো (Data Structure), অ্যালগরিদম (Algorithm), অনুসন্ধান (Search)
      </Text>
      <Text style={styles.paragraph}>
        [x] Page margin, header, and footer numbering validation
      </Text>

      <Text
        style={styles.footer}
        render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
        fixed
      />
    </Page>
  </Document>
);

async function run() {
  const outputPath = path.resolve('benchmark/output/react-pdf-sample.pdf');
  console.log('Generating PDF via @react-pdf/renderer...');
  const start = performance.now();
  await renderToFile(<BenchmarkPdfDocument />, outputPath);
  const duration = (performance.now() - start).toFixed(2);
  const stats = fs.statSync(outputPath);
  console.log(`Successfully generated: ${outputPath}`);
  console.log(`Render time: ${duration} ms`);
  console.log(`File size: ${(stats.size / 1024).toFixed(2)} KB`);
}

run().catch((err) => {
  console.error('Error running @react-pdf/renderer benchmark:', err);
  process.exit(1);
});
