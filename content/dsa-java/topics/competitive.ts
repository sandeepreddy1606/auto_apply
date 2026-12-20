import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, show, table, trace, ul, warn } from '../kit'

export const fastIo: Topic = {
  id: 'fast-io',
  title: 'Fast input and output',
  summary: 'Judges feed up to millions of numbers through standard input. Scanner is too slow for that; BufferedReader with StringTokenizer is the standard Java template, and all output goes into one StringBuilder printed once.',
  tagline: 'Do not lose on I/O',
  hook: { big: '1 print', small: 'for the whole output, instead of one per line.' },
  terms: [
    { term: 'Token', def: 'One whitespace-separated piece of the input, like "42" or "-7".' },
    { term: 'Buffered I/O', def: 'Reading or writing in large chunks instead of one value at a time.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['input-output', 'strings-java'],
  objectives: [
    'Use the BufferedReader + StringTokenizer template',
    'Collect output in a StringBuilder and print once',
    'Parse numbers by hand when even that is too slow',
  ],
  concepts: ['competitive', 'io'],
  steps: {
    understand: [
      p('Scanner parses every token with regular expressions: fine for 10³ numbers, too slow for 10⁶. BufferedReader reads big chunks and StringTokenizer splits lines cheaply. On the output side, many small println calls are slow; append to a StringBuilder and print it once at the end.'),
      table(['Task', 'Slow', 'Fast'], [['Read tokens', 'Scanner.nextInt()', 'BufferedReader + StringTokenizer'], ['Read huge input', 'StringTokenizer', 'Hand-written byte parser'], ['Write output', 'System.out.println per line', 'StringBuilder or PrintWriter, printed once']]),
      key('The template', 'Copy the read-only template below into every contest solution. It runs on a full JDK (judges use one); the in-browser runner has no keyboard input.'),
    ],
    logic: [
      ul([
        'Read a line, wrap it in a StringTokenizer, call nextToken() per value.',
        'Integer.parseInt / Long.parseLong on each token.',
        'Append answers to a StringBuilder with "\\n"; print once.',
        'With PrintWriter, always flush() (or close()) at the end.',
      ]),
      warn('Lost output', 'A PrintWriter that is never flushed prints nothing. The judge sees an empty answer.'),
    ],
    java: [
      show('Contest template (full JDK)', String.raw`import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(in.readLine().trim());
        StringTokenizer st = new StringTokenizer(in.readLine());
        StringBuilder out = new StringBuilder();
        long sum = 0;
        for (int i = 0; i < n; i++) {
            sum += Long.parseLong(st.nextToken());
            out.append(sum).append('\n');
        }
        System.out.print(out);
    }
}`, 'Reads n and then n numbers; prints the running sums. Use it with real standard input.'),
      java('What a fast reader does inside', String.raw`public class Main {
    static String input = "5\n3 -1 4 1 5\n";
    static int pos = 0;

    static long nextLong() {
        while (input.charAt(pos) <= ' ') pos++;
        boolean neg = input.charAt(pos) == '-';
        if (neg) pos++;
        long v = 0;
        while (pos < input.length() && input.charAt(pos) > ' ') v = v * 10 + (input.charAt(pos++) - '0');
        return neg ? -v : v;
    }

    public static void main(String[] args) {
        int n = (int) nextLong();
        StringBuilder out = new StringBuilder();
        long sum = 0;
        for (int i = 0; i < n; i++) {
            sum += nextLong();
            out.append(sum).append(i + 1 < n ? ' ' : '\n');
        }
        System.out.print(out);
    }
}`, '3 2 6 7 12'),
    ],
    dryrun: [
      trace(['pos', 'char', 'Action', 'v'], [['0', '"-"', 'neg = true, skip', '0'], ['1', '"1"', 'v = 0 · 10 + 1', '1'], ['2', '"2"', 'v = 1 · 10 + 2', '12'], ['3', '" "', 'stop; return −v', '−12']], 'Parsing the token "-12"'),
      q(choice('fio-dry-1', 'Why does the parser skip characters ≤ " " first?', ['To jump over spaces and newlines between tokens', 'To skip digits', 'To find the minus sign', 'No reason'], 0, 'Every whitespace character has a code at or below the space character (32).', 'io')),
    ],
    complexity: [p('All of these are O(total input size); the difference is the constant factor, which is what decides a time limit at 10⁶ tokens.')],
    practise: [
      q(output('fio-p-1', 'What does this print?', 'StringBuilder sb = new StringBuilder();\nfor (int i = 1; i <= 3; i++) sb.append(i * i).append(i < 3 ? "," : "");\nSystem.out.println(sb);', '1,4,9', 'Each square is appended, with a comma after all but the last.', 'io')),
      q(choice('fio-p-2', 'Why is Scanner slow on large inputs?', ['It parses each token with regular expressions', 'It reads from disk', 'It uses long', 'It is single-threaded'], 0, 'The regex machinery costs far more than splitting on whitespace.', 'io')),
    ],
  },
  mistakes: [
    'Using Scanner for 10⁵+ numbers.',
    'Never flushing a PrintWriter.',
    'Integer.parseInt on a value that only fits in long.',
  ],
  interview: [{ q: 'Your solution is O(n) but times out on n = 10⁶. First suspect?', a: 'I/O: switch Scanner to BufferedReader + StringTokenizer and collect output in a StringBuilder.' }],
  problems: [
    problem({
      id: 'fio-parse-sum', title: 'Parse and sum', difficulty: 'easy', concepts: ['io'],
      statement: 'input is raw judge input: integers separated by any mix of spaces and newlines (possibly none). Return their sum. Parse by hand, character by character.',
      constraints: ['|input| ≤ 10⁶', 'each value fits in int; the sum fits in long'],
      sig: { name: 'sumTokens', params: [['input', 'String']], returns: 'long' },
      tests: [
        { args: ['1 2 3'], expect: 6, sample: true }, { args: ['  10\n-3  4 '], expect: 11, note: 'mixed whitespace' },
        { args: ['1000000000 1000000000 1000000000'], expect: 3000000000, note: 'needs long' }, { args: ['7'], expect: 7 },
        { args: ['-5 -5'], expect: -10 }, { args: [''], expect: 0, note: 'no tokens' },
      ],
      hints: ['Skip whitespace (characters ≤ " ").', 'Read an optional "-", then digits: v = v · 10 + digit.', 'Add each finished token to a long total.'],
      approaches: [{ title: 'Hand-written parser', idea: 'What a fast reader does on bytes.', code: String.raw`class Solution {
    public long sumTokens(String s) {
        long total = 0;
        int i = 0, n = s.length();
        while (true) {
            while (i < n && s.charAt(i) <= ' ') i++;
            if (i == n) return total;
            boolean neg = s.charAt(i) == '-';
            if (neg) i++;
            long v = 0;
            while (i < n && s.charAt(i) > ' ') v = v * 10 + (s.charAt(i++) - '0');
            total += neg ? -v : v;
        }
    }
}`, time: 'O(|input|)', space: 'O(1)' }],
      expected: { time: 'O(|input|)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('fio-a-1', 'The standard fast Java input pair is…', ['Scanner + String.split', 'BufferedReader + StringTokenizer', 'Console + regex', 'System.in.read() per line'], 1, 'Chunked reading plus cheap splitting.', 'io'),
      choice('fio-a-2', 'Best way to print 10⁶ answers:', ['println each', 'append to a StringBuilder, print once', 'printf each', 'System.err'], 1, 'One large write instead of a million small ones.', 'io'),
      choice('fio-a-3', 'A PrintWriter program prints nothing. Likely cause?', ['Missing flush() or close()', 'Wrong import', 'Too much output', 'Using long'], 0, 'Buffered output is only written when flushed.', 'io'),
      choice('fio-a-4', 'Parsing "4096" by hand, after reading "40" v is 40. After the next digit v is…', ['409', '49', '4090', '40'], 0, 'v = 40 · 10 + 9.', 'io'),
    ],
    problems: ['fio-parse-sum'],
  },
  takeaways: [
    'BufferedReader + StringTokenizer for input.',
    'One StringBuilder, one print for output.',
    'Flush any PrintWriter.',
  ],
  sources: [{ title: 'Halim & Halim, Competitive Programming 3 (2013), ch. 1' }],
}

export const stressTesting: Topic = {
  id: 'stress-testing',
  title: 'Stress testing',
  summary: 'Write a slow solution you trust, generate thousands of tiny random inputs, and compare it with your fast solution until they disagree. The first mismatch is a small, readable failing test.',
  tagline: 'Let random inputs find your bug',
  hook: { big: '[-1]', small: 'the length-1 input that broke a “correct” Kadane in 8 random tries.' },
  terms: [
    { term: 'Brute force (oracle)', def: 'An obviously correct, slow solution used as the reference.' },
    { term: 'Generator', def: 'Code that produces small random inputs from a fixed seed.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['fast-io', 'kadane'],
  objectives: [
    'Build a brute force, a generator and a compare loop',
    'Keep failing cases small and reproducible',
    'Use stress testing after a wrong answer',
  ],
  concepts: ['competitive', 'testing'],
  steps: {
    understand: [
      p('When a judge says “wrong answer” and hides the test, you need your own failing case. Random small inputs hit the edge cases you forgot: length 1, all negative, duplicates. Because inputs are tiny, the failing case is easy to trace by hand.'),
      table(['Part', 'Rule'], [['Generator', 'Tiny sizes (1–8), small values including negatives and duplicates'], ['Brute force', 'The simplest code that is clearly right, any complexity'], ['Compare', 'Equal outputs, or a checker when several answers are valid'], ['Seed', 'Fixed, so a failure reproduces every run']]),
      key('Small beats big', 'A failing input of length 1 is understood in seconds. A failing input of length 10⁵ is not.'),
    ],
    logic: [
      ul([
        'for t in 1..N: build a random input, run both solutions.',
        'On the first mismatch, print the input and both outputs, then stop.',
        'Fix, rerun the same seed, then try new seeds.',
        'Use a hand-written generator (as below) so results are identical everywhere.',
      ]),
      warn('The oracle must be right', 'If the brute force shares the bug (same wrong assumption), every test “passes”. Keep it as naive as possible.'),
    ],
    java: [
      java('Stress test a buggy Kadane', String.raw`import java.util.*;

public class Main {
    static long seed = 42;

    static int rand(int bound) {
        seed = seed * 6364136223846793005L + 1442695040888963407L;
        return (int) ((seed >>> 33) % bound);
    }

    // Fast but buggy: best starts at 0, so all-negative arrays fail.
    static int fast(int[] a) {
        int best = 0, cur = 0;
        for (int x : a) {
            cur = Math.max(x, cur + x);
            best = Math.max(best, cur);
        }
        return best;
    }

    static int brute(int[] a) {
        int best = Integer.MIN_VALUE;
        for (int i = 0; i < a.length; i++) {
            int s = 0;
            for (int j = i; j < a.length; j++) best = Math.max(best, s += a[j]);
        }
        return best;
    }

    public static void main(String[] args) {
        for (int t = 1; t <= 1000; t++) {
            int[] a = new int[1 + rand(4)];
            for (int i = 0; i < a.length; i++) a[i] = rand(11) - 5;
            if (fast(a) != brute(a)) {
                System.out.println("test " + t + ": " + Arrays.toString(a));
                System.out.println("fast = " + fast(a) + ", brute = " + brute(a));
                return;
            }
        }
        System.out.println("all passed");
    }
}`, 'test 8: [-1]\nfast = 0, brute = -1'),
    ],
    dryrun: [
      trace(['Step', 'What happens on test 8'], [['Generate', 'a = [−1]'], ['fast', 'cur = −1, but best stays 0 → returns 0'], ['brute', 'the only subarray is [−1] → returns −1'], ['Compare', '0 ≠ −1 → print the input, stop'], ['Fix', 'start best at a[0] (or Integer.MIN_VALUE)']]),
      q(choice('sts-dry-1', 'Why does the generator use lengths 1–4 instead of 10⁵?', ['So the failing case is tiny and easy to trace', 'Large arrays are not allowed', 'Brute force would be wrong', 'To save memory'], 0, 'Tiny inputs hit edge cases often and stay readable.', 'testing')),
    ],
    complexity: [p('Each round runs both solutions on a tiny input, so thousands of rounds take well under a second even with an O(n³) brute force.')],
    practise: [
      q(choice('sts-p-1', 'Both solutions agree on 10 000 random tests, but the judge still says wrong answer. Most likely?', ['The generator never produces the failing shape (e.g. huge values or n = 1)', 'The judge is wrong', 'Java is non-deterministic', 'You need more tests of the same kind'], 0, 'Widen the generator: extremes, duplicates, overflow-sized values.', 'testing')),
      q(choice('sts-p-2', 'A problem accepts any valid answer (several are correct). How do you compare?', ['Write a checker that validates the fast output', 'Compare strings exactly', 'Skip testing', 'Sort both outputs'], 0, 'Exact comparison would flag correct but different answers.', 'testing')),
    ],
  },
  mistakes: [
    'A brute force that shares the fast solution’s bug.',
    'Generating only large inputs, so failures are unreadable.',
    'Random seeds that change every run, so a failure cannot be reproduced.',
  ],
  interview: [{ q: 'How do you test a tricky function under time pressure?', a: 'Edge cases by hand first; if possible, a quick brute force compared on small random inputs to catch what I missed.' }],
  problems: [
    problem({
      id: 'sts-third-max', title: 'Third distinct maximum', difficulty: 'easy', concepts: ['testing'],
      statement: 'Return the third largest distinct value in nums. If there are fewer than three distinct values, return the largest. A classic for edge-case bugs: test it hard.',
      constraints: ['1 ≤ n ≤ 10⁴', 'values span the whole int range'],
      sig: { name: 'thirdMax', params: [['nums', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 2, 1]], expect: 1, sample: true }, { args: [[1, 2]], expect: 2, note: 'fewer than three distinct' },
        { args: [[2, 2, 3, 1]], expect: 1, note: 'duplicates' }, { args: [[1, 2, -2147483648]], expect: -2147483648, note: 'the minimum int is a real value' },
        { args: [[1, 1, 2]], expect: 2 }, { args: [[5, 4, 4, 3, 3]], expect: 3 },
      ],
      hints: ['Brute force for stress testing: a TreeSet of the values.', 'Fast: keep the top three distinct values in one pass.', 'Use long with Long.MIN_VALUE as “empty”, since Integer.MIN_VALUE can be real data.'],
      approaches: [
        { title: 'TreeSet (the oracle)', idea: 'Obviously correct.', code: String.raw`import java.util.*;

class Solution {
    public int thirdMax(int[] nums) {
        TreeSet<Integer> set = new TreeSet<>();
        for (int x : nums) set.add(x);
        if (set.size() < 3) return set.last();
        set.pollLast();
        set.pollLast();
        return set.last();
    }
}`, time: 'O(n log n)', space: 'O(n)' },
        { title: 'Top three in one pass', idea: 'Long sentinels avoid the Integer.MIN_VALUE trap.', code: String.raw`class Solution {
    public int thirdMax(int[] nums) {
        long a = Long.MIN_VALUE, b = Long.MIN_VALUE, c = Long.MIN_VALUE;
        for (int x : nums) {
            if (x == a || x == b || x == c) continue;
            if (x > a) { c = b; b = a; a = x; }
            else if (x > b) { c = b; b = x; }
            else if (x > c) c = x;
        }
        return (int) (c == Long.MIN_VALUE ? a : c);
    }
}`, time: 'O(n)', space: 'O(1)' },
      ],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'sts-close-pairs', title: 'Close pairs', difficulty: 'medium', concepts: ['testing', 'two-pointers'],
      statement: 'Count pairs i < j with |nums[i] − nums[j]| ≤ k.',
      constraints: ['1 ≤ n ≤ 10⁵', '0 ≤ k ≤ 10⁹'],
      sig: { name: 'countPairs', params: [['nums', 'int[]'], ['k', 'int']], returns: 'long' },
      tests: [
        { args: [[1, 3, 6], 2], expect: 1, sample: true }, { args: [[1, 1, 1], 0], expect: 3, note: 'equal values' }, { args: [[5], 10], expect: 0 },
        { args: [[1, 5, 9, 13], 4], expect: 3 }, { args: [[4, 1, 7, 10], 3], expect: 3 }, { args: [[-2, 0, 2], 4], expect: 3 },
      ],
      hints: ['Brute force: check every pair, O(n²). Keep it as your oracle.', 'Order does not matter for the count: sort first.', 'For each right end j, move left while a[j] − a[left] > k; add j − left.'],
      approaches: [
        { title: 'All pairs (the oracle)', idea: 'Two loops.', code: String.raw`class Solution {
    public long countPairs(int[] nums, int k) {
        long count = 0;
        for (int i = 0; i < nums.length; i++)
            for (int j = i + 1; j < nums.length; j++)
                if (Math.abs((long) nums[i] - nums[j]) <= k) count++;
        return count;
    }
}`, time: 'O(n²)', space: 'O(1)' },
        { title: 'Sort + two pointers', idea: 'Each j pairs with every index in [left, j).', code: String.raw`import java.util.*;

class Solution {
    public long countPairs(int[] nums, int k) {
        int[] a = nums.clone();
        Arrays.sort(a);
        long count = 0;
        for (int j = 0, left = 0; j < a.length; j++) {
            while ((long) a[j] - a[left] > k) left++;
            count += j - left;
        }
        return count;
    }
}`, time: 'O(n log n)', space: 'O(n)' },
      ],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sts-a-1', 'A stress test needs…', ['a brute force, a generator and a compare loop', 'only the fast solution', 'the judge’s tests', 'a debugger'], 0, 'The three parts produce and check random cases.', 'testing'),
      choice('sts-a-2', 'Why fix the random seed?', ['So a failure reproduces exactly', 'Speed', 'Java requires it', 'To get bigger numbers'], 0, 'You can rerun the same failing case after a fix.', 'testing'),
      choice('sts-a-3', 'Good generator sizes for finding bugs:', ['1–8 elements', 'exactly 10⁵', 'always 0', '10⁹'], 0, 'Tiny inputs make failures readable.', 'testing'),
      choice('sts-a-4', 'The brute force and fast solution agree but both are wrong. What went wrong?', ['They share a wrong assumption', 'Too many tests', 'The seed', 'Nothing'], 0, 'The oracle must be independent and naive.', 'testing'),
    ],
    problems: ['sts-third-max'],
  },
  takeaways: [
    'Oracle + generator + compare loop.',
    'Tiny random inputs, fixed seed.',
    'The first mismatch is your hidden test.',
  ],
  sources: [{ title: 'Laaksonen, Guide to Competitive Programming (2nd ed., 2020)' }],
}

export const contestStrategy: Topic = {
  id: 'contest-strategy',
  title: 'Contest strategy',
  summary: 'Read every problem first, solve in order of difficulty, switch when stuck, and run a short checklist before every submit. Most lost points are overflow, edge cases and wrong output format, not missing algorithms.',
  tagline: 'Spend minutes where they score',
  hook: { big: '20 min', small: 'penalty per wrong submission in ICPC-style scoring: check before you submit.' },
  terms: [
    { term: 'Penalty time', def: 'ICPC-style: minutes from the start to each accepted solve, plus 20 per earlier wrong attempt on it.' },
    { term: 'Verdict', def: 'The judge’s answer: Accepted, Wrong Answer, Time Limit Exceeded, Runtime Error.' },
  ],
  minutes: 20,
  difficulty: 'medium',
  prerequisites: ['stress-testing', 'constraints'],
  objectives: [
    'Plan the order of problems in a contest',
    'Run a pre-submit checklist',
    'Respond to each verdict systematically',
  ],
  concepts: ['competitive', 'strategy'],
  steps: {
    understand: [
      p('Problems are rarely sorted by difficulty. Spend the first minutes reading all of them, then take the easiest first: an early solve earns the same as a late one and costs fewer penalty minutes. Check the scoreboard: problems many teams have solved are usually easier.'),
      table(['Verdict', 'First checks'], [['Wrong Answer', 'Overflow, n = 1, output format, re-read the statement; then stress test'], ['Time Limit Exceeded', 'Complexity vs constraints, Scanner/println I/O, infinite loop'], ['Runtime Error', 'Array bounds, division by zero, recursion depth, null'], ['Memory Limit', 'n² arrays, boxed Integer collections, copies in recursion']]),
      key('Pre-submit checklist', 'long for sums and products · n = 1 and max n · exact output format · debug prints removed · complexity fits the limit.'),
    ],
    logic: [
      ul([
        'Read every problem; rank by estimated difficulty and scoreboard solves.',
        'Solve easiest first; write the approach in a comment before coding.',
        'Stuck 20+ minutes with no new idea: switch problems and come back.',
        'Before each submit: the checklist. After a wrong answer: think before resubmitting.',
      ]),
      warn('Blind resubmits', 'Changing one thing at random and resubmitting adds penalty without information. Find a failing case first.'),
    ],
    java: [
      java('The most common wrong answer', String.raw`public class Main {
    public static void main(String[] args) {
        int a = 2_000_000_000;
        System.out.println(a + a);
        System.out.println((long) a + a);
        int x = 100_000;
        System.out.println(x * x);
        System.out.println((long) x * x);
    }
}`, '-294967296\n4000000000\n1410065408\n10000000000'),
    ],
    dryrun: [
      trace(['Minute', 'Decision'], [['0–10', 'Read all five problems; B and D look easy'], ['10–25', 'Solve B, run the checklist, submit: Accepted'], ['25–45', 'Solve D: Wrong Answer → found an overflow, fix: Accepted'], ['45–70', 'A: stuck at minute 65 → switch to E'], ['70+', 'E solved; return to A with fresh eyes']], 'An example plan, not a rule'),
      q(choice('cst-dry-1', 'D got Wrong Answer. What should come before resubmitting?', ['Find the cause: checklist, then a stress test', 'Resubmit the same code', 'Switch language', 'Add random prints'], 0, 'Each wrong attempt costs penalty; information first.', 'strategy')),
    ],
    complexity: [p('Budget roughly 10⁸ simple operations per second when matching your algorithm to the time limit.')],
    practise: [
      q(output('cst-p-1', 'What does this print?', 'int n = 50_000;\nSystem.out.println(n * (n - 1) / 2);', '-897508648', 'n · (n − 1) = 2 499 950 000 overflows int before the division; use (long) n * (n − 1) / 2.', 'strategy')),
      q(choice('cst-p-2', 'Your O(n) solution gets Time Limit Exceeded with n = 10⁶. First check?', ['Scanner and per-line println', 'Switch to O(log n)', 'Use more threads', 'Remove comments'], 0, 'Slow I/O dominates at this input size.', 'strategy')),
    ],
  },
  mistakes: [
    'Solving problems in the order printed instead of by difficulty.',
    'Staying on one problem for an hour without progress.',
    'Submitting without the checklist (overflow, n = 1, format).',
  ],
  interview: [{ q: 'Does contest experience help in interviews?', a: 'It builds speed, pattern recognition and testing habits; interviews add communication, so practise explaining too.' }],
  problems: [
    problem({
      id: 'cst-max-product', title: 'Largest pair product', difficulty: 'easy', concepts: ['strategy'],
      statement: 'Return the largest product nums[i] · nums[j] over i ≠ j. Watch the checklist: negatives and overflow.',
      constraints: ['2 ≤ n ≤ 10⁵', '−10⁹ ≤ nums[i] ≤ 10⁹'],
      sig: { name: 'maxPairProduct', params: [['nums', 'int[]']], returns: 'long' },
      tests: [
        { args: [[1, 5, 3, 4]], expect: 20, sample: true }, { args: [[-10, -3, 5, 6]], expect: 30, note: 'two negatives' }, { args: [[-10, 2]], expect: -20, note: 'only one pair' },
        { args: [[1000000000, 1000000000]], expect: 1000000000000000000, note: 'needs long' }, { args: [[-5, -4, 0]], expect: 20 },
      ],
      hints: ['The answer is either the two largest or the two smallest values multiplied.', 'Track max1 ≥ max2 and min1 ≤ min2 in one pass.', 'Multiply in long.'],
      approaches: [{ title: 'Two largest vs two smallest', idea: 'One pass, four variables.', code: String.raw`class Solution {
    public long maxPairProduct(int[] nums) {
        long max1 = Long.MIN_VALUE, max2 = Long.MIN_VALUE, min1 = Long.MAX_VALUE, min2 = Long.MAX_VALUE;
        for (int x : nums) {
            if (x > max1) { max2 = max1; max1 = x; } else if (x > max2) max2 = x;
            if (x < min1) { min2 = min1; min1 = x; } else if (x < min2) min2 = x;
        }
        return Math.max(max1 * max2, min1 * min2);
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('cst-a-1', 'At the start of a contest you should…', ['solve problem A first', 'read every problem, then start with the easiest', 'pick the hardest', 'write templates'], 1, 'Problems are rarely in difficulty order.', 'strategy'),
      choice('cst-a-2', 'Runtime Error most often means…', ['array index out of bounds or deep recursion', 'a wrong algorithm', 'slow I/O', 'wrong output format'], 0, 'The program crashed rather than printing a wrong answer.', 'strategy'),
      choice('cst-a-3', 'Which belongs on the pre-submit checklist?', ['long for sums and products', 'longer variable names', 'more comments', 'a second language'], 0, 'Overflow is among the most common wrong answers.', 'strategy'),
      choice('cst-a-4', 'Stuck for 25 minutes with no new idea. Best move?', ['Switch to another problem', 'Keep going no matter what', 'Resubmit', 'Stop the contest'], 0, 'Fresh problems score; come back later with new eyes.', 'strategy'),
    ],
    problems: ['cst-max-product'],
  },
  takeaways: [
    'Read all, solve easiest first, switch when stuck.',
    'Checklist before every submit.',
    'Wrong answer → find a failing case, then fix.',
  ],
  sources: [{ title: 'ICPC World Finals rules: scoring and penalty time (icpc.global)' }],
}

export const COMPETITIVE = [fastIo, stressTesting, contestStrategy]
