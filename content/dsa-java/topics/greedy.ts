import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const greedyBasics: Topic = {
  id: 'greedy-basics',
  title: 'The greedy choice',
  summary: 'Make the best-looking choice now and never undo it. It’s fast and simple, but only correct when you can prove the choice is safe.',
  tagline: 'Best now, never undo',
  hook: { big: '4 + 1 + 1', small: 'greedy coins for 6 with {1, 3, 4}; the best is 3 + 3.' },
  terms: [
    { term: 'Greedy choice property', def: 'Some optimal solution starts with the greedy choice.' },
    { term: 'Exchange argument', def: 'Show any optimal solution can be swapped, step by step, into the greedy one without getting worse.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['java-sorting', 'priority-queue'],
  objectives: [
    'Solve activity selection by earliest finish time',
    'Recognise when greedy fails',
    'Argue correctness with an exchange argument',
  ],
  concepts: ['greedy'],
  steps: {
    understand: [
      p('Greedy algorithms usually sort, then sweep once making local decisions. The hard part is the proof. Activity selection works because finishing earliest leaves the most room for everything else; coin change with arbitrary coins doesn’t, because a big coin now can block a better combination.'),
      table(['Problem', 'Greedy rule', 'Correct?'], [
        ['Most non-overlapping activities', 'earliest finish first', 'yes'],
        ['Coins {25, 10, 5, 1}', 'largest coin first', 'yes (canonical system)'],
        ['Coins {1, 3, 4}', 'largest coin first', 'no: use DP'],
        ['0/1 knapsack', 'best value per weight', 'no: use DP'],
        ['Fractional knapsack', 'best value per weight', 'yes'],
      ]),
      key('Test before trusting', 'Try small counterexamples, or compare the greedy against a brute force on random inputs. If one fails, switch to DP.'),
    ],
    logic: [
      ul([
        'Decide the order (sort key) that makes the local choice safe.',
        'Sweep once, keeping only what the choice needs (last end time, current reach, fuel).',
        'Prove it: take an optimal solution that differs from greedy at the first step, swap in the greedy choice, and show it’s no worse.',
      ]),
      warn('Plausible ≠ correct', 'Many greedy ideas sound right and fail on a three-element input. Always look for a counterexample first.'),
    ],
    java: [
      java('Activity selection and coin change', String.raw`import java.util.*;

public class Main {
    static int greedyCoins(int[] coins, int amount) {        // coins sorted descending
        int count = 0;
        for (int c : coins) { count += amount / c; amount %= c; }
        return count;
    }

    public static void main(String[] args) {
        int[][] acts = {{1, 4}, {3, 5}, {0, 6}, {5, 7}, {3, 9}, {5, 9}, {6, 10}, {8, 11}, {8, 12}, {2, 14}, {12, 16}};
        Arrays.sort(acts, (a, b) -> Integer.compare(a[1], b[1]));
        StringJoiner chosen = new StringJoiner(", ", "[", "]");
        int lastEnd = Integer.MIN_VALUE, count = 0;
        for (int[] a : acts) {
            if (a[0] >= lastEnd) { count++; lastEnd = a[1]; chosen.add(a[0] + "-" + a[1]); }
        }
        System.out.println(count + " " + chosen);
        System.out.println(greedyCoins(new int[]{25, 10, 5, 1}, 63) + " " + greedyCoins(new int[]{4, 3, 1}, 6));
    }
}`, '4 [1-4, 5-7, 8-11, 12-16]\n6 3'),
    ],
    dryrun: [
      trace(['Activity (by end)', 'Start ≥ last end?', 'Last end'], [['1-4', 'yes', '4'], ['3-5', 'no', '4'], ['0-6', 'no', '4'], ['5-7', 'yes', '7'], ['3-9, 5-9, 6-10', 'no', '7'], ['8-11', 'yes', '11'], ['8-12, 2-14', 'no', '11'], ['12-16', 'yes', '16']]),
      q(choice('gy-dry-1', 'Greedy uses 3 coins for 6 with {4, 3, 1}. The optimum is…', ['1', '2 (3 + 3)', '3', '6'], 1, 'Taking 4 first blocks the better split.', 'greedy')),
    ],
    complexity: [p('Usually dominated by the sort: O(n log n), then an O(n) sweep.')],
    practise: [
      q(choice('gy-p-1', 'For activity selection, sorting by start time instead of end time…', ['also works', 'can fail', 'is faster', 'gives the same order'], 1, 'An early start with a late end blocks many others (0-6 vs 1-4, 5-7…).', 'greedy')),
      q(choice('gy-p-2', 'An exchange argument shows that…', ['greedy is fast', 'an optimal solution can be turned into the greedy one without getting worse', 'DP is wrong', 'sorting is needed'], 1, 'So greedy is optimal too.', 'greedy')),
    ],
  },
  mistakes: [
    'Using greedy without a proof or a counterexample search.',
    'Sorting by the wrong key.',
    'Applying greedy to 0/1 knapsack or arbitrary coin systems.',
  ],
  interview: [{ q: 'How do you convince an interviewer a greedy is correct?', a: 'Name the greedy choice, then sketch an exchange argument: replace the first differing choice of an optimal solution with the greedy one and show the result is still feasible and no worse.' }],
  problems: [
    problem({
      id: 'gy-jump', title: 'Jump game', difficulty: 'medium', concepts: ['greedy'],
      statement: 'a[i] is the maximum jump length from index i. Starting at index 0, return true if you can reach the last index.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'canJump', params: [['a', 'int[]']], returns: 'boolean' },
      tests: [
        { args: [[2, 3, 1, 1, 4]], expect: true, sample: true }, { args: [[3, 2, 1, 0, 4]], expect: false, note: 'stuck at the 0' }, { args: [[0]], expect: true },
        { args: [[2, 0, 0]], expect: true }, { args: [[1, 0, 1]], expect: false },
      ],
      hints: ['Track the furthest index reachable so far.', 'If i is beyond it, you’re stuck.', 'Otherwise reach = max(reach, i + a[i]).'],
      approaches: [{ title: 'Furthest reach', idea: 'One sweep, one number.', code: String.raw`class Solution {
    public boolean canJump(int[] a) {
        int reach = 0;
        for (int i = 0; i < a.length; i++) {
            if (i > reach) return false;
            reach = Math.max(reach, i + a[i]);
        }
        return true;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'gy-gas', title: 'Gas station', difficulty: 'medium', concepts: ['greedy'],
      statement: 'Stations on a circle: you get gas[i] at station i and need cost[i] to drive to the next. Starting with an empty tank, return the station to start from to complete the loop, or −1. The answer is unique if it exists.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'canComplete', params: [['gas', 'int[]'], ['cost', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]], expect: 3, sample: true }, { args: [[2, 3, 4], [3, 4, 3]], expect: -1, note: 'not enough gas overall' }, { args: [[5], [4]], expect: 0 },
        { args: [[3, 1, 1], [1, 2, 2]], expect: 0 }, { args: [[1, 2], [2, 1]], expect: 1 },
      ],
      hints: ['If total gas < total cost, it’s impossible.', 'Otherwise sweep with a tank; if it goes negative at i, no start in [start, i] works.', 'Restart from i + 1 with an empty tank.'],
      approaches: [{ title: 'Reset on failure', idea: 'A failed stretch rules out every start inside it.', code: String.raw`class Solution {
    public int canComplete(int[] gas, int[] cost) {
        int total = 0, tank = 0, start = 0;
        for (int i = 0; i < gas.length; i++) {
            int d = gas[i] - cost[i];
            total += d;
            tank += d;
            if (tank < 0) { start = i + 1; tank = 0; }
        }
        return total < 0 ? -1 : start;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('gy-a-1', 'Activity selection sorts by…', ['start time', 'end time', 'duration', 'input order'], 1, 'Finishing early leaves the most room.', 'greedy'),
      choice('gy-a-2', 'For 0/1 knapsack, “best value per weight first” is…', ['optimal', 'not always optimal', 'optimal for small inputs only', 'the DP'], 1, 'Items can’t be split; DP is needed.', 'greedy'),
      output('gy-a-3', 'What does this print?', 'int[] coins = {10, 6, 1};\nint amount = 12, count = 0;\nfor (int c : coins) { count += amount / c; amount %= c; }\nSystem.out.println(count);', '3', 'Greedy takes 10 + 1 + 1, though 6 + 6 needs only 2.', 'greedy'),
      choice('gy-a-4', 'Most greedy algorithms cost…', ['O(2ⁿ)', 'O(n log n) for the sort plus O(n)', 'O(n³)', 'O(1)'], 1, 'Sort, then one sweep.', 'greedy'),
    ],
    problems: ['gy-jump'],
  },
  takeaways: [
    'Greedy = sort + one sweep + a proof.',
    'Look for a small counterexample before trusting it.',
    'When greedy fails, it’s usually DP.',
  ],
  sources: [{ title: 'Kleinberg & Tardos, Algorithm Design, Chapter 4 (Greedy algorithms)' }],
}

export const intervals: Topic = {
  id: 'intervals',
  title: 'Intervals',
  summary: 'Sort by start to merge overlapping intervals; sort by end to keep the most non-overlapping ones. Both are one sweep after the sort.',
  tagline: 'Sort, then sweep',
  hook: { big: 'a.start ≤ b.end', small: 'the overlap test behind every interval problem.' },
  terms: [
    { term: 'Overlap', def: '[a, b] and [c, d] overlap when a ≤ d and c ≤ b (for closed intervals).' },
    { term: 'Sweep line', def: 'Process events (starts and ends) in sorted order.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['greedy-basics'],
  objectives: [
    'Merge overlapping intervals',
    'Find the minimum number of removals for no overlap',
    'Choose the right sort key',
  ],
  concepts: ['greedy', 'intervals'],
  steps: {
    understand: [
      table(['Task', 'Sort by', 'Sweep keeps'], [
        ['Merge overlapping', 'start', 'the current merged interval'],
        ['Max non-overlapping / min removals', 'end', 'the last kept end'],
        ['Min arrows (points hitting all)', 'end', 'the last arrow position'],
        ['Max simultaneous (rooms)', 'events or start + heap', 'a running count'],
      ]),
      key('Touching', 'Decide whether [1, 2] and [2, 3] overlap. It depends on the problem (closed vs half-open), and changes < into ≤.'),
    ],
    logic: [
      ul([
        'Merge: if next.start ≤ cur.end, extend cur.end = max(cur.end, next.end); else push cur and start a new one.',
        'Removals: sorted by end, keep an interval if its start ≥ last kept end; otherwise remove it.',
        'Sort with Integer.compare to avoid overflow on extreme values.',
      ]),
      warn('max on merge', 'When merging, use max(cur.end, next.end): an interval can sit completely inside another.'),
    ],
    java: [
      java('Merge and minimum removals', String.raw`import java.util.*;

public class Main {
    static int[][] merge(int[][] a) {
        Arrays.sort(a, (x, y) -> Integer.compare(x[0], y[0]));
        List<int[]> out = new ArrayList<>();
        for (int[] iv : a) {
            if (!out.isEmpty() && iv[0] <= out.get(out.size() - 1)[1]) {
                int[] last = out.get(out.size() - 1);
                last[1] = Math.max(last[1], iv[1]);
            } else out.add(new int[]{iv[0], iv[1]});
        }
        return out.toArray(new int[0][]);
    }

    static int minRemovals(int[][] a) {
        Arrays.sort(a, (x, y) -> Integer.compare(x[1], y[1]));
        int removed = 0, lastEnd = Integer.MIN_VALUE;
        for (int[] iv : a) {
            if (iv[0] >= lastEnd) lastEnd = iv[1];
            else removed++;
        }
        return removed;
    }

    public static void main(String[] args) {
        System.out.println(Arrays.deepToString(merge(new int[][]{{1, 3}, {2, 6}, {8, 10}, {15, 18}})));
        System.out.println(minRemovals(new int[][]{{1, 2}, {2, 3}, {3, 4}, {1, 3}}));
    }
}`, '[[1, 6], [8, 10], [15, 18]]\n1'),
    ],
    dryrun: [
      trace(['Interval', 'Overlaps current?', 'Result so far'], [['[1, 3]', '–', '[1, 3]'], ['[2, 6]', '2 ≤ 3: yes', '[1, 6]'], ['[8, 10]', '8 > 6: no', '[1, 6] [8, 10]'], ['[15, 18]', 'no', '[1, 6] [8, 10] [15, 18]']], 'merge, sorted by start'),
      q(choice('iv-dry-1', 'Merging [1, 10] then [2, 3]: what is the merged end?', ['3', '10', '13', '2'], 1, 'max(10, 3): the second sits inside the first.', 'intervals')),
    ],
    complexity: [p('O(n log n) for the sort, O(n) for the sweep; O(n) for the output.')],
    practise: [
      q(choice('iv-p-1', 'To keep the most non-overlapping intervals, sort by…', ['start', 'end', 'length', 'nothing'], 1, 'Same as activity selection.', 'intervals')),
      q(choice('iv-p-2', 'Are [1, 2] and [2, 3] overlapping in “merge intervals” (closed)?', ['Yes: they share 2', 'No'], 0, 'They merge into [1, 3].', 'intervals')),
    ],
  },
  mistakes: [
    'Forgetting max when extending the merged end.',
    'Sorting by the wrong endpoint.',
    'Overflow in (a, b) -> a[0] − b[0] with extreme values.',
  ],
  interview: [{ q: 'Insert a new interval into a sorted, non-overlapping list?', a: 'Copy intervals ending before it, merge every interval that overlaps it into one, then copy the rest. O(n).' }],
  problems: [
    problem({
      id: 'iv-merge', title: 'Merge intervals', difficulty: 'medium', concepts: ['intervals'],
      statement: 'Merge all overlapping intervals (touching ones too) and return them sorted by start.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'merge', params: [['a', 'int[][]']], returns: 'int[][]' },
      tests: [
        { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expect: [[1, 6], [8, 10], [15, 18]], sample: true }, { args: [[[1, 4], [4, 5]]], expect: [[1, 5]], note: 'touching' },
        { args: [[[1, 4], [0, 4]]], expect: [[0, 4]], note: 'unsorted input' }, { args: [[[1, 4], [2, 3]]], expect: [[1, 4]], note: 'contained' }, { args: [[[5, 6]]], expect: [[5, 6]] },
      ],
      hints: ['Sort by start.', 'If the next start ≤ the current end, extend.', 'Extend with max, not the next end.'],
      approaches: [{ title: 'Sort + sweep', idea: 'Extend or start a new interval.', code: String.raw`import java.util.*;

class Solution {
    public int[][] merge(int[][] a) {
        Arrays.sort(a, (x, y) -> Integer.compare(x[0], y[0]));
        List<int[]> out = new ArrayList<>();
        for (int[] iv : a) {
            if (!out.isEmpty() && iv[0] <= out.get(out.size() - 1)[1]) {
                int[] last = out.get(out.size() - 1);
                last[1] = Math.max(last[1], iv[1]);
            } else out.add(new int[]{iv[0], iv[1]});
        }
        return out.toArray(new int[0][]);
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'iv-erase', title: 'Non-overlapping intervals', difficulty: 'medium', concepts: ['intervals', 'greedy'],
      statement: 'Return the minimum number of intervals to remove so the rest don’t overlap. Touching intervals ([1, 2] and [2, 3]) do not overlap.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'eraseOverlap', params: [['a', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 2], [2, 3], [3, 4], [1, 3]]], expect: 1, sample: true }, { args: [[[1, 2], [1, 2], [1, 2]]], expect: 2 }, { args: [[[1, 2], [2, 3]]], expect: 0 },
        { args: [[[0, 10], [1, 2], [3, 4], [5, 6]]], expect: 1, note: 'drop the long one' }, { args: [[[-5, -1]]], expect: 0 },
      ],
      hints: ['Keeping the most intervals = removing the fewest.', 'Sort by end; keep an interval if it starts at or after the last kept end.', 'Count the rest.'],
      approaches: [{ title: 'Earliest end first', idea: 'Activity selection in disguise.', code: String.raw`import java.util.*;

class Solution {
    public int eraseOverlap(int[][] a) {
        Arrays.sort(a, (x, y) -> Integer.compare(x[1], y[1]));
        int removed = 0;
        long lastEnd = Long.MIN_VALUE;
        for (int[] iv : a) {
            if (iv[0] >= lastEnd) lastEnd = iv[1];
            else removed++;
        }
        return removed;
    }
}`, time: 'O(n log n)', space: 'O(1)' }],
      expected: { time: 'O(n log n)', space: 'O(1)' },
    }),
    problem({
      id: 'iv-arrows', title: 'Minimum arrows', difficulty: 'medium', concepts: ['intervals', 'greedy'],
      statement: 'Each balloon covers [start, end] on a line. An arrow shot at x bursts every balloon with start ≤ x ≤ end. Return the minimum arrows to burst all.',
      constraints: ['1 ≤ n ≤ 10⁵', 'values span the full int range'],
      sig: { name: 'minArrows', params: [['points', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[10, 16], [2, 8], [1, 6], [7, 12]]], expect: 2, sample: true }, { args: [[[1, 2], [3, 4], [5, 6], [7, 8]]], expect: 4 }, { args: [[[1, 2], [2, 3], [3, 4], [4, 5]]], expect: 2, note: 'touching shares an arrow' },
        { args: [[[1, 2]]], expect: 1 }, { args: [[[-2147483648, 2147483647]]], expect: 1, note: 'extreme values' },
      ],
      hints: ['Sort by end.', 'Shoot at the first balloon’s end; it bursts everything starting at or before that point.', 'A balloon starting after the last arrow needs a new arrow at its end.'],
      approaches: [{ title: 'Shoot at the earliest end', idea: 'Each arrow goes as far right as possible.', code: String.raw`import java.util.*;

class Solution {
    public int minArrows(int[][] points) {
        Arrays.sort(points, (x, y) -> Integer.compare(x[1], y[1]));
        int arrows = 1;
        int pos = points[0][1];
        for (int[] p : points) {
            if (p[0] > pos) { arrows++; pos = p[1]; }
        }
        return arrows;
    }
}`, time: 'O(n log n)', space: 'O(1)' }],
      expected: { time: 'O(n log n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('iv-a-1', 'Merging intervals sorts by…', ['end', 'start', 'length', 'nothing'], 1, 'Overlaps are then adjacent.', 'intervals'),
      choice('iv-a-2', 'Interval problems usually cost…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 1, 'The sort dominates.', 'intervals'),
      output('iv-a-3', 'What does this print?', 'int[][] a = {{1, 5}, {6, 8}, {2, 3}};\njava.util.Arrays.sort(a, (x, y) -> Integer.compare(x[1], y[1]));\nint kept = 0, end = Integer.MIN_VALUE;\nfor (int[] iv : a) if (iv[0] >= end) { kept++; end = iv[1]; }\nSystem.out.println(kept);', '2', 'Sorted by end: [2, 3], [1, 5], [6, 8]; keep [2, 3] and [6, 8].', 'intervals'),
      choice('iv-a-4', 'Why compare with Integer.compare instead of subtraction?', ['Style', 'Subtraction can overflow with extreme values', 'Speed', 'Java requires it'], 1, '2147483647 − (−2147483648) wraps.', 'intervals'),
    ],
    problems: ['iv-merge'],
  },
  takeaways: [
    'Merge: sort by start, extend with max.',
    'Keep most / remove fewest / arrows: sort by end.',
    'Decide whether touching counts as overlap.',
  ],
  sources: [{ title: 'LeetCode 56 / 435 / 452 (classic problems)', url: 'https://leetcode.com/problems/merge-intervals/' }],
}

export const huffman: Topic = {
  id: 'huffman',
  title: 'Huffman coding',
  summary: 'Give frequent symbols short bit codes: repeatedly merge the two least frequent items with a min-heap. The total merge cost equals the encoded length.',
  tagline: 'Short codes for common symbols',
  hook: { big: '224 bits', small: 'instead of 300 for the classic 100-character example.' },
  terms: [
    { term: 'Prefix code', def: 'No code is a prefix of another, so decoding is unambiguous.' },
    { term: 'Merge cost', def: 'The weight of each new combined node; their sum is the total encoded length.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['greedy-basics', 'priority-queue'],
  objectives: [
    'Build a Huffman tree with a priority queue',
    'Read codes from the tree',
    'Solve “merge with minimum total cost” problems',
  ],
  concepts: ['greedy', 'heaps'],
  steps: {
    understand: [
      p('Put every symbol in a min-heap by frequency. Repeatedly take the two smallest, join them under a new node whose weight is their sum, and push it back. Left edges are 0 and right edges are 1. Rare symbols get merged early and end up deep (long codes); frequent ones stay shallow.'),
      key('Why it’s optimal', 'The two rarest symbols can always be siblings at the deepest level of some optimal tree (an exchange argument), so merging them first is safe.'),
    ],
    logic: [
      ul([
        'Total encoded bits = Σ freq × depth = sum of all merge weights.',
        'With one distinct symbol, use a 1-bit code (the tree has no edges).',
        'The same greedy solves “join ropes/sticks with minimum total cost”.',
      ]),
      warn('Ties', 'Different tie-breaking gives different codes with the same total length. Don’t expect one exact set of codes unless the order is specified.'),
    ],
    java: [
      java('Building codes', String.raw`import java.util.*;

public class Main {
    static class Node {
        int w; char ch; Node l, r;
        Node(int w, char ch) { this.w = w; this.ch = ch; }
        Node(Node l, Node r) { this.w = l.w + r.w; this.l = l; this.r = r; }
    }

    static void codes(Node n, String path, Map<Character, String> out) {
        if (n.l == null) { out.put(n.ch, path.isEmpty() ? "0" : path); return; }
        codes(n.l, path + "0", out);
        codes(n.r, path + "1", out);
    }

    public static void main(String[] args) {
        char[] cs = {'a', 'b', 'c', 'd', 'e', 'f'};
        int[] fs = {5, 9, 12, 13, 16, 45};
        PriorityQueue<Node> pq = new PriorityQueue<>((x, y) -> Integer.compare(x.w, y.w));
        for (int i = 0; i < cs.length; i++) pq.offer(new Node(fs[i], cs[i]));
        int cost = 0;
        while (pq.size() > 1) {
            Node a = pq.poll(), b = pq.poll();
            cost += a.w + b.w;
            pq.offer(new Node(a, b));
        }
        Map<Character, String> out = new TreeMap<>();
        codes(pq.poll(), "", out);
        System.out.println(out);
        System.out.println(cost);
    }
}`, '{a=1100, b=1101, c=100, d=101, e=111, f=0}\n224'),
    ],
    dryrun: [
      trace(['Merge', 'New weight', 'Heap after'], [['5 + 9', '14', '12, 13, 14, 16, 45'], ['12 + 13', '25', '14, 16, 25, 45'], ['14 + 16', '30', '25, 30, 45'], ['25 + 30', '55', '45, 55'], ['45 + 55', '100', '100']], 'sum of new weights = 224'),
      q(choice('hf-dry-1', 'Why does f get a 1-bit code?', ['It’s last alphabetically', 'It’s so frequent it is merged only at the very end', 'Random', 'It’s the first symbol'], 1, 'Frequent symbols stay near the root.', 'greedy')),
    ],
    complexity: [p('n − 1 merges, each O(log n): O(n log n) time, O(n) space.')],
    practise: [
      q(choice('hf-p-1', 'Fixed-length codes for 6 symbols need how many bits each?', ['2', '3', '6', '1'], 1, '2³ = 8 ≥ 6.', 'greedy')),
      q(choice('hf-p-2', 'Join sticks 2, 4, 3 with cost = the sum of the two joined. The minimum total is…', ['9', '14', '15', '18'], 1, '2 + 3 = 5, then 5 + 4 = 9: total 14.', 'greedy')),
    ],
  },
  mistakes: [
    'Merging the two largest instead of the two smallest.',
    'Forgetting the single-symbol case.',
    'Expecting one exact code table when ties exist.',
  ],
  interview: [{ q: 'Why must Huffman codes be prefix-free?', a: 'So a bit stream decodes without separators: walk the tree from the root and output a symbol at each leaf.' }],
  problems: [
    problem({
      id: 'hf-sticks', title: 'Join sticks', difficulty: 'medium', concepts: ['greedy', 'heaps'],
      statement: 'Joining two sticks of lengths x and y costs x + y and gives one stick of x + y. Return the minimum total cost to join all sticks into one.',
      constraints: ['1 ≤ n ≤ 10⁴', '1 ≤ length ≤ 10⁴'],
      sig: { name: 'connectSticks', params: [['sticks', 'int[]']], returns: 'int' },
      tests: [
        { args: [[2, 4, 3]], expect: 14, sample: true }, { args: [[1, 8, 3, 5]], expect: 30 }, { args: [[5]], expect: 0, note: 'nothing to join' },
        { args: [[1, 1, 1, 1]], expect: 8 }, { args: [[3, 3, 3]], expect: 15 },
      ],
      hints: ['Early joins are paid for again in every later join.', 'So join the two shortest first.', 'A min-heap gives them each time.'],
      approaches: [{ title: 'Huffman merge', idea: 'Two smallest, repeatedly.', code: String.raw`import java.util.*;

class Solution {
    public int connectSticks(int[] sticks) {
        PriorityQueue<Integer> pq = new PriorityQueue<>();
        for (int s : sticks) pq.offer(s);
        int cost = 0;
        while (pq.size() > 1) {
            int joined = pq.poll() + pq.poll();
            cost += joined;
            pq.offer(joined);
        }
        return cost;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'hf-bits', title: 'Huffman length', difficulty: 'medium', concepts: ['greedy', 'heaps'],
      statement: 'Return the number of bits needed to encode text with an optimal Huffman code. If the text has only one distinct character, each character takes 1 bit.',
      constraints: ['1 ≤ |text| ≤ 10⁵', 'lowercase letters'],
      sig: { name: 'huffmanBits', params: [['text', 'String']], returns: 'int' },
      tests: [
        { args: ['aaabbc'], expect: 9, sample: true }, { args: ['aaaa'], expect: 4, note: 'one distinct character' }, { args: ['abc'], expect: 5 },
        { args: ['abracadabra'], expect: 23 }, { args: ['ab'], expect: 2 },
      ],
      hints: ['Count the frequencies.', 'Total bits = sum of all merge weights.', 'Handle the single-character case separately.'],
      approaches: [{ title: 'Sum of merges', idea: 'Σ freq × depth equals the merge total.', code: String.raw`import java.util.*;

class Solution {
    public int huffmanBits(String text) {
        int[] f = new int[26];
        for (char c : text.toCharArray()) f[c - 'a']++;
        PriorityQueue<Integer> pq = new PriorityQueue<>();
        for (int x : f) if (x > 0) pq.offer(x);
        if (pq.size() == 1) return text.length();
        int bits = 0;
        while (pq.size() > 1) {
            int m = pq.poll() + pq.poll();
            bits += m;
            pq.offer(m);
        }
        return bits;
    }
}`, time: 'O(n + k log k)', space: 'O(k)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('hf-a-1', 'Huffman merges…', ['the two largest', 'the two smallest', 'neighbours in input order', 'random pairs'], 1, 'Rare symbols go deepest.', 'greedy'),
      choice('hf-a-2', 'Total encoded length equals…', ['the number of symbols', 'the sum of merge weights', 'n log n', 'the largest frequency'], 1, 'Each merge adds one bit to every symbol below it.', 'greedy'),
      choice('hf-a-3', 'Huffman’s running time with a heap is…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)'], 1, 'n − 1 merges of O(log n).', 'heaps'),
      choice('hf-a-4', 'A prefix code means…', ['codes are sorted', 'no code begins another code', 'codes have equal length', 'codes are binary numbers'], 1, 'Decoding needs no separators.', 'greedy'),
    ],
    problems: ['hf-sticks'],
  },
  takeaways: [
    'Min-heap; merge the two smallest; repeat.',
    'Total cost = Σ merges = Σ freq × depth.',
    'Same greedy for joining sticks or files cheaply.',
  ],
  sources: [{ title: 'Huffman, “A method for the construction of minimum-redundancy codes” (1952)' }],
}

export const GREEDY = [greedyBasics, intervals, huffman]
