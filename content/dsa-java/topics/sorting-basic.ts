import type { Topic } from '@/lib/learn/types'

import { choice, java, key, multi, output, p, problem, q, table, trace, ul, viz, warn } from '../kit'

const SORT_TESTS = [
  { args: [[5, 2, 9, 1, 5, 6]], expect: [1, 2, 5, 5, 6, 9], sample: true },
  { args: [[]], expect: [], note: 'empty' },
  { args: [[1]], expect: [1] },
  { args: [[3, 2, 1]], expect: [1, 2, 3], note: 'reverse sorted' },
  { args: [[-1, 0, -5, 8, 8]], expect: [-5, -1, 0, 8, 8] },
]

export const sortingIntro: Topic = {
  id: 'sorting-intro',
  title: 'Why sort, and what “stable” means',
  summary: 'Sorting makes searching, de-duplicating and pairing easy. Learn the vocabulary: in place, stable, comparison sort, adaptive.',
  tagline: 'Order makes everything easier',
  hook: { big: 'n log n', small: 'to sort once, then every lookup is log n.' },
  terms: [
    { term: 'In place', def: 'Sorts using O(1) extra memory (or O(log n)).' },
    { term: 'Stable', def: 'Equal keys keep their original relative order.' },
    { term: 'Comparison sort', def: 'Decides order only by comparing pairs.' },
    { term: 'Adaptive', def: 'Runs faster on input that is already nearly sorted.' },
  ],
  minutes: 20,
  difficulty: 'beginner',
  prerequisites: ['big-o', 'comparable-comparator'],
  objectives: [
    'Name the problems sorting makes easy',
    'Define stable, in place and adaptive',
    'Compare the elementary sorts at a glance',
  ],
  concepts: ['sorting'],
  steps: {
    understand: [
      p('After sorting, duplicates sit side by side, the k-th smallest is a[k − 1], binary search works, and two pointers can scan from both ends. Many problems become one pass once the data is sorted.'),
      table(['Sort', 'Time (worst)', 'Best', 'In place', 'Stable'], [
        ['Bubble', 'O(n²)', 'O(n) with early exit', 'yes', 'yes'],
        ['Selection', 'O(n²)', 'O(n²)', 'yes', 'no'],
        ['Insertion', 'O(n²)', 'O(n)', 'yes', 'yes'],
        ['Merge (later)', 'O(n log n)', 'O(n log n)', 'no', 'yes'],
        ['Quick (later)', 'O(n²)', 'O(n log n)', 'yes', 'no'],
      ]),
      key('Stability matters', 'Sort people by name, then stably by age: people of the same age stay in name order. An unstable sort may shuffle them.'),
    ],
    logic: [
      ul([
        'Sorted → duplicates are adjacent: compare a[i] with a[i − 1].',
        'Sorted → closest pair of values is some adjacent pair.',
        'Sorted → k-th smallest is a[k − 1].',
        'In Java, Arrays.sort(int[]) is a fast quicksort (unstable, but equal ints are identical anyway); Arrays.sort(Object[]) is a stable merge sort.',
      ]),
      warn('Don’t sort when you needn’t', 'Sorting is O(n log n). If a HashSet answers the question in O(n), use that.'),
    ],
    java: [
      java('What sorting buys you', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[] a = {41, 7, 19, 7, 33, 2};
        Arrays.sort(a);
        System.out.println(Arrays.toString(a));
        boolean dup = false;
        for (int i = 1; i < a.length; i++) if (a[i] == a[i - 1]) dup = true;
        int minGap = Integer.MAX_VALUE;
        for (int i = 1; i < a.length; i++) minGap = Math.min(minGap, a[i] - a[i - 1]);
        System.out.println(dup + " " + minGap + " " + a[2]);   // duplicate? closest gap, 3rd smallest
        String[][] people = {{"Ravi", "30"}, {"Asha", "25"}, {"Meera", "30"}};
        Arrays.sort(people, Comparator.comparing((String[] x) -> Integer.parseInt(x[1])));
        for (String[] x : people) System.out.print(x[0] + " ");
        System.out.println();
    }
}`, '[2, 7, 7, 19, 33, 41]\ntrue 0 7\nAsha Ravi Meera '),
    ],
    dryrun: [
      trace(['Before (name, age)', 'After stable sort by age'], [['Ravi 30', 'Asha 25'], ['Asha 25', 'Ravi 30'], ['Meera 30', 'Meera 30']], 'Ravi stays ahead of Meera: both are 30'),
      q(choice('si-dry-1', 'An unstable sort by age could output…', ['only Asha Ravi Meera', 'Asha Meera Ravi as well', 'Ravi Asha Meera', 'Meera Asha Ravi'], 1, 'Equal keys (30) may swap places.', 'sorting')),
    ],
    complexity: [p('Elementary sorts are O(n²) and fine up to a few thousand elements. Beyond that use O(n log n) sorts; Java’s built-ins are what you’ll use in practice.')],
    practise: [
      q(multi('si-p-1', 'Which become easy after sorting? (Choose all that apply.)', ['Finding duplicates', 'Finding the median', 'Finding the closest pair of values', 'Checking if x is in a HashSet'], [0, 1, 2], 'A HashSet doesn’t need sorting at all.', 'sorting')),
      q(choice('si-p-2', 'A stable sort keeps…', ['the array unchanged', 'equal keys in their original order', 'the smallest first always', 'memory use constant'], 1, 'That’s the definition.', 'sorting')),
    ],
  },
  mistakes: [
    'Sorting when a hash set would do it in O(n).',
    'Assuming every sort is stable.',
    'Sorting the original when the caller still needs the order (sort a copy).',
  ],
  interview: [{ q: 'When does stability matter?', a: 'When sorting records by one key after another (multi-key sorts) or when the original order carries meaning among equal keys.' }],
  problems: [
    problem({
      id: 'si-kth-smallest', title: 'k-th smallest', difficulty: 'beginner', concepts: ['sorting'],
      statement: 'Return the k-th smallest value of a (k = 1 is the smallest).',
      constraints: ['1 ≤ k ≤ n ≤ 10⁵'],
      sig: { name: 'kthSmallest', params: [['a', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[7, 10, 4, 3, 20, 15], 3], expect: 7, sample: true }, { args: [[1], 1], expect: 1 }, { args: [[5, 5, 5], 2], expect: 5 },
        { args: [[9, -1, 4], 1], expect: -1 }, { args: [[9, -1, 4], 3], expect: 9 },
      ],
      hints: ['After sorting, position tells rank.', 'Arrays.sort a copy.', 'Answer: b[k − 1].'],
      approaches: [{ title: 'Sort and index', idea: 'Rank = position after sorting.', code: String.raw`import java.util.*;

class Solution {
    public int kthSmallest(int[] a, int k) {
        int[] b = a.clone();
        Arrays.sort(b);
        return b[k - 1];
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'si-min-gap', title: 'Smallest gap', difficulty: 'easy', concepts: ['sorting'],
      statement: 'Return the smallest absolute difference between any two values of a.',
      constraints: ['2 ≤ n ≤ 10⁵', '−10⁹ ≤ a[i] ≤ 10⁹'],
      sig: { name: 'minGap', params: [['a', 'int[]']], returns: 'long' },
      tests: [
        { args: [[4, 2, 1, 3]], expect: 1, sample: true }, { args: [[1, 3, 6, 10, 15]], expect: 2 }, { args: [[5, 5]], expect: 0 },
        { args: [[-1000000000, 1000000000]], expect: 2000000000, note: 'overflows int' }, { args: [[10, 0, 7]], expect: 3 },
      ],
      hints: ['Checking all pairs is O(n²).', 'After sorting, the closest pair is adjacent.', 'Compute differences in long.'],
      approaches: [{ title: 'Sort, compare neighbours', idea: 'Only adjacent pairs can be closest.', code: String.raw`import java.util.*;

class Solution {
    public long minGap(int[] a) {
        int[] b = a.clone();
        Arrays.sort(b);
        long best = Long.MAX_VALUE;
        for (int i = 1; i < b.length; i++) best = Math.min(best, (long) b[i] - b[i - 1]);
        return best;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('si-a-1', 'Which elementary sort is not stable?', ['Bubble', 'Insertion', 'Selection', 'All are stable'], 2, 'Its long-distance swaps can jump an equal key ahead.', 'sorting'),
      choice('si-a-2', '“In place” means extra memory of…', ['O(n)', 'O(1) (or small, like O(log n))', 'none, not even a temp', 'O(n log n)'], 1, 'A few variables are allowed.', 'sorting'),
      choice('si-a-3', 'Arrays.sort on an Object[] in Java is…', ['unstable quicksort', 'stable merge sort (TimSort)', 'bubble sort', 'heap sort'], 1, 'Objects get a stable sort.', 'sorting'),
      output('si-a-4', 'What does this print?', 'int[] a = {3, 1, 2};\njava.util.Arrays.sort(a);\nSystem.out.println(a[0] + "" + a[a.length - 1]);', '13', 'Smallest first, largest last.', 'sorting'),
    ],
    problems: ['si-min-gap'],
  },
  takeaways: [
    'Sorting makes duplicates, ranks and closest pairs easy.',
    'Stable keeps equal keys in order; in place uses O(1) extra.',
    'Elementary sorts are O(n²); use them to learn, built-ins to ship.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §2.1' }],
}

export const bubbleSort: Topic = {
  id: 'bubble-sort',
  title: 'Bubble sort',
  summary: 'Swap neighbours that are out of order; each pass bubbles the largest remaining value to the end.',
  tagline: 'Big values float up',
  hook: { big: 'n − 1 passes', small: 'at most, and an early exit when a pass swaps nothing.' },
  terms: [
    { term: 'Pass', def: 'One sweep from the start, comparing each neighbouring pair.' },
    { term: 'Early exit', def: 'Stop when a pass makes no swaps: the array is sorted.' },
  ],
  minutes: 20,
  difficulty: 'beginner',
  prerequisites: ['sorting-intro'],
  objectives: [
    'Implement bubble sort with the shrinking inner bound',
    'Add the early-exit flag',
    'Explain why it is stable and O(n²)',
  ],
  concepts: ['sorting'],
  steps: {
    understand: [
      p('Walk the array comparing a[j] and a[j + 1]; swap if they’re out of order. After the first pass the largest value has reached the end. After pass i, the last i positions are final.'),
      viz('bubble-sort', { array: [29, 10, 14, 37, 13, 5, 22] }, 'Watch the largest remaining value move right on each pass.'),
      key('Stable', 'It only swaps strictly greater neighbours, so equal values never pass each other.'),
    ],
    logic: [
      ul([
        'for i = 0..n−2: for j = 0..n−2−i: if a[j] > a[j + 1] swap.',
        'The inner bound shrinks because the tail is already sorted.',
        'Track swapped; if a pass swaps nothing, stop.',
      ]),
      warn('≥ breaks stability', 'Swapping when a[j] ≥ a[j + 1] moves equal values past each other.'),
    ],
    java: [
      java('Bubble sort with early exit', String.raw`import java.util.Arrays;

public class Main {
    static int passes;

    static void bubbleSort(int[] a) {
        passes = 0;
        for (int i = 0; i < a.length - 1; i++) {
            boolean swapped = false;
            passes++;
            for (int j = 0; j < a.length - 1 - i; j++) {
                if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; swapped = true; }
            }
            if (!swapped) break;
        }
    }

    public static void main(String[] args) {
        int[] a = {29, 10, 14, 37, 13};
        bubbleSort(a);
        System.out.println(Arrays.toString(a) + " passes=" + passes);
        int[] sorted = {1, 2, 3, 4, 5};
        bubbleSort(sorted);
        System.out.println("already sorted: passes=" + passes);
    }
}`, '[10, 13, 14, 29, 37] passes=4\nalready sorted: passes=1'),
    ],
    dryrun: [
      trace(['Pass', 'Array after the pass', 'Fixed at the end'], [['1', '[10, 14, 29, 13, 37]', '37'], ['2', '[10, 14, 13, 29, 37]', '29, 37'], ['3', '[10, 13, 14, 29, 37]', '14, 29, 37'], ['4', 'no swaps → stop', 'all']]),
      q(output('bu-dry-1', 'After one bubble pass, what is a?', 'int[] a = {3, 1, 2};\nfor (int j = 0; j < 2; j++) if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; }\nSystem.out.println(a[0] + "" + a[1] + a[2]);', '123', 'Swap 3,1 → 1 3 2, then swap 3,2 → 1 2 3.', 'sorting')),
    ],
    complexity: [table(['Case', 'Time'], [['Worst / average', 'O(n²) comparisons and swaps'], ['Best (already sorted, with early exit)', 'O(n)'], ['Space', 'O(1)']])],
    practise: [
      q(choice('bu-p-1', 'After pass k of bubble sort, what is guaranteed?', ['The first k are smallest', 'The last k are the k largest, in order', 'Nothing', 'The array is half sorted'], 1, 'Each pass places the next largest.', 'sorting')),
      q(choice('bu-p-2', 'Best-case time with the early-exit flag:', ['O(1)', 'O(n)', 'O(n log n)', 'O(n²)'], 1, 'One pass with no swaps.', 'sorting')),
    ],
  },
  mistakes: [
    'Inner loop to n − 1 every pass (works, but wastes time).',
    'Inner loop to n (reads a[n]).',
    'Swapping on ≥ (loses stability).',
  ],
  interview: [{ q: 'Is bubble sort ever the right choice?', a: 'Rarely: for tiny or nearly sorted data it’s fine, but insertion sort does the same job faster.' }],
  problems: [
    problem({
      id: 'bu-sort', title: 'Implement bubble sort', difficulty: 'beginner', concepts: ['sorting'],
      statement: 'Sort a ascending, in place, with bubble sort (no Arrays.sort).',
      constraints: ['0 ≤ n ≤ 2000'],
      sig: { name: 'sort', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: SORT_TESTS,
      hints: ['Compare neighbours, swap if out of order.', 'Repeat passes; each pass can stop one earlier.', 'Stop when a pass makes no swaps.'],
      approaches: [{ title: 'Bubble sort', idea: 'Neighbour swaps, shrinking passes.', code: String.raw`class Solution {
    public void sort(int[] a) {
        for (int i = 0; i < a.length - 1; i++) {
            boolean swapped = false;
            for (int j = 0; j < a.length - 1 - i; j++) {
                if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; swapped = true; }
            }
            if (!swapped) break;
        }
    }
}`, time: 'O(n²)', space: 'O(1)' }],
      expected: { time: 'O(n²)', space: 'O(1)' },
    }),
    problem({
      id: 'bu-swaps', title: 'Count the swaps', difficulty: 'easy', concepts: ['sorting'],
      statement: 'Return how many swaps bubble sort makes to sort a. (This equals the number of inversions: pairs i < j with a[i] > a[j].)',
      constraints: ['0 ≤ n ≤ 2000'],
      sig: { name: 'swaps', params: [['a', 'int[]']], returns: 'long' },
      tests: [
        { args: [[3, 1, 2]], expect: 2, sample: true }, { args: [[1, 2, 3]], expect: 0 }, { args: [[]], expect: 0 },
        { args: [[4, 3, 2, 1]], expect: 6 }, { args: [[2, 2, 1]], expect: 2 },
      ],
      hints: ['Run bubble sort on a copy.', 'Increment a counter on each swap.', 'Equal values are never swapped.'],
      approaches: [{ title: 'Instrumented bubble sort', idea: 'Count while sorting.', code: String.raw`class Solution {
    public long swaps(int[] a) {
        int[] b = a.clone();
        long count = 0;
        for (int i = 0; i < b.length - 1; i++)
            for (int j = 0; j < b.length - 1 - i; j++)
                if (b[j] > b[j + 1]) { int t = b[j]; b[j] = b[j + 1]; b[j + 1] = t; count++; }
        return count;
    }
}`, time: 'O(n²)', space: 'O(n)' }],
      expected: { time: 'O(n²)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bu-a-1', 'Bubble sort compares…', ['each element with the minimum', 'neighbouring pairs', 'random pairs', 'the first and last'], 1, 'Adjacent swaps only.', 'sorting'),
      choice('bu-a-2', 'Worst-case swaps for n elements in reverse order:', ['n', 'n log n', 'n(n − 1)/2', '2ⁿ'], 2, 'Every pair is an inversion.', 'sorting'),
      choice('bu-a-3', 'Is bubble sort stable?', ['Yes, if it swaps only on >', 'No', 'Only for small n', 'Only with early exit'], 0, 'Equal neighbours are left alone.', 'sorting'),
      output('bu-a-4', 'How many swaps does bubble sort make on {2, 1, 3}?', 'int[] a = {2, 1, 3};\nint s = 0;\nfor (int i = 0; i < 2; i++) for (int j = 0; j < 2 - i; j++) if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; s++; }\nSystem.out.println(s);', '1', 'Only the pair (2, 1) is out of order.', 'sorting'),
    ],
    problems: ['bu-sort'],
  },
  takeaways: [
    'Swap out-of-order neighbours; the largest bubbles to the end each pass.',
    'Early exit makes sorted input O(n).',
    'Stable, in place, O(n²).',
  ],
  sources: [{ title: 'Knuth, The Art of Computer Programming Vol. 3, §5.2.2' }],
}

export const selectionSort: Topic = {
  id: 'selection-sort',
  title: 'Selection sort',
  summary: 'Find the smallest remaining value and swap it into the next position; exactly n − 1 swaps.',
  tagline: 'Pick the smallest, place it',
  hook: { big: 'n − 1 swaps', small: 'always: the fewest writes of the simple sorts.' },
  terms: [
    { term: 'Sorted prefix', def: 'a[0..i−1]: already final after i steps.' },
    { term: 'Minimum scan', def: 'One pass over the unsorted part to find the smallest.' },
  ],
  minutes: 20,
  difficulty: 'beginner',
  prerequisites: ['sorting-intro'],
  objectives: [
    'Implement selection sort',
    'Explain why it’s always O(n²) comparisons',
    'Show why it isn’t stable',
  ],
  concepts: ['sorting'],
  steps: {
    understand: [
      p('For each position i, scan a[i..n−1] for the minimum and swap it into a[i]. The prefix a[0..i] is then final. It always does about n²/2 comparisons, even on sorted input, but only n − 1 swaps.'),
      viz('selection-sort', { array: [29, 10, 14, 37, 13, 5, 22] }, 'Each step finds the smallest of the unsorted part and swaps it into place.'),
      key('Not stable', '[5a, 5b, 2]: the first step swaps 2 with 5a, giving [2, 5b, 5a]. The two 5s changed order.'),
    ],
    logic: [
      ul([
        'for i = 0..n−2: min = i; for j = i+1..n−1: if a[j] < a[min] min = j; swap a[i], a[min].',
        'Comparisons: (n − 1) + (n − 2) + … + 1 = n(n − 1)/2.',
        'Useful when writes are expensive (e.g. flash memory).',
      ]),
      warn('Swapping inside the inner loop', 'Swap once per pass, after the scan. Swapping every time you see a smaller value turns it into a slower, different algorithm.'),
    ],
    java: [
      java('Selection sort', String.raw`import java.util.Arrays;

public class Main {
    static void selectionSort(int[] a) {
        for (int i = 0; i < a.length - 1; i++) {
            int min = i;
            for (int j = i + 1; j < a.length; j++) if (a[j] < a[min]) min = j;
            int t = a[i]; a[i] = a[min]; a[min] = t;
        }
    }

    public static void main(String[] args) {
        int[] a = {29, 10, 14, 37, 13};
        selectionSort(a);
        System.out.println(Arrays.toString(a));
    }
}`, '[10, 13, 14, 29, 37]'),
    ],
    dryrun: [
      trace(['i', 'Minimum of a[i..]', 'Array after swap'], [['0', '10 (index 1)', '[10, 29, 14, 37, 13]'], ['1', '13 (index 4)', '[10, 13, 14, 37, 29]'], ['2', '14 (index 2)', '[10, 13, 14, 37, 29]'], ['3', '29 (index 4)', '[10, 13, 14, 29, 37]']]),
      q(output('se-dry-1', 'After the first selection step on {4, 2, 3, 1}, what is a?', 'int[] a = {4, 2, 3, 1};\nint min = 0;\nfor (int j = 1; j < 4; j++) if (a[j] < a[min]) min = j;\nint t = a[0]; a[0] = a[min]; a[min] = t;\nSystem.out.println(a[0] + "" + a[1] + a[2] + a[3]);', '1234', '1 and 4 swap places.', 'sorting')),
    ],
    complexity: [p('Θ(n²) comparisons in every case; O(n) swaps; O(1) space. Not adaptive: sorted input takes just as long.')],
    practise: [
      q(choice('se-p-1', 'Selection sort on an already sorted array of n elements makes about…', ['n comparisons', 'n²/2 comparisons', 'log n comparisons', 'no comparisons'], 1, 'It always scans the whole unsorted part.', 'sorting')),
      q(choice('se-p-2', 'How many swaps does selection sort make on n elements?', ['At most n − 1', 'n²', 'n log n', '0'], 0, 'One per position.', 'sorting')),
    ],
  },
  mistakes: [
    'Swapping inside the inner loop.',
    'Starting the inner loop at i instead of i + 1 (harmless but wasteful).',
    'Calling it stable.',
  ],
  interview: [{ q: 'Selection or insertion sort for nearly sorted data?', a: 'Insertion sort: it becomes O(n) on nearly sorted input, while selection sort is always O(n²).' }],
  problems: [
    problem({
      id: 'se-sort', title: 'Implement selection sort', difficulty: 'beginner', concepts: ['sorting'],
      statement: 'Sort a ascending, in place, with selection sort.',
      constraints: ['0 ≤ n ≤ 2000'],
      sig: { name: 'sort', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: SORT_TESTS,
      hints: ['For each position i, find the smallest of a[i..].', 'Remember its index, not its value.', 'Swap it into a[i] after the scan.'],
      approaches: [{ title: 'Selection sort', idea: 'Find the minimum, place it.', code: String.raw`class Solution {
    public void sort(int[] a) {
        for (int i = 0; i < a.length - 1; i++) {
            int min = i;
            for (int j = i + 1; j < a.length; j++) if (a[j] < a[min]) min = j;
            int t = a[i]; a[i] = a[min]; a[min] = t;
        }
    }
}`, time: 'O(n²)', space: 'O(1)' }],
      expected: { time: 'O(n²)', space: 'O(1)' },
    }),
    problem({
      id: 'se-top-k', title: 'The k smallest, in order', difficulty: 'easy', concepts: ['sorting'],
      statement: 'Return the k smallest values of a in ascending order. Use k selection steps rather than a full sort.',
      constraints: ['0 ≤ k ≤ n ≤ 10⁴', 'k ≤ 50'],
      sig: { name: 'smallestK', params: [['a', 'int[]'], ['k', 'int']], returns: 'int[]' },
      tests: [
        { args: [[5, 1, 4, 2, 3], 2], expect: [1, 2], sample: true }, { args: [[7], 1], expect: [7] }, { args: [[3, 1], 0], expect: [] },
        { args: [[2, 2, 1], 3], expect: [1, 2, 2] }, { args: [[-5, 10, -7, 0], 2], expect: [-7, -5] },
      ],
      hints: ['Selection sort places the smallest values first.', 'Stop after k passes.', 'Work on a copy; return its first k elements.'],
      approaches: [{ title: 'Partial selection sort', idea: 'k passes, O(n · k).', code: String.raw`class Solution {
    public int[] smallestK(int[] a, int k) {
        int[] b = a.clone();
        for (int i = 0; i < k; i++) {
            int min = i;
            for (int j = i + 1; j < b.length; j++) if (b[j] < b[min]) min = j;
            int t = b[i]; b[i] = b[min]; b[min] = t;
        }
        int[] out = new int[k];
        for (int i = 0; i < k; i++) out[i] = b[i];
        return out;
    }
}`, time: 'O(n · k)', space: 'O(n)' }],
      expected: { time: 'O(n · k)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('se-a-1', 'Selection sort’s best case is…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'], 2, 'It isn’t adaptive.', 'sorting'),
      choice('se-a-2', 'Why isn’t selection sort stable?', ['It uses recursion', 'A long-distance swap can jump one equal key over another', 'It compares with ≥', 'It is stable'], 1, '[5a, 5b, 2] → [2, 5b, 5a].', 'sorting'),
      choice('se-a-3', 'Its main advantage:', ['Fewest swaps (n − 1)', 'O(n log n) time', 'Stability', 'Adaptivity'], 0, 'Good when writes are expensive.', 'sorting'),
      output('se-a-4', 'What does this print?', 'int[] a = {3, 9, 1};\nint min = 0;\nfor (int j = 1; j < 3; j++) if (a[j] < a[min]) min = j;\nSystem.out.println(min);', '2', 'The smallest value 1 is at index 2.', 'sorting'),
    ],
    problems: ['se-sort'],
  },
  takeaways: [
    'Find the minimum of the rest; swap it into place.',
    'Always n(n − 1)/2 comparisons, at most n − 1 swaps.',
    'In place, not stable, not adaptive.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §2.1 (Selection sort)' }],
}

export const insertionSort: Topic = {
  id: 'insertion-sort',
  title: 'Insertion sort',
  summary: 'Grow a sorted prefix by sliding each new element left into place, like sorting cards in your hand.',
  tagline: 'Slide it into place',
  hook: { big: 'O(n)', small: 'on nearly sorted data, which is why real libraries use it for small runs.' },
  terms: [
    { term: 'Key', def: 'The element being inserted into the sorted prefix.' },
    { term: 'Inversion', def: 'A pair i < j with a[i] > a[j]; insertion sort does one shift per inversion.' },
  ],
  minutes: 20,
  difficulty: 'beginner',
  prerequisites: ['sorting-intro'],
  objectives: [
    'Implement insertion sort with shifting (not swapping)',
    'Explain why it’s fast on nearly sorted input',
    'Know where libraries use it',
  ],
  concepts: ['sorting'],
  steps: {
    understand: [
      p('a[0..i−1] is sorted. Take key = a[i]; shift every larger element in the prefix one place right; drop key into the gap. Repeat for i = 1..n−1.'),
      viz('insertion-sort', { array: [29, 10, 14, 37, 13, 5, 22] }, 'Each new element slides left past the larger ones.'),
      key('Adaptive', 'Work is proportional to n + inversions. Nearly sorted data has few inversions, so it’s close to O(n). Java’s TimSort uses insertion sort on short runs.'),
    ],
    logic: [
      ul([
        'for i = 1..n−1: key = a[i]; j = i − 1;',
        'while j ≥ 0 && a[j] > key: a[j + 1] = a[j]; j−−;',
        'a[j + 1] = key.',
        'Strict > keeps it stable.',
      ]),
      warn('Losing the key', 'Save a[i] in key before shifting; the first shift overwrites a[i].'),
    ],
    java: [
      java('Insertion sort', String.raw`import java.util.Arrays;

public class Main {
    static long shifts;

    static void insertionSort(int[] a) {
        shifts = 0;
        for (int i = 1; i < a.length; i++) {
            int key = a[i], j = i - 1;
            while (j >= 0 && a[j] > key) { a[j + 1] = a[j]; j--; shifts++; }
            a[j + 1] = key;
        }
    }

    public static void main(String[] args) {
        int[] a = {29, 10, 14, 37, 13};
        insertionSort(a);
        System.out.println(Arrays.toString(a) + " shifts=" + shifts);
        insertionSort(new int[]{1, 2, 3, 5, 4});
        System.out.println("nearly sorted: shifts=" + shifts);
    }
}`, '[10, 13, 14, 29, 37] shifts=5\nnearly sorted: shifts=1'),
    ],
    dryrun: [
      trace(['i', 'key', 'Shifted', 'Array after'], [['1', '10', '29', '[10, 29, 14, 37, 13]'], ['2', '14', '29', '[10, 14, 29, 37, 13]'], ['3', '37', '–', '[10, 14, 29, 37, 13]'], ['4', '13', '37, 29, 14', '[10, 13, 14, 29, 37]']]),
      q(output('in-dry-1', 'What does this print?', 'int[] a = {1, 3, 2};\nint key = a[2], j = 1;\nwhile (j >= 0 && a[j] > key) { a[j + 1] = a[j]; j--; }\na[j + 1] = key;\nSystem.out.println(a[0] + "" + a[1] + a[2]);', '123', '3 shifts right; 2 drops into index 1.', 'sorting')),
    ],
    complexity: [table(['Case', 'Time'], [['Sorted', 'O(n)'], ['Nearly sorted (k inversions)', 'O(n + k)'], ['Reverse sorted', 'O(n²)'], ['Space', 'O(1)']])],
    practise: [
      q(choice('in-p-1', 'Insertion sort on already-sorted input does…', ['n² comparisons', 'about n comparisons', 'no work', 'n log n comparisons'], 1, 'Each key is compared once and stays.', 'sorting')),
      q(choice('in-p-2', 'Why does Java use insertion sort inside TimSort for short runs?', ['It’s stable and very fast on small or nearly sorted arrays', 'It’s O(n log n)', 'It uses no comparisons', 'It’s required by the JLS'], 0, 'Low overhead beats better asymptotics for tiny n.', 'sorting')),
    ],
  },
  mistakes: [
    'Not saving the key before shifting.',
    'Using ≥ (breaks stability).',
    'Swapping at every step instead of shifting (3× the writes).',
  ],
  interview: [{ q: 'Sort a stream of numbers as they arrive?', a: 'Insertion into a sorted list keeps it sorted after every arrival; for large streams, a balanced tree or heap does it in O(log n) each.' }],
  problems: [
    problem({
      id: 'in-sort', title: 'Implement insertion sort', difficulty: 'beginner', concepts: ['sorting'],
      statement: 'Sort a ascending, in place, with insertion sort.',
      constraints: ['0 ≤ n ≤ 2000'],
      sig: { name: 'sort', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: SORT_TESTS,
      hints: ['Keep a[0..i−1] sorted.', 'Save key = a[i]; shift larger elements right.', 'Write key into a[j + 1] when the shifting stops.'],
      approaches: [{ title: 'Insertion sort', idea: 'Shift, then drop the key in.', code: String.raw`class Solution {
    public void sort(int[] a) {
        for (int i = 1; i < a.length; i++) {
            int key = a[i], j = i - 1;
            while (j >= 0 && a[j] > key) { a[j + 1] = a[j]; j--; }
            a[j + 1] = key;
        }
    }
}`, time: 'O(n²)', space: 'O(1)' }],
      expected: { time: 'O(n²)', space: 'O(1)' },
    }),
    problem({
      id: 'in-insert-sorted', title: 'Insert into a sorted list', difficulty: 'easy', concepts: ['sorting'],
      statement: 'sorted is ascending. Return a new array with x inserted so it stays ascending (insert after any equal values).',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'insert', params: [['sorted', 'int[]'], ['x', 'int']], returns: 'int[]' },
      tests: [
        { args: [[1, 3, 5], 4], expect: [1, 3, 4, 5], sample: true }, { args: [[], 2], expect: [2] }, { args: [[2, 3], 1], expect: [1, 2, 3] },
        { args: [[1, 2], 9], expect: [1, 2, 9] }, { args: [[1, 2, 2, 3], 2], expect: [1, 2, 2, 2, 3] },
      ],
      hints: ['This is one step of insertion sort.', 'Copy into an array one longer, with x at the end.', 'Shift larger elements right until x fits.'],
      approaches: [{ title: 'One insertion step', idea: 'Place x at the end, slide it left.', code: String.raw`class Solution {
    public int[] insert(int[] sorted, int x) {
        int n = sorted.length;
        int[] b = new int[n + 1];
        for (int i = 0; i < n; i++) b[i] = sorted[i];
        int j = n - 1;
        while (j >= 0 && b[j] > x) { b[j + 1] = b[j]; j--; }
        b[j + 1] = x;
        return b;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('in-a-1', 'Insertion sort’s running time is proportional to…', ['n log n always', 'n + number of inversions', 'n² always', 'n only'], 1, 'One shift per inversion.', 'sorting'),
      choice('in-a-2', 'Which input makes insertion sort slowest?', ['Sorted', 'Reverse sorted', 'All equal', 'Random'], 1, 'Every pair is an inversion.', 'sorting'),
      output('in-a-3', 'How many shifts for {2, 3, 1}?', 'int[] a = {2, 3, 1};\nint s = 0;\nfor (int i = 1; i < 3; i++) { int key = a[i], j = i - 1; while (j >= 0 && a[j] > key) { a[j + 1] = a[j]; j--; s++; } a[j + 1] = key; }\nSystem.out.println(s);', '2', '1 must pass both 3 and 2.', 'sorting'),
      choice('in-a-4', 'Insertion sort is…', ['stable and in place', 'unstable and in place', 'stable, O(n) extra space', 'unstable, O(n) extra space'], 0, 'Strict > and only shifts.', 'sorting'),
    ],
    problems: ['in-sort'],
  },
  takeaways: [
    'Shift larger elements right; insert the key.',
    'O(n + inversions): great on nearly sorted data.',
    'Stable, in place; used inside TimSort.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., §2.1' }],
}

export const SORTING_BASIC = [sortingIntro, bubbleSort, selectionSort, insertionSort]
