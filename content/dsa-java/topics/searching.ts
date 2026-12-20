import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, viz, warn } from '../kit'

export const linearSearch: Topic = {
  id: 'linear-search',
  title: 'Linear search',
  summary: 'Check every element in turn: the only option for unsorted data, and the baseline binary search beats.',
  tagline: 'Look at each one',
  hook: { big: 'n checks', small: 'in the worst case, but it works on anything.' },
  terms: [
    { term: 'Linear search', def: 'Scan from the start until you find the target or run out.' },
    { term: 'Sentinel', def: 'A value meaning “not found”, usually −1.' },
  ],
  minutes: 15,
  difficulty: 'beginner',
  prerequisites: ['arrays-basics'],
  objectives: [
    'Write linear search returning the first index or −1',
    'Adapt it: last occurrence, count, min/max, a condition',
    'Know when linear search is the right choice',
  ],
  concepts: ['searching'],
  steps: {
    understand: [
      p('Linear search compares the target with a[0], a[1], … and stops at the first match. It needs no order, works on lists, strings and streams, and is often the fastest choice for small arrays.'),
      viz('linear-search', { array: [7, 3, 9, 4, 1, 8], target: 4 }, 'Each step checks one cell until it finds 4.'),
      key('When to use it', 'Unsorted data searched once or twice. If you search the same data many times, sort it once (then binary search) or build a HashSet.'),
    ],
    logic: [
      ul([
        'for i in 0..n−1: if a[i] == target return i; after the loop return −1.',
        'Last occurrence: scan from the end, or keep updating the answer.',
        'Searching for a condition (first negative, first word longer than 5) is the same loop.',
      ]),
      warn('Return inside the loop', 'Returning −1 in an else branch stops after the first element. Return −1 only after the loop ends.'),
    ],
    java: [
      java('First, last and count', String.raw`public class Main {
    static int first(int[] a, int t) {
        for (int i = 0; i < a.length; i++) if (a[i] == t) return i;
        return -1;
    }

    static int last(int[] a, int t) {
        for (int i = a.length - 1; i >= 0; i--) if (a[i] == t) return i;
        return -1;
    }

    public static void main(String[] args) {
        int[] a = {4, 2, 7, 2, 9};
        System.out.println(first(a, 2) + " " + last(a, 2) + " " + first(a, 5));
        int count = 0;
        for (int x : a) if (x == 2) count++;
        System.out.println(count);
    }
}`, '1 3 -1\n2'),
    ],
    dryrun: [
      trace(['i', 'a[i]', 'equals 9?'], [['0', '4', 'no'], ['1', '2', 'no'], ['2', '7', 'no'], ['3', '2', 'no'], ['4', '9', 'yes → return 4']], 'first([4, 2, 7, 2, 9], 9)'),
      q(output('ls-dry-1', 'What does this print?', 'int[] a = {5, 6, 7};\nint r = -1;\nfor (int i = 0; i < a.length; i++) if (a[i] > 5) { r = i; break; }\nSystem.out.println(r);', '1', 'The first element greater than 5 is 6, at index 1.', 'searching')),
    ],
    complexity: [table(['Case', 'Comparisons'], [['Best (first element)', '1: O(1)'], ['Worst (last or missing)', 'n: O(n)'], ['Average (present, random position)', 'about n/2: O(n)']], 'Extra space O(1).')],
    practise: [
      q(choice('ls-p-1', 'Linear search on a sorted array of 10⁶ elements, target missing: how many comparisons?', ['20', '1000', '10⁶', '1'], 2, 'It doesn’t use the order (unless you stop early once a[i] > target).', 'searching')),
      q(choice('ls-p-2', 'You’ll search the same unsorted array 10⁵ times. Best plan?', ['Linear search each time', 'Build a HashSet (or sort) once', 'Reverse it', 'Use recursion'], 1, 'Pay O(n) or O(n log n) once, then fast lookups.', 'searching')),
    ],
  },
  mistakes: [
    'Returning −1 inside the loop.',
    'Using linear search inside another loop over the same data (O(n²)).',
    'Comparing strings with == in the search.',
  ],
  interview: [{ q: 'When is linear search better than binary search?', a: 'Unsorted data searched once, very small arrays, or linked lists, where sorting or random access isn’t available or worth it.' }],
  problems: [
    problem({
      id: 'ls-last', title: 'Last occurrence', difficulty: 'beginner', concepts: ['searching'],
      statement: 'Return the index of the last occurrence of target in a, or −1.',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'lastIndex', params: [['a', 'int[]'], ['target', 'int']], returns: 'int' },
      tests: [
        { args: [[4, 2, 7, 2, 9], 2], expect: 3, sample: true }, { args: [[], 1], expect: -1 }, { args: [[1, 2, 3], 4], expect: -1 },
        { args: [[5], 5], expect: 0 }, { args: [[8, 8, 8], 8], expect: 2 },
      ],
      hints: ['Where should the scan start?', 'Scanning from the end, the first match is the last occurrence.', 'Return −1 after the loop.'],
      approaches: [{ title: 'Scan backwards', idea: 'First match from the right.', code: String.raw`class Solution {
    public int lastIndex(int[] a, int target) {
        for (int i = a.length - 1; i >= 0; i--) if (a[i] == target) return i;
        return -1;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'ls-first-long', title: 'First long word', difficulty: 'beginner', concepts: ['searching'],
      statement: 'Return the first word with more than k characters, or "" if there is none.',
      constraints: ['0 ≤ words.length ≤ 10⁴'],
      sig: { name: 'firstLong', params: [['words', 'String[]'], ['k', 'int']], returns: 'String' },
      tests: [
        { args: [['hi', 'there', 'friend'], 4], expect: 'there', sample: true }, { args: [[], 1], expect: '' }, { args: [['a', 'bb'], 2], expect: '' },
        { args: [['abc'], 0], expect: 'abc' }, { args: [['tiny', 'small', 'enormous'], 5], expect: 'enormous' },
      ],
      hints: ['Linear search works for a condition, not just equality.', 'Check w.length() > k.', 'Return "" after the loop.'],
      approaches: [{ title: 'Search by condition', idea: 'Same loop, different test.', code: String.raw`class Solution {
    public String firstLong(String[] words, int k) {
        for (String w : words) if (w.length() > k) return w;
        return "";
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ls-a-1', 'Worst-case time of linear search:', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'The target may be last or missing.', 'searching'),
      choice('ls-a-2', 'Does linear search need sorted input?', ['Yes', 'No'], 1, 'It checks every element anyway.', 'searching'),
      output('ls-a-3', 'This search has a bug. What does it print?', 'int[] a = {3, 8, 5};\nint r = -2;\nfor (int i = 0; i < a.length; i++) { if (a[i] == 5) { r = i; break; } else { r = -1; break; } }\nSystem.out.println(r);', '-1', 'The else branch stops after checking only a[0].', 'searching'),
      choice('ls-a-4', 'Average comparisons to find a present element at a random position:', ['1', 'about n/2', 'n²', 'log n'], 1, 'Halfway on average, which is still O(n).', 'searching'),
    ],
    problems: ['ls-last'],
  },
  takeaways: [
    'Linear search works on anything, in O(n).',
    'Return −1 only after the loop.',
    'Searching repeatedly? Sort once or use a HashSet.',
  ],
  sources: [{ title: 'Knuth, The Art of Computer Programming Vol. 3, §6.1' }],
}

export const bsRotated: Topic = {
  id: 'bs-rotated',
  title: 'Rotated arrays and peaks',
  summary: 'Binary search without a fully sorted array: one half is always sorted in a rotated array, and a slope always leads to a peak.',
  tagline: 'Half is always in order',
  hook: { big: 'O(log n)', small: 'even after the sorted array has been rotated.' },
  terms: [
    { term: 'Rotated sorted array', def: 'A sorted array cut once and swapped: [4, 5, 6, 7, 0, 1, 2].' },
    { term: 'Peak', def: 'An element greater than its neighbours.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['binary-search'],
  objectives: [
    'Search a rotated sorted array in O(log n)',
    'Find the minimum (the rotation point)',
    'Find a peak by following the slope',
  ],
  concepts: ['binary-search'],
  steps: {
    understand: [
      p('Binary search only needs a rule that throws away half. In a rotated sorted array, split at mid: at least one side, lo..mid or mid..hi, is sorted. If the target lies within the sorted side’s range, search there; otherwise search the other side.'),
      key('Minimum', 'Compare a[mid] with a[hi]. If a[mid] > a[hi], the drop (and the minimum) is to the right of mid; otherwise it’s at mid or to the left.'),
      key('Peak', 'If a[mid] < a[mid + 1], you’re on an uphill: a peak lies to the right. Otherwise one lies at mid or to the left.'),
    ],
    logic: [
      ul([
        'Search: if a[lo] ≤ a[mid], the left half is sorted: target in [a[lo], a[mid]) → hi = mid − 1, else lo = mid + 1.',
        'Otherwise the right half is sorted: target in (a[mid], a[hi]] → lo = mid + 1, else hi = mid − 1.',
        'Minimum and peak use lo < hi with hi = mid (not mid − 1), ending at lo == hi.',
      ]),
      warn('Duplicates', 'With repeated values (e.g. [1, 1, 1, 0, 1]) you can’t tell which half is sorted; worst case becomes O(n).'),
    ],
    java: [
      java('Search, minimum and peak', String.raw`public class Main {
    static int search(int[] a, int t) {
        int lo = 0, hi = a.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == t) return mid;
            if (a[lo] <= a[mid]) {
                if (a[lo] <= t && t < a[mid]) hi = mid - 1; else lo = mid + 1;
            } else {
                if (a[mid] < t && t <= a[hi]) lo = mid + 1; else hi = mid - 1;
            }
        }
        return -1;
    }

    static int minIndex(int[] a) {
        int lo = 0, hi = a.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] > a[hi]) lo = mid + 1; else hi = mid;
        }
        return lo;
    }

    static int peak(int[] a) {
        int lo = 0, hi = a.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] < a[mid + 1]) lo = mid + 1; else hi = mid;
        }
        return lo;
    }

    public static void main(String[] args) {
        int[] r = {4, 5, 6, 7, 0, 1, 2};
        System.out.println(search(r, 0) + " " + search(r, 3) + " " + minIndex(r));
        System.out.println(peak(new int[]{1, 3, 5, 4, 2}));
    }
}`, '4 -1 4\n2'),
    ],
    dryrun: [
      trace(['lo', 'hi', 'mid', 'a[mid]', 'Sorted half', 'Target 0 there?', 'Move'], [['0', '6', '3', '7', 'left [4..7]', 'no', 'lo = 4'], ['4', '6', '5', '1', 'left [0..1]', 'yes', 'hi = 4'], ['4', '4', '4', '0', '–', 'found', 'return 4']], 'search([4, 5, 6, 7, 0, 1, 2], 0)'),
      q(choice('br-dry-1', 'minIndex on [3, 4, 5, 1, 2]: first mid = 2 (a[mid] = 5), a[hi] = 2. Next?', ['hi = 2', 'lo = 3', 'return 2', 'lo = 2'], 1, '5 > 2, so the drop is to the right of mid.', 'binary-search')),
    ],
    complexity: [p('Each step halves the range: O(log n) time, O(1) space, for distinct values.')],
    practise: [
      q(choice('br-p-1', 'In a rotated sorted array (distinct values), at any mid…', ['both halves are sorted', 'at least one half is sorted', 'neither half is sorted', 'mid is the minimum'], 1, 'The single cut lies in at most one half.', 'binary-search')),
      q(choice('br-p-2', 'Peak search: a[mid] < a[mid + 1]. Where must a peak be?', ['left of mid', 'right of mid', 'at mid', 'anywhere'], 1, 'Walk uphill; the array ends eventually, so a peak exists there.', 'binary-search')),
    ],
  },
  mistakes: [
    'Comparing with a[lo] for the minimum (a[hi] is what works).',
    'Using hi = mid − 1 in minimum/peak searches and skipping the answer.',
    'Forgetting the ≤ in a[lo] ≤ a[mid] when lo == mid.',
  ],
  interview: [{ q: 'How many times was a sorted array rotated?', a: 'The index of its minimum element, found by binary search against a[hi].' }],
  problems: [
    problem({
      id: 'br-search', title: 'Search a rotated array', difficulty: 'medium', concepts: ['binary-search'],
      statement: 'a is a sorted array of distinct values rotated at an unknown point. Return the index of target or −1, in O(log n).',
      constraints: ['1 ≤ n ≤ 5000', 'distinct values'],
      sig: { name: 'search', params: [['a', 'int[]'], ['target', 'int']], returns: 'int' },
      tests: [
        { args: [[4, 5, 6, 7, 0, 1, 2], 0], expect: 4, sample: true }, { args: [[4, 5, 6, 7, 0, 1, 2], 3], expect: -1 }, { args: [[1], 0], expect: -1 },
        { args: [[1, 3], 3], expect: 1 }, { args: [[5, 1, 3], 5], expect: 0 },
      ],
      hints: ['One half around mid is always sorted.', 'Check whether the target lies inside the sorted half’s range.', 'If a[lo] ≤ a[mid] the left half is sorted; else the right half is.'],
      approaches: [{ title: 'Pick the sorted half', idea: 'Decide by the half you can reason about.', code: String.raw`class Solution {
    public int search(int[] a, int target) {
        int lo = 0, hi = a.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == target) return mid;
            if (a[lo] <= a[mid]) {
                if (a[lo] <= target && target < a[mid]) hi = mid - 1; else lo = mid + 1;
            } else {
                if (a[mid] < target && target <= a[hi]) lo = mid + 1; else hi = mid - 1;
            }
        }
        return -1;
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'br-min', title: 'Minimum of a rotated array', difficulty: 'medium', concepts: ['binary-search'],
      statement: 'Return the smallest value in a rotated sorted array of distinct values, in O(log n).',
      constraints: ['1 ≤ n ≤ 5000'],
      sig: { name: 'findMin', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 4, 5, 1, 2]], expect: 1, sample: true }, { args: [[4, 5, 6, 7, 0, 1, 2]], expect: 0 }, { args: [[11, 13, 15, 17]], expect: 11, note: 'not rotated' },
        { args: [[2, 1]], expect: 1 }, { args: [[7]], expect: 7 },
      ],
      hints: ['Compare a[mid] with a[hi].', 'a[mid] > a[hi] means the drop is right of mid.', 'Otherwise hi = mid; stop when lo == hi.'],
      approaches: [{ title: 'Binary search against a[hi]', idea: 'Shrink toward the drop.', code: String.raw`class Solution {
    public int findMin(int[] a) {
        int lo = 0, hi = a.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] > a[hi]) lo = mid + 1; else hi = mid;
        }
        return a[lo];
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'br-peak', title: 'Find a peak', difficulty: 'medium', concepts: ['binary-search'],
      statement: 'a[i] ≠ a[i + 1] for all i; imagine a[−1] = a[n] = −∞. Return the index of a peak (greater than both neighbours). If there are several, return the one this rule finds: binary search moving towards a[mid + 1] whenever a[mid] < a[mid + 1].',
      constraints: ['1 ≤ n ≤ 1000'],
      sig: { name: 'peak', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3, 1]], expect: 2, sample: true }, { args: [[1, 2, 1, 3, 5, 6, 4]], expect: 5, sample: true }, { args: [[5]], expect: 0 },
        { args: [[2, 1]], expect: 0 }, { args: [[1, 2]], expect: 1 },
      ],
      hints: ['Look at the slope at mid.', 'Uphill to the right → lo = mid + 1.', 'Otherwise hi = mid; end when lo == hi.'],
      approaches: [{ title: 'Follow the slope', idea: 'Moving uphill always reaches a peak.', code: String.raw`class Solution {
    public int peak(int[] a) {
        int lo = 0, hi = a.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] < a[mid + 1]) lo = mid + 1; else hi = mid;
        }
        return lo;
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('br-a-1', 'For the minimum of a rotated array, compare a[mid] with…', ['a[lo]', 'a[hi]', 'a[0]', 'the target'], 1, 'a[hi] tells you which side the drop is on.', 'binary-search'),
      choice('br-a-2', 'Searching a rotated array with many duplicates is worst-case…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 2, 'a[lo] = a[mid] = a[hi] hides which half is sorted.', 'binary-search'),
      output('br-a-3', 'What does this print?', 'int[] a = {6, 7, 1, 2, 3, 4, 5};\nint lo = 0, hi = a.length - 1;\nwhile (lo < hi) { int mid = (lo + hi) / 2; if (a[mid] > a[hi]) lo = mid + 1; else hi = mid; }\nSystem.out.println(lo);', '2', 'The minimum 1 sits at index 2.', 'binary-search'),
      choice('br-a-4', 'Why does the peak search always end on a peak?', ['Luck', 'It keeps a range that always contains a peak, uphill side first', 'It checks every element', 'Arrays are sorted'], 1, 'The invariant guarantees it.', 'binary-search'),
    ],
    problems: ['br-search'],
  },
  takeaways: [
    'Binary search needs a half-discarding rule, not full sortedness.',
    'Rotated: one half is always sorted; minimum compares with a[hi].',
    'Peaks: follow the uphill side.',
  ],
  sources: [{ title: 'LeetCode 33 / 153 / 162 (classic problems)', url: 'https://leetcode.com/problems/search-in-rotated-sorted-array/' }],
}

export const bsAnswer: Topic = {
  id: 'bs-answer',
  title: 'Binary search on the answer',
  summary: 'When “can it be done with x?” flips from no to yes as x grows, binary search x itself.',
  tagline: 'Guess, check, halve',
  hook: { big: '10⁹ → 30', small: 'guesses to pin down an answer anywhere up to a billion.' },
  terms: [
    { term: 'Monotonic predicate', def: 'feasible(x) is false up to some point, then true forever (or the reverse).' },
    { term: 'Answer space', def: 'The range of possible answers you search, not the array.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['binary-search'],
  objectives: [
    'Recognise “minimise the maximum” and “smallest x that works” problems',
    'Write a feasibility check and binary search over its answer',
    'Pick correct low and high bounds',
  ],
  concepts: ['binary-search'],
  steps: {
    understand: [
      p('Some problems ask for the smallest x that works, where checking a given x is easy. If x works then every bigger x works too, so binary search on x: test the middle, keep the half that still contains the boundary.'),
      table(['Problem', 'x', 'feasible(x)'], [
        ['Eat all piles within h hours', 'eating speed', 'total hours at speed x ≤ h'],
        ['Split array into ≤ k parts', 'largest part sum allowed', 'parts needed ≤ k'],
        ['Ship packages in d days', 'ship capacity', 'days needed ≤ d'],
        ['Integer square root', 'x', 'x · x > n (search the last false)'],
      ]),
      key('Template', 'lo = smallest possible, hi = largest possible. While lo < hi: mid = lo + (hi − lo)/2; if feasible(mid) hi = mid else lo = mid + 1. Answer: lo.'),
    ],
    logic: [
      ul([
        'Write feasible(x) first, as a separate method. It’s usually a greedy O(n) pass.',
        'Check monotonicity: if x works, does x + 1?',
        'Bounds: lo is a guaranteed-impossible-or-minimal value, hi a guaranteed-feasible one.',
        'Total time: O(n · log(hi − lo)).',
      ]),
      warn('Overflow in the check', 'Sums of hours or loads can exceed int; use long inside feasible.'),
    ],
    java: [
      java('Minimum eating speed', String.raw`public class Main {
    static boolean canFinish(int[] piles, int h, int speed) {
        long hours = 0;
        for (int p : piles) hours += (p + speed - 1) / speed;   // ceil(p / speed)
        return hours <= h;
    }

    static int minSpeed(int[] piles, int h) {
        int lo = 1, hi = 0;
        for (int p : piles) hi = Math.max(hi, p);
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (canFinish(piles, h, mid)) hi = mid; else lo = mid + 1;
        }
        return lo;
    }

    public static void main(String[] args) {
        System.out.println(minSpeed(new int[]{3, 6, 7, 11}, 8));
        System.out.println(minSpeed(new int[]{30, 11, 23, 4, 20}, 5));
        System.out.println(minSpeed(new int[]{30, 11, 23, 4, 20}, 6));
    }
}`, '4\n30\n23'),
    ],
    dryrun: [
      trace(['lo', 'hi', 'mid', 'hours at mid', '≤ 8?', 'Move'], [['1', '11', '6', '1+1+2+2 = 6', 'yes', 'hi = 6'], ['1', '6', '3', '1+2+3+4 = 10', 'no', 'lo = 4'], ['4', '6', '5', '1+2+2+3 = 8', 'yes', 'hi = 5'], ['4', '5', '4', '1+2+2+3 = 8', 'yes', 'hi = 4'], ['4', '4', '–', '–', '–', 'answer 4']], 'piles [3, 6, 7, 11], h = 8'),
      q(choice('ba-dry-1', 'Why is hi = max(pile) a safe upper bound?', ['It’s the average', 'At that speed every pile takes one hour, and n ≤ h', 'It’s always the answer', 'Java needs it'], 1, 'One hour per pile is the fastest useful speed.', 'binary-search')),
    ],
    complexity: [p('O(n · log M) where M is the size of the answer range: about 30 checks for M = 10⁹. Space O(1).')],
    practise: [
      q(choice('ba-p-1', 'Which property must feasible(x) have?', ['Random', 'Once true, it stays true for larger x', 'True only once', 'It must be O(1)'], 1, 'Monotonic: that’s what makes halving valid.', 'binary-search')),
      q(choice('ba-p-2', '“Minimise the largest sum when splitting into k parts” searches over…', ['indices', 'the largest sum allowed', 'k', 'the number of elements'], 1, 'Given a cap, a greedy pass counts the parts needed.', 'binary-search')),
    ],
  },
  mistakes: [
    'Searching the array indices instead of the answer range.',
    'A non-monotonic check (binary search then returns nonsense).',
    'A lower bound that’s too high, or an upper bound that isn’t feasible.',
  ],
  interview: [{ q: 'How do you spot “binary search on the answer”?', a: 'Phrases like minimum maximum, maximum minimum, smallest capacity or speed, plus a cheap way to check a given value.' }],
  problems: [
    problem({
      id: 'ba-koko', title: 'Minimum eating speed', difficulty: 'medium', concepts: ['binary-search'],
      statement: 'piles[i] bananas; each hour you eat up to k bananas from one pile. Return the smallest integer k that finishes all piles within h hours.',
      constraints: ['1 ≤ n ≤ 10⁴', 'n ≤ h ≤ 10⁹', '1 ≤ piles[i] ≤ 10⁹'],
      sig: { name: 'minEatingSpeed', params: [['piles', 'int[]'], ['h', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 6, 7, 11], 8], expect: 4, sample: true }, { args: [[30, 11, 23, 4, 20], 5], expect: 30 }, { args: [[30, 11, 23, 4, 20], 6], expect: 23 },
        { args: [[1000000000], 2], expect: 500000000 }, { args: [[1, 1, 1], 1000000000], expect: 1 },
      ],
      hints: ['If speed k works, any faster speed works.', 'Hours at speed k: sum of ceil(p / k).', 'Binary search k in [1, max pile]; use long for hours.'],
      approaches: [{ title: 'Binary search the speed', idea: 'Smallest feasible k.', code: String.raw`class Solution {
    public int minEatingSpeed(int[] piles, int h) {
        int lo = 1, hi = 0;
        for (int p : piles) hi = Math.max(hi, p);
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            long hours = 0;
            for (int p : piles) hours += (p + (long) mid - 1) / mid;
            if (hours <= h) hi = mid; else lo = mid + 1;
        }
        return lo;
    }
}`, time: 'O(n log M)', space: 'O(1)' }],
      expected: { time: 'O(n log M)', space: 'O(1)' },
    }),
    problem({
      id: 'ba-split', title: 'Split array, smallest largest sum', difficulty: 'hard', concepts: ['binary-search', 'greedy'],
      statement: 'Split a into k non-empty contiguous parts so that the largest part sum is as small as possible. Return that sum.',
      constraints: ['1 ≤ n ≤ 1000', '1 ≤ k ≤ min(50, n)', '0 ≤ a[i] ≤ 10⁶'],
      sig: { name: 'splitArray', params: [['a', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[7, 2, 5, 10, 8], 2], expect: 18, sample: true }, { args: [[1, 2, 3, 4, 5], 2], expect: 9 }, { args: [[1, 4, 4], 3], expect: 4 },
        { args: [[5], 1], expect: 5 }, { args: [[2, 3, 1, 2, 4, 3], 5], expect: 4 },
      ],
      hints: ['Given a cap S, greedily fill parts until adding the next element would exceed S.', 'If that needs ≤ k parts, S is feasible, and so is anything bigger.', 'Search S in [max element, total sum].'],
      approaches: [{ title: 'Binary search + greedy check', idea: 'Smallest cap that needs at most k parts.', code: String.raw`class Solution {
    public int splitArray(int[] a, int k) {
        long lo = 0, hi = 0;
        for (int x : a) { lo = Math.max(lo, x); hi += x; }
        while (lo < hi) {
            long mid = lo + (hi - lo) / 2;
            if (parts(a, mid) <= k) hi = mid; else lo = mid + 1;
        }
        return (int) lo;
    }

    private int parts(int[] a, long cap) {
        int count = 1;
        long cur = 0;
        for (int x : a) {
            if (cur + x > cap) { count++; cur = 0; }
            cur += x;
        }
        return count;
    }
}`, time: 'O(n log S)', space: 'O(1)' }],
      expected: { time: 'O(n log S)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ba-a-1', 'Binary search on the answer needs…', ['a sorted input array', 'a monotonic yes/no check over candidate answers', 'recursion', 'a HashMap'], 1, 'The candidates are “sorted” by feasibility.', 'binary-search'),
      choice('ba-a-2', 'Answers range over [1, 10⁹] and each check is O(n). Total?', ['O(n)', 'O(n log 10⁹) ≈ 30n', 'O(10⁹)', 'O(n²)'], 1, 'About 30 halvings.', 'binary-search'),
      choice('ba-a-3', 'In the template, when feasible(mid) is true you set…', ['lo = mid + 1', 'hi = mid', 'hi = mid − 1', 'return mid'], 1, 'mid might be the smallest feasible value, so keep it.', 'binary-search'),
      output('ba-a-4', 'What does this print?', 'int lo = 1, hi = 100;\nwhile (lo < hi) { int mid = (lo + hi) / 2; if (mid * mid >= 50) hi = mid; else lo = mid + 1; }\nSystem.out.println(lo);', '8', 'The smallest x with x² ≥ 50 is 8.', 'binary-search'),
    ],
    problems: ['ba-koko'],
  },
  takeaways: [
    'If feasibility is monotonic in x, binary search x.',
    'Write feasible(x) first; it’s often a greedy pass.',
    'Time O(n log range).',
  ],
  sources: [{ title: 'LeetCode 875 / 410 (classic problems)', url: 'https://leetcode.com/problems/koko-eating-bananas/' }],
}
