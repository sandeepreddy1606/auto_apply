import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, viz, warn } from '../kit'

const BIG = Array.from({ length: 3000 }, (_, i) => (i * 7919) % 3001)
const BIG_K = Array.from({ length: 4000 }, (_, i) => (i * 37) % 4001)

const SORT_TESTS = [
  { args: [[5, 2, 9, 1, 5, 6]], expect: [1, 2, 5, 5, 6, 9], sample: true },
  { args: [[]], expect: [], note: 'empty' },
  { args: [[1]], expect: [1] },
  { args: [[9, 8, 7, 6, 5, 4, 3, 2, 1]], expect: [1, 2, 3, 4, 5, 6, 7, 8, 9], note: 'reverse sorted' },
  { args: [[-1, 0, -5, 8, 8, 3, 3, 3]], expect: [-5, -1, 0, 3, 3, 3, 8, 8] },
  { args: [BIG], expect: [...BIG].sort((x, y) => x - y), note: 'large' },
]

export const mergeSort: Topic = {
  id: 'merge-sort',
  title: 'Merge sort',
  summary: 'Split in half, sort each half, merge the two sorted halves: O(n log n) always, and stable.',
  tagline: 'Divide, sort, merge',
  hook: { big: 'n log n', small: 'in the worst case too, which quick sort can’t promise.' },
  terms: [
    { term: 'Divide and conquer', def: 'Split into subproblems, solve them, combine the answers.' },
    { term: 'Merge', def: 'Combine two sorted runs into one by repeatedly taking the smaller front.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['recursion-trees', 'insertion-sort'],
  objectives: [
    'Implement merge with two pointers',
    'Implement recursive merge sort',
    'Use merging to count inversions',
  ],
  concepts: ['sorting', 'divide-and-conquer'],
  steps: {
    understand: [
      p('A single element is sorted. Sort the left half and the right half recursively, then merge them: compare the fronts, copy the smaller, advance. The merge is O(n), and there are log n levels of halving.'),
      viz('merge-sort', { array: [38, 27, 43, 3, 9, 82, 10] }, 'Halves are sorted, then merged back together.'),
      key('Stable', 'When the fronts are equal, take from the left half first (≤). Equal values keep their order.'),
    ],
    logic: [
      ul([
        'mergeSort(a, lo, hi): if lo ≥ hi return; mid = (lo + hi)/2; sort both halves; merge.',
        'merge: copy a[lo..hi] into tmp; i = lo, j = mid + 1; write the smaller of tmp[i], tmp[j] back.',
        'When one side runs out, copy the rest of the other.',
        'Allocate one tmp array up front to avoid allocating per call.',
      ]),
      warn('< breaks stability', 'Taking from the right on ties (tmp[j] ≤ tmp[i]) swaps equal values.'),
    ],
    java: [
      java('Merge sort', String.raw`import java.util.Arrays;

public class Main {
    static void sort(int[] a) { mergeSort(a, new int[a.length], 0, a.length - 1); }

    static void mergeSort(int[] a, int[] tmp, int lo, int hi) {
        if (lo >= hi) return;
        int mid = (lo + hi) >>> 1;
        mergeSort(a, tmp, lo, mid);
        mergeSort(a, tmp, mid + 1, hi);
        for (int k = lo; k <= hi; k++) tmp[k] = a[k];
        int i = lo, j = mid + 1;
        for (int k = lo; k <= hi; k++) {
            if (i > mid) a[k] = tmp[j++];
            else if (j > hi) a[k] = tmp[i++];
            else if (tmp[i] <= tmp[j]) a[k] = tmp[i++];
            else a[k] = tmp[j++];
        }
    }

    public static void main(String[] args) {
        int[] a = {38, 27, 43, 3, 9, 82, 10};
        sort(a);
        System.out.println(Arrays.toString(a));
    }
}`, '[3, 9, 10, 27, 38, 43, 82]'),
    ],
    dryrun: [
      trace(['Left', 'Right', 'Take', 'Merged'], [['[3, 27, 38, 43]', '[9, 10, 82]', '3', '[3]'], ['[27, 38, 43]', '[9, 10, 82]', '9', '[3, 9]'], ['[27, 38, 43]', '[10, 82]', '10', '[3, 9, 10]'], ['[27, 38, 43]', '[82]', '27, 38, 43', '[3, 9, 10, 27, 38, 43]'], ['[]', '[82]', '82', 'done']], 'the final merge'),
      q(choice('ms-dry-1', 'Merging [1, 4] and [2, 3]: the order taken is…', ['1, 2, 3, 4', '1, 4, 2, 3', '2, 3, 1, 4', '1, 2, 4, 3'], 0, 'Always take the smaller front.', 'sorting')),
    ],
    complexity: [p('T(n) = 2T(n/2) + n = O(n log n) in every case. Extra space O(n) for tmp, plus O(log n) stack. Stable.')],
    practise: [
      q(choice('ms-p-1', 'Merge sort’s worst case is…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 1, 'The split is always in half.', 'sorting')),
      q(choice('ms-p-2', 'Its main drawback compared with quick sort:', ['Not stable', 'O(n) extra memory', 'O(n²) worst case', 'Needs integers'], 1, 'The merge needs a buffer.', 'sorting')),
    ],
  },
  mistakes: [
    'mid computed as (lo + hi) / 2 with huge indices (overflow; use >>> 1).',
    'Forgetting to copy the leftovers of one side.',
    'Allocating a new tmp in every call.',
  ],
  interview: [{ q: 'Why is merge sort good for linked lists and external sorting?', a: 'It only needs sequential access: merging reads both runs front to back, so it works on lists and on files too big for memory.' }],
  problems: [
    problem({
      id: 'ms-sort', title: 'Implement merge sort', difficulty: 'medium', concepts: ['sorting', 'divide-and-conquer'],
      statement: 'Sort a ascending, in place, with merge sort.',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'sort', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: SORT_TESTS,
      hints: ['Recursively sort halves.', 'Merge with two pointers into a temporary copy.', 'Take from the left on ties; copy leftovers.'],
      approaches: [{ title: 'Top-down merge sort', idea: 'Split, recurse, merge.', code: String.raw`class Solution {
    public void sort(int[] a) {
        go(a, new int[a.length], 0, a.length - 1);
    }

    private void go(int[] a, int[] tmp, int lo, int hi) {
        if (lo >= hi) return;
        int mid = (lo + hi) >>> 1;
        go(a, tmp, lo, mid);
        go(a, tmp, mid + 1, hi);
        for (int k = lo; k <= hi; k++) tmp[k] = a[k];
        int i = lo, j = mid + 1;
        for (int k = lo; k <= hi; k++) {
            if (i > mid) a[k] = tmp[j++];
            else if (j > hi) a[k] = tmp[i++];
            else if (tmp[i] <= tmp[j]) a[k] = tmp[i++];
            else a[k] = tmp[j++];
        }
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'ms-inversions', title: 'Count inversions', difficulty: 'hard', concepts: ['divide-and-conquer'],
      statement: 'Return the number of pairs i < j with a[i] > a[j], in O(n log n).',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'inversions', params: [['a', 'int[]']], returns: 'long' },
      tests: [
        { args: [[2, 4, 1, 3, 5]], expect: 3, sample: true }, { args: [[]], expect: 0 }, { args: [[1, 2, 3]], expect: 0 },
        { args: [[5, 4, 3, 2, 1]], expect: 10 }, { args: [[2, 2, 1]], expect: 2, note: 'equal values are not inversions' },
      ],
      hints: ['O(n²) pairs is too slow.', 'During a merge, when you take from the right half, it is smaller than every remaining left element.', 'Add (mid − i + 1) each time you take from the right.'],
      approaches: [{ title: 'Merge sort with a counter', idea: 'Count cross-half inversions while merging.', code: String.raw`class Solution {
    public long inversions(int[] a) {
        int[] b = a.clone();
        return go(b, new int[b.length], 0, b.length - 1);
    }

    private long go(int[] a, int[] tmp, int lo, int hi) {
        if (lo >= hi) return 0;
        int mid = (lo + hi) >>> 1;
        long count = go(a, tmp, lo, mid) + go(a, tmp, mid + 1, hi);
        for (int k = lo; k <= hi; k++) tmp[k] = a[k];
        int i = lo, j = mid + 1;
        for (int k = lo; k <= hi; k++) {
            if (i > mid) a[k] = tmp[j++];
            else if (j > hi) a[k] = tmp[i++];
            else if (tmp[i] <= tmp[j]) a[k] = tmp[i++];
            else { a[k] = tmp[j++]; count += mid - i + 1; }
        }
        return count;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ms-a-1', 'Merging two sorted halves of total length n costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 2, 'Each element is copied once.', 'sorting'),
      choice('ms-a-2', 'How many levels of halving for n = 1024?', ['10', '32', '512', '1024'], 0, 'log₂ 1024 = 10.', 'divide-and-conquer'),
      choice('ms-a-3', 'Merge sort is…', ['stable, O(n) extra space', 'unstable, in place', 'stable, in place', 'unstable, O(n) extra space'], 0, 'With ≤ on ties.', 'sorting'),
      output('ms-a-4', 'What does this print?', 'int[] L = {1, 5}, R = {2, 3, 9};\nint i = 0, j = 0;\nStringBuilder sb = new StringBuilder();\nwhile (i < 2 && j < 3) sb.append(L[i] <= R[j] ? L[i++] : R[j++]);\nSystem.out.println(sb);', '1235', 'The loop stops when L runs out; 9 is never appended.', 'sorting'),
    ],
    problems: ['ms-sort'],
  },
  takeaways: [
    'Split, sort halves, merge: O(n log n) always.',
    'Stable with ≤; needs O(n) extra space.',
    'The merge step can count inversions.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §2.2' }],
}

export const quickSort: Topic = {
  id: 'quick-sort',
  title: 'Quick sort',
  summary: 'Partition around a pivot so smaller values go left and larger go right, then sort each side: fast in practice, in place.',
  tagline: 'Partition, then recurse',
  hook: { big: 'O(n log n)', small: 'on average with a random pivot; O(n²) if the pivot is always the worst.' },
  terms: [
    { term: 'Pivot', def: 'The value everything is compared against during partitioning.' },
    { term: 'Partition', def: 'Rearrange so the pivot lands in its final place with smaller values left, larger right.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['merge-sort'],
  objectives: [
    'Implement Lomuto partition and quick sort',
    'Explain the worst case and how random pivots avoid it',
    'Use partitioning for other problems (Dutch flag)',
  ],
  concepts: ['sorting', 'divide-and-conquer'],
  steps: {
    understand: [
      p('Pick a pivot. Partition: walk the range, moving every value smaller than the pivot to the front, then put the pivot right after them. The pivot is now in its final sorted position; recurse on both sides.'),
      viz('quick-sort', { array: [35, 12, 48, 7, 29, 3, 41, 20] }, 'Each partition fixes one pivot in place.'),
      key('Pivot choice', 'Always picking the last element makes sorted input O(n²): every partition peels off one element. A random pivot makes that vanishingly unlikely.'),
    ],
    logic: [
      ul([
        'Lomuto: pivot = a[hi]; i = lo; for j in lo..hi−1: if a[j] < pivot swap a[i++], a[j]; finally swap a[i], a[hi]; return i.',
        'Random pivot: swap a random index into hi first.',
        'Many duplicates: three-way partition (< pivot, = pivot, > pivot) keeps it fast.',
        'Not stable: partitioning swaps across long distances.',
      ]),
      warn('All-equal input', 'Plain Lomuto puts every equal element on one side: O(n²). Three-way partitioning fixes it.'),
    ],
    java: [
      java('Quick sort with a random pivot', String.raw`import java.util.*;

public class Main {
    static Random rnd = new Random(1);

    static int partition(int[] a, int lo, int hi) {
        int r = lo + rnd.nextInt(hi - lo + 1);
        int t = a[r]; a[r] = a[hi]; a[hi] = t;
        int pivot = a[hi], i = lo;
        for (int j = lo; j < hi; j++) {
            if (a[j] < pivot) { t = a[i]; a[i] = a[j]; a[j] = t; i++; }
        }
        t = a[i]; a[i] = a[hi]; a[hi] = t;
        return i;
    }

    static void quickSort(int[] a, int lo, int hi) {
        if (lo >= hi) return;
        int p = partition(a, lo, hi);
        quickSort(a, lo, p - 1);
        quickSort(a, p + 1, hi);
    }

    public static void main(String[] args) {
        int[] a = {35, 12, 48, 7, 29, 3, 41, 20};
        quickSort(a, 0, a.length - 1);
        System.out.println(Arrays.toString(a));
    }
}`, '[3, 7, 12, 20, 29, 35, 41, 48]'),
    ],
    dryrun: [
      trace(['j', 'a[j]', '< 20?', 'i after', 'Array'], [['0', '35', 'no', '0', '35 12 48 7 29 3 41 | 20'], ['1', '12', 'yes', '1', '12 35 48 7 29 3 41 | 20'], ['3', '7', 'yes', '2', '12 7 48 35 29 3 41 | 20'], ['5', '3', 'yes', '3', '12 7 3 35 29 48 41 | 20'], ['end', '–', 'swap a[3], pivot', '–', '12 7 3 20 29 48 41 35']], 'Lomuto partition with pivot 20 (last element)'),
      q(choice('qs-dry-1', 'After partitioning around pivot p, which is guaranteed?', ['Both sides are sorted', 'p is in its final position', 'The array is half sorted', 'Nothing'], 1, 'Everything left is smaller, right is not smaller.', 'sorting')),
    ],
    complexity: [table(['Case', 'Time'], [['Average / random pivot', 'O(n log n)'], ['Worst (bad pivots every time)', 'O(n²)'], ['Space', 'O(log n) stack on average']])],
    practise: [
      q(choice('qs-p-1', 'Last-element pivot on already sorted input gives…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 2, 'Each partition removes just one element.', 'sorting')),
      q(choice('qs-p-2', 'Why is quick sort usually faster than merge sort in practice?', ['Better worst case', 'In place with tight, cache-friendly loops', 'It’s stable', 'Fewer comparisons always'], 1, 'Less memory traffic.', 'sorting')),
    ],
  },
  mistakes: [
    'Always using the first or last element as the pivot.',
    'Recursing on ranges that include the pivot again (infinite recursion).',
    'Forgetting it’s unstable.',
  ],
  interview: [{ q: 'Sort an array of 0s, 1s and 2s in one pass?', a: 'Dutch national flag: three pointers low, mid, high; swap 0s to low and 2s to high. A three-way partition around 1.' }],
  problems: [
    problem({
      id: 'qs-sort', title: 'Implement quick sort', difficulty: 'medium', concepts: ['sorting', 'divide-and-conquer'],
      statement: 'Sort a ascending, in place, with quick sort.',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'sort', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: SORT_TESTS,
      hints: ['Partition around a pivot; recurse on both sides.', 'Use a random pivot to dodge sorted-input worst cases.', 'Lomuto: everything < pivot moves before index i; then swap the pivot into i.'],
      approaches: [{ title: 'Random-pivot quick sort', idea: 'Lomuto partition, recurse.', code: String.raw`import java.util.*;

class Solution {
    private final Random rnd = new Random(7);

    public void sort(int[] a) { qs(a, 0, a.length - 1); }

    private void qs(int[] a, int lo, int hi) {
        if (lo >= hi) return;
        int r = lo + rnd.nextInt(hi - lo + 1);
        swap(a, r, hi);
        int pivot = a[hi], i = lo;
        for (int j = lo; j < hi; j++) if (a[j] < pivot) swap(a, i++, j);
        swap(a, i, hi);
        qs(a, lo, i - 1);
        qs(a, i + 1, hi);
    }

    private void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }
}`, time: 'O(n log n) expected', space: 'O(log n)' }],
      expected: { time: 'O(n log n)', space: 'O(log n)' },
    }),
    problem({
      id: 'qs-colors', title: 'Sort 0s, 1s and 2s', difficulty: 'medium', concepts: ['sorting'],
      statement: 'a contains only 0, 1 and 2. Sort it in place in one pass, without counting.',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'sortColors', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: [
        { args: [[2, 0, 2, 1, 1, 0]], expect: [0, 0, 1, 1, 2, 2], sample: true }, { args: [[]], expect: [] }, { args: [[2, 0, 1]], expect: [0, 1, 2] },
        { args: [[1, 1, 1]], expect: [1, 1, 1] }, { args: [[2, 2, 0, 0]], expect: [0, 0, 2, 2] },
      ],
      hints: ['Three regions: 0s at the front, 2s at the back, 1s in the middle.', 'Pointers low, mid, high.', 'a[mid] == 0: swap with low, advance both; == 2: swap with high, high−− (don’t advance mid); == 1: mid++.'],
      approaches: [{ title: 'Dutch national flag', idea: 'Three-way partition around 1.', code: String.raw`class Solution {
    public void sortColors(int[] a) {
        int lo = 0, mid = 0, hi = a.length - 1;
        while (mid <= hi) {
            if (a[mid] == 0) { int t = a[lo]; a[lo++] = a[mid]; a[mid++] = t; }
            else if (a[mid] == 2) { int t = a[hi]; a[hi--] = a[mid]; a[mid] = t; }
            else mid++;
        }
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('qs-a-1', 'Quick sort’s expected time with random pivots:', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 1, 'Balanced splits on average.', 'sorting'),
      choice('qs-a-2', 'Is quick sort stable?', ['Yes', 'No'], 1, 'Partition swaps jump over equal values.', 'sorting'),
      choice('qs-a-3', 'Extra space of in-place quick sort (average):', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 1, 'The recursion stack.', 'sorting'),
      output('qs-a-4', 'Partition {4, 1, 3, 2} around pivot 2 (last), Lomuto. What is printed?', 'int[] a = {4, 1, 3, 2};\nint pivot = a[3], i = 0;\nfor (int j = 0; j < 3; j++) if (a[j] < pivot) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; }\nint t = a[i]; a[i] = a[3]; a[3] = t;\nSystem.out.println(i + " " + a[0] + a[1] + a[2] + a[3]);', '1 1234', 'Only 1 is smaller; the pivot lands at index 1.', 'sorting'),
    ],
    problems: ['qs-sort'],
  },
  takeaways: [
    'Partition puts the pivot in its final place.',
    'Random pivots give expected O(n log n); worst case O(n²).',
    'In place, unstable; three-way partition handles duplicates.',
  ],
  sources: [{ title: 'Hoare, “Quicksort”, The Computer Journal 5(1), 1962' }],
}

export const quickselect: Topic = {
  id: 'quickselect',
  title: 'Quickselect',
  summary: 'Find the k-th smallest element in expected O(n) by partitioning and recursing into only one side.',
  tagline: 'Partition, keep one side',
  hook: { big: 'O(n)', small: 'expected, to find a median, without sorting.' },
  terms: [
    { term: 'Order statistic', def: 'The k-th smallest value.' },
    { term: 'Quickselect', def: 'Quick sort’s partition, but recursing only where k is.' },
  ],
  minutes: 20,
  difficulty: 'medium',
  prerequisites: ['quick-sort'],
  objectives: [
    'Implement quickselect iteratively',
    'Explain why it’s O(n) on average',
    'Find the k-th largest and the median',
  ],
  concepts: ['sorting', 'divide-and-conquer'],
  steps: {
    understand: [
      p('After a partition, the pivot sits at index p in its sorted position. If p == k, done. If k < p, the answer is on the left; otherwise on the right. Only one side is ever searched.'),
      key('Why O(n)', 'Each round works on about half the previous range on average: n + n/2 + n/4 + … < 2n.'),
    ],
    logic: [
      ul([
        'Target index for the k-th smallest (1-based) is k − 1; for the k-th largest it is n − k.',
        'Loop: p = partition(lo, hi); if p == target return a[p]; move lo or hi.',
        'Random pivots avoid the O(n²) worst case.',
        'It rearranges the array; clone it if the caller needs the original.',
      ]),
      warn('Heap alternative', 'A size-k heap gives O(n log k) and doesn’t modify the array; quickselect is faster on average but not stable in time.'),
    ],
    java: [
      java('k-th smallest and median', String.raw`import java.util.*;

public class Main {
    static Random rnd = new Random(3);

    static int select(int[] a, int target) {
        int lo = 0, hi = a.length - 1;
        while (true) {
            int r = lo + rnd.nextInt(hi - lo + 1);
            int t = a[r]; a[r] = a[hi]; a[hi] = t;
            int pivot = a[hi], i = lo;
            for (int j = lo; j < hi; j++) if (a[j] < pivot) { t = a[i]; a[i] = a[j]; a[j] = t; i++; }
            t = a[i]; a[i] = a[hi]; a[hi] = t;
            if (i == target) return a[i];
            if (target < i) hi = i - 1; else lo = i + 1;
        }
    }

    public static void main(String[] args) {
        int[] a = {7, 10, 4, 3, 20, 15};
        System.out.println(select(a.clone(), 2));                 // 3rd smallest
        System.out.println(select(a.clone(), a.length - 2));      // 2nd largest
        int[] b = {9, 1, 5, 3, 7};
        System.out.println(select(b, b.length / 2));             // median
    }
}`, '7\n15\n5'),
    ],
    dryrun: [
      trace(['Range', 'Pivot lands at', 'target = 2', 'Next range'], [['[0, 5]', '4', '2 < 4', '[0, 3]'], ['[0, 3]', '1', '2 > 1', '[2, 3]'], ['[2, 3]', '2', 'found', '–']], 'one possible run (pivots are random)'),
      q(choice('qk-dry-1', 'After a partition, the pivot is at index 6 and you want index 2. Next you search…', ['indices 7..hi', 'indices lo..5', 'both sides', 'stop'], 1, 'Index 2 is to the left of the pivot.', 'sorting')),
    ],
    complexity: [p('Expected O(n), worst case O(n²) (made unlikely by random pivots). O(1) extra space for the loop version.')],
    practise: [
      q(choice('qk-p-1', 'k-th largest of n elements is the element at sorted index…', ['k', 'k − 1', 'n − k', 'n − k − 1'], 2, '1st largest is index n − 1.', 'sorting')),
      q(choice('qk-p-2', 'Why is quickselect faster than quick sort?', ['Better pivots', 'It recurses into only one side', 'It uses a heap', 'It’s not'], 1, 'Half the work disappears each round.', 'divide-and-conquer')),
    ],
  },
  mistakes: [
    'Mixing up 1-based k and 0-based indices.',
    'Recursing into both sides (that’s quick sort).',
    'Destroying the caller’s array order without cloning.',
  ],
  interview: [{ q: 'k-th largest in a stream?', a: 'Quickselect needs all the data; for a stream keep a min-heap of size k: its top is the k-th largest.' }],
  problems: [
    problem({
      id: 'qk-kth-largest', title: 'k-th largest element', difficulty: 'medium', concepts: ['divide-and-conquer'],
      statement: 'Return the k-th largest element of a (counting duplicates), in expected O(n).',
      constraints: ['1 ≤ k ≤ n ≤ 10⁵'],
      sig: { name: 'kthLargest', params: [['a', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 2, 1, 5, 6, 4], 2], expect: 5, sample: true }, { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expect: 4 }, { args: [[1], 1], expect: 1 },
        { args: [[7, 7, 7], 2], expect: 7 }, { args: [BIG_K, 1], expect: Math.max(...BIG_K), note: 'large' },
      ],
      hints: ['The k-th largest sits at sorted index n − k.', 'Partition; keep only the side containing that index.', 'Use a random pivot.'],
      approaches: [{ title: 'Quickselect', idea: 'Partition until the pivot lands on n − k.', code: String.raw`import java.util.*;

class Solution {
    public int kthLargest(int[] a, int k) {
        int[] b = a.clone();
        Random rnd = new Random(11);
        int target = b.length - k, lo = 0, hi = b.length - 1;
        while (true) {
            int r = lo + rnd.nextInt(hi - lo + 1);
            int t = b[r]; b[r] = b[hi]; b[hi] = t;
            int pivot = b[hi], i = lo;
            for (int j = lo; j < hi; j++) if (b[j] < pivot) { t = b[i]; b[i] = b[j]; b[j] = t; i++; }
            t = b[i]; b[i] = b[hi]; b[hi] = t;
            if (i == target) return b[i];
            if (target < i) hi = i - 1; else lo = i + 1;
        }
    }
}`, time: 'O(n) expected', space: 'O(n) for the copy' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'qk-median', title: 'Median', difficulty: 'medium', concepts: ['divide-and-conquer'],
      statement: 'Return the median of a as a double: the middle value for odd n, the average of the two middle values for even n.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'median', params: [['a', 'int[]']], returns: 'double' },
      compare: 'float',
      tests: [
        { args: [[9, 1, 5, 3, 7]], expect: 5, sample: true }, { args: [[4, 1, 3, 2]], expect: 2.5, sample: true }, { args: [[8]], expect: 8 },
        { args: [[1, 1]], expect: 1 }, { args: [[-5, 10]], expect: 2.5 },
      ],
      hints: ['Odd: the element at index n/2 after sorting.', 'Even: average of indices n/2 − 1 and n/2.', 'Quickselect each index (or sort; both pass here).'],
      approaches: [
        { title: 'Quickselect twice', idea: 'Select the middle index (or two).', code: String.raw`import java.util.*;

class Solution {
    private final Random rnd = new Random(5);

    public double median(int[] a) {
        int n = a.length;
        if (n % 2 == 1) return select(a.clone(), n / 2);
        return (select(a.clone(), n / 2 - 1) + (double) select(a.clone(), n / 2)) / 2;
    }

    private int select(int[] b, int target) {
        int lo = 0, hi = b.length - 1;
        while (true) {
            int r = lo + rnd.nextInt(hi - lo + 1);
            int t = b[r]; b[r] = b[hi]; b[hi] = t;
            int pivot = b[hi], i = lo;
            for (int j = lo; j < hi; j++) if (b[j] < pivot) { t = b[i]; b[i] = b[j]; b[j] = t; i++; }
            t = b[i]; b[i] = b[hi]; b[hi] = t;
            if (i == target) return b[i];
            if (target < i) hi = i - 1; else lo = i + 1;
        }
    }
}`, time: 'O(n) expected', space: 'O(n)' },
        { title: 'Sort', idea: 'Simpler, O(n log n).', code: String.raw`import java.util.*;

class Solution {
    public double median(int[] a) {
        int[] b = a.clone();
        Arrays.sort(b);
        int n = b.length;
        return n % 2 == 1 ? b[n / 2] : (b[n / 2 - 1] + (double) b[n / 2]) / 2;
    }
}`, time: 'O(n log n)', space: 'O(n)' },
      ],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('qk-a-1', 'Quickselect’s expected time:', ['O(log n)', 'O(n)', 'O(n log n)', 'O(n²)'], 1, 'n + n/2 + n/4 + … < 2n.', 'divide-and-conquer'),
      choice('qk-a-2', 'Quickselect’s worst case (always bad pivots):', ['O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)'], 2, 'Each round removes one element.', 'divide-and-conquer'),
      choice('qk-a-3', 'Which finds the 3rd smallest of 10⁶ numbers fastest on average?', ['Full sort', 'Quickselect', 'Bubble sort 3 passes', 'Binary search'], 1, 'Linear expected time.', 'sorting'),
      output('qk-a-4', 'What does this print?', 'int[] a = {5, 2, 8, 1};\njava.util.Arrays.sort(a);\nint k = 2;\nSystem.out.println(a[a.length - k]);', '5', 'Sorted [1, 2, 5, 8]; 2nd largest is 5.', 'sorting'),
    ],
    problems: ['qk-kth-largest'],
  },
  takeaways: [
    'Partition and keep only the side containing k.',
    'Expected O(n); random pivots matter.',
    'k-th largest → index n − k.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., §9.2' }],
}

export const sortingLowerBound: Topic = {
  id: 'sorting-lower-bound',
  title: 'The n log n lower bound',
  summary: 'Why no comparison sort can beat O(n log n) in the worst case, and how non-comparison sorts sidestep it.',
  tagline: 'You can’t compare your way past it',
  hook: { big: 'n! orders', small: 'need at least log₂(n!) ≈ n log n yes/no questions to tell apart.' },
  terms: [
    { term: 'Decision tree', def: 'Every comparison is a yes/no branch; leaves are final orders.' },
    { term: 'log₂(n!)', def: 'About n log₂ n − 1.44n: the minimum tree height.' },
  ],
  minutes: 15,
  difficulty: 'medium',
  prerequisites: ['merge-sort'],
  objectives: [
    'Explain the decision-tree argument',
    'Know which sorts are optimal comparison sorts',
    'Know when counting and radix sort can do better',
  ],
  concepts: ['sorting', 'complexity'],
  steps: {
    understand: [
      p('A comparison sort only learns from questions like “is a[i] < a[j]?”. With n distinct values there are n! possible input orders, and the sort must end in a different place for each. A binary tree with n! leaves has height at least log₂(n!), which is Θ(n log n).'),
      key('So what?', 'Merge sort and heap sort are optimal: no comparison sort is asymptotically faster in the worst case. To beat n log n you must use more than comparisons, such as the values themselves as array indices.'),
    ],
    logic: [
      ul([
        'log₂(n!) ≥ (n/2) · log₂(n/2) = Ω(n log n).',
        'The bound is for the worst case; insertion sort is O(n) on sorted input.',
        'Counting sort and radix sort index by value: O(n + k), not comparison-based.',
        'They need small integer keys (or keys broken into small digits).',
      ]),
      warn('Not a law for all sorting', 'Sorting 10⁶ ages (0..150) takes O(n) with counting sort. The bound only limits comparison sorts.'),
    ],
    java: [
      java('Counting comparisons against log₂(n!)', String.raw`import java.util.*;

public class Main {
    static long comparisons = 0;

    public static void main(String[] args) {
        for (int n : new int[]{8, 64, 1024}) {
            Integer[] a = new Integer[n];
            for (int i = 0; i < n; i++) a[i] = n - i;           // reverse order
            comparisons = 0;
            Arrays.sort(a, (x, y) -> { comparisons++; return Integer.compare(x, y); });
            double bound = 0;
            for (int i = 2; i <= n; i++) bound += Math.log(i) / Math.log(2);
            System.out.println(n + ": at least " + (long) Math.ceil(bound) + ", TimSort used " + comparisons);
        }
    }
}`, '8: at least 16, TimSort used 7\n64: at least 296, TimSort used 63\n1024: at least 8770, TimSort used 1023'),
      p('TimSort “beat” the bound here because reverse-sorted input is one descending run that it simply reverses. The bound is about the worst input, not every input.'),
    ],
    dryrun: [
      trace(['n', 'n!', 'log₂(n!) (min comparisons, worst case)'], [['3', '6', '≥ 3 (2.58 rounded up)'], ['4', '24', '≥ 5'], ['10', '3,628,800', '≥ 22'], ['1000', '≈ 4 · 10²⁵⁶⁷', '≈ 8530']]),
      q(choice('lb-dry-1', 'Sorting 3 distinct values needs, in the worst case, at least…', ['2 comparisons', '3 comparisons', '6 comparisons', '1 comparison'], 1, '3! = 6 leaves need height ≥ 3.', 'complexity')),
    ],
    complexity: [p('Comparison sorts: Ω(n log n) worst case. Counting sort: O(n + k) for keys in 0..k. Radix sort: O(d · (n + b)) for d digits in base b.')],
    practise: [
      q(choice('lb-p-1', 'Which sorts are optimal comparison sorts in the worst case?', ['Bubble and insertion', 'Merge and heap sort', 'Quick sort with last pivot', 'Selection sort'], 1, 'Both are O(n log n) worst case.', 'sorting')),
      q(choice('lb-p-2', 'Counting sort beats n log n because it…', ['compares faster', 'uses values as indices instead of comparing', 'is recursive', 'cheats the bound'], 1, 'The bound doesn’t apply to non-comparison sorts.', 'sorting')),
    ],
  },
  mistakes: [
    'Thinking no sort can beat n log n.',
    'Applying counting sort to huge value ranges.',
    'Confusing best-case speedups with the worst-case bound.',
  ],
  interview: [{ q: 'Can you sort n integers in 0..n² in O(n)?', a: 'Yes: radix sort with base n uses two digits, so two counting-sort passes of O(n) each.' }],
  problems: [
    problem({
      id: 'lb-min-comparisons', title: 'Lower bound for n', difficulty: 'easy', concepts: ['complexity'],
      statement: 'Return ⌈log₂(n!)⌉: the minimum number of comparisons any comparison sort needs in the worst case for n distinct values.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'bound', params: [['n', 'int']], returns: 'long' },
      tests: [
        { args: [3], expect: 3, sample: true }, { args: [1], expect: 0 }, { args: [4], expect: 5 },
        { args: [10], expect: 22 }, { args: [1000], expect: 8530 },
      ],
      hints: ['log₂(n!) = log₂ 2 + log₂ 3 + … + log₂ n.', 'Sum Math.log(i) / Math.log(2).', 'Round up with Math.ceil; subtract a tiny epsilon first to avoid rounding errors on exact powers.'],
      approaches: [{ title: 'Sum of logs', idea: 'log of a product is the sum of logs.', code: String.raw`class Solution {
    public long bound(int n) {
        double s = 0;
        for (int i = 2; i <= n; i++) s += Math.log(i) / Math.log(2);
        return (long) Math.ceil(s - 1e-9);
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('lb-a-1', 'The lower bound Ω(n log n) applies to…', ['all sorts', 'comparison sorts, worst case', 'best case of any sort', 'only quick sort'], 1, 'Comparison-based, worst case.', 'complexity'),
      choice('lb-a-2', 'A decision tree for sorting n distinct items has at least how many leaves?', ['n', 'n²', 'n!', '2ⁿ'], 2, 'One per possible order.', 'complexity'),
      choice('lb-a-3', 'log₂(n!) grows like…', ['n', 'n log n', 'n²', 'log n'], 1, 'Stirling’s approximation.', 'complexity'),
      choice('lb-a-4', 'Sorting 10⁷ exam scores in 0..100 is fastest with…', ['merge sort', 'counting sort', 'quick sort', 'heap sort'], 1, 'O(n + 101).', 'sorting'),
    ],
    problems: ['lb-min-comparisons'],
  },
  takeaways: [
    'n! orders → at least log₂(n!) = Θ(n log n) comparisons.',
    'Merge and heap sort are optimal comparison sorts.',
    'Counting and radix sort avoid comparisons and can be linear.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., §8.1' }],
}

export const countingSort: Topic = {
  id: 'counting-sort',
  title: 'Counting sort',
  summary: 'Count how many times each small integer appears, then write them back in order: O(n + k).',
  tagline: 'Count, then rebuild',
  hook: { big: 'O(n + k)', small: 'for n values in the range 0..k.' },
  terms: [
    { term: 'Range k', def: 'The number of possible key values.' },
    { term: 'Prefix counts', def: 'Running totals of counts: where each key’s block starts.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['sorting-lower-bound', 'prefix-sums'],
  objectives: [
    'Implement counting sort for small integer ranges',
    'Make it stable with prefix counts',
    'Handle negative values with an offset',
  ],
  concepts: ['sorting'],
  steps: {
    understand: [
      p('If values are in 0..k, make count[k + 1], tally each value, then write value v count[v] times. No comparisons at all.'),
      viz('counting-sort', { array: [4, 1, 3, 4, 0, 2, 1, 3] }, 'Tally each value, then write them back in order.'),
      key('Stable version', 'Turn counts into starting positions with a prefix sum, then place elements from the input in order. Radix sort needs this stability.'),
    ],
    logic: [
      ul([
        'count[a[i] − min]++ handles negatives (offset by min).',
        'Simple version: for v in 0..k write v, count[v] times.',
        'Stable version: pos = prefix sums; for x in a (left to right): out[pos[x]++] = x.',
        'Only sensible when k is about n or smaller.',
      ]),
      warn('Huge ranges', 'Values up to 10⁹ need a 10⁹-slot array. Use a comparison sort or radix sort instead.'),
    ],
    java: [
      java('Counting sort (stable)', String.raw`import java.util.Arrays;

public class Main {
    static int[] countingSort(int[] a) {
        if (a.length == 0) return a;
        int min = Arrays.stream(a).min().getAsInt(), max = Arrays.stream(a).max().getAsInt();
        int[] count = new int[max - min + 1];
        for (int x : a) count[x - min]++;
        int[] pos = new int[count.length];
        for (int v = 1; v < count.length; v++) pos[v] = pos[v - 1] + count[v - 1];
        int[] out = new int[a.length];
        for (int x : a) out[pos[x - min]++] = x;
        return out;
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(countingSort(new int[]{4, 1, 3, 4, 0, 2, 1, 3})));
        System.out.println(Arrays.toString(countingSort(new int[]{-2, 5, -2, 0})));
    }
}`, '[0, 1, 1, 2, 3, 3, 4, 4]\n[-2, -2, 0, 5]'),
    ],
    dryrun: [
      trace(['Value', '0', '1', '2', '3', '4'], [['count', '1', '2', '1', '2', '2'], ['start position', '0', '1', '3', '4', '6']], 'for [4, 1, 3, 4, 0, 2, 1, 3]'),
      q(output('cn-dry-1', 'What does this print?', 'int[] a = {2, 0, 2, 1};\nint[] c = new int[3];\nfor (int x : a) c[x]++;\nStringBuilder sb = new StringBuilder();\nfor (int v = 0; v < 3; v++) for (int k = 0; k < c[v]; k++) sb.append(v);\nSystem.out.println(sb);', '0122', 'One 0, one 1, two 2s.', 'sorting')),
    ],
    complexity: [p('O(n + k) time and O(n + k) space. Stable with the prefix-count version.')],
    practise: [
      q(choice('cn-p-1', 'Counting sort is a good choice when…', ['values are strings', 'values are small integers in a narrow range', 'n is tiny', 'values are doubles'], 1, 'The count array must be small.', 'sorting')),
      q(choice('cn-p-2', 'How do you handle values from −50 to 50?', ['You can’t', 'Offset: index x + 50', 'Use absolute values', 'Sort twice'], 1, 'Shift the range to start at 0.', 'sorting')),
    ],
  },
  mistakes: [
    'Using it for a huge value range.',
    'Forgetting the offset for negative values.',
    'Placing from right to left with start positions (breaks stability).',
  ],
  interview: [{ q: 'Top k frequent elements in O(n)?', a: 'Count frequencies, then bucket values by frequency (counting-sort style, buckets 0..n), and read buckets from high to low.' }],
  problems: [
    problem({
      id: 'cn-sort-ages', title: 'Sort ages', difficulty: 'easy', concepts: ['sorting'],
      statement: 'ages[i] is between 0 and 150. Return them sorted ascending in O(n).',
      constraints: ['0 ≤ n ≤ 10⁶'],
      sig: { name: 'sortAges', params: [['ages', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[30, 5, 99, 5, 150, 0]], expect: [0, 5, 5, 30, 99, 150], sample: true }, { args: [[]], expect: [] }, { args: [[42]], expect: [42] },
        { args: [[1, 1, 1]], expect: [1, 1, 1] }, { args: [[150, 149, 148]], expect: [148, 149, 150] },
      ],
      hints: ['Only 151 possible values.', 'int[151] counts.', 'Write each age as many times as it was counted.'],
      approaches: [{ title: 'Counting sort', idea: 'Tally, then rebuild.', code: String.raw`class Solution {
    public int[] sortAges(int[] ages) {
        int[] count = new int[151];
        for (int a : ages) count[a]++;
        int[] out = new int[ages.length];
        int k = 0;
        for (int v = 0; v <= 150; v++) while (count[v]-- > 0) out[k++] = v;
        return out;
    }
}`, time: 'O(n + 151)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'cn-relative', title: 'Sort by another array’s order', difficulty: 'medium', concepts: ['sorting'],
      statement: 'Sort a so that values appearing in order come first, in that order; the remaining values follow in ascending order. Values are 0..1000; order has distinct values.',
      constraints: ['1 ≤ n ≤ 1000'],
      sig: { name: 'relativeSort', params: [['a', 'int[]'], ['order', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[2, 3, 1, 3, 2, 4, 6, 7, 9, 2, 19], [2, 1, 4, 3, 9, 6]], expect: [2, 2, 2, 1, 4, 3, 3, 9, 6, 7, 19], sample: true },
        { args: [[5, 4, 3], []], expect: [3, 4, 5] }, { args: [[1, 1], [1]], expect: [1, 1] },
        { args: [[0, 1000, 500], [1000]], expect: [1000, 0, 500] }, { args: [[3, 2, 1], [1, 2, 3]], expect: [1, 2, 3] },
      ],
      hints: ['Count every value of a.', 'Emit values in order’s sequence, using up their counts.', 'Then emit the leftovers from 0 to 1000.'],
      approaches: [{ title: 'Counting', idea: 'Counts, then two emit passes.', code: String.raw`class Solution {
    public int[] relativeSort(int[] a, int[] order) {
        int[] count = new int[1001];
        for (int x : a) count[x]++;
        int[] out = new int[a.length];
        int k = 0;
        for (int v : order) while (count[v]-- > 0) out[k++] = v;
        for (int v = 0; v <= 1000; v++) while (count[v]-- > 0) out[k++] = v;
        return out;
    }
}`, time: 'O(n + 1001)', space: 'O(n)' }],
      expected: { time: 'O(n + k)', space: 'O(n + k)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('cn-a-1', 'Counting sort runs in…', ['O(n log n)', 'O(n + k)', 'O(n²)', 'O(k log k)'], 1, 'One pass to count, one over the range, one to write.', 'sorting'),
      choice('cn-a-2', 'Is counting sort a comparison sort?', ['Yes', 'No'], 1, 'It indexes by value.', 'sorting'),
      choice('cn-a-3', 'Its memory use depends on…', ['n only', 'k only', 'n + k', 'log n'], 2, 'Count array of size k plus output of size n.', 'sorting'),
      output('cn-a-4', 'What does this print?', 'int[] c = {1, 2, 0, 3};\nint[] pos = new int[4];\nfor (int v = 1; v < 4; v++) pos[v] = pos[v - 1] + c[v - 1];\nSystem.out.println(pos[1] + " " + pos[2] + " " + pos[3]);', '1 3 3', 'Value 3’s block starts after 1 + 2 + 0 elements.', 'sorting'),
    ],
    problems: ['cn-sort-ages'],
  },
  takeaways: [
    'Count each value, rebuild in order: O(n + k).',
    'Prefix counts give a stable placement.',
    'Only for small integer ranges.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., §8.2' }],
}

export const radixSort: Topic = {
  id: 'radix-sort',
  title: 'Radix and bucket sort',
  summary: 'Sort numbers digit by digit with a stable counting sort per digit; or spread values into buckets and sort each.',
  tagline: 'One digit at a time',
  hook: { big: 'd passes', small: 'of counting sort sort any d-digit numbers in linear time.' },
  terms: [
    { term: 'LSD radix sort', def: 'Sort by the least significant digit first, then the next, using a stable sort each time.' },
    { term: 'Bucket sort', def: 'Distribute values into ranges, sort each bucket, concatenate.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['counting-sort'],
  objectives: [
    'Implement LSD radix sort for non-negative integers',
    'Explain why each pass must be stable',
    'Know when bucket sort is linear',
  ],
  concepts: ['sorting'],
  steps: {
    understand: [
      p('Sort by the ones digit, then by the tens digit, then hundreds… Each pass is a stable counting sort on one digit (0–9). After the last pass the numbers are fully sorted, because stability keeps the order of lower digits among equal higher digits.'),
      viz('radix-sort', { array: [170, 45, 75, 90, 802, 24, 2, 66] }, 'Each pass sorts by one digit, keeping earlier order for ties.'),
      key('Bucket sort', 'For values spread evenly over a range, n buckets each get about one value: O(n) expected. Skewed data piles into a few buckets.'),
    ],
    logic: [
      ul([
        'digit = (x / exp) % 10 for exp = 1, 10, 100, … while max / exp > 0.',
        'Each pass: count digits, prefix sums, place right-to-left into out (stable), copy back.',
        'Base 256 (bytes) means 4 passes for 32-bit ints.',
        'Negative numbers need separate handling (sort negatives and positives, or flip the sign bit).',
      ]),
      warn('Unstable passes', 'If a pass isn’t stable, it scrambles the order earlier passes built, and the result is wrong.'),
    ],
    java: [
      java('LSD radix sort', String.raw`import java.util.Arrays;

public class Main {
    static void radixSort(int[] a) {
        int max = 0;
        for (int x : a) max = Math.max(max, x);
        int[] out = new int[a.length];
        for (long exp = 1; max / exp > 0; exp *= 10) {
            int[] count = new int[10];
            for (int x : a) count[(int) (x / exp % 10)]++;
            for (int d = 1; d < 10; d++) count[d] += count[d - 1];      // end positions
            for (int i = a.length - 1; i >= 0; i--) out[--count[(int) (a[i] / exp % 10)]] = a[i];
            System.arraycopy(out, 0, a, 0, a.length);
            System.out.println("after exp=" + exp + ": " + Arrays.toString(a));
        }
    }

    public static void main(String[] args) {
        radixSort(new int[]{170, 45, 75, 90, 802, 24, 2, 66});
    }
}`, 'after exp=1: [170, 90, 802, 2, 24, 45, 75, 66]\nafter exp=10: [802, 2, 24, 45, 66, 170, 75, 90]\nafter exp=100: [2, 24, 45, 66, 75, 90, 170, 802]'),
    ],
    dryrun: [
      trace(['Pass', 'Key digit', 'Result'], [['ones', '0,5,5,0,2,4,2,6', '170 90 802 2 24 45 75 66'], ['tens', '7,9,0,0,2,4,7,6', '802 2 24 45 66 170 75 90'], ['hundreds', '8,0,0,0,0,1,0,0', '2 24 45 66 75 90 170 802']]),
      q(choice('rx-dry-1', 'Why place elements right-to-left with end positions?', ['Faster', 'It keeps the pass stable', 'It sorts descending', 'No reason'], 1, 'Last element goes to the last slot of its digit block.', 'sorting')),
    ],
    complexity: [p('O(d · (n + b)) for d digits in base b. For 32-bit ints in base 256: 4 passes, O(n). Extra space O(n + b).')],
    practise: [
      q(choice('rx-p-1', 'How many passes does base-10 LSD radix sort need for values up to 99,999?', ['2', '5', '10', '99,999'], 1, 'Five digits.', 'sorting')),
      q(choice('rx-p-2', 'Bucket sort is O(n) expected when…', ['values are uniformly spread', 'values are all equal', 'n is small', 'values are negative'], 0, 'Each bucket gets O(1) elements on average.', 'sorting')),
    ],
  },
  mistakes: [
    'Using an unstable per-digit sort.',
    'Forgetting negative numbers.',
    'Overflow in exp *= 10 near Integer.MAX_VALUE (use long).',
  ],
  interview: [{ q: 'Maximum gap between successive sorted elements in O(n)?', a: 'Radix sort then scan, or a pigeonhole bucket argument: with n − 1 buckets the max gap spans buckets, so compare bucket min/max.' }],
  problems: [
    problem({
      id: 'rx-sort', title: 'Implement radix sort', difficulty: 'medium', concepts: ['sorting'],
      statement: 'Sort the non-negative integers a ascending, in place, with LSD radix sort.',
      constraints: ['0 ≤ n ≤ 10⁵', '0 ≤ a[i] ≤ 2³¹ − 1'],
      sig: { name: 'sort', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: [
        { args: [[170, 45, 75, 90, 802, 24, 2, 66]], expect: [2, 24, 45, 66, 75, 90, 170, 802], sample: true }, { args: [[]], expect: [] }, { args: [[0, 0]], expect: [0, 0] },
        { args: [[2147483647, 0, 1000000000]], expect: [0, 1000000000, 2147483647], note: 'largest int' }, { args: [[9, 81, 729, 6561]], expect: [9, 81, 729, 6561] },
      ],
      hints: ['One stable counting sort per digit, ones first.', 'digit = x / exp % 10; stop when max / exp == 0.', 'Use a long exp so it doesn’t overflow past 10⁹.'],
      approaches: [{ title: 'LSD radix, base 10', idea: 'Stable digit passes.', code: String.raw`class Solution {
    public void sort(int[] a) {
        int max = 0;
        for (int x : a) max = Math.max(max, x);
        int[] out = new int[a.length];
        for (long exp = 1; max / exp > 0; exp *= 10) {
            int[] count = new int[10];
            for (int x : a) count[(int) (x / exp % 10)]++;
            for (int d = 1; d < 10; d++) count[d] += count[d - 1];
            for (int i = a.length - 1; i >= 0; i--) out[--count[(int) (a[i] / exp % 10)]] = a[i];
            System.arraycopy(out, 0, a, 0, a.length);
        }
    }
}`, time: 'O(10 · (n + 10))', space: 'O(n)' }],
      expected: { time: 'O(d · n)', space: 'O(n)' },
    }),
    problem({
      id: 'rx-max-gap', title: 'Maximum gap', difficulty: 'hard', concepts: ['sorting'],
      statement: 'Return the largest difference between two successive elements of a in sorted order, or 0 if n < 2. Aim for linear time.',
      constraints: ['1 ≤ n ≤ 10⁵', '0 ≤ a[i] ≤ 10⁹'],
      sig: { name: 'maximumGap', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 6, 9, 1]], expect: 3, sample: true }, { args: [[10]], expect: 0 }, { args: [[1, 1, 1]], expect: 0 },
        { args: [[1, 10000000]], expect: 9999999 }, { args: [[100, 3, 2, 1]], expect: 97 },
      ],
      hints: ['Sorting first works; radix sort makes it linear.', 'After sorting, compare neighbours.', 'Radix sort the copy, then one scan.'],
      approaches: [{ title: 'Radix sort, then scan', idea: 'Linear-time sort, then neighbours.', code: String.raw`class Solution {
    public int maximumGap(int[] a) {
        if (a.length < 2) return 0;
        int[] b = a.clone(), out = new int[b.length];
        int max = 0;
        for (int x : b) max = Math.max(max, x);
        for (long exp = 1; max / exp > 0; exp *= 10) {
            int[] count = new int[10];
            for (int x : b) count[(int) (x / exp % 10)]++;
            for (int d = 1; d < 10; d++) count[d] += count[d - 1];
            for (int i = b.length - 1; i >= 0; i--) out[--count[(int) (b[i] / exp % 10)]] = b[i];
            System.arraycopy(out, 0, b, 0, b.length);
        }
        int gap = 0;
        for (int i = 1; i < b.length; i++) gap = Math.max(gap, b[i] - b[i - 1]);
        return gap;
    }
}`, time: 'O(d · n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('rx-a-1', 'LSD radix sort starts with…', ['the most significant digit', 'the least significant digit', 'the middle digit', 'any digit'], 1, 'Least significant first, with stable passes.', 'sorting'),
      choice('rx-a-2', 'Each pass of radix sort must be…', ['in place', 'stable', 'recursive', 'comparison-based'], 1, 'Stability preserves earlier passes.', 'sorting'),
      choice('rx-a-3', 'Radix sort on n 32-bit ints, base 256, takes…', ['O(n log n)', 'O(4n) = O(n)', 'O(n²)', 'O(256ⁿ)'], 1, 'Four byte-passes.', 'sorting'),
      output('rx-a-4', 'What does this print?', 'int x = 4729;\nSystem.out.println(x / 10 % 10 + " " + x / 100 % 10);', '2 7', 'Tens digit 2, hundreds digit 7.', 'sorting'),
    ],
    problems: ['rx-sort'],
  },
  takeaways: [
    'Radix: stable counting sort per digit, least significant first.',
    'O(d · (n + b)): linear for fixed-width keys.',
    'Bucket sort is linear for uniformly spread values.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., §8.3–8.4' }],
}

export const javaSorting: Topic = {
  id: 'java-sorting',
  title: 'Sorting in Java: Arrays.sort and comparators',
  summary: 'What Java’s built-in sorts do, and the everyday recipes: descending, by key, 2-D arrays, ranges and lists.',
  tagline: 'Use the library well',
  hook: { big: '2 algorithms', small: 'behind Arrays.sort: dual-pivot quicksort for primitives, TimSort for objects.' },
  terms: [
    { term: 'Dual-pivot quicksort', def: 'Java’s sort for primitive arrays: fast, not stable (doesn’t matter for primitives).' },
    { term: 'TimSort', def: 'Java’s sort for objects: merge sort + insertion sort on runs, stable, O(n log n).' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['comparable-comparator', 'merge-sort', 'quick-sort'],
  objectives: [
    'Sort primitives, objects, ranges and lists',
    'Sort descending and by multiple keys',
    'Know the cost and stability of each built-in',
  ],
  concepts: ['sorting', 'comparators'],
  steps: {
    understand: [
      table(['Call', 'Algorithm', 'Stable'], [
        ['Arrays.sort(int[])', 'dual-pivot quicksort', 'n/a (identical values)'],
        ['Arrays.sort(a, from, to)', 'same, on a[from..to−1]', '–'],
        ['Arrays.sort(T[], cmp)', 'TimSort', 'yes'],
        ['Collections.sort(list), list.sort(cmp)', 'TimSort', 'yes'],
      ]),
      key('Descending ints', 'No comparator for int[]: sort ascending then reverse, or use Integer[] with Collections.reverseOrder(), or sort the negated values.'),
    ],
    logic: [
      ul([
        'int[][] by first column: Arrays.sort(iv, (x, y) -> Integer.compare(x[0], y[0])).',
        'Multiple keys: comparingInt(...).thenComparing(...).',
        'Sorting indices: Integer[] idx sorted by a key array.',
        'Strings sort by Unicode: "B" < "a". Use String.CASE_INSENSITIVE_ORDER for case-insensitive order.',
      ]),
      warn('Comparator contract', 'A comparator that isn’t consistent (e.g. random, or a − b overflowing) can make TimSort throw “Comparison method violates its general contract!”.'),
    ],
    java: [
      java('Everyday recipes', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[] a = {5, 1, 4, 2, 3};
        Arrays.sort(a, 1, 4);                         // only indices 1..3
        System.out.println(Arrays.toString(a));
        Arrays.sort(a);
        for (int i = 0, j = a.length - 1; i < j; i++, j--) { int t = a[i]; a[i] = a[j]; a[j] = t; }
        System.out.println(Arrays.toString(a));       // descending

        int[][] iv = {{3, 5}, {1, 4}, {3, 2}};
        Arrays.sort(iv, (x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : Integer.compare(y[1], x[1]));
        System.out.println(Arrays.deepToString(iv));  // start asc, end desc

        List<String> w = new ArrayList<>(List.of("banana", "Apple", "cherry"));
        w.sort(null);
        System.out.println(w);
        w.sort(String.CASE_INSENSITIVE_ORDER);
        System.out.println(w);
    }
}`, '[5, 1, 2, 4, 3]\n[5, 4, 3, 2, 1]\n[[1, 4], [3, 5], [3, 2]]\n[Apple, banana, cherry]\n[Apple, banana, cherry]'),
    ],
    dryrun: [
      trace(['Pair', 'Compare starts', 'Tie-break (end, descending)', 'Order'], [['[3, 5] vs [1, 4]', '3 > 1', '–', '[1, 4] first'], ['[3, 5] vs [3, 2]', 'equal', '5 > 2', '[3, 5] first']]),
      q(output('js-dry-1', 'What does this print?', 'Integer[] a = {3, 1, 2};\njava.util.Arrays.sort(a, java.util.Collections.reverseOrder());\nSystem.out.println(java.util.Arrays.toString(a));', '[3, 2, 1]', 'reverseOrder works on Integer[], not int[].', 'comparators')),
    ],
    complexity: [p('All built-ins are O(n log n). TimSort is O(n) on already-sorted or reverse-sorted runs. Object sorts use O(n) extra memory; primitive sorts O(log n).')],
    practise: [
      q(choice('js-p-1', 'Which sorts Strings by length?', ['Arrays.sort(w)', 'Arrays.sort(w, Comparator.comparingInt(String::length))', 'Collections.reverse(w)', 'w.sort(null)'], 1, 'Natural String order is alphabetical.', 'comparators')),
      q(choice('js-p-2', 'Arrays.sort on an Object[] is stable because it uses…', ['quicksort', 'TimSort (merge-based)', 'heap sort', 'bubble sort'], 1, 'Merge-based sorts are stable.', 'sorting')),
    ],
  },
  mistakes: [
    'Passing a comparator to Arrays.sort(int[]) (doesn’t compile).',
    'Comparators that overflow (a − b).',
    'Expecting case-insensitive order from the default String sort.',
  ],
  interview: [{ q: 'Sort an int[] descending without boxing?', a: 'Sort ascending, then reverse in place: O(n log n) + O(n), no Integer objects.' }],
  problems: [
    problem({
      id: 'js-intervals', title: 'Sort intervals', difficulty: 'easy', concepts: ['comparators'],
      statement: 'Sort the intervals by start ascending; equal starts by end ascending. Return the sorted array.',
      constraints: ['0 ≤ n ≤ 10⁵', '−10⁹ ≤ values ≤ 10⁹'],
      sig: { name: 'sortIntervals', params: [['iv', 'int[][]']], returns: 'int[][]' },
      tests: [
        { args: [[[3, 5], [1, 4], [3, 2]]], expect: [[1, 4], [3, 2], [3, 5]], sample: true }, { args: [[]], expect: [] },
        { args: [[[0, 0]]], expect: [[0, 0]] }, { args: [[[-1000000000, 5], [1000000000, 1], [-1000000000, -5]]], expect: [[-1000000000, -5], [-1000000000, 5], [1000000000, 1]], note: 'subtraction would overflow' },
        { args: [[[2, 2], [1, 1]]], expect: [[1, 1], [2, 2]] },
      ],
      hints: ['Arrays.sort with a comparator on int[] rows.', 'Compare starts; on a tie, compare ends.', 'Use Integer.compare, not subtraction.'],
      approaches: [{ title: 'Two-key comparator', idea: 'Start, then end.', code: String.raw`import java.util.*;

class Solution {
    public int[][] sortIntervals(int[][] iv) {
        Arrays.sort(iv, (x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : Integer.compare(x[1], y[1]));
        return iv;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'js-frequency-sort', title: 'Sort by frequency', difficulty: 'medium', concepts: ['comparators', 'sorting'],
      statement: 'Sort a by how often each value appears, least frequent first; equal frequencies by value descending.',
      constraints: ['1 ≤ n ≤ 100', '−100 ≤ a[i] ≤ 100'],
      sig: { name: 'frequencySort', params: [['a', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[1, 1, 2, 2, 2, 3]], expect: [3, 1, 1, 2, 2, 2], sample: true }, { args: [[2, 3, 1, 3, 2]], expect: [1, 3, 3, 2, 2] },
        { args: [[-1, 1, -6, 4, 5, -6, 1, 4, 1]], expect: [5, -1, 4, 4, -6, -6, 1, 1, 1] }, { args: [[7]], expect: [7] }, { args: [[0, 0]], expect: [0, 0] },
      ],
      hints: ['Count frequencies first.', 'Sort boxed Integers with a comparator using the counts.', 'Primary key count ascending; tie-break value descending.'],
      approaches: [{ title: 'Count, then comparator sort', idea: 'Box, sort by (count, −value), unbox.', code: String.raw`import java.util.*;

class Solution {
    public int[] frequencySort(int[] a) {
        Map<Integer, Integer> c = new HashMap<>();
        for (int x : a) c.merge(x, 1, Integer::sum);
        Integer[] b = new Integer[a.length];
        for (int i = 0; i < a.length; i++) b[i] = a[i];
        Arrays.sort(b, (x, y) -> !c.get(x).equals(c.get(y)) ? Integer.compare(c.get(x), c.get(y)) : Integer.compare(y, x));
        int[] out = new int[a.length];
        for (int i = 0; i < a.length; i++) out[i] = b[i];
        return out;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('js-a-1', 'Arrays.sort(int[]) uses…', ['TimSort', 'dual-pivot quicksort', 'radix sort', 'bubble sort'], 1, 'Primitives get quicksort.', 'sorting'),
      choice('js-a-2', 'How do you sort an int[] descending without boxing?', ['Arrays.sort(a, reverseOrder())', 'Sort ascending, then reverse', 'Arrays.sortDesc(a)', 'It’s impossible'], 1, 'Reverse in place after sorting.', 'sorting'),
      output('js-a-3', 'What does this print?', 'String[] w = {"b", "A", "a", "B"};\njava.util.Arrays.sort(w);\nSystem.out.println(String.join("", w));', 'ABab', 'Uppercase letters come before lowercase in Unicode.', 'sorting'),
      choice('js-a-4', 'Collections.sort on a List is…', ['unstable', 'stable', 'O(n²)', 'only for Integers'], 1, 'It uses TimSort.', 'sorting'),
    ],
    problems: ['js-intervals'],
  },
  takeaways: [
    'Primitives: dual-pivot quicksort. Objects: stable TimSort.',
    'Descending int[]: sort then reverse.',
    'Comparators: Integer.compare and thenComparing.',
  ],
  sources: [{ title: 'Java SE 17 API: Arrays.sort', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Arrays.html' }],
}

export const SORTING_ADVANCED = [mergeSort, quickSort, quickselect, sortingLowerBound, countingSort, radixSort, javaSorting]
