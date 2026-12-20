import type { Topic } from '@/lib/learn/types'

import { choice, java, key, order, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const patterns: Topic = {
  id: 'patterns',
  title: 'The pattern catalogue',
  summary: 'Most interview problems are a known pattern in disguise. Read the constraints for the target complexity, scan the wording for signals, and the pattern usually picks itself.',
  tagline: 'Signals in, pattern out',
  hook: { big: '15', small: 'signal → pattern rows: a map of this whole course.' },
  terms: [
    { term: 'Signal', def: 'A phrase or constraint that points to a technique: “contiguous”, “sorted”, “k-th”, “n ≤ 20”.' },
    { term: 'Target complexity', def: 'The fastest growth the constraints allow, e.g. n ≤ 10⁵ → O(n log n).' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['binary-search', 'variable-window', 'hash-tables', 'bfs', 'dp-intro'],
  objectives: [
    'Map common signals to the right technique',
    'Use constraints to rule approaches in or out',
    'Fall back to brute force, then remove repeated work',
  ],
  concepts: ['patterns'],
  steps: {
    understand: [
      p('Before thinking about code, answer two questions: how fast must it be (from the constraints), and what does the wording promise (sorted? contiguous? all combinations?). This table is the map of the course.'),
      table(['Signal', 'Pattern'], [
        ['Sorted input; find a value or boundary', 'Binary search'],
        ['“Smallest x such that it works”, and works is monotone', 'Binary search on the answer'],
        ['Pair or triple with a target sum', 'Two pointers (sorted) or hashing'],
        ['Longest / shortest contiguous subarray or substring', 'Sliding window'],
        ['Subarray sum equals k; many range sums', 'Prefix sums (+ hash map)'],
        ['Next greater or smaller element', 'Monotonic stack'],
        ['Top k, k-th largest, running median', 'Heap'],
        ['All subsets, permutations, combinations; n ≤ 20', 'Backtracking or bitmask'],
        ['Fewest steps, unweighted graph or grid', 'BFS'],
        ['Connected groups, merging sets', 'DFS or union-find'],
        ['Tasks with dependencies', 'Topological sort'],
        ['Count ways or best cost with overlapping subproblems', 'Dynamic programming'],
        ['Intervals; a locally best choice is safe', 'Greedy (usually sort first)'],
        ['Prefix lookups over many words', 'Trie'],
        ['Range queries with point updates', 'Fenwick or segment tree'],
      ]),
      key('Constraints first', 'n ≤ 20 → exponential; n ≤ 10³ → O(n²); n ≤ 10⁵ → O(n log n); n ≤ 10⁷ → O(n); n up to 10¹⁸ → O(log n).'),
    ],
    logic: [
      ul([
        'Restate input and output in one sentence.',
        'Turn the constraints into a target complexity.',
        'Scan the wording for signals and list the candidate patterns.',
        'No match? Write the brute force, find the repeated work, and remove it.',
        'Check the chosen pattern on a small example before coding.',
      ]),
      warn('Do not force a pattern', 'A sliding window needs validity to change monotonically as the window grows. If it does not, the window is wrong even if the problem says “subarray”.'),
    ],
    java: [
      java('Same question, different signal', String.raw`import java.util.*;

public class Main {
    static int[] sortedPair(int[] a, int t) {
        int i = 0, j = a.length - 1;
        while (i < j) {
            int s = a[i] + a[j];
            if (s == t) return new int[]{i, j};
            if (s < t) i++; else j--;
        }
        return new int[0];
    }

    static int[] hashPair(int[] a, int t) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < a.length; i++) {
            Integer j = seen.get(t - a[i]);
            if (j != null) return new int[]{j, i};
            seen.put(a[i], i);
        }
        return new int[0];
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(sortedPair(new int[]{1, 3, 4, 6, 9}, 10)));
        System.out.println(Arrays.toString(hashPair(new int[]{9, 4, 1, 6, 3}, 10)));
    }
}`, '[0, 4]\n[0, 2]'),
    ],
    dryrun: [
      trace(['Step', 'Reading “longest substring with at most k distinct characters”'], [['Constraints', 'n ≤ 10⁵ → aim for O(n) or O(n log n)'], ['Signals', '“substring” = contiguous; “longest … at most k” = a limit on the window'], ['Check', 'Shrinking from the left never adds distinct characters → validity is monotone'], ['Pattern', 'Variable sliding window with a count map']]),
      q(choice('pat-dry-1', 'Which signal rules out a sliding window here?', ['None: removing from the left can only fix the window', 'The word “longest”', 'n ≤ 10⁵', 'Characters are letters'], 0, 'The window works because shrinking always moves towards valid.', 'patterns')),
    ],
    complexity: [p('Pattern choice is the complexity choice: match the target from the constraints first, then pick among the patterns that reach it.')],
    practise: [
      q(choice('pat-p-1', '“Return the k most frequent words.” Best first idea?', ['Count with a hash map, then a size-k heap', 'Binary search', 'Two pointers', 'Union-find'], 0, 'Counting is hashing; “top k” is a heap.', 'patterns')),
      q(choice('pat-p-2', '“Minimum days so that m bouquets can be made”, and more days never hurts. Pattern?', ['Binary search on the answer', 'DP over days', 'BFS', 'Monotonic stack'], 0, 'Feasibility is monotone in the number of days.', 'patterns')),
    ],
  },
  mistakes: [
    'Coding before reading the constraints.',
    'Forcing a familiar pattern that the problem does not fit.',
    'Skipping the brute force and getting stuck on the clever solution.',
  ],
  interview: [{ q: 'You do not recognise the pattern. What now?', a: 'Say the brute force and its cost out loud, find the repeated or wasted work, and remove it: that path leads to most optimal solutions.' }],
  problems: [
    problem({
      id: 'pat-longest-ones', title: 'Max consecutive ones with k flips', difficulty: 'medium', concepts: ['patterns', 'sliding-window'],
      statement: 'nums contains only 0s and 1s. You may flip at most k zeros to ones. Return the length of the longest run of ones you can get.',
      constraints: ['1 ≤ n ≤ 10⁵', '0 ≤ k ≤ n'],
      sig: { name: 'longestOnes', params: [['nums', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2], expect: 6, sample: true },
        { args: [[0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], 3], expect: 10 },
        { args: [[0, 0, 0], 0], expect: 0 }, { args: [[1, 1], 0], expect: 2 }, { args: [[0], 1], expect: 1 },
      ],
      hints: ['Signal: longest contiguous run with a limit → sliding window.', 'The window is valid while it holds at most k zeros.', 'Grow right; while zeros > k, move left.'],
      approaches: [{ title: 'Variable window', idea: 'Count zeros inside the window.', code: String.raw`class Solution {
    public int longestOnes(int[] nums, int k) {
        int left = 0, zeros = 0, best = 0;
        for (int right = 0; right < nums.length; right++) {
            if (nums[right] == 0) zeros++;
            while (zeros > k) if (nums[left++] == 0) zeros--;
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'pat-search-matrix', title: 'Search a sorted matrix', difficulty: 'medium', concepts: ['patterns', 'binary-search'],
      statement: 'Each row is sorted, and each row’s first value is greater than the previous row’s last. Return true if target is in the matrix. Aim for O(log(m · n)).',
      constraints: ['1 ≤ m, n ≤ 100'],
      sig: { name: 'searchMatrix', params: [['matrix', 'int[][]'], ['target', 'int']], returns: 'boolean' },
      tests: [
        { args: [[[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], 3], expect: true, sample: true },
        { args: [[[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], 13], expect: false },
        { args: [[[1]], 1], expect: true }, { args: [[[1]], 2], expect: false }, { args: [[[1, 3]], 3], expect: true },
      ],
      hints: ['Signal: sorted → binary search.', 'Read the rows end to end: it is one sorted list of m · n values.', 'Index k maps to matrix[k / n][k % n].'],
      approaches: [{ title: 'Binary search on a flat index', idea: 'Treat the matrix as one sorted array.', code: String.raw`class Solution {
    public boolean searchMatrix(int[][] matrix, int target) {
        int m = matrix.length, n = matrix[0].length;
        int lo = 0, hi = m * n - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int v = matrix[mid / n][mid % n];
            if (v == target) return true;
            if (v < target) lo = mid + 1; else hi = mid - 1;
        }
        return false;
    }
}`, time: 'O(log(m · n))', space: 'O(1)' }],
      expected: { time: 'O(log(m · n))', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('pat-a-1', '“Next greater element for every position.” Pattern?', ['Monotonic stack', 'Heap', 'Union-find', 'Trie'], 0, 'Each element is pushed and popped once.', 'patterns'),
      choice('pat-a-2', 'n ≤ 20 and “return all valid combinations” suggests…', ['backtracking', 'binary search', 'a segment tree', 'greedy'], 0, 'Exponential output needs exponential search.', 'patterns'),
      choice('pat-a-3', 'Fewest moves in an unweighted grid:', ['DFS', 'BFS', 'Dijkstra with a heap is required', 'DP over rows'], 1, 'BFS visits cells in order of distance.', 'patterns'),
      choice('pat-a-4', 'n ≤ 10⁵ rules out…', ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'], 2, '10¹⁰ steps is far too slow.', 'patterns'),
    ],
    problems: ['pat-longest-ones'],
  },
  takeaways: [
    'Constraints give the target complexity.',
    'Wording gives the signals; signals give the pattern.',
    'No pattern? Brute force, then remove repeated work.',
  ],
  sources: [{ title: 'Skiena, The Algorithm Design Manual (3rd ed.), part II: the catalogue' }],
}

export const interviewLoop: Topic = {
  id: 'interview-loop',
  title: 'The interview loop',
  summary: 'Clarify, work an example, state the brute force, optimise, code, test, analyse. Doing these steps out loud, in order, is most of what a coding interview grades.',
  tagline: 'Think out loud, in order',
  hook: { big: '45 min', small: 'is enough when you know where each minute goes.' },
  terms: [
    { term: 'Clarifying question', def: 'A question that pins down inputs, edge cases or output format before you design.' },
    { term: 'Edge case', def: 'An input at a boundary: empty, one element, all equal, negative, maximum size.' },
  ],
  minutes: 20,
  difficulty: 'medium',
  prerequisites: ['patterns'],
  objectives: [
    'Run the seven-step loop in order',
    'Ask clarifying questions that change the design',
    'Test your own code with targeted edge cases',
  ],
  concepts: ['interview'],
  steps: {
    understand: [
      p('Interviewers score how you reach a solution, not only whether you do. A steady loop keeps you moving when you are stuck and makes your thinking visible.'),
      table(['Minutes', 'Step', 'Say out loud'], [
        ['0–5', 'Clarify', 'Input sizes, duplicates, negatives, empty input, output format'],
        ['5–10', 'Example + brute force', 'A small example by hand, then the simplest correct idea and its cost'],
        ['10–20', 'Optimise', 'Where the brute force repeats work; which pattern removes it'],
        ['20–35', 'Code', 'Clear names, one function at a time'],
        ['35–40', 'Test', 'Walk the example through the code, then edge cases'],
        ['40–45', 'Analyse', 'Time and space, and the follow-ups you would try'],
      ]),
      key('Silence is the enemy', 'If you are stuck, say what you are trying and why it fails. Interviewers can only help with a thought they hear.'),
    ],
    logic: [
      ul([
        'Clarify: empty input? duplicates? negatives? sorted? value range?',
        'Example: pick one small and one tricky case, solve them by hand.',
        'Brute force: state it and its complexity before improving.',
        'Optimise: name the bottleneck, then the pattern that removes it.',
        'Test: trace one example line by line, then run the edge cases.',
      ]),
      warn('Do not start coding at minute 2', 'Coding before agreeing on the approach is the most common way to run out of time with a wrong solution.'),
    ],
    java: [
      java('Test your own code', String.raw`import java.util.*;

public class Main {
    // Second largest distinct value, or -1 if there is none (values are ≥ 0).
    static int secondLargest(int[] a) {
        int first = -1, second = -1;
        for (int x : a) {
            if (x > first) { second = first; first = x; }
            else if (x < first && x > second) second = x;
        }
        return second;
    }

    static void check(int[] a, int want) {
        int got = secondLargest(a);
        System.out.println(Arrays.toString(a) + " -> " + got + (got == want ? " ok" : " WRONG, want " + want));
    }

    public static void main(String[] args) {
        check(new int[]{3, 1, 2}, 2);
        check(new int[]{5, 5, 4}, 4);
        check(new int[]{7}, -1);
        check(new int[]{}, -1);
        check(new int[]{1, 2, 3, 3}, 2);
    }
}`, '[3, 1, 2] -> 2 ok\n[5, 5, 4] -> 4 ok\n[7] -> -1 ok\n[] -> -1 ok\n[1, 2, 3, 3] -> 2 ok'),
    ],
    dryrun: [
      trace(['Clarifying question', 'Why it changes the code'], [['Duplicates allowed?', '[5, 5, 4]: is the answer 5 or 4?'], ['Empty or one element?', 'You need a defined “no answer” value'], ['Negative values?', 'The −1 sentinel stops working'], ['Size of n?', 'Sorting (O(n log n)) vs one pass (O(n))']], 'For “find the second largest value”'),
      q(choice('il-dry-1', 'The interviewer says values can be negative. What must change in secondLargest?', ['The −1 sentinel: use Integer.MIN_VALUE or a flag', 'Nothing', 'Sort the array first', 'Use a HashSet'], 0, 'A real value of −1 would be confused with “none”.', 'interview')),
    ],
    complexity: [p('Always finish with time and space, and say which input is the worst case. Mention a trade-off if one exists (more memory for less time).')],
    practise: [
      q(order('il-p-1', 'Put the loop in order.', ['Clarify', 'Example and brute force', 'Optimise', 'Code', 'Test', 'Analyse'], 'Agree on the problem and approach before writing code, and test before analysing.', 'interview')),
      q(choice('il-p-2', 'Your code is written with 8 minutes left. Next?', ['Trace an example through it, then edge cases', 'Start a second solution', 'Ask if you passed', 'Rewrite variable names'], 0, 'Finding your own bug scores far better than the interviewer finding it.', 'interview')),
    ],
  },
  mistakes: [
    'Coding before the approach is agreed.',
    'Thinking in silence for minutes at a time.',
    'Declaring “done” without tracing a single test.',
  ],
  interview: [{ q: 'The interviewer gives a hint. How do you take it?', a: 'Repeat it in your own words, say how it changes your approach, and continue. Hints are expected; ignoring them is the mistake.' }],
  problems: [
    problem({
      id: 'il-product', title: 'Product of array except self', difficulty: 'medium', concepts: ['interview', 'prefix-sums'],
      statement: 'Return an array where answer[i] is the product of every element except nums[i]. Do not use division. Aim for O(n).',
      constraints: ['2 ≤ n ≤ 10⁵', 'every prefix and suffix product fits in int'],
      sig: { name: 'productExceptSelf', params: [['nums', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[1, 2, 3, 4]], expect: [24, 12, 8, 6], sample: true }, { args: [[-1, 1, 0, -3, 3]], expect: [0, 0, 9, 0, 0], note: 'a zero' },
        { args: [[2, 3]], expect: [3, 2] }, { args: [[0, 0]], expect: [0, 0] }, { args: [[5, 1, 1]], expect: [1, 5, 5] },
      ],
      hints: ['Clarify: why no division? Zeros break it.', 'answer[i] = (product left of i) × (product right of i).', 'Fill left products in one pass, multiply in right products in a second pass.'],
      approaches: [{ title: 'Prefix and suffix products', idea: 'Two passes, output array reused.', code: String.raw`class Solution {
    public int[] productExceptSelf(int[] nums) {
        int n = nums.length;
        int[] ans = new int[n];
        ans[0] = 1;
        for (int i = 1; i < n; i++) ans[i] = ans[i - 1] * nums[i - 1];
        int right = 1;
        for (int i = n - 1; i >= 0; i--) {
            ans[i] *= right;
            right *= nums[i];
        }
        return ans;
    }
}`, time: 'O(n)', space: 'O(1) extra' }],
      expected: { time: 'O(n)', space: 'O(1) extra' },
    }),
    problem({
      id: 'il-majority', title: 'Majority element', difficulty: 'easy', concepts: ['interview'],
      statement: 'One value appears more than n / 2 times. Return it. Aim for O(n) time and O(1) space.',
      constraints: ['1 ≤ n ≤ 5·10⁴', 'a majority element always exists'],
      sig: { name: 'majorityElement', params: [['nums', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 2, 3]], expect: 3, sample: true }, { args: [[2, 2, 1, 1, 1, 2, 2]], expect: 2 }, { args: [[1]], expect: 1 },
        { args: [[-1, -1, 2]], expect: -1, note: 'negative values' }, { args: [[6, 5, 5]], expect: 5 },
      ],
      hints: ['Brute force: count with a hash map, O(n) space. Can you drop the map?', 'Pair each majority vote with a different vote: the majority survives.', 'Boyer–Moore: keep a candidate and a count; same +1, different −1, count 0 → new candidate.'],
      approaches: [
        { title: 'Hash map counts', idea: 'The brute force you state first.', code: String.raw`import java.util.*;

class Solution {
    public int majorityElement(int[] nums) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int x : nums) if (count.merge(x, 1, Integer::sum) > nums.length / 2) return x;
        return -1;
    }
}`, time: 'O(n)', space: 'O(n)' },
        { title: 'Boyer–Moore voting', idea: 'Cancel pairs of different values.', code: String.raw`class Solution {
    public int majorityElement(int[] nums) {
        int cand = 0, count = 0;
        for (int x : nums) {
            if (count == 0) cand = x;
            count += x == cand ? 1 : -1;
        }
        return cand;
    }
}`, time: 'O(n)', space: 'O(1)' },
      ],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('il-a-1', 'The first thing to do after hearing the problem:', ['Write code', 'Ask clarifying questions', 'Give the optimal complexity', 'Draw a tree'], 1, 'Pin down inputs and edge cases before designing.', 'interview'),
      choice('il-a-2', 'Why state the brute force first?', ['It shows a correct baseline and its cost to improve on', 'Interviewers want slow code', 'It is always accepted', 'To fill time'], 0, 'It proves you understand the problem and gives a starting point.', 'interview'),
      choice('il-a-3', 'Which is the most useful edge case for “second largest”?', ['[5, 5, 4]', '[1, 2, 3]', '[3, 2, 1]', '[10, 20]'], 0, 'Duplicates of the maximum are where naive code breaks.', 'interview'),
      choice('il-a-4', 'You are stuck. Best move?', ['Stay silent and think', 'Say what you tried and where it fails', 'Change topic', 'Give up'], 1, 'A visible thought lets the interviewer steer you.', 'interview'),
    ],
    problems: ['il-product'],
  },
  takeaways: [
    'Clarify → example → brute force → optimise → code → test → analyse.',
    'Talk through every step, especially when stuck.',
    'Test your own code before saying “done”.',
  ],
  sources: [{ title: 'McDowell, Cracking the Coding Interview (6th ed.), ch. VII: Technical Questions' }],
}

export const timedSets: Topic = {
  id: 'timed-sets',
  title: 'Timed problem sets',
  summary: 'Speed and recall come from solving mixed problems against a clock, without knowing which topic they are from, then re-solving the misses on a schedule.',
  tagline: 'Practise the way you will be tested',
  hook: { big: '1 · 3 · 7', small: 'days later: re-solve every miss, from memory, against the clock.' },
  terms: [
    { term: 'Mixed set', def: 'Problems from different topics, so you must recognise the pattern yourself.' },
    { term: 'Spaced re-solve', def: 'Solving a missed problem again after growing gaps of time.' },
  ],
  minutes: 60,
  difficulty: 'medium',
  prerequisites: ['interview-loop'],
  objectives: [
    'Run a timed set with fixed rules',
    'Budget time per problem by difficulty',
    'Log misses and re-solve them on a schedule',
  ],
  concepts: ['practice'],
  steps: {
    understand: [
      p('Practising one topic at a time hides the hardest part of an interview: deciding which pattern applies. Timed mixed sets train exactly that. The three problems below are your first set; the others are from earlier modules of this course.'),
      table(['Set', 'Problems', 'Time'], [
        ['A: warm-up', 'Best time to buy and sell, Island perimeter (below)', '25 min'],
        ['B: core', 'Word break (below), Merge intervals, Number of islands', '60 min'],
        ['C: mixed review', 'Top k frequent, Coin change, Longest substring without repeats', '60 min'],
      ]),
      key('The rules', 'Timer on. No hints for the first 15 minutes of a problem. When time is up, stop, study the solution, and log it.'),
    ],
    logic: [
      ul([
        'Budget: easy 15 min, medium 25 min, hard 40 min.',
        'Read constraints first; decide the target complexity before the pattern.',
        'Log each problem: pattern, time taken, solved or not, the one mistake that cost most.',
        'Re-solve every miss 1, 3 and 7 days later, from a blank editor.',
      ]),
      warn('Do not peek early', 'Opening the solution at minute 5 trains reading, not solving. Struggle until the rule says you may stop.'),
    ],
    java: [
      java('Will it fit in time?', String.raw`public class Main {
    static String verdict(double ops) {
        return ops <= 1e8 ? "fits" : "too slow";
    }

    public static void main(String[] args) {
        int n = 100_000;
        double nLogN = n * (Math.log(n) / Math.log(2));
        System.out.println("O(n log n) at n = 1e5: " + verdict(nLogN));
        System.out.println("O(n^2)     at n = 1e5: " + verdict((double) n * n));
        n = 20;
        System.out.println("O(2^n * n) at n = 20:  " + verdict(Math.pow(2, n) * n));
    }
}`, 'O(n log n) at n = 1e5: fits\nO(n^2)     at n = 1e5: too slow\nO(2^n * n) at n = 20:  fits'),
    ],
    dryrun: [
      trace(['Problem', 'Pattern', 'Time', 'Result', 'Re-solve on'], [['Best time to buy and sell', 'running minimum', '9 min', 'solved', '–'], ['Island perimeter', 'grid counting', '18 min', 'solved late', 'day 3'], ['Word break', 'DP on prefixes', '25 min', 'missed: tried greedy', 'days 1, 3, 7']], 'An example log after set A and part of B'),
      q(choice('tms-dry-1', 'From this log, what should the next session start with?', ['Re-solving Word break from a blank editor', 'Three new easy problems', 'Reading the DP chapter again only', 'Nothing; two out of three is fine'], 0, 'Misses are the highest-value practice; re-solve them first.', 'practice')),
    ],
    complexity: [p('About 10⁸ simple operations per second is the working estimate; let it pick between approaches before you write any code.')],
    practise: [
      q(choice('tms-p-1', 'Why mix topics in a timed set?', ['To practise recognising which pattern applies', 'Mixed sets are easier', 'To finish faster', 'It does not matter'], 0, 'In an interview nobody tells you the topic.', 'practice')),
      q(output('tms-p-2', 'What does this print?', 'int easy = 15, medium = 25, hard = 40;\nSystem.out.println(2 * easy + medium + " min");', '55 min', '2 · 15 + 25 = 55, then joined with " min".', 'practice')),
    ],
  },
  mistakes: [
    'Only practising problems from the topic just studied.',
    'Opening hints or solutions before the time rule allows.',
    'Never re-solving misses, so the same mistakes repeat.',
  ],
  interview: [{ q: 'How did you prepare?', a: 'Timed mixed sets, a log of misses with the pattern I missed, and re-solving each miss from memory a few days later.' }],
  problems: [
    problem({
      id: 'tms-best-time', title: 'Best time to buy and sell', difficulty: 'easy', concepts: ['practice', 'arrays'],
      statement: 'prices[i] is a stock’s price on day i. Buy on one day and sell on a later day. Return the largest profit, or 0 if no profit is possible. Budget: 15 minutes.',
      constraints: ['1 ≤ n ≤ 10⁵', '0 ≤ prices[i] ≤ 10⁴'],
      sig: { name: 'maxProfit', params: [['prices', 'int[]']], returns: 'int' },
      tests: [
        { args: [[7, 1, 5, 3, 6, 4]], expect: 5, sample: true }, { args: [[7, 6, 4, 3, 1]], expect: 0, note: 'falling prices' },
        { args: [[1]], expect: 0 }, { args: [[2, 4, 1]], expect: 2 }, { args: [[3, 3, 5, 0, 0, 3, 1, 4]], expect: 4 },
      ],
      hints: ['Brute force: every pair (buy, sell), O(n²). n = 10⁵ says that is too slow.', 'For each sell day, the best buy day is the cheapest day before it.', 'Track the running minimum and the best difference.'],
      approaches: [{ title: 'Running minimum', idea: 'One pass, two variables.', code: String.raw`class Solution {
    public int maxProfit(int[] prices) {
        int min = Integer.MAX_VALUE, best = 0;
        for (int p : prices) {
            min = Math.min(min, p);
            best = Math.max(best, p - min);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'tms-island-perimeter', title: 'Island perimeter', difficulty: 'easy', concepts: ['practice', 'grids'],
      statement: 'grid has 1 for land and 0 for water, and contains exactly one island (no lakes). Return the island’s perimeter. Budget: 15 minutes.',
      constraints: ['1 ≤ rows, cols ≤ 100'],
      sig: { name: 'islandPerimeter', params: [['grid', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[0, 1, 0, 0], [1, 1, 1, 0], [0, 1, 0, 0], [1, 1, 0, 0]]], expect: 16, sample: true },
        { args: [[[1]]], expect: 4 }, { args: [[[1, 0]]], expect: 4 }, { args: [[[1, 1]]], expect: 6 }, { args: [[[1, 1], [1, 1]]], expect: 8 },
      ],
      hints: ['No search needed: count instead.', 'Each land cell adds 4 edges.', 'Each pair of adjacent land cells hides 2 edges: check only right and down neighbours to count each pair once.'],
      approaches: [{ title: 'Count cells and shared edges', idea: '4 · cells − 2 · shared.', code: String.raw`class Solution {
    public int islandPerimeter(int[][] grid) {
        int cells = 0, shared = 0;
        for (int r = 0; r < grid.length; r++)
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == 0) continue;
                cells++;
                if (r + 1 < grid.length && grid[r + 1][c] == 1) shared++;
                if (c + 1 < grid[0].length && grid[r][c + 1] == 1) shared++;
            }
        return 4 * cells - 2 * shared;
    }
}`, time: 'O(rows · cols)', space: 'O(1)' }],
      expected: { time: 'O(rows · cols)', space: 'O(1)' },
    }),
    problem({
      id: 'tms-word-break', title: 'Word break', difficulty: 'medium', concepts: ['practice', 'dp'],
      statement: 'Return true if s can be split into a sequence of one or more dictionary words (words may be reused). Budget: 25 minutes.',
      constraints: ['1 ≤ |s| ≤ 300', '1 ≤ dictionary size ≤ 1000'],
      sig: { name: 'wordBreak', params: [['s', 'String'], ['wordDict', 'List<String>']], returns: 'boolean' },
      tests: [
        { args: ['leetcode', ['leet', 'code']], expect: true, sample: true }, { args: ['applepenapple', ['apple', 'pen']], expect: true, note: 'words reused' },
        { args: ['catsandog', ['cats', 'dog', 'sand', 'and', 'cat']], expect: false }, { args: ['a', ['b']], expect: false },
        { args: ['aaaaaaa', ['aaaa', 'aaa']], expect: true }, { args: ['aaaaaaaaaaaaaaaaaaaaaaaaaaaaab', ['a', 'aa', 'aaa']], expect: false, note: 'plain recursion is exponential here' },
      ],
      hints: ['Greedy (longest word first) fails; try “catsandog”.', 'ok[i] = the first i characters can be split.', 'ok[i] is true if some j < i has ok[j] and s[j..i) in the dictionary.'],
      approaches: [{ title: 'DP on prefixes', idea: 'Each prefix is splittable or not.', code: String.raw`import java.util.*;

class Solution {
    public boolean wordBreak(String s, List<String> wordDict) {
        Set<String> dict = new HashSet<>(wordDict);
        int n = s.length();
        boolean[] ok = new boolean[n + 1];
        ok[0] = true;
        for (int i = 1; i <= n; i++)
            for (int j = 0; j < i && !ok[i]; j++)
                if (ok[j] && dict.contains(s.substring(j, i))) ok[i] = true;
        return ok[n];
    }
}`, time: 'O(n³) with substring hashing', space: 'O(n + dictionary)' }],
      expected: { time: 'O(n²) checks', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tms-a-1', 'A medium problem’s budget in a timed set:', ['5 min', 'about 25 min', '2 hours', 'unlimited'], 1, 'Roughly what a real interview allows for one medium.', 'practice'),
      choice('tms-a-2', 'When should you re-solve a missed problem?', ['Never', 'Right away only', 'After 1, 3 and 7 days, from memory', 'Only before the interview'], 2, 'Spaced retrieval makes the fix stick.', 'practice'),
      choice('tms-a-3', 'The most useful log field for improving is…', ['the date', 'the mistake that cost most', 'the font', 'the language'], 1, 'Naming the mistake tells you what to drill.', 'practice'),
      choice('tms-a-4', 'n = 10⁵ and your idea is O(n²). In a timed set you should…', ['code it anyway', 'look for an O(n log n) or O(n) idea first', 'give up', 'use long'], 1, '10¹⁰ operations will not finish; change the approach before coding.', 'practice'),
    ],
    problems: ['tms-word-break'],
  },
  takeaways: [
    'Mixed, timed, with fixed hint rules.',
    'Log the pattern and the costly mistake.',
    'Re-solve misses after 1, 3 and 7 days.',
  ],
  sources: [{ title: 'Ericsson & Pool, Peak (2016): deliberate practice' }],
}

export const INTERVIEW = [patterns, interviewLoop, timedSets]
