import type { Topic } from '@/lib/learn/types'

import { choice, java, key, order, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const solvingMethod: Topic = {
  id: 'solving-method',
  title: 'From problem to code',
  summary: 'A five-step routine for any problem: understand, examples, brute force, improve, test.',
  tagline: 'Think first, type second',
  hook: { big: '5 steps', small: 'that turn a blank page into working code, every time.' },
  terms: [
    { term: 'Brute force', def: 'The simplest correct solution, usually trying everything.' },
    { term: 'Edge case', def: 'An input at the limits: empty, one item, all equal, negative, huge.' },
    { term: 'Invariant', def: 'A fact that stays true on every loop pass; it’s why the loop is correct.' },
  ],
  minutes: 20,
  difficulty: 'beginner',
  prerequisites: ['debugging'],
  objectives: [
    'Follow the five steps on a new problem',
    'List edge cases before coding',
    'Start from brute force and find the waste to remove',
  ],
  concepts: ['problem-solving'],
  steps: {
    understand: [
      p('Most wrong answers come from solving the wrong problem or skipping a case, not from bad Java. A fixed routine stops both.'),
      table(['Step', 'Ask yourself'], [
        ['1. Understand', 'What are the inputs, the output, the limits? Restate it in one sentence.'],
        ['2. Examples', 'Work 2–3 small cases by hand, including an edge case.'],
        ['3. Brute force', 'What is the simplest thing that is surely correct? What does it cost?'],
        ['4. Improve', 'What work is repeated or wasted? Which structure removes it?'],
        ['5. Test', 'Run the examples and the edge cases. Trace one by hand.'],
      ]),
      key('Constraints are hints', 'n ≤ 20 invites trying all subsets; n ≤ 10⁵ needs O(n log n) or better. The module on complexity shows how to read them.'),
    ],
    logic: [
      ul([
        'Edge cases to always try: empty, one element, two elements, all the same, sorted, reverse sorted, negatives, the largest value.',
        'Write the brute force even if you won’t submit it: it checks your fast version.',
        'Name the waste: “I recompute this sum every time” → prefix sums; “I search for x again and again” → a HashSet.',
      ]),
      warn('Don’t code at step 1', 'Typing before you can solve a small example by hand only produces confusing bugs faster.'),
    ],
    java: [
      java('Brute force, then improved', String.raw`import java.util.*;

public class Main {
    // Brute force: is there a pair that sums to target? Try every pair: O(n²).
    static boolean pairBrute(int[] a, int target) {
        for (int i = 0; i < a.length; i++)
            for (int j = i + 1; j < a.length; j++)
                if (a[i] + a[j] == target) return true;
        return false;
    }

    // Waste: for each x we search the array for target - x. A set answers that in O(1).
    static boolean pairFast(int[] a, int target) {
        Set<Integer> seen = new HashSet<>();
        for (int x : a) {
            if (seen.contains(target - x)) return true;
            seen.add(x);
        }
        return false;
    }

    public static void main(String[] args) {
        int[] a = {8, 3, 5, 1};
        System.out.println(pairBrute(a, 9) + " " + pairFast(a, 9));
        System.out.println(pairBrute(a, 2) + " " + pairFast(a, 2));
        System.out.println(pairFast(new int[0], 5));   // edge case: empty
    }
}`, 'true true\nfalse false\nfalse'),
    ],
    dryrun: [
      trace(['x', 'target − x', 'seen before?', 'seen after'], [['8', '1', 'no', '{8}'], ['3', '6', 'no', '{8, 3}'], ['5', '4', 'no', '{8, 3, 5}'], ['1', '8', 'yes → true', '–']], 'pairFast([8, 3, 5, 1], 9)'),
      q(choice('sm-dry-1', 'Why test pairFast against pairBrute?', ['It’s faster', 'The brute force is easy to trust, so disagreements reveal bugs', 'Java requires it', 'To use more memory'], 1, 'Comparing against a simple correct version is the cheapest bug finder.', 'problem-solving')),
    ],
    complexity: [p('Brute force here is O(n²) time, O(1) space; the set version is O(n) time, O(n) space. Trading memory for time is the most common improvement.')],
    practise: [
      q(order('sm-p-1', 'Put the routine in order.', ['Understand the problem', 'Work small examples', 'Write a brute force', 'Improve it', 'Test with edge cases'], 'Understanding comes first; testing closes the loop.', 'problem-solving')),
      q(choice('sm-p-2', 'Which is the most useful edge case for “return the largest element”?', ['[1, 2, 3]', '[−5, −2, −9]', '[10, 20]', '[3, 1, 2]'], 1, 'All negatives catch the bug of starting max at 0.', 'problem-solving')),
    ],
  },
  mistakes: [
    'Coding before solving one example by hand.',
    'Skipping the brute force and having nothing to check against.',
    'Forgetting empty and single-element inputs.',
  ],
  interview: [{ q: 'What should you say first in a coding interview?', a: 'Restate the problem, ask about limits and edge cases, then describe the brute force and its cost before improving it.' }],
  problems: [
    problem({
      id: 'sm-max', title: 'Largest element', difficulty: 'beginner', concepts: ['problem-solving'],
      statement: 'Return the largest value in a. Think about the edge cases first.',
      constraints: ['1 ≤ a.length ≤ 10⁵', '−10⁹ ≤ a[i] ≤ 10⁹'],
      sig: { name: 'largest', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 9, 2]], expect: 9, sample: true }, { args: [[-5, -2, -9]], expect: -2, note: 'all negative' },
        { args: [[7]], expect: 7 }, { args: [[4, 4, 4]], expect: 4 }, { args: [[-1000000000, 1000000000]], expect: 1000000000 },
      ],
      hints: ['What should max start as?', 'Starting at 0 fails on all-negative input.', 'Start with a[0] and compare every element.'],
      approaches: [{ title: 'Single scan', idea: 'Start from the first element, keep the bigger one.', code: String.raw`class Solution {
    public int largest(int[] a) {
        int best = a[0];
        for (int x : a) if (x > best) best = x;
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'sm-has-pair', title: 'Pair with a sum', difficulty: 'easy', concepts: ['problem-solving'],
      statement: 'Return true if two different positions in a hold values that sum to target. Write the O(n²) brute force first, then improve it.',
      constraints: ['0 ≤ a.length ≤ 10⁵', '−10⁹ ≤ a[i], target ≤ 10⁹'],
      sig: { name: 'hasPair', params: [['a', 'int[]'], ['target', 'int']], returns: 'boolean' },
      tests: [
        { args: [[8, 3, 5, 1], 9], expect: true, sample: true }, { args: [[8, 3, 5, 1], 2], expect: false }, { args: [[], 5], expect: false },
        { args: [[4], 8], expect: false, note: 'one element can’t pair with itself' }, { args: [[4, 4], 8], expect: true },
      ],
      hints: ['Brute force: check every pair i < j.', 'For each x you want to know whether target − x appeared earlier.', 'A HashSet of values seen so far answers that in O(1).'],
      approaches: [
        { title: 'All pairs', idea: 'Two nested loops.', code: String.raw`class Solution {
    public boolean hasPair(int[] a, int target) {
        for (int i = 0; i < a.length; i++)
            for (int j = i + 1; j < a.length; j++)
                if ((long) a[i] + a[j] == target) return true;
        return false;
    }
}`, time: 'O(n²)', space: 'O(1)' },
        { title: 'Seen set', idea: 'Look for the complement among earlier values.', code: String.raw`import java.util.*;

class Solution {
    public boolean hasPair(int[] a, int target) {
        Set<Long> seen = new HashSet<>();
        for (int x : a) {
            if (seen.contains((long) target - x)) return true;
            seen.add((long) x);
        }
        return false;
    }
}`, time: 'O(n)', space: 'O(n)' },
      ],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sm-a-1', 'What is the point of writing a brute force?', ['It’s always fast enough', 'It is simple to trust and shows where the waste is', 'Interviewers forbid it', 'It uses less memory'], 1, 'It’s your reference answer and your starting point.', 'problem-solving'),
      choice('sm-a-2', 'Which question belongs to step 1?', ['Which data structure is fastest?', 'What are the input limits?', 'Does my code compile?', 'Is the output correct?'], 1, 'Understanding includes the constraints.', 'problem-solving'),
      choice('sm-a-3', '“I search the array for the same kind of value inside a loop.” The usual fix is…', ['Sort twice', 'A HashSet or HashMap', 'Recursion', 'A bigger array'], 1, 'Repeated searching becomes O(1) lookups.', 'problem-solving'),
      output('sm-a-4', 'This max has a bug. What does it print?', 'int[] a = {-3, -1, -7};\nint best = 0;\nfor (int x : a) if (x > best) best = x;\nSystem.out.println(best);', '0', 'Starting at 0 beats every negative: the edge case catches it.', 'problem-solving'),
    ],
    problems: ['sm-has-pair'],
  },
  takeaways: [
    'Understand, examples, brute force, improve, test.',
    'Edge cases first: empty, one, equal, negative, huge.',
    'Improvement = finding and removing repeated work.',
  ],
  sources: [{ title: 'Pólya, How to Solve It (1945)' }],
}

export const mathToolkit: Topic = {
  id: 'math-toolkit',
  title: 'Math toolkit: logs, sums, gcd, primes, modulo',
  summary: 'The few math facts algorithms use all the time.',
  tagline: 'Just enough math',
  hook: { big: 'log₂(10⁹) ≈ 30', small: 'halvings take a billion down to one.' },
  terms: [
    { term: 'log₂ n', def: 'How many times you can halve n before reaching 1.' },
    { term: 'gcd', def: 'Greatest common divisor: the largest number dividing both.' },
    { term: 'Prime', def: 'A number above 1 whose only divisors are 1 and itself.' },
    { term: 'Modulo', def: 'a % m: the remainder after dividing by m.' },
  ],
  minutes: 30,
  difficulty: 'beginner',
  prerequisites: ['operators', 'control-flow'],
  objectives: [
    'Use log₂, 1 + 2 + … + n and the geometric sum in estimates',
    'Compute gcd with Euclid and test primes in O(√n)',
    'Keep big answers small with % 1_000_000_007',
  ],
  concepts: ['math'],
  steps: {
    understand: [
      table(['Fact', 'Value', 'Where it shows up'], [
        ['log₂ n', 'halvings to reach 1', 'binary search, balanced trees, merge sort'],
        ['1 + 2 + … + n', 'n(n + 1) / 2', 'nested loops where j runs to i'],
        ['1 + 2 + 4 + … + 2ᵏ', '2ᵏ⁺¹ − 1', 'doubling arrays, binary trees'],
        ['gcd(a, b)', 'gcd(b, a % b)', 'fractions, cycles, rotations'],
        ['Divisors of n', 'come in pairs (d, n/d)', 'prime test up to √n'],
      ]),
      key('Modulo arithmetic', '(a + b) % m = ((a % m) + (b % m)) % m, and the same for ×. So you can take % m after every step and the answer stays right while the numbers stay small.'),
    ],
    logic: [
      ul([
        'Euclid: gcd(a, 0) = a; otherwise gcd(a, b) = gcd(b, a % b). lcm = a / gcd · b.',
        'Prime test: try d = 2, 3, … while d·d ≤ n. If none divides n, it’s prime.',
        'Sieve of Eratosthenes: all primes up to n in O(n log log n).',
        'Mod with negatives: Java’s -7 % 3 is −1. Use ((x % m) + m) % m to get 0..m − 1.',
      ]),
      warn('Overflow before %', 'a * b % m overflows if a and b are near 10⁹. Write (long) a * b % m.'),
    ],
    java: [
      java('gcd, primes and modulo', String.raw`public class Main {
    static int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }

    static boolean isPrime(int n) {
        if (n < 2) return false;
        for (int d = 2; (long) d * d <= n; d++) if (n % d == 0) return false;
        return true;
    }

    public static void main(String[] args) {
        System.out.println(gcd(48, 18) + " " + (48 / gcd(48, 18) * 18));   // gcd, lcm
        System.out.println(isPrime(97) + " " + isPrime(91));
        boolean[] composite = new boolean[31];
        StringBuilder primes = new StringBuilder();
        for (int i = 2; i <= 30; i++) {
            if (composite[i]) continue;
            primes.append(i).append(' ');
            for (int j = i * i; j <= 30; j += i) composite[j] = true;
        }
        System.out.println(primes.toString().trim());
        final int MOD = 1_000_000_007;
        long fact = 1;
        for (int i = 1; i <= 20; i++) fact = fact * i % MOD;
        System.out.println(fact);
        System.out.println(((-7 % 3) + 3) % 3);
    }
}`, '6 144\ntrue false\n2 3 5 7 11 13 17 19 23 29\n146326063\n2'),
    ],
    dryrun: [
      trace(['a', 'b', 'a % b'], [['48', '18', '12'], ['18', '12', '6'], ['12', '6', '0'], ['6', '0', 'stop: gcd = 6']], 'gcd(48, 18)'),
      q(output('mt-dry-1', 'What does this print?', 'int a = 21, b = 14;\nwhile (b != 0) { int t = a % b; a = b; b = t; }\nSystem.out.println(a);', '7', '21 % 14 = 7, then 14 % 7 = 0.', 'math')),
    ],
    complexity: [p('Euclid takes O(log min(a, b)) steps. The trial-division prime test is O(√n). The sieve is O(n log log n), nearly linear.')],
    practise: [
      q(choice('mt-p-1', 'About how many halvings take 1,000,000 down to 1?', ['10', '20', '1,000', '500,000'], 1, '2²⁰ ≈ 10⁶, so about 20.', 'math')),
      q(choice('mt-p-2', 'A loop runs j from 0 to i for each i < n. Total passes?', ['n', 'n log n', 'about n² / 2', '2ⁿ'], 2, '0 + 1 + … + (n − 1) = n(n − 1)/2.', 'math')),
    ],
  },
  mistakes: [
    'Multiplying two ints near 10⁹ before taking % (overflow).',
    'Testing primes all the way to n instead of √n.',
    'Expecting % to be non-negative for negative numbers.',
  ],
  interview: [{ q: 'Why do problems ask for the answer mod 10⁹ + 7?', a: 'The true answer is huge; 10⁹ + 7 is prime and its products still fit in a long, so you can reduce after every step.' }],
  problems: [
    problem({
      id: 'mt-gcd', title: 'Greatest common divisor', difficulty: 'beginner', concepts: ['math'],
      statement: 'Return gcd(a, b). gcd(x, 0) = x.',
      constraints: ['0 ≤ a, b ≤ 10⁹', 'not both 0'],
      sig: { name: 'gcd', params: [['a', 'int'], ['b', 'int']], returns: 'int' },
      tests: [
        { args: [48, 18], expect: 6, sample: true }, { args: [7, 0], expect: 7 }, { args: [0, 5], expect: 5 },
        { args: [17, 13], expect: 1 }, { args: [1000000000, 999999999], expect: 1 },
      ],
      hints: ['Trying every divisor is too slow for 10⁹.', 'gcd(a, b) = gcd(b, a % b).', 'Stop when b is 0; the answer is a.'],
      approaches: [{ title: 'Euclid', idea: 'Replace (a, b) by (b, a % b) until b is 0.', code: String.raw`class Solution {
    public int gcd(int a, int b) {
        while (b != 0) {
            int t = a % b;
            a = b;
            b = t;
        }
        return a;
    }
}`, time: 'O(log min(a, b))', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'mt-count-primes', title: 'Count primes', difficulty: 'easy', concepts: ['math'],
      statement: 'Return how many primes are strictly less than n.',
      constraints: ['0 ≤ n ≤ 5 · 10⁶'],
      sig: { name: 'countPrimes', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [10], expect: 4, sample: true }, { args: [0], expect: 0 }, { args: [2], expect: 0 },
        { args: [3], expect: 1 }, { args: [5000000], expect: 348513 },
      ],
      hints: ['Testing each number up to √n is too slow for 5 million numbers.', 'Cross out multiples of each prime instead.', 'Sieve: for each unmarked i, mark i·i, i·i + i, … as composite.'],
      approaches: [{ title: 'Sieve of Eratosthenes', idea: 'Mark multiples; what stays unmarked is prime.', code: String.raw`class Solution {
    public int countPrimes(int n) {
        if (n < 3) return 0;
        boolean[] composite = new boolean[n];
        int count = 0;
        for (int i = 2; i < n; i++) {
            if (composite[i]) continue;
            count++;
            for (long j = (long) i * i; j < n; j += i) composite[(int) j] = true;
        }
        return count;
    }
}`, time: 'O(n log log n)', space: 'O(n)' }],
      expected: { time: 'O(n log log n)', space: 'O(n)' },
    }),
    problem({
      id: 'mt-pow-mod', title: 'Sum of squares, mod 10⁹ + 7', difficulty: 'easy', concepts: ['math'],
      statement: 'Return (1² + 2² + … + n²) % 1,000,000,007.',
      constraints: ['1 ≤ n ≤ 10⁷'],
      sig: { name: 'sumSquares', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [3], expect: 14, sample: true }, { args: [1], expect: 1 }, { args: [10], expect: 385 },
        { args: [100000], expect: 331016634 }, { args: [10000000], expect: 1333000 },
      ],
      hints: ['The real sum is far beyond a long.', 'Take % after every addition.', 'Square in long: (long) i * i % MOD.'],
      approaches: [{ title: 'Reduce as you go', idea: 'Keep the running sum below MOD.', code: String.raw`class Solution {
    public int sumSquares(int n) {
        final long MOD = 1_000_000_007L;
        long s = 0;
        for (int i = 1; i <= n; i++) s = (s + (long) i * i % MOD) % MOD;
        return (int) s;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('mt-a-1', 'log₂(1024) is…', ['8', '10', '32', '512'], 1, '2¹⁰ = 1024.', 'math'),
      choice('mt-a-2', 'Why stop a prime test at √n?', ['Primes are small', 'If n = a·b with both > √n then a·b > n', 'It’s a guess', 'Java can’t go higher'], 1, 'Divisors pair up; one of each pair is ≤ √n.', 'math'),
      output('mt-a-3', 'What does this print?', 'System.out.println(-8 % 5);', '-3', 'Java keeps the sign of the left operand.', 'math'),
      choice('mt-a-4', '1 + 2 + 4 + … + 512 equals…', ['512', '1023', '1024', '2048'], 1, 'It is 2¹⁰ − 1 = 1023.', 'math'),
    ],
    problems: ['mt-count-primes'],
  },
  takeaways: [
    'log₂ n counts halvings: about 30 for 10⁹.',
    'gcd by Euclid in O(log n); prime test to √n; sieve for many primes.',
    'Reduce mod m after every step, in long.',
  ],
  sources: [{ title: 'Knuth, The Art of Computer Programming Vol. 2 §4.5.2 (Euclid’s algorithm)' }],
}

export const PROBLEM_SOLVING = [solvingMethod, mathToolkit]
