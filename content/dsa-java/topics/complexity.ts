import type { Topic } from '@/lib/learn/types'

import { choice, java, key, multi, order, output, p, problem, q, table, tip, trace, ul, warn } from '../kit'

export const bigO: Topic = {
  id: 'big-o',
  title: 'Big-O, Ω and Θ',
  summary: 'Describe how running time grows with input size, ignoring constants: the language every algorithm is compared in.',
  tagline: 'Growth, not seconds',
  hook: { big: 'n = 10⁶', small: 'O(n) is a blink; O(n²) is a trillion steps.' },
  terms: [
    { term: 'O(f(n))', def: 'Grows no faster than f(n), up to a constant: an upper bound.' },
    { term: 'Ω(f(n))', def: 'Grows at least as fast as f(n): a lower bound.' },
    { term: 'Θ(f(n))', def: 'Both: grows exactly like f(n).' },
    { term: 'Worst case', def: 'The slowest input of a given size; the usual meaning of “the complexity”.' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: ['math-toolkit'],
  objectives: [
    'Drop constants and lower-order terms to get the Big-O',
    'Order the common classes from fastest to slowest',
    'Tell worst, best and average case apart',
  ],
  concepts: ['complexity'],
  steps: {
    understand: [
      p('Seconds depend on the machine. Counting steps as a function of n does not. 3n² + 5n + 20 steps is O(n²): for large n, the n² term dominates and constants don’t change the shape.'),
      table(['Class', 'Name', 'n = 10⁶ (rough steps)', 'Example'], [
        ['O(1)', 'constant', '1', 'array index, HashMap get'],
        ['O(log n)', 'logarithmic', '20', 'binary search'],
        ['O(n)', 'linear', '10⁶', 'one loop'],
        ['O(n log n)', 'linearithmic', '2 · 10⁷', 'merge sort'],
        ['O(n²)', 'quadratic', '10¹²', 'all pairs'],
        ['O(2ⁿ)', 'exponential', 'astronomical', 'all subsets'],
      ]),
      key('Rule of thumb', 'A Java program does roughly 10⁸ simple steps per second. Compare your step count to that.'),
    ],
    logic: [
      ul([
        'Drop constants: O(3n) = O(n).',
        'Keep the biggest term: O(n² + n) = O(n²).',
        'Different inputs keep separate letters: two loops over a and b are O(a + b), nested O(a · b).',
        'Big-O is an upper bound; people often say O when they mean Θ.',
      ]),
      warn('Constants still matter a little', 'O(n) with a huge constant can lose to O(n log n) for small n. Big-O compares growth, not exact speed.'),
    ],
    java: [
      java('Counting steps', String.raw`public class Main {
    public static void main(String[] args) {
        for (int n : new int[]{10, 100, 1000}) {
            long linear = 0, quadratic = 0, logSteps = 0;
            for (int i = 0; i < n; i++) linear++;
            for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) quadratic++;
            for (int i = n; i > 1; i /= 2) logSteps++;
            System.out.println(n + ": " + logSteps + " " + linear + " " + quadratic);
        }
    }
}`, '10: 3 10 100\n100: 6 100 10000\n1000: 9 1000 1000000'),
    ],
    dryrun: [
      trace(['n ×10', 'log n', 'n', 'n²'], [['10 → 100', '+3', '×10', '×100'], ['100 → 1000', '+3', '×10', '×100']]),
      q(choice('bo-dry-1', 'An O(n²) program takes 1 s for n = 1000. About how long for n = 10,000?', ['2 s', '10 s', '100 s', '1000 s'], 2, '10× the input, 10² = 100× the work.', 'complexity')),
    ],
    complexity: [p('Every topic ahead ends with this step: the time and the extra space of each approach, in Big-O.')],
    practise: [
      q(choice('bo-p-1', 'Simplify O(5n² + 100n + 7).', ['O(5n²)', 'O(n²)', 'O(n² + n)', 'O(100n)'], 1, 'Drop constants and the smaller terms.', 'complexity')),
      q(order('bo-p-2', 'Order from fastest to slowest growth.', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)'], 'Each grows faster than the one before it.', 'complexity')),
    ],
  },
  mistakes: [
    'Keeping constants: O(2n) is O(n).',
    'Merging different inputs into one n.',
    'Calling an algorithm fast because it’s fast on tiny tests.',
  ],
  interview: [{ q: 'What does “binary search is O(log n)” mean?', a: 'Its number of steps grows at most proportionally to log n: doubling the array adds about one step.' }],
  problems: [
    problem({
      id: 'bo-count-pairs', title: 'Count equal pairs fast', difficulty: 'easy', concepts: ['complexity'],
      statement: 'Return how many index pairs i < j have a[i] == a[j]. n can be 10⁵, so O(n²) is too slow: find an O(n) way.',
      constraints: ['0 ≤ n ≤ 10⁵', '0 ≤ a[i] ≤ 1000'],
      sig: { name: 'equalPairs', params: [['a', 'int[]']], returns: 'long' },
      tests: [
        { args: [[1, 2, 1, 1]], expect: 3, sample: true }, { args: [[]], expect: 0 }, { args: [[5, 6, 7]], expect: 0 },
        { args: [[4, 4]], expect: 1 }, { args: [Array(5000).fill(7)], expect: 12497500, note: 'large, all equal' },
      ],
      hints: ['Checking every pair is 5 · 10⁹ steps.', 'Each new value pairs with every earlier copy of itself.', 'Keep count[v]; add count[a[i]] to the answer, then increment it.'],
      approaches: [{ title: 'Count as you go', idea: 'An element forms a pair with each earlier equal element.', code: String.raw`class Solution {
    public long equalPairs(int[] a) {
        int[] count = new int[1001];
        long pairs = 0;
        for (int x : a) {
            pairs += count[x];
            count[x]++;
        }
        return pairs;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bo-a-1', 'Two separate (not nested) loops over n are…', ['O(n²)', 'O(2n) = O(n)', 'O(log n)', 'O(n log n)'], 1, 'Sequential work adds; constants drop.', 'complexity'),
      choice('bo-a-2', 'Θ(n) means…', ['at most linear', 'at least linear', 'exactly linear growth', 'constant'], 2, 'Upper and lower bound together.', 'complexity'),
      choice('bo-a-3', 'Which is slowest for large n?', ['n log n', 'n²', '2ⁿ', 'n³'], 2, 'Exponential beats every polynomial.', 'complexity'),
      multi('bo-a-4', 'Which are O(n²)? (Choose all that apply.)', ['n² + n', '100n', 'n²/2', 'n³'], [0, 1, 2], 'O is an upper bound: 100n is also O(n²), just not tight. n³ is not.', 'complexity'),
    ],
    problems: ['bo-count-pairs'],
  },
  takeaways: [
    'Big-O counts growth, dropping constants and smaller terms.',
    'O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ).',
    'About 10⁸ simple steps per second.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., Ch. 3' }],
}

export const analysingLoops: Topic = {
  id: 'analysing-loops',
  title: 'Analysing loops',
  summary: 'Read the complexity straight off the code: nested loops multiply, halving loops are logarithmic, dependent loops sum.',
  tagline: 'Count the passes',
  hook: { big: 'i *= 2', small: 'turns a loop from n passes into log n.' },
  terms: [
    { term: 'Nested loop', def: 'A loop inside another; their pass counts multiply.' },
    { term: 'Dependent loop', def: 'The inner bound depends on the outer variable: j < i.' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: ['big-o'],
  objectives: [
    'Find the complexity of nested, sequential and halving loops',
    'Sum dependent loops with the arithmetic series',
    'Spot hidden loops in library calls',
  ],
  concepts: ['complexity'],
  steps: {
    understand: [
      table(['Pattern', 'Passes', 'Big-O'], [
        ['for i < n', 'n', 'O(n)'],
        ['for i < n { for j < n }', 'n · n', 'O(n²)'],
        ['for i < n { for j < i }', '0 + 1 + … + (n − 1)', 'O(n²)'],
        ['for (i = 1; i < n; i *= 2)', 'log₂ n', 'O(log n)'],
        ['for i < n { for (j = 1; j < n; j *= 2) }', 'n · log n', 'O(n log n)'],
        ['loop A, then loop B', 'a + b', 'O(a + b)'],
      ]),
      key('Hidden loops', 'list.contains, s.substring, s1 + s2, Arrays.copyOf and list.remove(0) are all O(n). Inside a loop they make it O(n²).'),
    ],
    logic: [
      ul(['Find the innermost statement; count how many times it runs.', 'Independent nested loops: multiply the counts.', 'Dependent loops: add up the inner counts (often an arithmetic series).', 'A variable that doubles or halves each pass: log n passes.']),
      warn('String += in a loop', 'Each += copies the whole string: n appends are O(n²). Use StringBuilder.'),
    ],
    java: [
      java('Count the passes', String.raw`public class Main {
    public static void main(String[] args) {
        int n = 16;
        int dependent = 0, halving = 0, nlogn = 0;
        for (int i = 0; i < n; i++) for (int j = 0; j < i; j++) dependent++;
        for (int i = 1; i < n; i *= 2) halving++;
        for (int i = 0; i < n; i++) for (int j = 1; j < n; j *= 2) nlogn++;
        System.out.println(dependent + " " + n * (n - 1) / 2);
        System.out.println(halving);
        System.out.println(nlogn);
    }
}`, '120 120\n4\n64'),
    ],
    dryrun: [
      trace(['i', 'inner passes (j < i)', 'running total'], [['0', '0', '0'], ['1', '1', '1'], ['2', '2', '3'], ['3', '3', '6'], ['…', '…', 'n(n − 1)/2']]),
      q(output('al-dry-1', 'What does this print?', 'int c = 0;\nfor (int i = 1; i <= 64; i *= 2) c++;\nSystem.out.println(c);', '7', 'i = 1, 2, 4, 8, 16, 32, 64: seven passes.', 'complexity')),
    ],
    complexity: [p('The answer for a loop nest is the total number of times the innermost body runs, times the cost of that body.')],
    practise: [
      q(choice('al-p-1', 'for i < n: for j = i; j < n; j++. Complexity?', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 2, 'n + (n − 1) + … + 1 = n(n + 1)/2.', 'complexity')),
      q(choice('al-p-2', 'for i < n: if (list.contains(i)) … with list of size n. Complexity?', ['O(n)', 'O(n²)', 'O(log n)', 'O(1)'], 1, 'contains scans the list: n · n.', 'complexity')),
    ],
  },
  mistakes: [
    'Missing an O(n) library call inside a loop.',
    'Calling every nested loop O(n²) (an inner halving loop gives O(n log n)).',
    'Building strings with += in a loop.',
  ],
  interview: [{ q: 'Is for i < n, for j < 10 O(n²)?', a: 'No: the inner loop is a constant 10, so it’s O(10n) = O(n).' }],
  problems: [
    problem({
      id: 'al-join', title: 'Join numbers quickly', difficulty: 'easy', concepts: ['complexity'],
      statement: 'Return the numbers 1..n joined with commas, e.g. n = 3 → "1,2,3". n can be 10⁵, so avoid O(n²) string building.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'join', params: [['n', 'int']], returns: 'String' },
      tests: [
        { args: [3], expect: '1,2,3', sample: true }, { args: [1], expect: '1' }, { args: [10], expect: '1,2,3,4,5,6,7,8,9,10' },
        { args: [2], expect: '1,2' }, { args: [5], expect: '1,2,3,4,5' },
      ],
      hints: ['s += … copies the string every time.', 'StringBuilder.append is amortised O(1).', 'Append a comma before every number except the first.'],
      approaches: [{ title: 'StringBuilder', idea: 'One buffer, appended in place.', code: String.raw`class Solution {
    public String join(int n) {
        StringBuilder sb = new StringBuilder();
        for (int i = 1; i <= n; i++) {
            if (i > 1) sb.append(',');
            sb.append(i);
        }
        return sb.toString();
    }
}`, time: 'O(total length)', space: 'O(total length)' }],
      expected: { time: 'O(n log n)', space: 'O(n log n)' },
    }),
    problem({
      id: 'al-halvings', title: 'Count halvings', difficulty: 'beginner', concepts: ['complexity'],
      statement: 'Return how many times you can replace n by n / 2 (integer division) before it becomes 1. For n = 1 the answer is 0.',
      constraints: ['1 ≤ n ≤ 2³¹ − 1'],
      sig: { name: 'halvings', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [8], expect: 3, sample: true }, { args: [1], expect: 0 }, { args: [9], expect: 3 },
        { args: [1000000], expect: 19 }, { args: [2147483647], expect: 30 },
      ],
      hints: ['This is ⌊log₂ n⌋.', 'Loop while n > 1.', 'n /= 2 and count.'],
      approaches: [{ title: 'Halving loop', idea: 'The loop itself runs O(log n) times.', code: String.raw`class Solution {
    public int halvings(int n) {
        int c = 0;
        while (n > 1) { n /= 2; c++; }
        return c;
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('al-a-1', 'for (i = n; i > 0; i /= 2) for (j = 0; j < n; j++). Complexity?', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 1, 'log n outer passes, n inner each.', 'complexity'),
      choice('al-a-2', 'A loop over a then a separate loop over b:', ['O(a · b)', 'O(a + b)', 'O(max(a, b)²)', 'O(1)'], 1, 'Sequential loops add.', 'complexity'),
      output('al-a-3', 'What does this print?', 'int c = 0;\nfor (int i = 0; i < 5; i++) for (int j = i; j < 5; j++) c++;\nSystem.out.println(c);', '15', '5 + 4 + 3 + 2 + 1.', 'complexity'),
      choice('al-a-4', 'Which call is O(1) on an ArrayList?', ['contains(x)', 'remove(0)', 'get(i)', 'indexOf(x)'], 2, 'Indexing is direct; the others scan or shift.', 'complexity'),
    ],
    problems: ['al-join'],
  },
  takeaways: [
    'Nested loops multiply; sequential loops add.',
    'Halving or doubling loops are O(log n).',
    'Library calls can hide a loop.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §1.4' }],
}

export const recurrences: Topic = {
  id: 'recurrences',
  title: 'Recurrences and the master theorem',
  summary: 'Find the running time of recursive code: write T(n) in terms of smaller T, then solve it with a tree or the master theorem.',
  tagline: 'Time that calls itself',
  hook: { big: 'T(n) = 2T(n/2) + n', small: 'is merge sort, and it solves to n log n.' },
  terms: [
    { term: 'Recurrence', def: 'T(n) written using T of smaller inputs.' },
    { term: 'Recursion tree', def: 'A drawing of the calls with the work done at each level.' },
    { term: 'Master theorem', def: 'A ready answer for T(n) = a·T(n/b) + f(n).' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['analysing-loops'],
  objectives: [
    'Write the recurrence for a recursive method',
    'Solve it with a recursion tree',
    'Apply the master theorem to common cases',
  ],
  concepts: ['complexity', 'recursion'],
  steps: {
    understand: [
      p('A recursive method’s time is: the work it does itself, plus the time of its recursive calls. Merge sort sorts two halves and merges in n steps: T(n) = 2T(n/2) + n.'),
      table(['Recurrence', 'Example', 'Solution'], [
        ['T(n) = T(n − 1) + 1', 'factorial, sum of a list', 'O(n)'],
        ['T(n) = T(n/2) + 1', 'binary search', 'O(log n)'],
        ['T(n) = 2T(n/2) + 1', 'tree traversal', 'O(n)'],
        ['T(n) = 2T(n/2) + n', 'merge sort', 'O(n log n)'],
        ['T(n) = T(n − 1) + n', 'selection sort (recursive)', 'O(n²)'],
        ['T(n) = 2T(n − 1) + 1', 'naive Fibonacci, Hanoi', 'O(2ⁿ)'],
      ]),
      key('Recursion tree', 'Draw levels. Merge sort: level k has 2ᵏ calls of size n/2ᵏ, so each level does n work. There are log n levels: n log n.'),
    ],
    logic: [
      ul([
        'Master theorem for T(n) = a·T(n/b) + nᵈ. Compare a with bᵈ:',
        'a < bᵈ → O(nᵈ) (the top level dominates).',
        'a = bᵈ → O(nᵈ log n) (every level equal).',
        'a > bᵈ → O(n^(log_b a)) (the leaves dominate).',
      ]),
      warn('Not every recurrence fits', 'T(n) = T(n − 1) + n shrinks by subtraction, not division. Sum it directly: n + (n − 1) + … = O(n²).'),
    ],
    java: [
      java('Count the calls', String.raw`public class Main {
    static long calls;
    static int fib(int n) { calls++; return n < 2 ? n : fib(n - 1) + fib(n - 2); }
    static int bs(int lo, int hi) { calls++; return lo >= hi ? lo : bs(lo, (lo + hi) / 2); }

    public static void main(String[] args) {
        for (int n : new int[]{10, 20, 25}) {
            calls = 0; fib(n);
            System.out.println("fib(" + n + "): " + calls + " calls");
        }
        calls = 0; bs(0, 1 << 20);
        System.out.println("halving 2^20: " + calls + " calls");
    }
}`, 'fib(10): 177 calls\nfib(20): 21891 calls\nfib(25): 242785 calls\nhalving 2^20: 22 calls'),
    ],
    dryrun: [
      trace(['Level', 'Calls', 'Size each', 'Work at level'], [['0', '1', 'n', 'n'], ['1', '2', 'n/2', 'n'], ['2', '4', 'n/4', 'n'], ['…', '…', '…', 'n'], ['log n', 'n', '1', 'n']], 'T(n) = 2T(n/2) + n: log n levels × n'),
      q(choice('rc-dry-1', 'T(n) = 4T(n/2) + n. By the master theorem (a = 4, b = 2, d = 1):', ['O(n)', 'O(n log n)', 'O(n²)', 'O(n³)'], 2, 'a = 4 > 2¹, so O(n^(log₂4)) = O(n²).', 'complexity')),
    ],
    complexity: [p('Space for recursion is the deepest chain of calls: O(log n) for halving recursion, O(n) for T(n − 1) recursion, regardless of the total number of calls.')],
    practise: [
      q(choice('rc-p-1', 'Binary search’s recurrence is…', ['T(n) = 2T(n/2) + 1', 'T(n) = T(n/2) + 1', 'T(n) = T(n − 1) + 1', 'T(n) = T(n/2) + n'], 1, 'One half, constant work.', 'complexity')),
      q(choice('rc-p-2', 'T(n) = 2T(n/2) + n² solves to…', ['O(n log n)', 'O(n²)', 'O(n² log n)', 'O(2ⁿ)'], 1, 'a = 2 < 2² = 4: the top level dominates.', 'complexity')),
    ],
  },
  mistakes: [
    'Counting only the work in one call and forgetting the calls it makes.',
    'Using the master theorem on T(n − 1) recurrences.',
    'Confusing total calls (time) with recursion depth (space).',
  ],
  interview: [{ q: 'Why is naive recursive Fibonacci exponential?', a: 'Each call makes two more, re-solving the same subproblems; the call tree has about φⁿ nodes.' }],
  problems: [
    problem({
      id: 'rc-fast-sum', title: 'Sum by halves', difficulty: 'easy', concepts: ['recursion', 'complexity'],
      statement: 'Return the sum of a using recursion that splits the range in half: sum(lo, hi) = sum(lo, mid) + sum(mid + 1, hi). (Its recurrence is T(n) = 2T(n/2) + 1: O(n) time, O(log n) depth.)',
      constraints: ['0 ≤ a.length ≤ 10⁵'],
      sig: { name: 'sum', params: [['a', 'int[]']], returns: 'long' },
      tests: [
        { args: [[1, 2, 3, 4]], expect: 10, sample: true }, { args: [[]], expect: 0 }, { args: [[5]], expect: 5 },
        { args: [[-1, -2, 3]], expect: 0 }, { args: [Array(5000).fill(1000)], expect: 5000000 },
      ],
      hints: ['Base cases: empty range → 0, one element → a[lo].', 'mid = (lo + hi) / 2.', 'Halving keeps the depth at log n, so no stack overflow at 10⁵.'],
      approaches: [{ title: 'Divide and conquer', idea: 'Two halves, add the results.', code: String.raw`class Solution {
    public long sum(int[] a) {
        return a.length == 0 ? 0 : go(a, 0, a.length - 1);
    }

    private long go(int[] a, int lo, int hi) {
        if (lo == hi) return a[lo];
        int mid = (lo + hi) / 2;
        return go(a, lo, mid) + go(a, mid + 1, hi);
    }
}`, time: 'O(n)', space: 'O(log n)' }],
      expected: { time: 'O(n)', space: 'O(log n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('rc-a-1', 'Merge sort: T(n) = 2T(n/2) + n. Solution?', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 1, 'n work on each of log n levels.', 'complexity'),
      choice('rc-a-2', 'T(n) = T(n − 1) + 1 is…', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'n calls, constant work each.', 'complexity'),
      choice('rc-a-3', 'T(n) = 8T(n/2) + n² (a = 8, b = 2, d = 2) solves to…', ['O(n²)', 'O(n² log n)', 'O(n³)', 'O(n⁸)'], 2, '8 > 2² = 4, so n^(log₂ 8) = n³.', 'complexity'),
      choice('rc-a-4', 'The space used by recursive binary search is…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 1, 'The deepest call chain has log n frames.', 'recursion'),
    ],
    problems: ['rc-fast-sum'],
  },
  takeaways: [
    'Recursive time = own work + time of the calls.',
    'Recursion trees: work per level × number of levels.',
    'Master theorem: compare a with bᵈ.',
    'Recursion space = maximum depth.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., Ch. 4' }],
}

export const spaceAmortised: Topic = {
  id: 'space-amortised',
  title: 'Space and amortised cost',
  summary: 'Count memory like time, and see why ArrayList.add is O(1) on average even though it sometimes copies everything.',
  tagline: 'Pay a little, often',
  hook: { big: '2× growth', small: 'means n adds cost under 3n copies in total.' },
  terms: [
    { term: 'Auxiliary space', def: 'Extra memory an algorithm uses beyond its input.' },
    { term: 'In place', def: 'Uses O(1) extra space (sometimes O(log n) is allowed).' },
    { term: 'Amortised', def: 'The average cost per operation over a whole sequence, worst case.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['analysing-loops'],
  objectives: [
    'Give the extra space of an algorithm in Big-O',
    'Explain amortised O(1) for a doubling array',
    'Tell amortised from average-case',
  ],
  concepts: ['complexity', 'amortised'],
  steps: {
    understand: [
      p('Space counts the memory you allocate: a new array of n ints is O(n); a few variables are O(1); recursion depth d costs O(d) stack frames. The input itself usually isn’t counted.'),
      key('Amortised O(1)', 'An ArrayList doubles its array when full. Most adds are O(1); the occasional add copies everything. Over n adds the copies total 1 + 2 + 4 + … < 2n, so each add costs O(1) on average, guaranteed.'),
    ],
    logic: [
      ul([
        'Amortised is a worst-case guarantee for the whole sequence, not luck with inputs.',
        'Average case depends on random inputs (e.g. quick sort’s pivots).',
        'Growing by a constant (+10) instead of a factor (×2) makes n adds O(n²).',
        'Time and space trade: a HashSet spends O(n) memory to make lookups O(1).',
      ]),
      tip('Presize', 'new ArrayList<>(n) or new StringBuilder(n) skips the regrowth when you know the size.'),
    ],
    java: [
      java('Counting copies in a doubling array', String.raw`public class Main {
    public static void main(String[] args) {
        int[] arr = new int[1];
        int size = 0;
        long copies = 0;
        int n = 1000;
        for (int x = 0; x < n; x++) {
            if (size == arr.length) {
                int[] bigger = new int[arr.length * 2];
                for (int i = 0; i < size; i++) bigger[i] = arr[i];
                copies += size;
                arr = bigger;
            }
            arr[size++] = x;
        }
        System.out.println("adds: " + n + ", copies: " + copies + ", capacity: " + arr.length);
    }
}`, 'adds: 1000, copies: 1023, capacity: 1024'),
    ],
    dryrun: [
      trace(['add #', 'capacity before', 'copies this add', 'total copies'], [['1', '1', '0', '0'], ['2', '1', '1', '1'], ['3', '2', '2', '3'], ['4', '4', '0', '3'], ['5', '4', '4', '7'], ['9', '8', '8', '15']]),
      q(choice('sa-dry-1', 'If the array grew by +1 each time instead of ×2, n adds would cost…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'], 2, '1 + 2 + 3 + … + n copies.', 'amortised')),
    ],
    complexity: [table(['Algorithm', 'Extra space'], [['Reverse an array with two pointers', 'O(1)'], ['Copy into a new array', 'O(n)'], ['HashSet of seen values', 'O(n)'], ['Recursive binary search', 'O(log n)'], ['Merge sort', 'O(n)']])],
    practise: [
      q(choice('sa-p-1', 'Amortised O(1) per operation means…', ['every operation is O(1)', 'n operations cost O(n) in total, worst case', 'it’s usually fast with random input', 'it uses O(1) memory'], 1, 'A guarantee about the total.', 'amortised')),
      q(choice('sa-p-2', 'Extra space of: int[] b = a.clone(); then sort b.', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'The clone is n ints.', 'complexity')),
    ],
  },
  mistakes: [
    'Forgetting recursion depth when counting space.',
    'Thinking one slow add makes ArrayList.add O(n).',
    'Confusing amortised (guaranteed) with average-case (depends on input).',
  ],
  interview: [{ q: 'Why does ArrayList double instead of adding a fixed amount?', a: 'Doubling makes total copying O(n) for n adds (amortised O(1)); a fixed step makes it O(n²).' }],
  problems: [
    problem({
      id: 'sa-reverse-inplace', title: 'Reverse in O(1) space', difficulty: 'beginner', concepts: ['complexity'],
      statement: 'Reverse a in place, using O(1) extra space.',
      constraints: ['0 ≤ a.length ≤ 10⁵'],
      sig: { name: 'reverse', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: [
        { args: [[1, 2, 3]], expect: [3, 2, 1], sample: true }, { args: [[]], expect: [] }, { args: [[1]], expect: [1] },
        { args: [[1, 2]], expect: [2, 1] }, { args: [[4, 3, 2, 1, 0]], expect: [0, 1, 2, 3, 4] },
      ],
      hints: ['No new array allowed.', 'Swap the ends and move inwards.', 'Two indices i = 0, j = n − 1 while i < j.'],
      approaches: [{ title: 'Two pointers', idea: 'Swap a[i] and a[j], move both inwards.', code: String.raw`class Solution {
    public void reverse(int[] a) {
        for (int i = 0, j = a.length - 1; i < j; i++, j--) {
            int t = a[i]; a[i] = a[j]; a[j] = t;
        }
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'sa-copies', title: 'Copies made by a doubling array', difficulty: 'easy', concepts: ['amortised'],
      statement: 'An array starts with capacity 1 and doubles whenever it is full before an add, copying every element. Return the total number of element copies after n adds.',
      constraints: ['0 ≤ n ≤ 10⁹'],
      sig: { name: 'copies', params: [['n', 'int']], returns: 'long' },
      tests: [
        { args: [5], expect: 7, sample: true }, { args: [0], expect: 0 }, { args: [1], expect: 0 },
        { args: [1000], expect: 1023 }, { args: [1000000000], expect: 1073741823 },
      ],
      hints: ['Simulating 10⁹ adds one by one is slow; simulate only the growths.', 'A growth happens when size reaches 1, 2, 4, 8, … and copies that many.', 'Sum the powers of two that are less than n.'],
      approaches: [{ title: 'Sum the growths', idea: 'Copies = 1 + 2 + 4 + … for each power below n.', code: String.raw`class Solution {
    public long copies(int n) {
        long total = 0;
        for (long cap = 1; cap < n; cap *= 2) total += cap;
        return total;
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sa-a-1', 'Extra space of a recursive method with depth n and no arrays:', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'n stack frames at the deepest point.', 'complexity'),
      choice('sa-a-2', 'Total copies for n adds to a doubling array is below…', ['n', '2n', 'n log n', 'n²'], 1, '1 + 2 + … + n/2 + n < 2n.', 'amortised'),
      choice('sa-a-3', '“In place” usually means extra space of…', ['O(n)', 'O(1)', 'O(n log n)', 'none at all, not even variables'], 1, 'A few variables are fine.', 'complexity'),
      choice('sa-a-4', 'Which trades memory for speed?', ['Using a HashSet to avoid rescanning', 'Bubble sort', 'Reversing in place', 'Linear search'], 0, 'O(n) memory buys O(1) lookups.', 'complexity'),
    ],
    problems: ['sa-copies'],
  },
  takeaways: [
    'Space counts allocations and recursion depth.',
    'Doubling arrays give amortised O(1) appends.',
    'Amortised is a guarantee over a sequence.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., Ch. 16 (Amortized Analysis)' }],
}

export const constraintsTopic: Topic = {
  id: 'constraints',
  title: 'From constraints to complexity',
  summary: 'Read the input limits and know which complexity, and so which kind of algorithm, the problem expects.',
  tagline: 'The limits tell you the algorithm',
  hook: { big: 'n ≤ 10⁵', small: 'means O(n log n) or better. You know that before reading the rest.' },
  terms: [
    { term: 'Constraints', def: 'The stated limits on input sizes and values.' },
    { term: 'Time limit', def: 'Usually 1–2 seconds: about 10⁸ simple steps in Java.' },
  ],
  minutes: 15,
  difficulty: 'beginner',
  prerequisites: ['big-o'],
  objectives: [
    'Map n to the largest complexity that fits',
    'Spot when values need long',
    'Use constraints to guess the technique',
  ],
  concepts: ['complexity'],
  steps: {
    understand: [
      table(['n up to', 'Fits', 'Typical technique'], [
        ['10–12', 'O(n!)', 'all permutations'],
        ['20–25', 'O(2ⁿ)', 'all subsets, bitmask DP'],
        ['100–500', 'O(n³)', 'triple loops, Floyd-Warshall, interval DP'],
        ['10³–5·10³', 'O(n²)', 'all pairs, 2-D DP'],
        ['10⁵–10⁶', 'O(n log n)', 'sorting, heaps, binary search'],
        ['10⁷–10⁸', 'O(n)', 'one pass, two pointers, prefix sums'],
        ['10⁹ and more', 'O(log n) or O(1)', 'binary search on the answer, math'],
      ]),
      key('Values matter too', 'If values reach 10⁹ and you add them, use long. If values are small (≤ 10⁶) you can index an array by value instead of using a HashMap.'),
    ],
    logic: [
      ul([
        'Plug n into your complexity: is it under ~10⁸?',
        'Several test cases? Multiply by their count (or use the stated sum of n).',
        'Values ≤ 26 or ≤ 1000: counting arrays work.',
        'A grid of r × c: n is r · c.',
      ]),
      warn('Don’t over-optimise', 'If n ≤ 1000, a clean O(n²) solution is the right answer. Save the clever one for when you need it.'),
    ],
    java: [
      java('Estimate before you code', String.raw`public class Main {
    static String fits(long n) {
        if (n <= 11) return "n! ok";
        if (n <= 25) return "2^n ok";
        if (n <= 500) return "n^3 ok";
        if (n <= 5000) return "n^2 ok";
        if (n <= 1_000_000) return "n log n ok";
        if (n <= 100_000_000) return "n ok";
        return "need log n";
    }

    public static void main(String[] args) {
        for (long n : new long[]{10, 20, 300, 2000, 200000, 50000000, 1000000000L}) {
            System.out.println(n + " -> " + fits(n));
        }
    }
}`, '10 -> n! ok\n20 -> 2^n ok\n300 -> n^3 ok\n2000 -> n^2 ok\n200000 -> n log n ok\n50000000 -> n ok\n1000000000 -> need log n'),
    ],
    dryrun: [
      trace(['Constraint', 'Steps for O(n²)', 'Verdict'], [['n = 1000', '10⁶', 'fine'], ['n = 10⁴', '10⁸', 'borderline'], ['n = 10⁵', '10¹⁰', 'too slow: need n log n']]),
      q(choice('cs-dry-1', 'n ≤ 20 and you must pick a subset. The intended solution is probably…', ['O(n)', 'O(n log n)', 'O(2ⁿ · n)', 'impossible'], 2, '2²⁰ · 20 ≈ 2 · 10⁷: fine.', 'complexity')),
    ],
    complexity: [p('Constraints give an upper bound on the complexity you need; the simplest algorithm under that bound is usually the intended one.')],
    practise: [
      q(choice('cs-p-1', 'n ≤ 2 · 10⁵. Which is too slow?', ['O(n)', 'O(n log n)', 'O(n √n)', 'O(n²)'], 3, '4 · 10¹⁰ steps.', 'complexity')),
      q(choice('cs-p-2', 'n up to 10¹⁸ (one number). You need…', ['O(n)', 'O(√n)', 'O(log n)', 'O(n log n)'], 2, 'Even √n is 10⁹ steps; log n is 60.', 'complexity')),
    ],
  },
  mistakes: [
    'Ignoring the constraints and coding the first idea.',
    'Summing values up to 10⁹ in an int.',
    'Forgetting the number of test cases multiplies the work.',
  ],
  interview: [{ q: 'The interviewer gives no limits. What do you do?', a: 'Ask how large the input can be; the answer tells you which complexity they expect.' }],
  problems: [
    problem({
      id: 'cs-sum-range', title: 'Sum 1..n for huge n', difficulty: 'beginner', concepts: ['complexity'],
      statement: 'Return 1 + 2 + … + n. n can be 10⁹, so a loop is too slow if this is called often: use O(1).',
      constraints: ['0 ≤ n ≤ 10⁹'],
      sig: { name: 'sumTo', params: [['n', 'int']], returns: 'long' },
      tests: [
        { args: [4], expect: 10, sample: true }, { args: [0], expect: 0 }, { args: [1], expect: 1 },
        { args: [100], expect: 5050 }, { args: [1000000000], expect: 500000000500000000 },
      ],
      hints: ['There’s a formula.', 'n(n + 1)/2.', 'Compute it in long to avoid overflow.'],
      approaches: [{ title: 'Formula', idea: 'Gauss: n(n + 1)/2.', code: String.raw`class Solution {
    public long sumTo(int n) {
        return (long) n * (n + 1) / 2;
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
    problem({
      id: 'cs-has-duplicate', title: 'Any duplicate? (n up to 10⁵)', difficulty: 'easy', concepts: ['complexity'],
      statement: 'Return true if any value appears twice. n is up to 10⁵, so O(n²) won’t do.',
      constraints: ['0 ≤ n ≤ 10⁵', '−10⁹ ≤ a[i] ≤ 10⁹'],
      sig: { name: 'hasDuplicate', params: [['a', 'int[]']], returns: 'boolean' },
      tests: [
        { args: [[1, 2, 3, 1]], expect: true, sample: true }, { args: [[1, 2, 3]], expect: false }, { args: [[]], expect: false },
        { args: [[-1000000000, 1000000000]], expect: false }, { args: [Array.from({ length: 5000 }, (_, i) => i)], expect: false, note: 'large, all distinct' },
      ],
      hints: ['n log n or n is needed.', 'Sorting puts duplicates side by side.', 'Or: a HashSet whose add returns false on a repeat.'],
      approaches: [
        { title: 'Sort', idea: 'After sorting, compare neighbours.', code: String.raw`import java.util.*;

class Solution {
    public boolean hasDuplicate(int[] a) {
        int[] b = a.clone();
        Arrays.sort(b);
        for (int i = 1; i < b.length; i++) if (b[i] == b[i - 1]) return true;
        return false;
    }
}`, time: 'O(n log n)', space: 'O(n)' },
        { title: 'HashSet', idea: 'add returns false for a value already present.', code: String.raw`import java.util.*;

class Solution {
    public boolean hasDuplicate(int[] a) {
        Set<Integer> seen = new HashSet<>();
        for (int x : a) if (!seen.add(x)) return true;
        return false;
    }
}`, time: 'O(n)', space: 'O(n)' },
      ],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('cs-a-1', 'n ≤ 500. Largest complexity that comfortably fits?', ['O(n²)', 'O(n³)', 'O(2ⁿ)', 'O(n!)'], 1, '500³ ≈ 1.25 · 10⁸.', 'complexity'),
      choice('cs-a-2', 'n ≤ 10⁶. Which fits?', ['O(n²)', 'O(n log n)', 'O(n² log n)', 'O(2ⁿ)'], 1, '2 · 10⁷ steps.', 'complexity'),
      choice('cs-a-3', 'Values up to 10⁹, n up to 10⁵, and you sum them. Use…', ['int', 'long', 'short', 'double'], 1, 'The sum can reach 10¹⁴.', 'complexity'),
      choice('cs-a-4', 'n ≤ 12 suggests…', ['binary search', 'trying all permutations', 'a heap', 'prefix sums'], 1, '12! ≈ 4.8 · 10⁸, borderline but intended.', 'complexity'),
    ],
    problems: ['cs-has-duplicate'],
  },
  takeaways: [
    'About 10⁸ simple steps per second.',
    'n ≤ 20 → 2ⁿ; n ≤ 5000 → n²; n ≤ 10⁶ → n log n; bigger → n or log n.',
    'Check value limits for overflow.',
  ],
  sources: [{ title: 'Halim & Halim, Competitive Programming 3, §1.2.3' }],
}

export const COMPLEXITY = [bigO, analysingLoops, recurrences, spaceAmortised, constraintsTopic]
