import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const heapBasics: Topic = {
  id: 'heap-basics',
  title: 'Binary heaps',
  summary: 'A complete binary tree stored in an array where every parent is ≤ its children: O(1) peek at the minimum, O(log n) push and pop.',
  tagline: 'The minimum, always on top',
  hook: { big: 'a[0]', small: 'is always the smallest item in a min-heap.' },
  terms: [
    { term: 'Heap property', def: 'Min-heap: parent ≤ children. Max-heap: parent ≥ children.' },
    { term: 'Sift up / sift down', def: 'Swap a node with its parent / smaller child until the heap property holds.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['tree-basics', 'dynamic-arrays'],
  objectives: [
    'Store a complete tree in an array',
    'Implement push with sift-up and pop with sift-down',
    'Check whether an array is a heap',
  ],
  concepts: ['heaps'],
  steps: {
    understand: [
      p('A heap is only partly ordered: each parent beats its children, but siblings are in no particular order. That is enough to find the minimum instantly and to repair the heap in one root-to-leaf path after a change.'),
      table(['Index arithmetic (0-based)', 'Formula'], [['parent of i', '(i − 1) / 2'], ['left child', '2i + 1'], ['right child', '2i + 2']]),
      key('Push and pop', 'Push: append at the end, sift up. Pop: take a[0], move the last element to the root, sift down (swap with the smaller child).'),
    ],
    logic: [
      ul([
        'Sift up: while i > 0 and a[parent] > a[i], swap and move up.',
        'Sift down: pick the smaller child; if it beats a[i], swap and move down; else stop.',
        'A complete tree has height ⌊log₂ n⌋, so both are O(log n).',
      ]),
      warn('Not sorted', 'A heap array is not sorted. Only a[0] is guaranteed; the rest needs pops to come out in order.'),
    ],
    java: [
      java('A min-heap from scratch', String.raw`import java.util.*;

public class Main {
    static class MinHeap {
        int[] a = new int[16];
        int n = 0;

        void push(int x) {
            a[n] = x;
            int i = n++;
            while (i > 0 && a[(i - 1) / 2] > a[i]) { swap(i, (i - 1) / 2); i = (i - 1) / 2; }
        }

        int pop() {
            int top = a[0];
            a[0] = a[--n];
            int i = 0;
            while (true) {
                int l = 2 * i + 1, r = l + 1, m = i;
                if (l < n && a[l] < a[m]) m = l;
                if (r < n && a[r] < a[m]) m = r;
                if (m == i) break;
                swap(i, m);
                i = m;
            }
            return top;
        }

        void swap(int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }
    }

    public static void main(String[] args) {
        MinHeap h = new MinHeap();
        for (int x : new int[]{5, 3, 8, 1, 4}) h.push(x);
        System.out.println(Arrays.toString(Arrays.copyOf(h.a, h.n)));
        StringJoiner out = new StringJoiner(" ");
        while (h.n > 0) out.add(String.valueOf(h.pop()));
        System.out.println(out);
    }
}`, '[1, 3, 8, 5, 4]\n1 3 4 5 8'),
    ],
    dryrun: [
      trace(['Push', 'Array after sift-up'], [['5', '[5]'], ['3', '[3, 5]'], ['8', '[3, 5, 8]'], ['1', '[1, 3, 8, 5] (1 swaps with 5, then 3)'], ['4', '[1, 3, 8, 5, 4] (4 > 3, stays)']]),
      q(choice('hb-dry-1', 'After the first pop, which value moves to the root before sifting down?', ['3', '4', '5', '8'], 1, 'The last element (4) replaces the root.', 'heaps')),
    ],
    complexity: [table(['Operation', 'Cost'], [['peek', 'O(1)'], ['push', 'O(log n)'], ['pop', 'O(log n)'], ['search for any value', 'O(n)']])],
    practise: [
      q(choice('hb-p-1', 'In a heap array, the children of index 3 are at…', ['4 and 5', '6 and 7', '7 and 8', '1 and 2'], 2, '2·3 + 1 = 7 and 2·3 + 2 = 8.', 'heaps')),
      q(choice('hb-p-2', 'Where is the maximum of a min-heap?', ['a[0]', 'a[n − 1]', 'somewhere among the leaves', 'a[1]'], 2, 'A node with children can’t be the max (its children are ≥ it).', 'heaps')),
    ],
  },
  mistakes: [
    'Using 1-based formulas on a 0-based array.',
    'Sifting down toward the larger child in a min-heap.',
    'Expecting the array to be sorted.',
  ],
  interview: [{ q: 'Why use an array instead of node objects?', a: 'A complete tree has no gaps, so index arithmetic replaces pointers: less memory, better cache locality.' }],
  problems: [
    problem({
      id: 'hb-heap-ops', title: 'Hand-made min-heap', difficulty: 'medium', concepts: ['heaps'],
      statement: 'Without java.util.PriorityQueue, run ops "push x" and "pop" on a min-heap. Return the popped values in order. pop is only called on a non-empty heap.',
      constraints: ['1 ≤ ops ≤ 10⁴'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'int[]' },
      tests: [
        { args: [['push 5', 'push 3', 'pop', 'push 1', 'pop', 'pop']], expect: [3, 1, 5], sample: true }, { args: [['push 2', 'pop']], expect: [2] },
        { args: [['push 4', 'push 4', 'pop', 'pop']], expect: [4, 4], note: 'duplicates' }, { args: [['push -1', 'push 10', 'push 3', 'pop', 'pop', 'pop']], expect: [-1, 3, 10] },
        { args: [['push 9', 'push 8', 'push 7', 'push 6', 'pop', 'push 5', 'pop', 'pop']], expect: [6, 5, 7] },
      ],
      hints: ['Store the heap in an int array with a size counter.', 'push: append, sift up.', 'pop: save a[0], move the last to the root, sift down.'],
      approaches: [{ title: 'Array heap', idea: 'Sift up on push, sift down on pop.', code: String.raw`import java.util.*;

class Solution {
    private int[] a;
    private int n;

    public int[] run(String[] ops) {
        a = new int[ops.length];
        n = 0;
        List<Integer> out = new ArrayList<>();
        for (String op : ops) {
            if (op.startsWith("push")) push(Integer.parseInt(op.substring(5)));
            else out.add(pop());
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }

    private void push(int x) {
        a[n] = x;
        int i = n++;
        while (i > 0 && a[(i - 1) / 2] > a[i]) { swap(i, (i - 1) / 2); i = (i - 1) / 2; }
    }

    private int pop() {
        int top = a[0];
        a[0] = a[--n];
        int i = 0;
        while (true) {
            int l = 2 * i + 1, r = l + 1, m = i;
            if (l < n && a[l] < a[m]) m = l;
            if (r < n && a[r] < a[m]) m = r;
            if (m == i) return top;
            swap(i, m);
            i = m;
        }
    }

    private void swap(int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }
}`, time: 'O(log n) per op', space: 'O(n)' }],
      expected: { time: 'O(log n) per op', space: 'O(n)' },
    }),
    problem({
      id: 'hb-is-heap', title: 'Is it a min-heap?', difficulty: 'easy', concepts: ['heaps'],
      statement: 'Return true if the array satisfies the min-heap property (every parent ≤ its children).',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'isMinHeap', params: [['a', 'int[]']], returns: 'boolean' },
      tests: [
        { args: [[1, 3, 2, 7, 4]], expect: true, sample: true }, { args: [[1, 0]], expect: false }, { args: [[5]], expect: true },
        { args: [[2, 2, 2]], expect: true, note: 'equal is allowed' }, { args: [[1, 2, 3, 4, 0]], expect: false },
      ],
      hints: ['Every non-root index has a parent.', 'Compare a[i] with a[(i − 1) / 2].', 'Any child smaller than its parent breaks it.'],
      approaches: [{ title: 'Check every parent link', idea: 'One pass over the children.', code: String.raw`class Solution {
    public boolean isMinHeap(int[] a) {
        for (int i = 1; i < a.length; i++) if (a[(i - 1) / 2] > a[i]) return false;
        return true;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('hb-a-1', 'The parent of index 6 is…', ['2', '3', '5', '12'], 0, '(6 − 1) / 2 = 2.', 'heaps'),
      choice('hb-a-2', 'Popping from a heap of n items costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 1, 'One sift-down path.', 'heaps'),
      choice('hb-a-3', 'Is [1, 5, 2, 6, 7, 3] a valid min-heap?', ['Yes', 'No'], 0, 'Every parent is ≤ its children.', 'heaps'),
      choice('hb-a-4', 'Sift-down in a min-heap swaps with…', ['the larger child', 'the smaller child', 'the parent', 'the last element'], 1, 'The smaller child can sit above its sibling.', 'heaps'),
    ],
    problems: ['hb-heap-ops'],
  },
  takeaways: [
    'Complete tree in an array: parent (i − 1) / 2, children 2i + 1, 2i + 2.',
    'Push sifts up; pop sifts down.',
    'Peek O(1), push/pop O(log n).',
  ],
  sources: [{ title: 'Williams, “Algorithm 232: Heapsort” (1964)' }],
}

export const buildHeap: Topic = {
  id: 'build-heap',
  title: 'Build-heap and heap sort',
  summary: 'Heapify an array bottom-up in O(n), then pop repeatedly into the back of the array to sort in place in O(n log n).',
  tagline: 'O(n) to build, n log n to sort',
  hook: { big: 'O(n)', small: 'to heapify, not O(n log n), because most nodes are near the bottom.' },
  terms: [
    { term: 'Heapify', def: 'Turn an arbitrary array into a heap.' },
    { term: 'Heap sort', def: 'Build a max-heap, then repeatedly swap the max to the end and shrink the heap.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['heap-basics'],
  objectives: [
    'Heapify bottom-up',
    'Explain why it’s O(n)',
    'Implement heap sort in place',
  ],
  concepts: ['heaps', 'sorting'],
  steps: {
    understand: [
      p('Leaves are already heaps. Starting from the last parent (index n/2 − 1) and moving to the root, sift each node down. Half the nodes are leaves (no work), a quarter sift at most one level, an eighth at most two… The total is under 2n swaps.'),
      key('Heap sort', 'Build a max-heap. Swap a[0] (the max) with the last element, shrink the heap by one, sift the new root down. Repeat. The sorted part grows from the back.'),
    ],
    logic: [
      ul([
        'for i = n/2 − 1 down to 0: siftDown(i, n).',
        'for end = n − 1 down to 1: swap(0, end); siftDown(0, end).',
        'Heap sort: O(n log n) always, O(1) extra space, not stable.',
      ]),
      warn('Max-heap for ascending', 'To sort ascending in place, use a max-heap so the largest goes to the end first.'),
    ],
    java: [
      java('Heapify and heap sort', String.raw`import java.util.*;

public class Main {
    static void siftDown(int[] a, int i, int n) {
        while (true) {
            int l = 2 * i + 1, r = l + 1, m = i;
            if (l < n && a[l] > a[m]) m = l;
            if (r < n && a[r] > a[m]) m = r;
            if (m == i) return;
            int t = a[i]; a[i] = a[m]; a[m] = t;
            i = m;
        }
    }

    public static void main(String[] args) {
        int[] a = {9, 4, 7, 1, 8, 2};
        for (int i = a.length / 2 - 1; i >= 0; i--) siftDown(a, i, a.length);
        System.out.println(Arrays.toString(a));
        for (int end = a.length - 1; end > 0; end--) {
            int t = a[0]; a[0] = a[end]; a[end] = t;
            siftDown(a, 0, end);
        }
        System.out.println(Arrays.toString(a));
    }
}`, '[9, 8, 7, 1, 4, 2]\n[1, 2, 4, 7, 8, 9]'),
    ],
    dryrun: [
      trace(['i', 'Node', 'Action', 'Array'], [['2', '7', 'child 2 is smaller: stay', '[9, 4, 7, 1, 8, 2]'], ['1', '4', 'larger child 8: swap', '[9, 8, 7, 1, 4, 2]'], ['0', '9', 'already ≥ children', '[9, 8, 7, 1, 4, 2]']], 'max-heapify bottom-up'),
      q(choice('bh-dry-1', 'Why start at index n/2 − 1?', ['Arbitrary', 'It’s the last node that has a child', 'It’s the middle value', 'To skip the root'], 1, 'Everything after it is a leaf.', 'heaps')),
    ],
    complexity: [p('Build-heap: O(n). Heap sort: O(n log n) in every case, O(1) extra space, not stable.')],
    practise: [
      q(choice('bh-p-1', 'Inserting n items one by one costs O(n log n). Bottom-up heapify costs…', ['O(n log n)', 'O(n)', 'O(log n)', 'O(n²)'], 1, 'Most nodes sift only a few levels.', 'heaps')),
      q(choice('bh-p-2', 'Is heap sort stable?', ['Yes', 'No'], 1, 'Swaps across the array can reorder equal keys.', 'sorting')),
    ],
  },
  mistakes: [
    'Heapifying top-down with sift-down (wrong order).',
    'Using a min-heap and getting a descending sort.',
    'Sifting down over the whole array instead of the shrinking heap.',
  ],
  interview: [{ q: 'Why is quicksort usually faster than heap sort in practice?', a: 'Heap sort jumps around the array (poor cache use) and does more comparisons; quicksort scans sequentially. Heap sort’s strength is its guaranteed O(n log n) with O(1) space.' }],
  problems: [
    problem({
      id: 'bh-heap-sort', title: 'Heap sort', difficulty: 'medium', concepts: ['heaps', 'sorting'],
      statement: 'Sort the array ascending using heap sort, and return it.',
      constraints: ['1 ≤ n ≤ 5 · 10⁴'],
      sig: { name: 'heapSort', params: [['a', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[5, 2, 3, 1]], expect: [1, 2, 3, 5], sample: true }, { args: [[1]], expect: [1] }, { args: [[5, 1, 1, 2, 0, 0]], expect: [0, 0, 1, 1, 2, 5] },
        { args: [[-3, 10, -3, 7]], expect: [-3, -3, 7, 10] }, { args: [[9, 8, 7, 6, 5, 4, 3, 2, 1]], expect: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
      ],
      hints: ['Build a max-heap bottom-up.', 'Swap the root with the last element of the heap.', 'Shrink the heap by one and sift the root down.'],
      approaches: [{ title: 'In-place heap sort', idea: 'Max goes to the back each round.', code: String.raw`class Solution {
    public int[] heapSort(int[] a) {
        int n = a.length;
        for (int i = n / 2 - 1; i >= 0; i--) sift(a, i, n);
        for (int end = n - 1; end > 0; end--) {
            int t = a[0]; a[0] = a[end]; a[end] = t;
            sift(a, 0, end);
        }
        return a;
    }

    private void sift(int[] a, int i, int n) {
        while (true) {
            int l = 2 * i + 1, r = l + 1, m = i;
            if (l < n && a[l] > a[m]) m = l;
            if (r < n && a[r] > a[m]) m = r;
            if (m == i) return;
            int t = a[i]; a[i] = a[m]; a[m] = t;
            i = m;
        }
    }
}`, time: 'O(n log n)', space: 'O(1)' }],
      expected: { time: 'O(n log n)', space: 'O(1)' },
    }),
    problem({
      id: 'bh-heapify', title: 'Bottom-up min-heapify', difficulty: 'medium', concepts: ['heaps'],
      statement: 'Turn the array into a min-heap: for i from n/2 − 1 down to 0, sift a[i] down, swapping with the smaller child (the left one on ties) while that child is smaller. Return the array.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'heapify', params: [['a', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[5, 4, 3, 2, 1]], expect: [1, 2, 3, 5, 4], sample: true }, { args: [[3, 2, 1]], expect: [1, 2, 3] }, { args: [[1]], expect: [1] },
        { args: [[9, 4, 7, 1, 8, 2]], expect: [1, 4, 2, 9, 8, 7] }, { args: [[7, 7, 7]], expect: [7, 7, 7], note: 'equal values never swap' },
      ],
      hints: ['Leaves need no work.', 'Go from the last parent back to the root.', 'Sift each one down all the way.'],
      approaches: [{ title: 'Floyd’s heapify', idea: 'Sift down from the last parent upward.', code: String.raw`class Solution {
    public int[] heapify(int[] a) {
        int n = a.length;
        for (int i = n / 2 - 1; i >= 0; i--) {
            int j = i;
            while (true) {
                int l = 2 * j + 1, r = l + 1, m = j;
                if (l < n && a[l] < a[m]) m = l;
                if (r < n && a[r] < a[m]) m = r;
                if (m == j) break;
                int t = a[j]; a[j] = a[m]; a[m] = t;
                j = m;
            }
        }
        return a;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bh-a-1', 'Bottom-up heapify of n items is…', ['O(log n)', 'O(n)', 'O(n log n)', 'O(n²)'], 1, 'The sum of heights is linear.', 'heaps'),
      choice('bh-a-2', 'Heap sort’s extra space is…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 0, 'It sorts inside the array.', 'sorting'),
      output('bh-a-3', 'What does this print?', 'int n = 10;\nSystem.out.println((n / 2 - 1) + " " + (n - n / 2));', '4 5', 'The last parent is index 4; 5 of the 10 nodes are leaves.', 'heaps'),
      choice('bh-a-4', 'Heap sort’s worst case is…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 1, 'n pops of O(log n), no bad pivots.', 'sorting'),
    ],
    problems: ['bh-heap-sort'],
  },
  takeaways: [
    'Heapify bottom-up from n/2 − 1: O(n).',
    'Heap sort: max-heap, swap root to the end, shrink.',
    'O(n log n) guaranteed, in place, not stable.',
  ],
  sources: [{ title: 'Floyd, “Algorithm 245: Treesort 3” (1964)' }],
}

export const priorityQueue: Topic = {
  id: 'priority-queue',
  title: 'PriorityQueue in Java',
  summary: 'java.util.PriorityQueue is a binary min-heap. Comparators make it a max-heap or order any objects.',
  tagline: 'The heap you actually use',
  hook: { big: 'poll()', small: 'always returns the smallest by your comparator.' },
  terms: [
    { term: 'PriorityQueue<E>', def: 'Min-heap by natural order or a given Comparator.' },
    { term: 'Comparator', def: 'A function (a, b) → negative / zero / positive deciding order.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['heap-basics', 'comparable-comparator'],
  objectives: [
    'Use PriorityQueue as a min-heap and a max-heap',
    'Order arrays and objects with a comparator',
    'Know which operations are slow',
  ],
  concepts: ['heaps', 'priority-queue'],
  steps: {
    understand: [
      table(['Method', 'Cost'], [['offer / add', 'O(log n)'], ['poll', 'O(log n)'], ['peek', 'O(1)'], ['remove(Object) / contains', 'O(n)'], ['new PriorityQueue<>(collection)', 'O(n) (heapify)']]),
      key('Max-heap', 'new PriorityQueue<>(Comparator.reverseOrder()) or (a, b) -> b - a for small ints. Prefer Integer.compare(b, a): subtraction can overflow.'),
    ],
    logic: [
      ul([
        'Arrays: new PriorityQueue<int[]>((x, y) -> Integer.compare(x[0], y[0])).',
        'Tie-breaks: compare the second field when the first is equal.',
        'Iterating or printing a PriorityQueue does not give sorted order: only poll does.',
      ]),
      warn('Subtraction comparators', '(a, b) -> a − b overflows for large or negative values: Integer.MIN_VALUE − 1 wraps to positive.'),
    ],
    java: [
      java('Min, max and custom order', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Integer> min = new PriorityQueue<>(List.of(5, 1, 8, 3));
        PriorityQueue<Integer> max = new PriorityQueue<>(Comparator.reverseOrder());
        max.addAll(List.of(5, 1, 8, 3));
        StringJoiner a = new StringJoiner(" "), b = new StringJoiner(" ");
        while (!min.isEmpty()) a.add(String.valueOf(min.poll()));
        while (!max.isEmpty()) b.add(String.valueOf(max.poll()));
        System.out.println(a + " | " + b);

        // priority ascending; for equal priority, larger id first
        PriorityQueue<int[]> tasks = new PriorityQueue<>((x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : Integer.compare(y[1], x[1]));
        tasks.offer(new int[]{2, 10}); tasks.offer(new int[]{1, 5}); tasks.offer(new int[]{2, 30});
        StringJoiner c = new StringJoiner(" ");
        while (!tasks.isEmpty()) { int[] t = tasks.poll(); c.add(t[0] + ":" + t[1]); }
        System.out.println(c);
    }
}`, '1 3 5 8 | 8 5 3 1\n1:5 2:30 2:10'),
    ],
    dryrun: [
      trace(['Room ends heap', 'Next meeting', 'Action', 'Rooms'], [['[]', '[0, 30)', 'open a room', '1'], ['[30]', '[5, 10)', '30 > 5: open another', '2'], ['[10, 30]', '[15, 20)', '10 ≤ 15: reuse (poll 10)', '2']], 'meeting rooms, sorted by start'),
      q(choice('pq-dry-1', 'Why poll the smallest end time?', ['It’s the room that frees up first', 'It’s the longest meeting', 'Random', 'To sort the output'], 0, 'If even that room is busy, all are.', 'priority-queue')),
    ],
    complexity: [p('n offers and polls: O(n log n). Building from a collection: O(n). Avoid remove(Object) in loops: it’s O(n).')],
    practise: [
      q(output('pq-p-1', 'What does this print?', 'java.util.PriorityQueue<String> pq = new java.util.PriorityQueue<>((x, y) -> x.length() != y.length() ? x.length() - y.length() : x.compareTo(y));\npq.addAll(java.util.List.of("pear", "fig", "apple", "kiwi"));\nSystem.out.println(pq.poll() + " " + pq.poll() + " " + pq.poll());', 'fig kiwi pear', 'Shortest first; ties alphabetical.', 'priority-queue')),
      q(choice('pq-p-2', 'Printing a PriorityQueue with System.out.println shows…', ['sorted order', 'the internal heap array order', 'insertion order', 'reverse order'], 1, 'Only polling gives sorted order.', 'priority-queue')),
    ],
  },
  mistakes: [
    'Subtraction comparators that overflow.',
    'Expecting iteration to be sorted.',
    'Calling remove(Object) repeatedly (O(n) each).',
  ],
  interview: [{ q: 'How do you “update” a priority in a PriorityQueue?', a: 'You can’t efficiently. Insert a new entry and skip stale ones when polled (lazy deletion), as in Dijkstra.' }],
  problems: [
    problem({
      id: 'pq-last-stone', title: 'Last stone weight', difficulty: 'easy', concepts: ['priority-queue'],
      statement: 'Repeatedly smash the two heaviest stones x ≤ y: if equal both vanish, otherwise one stone of y − x remains. Return the last stone’s weight, or 0 if none remain.',
      constraints: ['1 ≤ n ≤ 30', '1 ≤ w ≤ 1000'],
      sig: { name: 'lastStoneWeight', params: [['stones', 'int[]']], returns: 'int' },
      tests: [
        { args: [[2, 7, 4, 1, 8, 1]], expect: 1, sample: true }, { args: [[1]], expect: 1 }, { args: [[3, 3]], expect: 0, note: 'nothing left' },
        { args: [[10, 4]], expect: 6 }, { args: [[1, 1, 1]], expect: 1 },
      ],
      hints: ['You always need the two largest.', 'A max-heap gives them in O(log n).', 'Push back the difference if it’s non-zero.'],
      approaches: [{ title: 'Max-heap simulation', idea: 'Poll two, offer the difference.', code: String.raw`import java.util.*;

class Solution {
    public int lastStoneWeight(int[] stones) {
        PriorityQueue<Integer> pq = new PriorityQueue<>(Comparator.reverseOrder());
        for (int s : stones) pq.offer(s);
        while (pq.size() > 1) {
            int y = pq.poll(), x = pq.poll();
            if (y != x) pq.offer(y - x);
        }
        return pq.isEmpty() ? 0 : pq.peek();
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'pq-meeting-rooms', title: 'Meeting rooms', difficulty: 'medium', concepts: ['priority-queue', 'intervals'],
      statement: 'Meetings are [start, end). Return the minimum number of rooms needed so no two overlapping meetings share a room.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'minRooms', params: [['meetings', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[0, 30], [5, 10], [15, 20]]], expect: 2, sample: true }, { args: [[[7, 10], [2, 4]]], expect: 1 }, { args: [[[1, 5], [5, 10]]], expect: 1, note: 'touching is fine' },
        { args: [[[1, 10], [2, 9], [3, 8]]], expect: 3 }, { args: [[[1, 2]]], expect: 1 },
      ],
      hints: ['Process meetings by start time.', 'Keep the end times of busy rooms in a min-heap.', 'If the earliest end ≤ start, reuse that room (poll); then offer this end.'],
      approaches: [{ title: 'Sort + min-heap of ends', idea: 'The heap size is the rooms in use.', code: String.raw`import java.util.*;

class Solution {
    public int minRooms(int[][] meetings) {
        Arrays.sort(meetings, (a, b) -> Integer.compare(a[0], b[0]));
        PriorityQueue<Integer> ends = new PriorityQueue<>();
        int best = 0;
        for (int[] m : meetings) {
            if (!ends.isEmpty() && ends.peek() <= m[0]) ends.poll();
            ends.offer(m[1]);
            best = Math.max(best, ends.size());
        }
        return best;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('pq-a-1', 'By default, PriorityQueue<Integer>.poll() returns…', ['the largest', 'the smallest', 'the oldest', 'a random item'], 1, 'It’s a min-heap.', 'priority-queue'),
      choice('pq-a-2', 'Which comparator is safe for any ints in descending order?', ['(a, b) -> b - a', '(a, b) -> Integer.compare(b, a)', '(a, b) -> a - b', '(a, b) -> 0'], 1, 'No overflow.', 'priority-queue'),
      choice('pq-a-3', 'pq.contains(x) costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 2, 'It scans the array.', 'priority-queue'),
      choice('pq-a-4', 'new PriorityQueue<>(list) with n items costs…', ['O(n)', 'O(n log n)', 'O(log n)', 'O(n²)'], 0, 'It heapifies bottom-up.', 'priority-queue'),
    ],
    problems: ['pq-last-stone'],
  },
  takeaways: [
    'PriorityQueue is a min-heap; reverse the comparator for max.',
    'Compare with Integer.compare, not subtraction.',
    'Only poll gives sorted order; remove(Object) is O(n).',
  ],
  sources: [{ title: 'Java SE 17 API: PriorityQueue', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/PriorityQueue.html' }],
}

export const topK: Topic = {
  id: 'top-k',
  title: 'Top-k, k-way merge, running median',
  summary: 'Three heap patterns: a size-k heap for the k largest, a heap of list heads to merge sorted lists, and two heaps for a running median.',
  tagline: 'Small heaps, big streams',
  hook: { big: 'O(n log k)', small: 'top-k without sorting everything.' },
  terms: [
    { term: 'Size-k heap', def: 'A heap you trim back to k items after every insert.' },
    { term: 'Two heaps', def: 'A max-heap for the lower half and a min-heap for the upper half.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['priority-queue'],
  objectives: [
    'Find the k largest with a min-heap of size k',
    'Merge k sorted lists with a heap',
    'Maintain a running median with two heaps',
  ],
  concepts: ['heaps', 'top-k'],
  steps: {
    understand: [
      p('To keep the k largest, use a min-heap: its top is the weakest of the current top k, so anything smaller is dropped immediately. For a median, split the numbers into a lower half (max-heap) and an upper half (min-heap) of nearly equal size: the middle is at one or both tops.'),
      table(['Pattern', 'Heap', 'Cost'], [['k largest', 'min-heap of size k', 'O(n log k)'], ['k smallest', 'max-heap of size k', 'O(n log k)'], ['merge k sorted lists', 'min-heap of current heads', 'O(N log k)'], ['running median', 'max-heap + min-heap', 'O(log n) per number']]),
      key('Opposite heap', 'k largest → min-heap. It feels backwards, but the top must be the item you’d throw away next.'),
    ],
    logic: [
      ul([
        'Top-k: offer x; if size > k, poll.',
        'Median: offer to lo, move lo’s top to hi, and if hi is bigger move hi’s top back. lo always has the extra element.',
        'Median = lo.peek() if sizes differ, else the average of both tops.',
      ]),
      warn('Average with doubles', '(lo.peek() + hi.peek()) / 2 does integer division. Divide by 2.0 (and beware int overflow for huge values).'),
    ],
    java: [
      java('Top 3 and a running median', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Integer> h = new PriorityQueue<>();
        for (int x : new int[]{3, 1, 5, 12, 2, 11}) { h.offer(x); if (h.size() > 3) h.poll(); }
        List<Integer> top = new ArrayList<>(h);
        Collections.sort(top);
        System.out.println(top);

        PriorityQueue<Integer> lo = new PriorityQueue<>(Comparator.reverseOrder()), hi = new PriorityQueue<>();
        StringJoiner meds = new StringJoiner(" ");
        for (int x : new int[]{5, 15, 1, 3}) {
            lo.offer(x);
            hi.offer(lo.poll());
            if (hi.size() > lo.size()) lo.offer(hi.poll());
            double med = lo.size() > hi.size() ? lo.peek() : (lo.peek() + hi.peek()) / 2.0;
            meds.add(String.valueOf(med));
        }
        System.out.println(meds);
    }
}`, '[5, 11, 12]\n5.0 10.0 5.0 4.0'),
    ],
    dryrun: [
      trace(['x', 'lo (max-heap)', 'hi (min-heap)', 'Median'], [['5', '[5]', '[]', '5.0'], ['15', '[5]', '[15]', '10.0'], ['1', '[5, 1]', '[15]', '5.0'], ['3', '[3, 1]', '[5, 15]', '4.0']]),
      q(choice('tk-dry-1', 'After adding 3, why does 5 move to hi?', ['5 is the largest of the lower half and must cross to keep halves ordered', 'Random', 'hi was empty', 'It’s the median'], 0, 'Every number goes through lo, and lo’s max moves up.', 'top-k')),
    ],
    complexity: [p('Top-k: O(n log k) time, O(k) space. k-way merge of N total items: O(N log k). Running median: O(log n) per insert, O(1) per query.')],
    practise: [
      q(choice('tk-p-1', 'To keep the 10 smallest of a stream, use…', ['a min-heap of size 10', 'a max-heap of size 10', 'a sorted array', 'a queue'], 1, 'The top is the largest of the kept ones: the next to drop.', 'top-k')),
      q(choice('tk-p-2', 'Merging k sorted lists, the heap holds…', ['all elements', 'one current element from each list', 'k² elements', 'only the minimum'], 1, 'Poll the smallest head, push that list’s next.', 'top-k')),
    ],
  },
  mistakes: [
    'Using a max-heap for the k largest (keeps everything).',
    'Integer division in the median.',
    'Letting the two halves differ in size by more than one.',
  ],
  interview: [{ q: 'Merge k sorted linked lists?', a: 'Min-heap of the k current heads, ordered by value. Poll the smallest, append it, push its next. O(N log k).' }],
  problems: [
    problem({
      id: 'tk-kth-largest', title: 'K-th largest element', difficulty: 'medium', concepts: ['top-k'],
      statement: 'Return the k-th largest element (in sorted order, not the k-th distinct).',
      constraints: ['1 ≤ k ≤ n ≤ 10⁵'],
      sig: { name: 'findKthLargest', params: [['a', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 2, 1, 5, 6, 4], 2], expect: 5, sample: true }, { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expect: 4, note: 'duplicates count' },
        { args: [[1], 1], expect: 1 }, { args: [[2, 1], 2], expect: 1 }, { args: [[-1, -1], 1], expect: -1 },
      ],
      hints: ['You don’t need a full sort.', 'Keep a min-heap of the k largest so far.', 'At the end its top is the answer.'],
      approaches: [{ title: 'Size-k min-heap', idea: 'Drop anything smaller than the current top k.', code: String.raw`import java.util.*;

class Solution {
    public int findKthLargest(int[] a, int k) {
        PriorityQueue<Integer> h = new PriorityQueue<>();
        for (int x : a) {
            h.offer(x);
            if (h.size() > k) h.poll();
        }
        return h.peek();
    }
}`, time: 'O(n log k)', space: 'O(k)' }],
      expected: { time: 'O(n log k)', space: 'O(k)' },
    }),
    problem({
      id: 'tk-top-frequent', title: 'Top k frequent', difficulty: 'medium', concepts: ['top-k', 'hashing'],
      statement: 'Return the k most frequent values, in any order. The answer is unique.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'topKFrequent', params: [['a', 'int[]'], ['k', 'int']], returns: 'int[]' },
      compare: 'unordered',
      tests: [
        { args: [[1, 1, 1, 2, 2, 3], 2], expect: [1, 2], sample: true }, { args: [[1], 1], expect: [1] }, { args: [[4, 4, 5, 5, 5, 6], 1], expect: [5] },
        { args: [[1, 2, 2, 3, 3, 3], 3], expect: [1, 2, 3] }, { args: [[7, 7, 8, 8, 8, 9, 9, 9, 9], 2], expect: [9, 8] },
      ],
      hints: ['Count with a HashMap.', 'Keep a min-heap of size k ordered by count.', 'Its contents at the end are the answer.'],
      approaches: [{ title: 'Count + size-k heap', idea: 'Heap ordered by frequency.', code: String.raw`import java.util.*;

class Solution {
    public int[] topKFrequent(int[] a, int k) {
        Map<Integer, Integer> cnt = new HashMap<>();
        for (int x : a) cnt.merge(x, 1, Integer::sum);
        PriorityQueue<Integer> h = new PriorityQueue<>((x, y) -> Integer.compare(cnt.get(x), cnt.get(y)));
        for (int key : cnt.keySet()) {
            h.offer(key);
            if (h.size() > k) h.poll();
        }
        int[] out = new int[k];
        for (int i = 0; i < k; i++) out[i] = h.poll();
        return out;
    }
}`, time: 'O(n log k)', space: 'O(n)' }],
      expected: { time: 'O(n log k)', space: 'O(n)' },
    }),
    problem({
      id: 'tk-median', title: 'Running median', difficulty: 'hard', concepts: ['top-k', 'heaps'],
      statement: 'After each number of the stream arrives, record the median of all numbers so far. Return the medians.',
      constraints: ['1 ≤ n ≤ 5 · 10⁴', '|x| ≤ 10⁵'],
      sig: { name: 'runningMedian', params: [['a', 'int[]']], returns: 'double[]' },
      compare: 'float',
      tests: [
        { args: [[5, 15, 1, 3]], expect: [5, 10, 5, 4], sample: true }, { args: [[1]], expect: [1] }, { args: [[2, 4]], expect: [2, 3] },
        { args: [[1, 2, 3]], expect: [1, 1.5, 2] }, { args: [[-1, -2, -3, -4, -5]], expect: [-1, -1.5, -2, -2.5, -3] },
      ],
      hints: ['Lower half in a max-heap, upper half in a min-heap.', 'Push through lo into hi, then rebalance so lo has the extra element.', 'Median: lo’s top, or the average of both tops.'],
      approaches: [{ title: 'Two heaps', idea: 'Keep the halves balanced.', code: String.raw`import java.util.*;

class Solution {
    public double[] runningMedian(int[] a) {
        PriorityQueue<Integer> lo = new PriorityQueue<>(Comparator.reverseOrder()), hi = new PriorityQueue<>();
        double[] out = new double[a.length];
        for (int i = 0; i < a.length; i++) {
            lo.offer(a[i]);
            hi.offer(lo.poll());
            if (hi.size() > lo.size()) lo.offer(hi.poll());
            out[i] = lo.size() > hi.size() ? lo.peek() : (lo.peek() + hi.peek()) / 2.0;
        }
        return out;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tk-a-1', 'k largest of n numbers with a size-k heap costs…', ['O(n)', 'O(n log k)', 'O(n log n)', 'O(k log n)'], 1, 'n inserts into a heap of size k.', 'top-k'),
      choice('tk-a-2', 'For the k largest, the heap should be a…', ['max-heap', 'min-heap'], 1, 'Its top is the first to be dropped.', 'top-k'),
      output('tk-a-3', 'What does this print?', 'java.util.PriorityQueue<Integer> h = new java.util.PriorityQueue<>();\nfor (int x : new int[]{4, 9, 1, 7, 3}) { h.offer(x); if (h.size() > 2) h.poll(); }\nSystem.out.println(h.peek());', '7', 'The heap ends as {7, 9}; the 2nd largest is 7.', 'top-k'),
      choice('tk-a-4', 'In the two-heap median, an odd count means the median is…', ['the average of both tops', 'the top of the larger heap', 'always 0', 'hi.peek()'], 1, 'Here lo keeps the extra element.', 'top-k'),
    ],
    problems: ['tk-kth-largest'],
  },
  takeaways: [
    'k largest → min-heap of size k (and vice versa).',
    'k-way merge: heap of current heads.',
    'Median: two heaps, balanced within one.',
  ],
  sources: [{ title: 'LeetCode 215 / 347 / 295 (classic problems)', url: 'https://leetcode.com/problems/find-median-from-data-stream/' }],
}

export const HEAPS = [heapBasics, buildHeap, priorityQueue, topK]
