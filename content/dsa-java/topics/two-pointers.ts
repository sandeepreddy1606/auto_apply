import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const twoPointersEnds: Topic = {
  id: 'two-pointers-ends',
  title: 'Pointers from both ends',
  summary: 'Start one index at each end of a sorted array or a string and move them inwards, using order to discard options.',
  tagline: 'Squeeze from both sides',
  hook: { big: 'O(n)', small: 'instead of checking all n² pairs, because each step rules out a whole row of them.' },
  terms: [
    { term: 'Opposite pointers', def: 'l starts at 0, r at n − 1; they move towards each other.' },
    { term: 'Discard argument', def: 'Why moving a pointer can’t skip the answer.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['two-sum'],
  objectives: [
    'Solve pair problems on sorted arrays in O(n)',
    'Justify each pointer move',
    'Solve container-with-most-water',
  ],
  concepts: ['two-pointers'],
  steps: {
    understand: [
      p('On a sorted array, if a[l] + a[r] is too small, then a[l] with any element before r is also too small, so l can move right. Each step discards a whole set of pairs, so the scan is O(n).'),
      key('Container with most water', 'Area = min(h[l], h[r]) · (r − l). Moving the taller side can only shrink the width without raising the minimum, so always move the shorter side.'),
    ],
    logic: [
      ul([
        'Loop while l < r.',
        'Decide from the current pair which pointer can’t be part of a better answer; move it.',
        'Typical uses: pair sums, palindromes, reversing, container, squares of a sorted array.',
      ]),
      warn('Unsorted input', 'The discard argument needs order. On unsorted data, sort first (if indices don’t matter) or use a hash map.'),
    ],
    java: [
      java('Container with most water', String.raw`public class Main {
    static int maxArea(int[] h) {
        int l = 0, r = h.length - 1, best = 0;
        while (l < r) {
            best = Math.max(best, Math.min(h[l], h[r]) * (r - l));
            if (h[l] < h[r]) l++; else r--;
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(maxArea(new int[]{1, 8, 6, 2, 5, 4, 8, 3, 7}));
        System.out.println(maxArea(new int[]{1, 1}));
    }
}`, '49\n1'),
    ],
    dryrun: [
      trace(['l', 'r', 'h[l], h[r]', 'Area', 'Best', 'Move'], [['0', '8', '1, 7', '8', '8', 'l (shorter)'], ['1', '8', '8, 7', '49', '49', 'r'], ['1', '7', '8, 3', '18', '49', 'r'], ['1', '6', '8, 8', '40', '49', 'r'], ['…', '', '', '', '49', '']]),
      q(choice('te-dry-1', 'Why move the shorter wall?', ['It’s random', 'The shorter wall limits the height; keeping it while shrinking width can’t help', 'To save time', 'The taller wall is always wrong'], 1, 'Any area using the shorter wall with a closer partner is smaller.', 'two-pointers')),
    ],
    complexity: [p('Each step moves one pointer, so at most n − 1 steps: O(n) time, O(1) space.')],
    practise: [
      q(choice('te-p-1', 'Squares of a sorted array (with negatives), in sorted order: the largest square is at…', ['the middle', 'one of the two ends', 'index 0 always', 'unknown'], 1, 'Biggest absolute values are at the ends; fill the result from the back.', 'two-pointers')),
      q(choice('te-p-2', 'Two pointers on a sorted array: sum too big. Move…', ['l right', 'r left', 'both', 'neither'], 1, 'A smaller right value lowers the sum.', 'two-pointers')),
    ],
  },
  mistakes: [
    'Using opposite pointers on unsorted data.',
    'Moving the taller wall in the container problem.',
    'Loop condition l <= r when a pair needs two different indices.',
  ],
  interview: [{ q: 'Prove the container algorithm doesn’t miss the answer.', a: 'When h[l] < h[r], every pair (l, j) with j < r has smaller width and height ≤ h[l], so none beats the current area; l can be discarded.' }],
  problems: [
    problem({
      id: 'te-squares', title: 'Squares of a sorted array', difficulty: 'easy', concepts: ['two-pointers'],
      statement: 'a is sorted ascending (may contain negatives). Return the squares, sorted ascending, in O(n).',
      constraints: ['1 ≤ n ≤ 10⁴', '−10⁴ ≤ a[i] ≤ 10⁴'],
      sig: { name: 'sortedSquares', params: [['a', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[-4, -1, 0, 3, 10]], expect: [0, 1, 9, 16, 100], sample: true }, { args: [[-7, -3, 2, 3, 11]], expect: [4, 9, 9, 49, 121] },
        { args: [[5]], expect: [25] }, { args: [[-3, -2, -1]], expect: [1, 4, 9] }, { args: [[1, 2, 3]], expect: [1, 4, 9] },
      ],
      hints: ['The largest square is at an end.', 'Compare |a[l]| and |a[r]|; place the bigger square at the back.', 'Fill the result from index n − 1 down.'],
      approaches: [{ title: 'Fill from the back', idea: 'Two ends, biggest first.', code: String.raw`class Solution {
    public int[] sortedSquares(int[] a) {
        int n = a.length, l = 0, r = n - 1;
        int[] out = new int[n];
        for (int k = n - 1; k >= 0; k--) {
            if (Math.abs(a[l]) > Math.abs(a[r])) { out[k] = a[l] * a[l]; l++; }
            else { out[k] = a[r] * a[r]; r--; }
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'te-container', title: 'Container with most water', difficulty: 'medium', concepts: ['two-pointers'],
      statement: 'h[i] is the height of a wall at position i. Return the most water two walls can hold: min(h[i], h[j]) · (j − i).',
      constraints: ['2 ≤ n ≤ 10⁵', '0 ≤ h[i] ≤ 10⁴'],
      sig: { name: 'maxArea', params: [['h', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expect: 49, sample: true }, { args: [[1, 1]], expect: 1 }, { args: [[4, 3, 2, 1, 4]], expect: 16 },
        { args: [[1, 2, 1]], expect: 2 }, { args: [[0, 0, 0]], expect: 0 },
      ],
      hints: ['Start with the widest pair.', 'The shorter wall limits the area.', 'Move the shorter wall inwards each step.'],
      approaches: [{ title: 'Move the shorter side', idea: 'Greedy discard, one pass.', code: String.raw`class Solution {
    public int maxArea(int[] h) {
        int l = 0, r = h.length - 1, best = 0;
        while (l < r) {
            best = Math.max(best, Math.min(h[l], h[r]) * (r - l));
            if (h[l] < h[r]) l++; else r--;
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('te-a-1', 'Opposite-end pointers need the data to be…', ['sorted (or symmetric, like a palindrome)', 'unique', 'positive', 'small'], 0, 'Order makes moves safe.', 'two-pointers'),
      choice('te-a-2', 'Container with most water runs in…', ['O(n²)', 'O(n log n)', 'O(n)', 'O(log n)'], 2, 'One pointer moves per step.', 'two-pointers'),
      output('te-a-3', 'What does this print?', 'int[] h = {3, 1, 2, 4};\nint l = 0, r = 3, best = 0;\nwhile (l < r) { best = Math.max(best, Math.min(h[l], h[r]) * (r - l)); if (h[l] < h[r]) l++; else r--; }\nSystem.out.println(best);', '9', 'Walls 3 and 4, width 3: area 9.', 'two-pointers'),
      choice('te-a-4', 'Squares of [−5, −1, 2] sorted:', ['[25, 1, 4]', '[1, 4, 25]', '[4, 1, 25]', '[1, 25, 4]'], 1, 'Fill from the back with the larger end.', 'two-pointers'),
    ],
    problems: ['te-container'],
  },
  takeaways: [
    'Opposite pointers discard many pairs per step: O(n).',
    'Every move needs a reason it can’t skip the answer.',
    'Container: move the shorter wall.',
  ],
  sources: [{ title: 'LeetCode 11 / 977 (classic problems)', url: 'https://leetcode.com/problems/container-with-most-water/' }],
}

export const readWritePointers: Topic = {
  id: 'read-write-pointers',
  title: 'Read and write pointers',
  summary: 'One index reads every element, another marks where the next kept element goes: in-place filtering in one pass.',
  tagline: 'Read everything, write what you keep',
  hook: { big: '1 pass', small: 'to remove duplicates, zeros or a value, in place.' },
  terms: [
    { term: 'Read pointer', def: 'Visits every element in order.' },
    { term: 'Write pointer', def: 'Index of the next slot for a kept element; everything before it is the answer so far.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['array-operations'],
  objectives: [
    'Filter an array in place, keeping order',
    'Remove duplicates from a sorted array',
    'Move zeros to the end',
  ],
  concepts: ['two-pointers'],
  steps: {
    understand: [
      p('The write pointer w is never ahead of the read pointer r. When a[r] should be kept, copy it to a[w] and advance w. When the loop ends, a[0..w−1] holds the kept elements in order.'),
      table(['Problem', 'Keep a[r] when…'], [
        ['Remove value x', 'a[r] != x'],
        ['Dedupe sorted', 'w == 0 or a[r] != a[w − 1]'],
        ['At most 2 copies (sorted)', 'w < 2 or a[r] != a[w − 2]'],
        ['Move zeros', 'a[r] != 0 (then fill the tail with 0s)'],
      ]),
      key('Invariant', 'a[0..w−1] is exactly the answer for a[0..r−1]. Saying it out loud makes these problems easy to get right.'),
    ],
    logic: [
      ul([
        'for r in 0..n−1: if keep(a[r]) then a[w++] = a[r].',
        'Return w as the new length.',
        'Compare with a[w − 1] (the last kept), not a[r − 1], for dedupe variants.',
      ]),
      warn('Comparing with the wrong neighbour', 'For “at most k copies” compare a[r] with a[w − k], the last kept elements, not the raw input.'),
    ],
    java: [
      java('Dedupe and move zeros', String.raw`import java.util.Arrays;

public class Main {
    static int dedupe(int[] a) {
        int w = 0;
        for (int r = 0; r < a.length; r++) if (w == 0 || a[r] != a[w - 1]) a[w++] = a[r];
        return w;
    }

    static void moveZeros(int[] a) {
        int w = 0;
        for (int r = 0; r < a.length; r++) if (a[r] != 0) a[w++] = a[r];
        while (w < a.length) a[w++] = 0;
    }

    public static void main(String[] args) {
        int[] a = {1, 1, 2, 3, 3, 3, 4};
        int k = dedupe(a);
        System.out.println(k + " " + Arrays.toString(Arrays.copyOf(a, k)));
        int[] z = {0, 1, 0, 3, 12};
        moveZeros(z);
        System.out.println(Arrays.toString(z));
    }
}`, '4 [1, 2, 3, 4]\n[1, 3, 12, 0, 0]'),
    ],
    dryrun: [
      trace(['r', 'a[r]', 'Keep?', 'w after', 'a[0..w−1]'], [['0', '1', 'yes (first)', '1', '[1]'], ['1', '1', 'no', '1', '[1]'], ['2', '2', 'yes', '2', '[1, 2]'], ['3', '3', 'yes', '3', '[1, 2, 3]'], ['4, 5', '3', 'no', '3', '[1, 2, 3]'], ['6', '4', 'yes', '4', '[1, 2, 3, 4]']]),
      q(output('rw-dry-1', 'What does this print?', 'int[] a = {3, 2, 2, 3};\nint w = 0;\nfor (int r = 0; r < a.length; r++) if (a[r] != 3) a[w++] = a[r];\nSystem.out.println(w + " " + a[0] + a[1]);', '2 22', 'Two non-3 values are written to the front.', 'two-pointers')),
    ],
    complexity: [p('One pass: O(n) time, O(1) extra space, order kept.')],
    practise: [
      q(choice('rw-p-1', 'The write pointer can be…', ['ahead of the read pointer', 'equal to or behind the read pointer', 'anywhere', 'only at 0'], 1, 'You only write what you’ve read.', 'two-pointers')),
      q(choice('rw-p-2', 'Sorted, keep at most 2 copies: keep a[r] when…', ['a[r] != a[r − 1]', 'w < 2 or a[r] != a[w − 2]', 'a[r] != a[w − 1]', 'always'], 1, 'Compare with two kept elements back.', 'two-pointers')),
    ],
  },
  mistakes: [
    'Comparing with a[r − 1] instead of a[w − 1].',
    'Shifting the array for each removal (O(n²)).',
    'Forgetting to fill the tail in move-zeros.',
  ],
  interview: [{ q: 'Partition an array so evens come before odds, in place?', a: 'Read/write pointers: copy (or swap) every even to the write position; one pass, O(1) space.' }],
  problems: [
    problem({
      id: 'rw-dedupe', title: 'Remove duplicates from sorted array', difficulty: 'easy', concepts: ['two-pointers'],
      statement: 'a is sorted. Remove duplicates in place so each value appears once; return the new length k. (The first k slots are checked.)',
      constraints: ['0 ≤ n ≤ 3 · 10⁴'],
      sig: { name: 'removeDuplicates', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 1, 2]], expect: 2, sample: true }, { args: [[0, 0, 1, 1, 1, 2, 2, 3, 3, 4]], expect: 5 }, { args: [[]], expect: 0 },
        { args: [[7]], expect: 1 }, { args: [[-1, -1, -1]], expect: 1 },
      ],
      hints: ['Duplicates are adjacent in sorted data.', 'Keep a[r] if it differs from the last kept value.', 'a[w++] = a[r]; return w.'],
      approaches: [{ title: 'Read/write pointers', idea: 'Compare with the last kept value.', code: String.raw`class Solution {
    public int removeDuplicates(int[] a) {
        int w = 0;
        for (int r = 0; r < a.length; r++) if (w == 0 || a[r] != a[w - 1]) a[w++] = a[r];
        return w;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'rw-zeros', title: 'Move zeros', difficulty: 'easy', concepts: ['two-pointers'],
      statement: 'Move all 0s to the end of a, keeping the order of the other values, in place.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'moveZeroes', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: [
        { args: [[0, 1, 0, 3, 12]], expect: [1, 3, 12, 0, 0], sample: true }, { args: [[0]], expect: [0] }, { args: [[1, 2]], expect: [1, 2] },
        { args: [[0, 0, 1]], expect: [1, 0, 0] }, { args: [[4, 0, -2, 0, 0, 5]], expect: [4, -2, 5, 0, 0, 0] },
      ],
      hints: ['Write non-zeros forward.', 'Then fill the rest with zeros.', 'Or swap a[r] with a[w] whenever a[r] != 0.'],
      approaches: [{ title: 'Compact, then fill', idea: 'Two short passes.', code: String.raw`class Solution {
    public void moveZeroes(int[] a) {
        int w = 0;
        for (int r = 0; r < a.length; r++) if (a[r] != 0) a[w++] = a[r];
        while (w < a.length) a[w++] = 0;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'rw-at-most-two', title: 'Keep at most two copies', difficulty: 'medium', concepts: ['two-pointers'],
      statement: 'a is sorted. Remove extra copies in place so each value appears at most twice; return the new length.',
      constraints: ['1 ≤ n ≤ 3 · 10⁴'],
      sig: { name: 'removeDuplicates', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 1, 1, 2, 2, 3]], expect: 5, sample: true }, { args: [[0, 0, 1, 1, 1, 1, 2, 3, 3]], expect: 7 }, { args: [[1]], expect: 1 },
        { args: [[2, 2]], expect: 2 }, { args: [[5, 5, 5, 5, 5]], expect: 2 },
      ],
      hints: ['The first two elements are always kept.', 'Keep a[r] if it differs from a[w − 2].', 'That allows exactly two copies of each value.'],
      approaches: [{ title: 'Compare two back', idea: 'a[w − 2] is the copy two places behind.', code: String.raw`class Solution {
    public int removeDuplicates(int[] a) {
        int w = 0;
        for (int x : a) if (w < 2 || x != a[w - 2]) a[w++] = x;
        return w;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('rw-a-1', 'After the loop, a[0..w−1] holds…', ['the removed elements', 'the kept elements in original order', 'a sorted copy', 'garbage'], 1, 'That’s the invariant.', 'two-pointers'),
      choice('rw-a-2', 'Removing all x by shifting each time costs O(n²). Read/write pointers cost…', ['O(n log n)', 'O(n)', 'O(1)', 'O(n²)'], 1, 'One pass, each element read once.', 'two-pointers'),
      output('rw-a-3', 'What does this print?', 'int[] a = {1, 1, 1, 2};\nint w = 0;\nfor (int x : a) if (w < 2 || x != a[w - 2]) a[w++] = x;\nSystem.out.println(w);', '3', 'Two 1s and one 2 are kept.', 'two-pointers'),
      choice('rw-a-4', 'Move-zeros keeps the non-zero order because…', ['it sorts', 'it copies non-zeros forward in the order read', 'it swaps randomly', 'it reverses'], 1, 'Stable compaction.', 'two-pointers'),
    ],
    problems: ['rw-dedupe'],
  },
  takeaways: [
    'Read every element; write the kept ones at w.',
    'Invariant: a[0..w−1] is the answer so far.',
    'O(n) time, O(1) space, order kept.',
  ],
  sources: [{ title: 'LeetCode 26 / 283 / 80 (classic problems)', url: 'https://leetcode.com/problems/remove-duplicates-from-sorted-array/' }],
}

export const fixedWindow: Topic = {
  id: 'fixed-window',
  title: 'Fixed-size window',
  summary: 'Slide a window of k elements across the array, adding the element that enters and removing the one that leaves.',
  tagline: 'Add one, drop one',
  hook: { big: 'O(n)', small: 'for every window of size k, instead of O(n · k).' },
  terms: [
    { term: 'Window', def: 'The k consecutive elements a[i − k + 1..i].' },
    { term: 'Slide', def: 'Move the window one step: one element enters, one leaves.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['prefix-sums'],
  objectives: [
    'Maintain a window sum or count in O(1) per step',
    'Track counts of characters in a window',
    'Find anagrams of a pattern inside a string',
  ],
  concepts: ['sliding-window'],
  steps: {
    understand: [
      p('Recomputing each window from scratch is O(k) per window. Instead keep the window’s summary (sum, counts) and update it: add a[i], and once the window is full, remove a[i − k].'),
      key('Window counts', 'For strings, keep int[26] counts of the window and compare with the pattern’s counts. Each slide changes two counts.'),
    ],
    logic: [
      ul([
        'for i in 0..n−1: add a[i]; if i ≥ k remove a[i − k]; if i ≥ k − 1 the window is full: use it.',
        'Max/min of each window needs a monotonic deque (later module), not just a sum.',
      ]),
      warn('Off by one', 'The window ending at i starts at i − k + 1; the element leaving is a[i − k].'),
    ],
    java: [
      java('Max average and anagram positions', String.raw`import java.util.*;

public class Main {
    static double maxAverage(int[] a, int k) {
        long sum = 0, best = Long.MIN_VALUE;
        for (int i = 0; i < a.length; i++) {
            sum += a[i];
            if (i >= k) sum -= a[i - k];
            if (i >= k - 1) best = Math.max(best, sum);
        }
        return (double) best / k;
    }

    static List<Integer> anagrams(String s, String p) {
        int[] need = new int[26], win = new int[26];
        for (char c : p.toCharArray()) need[c - 'a']++;
        List<Integer> out = new ArrayList<>();
        for (int i = 0; i < s.length(); i++) {
            win[s.charAt(i) - 'a']++;
            if (i >= p.length()) win[s.charAt(i - p.length()) - 'a']--;
            if (Arrays.equals(win, need)) out.add(i - p.length() + 1);
        }
        return out;
    }

    public static void main(String[] args) {
        System.out.println(maxAverage(new int[]{1, 12, -5, -6, 50, 3}, 4));
        System.out.println(anagrams("cbaebabacd", "abc"));
    }
}`, '12.75\n[0, 6]'),
    ],
    dryrun: [
      trace(['i', 'Enters', 'Leaves', 'Window sum', 'Best'], [['0–3', '1, 12, −5, −6', '–', '2', '2'], ['4', '50', '1', '51', '51'], ['5', '3', '12', '42', '51']], 'k = 4: best sum 51, average 12.75'),
      q(output('fw-dry-1', 'What does this print?', 'int[] a = {2, 1, 5, 1, 3, 2};\nint k = 3, sum = 0, best = 0;\nfor (int i = 0; i < a.length; i++) { sum += a[i]; if (i >= k) sum -= a[i - k]; if (i >= k - 1) best = Math.max(best, sum); }\nSystem.out.println(best);', '9', 'Window [5, 1, 3].', 'sliding-window')),
    ],
    complexity: [p('O(n) time with O(1) work per slide; O(1) space for sums, O(alphabet) for counts (comparing two int[26] is O(26) per step).')],
    practise: [
      q(choice('fw-p-1', 'When the window ends at index i (size k), which element leaves?', ['a[i − k + 1]', 'a[i − k]', 'a[k]', 'a[i − 1]'], 1, 'The window is a[i − k + 1..i]; a[i − k] just fell out.', 'sliding-window')),
      q(choice('fw-p-2', 'Recomputing every window of size k from scratch costs…', ['O(n)', 'O(n · k)', 'O(k)', 'O(n log k)'], 1, 'k work for each of about n windows.', 'sliding-window')),
    ],
  },
  mistakes: [
    'Using the window before it has k elements.',
    'Removing a[i − k + 1] instead of a[i − k].',
    'Starting best at 0 when sums can be negative.',
  ],
  interview: [{ q: 'Does s2 contain a permutation of s1?', a: 'Fixed window of |s1| over s2 with letter counts; answer yes as soon as the counts match.' }],
  problems: [
    problem({
      id: 'fw-max-sum', title: 'Maximum sum of k consecutive', difficulty: 'easy', concepts: ['sliding-window'],
      statement: 'Return the largest sum of any k consecutive elements.',
      constraints: ['1 ≤ k ≤ n ≤ 10⁵', '|a[i]| ≤ 10⁴'],
      sig: { name: 'maxSum', params: [['a', 'int[]'], ['k', 'int']], returns: 'long' },
      tests: [
        { args: [[2, 1, 5, 1, 3, 2], 3], expect: 9, sample: true }, { args: [[5], 1], expect: 5 }, { args: [[-1, -2, -3], 2], expect: -3, note: 'all negative' },
        { args: [[1, 2, 3, 4], 4], expect: 10 }, { args: [[4, -1, 4, -1, 4], 2], expect: 3 },
      ],
      hints: ['Keep a running window sum.', 'Add the new element, subtract the one k back.', 'Start best at Long.MIN_VALUE.'],
      approaches: [{ title: 'Sliding sum', idea: 'O(1) update per step.', code: String.raw`class Solution {
    public long maxSum(int[] a, int k) {
        long sum = 0, best = Long.MIN_VALUE;
        for (int i = 0; i < a.length; i++) {
            sum += a[i];
            if (i >= k) sum -= a[i - k];
            if (i >= k - 1) best = Math.max(best, sum);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'fw-anagrams', title: 'Find all anagrams', difficulty: 'medium', concepts: ['sliding-window', 'counting'],
      statement: 'Return the start indices of every substring of s that is an anagram of p, in increasing order. Both are lowercase.',
      constraints: ['1 ≤ |s|, |p| ≤ 3 · 10⁴'],
      sig: { name: 'findAnagrams', params: [['s', 'String'], ['p', 'String']], returns: 'List<Integer>' },
      tests: [
        { args: ['cbaebabacd', 'abc'], expect: [0, 6], sample: true }, { args: ['abab', 'ab'], expect: [0, 1, 2] }, { args: ['a', 'ab'], expect: [], note: 'pattern longer than s' },
        { args: ['aaaa', 'aa'], expect: [0, 1, 2] }, { args: ['xyz', 'zyx'], expect: [0] },
      ],
      hints: ['Window length is |p|.', 'Keep int[26] counts for the window and for p.', 'After each slide, if the counts are equal, record the start.'],
      approaches: [{ title: 'Count window', idea: 'Two counts change per slide.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> findAnagrams(String s, String p) {
        List<Integer> out = new ArrayList<>();
        int k = p.length();
        int[] need = new int[26], win = new int[26];
        for (char c : p.toCharArray()) need[c - 'a']++;
        for (int i = 0; i < s.length(); i++) {
            win[s.charAt(i) - 'a']++;
            if (i >= k) win[s.charAt(i - k) - 'a']--;
            if (i >= k - 1 && Arrays.equals(win, need)) out.add(i - k + 1);
        }
        return out;
    }
}`, time: 'O(26 · n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('fw-a-1', 'Sliding a fixed window costs per step…', ['O(k)', 'O(1) for sums', 'O(n)', 'O(log k)'], 1, 'One add and one subtract.', 'sliding-window'),
      choice('fw-a-2', 'First index at which a size-k window is full:', ['0', 'k', 'k − 1', 'n − k'], 2, 'Indices 0..k − 1.', 'sliding-window'),
      output('fw-a-3', 'What does this print?', 'String s = "abcab";\nint k = 3, count = 0;\nfor (int i = k - 1; i < s.length(); i++) if (s.charAt(i - k + 1) == s.charAt(i)) count++;\nSystem.out.println(count);', '0', 'Windows abc, bca, cab: first and last letters always differ.', 'sliding-window'),
      choice('fw-a-4', 'Which needs more than a running sum?', ['Max sum of each window', 'Average of each window', 'Max element of each window', 'Count of evens in each window'], 2, 'Removing the max doesn’t tell you the next max: use a monotonic deque.', 'sliding-window'),
    ],
    problems: ['fw-anagrams'],
  },
  takeaways: [
    'Add the entering element, remove a[i − k].',
    'Use the window only once it’s full.',
    'Counts arrays handle string windows.',
  ],
  sources: [{ title: 'LeetCode 643 / 438 (classic problems)', url: 'https://leetcode.com/problems/find-all-anagrams-in-a-string/' }],
}

export const variableWindow: Topic = {
  id: 'variable-window',
  title: 'Variable-size window',
  summary: 'Grow the window on the right; shrink it from the left while it breaks a rule. Find the longest or shortest valid window in O(n).',
  tagline: 'Expand, then shrink',
  hook: { big: '2n moves', small: 'at most: each index enters once and leaves once.' },
  terms: [
    { term: 'Valid window', def: 'One that satisfies the problem’s rule (no repeats, sum ≥ target…).' },
    { term: 'Shrink', def: 'Advance the left pointer to restore validity or to find a shorter answer.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['fixed-window'],
  objectives: [
    'Write the expand/shrink template',
    'Find the longest window with no repeated characters',
    'Find the shortest window with sum ≥ target',
  ],
  concepts: ['sliding-window'],
  steps: {
    understand: [
      p('Move r forward one step at a time, adding a[r] to the window. While the window breaks the rule, remove a[l] and move l forward. Both pointers only move right, so the total work is O(n).'),
      table(['Goal', 'Shrink while…', 'Record'], [
        ['Longest with no repeats', 'a[r] already in the window', 'r − l + 1 after shrinking'],
        ['Longest with ≤ k distinct', 'distinct > k', 'r − l + 1 after shrinking'],
        ['Shortest with sum ≥ target (positives)', 'sum ≥ target', 'r − l + 1 before each shrink'],
      ]),
      key('When it works', 'The rule must be monotonic: if a window is valid, every smaller window inside it is too (for “longest”), or every bigger one (for “shortest”). Negative numbers break this for sums: use prefix sums instead.'),
    ],
    logic: [
      ul([
        'for r in 0..n−1: add a[r]; while (invalid) { remove a[l]; l++; } update answer.',
        'Store counts in int[128] or a HashMap.',
        'For “shortest”, update inside the while loop, before removing.',
      ]),
      warn('Negative values', 'With negatives, shrinking can increase the sum, so the template gives wrong answers.'),
    ],
    java: [
      java('Longest substring without repeats', String.raw`public class Main {
    static int longest(String s) {
        int[] count = new int[128];
        int l = 0, best = 0;
        for (int r = 0; r < s.length(); r++) {
            char c = s.charAt(r);
            count[c]++;
            while (count[c] > 1) count[s.charAt(l++)]--;
            best = Math.max(best, r - l + 1);
        }
        return best;
    }

    static int shortestSum(int[] a, int target) {
        int l = 0, sum = 0, best = Integer.MAX_VALUE;
        for (int r = 0; r < a.length; r++) {
            sum += a[r];
            while (sum >= target) { best = Math.min(best, r - l + 1); sum -= a[l++]; }
        }
        return best == Integer.MAX_VALUE ? 0 : best;
    }

    public static void main(String[] args) {
        System.out.println(longest("abcabcbb") + " " + longest("bbbbb") + " " + longest("pwwkew"));
        System.out.println(shortestSum(new int[]{2, 3, 1, 2, 4, 3}, 7));
    }
}`, '3 1 3\n2'),
    ],
    dryrun: [
      trace(['r', 'char', 'Shrink?', 'Window', 'Best'], [['0', 'a', 'no', 'a', '1'], ['1', 'b', 'no', 'ab', '2'], ['2', 'c', 'no', 'abc', '3'], ['3', 'a', 'drop a', 'bca', '3'], ['4', 'b', 'drop b', 'cab', '3'], ['5', 'c', 'drop c', 'abc', '3'], ['6', 'b', 'drop a, b', 'cb', '3'], ['7', 'b', 'drop c, b', 'b', '3']], '"abcabcbb"'),
      q(choice('vw-dry-1', 'Why is the variable window O(n) despite the inner while?', ['It isn’t', 'l only moves forward, at most n times in total', 'The while runs once', 'Strings are short'], 1, 'Amortised: each index leaves the window once.', 'sliding-window')),
    ],
    complexity: [p('O(n) time: r and l each move at most n times. Space O(alphabet) or O(distinct values).')],
    practise: [
      q(choice('vw-p-1', 'For the shortest window with sum ≥ target, record the length…', ['after the while loop', 'inside the while, before shrinking', 'only at the end', 'before adding a[r]'], 1, 'Every valid window met while shrinking is a candidate.', 'sliding-window')),
      q(choice('vw-p-2', 'Values can be negative. Shortest subarray with sum ≥ k needs…', ['the same template', 'prefix sums with a monotonic deque', 'sorting', 'binary search only'], 1, 'Shrinking isn’t safe with negatives.', 'sliding-window')),
    ],
  },
  mistakes: [
    'Using if instead of while to shrink.',
    'Applying it to arrays with negative numbers.',
    'Recording the answer at the wrong moment (before vs after shrinking).',
  ],
  interview: [{ q: 'Minimum window substring containing all characters of t?', a: 'Variable window with need counts and a “missing” counter; expand until nothing is missing, then shrink while still valid, recording the shortest.' }],
  problems: [
    problem({
      id: 'vw-no-repeat', title: 'Longest substring without repeats', difficulty: 'medium', concepts: ['sliding-window'],
      statement: 'Return the length of the longest substring of s with no repeated characters. s contains ASCII characters.',
      constraints: ['0 ≤ |s| ≤ 5 · 10⁴'],
      sig: { name: 'lengthOfLongest', params: [['s', 'String']], returns: 'int' },
      tests: [
        { args: ['abcabcbb'], expect: 3, sample: true }, { args: ['bbbbb'], expect: 1 }, { args: ['pwwkew'], expect: 3 },
        { args: [''], expect: 0 }, { args: ['dvdf'], expect: 3 },
      ],
      hints: ['Expand r; count characters in the window.', 'While the new character appears twice, move l forward.', 'Record r − l + 1 after shrinking.'],
      approaches: [{ title: 'Expand / shrink', idea: 'Window always repeat-free after the while.', code: String.raw`class Solution {
    public int lengthOfLongest(String s) {
        int[] count = new int[128];
        int l = 0, best = 0;
        for (int r = 0; r < s.length(); r++) {
            char c = s.charAt(r);
            count[c]++;
            while (count[c] > 1) count[s.charAt(l++)]--;
            best = Math.max(best, r - l + 1);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'vw-min-len', title: 'Shortest subarray with sum ≥ target', difficulty: 'medium', concepts: ['sliding-window'],
      statement: 'All values are positive. Return the length of the shortest contiguous subarray with sum ≥ target, or 0 if none.',
      constraints: ['1 ≤ n ≤ 10⁵', '1 ≤ a[i] ≤ 10⁴', '1 ≤ target ≤ 10⁹'],
      sig: { name: 'minSubArrayLen', params: [['target', 'int'], ['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [7, [2, 3, 1, 2, 4, 3]], expect: 2, sample: true }, { args: [4, [1, 4, 4]], expect: 1 }, { args: [11, [1, 1, 1, 1, 1, 1, 1, 1]], expect: 0 },
        { args: [15, [1, 2, 3, 4, 5]], expect: 5 }, { args: [3, [1, 1, 1]], expect: 3 },
      ],
      hints: ['Add a[r] to the sum.', 'While sum ≥ target: record r − l + 1, subtract a[l], l++.', 'Return 0 if nothing was recorded.'],
      approaches: [{ title: 'Shrink while valid', idea: 'Shortest windows are found while shrinking.', code: String.raw`class Solution {
    public int minSubArrayLen(int target, int[] a) {
        int l = 0, best = Integer.MAX_VALUE;
        long sum = 0;
        for (int r = 0; r < a.length; r++) {
            sum += a[r];
            while (sum >= target) { best = Math.min(best, r - l + 1); sum -= a[l++]; }
        }
        return best == Integer.MAX_VALUE ? 0 : best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'vw-k-distinct', title: 'Longest with at most k distinct', difficulty: 'medium', concepts: ['sliding-window'],
      statement: 'Return the length of the longest substring of s (lowercase) containing at most k distinct characters.',
      constraints: ['0 ≤ |s| ≤ 5 · 10⁴', '0 ≤ k ≤ 26'],
      sig: { name: 'longestK', params: [['s', 'String'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: ['eceba', 2], expect: 3, sample: true }, { args: ['aa', 1], expect: 2 }, { args: ['abc', 0], expect: 0 },
        { args: ['aabbcc', 2], expect: 4 }, { args: ['abaccc', 2], expect: 4 },
      ],
      hints: ['Track counts and the number of distinct letters in the window.', 'Adding a letter whose count was 0 increases distinct.', 'While distinct > k, remove s[l]; if its count hits 0, decrease distinct.'],
      approaches: [{ title: 'Distinct counter', idea: 'Shrink while too many distinct letters.', code: String.raw`class Solution {
    public int longestK(String s, int k) {
        int[] count = new int[26];
        int l = 0, distinct = 0, best = 0;
        for (int r = 0; r < s.length(); r++) {
            if (count[s.charAt(r) - 'a']++ == 0) distinct++;
            while (distinct > k) if (--count[s.charAt(l++) - 'a'] == 0) distinct--;
            best = Math.max(best, r - l + 1);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('vw-a-1', 'In the variable window, the left pointer…', ['moves back and forth', 'only moves right', 'stays at 0', 'jumps to r'], 1, 'That’s why it’s O(n).', 'sliding-window'),
      choice('vw-a-2', 'Which condition makes the template valid?', ['Sorted input', 'Validity is monotonic as the window shrinks or grows', 'Unique values', 'Even length'], 1, 'Otherwise shrinking may skip answers.', 'sliding-window'),
      output('vw-a-3', 'What does this print?', 'String s = "abba";\nint[] c = new int[128];\nint l = 0, best = 0;\nfor (int r = 0; r < s.length(); r++) { c[s.charAt(r)]++; while (c[s.charAt(r)] > 1) c[s.charAt(l++)]--; best = Math.max(best, r - l + 1); }\nSystem.out.println(best);', '2', 'The longest repeat-free windows are "ab" and "ba".', 'sliding-window'),
      choice('vw-a-4', 'Shortest subarray with sum ≥ target on positive numbers runs in…', ['O(n²)', 'O(n log n)', 'O(n)', 'O(log n)'], 2, 'Each index enters and leaves once.', 'sliding-window'),
    ],
    problems: ['vw-no-repeat'],
  },
  takeaways: [
    'Expand right; shrink left while invalid.',
    'Both pointers only move forward: O(n).',
    'Needs a monotonic rule (no negatives for sums).',
  ],
  sources: [{ title: 'LeetCode 3 / 209 / 340 (classic problems)', url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/' }],
}

export const TWO_POINTERS = [twoPointersEnds, readWritePointers, fixedWindow, variableWindow]
