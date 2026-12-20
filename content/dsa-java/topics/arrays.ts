import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, tip, trace, ul, warn } from '../kit'

export const arraysBasics: Topic = {
  id: 'arrays-basics',
  title: 'How arrays work',
  summary: 'One block of memory, equal-sized slots: why a[i] is O(1) and why the size is fixed.',
  tagline: 'Address = start + i × size',
  hook: { big: 'O(1)', small: 'to reach a[0] or a[999999]: one multiplication, one addition.' },
  terms: [
    { term: 'Contiguous', def: 'Stored side by side in one block of memory.' },
    { term: 'Random access', def: 'Jumping straight to any index in O(1).' },
    { term: 'Cache-friendly', def: 'Neighbouring elements are loaded together, so scanning is fast.' },
  ],
  minutes: 20,
  difficulty: 'beginner',
  prerequisites: ['arrays-java', 'big-o'],
  objectives: [
    'Explain why indexing is O(1)',
    'Know why an array can’t grow in place',
    'Pick an array when the size is known and access is by index',
  ],
  concepts: ['arrays'],
  steps: {
    understand: [
      p('new int[5] reserves one block of 5 × 4 bytes. The address of a[i] is start + i × 4, so any index costs the same. That is random access, and it’s why arrays sit under ArrayList, HashMap, heaps and more.'),
      table(['Operation', 'Cost', 'Why'], [
        ['read / write a[i]', 'O(1)', 'address arithmetic'],
        ['scan all', 'O(n)', 'visit each slot'],
        ['search unsorted', 'O(n)', 'may check every slot'],
        ['insert / delete in the middle', 'O(n)', 'shift the rest'],
        ['grow', 'O(n)', 'allocate a bigger block and copy'],
      ]),
      key('Fixed size', 'The block after the array may belong to something else, so it can’t be extended. “Growing” always means copying into a new array.'),
    ],
    logic: [
      ul([
        'Indices run 0 to n − 1; a.length is n.',
        'New arrays are filled with defaults: 0, false, null.',
        'Scanning in index order is fast thanks to the CPU cache.',
        'Use an array when you know the size, or when values are small integers you can use as indices.',
      ]),
      tip('Value as index', 'Counting letters? int[26], index c − \'a\'. Counting values 0..1000? int[1001]. Faster than a HashMap.'),
    ],
    java: [
      java('Indexing and value-as-index', String.raw`public class Main {
    public static void main(String[] args) {
        int[] a = new int[5];
        a[4] = 9;                         // straight to the last slot
        System.out.println(a[0] + " " + a[4] + " " + a.length);
        String s = "banana";
        int[] count = new int[26];
        for (char c : s.toCharArray()) count[c - 'a']++;
        System.out.println("a=" + count[0] + " b=" + count[1] + " n=" + count['n' - 'a']);
    }
}`, '0 9 5\na=3 b=1 n=2'),
    ],
    dryrun: [
      trace(['Index', 'Address (start = 1000, 4 bytes each)'], [['0', '1000'], ['1', '1004'], ['2', '1008'], ['i', '1000 + 4i']]),
      q(output('ab-dry-1', 'What does this print?', 'boolean[] seen = new boolean[3];\nseen[1] = true;\nSystem.out.println(seen[0] + " " + seen[1]);', 'false true', 'New boolean arrays start all false.', 'arrays')),
    ],
    complexity: [p('Access O(1); search O(n) unless sorted; insert or delete in the middle O(n); memory exactly n slots.')],
    practise: [
      q(choice('ab-p-1', 'Why is a[i] O(1)?', ['Java caches it', 'The address is computed directly from i', 'Arrays are small', 'It is sorted'], 1, 'start + i × size.', 'arrays')),
      q(choice('ab-p-2', 'Inserting at index 0 of a full-length array of n items costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'Every element shifts right (and the array must be bigger).', 'arrays')),
    ],
  },
  mistakes: [
    'Looping to i <= a.length.',
    'Expecting an array to grow when you assign past its end.',
    'Using a HashMap for small integer keys where an array would do.',
  ],
  interview: [{ q: 'Array or linked list for random access?', a: 'Array: O(1) by index. A linked list must walk from the head: O(n).' }],
  problems: [
    problem({
      id: 'ab-missing', title: 'Find the missing number', difficulty: 'easy', concepts: ['arrays'],
      statement: 'a holds n distinct numbers from 0..n, so exactly one is missing. Return it.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'missing', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 0, 1]], expect: 2, sample: true }, { args: [[0]], expect: 1 }, { args: [[1]], expect: 0 },
        { args: [[0, 1, 2, 3, 5]], expect: 4 }, { args: [[9, 6, 4, 2, 3, 5, 7, 0, 1]], expect: 8 },
      ],
      hints: ['Values are small: they can be indices.', 'Mark seen[v] = true, then find the unmarked index.', 'Or: the expected sum n(n + 1)/2 minus the actual sum.'],
      approaches: [
        { title: 'Seen array', idea: 'Value as index.', code: String.raw`class Solution {
    public int missing(int[] a) {
        boolean[] seen = new boolean[a.length + 1];
        for (int x : a) seen[x] = true;
        for (int i = 0; i < seen.length; i++) if (!seen[i]) return i;
        return -1;
    }
}`, time: 'O(n)', space: 'O(n)' },
        { title: 'Sum formula', idea: 'Expected total minus actual total.', code: String.raw`class Solution {
    public int missing(int[] a) {
        int n = a.length;
        long sum = (long) n * (n + 1) / 2;
        for (int x : a) sum -= x;
        return (int) sum;
    }
}`, time: 'O(n)', space: 'O(1)' },
      ],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'ab-first-unique-digit', title: 'Most frequent digit', difficulty: 'easy', concepts: ['arrays'],
      statement: 'digits[i] is 0..9. Return the digit that appears most often; on a tie, the smallest.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'mostFrequent', params: [['digits', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 3, 3, 2, 1, 3]], expect: 3, sample: true }, { args: [[7]], expect: 7 }, { args: [[5, 2, 5, 2]], expect: 2, note: 'tie: smaller' },
        { args: [[0, 0, 9]], expect: 0 }, { args: [[9, 8, 7, 6]], expect: 6 },
      ],
      hints: ['Only 10 possible values.', 'int[10] counts.', 'Scan counts from 0 up; replace only when strictly greater.'],
      approaches: [{ title: 'Count array', idea: 'count[d]++, then the max.', code: String.raw`class Solution {
    public int mostFrequent(int[] digits) {
        int[] count = new int[10];
        for (int d : digits) count[d]++;
        int best = 0;
        for (int d = 1; d < 10; d++) if (count[d] > count[best]) best = d;
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ab-a-1', 'An array’s elements are stored…', ['anywhere on the heap', 'side by side in one block', 'in a tree', 'on the stack always'], 1, 'Contiguous memory makes indexing arithmetic.', 'arrays'),
      choice('ab-a-2', 'Searching an unsorted array for x costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 2, 'You may have to check every slot.', 'arrays'),
      output('ab-a-3', 'What does this print?', 'int[] c = new int[3];\nfor (int x : new int[]{2, 0, 2, 2}) c[x]++;\nSystem.out.println(c[0] + "" + c[1] + c[2]);', '103', 'One 0, no 1s, three 2s.', 'arrays'),
      choice('ab-a-4', 'How does a Java array “grow”?', ['It extends in place', 'A new bigger array is made and the elements copied', 'Arrays.grow', 'It can’t, ever'], 1, 'That’s exactly what ArrayList does inside.', 'arrays'),
    ],
    problems: ['ab-missing'],
  },
  takeaways: [
    'Contiguous memory: a[i] is O(1).',
    'Middle inserts and growth cost O(n).',
    'Small integer values can be indices.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §1.1' }],
}

export const arrayOperations: Topic = {
  id: 'array-operations',
  title: 'Insert, delete, update',
  summary: 'Shifting elements to insert or delete, and the cheaper tricks when order doesn’t matter.',
  tagline: 'Make room, close the gap',
  hook: { big: 'O(1) delete', small: 'if you may swap the last element into the hole.' },
  terms: [
    { term: 'Shift', def: 'Move a run of elements one place left or right.' },
    { term: 'Logical size', def: 'How many slots are in use, separate from a.length.' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: ['arrays-basics'],
  objectives: [
    'Insert and delete by shifting, in the right direction',
    'Track a logical size inside a larger array',
    'Delete in O(1) when order doesn’t matter',
  ],
  concepts: ['arrays'],
  steps: {
    understand: [
      p('To insert at index k, move everything from k onwards one step right, then write the value. To delete at k, move everything after k one step left. Both are O(n − k).'),
      key('Shift from the far end', 'Insert: loop from the end down to k, or you overwrite values before moving them. Delete: loop from k up.'),
    ],
    logic: [
      ul([
        'Keep size = slots in use; capacity = a.length.',
        'Insert at k: for i = size; i > k; i−− → a[i] = a[i − 1]; then a[k] = x; size++.',
        'Delete at k: for i = k; i < size − 1; i++ → a[i] = a[i + 1]; size−−.',
        'Unordered delete: a[k] = a[size − 1]; size−−. O(1).',
      ]),
      warn('Wrong direction', 'Inserting with a left-to-right loop copies a[k] into every slot after it.'),
    ],
    java: [
      java('Insert and delete with shifting', String.raw`import java.util.Arrays;

public class Main {
    static int[] a = new int[8];
    static int size = 0;

    static void insert(int k, int x) {
        for (int i = size; i > k; i--) a[i] = a[i - 1];
        a[k] = x;
        size++;
    }

    static void delete(int k) {
        for (int i = k; i < size - 1; i++) a[i] = a[i + 1];
        size--;
    }

    public static void main(String[] args) {
        insert(0, 10); insert(1, 30); insert(1, 20);
        System.out.println(Arrays.toString(Arrays.copyOf(a, size)));
        delete(0);
        System.out.println(Arrays.toString(Arrays.copyOf(a, size)));
        a[0] = a[size - 1]; size--;           // unordered delete of index 0
        System.out.println(Arrays.toString(Arrays.copyOf(a, size)));
    }
}`, '[10, 20, 30]\n[20, 30]\n[30]'),
    ],
    dryrun: [
      trace(['Step', 'Array (in use)'], [['start', '[10, 30]'], ['i = 2: a[2] = a[1]', '[10, 30, 30]'], ['stop at i = k = 1', '–'], ['a[1] = 20', '[10, 20, 30]']], 'insert(1, 20)'),
      q(choice('ao-dry-1', 'Deleting index 0 of [5, 6, 7] by shifting gives…', ['[6, 7]', '[5, 6]', '[7, 6]', '[0, 6, 7]'], 0, 'Each later element moves one left.', 'arrays')),
    ],
    complexity: [table(['Operation', 'Cost'], [['update a[k]', 'O(1)'], ['insert / delete at k', 'O(n − k)'], ['insert / delete at end', 'O(1)'], ['unordered delete', 'O(1)']])],
    practise: [
      q(choice('ao-p-1', 'Cheapest place to insert into an array with spare capacity?', ['The front', 'The middle', 'The end', 'All equal'], 2, 'Nothing needs to shift.', 'arrays')),
      q(choice('ao-p-2', 'Order doesn’t matter. Fastest delete at k?', ['Shift left', 'Copy the last element into k and shrink', 'Set a[k] = 0', 'Sort first'], 1, 'O(1) and no gap.', 'arrays')),
    ],
  },
  mistakes: [
    'Shifting in the wrong direction and duplicating a value.',
    'Forgetting to update size.',
    'Using a.length when only size slots are in use.',
  ],
  interview: [{ q: 'Remove all occurrences of x in place?', a: 'Keep a write index; copy every element that isn’t x to it. One pass, O(n), no shifting per removal.' }],
  problems: [
    problem({
      id: 'ao-remove-value', title: 'Remove a value in place', difficulty: 'easy', concepts: ['arrays'],
      statement: 'Remove every x from a in place, keeping the others in order. Return the new length k; the first k slots must hold the kept values.',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'removeValue', params: [['a', 'int[]'], ['x', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 2, 2, 3], 3], expect: 2, sample: true }, { args: [[], 1], expect: 0 }, { args: [[1, 1, 1], 1], expect: 0 },
        { args: [[0, 1, 2, 2, 3, 0, 4, 2], 2], expect: 5 }, { args: [[4, 5], 9], expect: 2 },
      ],
      hints: ['Shifting for every removal is O(n²).', 'Use a write index w for the next kept value.', 'For each v != x: a[w++] = v. Return w.'],
      approaches: [{ title: 'Write index', idea: 'Copy kept values forward once.', code: String.raw`class Solution {
    public int removeValue(int[] a, int x) {
        int w = 0;
        for (int v : a) if (v != x) a[w++] = v;
        return w;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'ao-insert-at', title: 'Insert at an index', difficulty: 'beginner', concepts: ['arrays'],
      statement: 'Return a new array of length n + 1: a with x inserted at index k (0 ≤ k ≤ n).',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'insertAt', params: [['a', 'int[]'], ['k', 'int'], ['x', 'int']], returns: 'int[]' },
      tests: [
        { args: [[1, 2, 4], 2, 3], expect: [1, 2, 3, 4], sample: true }, { args: [[], 0, 7], expect: [7] }, { args: [[5, 6], 0, 4], expect: [4, 5, 6] },
        { args: [[5, 6], 2, 7], expect: [5, 6, 7], note: 'at the end' }, { args: [[1], 1, 1], expect: [1, 1] },
      ],
      hints: ['The new array has one more slot.', 'Copy a[0..k−1], write x, copy the rest one place later.', 'b[i] = a[i] for i < k; b[k] = x; b[i + 1] = a[i] for i ≥ k.'],
      approaches: [{ title: 'Copy around the gap', idea: 'Three parts: before, x, after.', code: String.raw`class Solution {
    public int[] insertAt(int[] a, int k, int x) {
        int[] b = new int[a.length + 1];
        for (int i = 0; i < k; i++) b[i] = a[i];
        b[k] = x;
        for (int i = k; i < a.length; i++) b[i + 1] = a[i];
        return b;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ao-a-1', 'Inserting at k: which way should the shifting loop run?', ['From k up to the end', 'From the end down to k', 'Either', 'From 0'], 1, 'Otherwise you overwrite before you move.', 'arrays'),
      choice('ao-a-2', 'Deleting from the front of an n-element array costs…', ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'], 1, 'All n − 1 others shift.', 'arrays'),
      output('ao-a-3', 'What does this print?', 'int[] a = {1, 2, 3, 4};\nint size = 4;\na[1] = a[size - 1]; size--;\nSystem.out.println(a[0] + "" + a[1] + a[2] + " " + size);', '143 3', 'Unordered delete of index 1: the last value fills the hole.', 'arrays'),
      choice('ao-a-4', 'Removing all copies of x with a write index costs…', ['O(n²)', 'O(n log n)', 'O(n)', 'O(1)'], 2, 'One pass, no repeated shifting.', 'arrays'),
    ],
    problems: ['ao-remove-value'],
  },
  takeaways: [
    'Insert shifts right from the end; delete shifts left from k.',
    'Ends are cheap, the front is expensive.',
    'Write-index passes replace repeated shifting.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §1.3' }],
}

export const dynamicArrays: Topic = {
  id: 'dynamic-arrays',
  title: 'Dynamic arrays (ArrayList)',
  summary: 'Build a growable array yourself, then use ArrayList knowing what each call costs.',
  tagline: 'An array that grows',
  hook: { big: '1.5×', small: 'is how much ArrayList grows its array when it fills up.' },
  terms: [
    { term: 'Capacity', def: 'Slots allocated in the backing array.' },
    { term: 'Size', def: 'Slots actually in use.' },
    { term: 'Resize', def: 'Allocate a bigger array and copy everything over.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['array-operations', 'space-amortised'],
  objectives: [
    'Implement add, get and remove on a growable array',
    'Know ArrayList’s costs',
    'Avoid the remove(int) vs remove(Object) trap',
  ],
  concepts: ['arrays', 'amortised'],
  steps: {
    understand: [
      p('A dynamic array keeps a normal array plus a size. add writes at a[size]; when the array is full it allocates a bigger one (Java uses 1.5×) and copies. Because growth is by a factor, adds are amortised O(1).'),
      table(['ArrayList call', 'Cost'], [
        ['get(i), set(i, x)', 'O(1)'],
        ['add(x) at end', 'O(1) amortised'],
        ['add(i, x), remove(i)', 'O(n − i)'],
        ['contains(x), indexOf(x), remove(Object)', 'O(n)'],
      ]),
      key('When to use it', 'Whenever you don’t know the final size: collecting results, building paths, adjacency lists.'),
    ],
    logic: [
      ul([
        'add: if size == capacity, grow; then a[size++] = x.',
        'get(i): check 0 ≤ i < size, return a[i].',
        'remove(i): shift left, size−−.',
        'list.remove(1) removes index 1; list.remove(Integer.valueOf(1)) removes the value 1.',
      ]),
      tip('Presize when you know', 'new ArrayList<>(n) avoids every resize.'),
    ],
    java: [
      java('A tiny ArrayList', String.raw`import java.util.*;

public class Main {
    static class IntList {
        private int[] a = new int[2];
        private int size = 0;

        void add(int x) {
            if (size == a.length) a = Arrays.copyOf(a, a.length * 2);
            a[size++] = x;
        }
        int get(int i) {
            if (i < 0 || i >= size) throw new IndexOutOfBoundsException();
            return a[i];
        }
        int size() { return size; }
        int capacity() { return a.length; }
    }

    public static void main(String[] args) {
        IntList list = new IntList();
        for (int i = 1; i <= 5; i++) list.add(i * 10);
        System.out.println(list.get(4) + " size=" + list.size() + " capacity=" + list.capacity());

        List<Integer> real = new ArrayList<>(List.of(5, 1, 7));
        real.remove(1);                       // index 1
        System.out.println(real);
        real.remove(Integer.valueOf(5));      // value 5
        System.out.println(real);
    }
}`, '50 size=5 capacity=8\n[5, 7]\n[7]'),
    ],
    dryrun: [
      trace(['add', 'capacity before', 'resize?', 'capacity after'], [['10', '2', 'no', '2'], ['20', '2', 'no', '2'], ['30', '2', 'yes', '4'], ['40', '4', 'no', '4'], ['50', '4', 'yes', '8']]),
      q(output('da-dry-1', 'What does this print?', 'java.util.List<Integer> l = new java.util.ArrayList<>(java.util.List.of(3, 2, 1));\nl.remove(0);\nl.add(0, 9);\nSystem.out.println(l);', '[9, 2, 1]', 'remove(0) drops 3, add(0, 9) inserts at the front.', 'arrays')),
    ],
    complexity: [p('Appends O(1) amortised, index access O(1), front inserts and removals O(n), search O(n). Memory up to about 1.5–2× the size, plus boxing for List<Integer>.')],
    practise: [
      q(choice('da-p-1', 'List<Integer> l = [4, 5, 6]; l.remove(1) leaves…', ['[5, 6]', '[4, 6]', '[4, 5]', 'an error'], 1, 'An int argument means an index.', 'arrays')),
      q(choice('da-p-2', 'Why grow by a factor and not by +1?', ['Saves memory', 'Total copying stays O(n), so adds are amortised O(1)', 'Java requires it', 'It sorts the list'], 1, '+1 growth makes n adds O(n²).', 'amortised')),
    ],
  },
  mistakes: [
    'remove(i) when you meant remove(Object).',
    'Calling contains inside a loop (O(n²)).',
    'Removing from an ArrayList inside a for-each.',
  ],
  interview: [{ q: 'ArrayList or LinkedList?', a: 'Almost always ArrayList: O(1) indexing and cache-friendly. LinkedList only wins for many inserts at an iterator position, which is rare.' }],
  problems: [
    problem({
      id: 'da-evens', title: 'Collect the evens', difficulty: 'beginner', concepts: ['arrays'],
      statement: 'Return a list of the even values of a, in order.',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'evens', params: [['a', 'int[]']], returns: 'List<Integer>' },
      tests: [
        { args: [[1, 2, 3, 4]], expect: [2, 4], sample: true }, { args: [[]], expect: [] }, { args: [[1, 3]], expect: [] },
        { args: [[-2, 0, 7]], expect: [-2, 0] }, { args: [[8, 8]], expect: [8, 8] },
      ],
      hints: ['The result size isn’t known in advance.', 'An ArrayList grows as you add.', 'x % 2 == 0 works for negatives too.'],
      approaches: [{ title: 'ArrayList', idea: 'Add each even value.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> evens(int[] a) {
        List<Integer> out = new ArrayList<>();
        for (int x : a) if (x % 2 == 0) out.add(x);
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'da-ops', title: 'Run list operations', difficulty: 'easy', concepts: ['arrays'],
      statement: 'Start with an empty list. ops[i] is "add v" (append v), "insert i v" (insert v at index i), or "remove i" (remove the element at index i). Return the final list.',
      constraints: ['0 ≤ ops.length ≤ 10³', 'every index is valid when used'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'List<Integer>' },
      tests: [
        { args: [['add 1', 'add 3', 'insert 1 2']], expect: [1, 2, 3], sample: true }, { args: [[]], expect: [] },
        { args: [['add 5', 'remove 0']], expect: [] }, { args: [['add 1', 'add 2', 'remove 0', 'add 3']], expect: [2, 3] },
        { args: [['insert 0 4', 'insert 0 5', 'insert 2 6']], expect: [5, 4, 6] },
      ],
      hints: ['Split each op on spaces.', 'list.add(v), list.add(i, v), list.remove(i).', 'remove takes an int index here, which is what you want.'],
      approaches: [{ title: 'Direct ArrayList calls', idea: 'Parse and dispatch.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> run(String[] ops) {
        List<Integer> list = new ArrayList<>();
        for (String op : ops) {
            String[] p = op.split(" ");
            if (p[0].equals("add")) list.add(Integer.parseInt(p[1]));
            else if (p[0].equals("insert")) list.add(Integer.parseInt(p[1]), Integer.parseInt(p[2]));
            else list.remove(Integer.parseInt(p[1]));
        }
        return list;
    }
}`, time: 'O(m · n)', space: 'O(n)' }],
      expected: { time: 'O(m · n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('da-a-1', 'ArrayList.get(i) costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(i)'], 0, 'It indexes the backing array.', 'arrays'),
      choice('da-a-2', 'ArrayList.add(0, x) on n elements costs…', ['O(1)', 'O(n)', 'O(log n)', 'O(1) amortised'], 1, 'Everything shifts right.', 'arrays'),
      output('da-a-3', 'What does this print?', 'java.util.List<Integer> l = new java.util.ArrayList<>(java.util.List.of(10, 20, 30));\nl.remove(Integer.valueOf(20));\nSystem.out.println(l.size() + " " + l.get(1));', '2 30', 'The value 20 is removed; 30 moves to index 1.', 'arrays'),
      choice('da-a-4', 'Size vs capacity:', ['the same thing', 'size = in use; capacity = allocated', 'capacity = in use', 'capacity is always size + 1'], 1, 'Capacity ≥ size.', 'arrays'),
    ],
    problems: ['da-ops'],
  },
  takeaways: [
    'A dynamic array is an array + size + growth by a factor.',
    'get/set O(1); add amortised O(1); middle ops O(n).',
    'remove(int) is by index; remove(Object) is by value.',
  ],
  sources: [{ title: 'Java SE 17 API: ArrayList', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/ArrayList.html' }],
}

export const matrices: Topic = {
  id: 'matrices',
  title: '2-D arrays and matrices',
  summary: 'Rows and columns, row-major loops, neighbours, diagonals and spiral order.',
  tagline: 'Grids are arrays of arrays',
  hook: { big: 'g[r][c]', small: 'row first, column second, always.' },
  terms: [
    { term: 'Row-major', def: 'Loop over rows outside, columns inside: matches memory order.' },
    { term: 'Direction arrays', def: 'dr = {−1, 1, 0, 0}, dc = {0, 0, −1, 1}: the four neighbours.' },
  ],
  minutes: 30,
  difficulty: 'easy',
  prerequisites: ['arrays-basics'],
  objectives: [
    'Loop over a grid and visit neighbours safely',
    'Walk diagonals and spirals',
    'Rotate or transpose a square matrix',
  ],
  concepts: ['arrays', 'matrices'],
  steps: {
    understand: [
      p('int[][] g = new int[3][4] is 3 rows of 4. g.length is the row count, g[0].length the column count. Each row is its own array, so rows can even differ in length.'),
      table(['Task', 'Pattern'], [
        ['All cells', 'for r < rows: for c < cols'],
        ['4 neighbours', 'for d < 4: nr = r + dr[d], nc = c + dc[d]; check bounds'],
        ['Main diagonal', 'g[i][i]'],
        ['Anti-diagonal', 'g[i][n − 1 − i]'],
        ['Same diagonal', 'r − c is constant; same anti-diagonal: r + c'],
      ]),
      key('Bounds first', 'Check 0 ≤ nr < rows && 0 ≤ nc < cols before reading g[nr][nc].'),
    ],
    logic: [
      ul([
        'Transpose (square): swap g[i][j] and g[j][i] for j > i.',
        'Rotate 90° clockwise: transpose, then reverse each row.',
        'Spiral: keep top, bottom, left, right walls; walk one edge, move that wall inwards.',
      ]),
      warn('Swapping twice', 'Transposing with j over all columns swaps each pair twice and undoes itself. Use j > i.'),
    ],
    java: [
      java('Neighbours, rotation and spiral', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[][] g = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
        int[] dr = {-1, 1, 0, 0}, dc = {0, 0, -1, 1};
        int r = 0, c = 1, sum = 0;
        for (int d = 0; d < 4; d++) {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3) sum += g[nr][nc];
        }
        System.out.println("neighbours of (0,1): " + sum);

        List<Integer> spiral = new ArrayList<>();
        int top = 0, bottom = 2, left = 0, right = 2;
        while (top <= bottom && left <= right) {
            for (int j = left; j <= right; j++) spiral.add(g[top][j]);
            top++;
            for (int i = top; i <= bottom; i++) spiral.add(g[i][right]);
            right--;
            if (top <= bottom) { for (int j = right; j >= left; j--) spiral.add(g[bottom][j]); bottom--; }
            if (left <= right) { for (int i = bottom; i >= top; i--) spiral.add(g[i][left]); left++; }
        }
        System.out.println(spiral);

        for (int i = 0; i < 3; i++) for (int j = i + 1; j < 3; j++) { int t = g[i][j]; g[i][j] = g[j][i]; g[j][i] = t; }
        for (int[] row : g) { int t = row[0]; row[0] = row[2]; row[2] = t; }
        System.out.println(Arrays.deepToString(g));
    }
}`, 'neighbours of (0,1): 9\n[1, 2, 3, 6, 9, 8, 7, 4, 5]\n[[7, 4, 1], [8, 5, 2], [9, 6, 3]]'),
    ],
    dryrun: [
      trace(['Walls (t, b, l, r)', 'Edge walked', 'Added'], [['0,2,0,2', 'top row →', '1 2 3'], ['1,2,0,2', 'right col ↓', '6 9'], ['1,2,0,1', 'bottom row ←', '8 7'], ['1,1,0,1', 'left col ↑', '4'], ['1,1,1,1', 'top row →', '5']]),
      q(choice('mx-dry-1', 'Which cells share a diagonal with (2, 3)?', ['Those with r + c = 5', 'Those with r − c = −1', 'Those with r = 2', 'Those with c = 3'], 1, 'Moving down-right keeps r − c fixed.', 'matrices')),
    ],
    complexity: [p('Visiting every cell is O(r · c). Rotation in place is O(n²) time, O(1) space.')],
    practise: [
      q(choice('mx-p-1', 'int[][] g = new int[4][7]; g[0].length is…', ['4', '7', '28', '0'], 1, 'Each row has 7 columns.', 'matrices')),
      q(choice('mx-p-2', 'Rotate 90° clockwise =', ['reverse rows, then transpose', 'transpose, then reverse each row', 'transpose twice', 'reverse each column'], 1, 'Both orders exist; this one turns clockwise.', 'matrices')),
    ],
  },
  mistakes: [
    'Mixing up g[r][c] and g[c][r] on non-square grids.',
    'Reading a neighbour before checking bounds.',
    'Transposing with j from 0 (swaps twice).',
  ],
  interview: [{ q: 'Set a whole row and column to 0 when a cell is 0, in O(1) extra space?', a: 'Use the first row and first column as markers, with two flags for whether they themselves contained a 0.' }],
  problems: [
    problem({
      id: 'mx-diagonal-sum', title: 'Diagonal sum', difficulty: 'beginner', concepts: ['matrices'],
      statement: 'Return the sum of both diagonals of the square matrix g. Count the centre once when n is odd.',
      constraints: ['1 ≤ n ≤ 100'],
      sig: { name: 'diagonalSum', params: [['g', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expect: 25, sample: true }, { args: [[[5]]], expect: 5 },
        { args: [[[1, 1], [1, 1]]], expect: 4 }, { args: [[[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]], expect: 8 }, { args: [[[0, -1], [2, 3]]], expect: 4 },
      ],
      hints: ['Main: g[i][i]. Anti: g[i][n − 1 − i].', 'They meet only at the centre when n is odd.', 'Add both, then subtract the centre if n is odd.'],
      approaches: [{ title: 'One loop', idea: 'Both diagonals per row.', code: String.raw`class Solution {
    public int diagonalSum(int[][] g) {
        int n = g.length, s = 0;
        for (int i = 0; i < n; i++) {
            s += g[i][i];
            if (i != n - 1 - i) s += g[i][n - 1 - i];
        }
        return s;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'mx-spiral', title: 'Spiral order', difficulty: 'medium', concepts: ['matrices'],
      statement: 'Return the elements of g in clockwise spiral order, starting at the top-left.',
      constraints: ['1 ≤ rows, cols ≤ 50'],
      sig: { name: 'spiral', params: [['g', 'int[][]']], returns: 'List<Integer>' },
      tests: [
        { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expect: [1, 2, 3, 6, 9, 8, 7, 4, 5], sample: true },
        { args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]], expect: [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7] },
        { args: [[[7]]], expect: [7] }, { args: [[[1, 2, 3]]], expect: [1, 2, 3], note: 'one row' }, { args: [[[1], [2], [3]]], expect: [1, 2, 3], note: 'one column' },
      ],
      hints: ['Four walls: top, bottom, left, right.', 'Walk top row, right column, bottom row, left column; move each wall in after.', 'Check top ≤ bottom and left ≤ right before the bottom and left walks, or single rows/columns repeat.'],
      approaches: [{ title: 'Shrinking walls', idea: 'Peel one ring at a time.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> spiral(int[][] g) {
        List<Integer> out = new ArrayList<>();
        int top = 0, bottom = g.length - 1, left = 0, right = g[0].length - 1;
        while (top <= bottom && left <= right) {
            for (int j = left; j <= right; j++) out.add(g[top][j]);
            top++;
            for (int i = top; i <= bottom; i++) out.add(g[i][right]);
            right--;
            if (top <= bottom) { for (int j = right; j >= left; j--) out.add(g[bottom][j]); bottom--; }
            if (left <= right) { for (int i = bottom; i >= top; i--) out.add(g[i][left]); left++; }
        }
        return out;
    }
}`, time: 'O(r·c)', space: 'O(1) extra' }],
      expected: { time: 'O(r·c)', space: 'O(1)' },
    }),
    problem({
      id: 'mx-rotate', title: 'Rotate an image', difficulty: 'medium', concepts: ['matrices'],
      statement: 'Rotate the n × n matrix g 90° clockwise, in place.',
      constraints: ['1 ≤ n ≤ 100'],
      sig: { name: 'rotate', params: [['g', 'int[][]']], returns: 'void' }, inPlace: 0,
      tests: [
        { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expect: [[7, 4, 1], [8, 5, 2], [9, 6, 3]], sample: true }, { args: [[[1]]], expect: [[1]] },
        { args: [[[1, 2], [3, 4]]], expect: [[3, 1], [4, 2]] },
        { args: [[[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]]], expect: [[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]] },
        { args: [[[0, 0], [0, 1]]], expect: [[0, 0], [1, 0]] },
      ],
      hints: ['No second matrix allowed.', 'Transpose, then reverse each row.', 'Transpose with j starting at i + 1.'],
      approaches: [{ title: 'Transpose + reverse rows', idea: 'Two simple in-place passes.', code: String.raw`class Solution {
    public void rotate(int[][] g) {
        int n = g.length;
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++) { int t = g[i][j]; g[i][j] = g[j][i]; g[j][i] = t; }
        for (int[] row : g)
            for (int l = 0, r = n - 1; l < r; l++, r--) { int t = row[l]; row[l] = row[r]; row[r] = t; }
    }
}`, time: 'O(n²)', space: 'O(1)' }],
      expected: { time: 'O(n²)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('mx-a-1', 'Number of rows of int[][] g?', ['g[0].length', 'g.length', 'g.size()', 'g.rows'], 1, 'The outer array holds the rows.', 'matrices'),
      choice('mx-a-2', 'Anti-diagonal element of row i in an n × n grid:', ['g[i][i]', 'g[n − 1 − i][n − 1 − i]', 'g[i][n − 1 − i]', 'g[n − i][i]'], 2, 'Columns run backwards as rows go down.', 'matrices'),
      output('mx-a-3', 'What does this print?', 'int[][] g = {{1, 2}, {3, 4}, {5, 6}};\nint s = 0;\nfor (int[] row : g) s += row[1];\nSystem.out.println(s);', '12', 'Column 1: 2 + 4 + 6.', 'matrices'),
      choice('mx-a-4', 'Visiting all cells of an r × c grid costs…', ['O(r + c)', 'O(r · c)', 'O(max(r, c))', 'O(r² c²)'], 1, 'Every cell once.', 'matrices'),
    ],
    problems: ['mx-spiral'],
  },
  takeaways: [
    'g[row][col]; rows = g.length, cols = g[0].length.',
    'Direction arrays + bounds checks for neighbours.',
    'Rotate = transpose + reverse rows.',
  ],
  sources: [{ title: 'The Java Tutorials: Arrays (multidimensional)', url: 'https://docs.oracle.com/javase/tutorial/java/nutsandbolts/arrays.html' }],
}

export const reverseRotate: Topic = {
  id: 'reverse-rotate',
  title: 'Reversal and rotation',
  summary: 'Reverse with two pointers, and rotate by k in place with three reversals.',
  tagline: 'Three flips make a turn',
  hook: { big: '3 reversals', small: 'rotate an array by k in O(n) time and O(1) space.' },
  terms: [
    { term: 'Rotate right by k', def: 'Each element moves k places right; the last k wrap to the front.' },
    { term: 'k % n', def: 'Rotating by n changes nothing, so only k mod n matters.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['arrays-basics'],
  objectives: [
    'Reverse any subrange in place',
    'Rotate by k with the three-reversal trick',
    'Reduce k with k % n',
  ],
  concepts: ['arrays', 'two-pointers'],
  steps: {
    understand: [
      p('Rotating [1, 2, 3, 4, 5] right by 2 gives [4, 5, 1, 2, 3]. Doing it one step at a time is O(n·k). A copy works in O(n) with O(n) memory. Reversals do it in place.'),
      key('The trick', 'Reverse the whole array, then reverse the first k, then the rest. [1 2 3 4 5] → [5 4 3 2 1] → [4 5 | 3 2 1] → [4 5 1 2 3].'),
    ],
    logic: [
      ul([
        'reverse(a, i, j): swap a[i], a[j]; i++, j−− while i < j.',
        'k = k % n first (k may exceed n).',
        'Right by k: reverse(0, n−1), reverse(0, k−1), reverse(k, n−1).',
        'Left by k: reverse(0, k−1), reverse(k, n−1), reverse(0, n−1).',
      ]),
      warn('Empty arrays', 'k % 0 throws ArithmeticException: return early when n == 0.'),
    ],
    java: [
      java('Three reversals', String.raw`import java.util.Arrays;

public class Main {
    static void reverse(int[] a, int i, int j) {
        while (i < j) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; }
    }

    static void rotateRight(int[] a, int k) {
        int n = a.length;
        if (n == 0) return;
        k %= n;
        reverse(a, 0, n - 1);
        reverse(a, 0, k - 1);
        reverse(a, k, n - 1);
    }

    public static void main(String[] args) {
        int[] a = {1, 2, 3, 4, 5};
        rotateRight(a, 2);
        System.out.println(Arrays.toString(a));
        int[] b = {1, 2, 3};
        rotateRight(b, 7);                       // 7 % 3 = 1
        System.out.println(Arrays.toString(b));
    }
}`, '[4, 5, 1, 2, 3]\n[3, 1, 2]'),
    ],
    dryrun: [
      trace(['Step', 'Array'], [['start', '[1, 2, 3, 4, 5]'], ['reverse all', '[5, 4, 3, 2, 1]'], ['reverse first 2', '[4, 5, 3, 2, 1]'], ['reverse rest', '[4, 5, 1, 2, 3]']], 'rotate right by 2'),
      q(output('rr-dry-1', 'What does this print?', 'int[] a = {1, 2, 3, 4};\nfor (int i = 0, j = 3; i < j; i++, j--) { int t = a[i]; a[i] = a[j]; a[j] = t; }\nSystem.out.println(a[0] + "" + a[1] + a[2] + a[3]);', '4321', 'Two swaps reverse four elements.', 'arrays')),
    ],
    complexity: [p('Each reversal is O(length); three of them total O(n). Extra space O(1).')],
    practise: [
      q(choice('rr-p-1', 'Rotating an array of length 5 right by 12 is the same as by…', ['12', '7', '2', '0'], 2, '12 % 5 = 2.', 'arrays')),
      q(choice('rr-p-2', 'Reversing a range of length m takes how many swaps?', ['m', 'm / 2 (rounded down)', 'm²', 'log m'], 1, 'Each swap fixes two positions.', 'arrays')),
    ],
  },
  mistakes: [
    'Forgetting k %= n.',
    'Dividing by zero on an empty array.',
    'Mixing up the order for left vs right rotation.',
  ],
  interview: [{ q: 'Reverse the words in a sentence in place?', a: 'Reverse the whole character array, then reverse each word: the same two-level reversal idea.' }],
  problems: [
    problem({
      id: 'rr-rotate', title: 'Rotate right by k', difficulty: 'medium', concepts: ['arrays'],
      statement: 'Rotate a right by k steps, in place.',
      constraints: ['0 ≤ n ≤ 10⁵', '0 ≤ k ≤ 10⁹'],
      sig: { name: 'rotate', params: [['a', 'int[]'], ['k', 'int']], returns: 'void' }, inPlace: 0,
      tests: [
        { args: [[1, 2, 3, 4, 5, 6, 7], 3], expect: [5, 6, 7, 1, 2, 3, 4], sample: true }, { args: [[], 3], expect: [] },
        { args: [[1, 2], 0], expect: [1, 2] }, { args: [[1, 2, 3], 1000000000], expect: [3, 1, 2], note: 'k much larger than n' }, { args: [[-1, -100, 3, 99], 2], expect: [3, 99, -1, -100] },
      ],
      hints: ['Only k % n matters.', 'Reverse the whole array, then the two parts.', 'Parts are [0, k − 1] and [k, n − 1].'],
      approaches: [{ title: 'Three reversals', idea: 'Reverse all, then each part.', code: String.raw`class Solution {
    public void rotate(int[] a, int k) {
        int n = a.length;
        if (n == 0) return;
        k %= n;
        rev(a, 0, n - 1);
        rev(a, 0, k - 1);
        rev(a, k, n - 1);
    }

    private void rev(int[] a, int i, int j) {
        while (i < j) { int t = a[i]; a[i++] = a[j]; a[j--] = t; }
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'rr-reverse-words', title: 'Reverse the words', difficulty: 'easy', concepts: ['arrays'],
      statement: 'Words in s are separated by single spaces. Return the words in reverse order, separated by single spaces.',
      constraints: ['1 ≤ s.length ≤ 10⁴', 'no leading or trailing spaces'],
      sig: { name: 'reverseWords', params: [['s', 'String']], returns: 'String' },
      tests: [
        { args: ['the sky is blue'], expect: 'blue is sky the', sample: true }, { args: ['hello'], expect: 'hello' },
        { args: ['a b'], expect: 'b a' }, { args: ['one two three'], expect: 'three two one' }, { args: ['x y x'], expect: 'x y x' },
      ],
      hints: ['Split into an array of words.', 'Reverse that array with two pointers.', 'String.join(" ", words).'],
      approaches: [{ title: 'Split, reverse, join', idea: 'Reverse an array of words.', code: String.raw`class Solution {
    public String reverseWords(String s) {
        String[] w = s.split(" ");
        for (int i = 0, j = w.length - 1; i < j; i++, j--) { String t = w[i]; w[i] = w[j]; w[j] = t; }
        return String.join(" ", w);
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('rr-a-1', 'Rotate right by k with reversals: the first step is…', ['reverse the first k', 'reverse the whole array', 'reverse the last k', 'sort'], 1, 'Then fix each part.', 'arrays'),
      choice('rr-a-2', 'Extra space of the reversal method?', ['O(1)', 'O(k)', 'O(n)', 'O(n log n)'], 0, 'Only swap temporaries.', 'arrays'),
      output('rr-a-3', 'What does this print?', 'int[] a = {1, 2, 3, 4, 5};\nint k = 1, n = 5;\nint[] b = new int[n];\nfor (int i = 0; i < n; i++) b[(i + k) % n] = a[i];\nSystem.out.println(b[0] + "" + b[1]);', '51', 'Rotate right by 1 with a copy: 5 wraps to the front.', 'arrays'),
      choice('rr-a-4', 'Why compute k % n first?', ['Speed only', 'Rotating by n is a no-op, and k can exceed n', 'To make k negative', 'Java requires it'], 1, 'Big k would index out of range in the parts.', 'arrays'),
    ],
    problems: ['rr-rotate'],
  },
  takeaways: [
    'Two pointers reverse in place.',
    'Rotate = three reversals, after k %= n.',
    'Guard n == 0.',
  ],
  sources: [{ title: 'Bentley, Programming Pearls 2nd ed., Column 2 (rotation by reversal)' }],
}

export const prefixSums: Topic = {
  id: 'prefix-sums',
  title: 'Prefix sums and difference arrays',
  summary: 'Answer any range-sum in O(1) after one O(n) pass, and apply many range-adds in O(1) each.',
  tagline: 'Precompute once, answer fast',
  hook: { big: 'P[r + 1] − P[l]', small: 'is the sum of a[l..r], whatever the length.' },
  terms: [
    { term: 'Prefix sum', def: 'P[i] = a[0] + … + a[i − 1]; P[0] = 0.' },
    { term: 'Difference array', def: 'D[i] = a[i] − a[i − 1]; adding to a range touches two cells.' },
  ],
  minutes: 30,
  difficulty: 'easy',
  prerequisites: ['arrays-basics'],
  objectives: [
    'Build prefix sums and answer range sums in O(1)',
    'Count subarrays with a given sum using prefix sums and a map',
    'Apply range additions with a difference array',
  ],
  concepts: ['prefix-sums'],
  steps: {
    understand: [
      p('Summing a[l..r] in a loop is O(n) per query. With P where P[i] is the sum of the first i elements, sum(l, r) = P[r + 1] − P[l]: everything up to r, minus everything before l.'),
      table(['i', '0', '1', '2', '3', '4'], [['a', '3', '1', '4', '1', '–'], ['P', '0', '3', '4', '8', '9']], 'sum(1, 2) = P[3] − P[1] = 8 − 3 = 5'),
      key('Subarray sum = k', 'A subarray (j, i] sums to k exactly when P[i] − P[j] = k. Walking left to right, count how many earlier prefixes equal P[i] − k with a HashMap.'),
    ],
    logic: [
      ul([
        'P has n + 1 entries; P[0] = 0 removes special cases.',
        'Use long if sums can overflow int.',
        '2-D: P[r + 1][c + 1] = g[r][c] + P[r][c + 1] + P[r + 1][c] − P[r][c].',
        'Difference array: add v to [l, r] → D[l] += v, D[r + 1] −= v; prefix-sum D at the end.',
      ]),
      warn('Off by one', 'The sum of a[l..r] is P[r + 1] − P[l], not P[r] − P[l].'),
    ],
    java: [
      java('Range sums and range adds', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[] a = {3, 1, 4, 1, 5};
        long[] P = new long[a.length + 1];
        for (int i = 0; i < a.length; i++) P[i + 1] = P[i] + a[i];
        System.out.println(P[3] - P[1]);       // a[1..2]
        System.out.println(P[5] - P[0]);       // everything

        int n = 6;
        int[] D = new int[n + 1];
        int[][] adds = {{1, 3, 2}, {2, 5, 1}};  // add v to [l, r]
        for (int[] q : adds) { D[q[0]] += q[2]; D[q[1] + 1] -= q[2]; }
        int[] result = new int[n];
        int run = 0;
        for (int i = 0; i < n; i++) { run += D[i]; result[i] = run; }
        System.out.println(Arrays.toString(result));
    }
}`, '5\n14\n[0, 2, 3, 3, 1, 1]'),
    ],
    dryrun: [
      trace(['i', 'a[i]', 'P (running)', 'need P − k', 'count of need', 'answer'], [['–', '–', '0', '–', '–', '0'], ['0', '1', '1', '−1', '0', '0'], ['1', '1', '2', '0', '1', '1'], ['2', '1', '3', '1', '1', '2']], 'count subarrays of [1, 1, 1] summing to k = 2; map starts {0: 1}'),
      q(output('ps-dry-1', 'What does this print?', 'int[] a = {2, 4, 6, 8};\nint[] P = new int[5];\nfor (int i = 0; i < 4; i++) P[i + 1] = P[i] + a[i];\nSystem.out.println(P[4] - P[2]);', '14', 'a[2] + a[3] = 6 + 8.', 'prefix-sums')),
    ],
    complexity: [p('Build O(n), each query O(1), space O(n). Counting subarrays with sum k: O(n) time and space with a HashMap. Difference arrays: O(1) per update, O(n) to finish.')],
    practise: [
      q(choice('ps-p-1', 'Sum of a[l..r] with P[0] = 0:', ['P[r] − P[l]', 'P[r + 1] − P[l]', 'P[r] − P[l − 1]', 'P[r + 1] − P[l + 1]'], 1, 'P[r + 1] covers up to r; P[l] covers before l.', 'prefix-sums')),
      q(choice('ps-p-2', 'Why does the subarray-sum map start with {0: 1}?', ['Tradition', 'So subarrays starting at index 0 are counted', 'To avoid nulls', 'It doesn’t matter'], 1, 'The empty prefix has sum 0.', 'prefix-sums')),
    ],
  },
  mistakes: [
    'Off-by-one in P[r + 1] − P[l].',
    'Using a sliding window for subarray sum = k with negative numbers (it fails; prefix sums work).',
    'Forgetting the initial {0: 1}.',
  ],
  interview: [{ q: 'Why can’t a sliding window count subarrays summing to k when values can be negative?', a: 'Growing the window doesn’t always increase the sum, so there’s no rule for when to shrink. Prefix sums with a map don’t need that property.' }],
  problems: [
    problem({
      id: 'ps-range-sums', title: 'Range sum queries', difficulty: 'easy', concepts: ['prefix-sums'],
      statement: 'queries[i] = [l, r]. Return the sum of a[l..r] (inclusive) for each query.',
      constraints: ['1 ≤ n, q ≤ 10⁵', '|a[i]| ≤ 10⁴'],
      sig: { name: 'rangeSums', params: [['a', 'int[]'], ['queries', 'int[][]']], returns: 'long[]' },
      tests: [
        { args: [[3, 1, 4, 1, 5], [[1, 2], [0, 4], [3, 3]]], expect: [5, 14, 1], sample: true }, { args: [[7], [[0, 0]]], expect: [7] },
        { args: [[-1, -2, -3], [[0, 2], [1, 2]]], expect: [-6, -5] }, { args: [[1, 2, 3, 4], [[0, 0], [0, 1], [0, 2], [0, 3]]], expect: [1, 3, 6, 10] }, { args: [[5, 5], [[1, 1], [0, 1]]], expect: [5, 10] },
      ],
      hints: ['Looping per query is O(n · q).', 'Build P with P[0] = 0.', 'Answer each with P[r + 1] − P[l].'],
      approaches: [{ title: 'Prefix sums', idea: 'One pass, then O(1) per query.', code: String.raw`class Solution {
    public long[] rangeSums(int[] a, int[][] queries) {
        long[] P = new long[a.length + 1];
        for (int i = 0; i < a.length; i++) P[i + 1] = P[i] + a[i];
        long[] out = new long[queries.length];
        for (int i = 0; i < queries.length; i++) out[i] = P[queries[i][1] + 1] - P[queries[i][0]];
        return out;
    }
}`, time: 'O(n + q)', space: 'O(n)' }],
      expected: { time: 'O(n + q)', space: 'O(n)' },
    }),
    problem({
      id: 'ps-subarray-k', title: 'Subarrays that sum to k', difficulty: 'medium', concepts: ['prefix-sums', 'hashing'],
      statement: 'Return how many non-empty contiguous subarrays of a sum to k. Values may be negative.',
      constraints: ['1 ≤ n ≤ 2 · 10⁴', '−1000 ≤ a[i] ≤ 1000'],
      sig: { name: 'subarraySum', params: [['a', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[1, 1, 1], 2], expect: 2, sample: true }, { args: [[1, 2, 3], 3], expect: 2 }, { args: [[1], 0], expect: 0 },
        { args: [[1, -1, 0], 0], expect: 3, note: 'negatives and zeros' }, { args: [[0, 0, 0], 0], expect: 6 },
      ],
      hints: ['sum(j..i) = P[i + 1] − P[j].', 'For each prefix P, count earlier prefixes equal to P − k.', 'HashMap<prefix, count> starting with {0: 1}.'],
      approaches: [{ title: 'Prefix sums + map', idea: 'Count earlier prefixes that complete a sum of k.', code: String.raw`import java.util.*;

class Solution {
    public int subarraySum(int[] a, int k) {
        Map<Integer, Integer> seen = new HashMap<>();
        seen.put(0, 1);
        int sum = 0, count = 0;
        for (int x : a) {
            sum += x;
            count += seen.getOrDefault(sum - k, 0);
            seen.merge(sum, 1, Integer::sum);
        }
        return count;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'ps-range-add', title: 'Range additions', difficulty: 'medium', concepts: ['prefix-sums'],
      statement: 'Start with n zeros. updates[i] = [l, r, v] adds v to every index in [l, r]. Return the final array.',
      constraints: ['1 ≤ n ≤ 10⁵', '0 ≤ updates ≤ 10⁴'],
      sig: { name: 'rangeAdd', params: [['n', 'int'], ['updates', 'int[][]']], returns: 'int[]' },
      tests: [
        { args: [5, [[1, 3, 2], [2, 4, 3], [0, 2, -2]]], expect: [-2, 0, 3, 5, 3], sample: true }, { args: [3, []], expect: [0, 0, 0] },
        { args: [1, [[0, 0, 7]]], expect: [7] }, { args: [4, [[0, 3, 1], [0, 3, 1]]], expect: [2, 2, 2, 2] }, { args: [4, [[3, 3, 5], [0, 0, 5]]], expect: [5, 0, 0, 5] },
      ],
      hints: ['Adding in a loop per update is O(n) each.', 'Mark the start (+v) and one past the end (−v).', 'Then take a running sum.'],
      approaches: [{ title: 'Difference array', idea: 'Two writes per update, one pass at the end.', code: String.raw`class Solution {
    public int[] rangeAdd(int n, int[][] updates) {
        int[] d = new int[n + 1];
        for (int[] u : updates) { d[u[0]] += u[2]; d[u[1] + 1] -= u[2]; }
        int[] out = new int[n];
        int run = 0;
        for (int i = 0; i < n; i++) { run += d[i]; out[i] = run; }
        return out;
    }
}`, time: 'O(n + u)', space: 'O(n)' }],
      expected: { time: 'O(n + u)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ps-a-1', 'Building P costs O(n). Each range-sum query then costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(r − l)'], 0, 'One subtraction.', 'prefix-sums'),
      choice('ps-a-2', 'Add v to a[l..r] with a difference array D:', ['D[l] += v; D[r] −= v', 'D[l] += v; D[r + 1] −= v', 'D[l..r] += v', 'D[r] += v'], 1, 'The effect stops after r.', 'prefix-sums'),
      output('ps-a-3', 'What does this print?', 'int[] a = {5, -2, 3};\nint[] P = new int[4];\nfor (int i = 0; i < 3; i++) P[i + 1] = P[i] + a[i];\nSystem.out.println(P[1] + " " + P[2] + " " + P[3]);', '5 3 6', 'Running totals.', 'prefix-sums'),
      choice('ps-a-4', 'Counting subarrays with sum k when values can be negative:', ['Sliding window', 'Prefix sums + HashMap', 'Sorting', 'Binary search'], 1, 'Works for any signs.', 'prefix-sums'),
    ],
    problems: ['ps-subarray-k'],
  },
  takeaways: [
    'P[0] = 0; sum(l, r) = P[r + 1] − P[l].',
    'Subarray sum k: count earlier prefixes equal to P − k.',
    'Difference arrays make range-adds O(1).',
  ],
  sources: [{ title: 'Halim & Halim, Competitive Programming 3, §3.5 (range sums)' }],
}

export const kadane: Topic = {
  id: 'kadane',
  title: 'Maximum subarray (Kadane)',
  summary: 'Find the contiguous subarray with the largest sum in one pass: extend or restart at each element.',
  tagline: 'Extend or start over',
  hook: { big: '1 pass', small: 'replaces checking all n² subarrays.' },
  terms: [
    { term: 'Subarray', def: 'A contiguous, non-empty run a[i..j].' },
    { term: 'Best ending here', def: 'The largest sum of a subarray that ends exactly at index i.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['prefix-sums'],
  objectives: [
    'Explain the extend-or-restart choice',
    'Handle all-negative arrays',
    'Adapt Kadane to maximum product and circular arrays',
  ],
  concepts: ['kadane', 'dp'],
  steps: {
    understand: [
      p('The best subarray ending at i either extends the best one ending at i − 1, or starts fresh at a[i]: cur = max(a[i], cur + a[i]). The answer is the largest cur seen.'),
      key('Why it works', 'If the best sum ending at i − 1 is negative, carrying it only lowers anything after it, so you drop it and restart.'),
    ],
    logic: [
      ul([
        'Start cur = best = a[0] (not 0, or all-negative arrays break).',
        'For i ≥ 1: cur = max(a[i], cur + a[i]); best = max(best, cur).',
        'To return the range, remember where the current run started.',
        'Max product: track both the max and min ending here (a negative flips them).',
      ]),
      warn('Starting at 0', 'best = 0 returns 0 for [−3, −1], but the answer is −1 (the subarray must be non-empty).'),
    ],
    java: [
      java('Kadane', String.raw`public class Main {
    static int maxSub(int[] a) {
        int cur = a[0], best = a[0];
        for (int i = 1; i < a.length; i++) {
            cur = Math.max(a[i], cur + a[i]);
            best = Math.max(best, cur);
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(maxSub(new int[]{-2, 1, -3, 4, -1, 2, 1, -5, 4}));
        System.out.println(maxSub(new int[]{-3, -1, -2}));
        System.out.println(maxSub(new int[]{5, 4, -1, 7, 8}));
    }
}`, '6\n-1\n23'),
    ],
    dryrun: [
      trace(['i', 'a[i]', 'cur = max(a[i], cur + a[i])', 'best'], [['0', '−2', '−2', '−2'], ['1', '1', '1 (restart)', '1'], ['2', '−3', '−2', '1'], ['3', '4', '4 (restart)', '4'], ['4', '−1', '3', '4'], ['5', '2', '5', '5'], ['6', '1', '6', '6'], ['7', '−5', '1', '6'], ['8', '4', '5', '6']]),
      q(output('kd-dry-1', 'What does this print?', 'int[] a = {2, -1, 2};\nint cur = a[0], best = a[0];\nfor (int i = 1; i < a.length; i++) { cur = Math.max(a[i], cur + a[i]); best = Math.max(best, cur); }\nSystem.out.println(best);', '3', 'Taking all three: 2 − 1 + 2.', 'kadane')),
    ],
    complexity: [p('O(n) time, O(1) space. The brute force over all subarrays is O(n²) with running sums, O(n³) without.')],
    practise: [
      q(choice('kd-p-1', 'At index i, Kadane restarts when…', ['a[i] < 0', 'cur + a[i] < a[i], i.e. the old cur is negative', 'best < 0', 'i is even'], 1, 'A negative prefix only hurts.', 'kadane')),
      q(choice('kd-p-2', 'For [−5, −2, −8] Kadane returns…', ['0', '−2', '−15', '−5'], 1, 'The best non-empty subarray is just [−2].', 'kadane')),
    ],
  },
  mistakes: [
    'Initialising best to 0.',
    'Resetting cur to 0 instead of a[i].',
    'Applying plain Kadane to products (negatives need min tracking).',
  ],
  interview: [{ q: 'Maximum circular subarray?', a: 'Either the normal Kadane answer, or total − (minimum subarray). If every value is negative, return the normal answer.' }],
  problems: [
    problem({
      id: 'kd-max-sub', title: 'Maximum subarray', difficulty: 'easy', concepts: ['kadane'],
      statement: 'Return the largest sum of a non-empty contiguous subarray of a.',
      constraints: ['1 ≤ n ≤ 10⁵', '−10⁴ ≤ a[i] ≤ 10⁴'],
      sig: { name: 'maxSubArray', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expect: 6, sample: true }, { args: [[1]], expect: 1 }, { args: [[-3, -1, -2]], expect: -1, note: 'all negative' },
        { args: [[5, 4, -1, 7, 8]], expect: 23 }, { args: [[0, -1, 0]], expect: 0 },
      ],
      hints: ['Think about the best subarray ending at each index.', 'It either extends the previous best or starts here.', 'cur = max(a[i], cur + a[i]); best = max(best, cur); start both at a[0].'],
      approaches: [{ title: 'Kadane', idea: 'Extend or restart.', code: String.raw`class Solution {
    public int maxSubArray(int[] a) {
        int cur = a[0], best = a[0];
        for (int i = 1; i < a.length; i++) {
            cur = Math.max(a[i], cur + a[i]);
            best = Math.max(best, cur);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'kd-max-product', title: 'Maximum product subarray', difficulty: 'medium', concepts: ['kadane', 'dp'],
      statement: 'Return the largest product of a non-empty contiguous subarray of a.',
      constraints: ['1 ≤ n ≤ 2 · 10⁴', '−10 ≤ a[i] ≤ 10', 'the answer fits in an int'],
      sig: { name: 'maxProduct', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[2, 3, -2, 4]], expect: 6, sample: true }, { args: [[-2, 0, -1]], expect: 0 }, { args: [[-2, 3, -4]], expect: 24, note: 'two negatives make a positive' },
        { args: [[-3]], expect: -3 }, { args: [[0, 2]], expect: 2 },
      ],
      hints: ['A negative number turns the smallest product into the largest.', 'Track both the max and the min product ending here.', 'For each x: candidates are x, max·x, min·x.'],
      approaches: [{ title: 'Kadane with min and max', idea: 'Keep both extremes because signs flip.', code: String.raw`class Solution {
    public int maxProduct(int[] a) {
        int hi = a[0], lo = a[0], best = a[0];
        for (int i = 1; i < a.length; i++) {
            int x = a[i];
            int h = Math.max(x, Math.max(hi * x, lo * x));
            int l = Math.min(x, Math.min(hi * x, lo * x));
            hi = h; lo = l;
            best = Math.max(best, hi);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('kd-a-1', 'Kadane’s recurrence for the best sum ending at i:', ['max(cur, a[i])', 'max(a[i], cur + a[i])', 'cur + a[i]', 'max(best, a[i])'], 1, 'Extend or restart.', 'kadane'),
      choice('kd-a-2', 'Kadane runs in…', ['O(n²)', 'O(n log n)', 'O(n)', 'O(1)'], 2, 'One pass over the array.', 'kadane'),
      output('kd-a-3', 'What does this print?', 'int[] a = {-1, 3, -2, 5};\nint cur = a[0], best = a[0];\nfor (int i = 1; i < a.length; i++) { cur = Math.max(a[i], cur + a[i]); best = Math.max(best, cur); }\nSystem.out.println(best);', '6', 'The best run is 3 − 2 + 5.', 'kadane'),
      choice('kd-a-4', 'Why track the minimum for maximum product?', ['For speed', 'A negative times the minimum can become the maximum', 'To handle zeros only', 'It’s not needed'], 1, 'Signs flip.', 'kadane'),
    ],
    problems: ['kd-max-sub'],
  },
  takeaways: [
    'cur = max(a[i], cur + a[i]); best = max(best, cur).',
    'Start from a[0], not 0.',
    'Products need max and min.',
  ],
  sources: [{ title: 'Bentley, Programming Pearls 2nd ed., Column 8' }],
}

export const ARRAYS = [arraysBasics, arrayOperations, dynamicArrays, matrices, reverseRotate, prefixSums, kadane]
