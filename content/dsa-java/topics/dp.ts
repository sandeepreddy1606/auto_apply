import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const dpIntro: Topic = {
  id: 'dp-intro',
  title: 'Memoisation and tabulation',
  summary: 'Dynamic programming = recursion whose subproblems repeat. Cache each answer (top-down) or fill a table in order (bottom-up).',
  tagline: 'Solve each subproblem once',
  hook: { big: '21 891 → 21', small: 'calls for fib(20), naive versus memoised.' },
  terms: [
    { term: 'State', def: 'The parameters that identify a subproblem (e.g. i, or i and j).' },
    { term: 'Transition', def: 'How a state’s answer is built from smaller states.' },
    { term: 'Overlapping subproblems', def: 'The same state is needed many times.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['recursion-trees', 'arrays-basics'],
  objectives: [
    'Turn a recursive solution into a memoised one',
    'Write the same recurrence as a bottom-up table',
    'Reduce space when only the last few states are needed',
  ],
  concepts: ['dp'],
  steps: {
    understand: [
      p('If a recursion recomputes the same calls, store each result the first time. That’s memoisation. Or flip it around: compute the states in an order where every dependency is already filled. That’s tabulation. Both do each state once.'),
      table(['Style', 'How', 'Pros', 'Cons'], [
        ['Top-down (memo)', 'recursion + cache', 'mirrors the recurrence; skips unused states', 'recursion depth, call overhead'],
        ['Bottom-up (table)', 'loops in dependency order', 'no recursion; easy to shrink space', 'must find a valid order'],
      ]),
      key('The four questions', 'What is the state? What’s the transition? What are the base cases? In what order can states be computed?'),
    ],
    logic: [
      ul([
        'Write the brute-force recursion first; check it on small inputs.',
        'Memo: an array (or map) keyed by the state; check it before recursing.',
        'Table: dp[i] from dp[i − 1], dp[i − 2], … in increasing i.',
        'If dp[i] needs only the last k values, keep k variables instead of the array.',
      ]),
      warn('Memo default values', 'If 0 is a valid answer, initialise the memo with −1 (or use Long/Integer null) so you can tell “not computed”.'),
    ],
    java: [
      java('Three ways to compute Fibonacci', String.raw`public class Main {
    static long[] memo = new long[91];
    static long calls = 0;

    static long fibMemo(int n) {
        if (n < 2) return n;
        if (memo[n] != 0) return memo[n];
        return memo[n] = fibMemo(n - 1) + fibMemo(n - 2);
    }

    static long fibTab(int n) {
        long[] dp = new long[n + 1];
        dp[1] = 1;
        for (int i = 2; i <= n; i++) dp[i] = dp[i - 1] + dp[i - 2];
        return dp[n];
    }

    static long fibTwo(int n) {
        long a = 0, b = 1;
        for (int i = 0; i < n; i++) { long t = a + b; a = b; b = t; }
        return a;
    }

    static long naive(int n) { calls++; return n < 2 ? n : naive(n - 1) + naive(n - 2); }

    public static void main(String[] args) {
        System.out.println(fibMemo(40) + " " + fibTab(40) + " " + fibTwo(40));
        naive(20);
        System.out.println(calls);
    }
}`, '102334155 102334155 102334155\n21891'),
    ],
    dryrun: [
      trace(['i', 'dp[i − 2]', 'dp[i − 1]', 'dp[i]'], [['2', '0', '1', '1'], ['3', '1', '1', '2'], ['4', '1', '2', '3'], ['5', '2', '3', '5'], ['6', '3', '5', '8']], 'bottom-up fib'),
      q(choice('dpi-dry-1', 'Why can fibTwo drop the array?', ['dp[i] only needs the previous two values', 'Arrays are slow', 'It’s a different formula', 'Java optimises it'], 0, 'Older entries are never read again.', 'dp')),
    ],
    complexity: [p('Time = number of states × work per state. Fibonacci: n states × O(1) = O(n), versus O(φⁿ) for the naive recursion. Space O(n), or O(1) with rolling variables.')],
    practise: [
      q(choice('dpi-p-1', 'DP helps when a recursion has…', ['no base case', 'overlapping subproblems', 'one call per level', 'random inputs'], 1, 'Repeated states are what caching saves.', 'dp')),
      q(choice('dpi-p-2', 'A DP has states (i, j) with 0 ≤ i, j < n and O(1) work each. Its time is…', ['O(n)', 'O(n²)', 'O(n³)', 'O(2ⁿ)'], 1, 'n² states, each O(1) work.', 'dp')),
    ],
  },
  mistakes: [
    'Using 0 as “not computed” when 0 is a real answer.',
    'Filling the table in an order where dependencies aren’t ready.',
    'Jumping to a table before having a correct recursion.',
  ],
  interview: [{ q: 'Top-down or bottom-up in an interview?', a: 'Start top-down: it follows directly from the recursion and is easy to explain. Convert to bottom-up if recursion depth or space matters.' }],
  problems: [
    problem({
      id: 'dpi-stairs-cost', title: 'Min cost climbing stairs', difficulty: 'easy', concepts: ['dp'],
      statement: 'cost[i] is paid when you step on stair i; from there you climb 1 or 2 stairs. You may start on stair 0 or 1. Return the minimum cost to reach the top (just past the last stair).',
      constraints: ['2 ≤ n ≤ 1000'],
      sig: { name: 'minCostClimbing', params: [['cost', 'int[]']], returns: 'int' },
      tests: [
        { args: [[10, 15, 20]], expect: 15, sample: true }, { args: [[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]], expect: 6 }, { args: [[0, 0]], expect: 0 },
        { args: [[5, 10]], expect: 5 }, { args: [[1, 2, 3, 4]], expect: 4 },
      ],
      hints: ['dp[i] = cheapest cost to stand on step i (before paying it).', 'dp[i] = min(dp[i − 1] + cost[i − 1], dp[i − 2] + cost[i − 2]).', 'dp[0] = dp[1] = 0; answer dp[n].'],
      approaches: [{ title: 'Rolling DP', idea: 'Two previous values are enough.', code: String.raw`class Solution {
    public int minCostClimbing(int[] cost) {
        int a = 0, b = 0;                          // dp[i - 2], dp[i - 1]
        for (int i = 2; i <= cost.length; i++) {
            int c = Math.min(b + cost[i - 1], a + cost[i - 2]);
            a = b;
            b = c;
        }
        return b;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'dpi-tribonacci', title: 'Tribonacci', difficulty: 'easy', concepts: ['dp'],
      statement: 'T0 = 0, T1 = 1, T2 = 1, and Tn = Tn−1 + Tn−2 + Tn−3. Return Tn.',
      constraints: ['0 ≤ n ≤ 37 (the answer fits in int)'],
      sig: { name: 'tribonacci', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [4], expect: 4, sample: true }, { args: [25], expect: 1389537 }, { args: [0], expect: 0 },
        { args: [1], expect: 1 }, { args: [37], expect: 2082876103, note: 'largest allowed' },
      ],
      hints: ['Three base cases.', 'Each term needs the previous three.', 'Keep three variables and roll them forward.'],
      approaches: [{ title: 'Three rolling values', idea: 'O(1) space tabulation.', code: String.raw`class Solution {
    public int tribonacci(int n) {
        if (n == 0) return 0;
        int a = 0, b = 1, c = 1;
        for (int i = 3; i <= n; i++) {
            int d = a + b + c;
            a = b; b = c; c = d;
        }
        return n == 1 ? 1 : c;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('dpi-a-1', 'Memoisation is…', ['bottom-up loops', 'recursion with a cache', 'greedy', 'sorting first'], 1, 'Top-down, storing results.', 'dp'),
      choice('dpi-a-2', 'Memoised fib(n) costs…', ['O(2ⁿ)', 'O(n)', 'O(n²)', 'O(log n)'], 1, 'Each of n states once.', 'dp'),
      output('dpi-a-3', 'What does this print?', 'int[] dp = new int[7];\ndp[0] = 1; dp[1] = 1;\nfor (int i = 2; i < 7; i++) dp[i] = dp[i - 1] + dp[i - 2];\nSystem.out.println(dp[6]);', '13', 'Ways to climb 6 stairs taking 1 or 2 steps: 1, 1, 2, 3, 5, 8, 13.', 'dp'),
      choice('dpi-a-4', 'What should you define before writing any DP code?', ['The loop bounds', 'The state and its meaning', 'The output format', 'The memo size'], 1, 'Everything else follows from the state.', 'dp'),
    ],
    problems: ['dpi-stairs-cost'],
  },
  takeaways: [
    'DP = recursion + reuse of repeated states.',
    'Top-down memo or bottom-up table: same complexity.',
    'Time = states × transition cost; shrink space when possible.',
  ],
  sources: [{ title: 'Bellman, Dynamic Programming (1957)' }],
}

export const dp1d: Topic = {
  id: 'dp-1d',
  title: '1-D DP',
  summary: 'One index of state: dp[i] is the answer for a prefix (or for amount i). House robber, coin change and decode ways all fit.',
  tagline: 'One index, one decision',
  hook: { big: 'dp[i]', small: '“best answer using the first i items” solves a whole family of problems.' },
  terms: [
    { term: 'Prefix state', def: 'dp[i] covers the first i elements.' },
    { term: 'Unbounded choice', def: 'Each step may pick any option again (like coins).' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['dp-intro'],
  objectives: [
    'Define dp[i] for prefix problems',
    'Solve minimum-coin change',
    'Count decodings with careful base cases',
  ],
  concepts: ['dp'],
  steps: {
    understand: [
      table(['Problem', 'dp[i] means', 'Transition'], [
        ['House robber', 'best loot from houses 0..i', 'max(dp[i − 1], dp[i − 2] + a[i])'],
        ['Coin change (min)', 'fewest coins for amount i', 'min over coins c of dp[i − c] + 1'],
        ['Decode ways', 'decodings of the first i digits', 'dp[i − 1] (one digit) + dp[i − 2] (two digits)'],
      ]),
      key('Decide at the last element', 'Ask: what happens to item i? Take it or skip it, use one digit or two, which coin was last. Each option points to a smaller dp value.'),
    ],
    logic: [
      ul([
        'House robber: taking i forbids i − 1.',
        'Coin change: dp[0] = 0, others ∞; unreachable stays ∞ → −1.',
        'Decode ways: a single digit is valid if ≠ 0; a pair if 10..26.',
      ]),
      warn('∞ + 1', 'With Integer.MAX_VALUE as ∞, adding 1 overflows. Use amount + 1 as ∞ for coin change, or check before adding.'),
    ],
    java: [
      java('House robber and coin change', String.raw`import java.util.*;

public class Main {
    static int rob(int[] a) {
        int take = 0, skip = 0;
        for (int x : a) {
            int t = skip + x;
            skip = Math.max(skip, take);
            take = t;
        }
        return Math.max(take, skip);
    }

    static int coins(int[] c, int amount) {
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, amount + 1);
        dp[0] = 0;
        for (int s = 1; s <= amount; s++)
            for (int x : c) if (x <= s) dp[s] = Math.min(dp[s], dp[s - x] + 1);
        return dp[amount] > amount ? -1 : dp[amount];
    }

    public static void main(String[] args) {
        System.out.println(rob(new int[]{2, 7, 9, 3, 1}) + " " + coins(new int[]{1, 3, 4}, 6) + " " + coins(new int[]{2}, 3));
    }
}`, '12 2 -1'),
    ],
    dryrun: [
      trace(['s', 'dp[s − 1] + 1', 'dp[s − 3] + 1', 'dp[s − 4] + 1', 'dp[s]'], [['1', '1', '–', '–', '1'], ['2', '2', '–', '–', '2'], ['3', '3', '1', '–', '1'], ['4', '2', '2', '1', '1'], ['5', '2', '3', '2', '2'], ['6', '3', '2', '3', '2']], 'coins {1, 3, 4}, amount 6'),
      q(choice('dp1-dry-1', 'dp[6] = 2 comes from…', ['4 + 1 + 1', '3 + 3', '6 ones', '4 + 2'], 1, 'dp[3] + 1, and dp[3] = 1.', 'dp')),
    ],
    complexity: [p('House robber: O(n) time, O(1) space. Coin change: O(amount × coins) time, O(amount) space. Decode ways: O(n).')],
    practise: [
      q(choice('dp1-p-1', 'In house robber, why can’t you take a[i] and a[i − 1]?', ['Rule: adjacent houses alert the police', 'They’re equal', 'Index error', 'You can'], 0, 'So taking i builds on dp[i − 2].', 'dp')),
      q(choice('dp1-p-2', '"06" has how many decodings?', ['0', '1', '2', '6'], 0, 'A code can’t start with 0, and 06 isn’t a valid pair.', 'dp')),
    ],
  },
  mistakes: [
    'Overflow with MAX_VALUE as infinity.',
    'Treating "0" as a valid single digit in decode ways.',
    'Greedy coin change instead of DP.',
  ],
  interview: [{ q: 'House robber on a circle?', a: 'The first and last houses are adjacent: run the line version twice, once without the first house and once without the last, and take the max.' }],
  problems: [
    problem({
      id: 'dp1-rob', title: 'House robber', difficulty: 'medium', concepts: ['dp'],
      statement: 'Return the most you can take from houses in a row without taking two adjacent houses.',
      constraints: ['1 ≤ n ≤ 100', '0 ≤ a[i] ≤ 400'],
      sig: { name: 'rob', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[2, 7, 9, 3, 1]], expect: 12, sample: true }, { args: [[1, 2, 3, 1]], expect: 4 }, { args: [[5]], expect: 5 },
        { args: [[2, 1, 1, 2]], expect: 4, note: 'skip two in a row' }, { args: [[0, 0, 0]], expect: 0 },
      ],
      hints: ['For each house: take it or skip it.', 'Taking it adds to the best up to i − 2.', 'dp[i] = max(dp[i − 1], dp[i − 2] + a[i]).'],
      approaches: [{ title: 'Take or skip', idea: 'Two rolling values.', code: String.raw`class Solution {
    public int rob(int[] a) {
        int prev2 = 0, prev1 = 0;
        for (int x : a) {
            int cur = Math.max(prev1, prev2 + x);
            prev2 = prev1;
            prev1 = cur;
        }
        return prev1;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'dp1-coins', title: 'Coin change', difficulty: 'medium', concepts: ['dp'],
      statement: 'Return the fewest coins that make amount (unlimited coins of each value), or −1 if impossible.',
      constraints: ['1 ≤ coins ≤ 12', '0 ≤ amount ≤ 10⁴'],
      sig: { name: 'coinChange', params: [['coins', 'int[]'], ['amount', 'int']], returns: 'int' },
      tests: [
        { args: [[1, 2, 5], 11], expect: 3, sample: true }, { args: [[2], 3], expect: -1 }, { args: [[1], 0], expect: 0 },
        { args: [[1, 3, 4], 6], expect: 2, note: 'greedy would say 3' }, { args: [[186, 419, 83, 408], 6249], expect: 20 },
      ],
      hints: ['dp[s] = fewest coins for amount s.', 'dp[s] = min over coins c ≤ s of dp[s − c] + 1.', 'Use amount + 1 as “impossible”.'],
      approaches: [{ title: 'Unbounded DP', idea: 'Try every coin as the last one.', code: String.raw`import java.util.*;

class Solution {
    public int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, amount + 1);
        dp[0] = 0;
        for (int s = 1; s <= amount; s++)
            for (int c : coins) if (c <= s) dp[s] = Math.min(dp[s], dp[s - c] + 1);
        return dp[amount] > amount ? -1 : dp[amount];
    }
}`, time: 'O(amount · k)', space: 'O(amount)' }],
      expected: { time: 'O(amount · k)', space: 'O(amount)' },
    }),
    problem({
      id: 'dp1-decode', title: 'Decode ways', difficulty: 'medium', concepts: ['dp'],
      statement: 'Letters A–Z are encoded as "1"–"26". Return how many ways the digit string can be decoded.',
      constraints: ['1 ≤ |s| ≤ 100'],
      sig: { name: 'numDecodings', params: [['s', 'String']], returns: 'int' },
      tests: [
        { args: ['226'], expect: 3, sample: true }, { args: ['12'], expect: 2 }, { args: ['06'], expect: 0, note: 'leading zero' },
        { args: ['11106'], expect: 2 }, { args: ['10'], expect: 1 },
      ],
      hints: ['dp[i] = decodings of the first i characters; dp[0] = 1.', 'Add dp[i − 1] if s[i − 1] isn’t "0".', 'Add dp[i − 2] if the two digits form 10..26.'],
      approaches: [{ title: 'One or two digits', idea: 'Last letter used one or two digits.', code: String.raw`class Solution {
    public int numDecodings(String s) {
        int n = s.length();
        int[] dp = new int[n + 1];
        dp[0] = 1;
        for (int i = 1; i <= n; i++) {
            if (s.charAt(i - 1) != '0') dp[i] += dp[i - 1];
            if (i >= 2) {
                int two = (s.charAt(i - 2) - '0') * 10 + (s.charAt(i - 1) - '0');
                if (two >= 10 && two <= 26) dp[i] += dp[i - 2];
            }
        }
        return dp[n];
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('dp1-a-1', 'Coin change (min coins) runs in…', ['O(amount)', 'O(amount · number of coins)', 'O(2^amount)', 'O(coins²)'], 1, 'Each amount tries each coin.', 'dp'),
      choice('dp1-a-2', 'House robber’s transition is…', ['dp[i − 1] + a[i]', 'max(dp[i − 1], dp[i − 2] + a[i])', 'min(dp[i − 1], a[i])', 'dp[i − 2] only'], 1, 'Skip i, or take it after i − 2.', 'dp'),
      output('dp1-a-3', 'What does this print?', 'String s = "121";\nint[] dp = new int[4];\ndp[0] = 1;\nfor (int i = 1; i <= 3; i++) {\n    if (s.charAt(i - 1) != \'0\') dp[i] += dp[i - 1];\n    if (i >= 2) { int t = Integer.parseInt(s.substring(i - 2, i)); if (t >= 10 && t <= 26) dp[i] += dp[i - 2]; }\n}\nSystem.out.println(dp[3]);', '3', '1-2-1, 12-1, 1-21.', 'dp'),
      choice('dp1-a-4', 'Coins {2}, amount 3: the answer is −1 because…', ['dp[3] stays at the “impossible” value', '3 is odd', 'coins are sorted', 'dp[0] = 0'], 0, 'No coin sequence reaches 3.', 'dp'),
    ],
    problems: ['dp1-coins'],
  },
  takeaways: [
    'Decide what happens to the last element.',
    'Use a safe ∞ (amount + 1), not MAX_VALUE + 1.',
    'Base cases (dp[0]) carry the counting.',
  ],
  sources: [{ title: 'LeetCode 198 / 322 / 91 (classic problems)', url: 'https://leetcode.com/problems/coin-change/' }],
}

export const dp2d: Topic = {
  id: 'dp-2d',
  title: '2-D DP: grids and strings',
  summary: 'Two indices of state: a cell (r, c), or prefixes of two strings (i, j). Grid paths, longest common subsequence and edit distance.',
  tagline: 'A table of answers',
  hook: { big: 'dp[i][j]', small: 'answers for the first i characters of one string and j of another.' },
  terms: [
    { term: 'LCS', def: 'Longest common subsequence: characters in order, not necessarily adjacent.' },
    { term: 'Edit distance', def: 'Fewest inserts, deletes and replacements to turn one string into another.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['dp-1d', 'matrices'],
  objectives: [
    'Count and optimise paths in a grid',
    'Compute LCS',
    'Compute edit distance',
  ],
  concepts: ['dp'],
  steps: {
    understand: [
      table(['Problem', 'dp[i][j]', 'Transition'], [
        ['Grid paths', 'ways to reach (i, j)', 'dp[i − 1][j] + dp[i][j − 1]'],
        ['LCS', 'LCS of a[0..i), b[0..j)', 'equal: dp[i − 1][j − 1] + 1; else max(dp[i − 1][j], dp[i][j − 1])'],
        ['Edit distance', 'edits for a[0..i) → b[0..j)', 'equal: dp[i − 1][j − 1]; else 1 + min(replace, delete, insert)'],
      ]),
      key('Use n + 1 by m + 1', 'An extra row and column for the empty prefix removes special cases: dp[0][j] and dp[i][0] are the base cases.'),
    ],
    logic: [
      ul([
        'Fill row by row: every cell needs only the cells above and to the left.',
        'Edit distance bases: dp[i][0] = i (delete all), dp[0][j] = j (insert all).',
        'Space: keep only the previous row (two rows of length m + 1).',
      ]),
      warn('Subsequence vs substring', 'Longest common substring (contiguous) resets to 0 on a mismatch; subsequence takes the max of the neighbours.'),
    ],
    java: [
      java('Paths, LCS and edit distance', String.raw`public class Main {
    static int paths(int r, int c) {
        int[][] dp = new int[r][c];
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++)
                dp[i][j] = (i == 0 || j == 0) ? 1 : dp[i - 1][j] + dp[i][j - 1];
        return dp[r - 1][c - 1];
    }

    static int lcs(String a, String b) {
        int[][] dp = new int[a.length() + 1][b.length() + 1];
        for (int i = 1; i <= a.length(); i++)
            for (int j = 1; j <= b.length(); j++)
                dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
        return dp[a.length()][b.length()];
    }

    static int edit(String a, String b) {
        int n = a.length(), m = b.length();
        int[][] dp = new int[n + 1][m + 1];
        for (int i = 0; i <= n; i++) dp[i][0] = i;
        for (int j = 0; j <= m; j++) dp[0][j] = j;
        for (int i = 1; i <= n; i++)
            for (int j = 1; j <= m; j++)
                dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1) ? dp[i - 1][j - 1]
                    : 1 + Math.min(dp[i - 1][j - 1], Math.min(dp[i - 1][j], dp[i][j - 1]));
        return dp[n][m];
    }

    public static void main(String[] args) {
        System.out.println(paths(3, 7) + " " + lcs("abcde", "ace") + " " + edit("horse", "ros"));
    }
}`, '28 3 3'),
    ],
    dryrun: [
      trace(['', '""', 'r', 'o', 's'], [['""', '0', '1', '2', '3'], ['h', '1', '1', '2', '3'], ['o', '2', '2', '1', '2'], ['r', '3', '2', '2', '2'], ['s', '4', '3', '3', '2'], ['e', '5', '4', '4', '3']], 'edit distance table, "horse" → "ros"'),
      q(choice('dp2-dry-1', 'The cell (o, o) is 1 because…', ['the characters match, so it copies dp[h][r] = 1', 'one insert', 'it’s on the diagonal', 'bug'], 0, 'A match costs nothing extra.', 'dp')),
    ],
    complexity: [p('O(n · m) time. Space O(n · m), or O(m) keeping only the previous row.')],
    practise: [
      q(choice('dp2-p-1', 'LCS of "abc" and "acb" is…', ['1', '2', '3', '0'], 1, '"ab" or "ac".', 'dp')),
      q(choice('dp2-p-2', 'In edit distance, dp[i − 1][j] + 1 represents…', ['replace', 'deleting a[i − 1]', 'inserting b[j − 1]', 'a match'], 1, 'a’s last char is removed; b is unchanged.', 'dp')),
    ],
  },
  mistakes: [
    'Off-by-one between string index and table index.',
    'Missing the empty-prefix base row and column.',
    'Confusing subsequence with substring.',
  ],
  interview: [{ q: 'Reconstruct the LCS itself?', a: 'Walk back from dp[n][m]: on a match take the character and go diagonally; otherwise move toward the larger neighbour.' }],
  problems: [
    problem({
      id: 'dp2-lcs', title: 'Longest common subsequence', difficulty: 'medium', concepts: ['dp'],
      statement: 'Return the length of the longest common subsequence of a and b.',
      constraints: ['1 ≤ |a|, |b| ≤ 1000'],
      sig: { name: 'lcs', params: [['a', 'String'], ['b', 'String']], returns: 'int' },
      tests: [
        { args: ['abcde', 'ace'], expect: 3, sample: true }, { args: ['abc', 'abc'], expect: 3 }, { args: ['abc', 'def'], expect: 0 },
        { args: ['a', 'a'], expect: 1 }, { args: ['bsbininm', 'jmjkbkjkv'], expect: 1 },
      ],
      hints: ['dp[i][j] for prefixes of length i and j.', 'Match: dp[i − 1][j − 1] + 1.', 'Otherwise the max of dropping one character from either.'],
      approaches: [{ title: '2-D table', idea: 'Match or skip one side.', code: String.raw`class Solution {
    public int lcs(String a, String b) {
        int n = a.length(), m = b.length();
        int[][] dp = new int[n + 1][m + 1];
        for (int i = 1; i <= n; i++)
            for (int j = 1; j <= m; j++)
                dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
        return dp[n][m];
    }
}`, time: 'O(n · m)', space: 'O(n · m)' }],
      expected: { time: 'O(n · m)', space: 'O(n · m)' },
    }),
    problem({
      id: 'dp2-edit', title: 'Edit distance', difficulty: 'hard', concepts: ['dp'],
      statement: 'Return the fewest single-character inserts, deletes and replacements to turn a into b.',
      constraints: ['0 ≤ |a|, |b| ≤ 500'],
      sig: { name: 'minDistance', params: [['a', 'String'], ['b', 'String']], returns: 'int' },
      tests: [
        { args: ['horse', 'ros'], expect: 3, sample: true }, { args: ['intention', 'execution'], expect: 5 }, { args: ['', 'a'], expect: 1, note: 'empty string' },
        { args: ['abc', 'abc'], expect: 0 }, { args: ['kitten', 'sitting'], expect: 3 },
      ],
      hints: ['dp[i][0] = i, dp[0][j] = j.', 'Equal characters: dp[i − 1][j − 1].', 'Otherwise 1 + min(replace, delete, insert).'],
      approaches: [{ title: 'Levenshtein table', idea: 'Three edits, take the cheapest.', code: String.raw`class Solution {
    public int minDistance(String a, String b) {
        int n = a.length(), m = b.length();
        int[][] dp = new int[n + 1][m + 1];
        for (int i = 0; i <= n; i++) dp[i][0] = i;
        for (int j = 0; j <= m; j++) dp[0][j] = j;
        for (int i = 1; i <= n; i++)
            for (int j = 1; j <= m; j++)
                dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1) ? dp[i - 1][j - 1]
                    : 1 + Math.min(dp[i - 1][j - 1], Math.min(dp[i - 1][j], dp[i][j - 1]));
        return dp[n][m];
    }
}`, time: 'O(n · m)', space: 'O(n · m)' }],
      expected: { time: 'O(n · m)', space: 'O(n · m)' },
    }),
    problem({
      id: 'dp2-min-path', title: 'Minimum path sum', difficulty: 'medium', concepts: ['dp'],
      statement: 'Move only right or down from the top-left to the bottom-right. Return the smallest possible sum of the cells on the path.',
      constraints: ['1 ≤ R, C ≤ 200', '0 ≤ g[r][c] ≤ 200'],
      sig: { name: 'minPathSum', params: [['g', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 3, 1], [1, 5, 1], [4, 2, 1]]], expect: 7, sample: true }, { args: [[[1, 2, 3], [4, 5, 6]]], expect: 12 }, { args: [[[5]]], expect: 5 },
        { args: [[[1], [2], [3]]], expect: 6, note: 'one column' }, { args: [[[1, 2], [1, 1]]], expect: 3 },
      ],
      hints: ['dp[r][c] = cheapest sum to reach (r, c).', 'Come from above or from the left.', 'First row and column have only one way in.'],
      approaches: [{ title: 'In-place table', idea: 'Add the cheaper neighbour.', code: String.raw`class Solution {
    public int minPathSum(int[][] g) {
        int R = g.length, C = g[0].length;
        for (int r = 0; r < R; r++)
            for (int c = 0; c < C; c++) {
                if (r == 0 && c == 0) continue;
                int up = r > 0 ? g[r - 1][c] : Integer.MAX_VALUE;
                int left = c > 0 ? g[r][c - 1] : Integer.MAX_VALUE;
                g[r][c] += Math.min(up, left);
            }
        return g[R - 1][C - 1];
    }
}`, time: 'O(R · C)', space: 'O(1)' }],
      expected: { time: 'O(R · C)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('dp2-a-1', 'Edit distance between strings of lengths n and m costs…', ['O(n + m)', 'O(n · m)', 'O(2ⁿ)', 'O(n log m)'], 1, 'One cell per pair of prefixes.', 'dp'),
      choice('dp2-a-2', 'Unique paths in a 2 × 2 grid (right/down only):', ['1', '2', '3', '4'], 1, 'Right-down or down-right.', 'dp'),
      output('dp2-a-3', 'What does this print?', 'String a = "ab", b = "b";\nint[][] dp = new int[3][2];\nfor (int i = 0; i <= 2; i++) dp[i][0] = i;\nfor (int j = 0; j <= 1; j++) dp[0][j] = j;\nfor (int i = 1; i <= 2; i++) for (int j = 1; j <= 1; j++)\n    dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1) ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j - 1], Math.min(dp[i - 1][j], dp[i][j - 1]));\nSystem.out.println(dp[2][1]);', '1', 'Delete the "a".', 'dp'),
      choice('dp2-a-4', 'To save space in LCS you can keep…', ['only the last row', 'only the diagonal', 'nothing', 'the first column'], 0, 'Each row needs only the row above.', 'dp'),
    ],
    problems: ['dp2-edit'],
  },
  takeaways: [
    'Two prefixes or a cell: dp[i][j].',
    'Extra row/column for the empty prefix.',
    'O(n · m) time; one previous row is enough space.',
  ],
  sources: [{ title: 'Wagner & Fischer, “The string-to-string correction problem” (1974)' }],
}

export const knapsack: Topic = {
  id: 'knapsack',
  title: 'Knapsack',
  summary: 'Choose items under a capacity. 0/1 (each item once) loops capacity downward; unbounded (reuse allowed) loops upward. Subset sum and partition are the same DP.',
  tagline: 'Take it or leave it, under a limit',
  hook: { big: 'c-- vs c++', small: 'the loop direction decides whether items can be reused.' },
  terms: [
    { term: '0/1 knapsack', def: 'Each item at most once; maximise value within weight W.' },
    { term: 'Unbounded knapsack', def: 'Each item any number of times.' },
    { term: 'Pseudo-polynomial', def: 'O(n · W): polynomial in the value of W, not in its number of digits.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['dp-2d'],
  objectives: [
    'Solve 0/1 knapsack with a 1-D array',
    'Know why the capacity loop goes downward',
    'Solve subset sum, partition and counting variants',
  ],
  concepts: ['dp', 'knapsack'],
  steps: {
    understand: [
      p('dp[i][c] = best value using the first i items with capacity c: either skip item i (dp[i − 1][c]) or take it (dp[i − 1][c − w] + v). Each row needs only the previous one, so one array works, if you go from high capacity to low. Going upward would let item i be used again in the same row.'),
      table(['Variant', 'Loop', 'dp meaning'], [
        ['0/1 max value', 'items outer, capacity downward', 'best value with capacity c'],
        ['Unbounded max value', 'capacity upward', 'best value with capacity c'],
        ['Subset sum (boolean)', 'downward, OR', 'can some subset sum to c?'],
        ['Count combinations (coins)', 'coins outer, amount upward, +', 'number of ways'],
      ]),
      key('Combinations vs permutations', 'Coins in the outer loop counts each combination once. Amount in the outer loop counts orderings (1+2 and 2+1 separately).'),
    ],
    logic: [
      ul([
        '0/1: for each item, for c = W down to w: dp[c] = max(dp[c], dp[c − w] + v).',
        'Partition into equal sums: subset sum to total / 2 (odd total → false).',
        'Counting: dp[0] = 1, then dp[s] += dp[s − c].',
      ]),
      warn('W too large', 'O(n · W) is fine for W ≤ ~10⁶. With W = 10⁹, flip the DP (minimise weight per value) or use meet-in-the-middle.'),
    ],
    java: [
      java('0/1, unbounded, and the loop-direction bug', String.raw`public class Main {
    static int knap(int[] w, int[] v, int W) {
        int[] dp = new int[W + 1];
        for (int i = 0; i < w.length; i++)
            for (int c = W; c >= w[i]; c--) dp[c] = Math.max(dp[c], dp[c - w[i]] + v[i]);
        return dp[W];
    }

    static int knapForward(int[] w, int[] v, int W) {   // wrong for 0/1: reuses items
        int[] dp = new int[W + 1];
        for (int i = 0; i < w.length; i++)
            for (int c = w[i]; c <= W; c++) dp[c] = Math.max(dp[c], dp[c - w[i]] + v[i]);
        return dp[W];
    }

    static int ways(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        dp[0] = 1;
        for (int c : coins) for (int s = c; s <= amount; s++) dp[s] += dp[s - c];
        return dp[amount];
    }

    public static void main(String[] args) {
        System.out.println(knap(new int[]{1, 3, 4, 5}, new int[]{1, 4, 5, 7}, 7) + " " + ways(new int[]{1, 2, 5}, 5));
        System.out.println(knap(new int[]{3}, new int[]{4}, 7) + " " + knapForward(new int[]{3}, new int[]{4}, 7));
    }
}`, '9 4\n4 8'),
    ],
    dryrun: [
      trace(['Item (w, v)', 'dp[0..7] after'], [['start', '0 0 0 0 0 0 0 0'], ['(1, 1)', '0 1 1 1 1 1 1 1'], ['(3, 4)', '0 1 1 4 5 5 5 5'], ['(4, 5)', '0 1 1 4 5 6 6 9'], ['(5, 7)', '0 1 1 4 5 7 8 9']], '0/1 knapsack, W = 7'),
      q(choice('kn-dry-1', 'dp[7] = 9 uses which items?', ['(3, 4) and (4, 5)', '(5, 7) and (1, 1)', '(1, 1) three times', '(5, 7) only'], 0, 'Weight 7, value 9; (5, 7) + (1, 1) gives only 8.', 'knapsack')),
    ],
    complexity: [p('O(n · W) time, O(W) space with the 1-D array.')],
    practise: [
      q(choice('kn-p-1', 'In 0/1 knapsack with one array, the capacity loop runs…', ['upward', 'downward', 'either way', 'twice'], 1, 'So dp[c − w] is still from the previous item.', 'knapsack')),
      q(choice('kn-p-2', 'Partition [1, 5, 11, 5] into equal sums reduces to…', ['sorting', 'subset sum to 11', 'LIS', 'coin change'], 1, 'Total 22, half 11.', 'knapsack')),
    ],
  },
  mistakes: [
    'Upward capacity loop in 0/1 knapsack.',
    'Swapping the loops when counting combinations.',
    'Forgetting the odd-total check in partition.',
  ],
  interview: [{ q: 'Is knapsack polynomial?', a: 'O(n · W) depends on W’s value, which can be exponential in its bit length. The decision version is NP-complete; the DP is pseudo-polynomial.' }],
  problems: [
    problem({
      id: 'kn-01', title: '0/1 knapsack', difficulty: 'medium', concepts: ['knapsack'],
      statement: 'Item i has weight w[i] and value v[i]. Each item can be taken at most once. Return the largest total value with total weight ≤ W.',
      constraints: ['1 ≤ n ≤ 100', '1 ≤ W ≤ 10⁴'],
      sig: { name: 'knapsack', params: [['w', 'int[]'], ['v', 'int[]'], ['W', 'int']], returns: 'int' },
      tests: [
        { args: [[1, 3, 4, 5], [1, 4, 5, 7], 7], expect: 9, sample: true }, { args: [[10], [5], 5], expect: 0, note: 'nothing fits' }, { args: [[1, 2, 3], [6, 10, 12], 5], expect: 22 },
        { args: [[5, 4, 6, 3], [10, 40, 30, 50], 10], expect: 90 }, { args: [[1, 1, 1], [1, 2, 3], 2], expect: 5 },
      ],
      hints: ['Take or skip each item.', 'dp[c] = best value with capacity c.', 'Loop c downward so each item is used once.'],
      approaches: [{ title: '1-D DP, downward', idea: 'Reuse one array safely.', code: String.raw`class Solution {
    public int knapsack(int[] w, int[] v, int W) {
        int[] dp = new int[W + 1];
        for (int i = 0; i < w.length; i++)
            for (int c = W; c >= w[i]; c--) dp[c] = Math.max(dp[c], dp[c - w[i]] + v[i]);
        return dp[W];
    }
}`, time: 'O(n · W)', space: 'O(W)' }],
      expected: { time: 'O(n · W)', space: 'O(W)' },
    }),
    problem({
      id: 'kn-partition', title: 'Equal partition', difficulty: 'medium', concepts: ['knapsack'],
      statement: 'Return true if the array can be split into two subsets with equal sums.',
      constraints: ['1 ≤ n ≤ 200', '1 ≤ a[i] ≤ 100'],
      sig: { name: 'canPartition', params: [['a', 'int[]']], returns: 'boolean' },
      tests: [
        { args: [[1, 5, 11, 5]], expect: true, sample: true }, { args: [[1, 2, 3, 5]], expect: false }, { args: [[2, 2]], expect: true },
        { args: [[1]], expect: false }, { args: [[3, 3, 3, 4, 5]], expect: true },
      ],
      hints: ['Odd total: impossible.', 'Otherwise: can a subset reach total / 2?', 'Boolean 0/1 knapsack, capacity loop downward.'],
      approaches: [{ title: 'Subset sum', idea: 'Reachable sums up to half.', code: String.raw`class Solution {
    public boolean canPartition(int[] a) {
        int total = 0;
        for (int x : a) total += x;
        if (total % 2 == 1) return false;
        int half = total / 2;
        boolean[] can = new boolean[half + 1];
        can[0] = true;
        for (int x : a)
            for (int s = half; s >= x; s--) can[s] |= can[s - x];
        return can[half];
    }
}`, time: 'O(n · sum)', space: 'O(sum)' }],
      expected: { time: 'O(n · sum)', space: 'O(sum)' },
    }),
    problem({
      id: 'kn-coin-ways', title: 'Coin change ways', difficulty: 'medium', concepts: ['knapsack'],
      statement: 'Return the number of combinations of coins (unlimited of each) that make amount. Order doesn’t matter.',
      constraints: ['0 ≤ amount ≤ 5000', '1 ≤ coins ≤ 300', 'the answer fits in int'],
      sig: { name: 'change', params: [['amount', 'int'], ['coins', 'int[]']], returns: 'int' },
      tests: [
        { args: [5, [1, 2, 5]], expect: 4, sample: true }, { args: [3, [2]], expect: 0 }, { args: [10, [10]], expect: 1 },
        { args: [0, [7]], expect: 1, note: 'the empty combination' }, { args: [4, [1, 2, 3]], expect: 4 },
      ],
      hints: ['dp[s] = ways to make s; dp[0] = 1.', 'Coins in the outer loop, amounts upward inside.', 'dp[s] += dp[s − coin].'],
      approaches: [{ title: 'Unbounded counting', idea: 'Outer loop over coins avoids counting orders.', code: String.raw`class Solution {
    public int change(int amount, int[] coins) {
        int[] dp = new int[amount + 1];
        dp[0] = 1;
        for (int c : coins)
            for (int s = c; s <= amount; s++) dp[s] += dp[s - c];
        return dp[amount];
    }
}`, time: 'O(amount · k)', space: 'O(amount)' }],
      expected: { time: 'O(amount · k)', space: 'O(amount)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('kn-a-1', '0/1 knapsack costs…', ['O(n)', 'O(n · W)', 'O(2ⁿ) always', 'O(W)'], 1, 'n items × W capacities.', 'knapsack'),
      choice('kn-a-2', 'Unbounded knapsack loops capacity…', ['downward', 'upward', 'randomly', 'not at all'], 1, 'Reuse within the same item is allowed.', 'knapsack'),
      output('kn-a-3', 'What does this print?', 'int[] dp = new int[5];\ndp[0] = 1;\nfor (int c : new int[]{1, 2}) for (int s = c; s <= 4; s++) dp[s] += dp[s - c];\nSystem.out.println(dp[4]);', '3', '1+1+1+1, 1+1+2, 2+2.', 'knapsack'),
      choice('kn-a-4', 'Subset sum with target T over n numbers is…', ['O(n log n)', 'O(n · T)', 'O(T²)', 'O(n²)'], 1, 'A boolean knapsack.', 'knapsack'),
    ],
    problems: ['kn-01'],
  },
  takeaways: [
    '0/1: capacity downward. Unbounded: upward.',
    'Subset sum and partition are boolean knapsacks.',
    'Coins outer → combinations; amount outer → orderings.',
  ],
  sources: [{ title: 'Kellerer, Pferschy & Pisinger, Knapsack Problems (2004)' }],
}

export const lis: Topic = {
  id: 'lis',
  title: 'Longest increasing subsequence',
  summary: 'O(n²) DP over “longest ending at i”, or O(n log n) by keeping the smallest possible tail for each length and binary searching it.',
  tagline: 'Patience sorting',
  hook: { big: 'O(n log n)', small: 'with one array of tails and a binary search per element.' },
  terms: [
    { term: 'Subsequence', def: 'Elements in their original order, not necessarily adjacent.' },
    { term: 'tails[k]', def: 'Smallest possible last value of an increasing subsequence of length k + 1.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['dp-1d', 'binary-search'],
  objectives: [
    'Write the O(n²) DP',
    'Write the O(n log n) tails method',
    'Reduce 2-D problems (envelopes) to LIS',
  ],
  concepts: ['dp', 'binary-search'],
  steps: {
    understand: [
      p('dp[i] = length of the longest increasing subsequence ending at i = 1 + max dp[j] for j < i with a[j] < a[i]. That’s O(n²). The faster method keeps tails: for each length, the smallest ending value seen. A new x replaces the first tail ≥ x (or extends the array). tails stays sorted, so a binary search finds the spot.'),
      key('tails isn’t the LIS', 'Its length is the LIS length, but its contents may not be a real subsequence. Rebuilding the sequence needs parent indices.'),
    ],
    logic: [
      ul([
        'For x: find the first index with tails[idx] ≥ x (lower bound).',
        'idx == size → append; else tails[idx] = x.',
        'Non-decreasing version: search for the first tail > x instead.',
        'Envelopes: sort by width ascending and height descending, then LIS on heights.',
      ]),
      warn('Strict vs non-strict', 'Lower bound (≥) gives strictly increasing; upper bound (>) allows equal values.'),
    ],
    java: [
      java('Both methods', String.raw`import java.util.*;

public class Main {
    static int lisN2(int[] a) {
        int n = a.length, best = 0;
        int[] dp = new int[n];
        for (int i = 0; i < n; i++) {
            dp[i] = 1;
            for (int j = 0; j < i; j++) if (a[j] < a[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
            best = Math.max(best, dp[i]);
        }
        return best;
    }

    static int lisFast(int[] a, List<Integer> tails) {
        for (int x : a) {
            int lo = 0, hi = tails.size();
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (tails.get(mid) < x) lo = mid + 1; else hi = mid;
            }
            if (lo == tails.size()) tails.add(x); else tails.set(lo, x);
        }
        return tails.size();
    }

    public static void main(String[] args) {
        int[] a = {10, 9, 2, 5, 3, 7, 101, 18};
        List<Integer> tails = new ArrayList<>();
        System.out.println(lisN2(a) + " " + lisFast(a, tails) + " " + tails);
    }
}`, '4 4 [2, 3, 7, 18]'),
    ],
    dryrun: [
      trace(['x', 'Action', 'tails'], [['10', 'append', '[10]'], ['9', 'replace 10', '[9]'], ['2', 'replace 9', '[2]'], ['5', 'append', '[2, 5]'], ['3', 'replace 5', '[2, 3]'], ['7', 'append', '[2, 3, 7]'], ['101', 'append', '[2, 3, 7, 101]'], ['18', 'replace 101', '[2, 3, 7, 18]']]),
      q(choice('lis-dry-1', 'Why replace 5 with 3?', ['A smaller tail for length 2 leaves more room to extend', 'To sort', '3 comes later', 'Bug'], 0, 'Smaller tails are always at least as useful.', 'dp')),
    ],
    complexity: [p('DP: O(n²) time, O(n) space. Tails: O(n log n) time, O(n) space.')],
    practise: [
      q(choice('lis-p-1', 'LIS of [3, 1, 2] has length…', ['1', '2', '3', '0'], 1, 'The subsequence [1, 2].', 'dp')),
      q(choice('lis-p-2', 'Envelopes sort by width ascending and height descending because…', ['it’s faster', 'equal widths then can’t both be in the increasing sequence', 'heights must be sorted', 'random'], 1, 'Same-width envelopes can’t nest.', 'dp')),
    ],
  },
  mistakes: [
    'Reading tails as the actual subsequence.',
    'Using upper bound when strictly increasing is required (or vice versa).',
    'Sorting envelopes with heights ascending for equal widths.',
  ],
  interview: [{ q: 'Count the number of LIS?', a: 'O(n²) DP with two arrays: length[i] and count[i]; when a longer length is found reset the count, when equal add to it.' }],
  problems: [
    problem({
      id: 'lis-length', title: 'Longest increasing subsequence', difficulty: 'medium', concepts: ['dp', 'binary-search'],
      statement: 'Return the length of the longest strictly increasing subsequence.',
      constraints: ['1 ≤ n ≤ 2500'],
      sig: { name: 'lengthOfLIS', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[10, 9, 2, 5, 3, 7, 101, 18]], expect: 4, sample: true }, { args: [[0, 1, 0, 3, 2, 3]], expect: 4 }, { args: [[7, 7, 7, 7]], expect: 1, note: 'strict' },
        { args: [[5]], expect: 1 }, { args: [[1, 3, 6, 7, 9, 4, 10, 5, 6]], expect: 6 },
      ],
      hints: ['dp[i] = longest ending at i, or keep tails.', 'tails[k] = smallest tail of a length-(k + 1) sequence.', 'Lower-bound binary search for each element.'],
      approaches: [
        { title: 'Tails + binary search', idea: 'Patience sorting.', code: String.raw`class Solution {
    public int lengthOfLIS(int[] a) {
        int[] tails = new int[a.length];
        int size = 0;
        for (int x : a) {
            int lo = 0, hi = size;
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (tails[mid] < x) lo = mid + 1; else hi = mid;
            }
            tails[lo] = x;
            if (lo == size) size++;
        }
        return size;
    }
}`, time: 'O(n log n)', space: 'O(n)' },
        { title: 'Quadratic DP', idea: 'Longest ending at each index.', code: String.raw`class Solution {
    public int lengthOfLIS(int[] a) {
        int[] dp = new int[a.length];
        int best = 0;
        for (int i = 0; i < a.length; i++) {
            dp[i] = 1;
            for (int j = 0; j < i; j++) if (a[j] < a[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
            best = Math.max(best, dp[i]);
        }
        return best;
    }
}`, time: 'O(n²)', space: 'O(n)' },
      ],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'lis-envelopes', title: 'Nesting envelopes', difficulty: 'hard', concepts: ['dp', 'binary-search'],
      statement: 'An envelope [w, h] fits inside another if both w and h are strictly smaller. Return the most envelopes you can nest.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'maxEnvelopes', params: [['env', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[5, 4], [6, 4], [6, 7], [2, 3]]], expect: 3, sample: true }, { args: [[[1, 1], [1, 1], [1, 1]]], expect: 1 }, { args: [[[1, 1]]], expect: 1 },
        { args: [[[4, 5], [4, 6], [6, 7], [2, 3], [1, 1]]], expect: 4 }, { args: [[[2, 100], [3, 200], [4, 300], [5, 500], [5, 400], [5, 250], [6, 370], [6, 360], [7, 380]]], expect: 5 },
      ],
      hints: ['Sort by width; then it’s LIS on heights.', 'Equal widths can’t nest: sort their heights descending.', 'Use the O(n log n) tails method.'],
      approaches: [{ title: 'Sort + LIS', idea: 'Width ascending, height descending.', code: String.raw`import java.util.*;

class Solution {
    public int maxEnvelopes(int[][] env) {
        Arrays.sort(env, (a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(b[1], a[1]));
        int[] tails = new int[env.length];
        int size = 0;
        for (int[] e : env) {
            int lo = 0, hi = size;
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (tails[mid] < e[1]) lo = mid + 1; else hi = mid;
            }
            tails[lo] = e[1];
            if (lo == size) size++;
        }
        return size;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('lis-a-1', 'The tails method runs in…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)'], 1, 'A binary search per element.', 'dp'),
      choice('lis-a-2', 'tails is always…', ['sorted increasing', 'the actual LIS', 'sorted decreasing', 'unsorted'], 0, 'That’s why binary search works.', 'dp'),
      output('lis-a-3', 'What does this print?', 'int[] a = {4, 10, 4, 3, 8, 9};\nint[] dp = new int[6];\nint best = 0;\nfor (int i = 0; i < 6; i++) { dp[i] = 1; for (int j = 0; j < i; j++) if (a[j] < a[i]) dp[i] = Math.max(dp[i], dp[j] + 1); best = Math.max(best, dp[i]); }\nSystem.out.println(best);', '3', '4, 8, 9 (or 3, 8, 9).', 'dp'),
      choice('lis-a-4', 'For non-decreasing subsequences, the search finds the first tail…', ['≥ x', '> x', '< x', '= x'], 1, 'Equal values may extend the sequence.', 'dp'),
    ],
    problems: ['lis-length'],
  },
  takeaways: [
    'O(n²): dp[i] over all j < i.',
    'O(n log n): tails + lower bound.',
    'Many 2-D problems sort first, then run LIS.',
  ],
  sources: [{ title: 'Fredman, “On computing the length of longest increasing subsequences” (1975)' }],
}

export const dpIntervalsTrees: Topic = {
  id: 'dp-intervals-trees',
  title: 'Interval and tree DP',
  summary: 'Interval DP solves dp[i][j] for every subarray by length, choosing a split point. Tree DP returns a small tuple of answers from each subtree.',
  tagline: 'Split ranges, combine children',
  hook: { big: '4500 vs 27000', small: 'scalar multiplications for (AB)C versus A(BC).' },
  terms: [
    { term: 'Interval DP', def: 'State = a range [i, j]; computed in increasing length.' },
    { term: 'Tree DP', def: 'Each node’s answer is built from its children’s answers in postorder.' },
  ],
  minutes: 35,
  difficulty: 'hard',
  prerequisites: ['dp-2d', 'tree-properties'],
  objectives: [
    'Fill interval DP tables by length',
    'Solve longest palindromic subsequence',
    'Return take/skip pairs in tree DP',
  ],
  concepts: ['dp'],
  steps: {
    understand: [
      table(['Problem', 'State', 'Transition'], [
        ['Matrix chain', 'cost of multiplying matrices i..j', 'min over k of dp[i][k] + dp[k + 1][j] + split cost'],
        ['Palindromic subsequence', 'longest in s[i..j]', 'ends equal: dp[i + 1][j − 1] + 2; else max of dropping one end'],
        ['Burst balloons', 'best for the open range (i, j)', 'pick k as the last to burst in it'],
        ['House robber on a tree', '(skip, take) per node', 'take = val + children’s skip; skip = sum of children’s best'],
      ]),
      key('Order by length', 'A range depends on shorter ranges inside it, so loop len = 1, 2, …, n and then over the start i.'),
    ],
    logic: [
      ul([
        'Interval DP: for len, for i, j = i + len − 1, try every split k.',
        'Often O(n³) (splits) or O(n²) (only the ends).',
        'Tree DP: return int[]{skip, take} from each call; no memo needed, each node is visited once.',
      ]),
      warn('“Last” not “first”', 'In burst balloons, choosing the last balloon to burst in a range keeps the neighbours fixed. Choosing the first doesn’t split cleanly.'),
    ],
    java: [
      java('Matrix chain and house robber on a tree', String.raw`public class Main {
    static class TreeNode {
        int val; TreeNode left, right;
        TreeNode(int v) { val = v; }
        TreeNode(int v, TreeNode l, TreeNode r) { val = v; left = l; right = r; }
    }

    static int chain(int[] d) {                       // matrix i is d[i] x d[i + 1]
        int n = d.length - 1;
        int[][] dp = new int[n][n];
        for (int len = 2; len <= n; len++)
            for (int i = 0; i + len - 1 < n; i++) {
                int j = i + len - 1;
                dp[i][j] = Integer.MAX_VALUE;
                for (int k = i; k < j; k++)
                    dp[i][j] = Math.min(dp[i][j], dp[i][k] + dp[k + 1][j] + d[i] * d[k + 1] * d[j + 1]);
            }
        return dp[0][n - 1];
    }

    static int[] rob(TreeNode t) {                    // {skip, take}
        if (t == null) return new int[2];
        int[] l = rob(t.left), r = rob(t.right);
        return new int[]{Math.max(l[0], l[1]) + Math.max(r[0], r[1]), t.val + l[0] + r[0]};
    }

    public static void main(String[] args) {
        TreeNode root = new TreeNode(3, new TreeNode(2, null, new TreeNode(3)), new TreeNode(3, null, new TreeNode(1)));
        int[] res = rob(root);
        System.out.println(chain(new int[]{10, 30, 5, 60}) + " " + Math.max(res[0], res[1]));
    }
}`, '4500 7'),
    ],
    dryrun: [
      trace(['Range', 'Split', 'Cost'], [['A·B', '–', '10·30·5 = 1500'], ['B·C', '–', '30·5·60 = 9000'], ['A·B·C, k = A | BC', '0 + 9000 + 10·30·60', '27000'], ['A·B·C, k = AB | C', '1500 + 0 + 10·5·60', '4500 ← min']], 'dims 10×30, 30×5, 5×60'),
      q(choice('dit-dry-1', 'Why must length-2 ranges be filled before length 3?', ['Style', 'A length-3 range uses its shorter sub-ranges', 'Java arrays', 'They’re cheaper'], 1, 'dp[i][k] and dp[k + 1][j] are shorter.', 'dp')),
    ],
    complexity: [p('Matrix chain and burst balloons: O(n³) time, O(n²) space. Palindromic subsequence: O(n²). Tree DP: O(n).')],
    practise: [
      q(choice('dit-p-1', 'Longest palindromic subsequence of "bbbab" is…', ['3', '4', '5', '2'], 1, 'The subsequence "bbbb".', 'dp')),
      q(choice('dit-p-2', 'In tree house robber, “take” at a node uses its children’s…', ['take values', 'skip values', 'best values', 'nothing'], 1, 'Children can’t be robbed together with their parent.', 'dp')),
    ],
  },
  mistakes: [
    'Looping i and j in an order where sub-ranges aren’t ready.',
    'Choosing the first balloon instead of the last.',
    'Memoising tree DP by node with a HashMap when a returned pair is enough.',
  ],
  interview: [{ q: 'Minimum cuts to split a string into palindromes?', a: 'Precompute isPal[i][j] (interval DP), then cuts[j] = min over i of cuts[i − 1] + 1 where s[i..j] is a palindrome. O(n²).' }],
  problems: [
    problem({
      id: 'dit-palindrome', title: 'Longest palindromic subsequence', difficulty: 'medium', concepts: ['dp'],
      statement: 'Return the length of the longest subsequence of s that reads the same backwards.',
      constraints: ['1 ≤ |s| ≤ 1000'],
      sig: { name: 'longestPalindromeSubseq', params: [['s', 'String']], returns: 'int' },
      tests: [
        { args: ['bbbab'], expect: 4, sample: true }, { args: ['cbbd'], expect: 2 }, { args: ['a'], expect: 1 },
        { args: ['abcde'], expect: 1 }, { args: ['agbdba'], expect: 5 },
      ],
      hints: ['dp[i][j] for s[i..j]; single characters are 1.', 'Equal ends: dp[i + 1][j − 1] + 2.', 'Otherwise max(dp[i + 1][j], dp[i][j − 1]); fill by increasing length (or i downward).'],
      approaches: [{ title: 'Interval DP', idea: 'Match the ends or drop one.', code: String.raw`class Solution {
    public int longestPalindromeSubseq(String s) {
        int n = s.length();
        int[][] dp = new int[n][n];
        for (int i = n - 1; i >= 0; i--) {
            dp[i][i] = 1;
            for (int j = i + 1; j < n; j++)
                dp[i][j] = s.charAt(i) == s.charAt(j) ? dp[i + 1][j - 1] + 2 : Math.max(dp[i + 1][j], dp[i][j - 1]);
        }
        return dp[0][n - 1];
    }
}`, time: 'O(n²)', space: 'O(n²)' }],
      expected: { time: 'O(n²)', space: 'O(n²)' },
    }),
    problem({
      id: 'dit-rob-tree', title: 'House robber on a tree', difficulty: 'medium', concepts: ['dp', 'trees'],
      statement: 'Houses form a binary tree. You can’t rob a house and its direct parent together. Return the most you can rob.',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'robTree', params: [['root', 'TreeNode']], returns: 'int' },
      tests: [
        { args: [[3, 2, 3, null, 3, null, 1]], expect: 7, sample: true }, { args: [[3, 4, 5, 1, 3, null, 1]], expect: 9 }, { args: [[1]], expect: 1 },
        { args: [[]], expect: 0 }, { args: [[4, 1, null, 2, null, 3]], expect: 7, note: 'a chain' },
      ],
      hints: ['For each node compute two answers: robbed or not.', 'Robbed: val + both children not robbed.', 'Not robbed: sum of each child’s better option.'],
      approaches: [{ title: 'Return (skip, take)', idea: 'Postorder pairs.', code: String.raw`class Solution {
    public int robTree(TreeNode root) {
        int[] r = go(root);
        return Math.max(r[0], r[1]);
    }

    private int[] go(TreeNode t) {
        if (t == null) return new int[2];
        int[] l = go(t.left), r = go(t.right);
        return new int[]{Math.max(l[0], l[1]) + Math.max(r[0], r[1]), t.val + l[0] + r[0]};
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
    problem({
      id: 'dit-burst', title: 'Burst balloons', difficulty: 'hard', concepts: ['dp'],
      statement: 'Bursting balloon i earns left × a[i] × right, where left and right are its current neighbours (1 beyond the ends). Return the most coins you can earn by bursting all.',
      constraints: ['1 ≤ n ≤ 300', '0 ≤ a[i] ≤ 100'],
      sig: { name: 'maxCoins', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 1, 5, 8]], expect: 167, sample: true }, { args: [[1, 5]], expect: 10 }, { args: [[5]], expect: 5 },
        { args: [[1, 1]], expect: 2 }, { args: [[7, 9, 8, 0, 7, 1, 3, 5, 5, 2, 3]], expect: 1654 },
      ],
      hints: ['Pad with 1 at both ends.', 'dp[i][j] = best for the balloons strictly between i and j.', 'Choose k as the last balloon burst in (i, j): dp[i][k] + v[i]·v[k]·v[j] + dp[k][j].'],
      approaches: [{ title: 'Last balloon in each range', idea: 'Fixed neighbours split cleanly.', code: String.raw`class Solution {
    public int maxCoins(int[] a) {
        int n = a.length + 2;
        int[] v = new int[n];
        v[0] = v[n - 1] = 1;
        for (int i = 0; i < a.length; i++) v[i + 1] = a[i];
        int[][] dp = new int[n][n];
        for (int len = 2; len < n; len++)
            for (int i = 0; i + len < n; i++) {
                int j = i + len;
                for (int k = i + 1; k < j; k++)
                    dp[i][j] = Math.max(dp[i][j], dp[i][k] + v[i] * v[k] * v[j] + dp[k][j]);
            }
        return dp[0][n - 1];
    }
}`, time: 'O(n³)', space: 'O(n²)' }],
      expected: { time: 'O(n³)', space: 'O(n²)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('dit-a-1', 'Interval DP tables are filled by…', ['increasing range length', 'random order', 'decreasing i only', 'BFS'], 0, 'Short ranges come first.', 'dp'),
      choice('dit-a-2', 'Matrix chain multiplication DP costs…', ['O(n)', 'O(n²)', 'O(n³)', 'O(2ⁿ)'], 2, 'n² ranges × n split points.', 'dp'),
      output('dit-a-3', 'What does this print?', 'String s = "aba";\nint n = 3;\nint[][] dp = new int[n][n];\nfor (int i = n - 1; i >= 0; i--) { dp[i][i] = 1; for (int j = i + 1; j < n; j++) dp[i][j] = s.charAt(i) == s.charAt(j) ? dp[i + 1][j - 1] + 2 : Math.max(dp[i + 1][j], dp[i][j - 1]); }\nSystem.out.println(dp[0][2]);', '3', 'The whole string is a palindrome.', 'dp'),
      choice('dit-a-4', 'Tree DP on n nodes usually costs…', ['O(n)', 'O(n²)', 'O(n log n)', 'O(2ⁿ)'], 0, 'One postorder visit per node.', 'dp'),
    ],
    problems: ['dit-palindrome'],
  },
  takeaways: [
    'Interval DP: by length, try each split.',
    'Pick the split that keeps subproblems independent (often “last”).',
    'Tree DP: return a small tuple per subtree.',
  ],
  sources: [{ title: 'CLRS, 4th ed., §14.2 (Matrix-chain multiplication)' }],
}

export const bitmaskDp: Topic = {
  id: 'bitmask-dp',
  title: 'Bitmask DP',
  summary: 'When n ≤ ~20, a subset fits in an int’s bits. dp[mask] (or dp[mask][last]) solves travelling salesman and assignment problems in O(2ⁿ · n²) or less.',
  tagline: 'A subset is a number',
  hook: { big: '2ⁿ · n²', small: 'beats n! long before n reaches 15.' },
  terms: [
    { term: 'Mask', def: 'An int whose bit i says whether item i is in the set.' },
    { term: 'TSP', def: 'Shortest tour visiting every city once and returning to the start.' },
  ],
  minutes: 35,
  difficulty: 'hard',
  prerequisites: ['dp-2d', 'subsets-permutations'],
  objectives: [
    'Iterate over subsets with bit operations',
    'Solve TSP with dp[mask][last]',
    'Solve assignment with dp[mask]',
  ],
  concepts: ['dp', 'bits'],
  steps: {
    understand: [
      table(['Operation', 'Code'], [['Is i in mask?', '(mask >> i & 1) == 1'], ['Add i', 'mask | (1 << i)'], ['Remove i', 'mask & ~(1 << i)'], ['Full set of n', '(1 << n) − 1'], ['Size of set', 'Integer.bitCount(mask)']]),
      key('Why it works', 'The order inside a visited set rarely matters, only which items are used and where you are now. That collapses n! orderings into 2ⁿ · n states.'),
    ],
    logic: [
      ul([
        'TSP: dp[mask][last] = shortest path from 0 visiting mask, ending at last.',
        'Transition: for next not in mask, dp[mask | 1<<next][next] = min(…, dp[mask][last] + d[last][next]).',
        'Answer: min over last of dp[full][last] + d[last][0].',
        'Assignment: worker = bitCount(mask) is implied, so dp[mask] alone suffices.',
      ]),
      warn('Memory', '2²⁰ × 20 ints is 80 MB. Bitmask DP is for n up to about 20 (or less with an extra dimension).'),
    ],
    java: [
      java('TSP and listing subsets', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[][] d = {{0, 10, 15, 20}, {10, 0, 35, 25}, {15, 35, 0, 30}, {20, 25, 30, 0}};
        int n = 4, FULL = 1 << n, INF = Integer.MAX_VALUE / 2;
        int[][] dp = new int[FULL][n];
        for (int[] row : dp) Arrays.fill(row, INF);
        dp[1][0] = 0;
        for (int mask = 1; mask < FULL; mask++)
            for (int last = 0; last < n; last++) {
                if (dp[mask][last] == INF || (mask >> last & 1) == 0) continue;
                for (int next = 0; next < n; next++) {
                    if ((mask >> next & 1) == 1) continue;
                    int nm = mask | (1 << next);
                    dp[nm][next] = Math.min(dp[nm][next], dp[mask][last] + d[last][next]);
                }
            }
        int best = INF;
        for (int last = 0; last < n; last++) best = Math.min(best, dp[FULL - 1][last] + d[last][0]);
        System.out.println(best);

        String[] items = {"a", "b", "c"};
        StringJoiner all = new StringJoiner(" ");
        for (int mask = 0; mask < 8; mask++) {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 3; i++) if ((mask >> i & 1) == 1) sb.append(items[i]);
            all.add("{" + sb + "}");
        }
        System.out.println(all);
    }
}`, '80\n{} {a} {b} {ab} {c} {ac} {bc} {abc}'),
    ],
    dryrun: [
      trace(['mask (binary)', 'Meaning'], [['0001', 'only city 0 visited'], ['0011', 'cities 0 and 1'], ['1011', 'cities 0, 1, 3'], ['1111', 'all four: close the tour back to 0']]),
      q(choice('bm-dry-1', 'The best tour 0 → 1 → 3 → 2 → 0 costs…', ['75', '80', '85', '95'], 1, '10 + 25 + 30 + 15.', 'dp')),
    ],
    complexity: [p('TSP: O(2ⁿ · n²) time, O(2ⁿ · n) space. Assignment: O(2ⁿ · n) time, O(2ⁿ) space.')],
    practise: [
      q(output('bm-p-1', 'What does this print?', 'int mask = 0b1011;\nSystem.out.println(Integer.bitCount(mask) + " " + ((mask >> 2) & 1) + " " + (mask | (1 << 2)));', '3 0 15', 'Three bits set; bit 2 is off; turning it on gives 1111.', 'bits')),
      q(choice('bm-p-2', 'For n = 20, 2ⁿ is about…', ['10³', '10⁶', '10⁹', '10¹²'], 1, '2²⁰ = 1 048 576.', 'dp')),
    ],
  },
  mistakes: [
    'Forgetting parentheses: mask >> i & 1 is fine, but 1 << i + 1 means 1 << (i + 1).',
    'Using bitmask DP for n = 40 (2⁴⁰ states).',
    'Not starting the TSP mask with the start city set.',
  ],
  interview: [{ q: 'Iterate over all submasks of a mask?', a: 'for (int s = mask; s > 0; s = (s − 1) & mask). Over all masks this totals O(3ⁿ).' }],
  problems: [
    problem({
      id: 'bm-tsp', title: 'Shortest tour', difficulty: 'hard', concepts: ['dp', 'bits'],
      statement: 'd[i][j] is the cost from city i to j (may differ from d[j][i]). Return the cheapest tour that starts at city 0, visits every city once, and returns to 0.',
      constraints: ['1 ≤ n ≤ 12'],
      sig: { name: 'tsp', params: [['d', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]]], expect: 80, sample: true }, { args: [[[0, 1], [1, 0]]], expect: 2 }, { args: [[[0]]], expect: 0, note: 'one city' },
        { args: [[[0, 1, 2], [1, 0, 3], [2, 3, 0]]], expect: 6 }, { args: [[[0, 2, 9, 10], [1, 0, 6, 4], [15, 7, 0, 8], [6, 3, 12, 0]]], expect: 21, note: 'asymmetric costs' },
      ],
      hints: ['State: which cities are visited and where you are.', 'dp[1][0] = 0; extend to any unvisited city.', 'Close the tour with d[last][0].'],
      approaches: [{ title: 'Held–Karp', idea: 'dp[mask][last].', code: String.raw`import java.util.*;

class Solution {
    public int tsp(int[][] d) {
        int n = d.length, FULL = 1 << n, INF = Integer.MAX_VALUE / 2;
        int[][] dp = new int[FULL][n];
        for (int[] row : dp) Arrays.fill(row, INF);
        dp[1][0] = 0;
        for (int mask = 1; mask < FULL; mask++)
            for (int last = 0; last < n; last++) {
                if (dp[mask][last] == INF) continue;
                for (int next = 0; next < n; next++) {
                    if ((mask >> next & 1) == 1) continue;
                    int nm = mask | (1 << next);
                    dp[nm][next] = Math.min(dp[nm][next], dp[mask][last] + d[last][next]);
                }
            }
        int best = INF;
        for (int last = 0; last < n; last++) best = Math.min(best, dp[FULL - 1][last] + d[last][0]);
        return best;
    }
}`, time: 'O(2ⁿ · n²)', space: 'O(2ⁿ · n)' }],
      expected: { time: 'O(2ⁿ · n²)', space: 'O(2ⁿ · n)' },
    }),
    problem({
      id: 'bm-assign', title: 'Assignment problem', difficulty: 'hard', concepts: ['dp', 'bits'],
      statement: 'cost[w][j] is the cost for worker w to do job j. Each worker does exactly one job and each job is done once. Return the minimum total cost.',
      constraints: ['1 ≤ n ≤ 15'],
      sig: { name: 'minAssign', params: [['cost', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[9, 2, 7, 8], [6, 4, 3, 7], [5, 8, 1, 8], [7, 6, 9, 4]]], expect: 13, sample: true }, { args: [[[1]]], expect: 1 }, { args: [[[1, 2], [2, 1]]], expect: 2 },
        { args: [[[4, 1], [2, 3]]], expect: 3 }, { args: [[[10, 10, 10], [10, 10, 10], [10, 10, 10]]], expect: 30 },
      ],
      hints: ['Assign workers in order 0, 1, 2…', 'mask = set of jobs taken; the next worker is bitCount(mask).', 'dp[mask | 1<<j] = min(…, dp[mask] + cost[w][j]).'],
      approaches: [{ title: 'dp over job masks', idea: 'The worker index is implied by the mask size.', code: String.raw`import java.util.*;

class Solution {
    public int minAssign(int[][] cost) {
        int n = cost.length, FULL = 1 << n;
        int[] dp = new int[FULL];
        Arrays.fill(dp, Integer.MAX_VALUE);
        dp[0] = 0;
        for (int mask = 0; mask < FULL; mask++) {
            if (dp[mask] == Integer.MAX_VALUE) continue;
            int w = Integer.bitCount(mask);
            if (w == n) continue;
            for (int j = 0; j < n; j++)
                if ((mask >> j & 1) == 0) {
                    int nm = mask | (1 << j);
                    dp[nm] = Math.min(dp[nm], dp[mask] + cost[w][j]);
                }
        }
        return dp[FULL - 1];
    }
}`, time: 'O(2ⁿ · n)', space: 'O(2ⁿ)' }],
      expected: { time: 'O(2ⁿ · n)', space: 'O(2ⁿ)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bm-a-1', 'Held–Karp TSP runs in…', ['O(n!)', 'O(2ⁿ · n²)', 'O(n³)', 'O(n²)'], 1, '2ⁿ · n states, n transitions each.', 'dp'),
      choice('bm-a-2', 'Bitmask DP is practical up to about n =…', ['10³', '20', '64', '10⁶'], 1, '2²⁰ ≈ 10⁶ states.', 'dp'),
      output('bm-a-3', 'What does this print?', 'int count = 0;\nfor (int mask = 0; mask < (1 << 4); mask++) if (Integer.bitCount(mask) == 2) count++;\nSystem.out.println(count);', '6', 'Subsets of size 2 from 4: C(4, 2) = 6.', 'bits'),
      choice('bm-a-4', 'In the assignment DP, which worker is next?', ['always worker 0', 'bitCount(mask)', 'the lowest set bit', 'random'], 1, 'Workers are assigned in order.', 'dp'),
    ],
    problems: ['bm-tsp'],
  },
  takeaways: [
    'A subset of ≤ 20 items is an int.',
    'dp[mask][last] for routes; dp[mask] when position is implied.',
    'O(2ⁿ · poly(n)): only for small n.',
  ],
  sources: [{ title: 'Held & Karp, “A dynamic programming approach to sequencing problems” (1962)' }],
}

export const DP = [dpIntro, dp1d, dp2d, knapsack, lis, dpIntervalsTrees, bitmaskDp]
