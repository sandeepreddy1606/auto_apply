import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const modular: Topic = {
  id: 'modular',
  title: 'Modular arithmetic',
  summary: 'When answers are huge, problems ask for them mod 1 000 000 007. Reduce after every + and ×, fix negatives with floorMod, and divide by multiplying with the modular inverse.',
  tagline: 'Keep numbers small, keep answers right',
  hook: { big: '10⁹ + 7', small: 'a prime: every non-zero value has an inverse, and two values below it multiply safely in a long.' },
  terms: [
    { term: 'a mod m', def: 'The remainder in [0, m) after dividing a by m.' },
    { term: 'Modular inverse', def: 'x with a·x ≡ 1 (mod m). Exists when gcd(a, m) = 1.' },
    { term: 'Fermat’s little theorem', def: 'For prime p and a not divisible by p: aᵖ⁻¹ ≡ 1, so a⁻¹ ≡ aᵖ⁻² (mod p).' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['math-toolkit', 'fast-power'],
  objectives: [
    'Add, subtract and multiply under a modulus without overflow',
    'Handle negative remainders',
    'Divide using the modular inverse',
  ],
  concepts: ['math', 'modular'],
  steps: {
    understand: [
      p('(a + b) mod m and (a · b) mod m can be computed from a mod m and b mod m, so reduce at every step and numbers never grow. Division is different: there is no “mod rule” for /. Instead multiply by the inverse, which for a prime modulus is a^(p − 2) by fast power.'),
      table(['Operation', 'Safe Java'], [['add', '(a + b) % M'], ['subtract', '((a - b) % M + M) % M'], ['multiply', 'a * b % M  (a, b < M, both long)'], ['divide by b', 'a * pow(b, M - 2) % M']]),
      key('Why long', 'Two values below 10⁹ + 7 multiply to about 10¹⁸: too big for int (≈ 2.1·10⁹), fine for long (≈ 9.2·10¹⁸).'),
    ],
    logic: [
      ul([
        'Store running answers as long; take % M after each + or ×.',
        'Java’s % keeps the sign of the dividend: −7 % 5 is −2. Use Math.floorMod(−7, 5) = 3.',
        'Inverse (prime M): pow(a, M − 2) with binary exponentiation, O(log M).',
        'Prefix sums with “divisible by k”: equal (prefix mod k) values mark a divisible subarray.',
      ]),
      warn('int × int overflows first', 'int a, b; long x = a * b; multiplies in int and overflows before the widening. Write (long) a * b.'),
    ],
    java: [
      java('The four operations', String.raw`public class Main {
    static final long M = 1_000_000_007L;

    static long pow(long b, long e) {
        long r = 1;
        b %= M;
        while (e > 0) {
            if ((e & 1) == 1) r = r * b % M;
            b = b * b % M;
            e >>= 1;
        }
        return r;
    }

    public static void main(String[] args) {
        long a = 123456789, b = 987654321;
        System.out.println((a + b) % M);
        System.out.println(a * b % M);
        System.out.println((-7 % 5) + " " + Math.floorMod(-7, 5));
        long inv3 = pow(3, M - 2);
        System.out.println(inv3 + " " + 3 * inv3 % M);
    }
}`, '111111103\n259106859\n-2 3\n333333336 1'),
    ],
    dryrun: [
      trace(['e (binary)', 'Bit', 'r', 'b'], [['13 (1101)', '1', '1·3 = 3', '3² = 9 ≡ 2'], ['6 (110)', '0', '3', '2² = 4'], ['3 (11)', '1', '3·4 = 12 ≡ 5', '4² = 16 ≡ 2'], ['1 (1)', '1', '5·2 = 10 ≡ 3', '–']], '3¹³ mod 7 by binary exponentiation'),
      q(choice('md-dry-1', 'How many multiplications does pow(b, e) need?', ['e', 'O(log e)', 'O(√e)', 'e / 2'], 1, 'One squaring per bit of e, plus at most one multiply per bit.', 'modular')),
    ],
    complexity: [p('+, −, × are O(1). An inverse by Fermat costs O(log M) ≈ 30 squarings.')],
    practise: [
      q(output('md-p-1', 'What does this print?', 'System.out.println((-13 % 4) + " " + Math.floorMod(-13, 4));', '-1 3', '% keeps the dividend’s sign; floorMod returns a value in [0, 4).', 'modular')),
      q(choice('md-p-2', 'Which a has no inverse mod 12?', ['5', '7', '8', '11'], 2, 'gcd(8, 12) = 4 ≠ 1, so no x gives 8x ≡ 1.', 'modular')),
    ],
  },
  mistakes: [
    'Multiplying two ints before casting to long.',
    'Forgetting + M after subtraction (negative answers).',
    'Dividing with / under a modulus instead of multiplying by the inverse.',
  ],
  interview: [{ q: 'Why 10⁹ + 7?', a: 'It is prime (so inverses exist), it fits in int, and the product of two residues fits in long.' }],
  problems: [
    problem({
      id: 'md-inverse', title: 'Modular inverse', difficulty: 'medium', concepts: ['modular'],
      statement: 'p is prime and a is not a multiple of p. Return x in [0, p) with a·x ≡ 1 (mod p).',
      constraints: ['2 ≤ p ≤ 10⁹ + 7, p prime', '1 ≤ a < p'],
      sig: { name: 'modInverse', params: [['a', 'int'], ['p', 'int']], returns: 'int' },
      tests: [
        { args: [3, 7], expect: 5, sample: true }, { args: [3, 1000000007], expect: 333333336 }, { args: [2, 1000000007], expect: 500000004 },
        { args: [1, 13], expect: 1 }, { args: [10, 13], expect: 4 }, { args: [123456789, 1000000007], expect: 18633540 },
      ],
      hints: ['Fermat: a^(p − 1) ≡ 1 (mod p).', 'So a^(p − 2) is the inverse.', 'Compute it with binary exponentiation in long.'],
      approaches: [{ title: 'Fermat + fast power', idea: 'a⁻¹ = a^(p − 2) mod p.', code: String.raw`class Solution {
    public int modInverse(int a, int p) {
        long r = 1, b = a % p;
        long e = p - 2;
        while (e > 0) {
            if ((e & 1) == 1) r = r * b % p;
            b = b * b % p;
            e >>= 1;
        }
        return (int) r;
    }
}`, time: 'O(log p)', space: 'O(1)' }],
      expected: { time: 'O(log p)', space: 'O(1)' },
    }),
    problem({
      id: 'md-subarrays-divisible', title: 'Subarrays divisible by k', difficulty: 'medium', concepts: ['modular', 'prefix-sums'],
      statement: 'Return the number of non-empty contiguous subarrays whose sum is divisible by k.',
      constraints: ['1 ≤ n ≤ 3·10⁴', '−10⁴ ≤ nums[i] ≤ 10⁴', '1 ≤ k ≤ 10⁴'],
      sig: { name: 'subarraysDivByK', params: [['nums', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[4, 5, 0, -2, -3, 1], 5], expect: 7, sample: true }, { args: [[5], 9], expect: 0 }, { args: [[-1, 2, 9], 2], expect: 2, note: 'negative prefix sums' },
        { args: [[0, 0], 1], expect: 3 }, { args: [[2, -2, 2, -4], 6], expect: 2 },
      ],
      hints: ['sum(i..j) = prefix[j + 1] − prefix[i].', 'It is divisible by k when both prefixes have the same remainder.', 'Count remainders with floorMod; start with count[0] = 1.'],
      approaches: [{ title: 'Count equal prefix remainders', idea: 'Each earlier prefix with the same remainder closes one subarray.', code: String.raw`class Solution {
    public int subarraysDivByK(int[] nums, int k) {
        int[] count = new int[k];
        count[0] = 1;
        int sum = 0, total = 0;
        for (int x : nums) {
            sum = Math.floorMod(sum + x, k);
            total += count[sum]++;
        }
        return total;
    }
}`, time: 'O(n)', space: 'O(k)' }],
      expected: { time: 'O(n)', space: 'O(k)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('md-a-1', 'In Java, −10 % 3 is…', ['2', '−1', '1', '−2'], 1, 'The result takes the sign of the dividend.', 'modular'),
      choice('md-a-2', 'For prime p, the inverse of a is…', ['a^(p − 1)', 'a^(p − 2)', 'p − a', 'p / a'], 1, 'Fermat: a · a^(p − 2) = a^(p − 1) ≡ 1.', 'modular'),
      choice('md-a-3', 'Why must a * b % M use long when a, b < 10⁹ + 7?', ['Style', 'The product can reach ~10¹⁸', 'Modulo needs long', 'Speed'], 1, 'int overflows past about 2.1 · 10⁹.', 'modular'),
      choice('md-a-4', '(a − b) mod M is computed safely as…', ['(a − b) % M', '((a − b) % M + M) % M', 'Math.abs(a − b) % M', '(a + b) % M'], 1, 'Adding M lifts a negative remainder into [0, M).', 'modular'),
    ],
    problems: ['md-inverse'],
  },
  takeaways: [
    'Reduce after every + and ×; use long for products.',
    'Negative remainders: floorMod or + M.',
    'Divide = multiply by a^(p − 2).',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms (4th ed.), §31.3–31.6' }],
}

export const combinatorics: Topic = {
  id: 'combinatorics',
  title: 'nCr mod p',
  summary: 'Counting answers are binomial coefficients. Precompute factorials and inverse factorials once, then every C(n, r) mod p is O(1).',
  tagline: 'Count choices without listing them',
  hook: { big: 'O(1)', small: 'per C(n, r) after an O(n) precompute.' },
  terms: [
    { term: 'C(n, r)', def: 'Ways to choose r items from n: n! / (r! (n − r)!).' },
    { term: 'Pascal’s rule', def: 'C(n, r) = C(n − 1, r − 1) + C(n − 1, r).' },
    { term: 'Catalan number', def: 'Cₙ = C(2n, n) / (n + 1): balanced bracket strings, BST shapes, …' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['modular'],
  objectives: [
    'Compute C(n, r) mod p with factorial tables',
    'Use Pascal’s triangle for small n or non-prime moduli',
    'Recognise counting problems that reduce to C(n, r)',
  ],
  concepts: ['math', 'combinatorics'],
  steps: {
    understand: [
      p('C(n, r) = n! · (r!)⁻¹ · ((n − r)!)⁻¹ mod p. Build fact[0..N] by multiplying up, compute invFact[N] = fact[N]^(p − 2) once, then walk down with invFact[i − 1] = invFact[i] · i. Every query is then three multiplications.'),
      table(['Method', 'Precompute', 'Query', 'Use when'], [['Factorials + inverses', 'O(N)', 'O(1)', 'p prime, n up to ~10⁶'], ['Pascal’s triangle', 'O(N²)', 'O(1)', 'n ≤ ~5000 or any modulus'], ['Multiplicative loop', '–', 'O(r)', 'one query, exact value fits in long']]),
      key('Spot it', 'Grid paths with right/down moves: C(m + n − 2, m − 1). Choosing positions for k identical items among n slots: C(n, k).'),
    ],
    logic: [
      ul([
        'fact[0] = 1; fact[i] = fact[i − 1] · i % p.',
        'invFact[N] = pow(fact[N], p − 2); invFact[i − 1] = invFact[i] · i % p.',
        'C(n, r) = 0 if r < 0 or r > n.',
        'C(n, r) = fact[n] · invFact[r] % p · invFact[n − r] % p.',
      ]),
      warn('Reduce between multiplications', 'fact[n] * invFact[r] * invFact[n − r] in one expression overflows long. Take % p after each multiply.'),
    ],
    java: [
      java('Factorial tables', String.raw`public class Main {
    static final long M = 1_000_000_007L;
    static final int N = 2000;
    static long[] fact = new long[N + 1], inv = new long[N + 1];

    static long pow(long b, long e) {
        long r = 1;
        b %= M;
        for (; e > 0; e >>= 1, b = b * b % M) if ((e & 1) == 1) r = r * b % M;
        return r;
    }

    static long C(int n, int r) {
        if (r < 0 || r > n) return 0;
        return fact[n] * inv[r] % M * inv[n - r] % M;
    }

    public static void main(String[] args) {
        fact[0] = 1;
        for (int i = 1; i <= N; i++) fact[i] = fact[i - 1] * i % M;
        inv[N] = pow(fact[N], M - 2);
        for (int i = N; i > 0; i--) inv[i - 1] = inv[i] * i % M;
        System.out.println(C(10, 3));
        System.out.println(C(1000, 500));
        System.out.println(C(20, 10) * pow(11, M - 2) % M);
    }
}`, '120\n159835829\n16796'),
    ],
    dryrun: [
      trace(['n', 'Row of Pascal’s triangle'], [['0', '1'], ['1', '1 1'], ['2', '1 2 1'], ['3', '1 3 3 1'], ['4', '1 4 6 4 1']], 'Each entry is the sum of the two above it'),
      q(choice('cm-dry-1', 'C(5, 2) from row 4 is…', ['C(4,1) + C(4,2) = 4 + 6 = 10', '4 · 6', '6', '5'], 0, 'Pascal’s rule adds the two entries above.', 'combinatorics')),
    ],
    complexity: [p('O(N) precompute plus one O(log p) inverse; each query O(1). Pascal: O(N²) time and memory.')],
    practise: [
      q(output('cm-p-1', 'What does this print?', 'int[][] c = new int[6][6];\nfor (int i = 0; i < 6; i++) {\n    c[i][0] = 1;\n    for (int j = 1; j <= i; j++) c[i][j] = c[i - 1][j - 1] + c[i - 1][j];\n}\nSystem.out.println(c[5][2] + " " + c[5][5]);', '10 1', 'Row 5 of Pascal’s triangle is 1 5 10 10 5 1.', 'combinatorics')),
      q(choice('cm-p-2', 'Right/down paths from the top-left to the bottom-right of a 3 × 3 grid of cells:', ['6', '9', '4', '3'], 0, '4 moves, choose which 2 are “down”: C(4, 2).', 'combinatorics')),
    ],
  },
  mistakes: [
    'Computing n! exactly (overflows long at 21!).',
    'Dividing factorials with / instead of using inverses.',
    'Not returning 0 for r > n.',
  ],
  interview: [{ q: 'The modulus is not prime. Now what?', a: 'Inverses may not exist. Use Pascal’s triangle (only additions) if n is small, or Lucas / CRT for advanced cases.' }],
  problems: [
    problem({
      id: 'cm-ncr', title: 'Binomial coefficient mod p', difficulty: 'medium', concepts: ['combinatorics'],
      statement: 'Return C(n, r) mod 1 000 000 007. Return 0 when r > n.',
      constraints: ['0 ≤ n, r ≤ 10⁵'],
      sig: { name: 'nCr', params: [['n', 'int'], ['r', 'int']], returns: 'int' },
      tests: [
        { args: [5, 2], expect: 10, sample: true }, { args: [10, 0], expect: 1 }, { args: [3, 5], expect: 0, note: 'r > n' },
        { args: [18, 9], expect: 48620 }, { args: [1000, 500], expect: 159835829 }, { args: [100000, 50000], expect: 149033233 },
      ],
      hints: ['Build factorials up to n mod p.', 'Get the inverse of n! with Fermat, then walk inverses down.', 'Multiply three values, reducing after each step.'],
      approaches: [{ title: 'Factorial tables', idea: 'n! · (r!)⁻¹ · ((n − r)!)⁻¹.', code: String.raw`class Solution {
    static final long M = 1_000_000_007L;

    long pow(long b, long e) {
        long r = 1;
        b %= M;
        for (; e > 0; e >>= 1, b = b * b % M) if ((e & 1) == 1) r = r * b % M;
        return r;
    }

    public int nCr(int n, int r) {
        if (r < 0 || r > n) return 0;
        long[] f = new long[n + 1];
        f[0] = 1;
        for (int i = 1; i <= n; i++) f[i] = f[i - 1] * i % M;
        return (int) (f[n] * pow(f[r], M - 2) % M * pow(f[n - r], M - 2) % M);
    }
}`, time: 'O(n + log M)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'cm-grid-paths', title: 'Grid paths', difficulty: 'medium', concepts: ['combinatorics'],
      statement: 'A robot starts at the top-left of an m × n grid and moves only right or down. Return the number of paths to the bottom-right, mod 1 000 000 007.',
      constraints: ['1 ≤ m, n ≤ 1000'],
      sig: { name: 'uniquePaths', params: [['m', 'int'], ['n', 'int']], returns: 'int' },
      tests: [
        { args: [3, 7], expect: 28, sample: true }, { args: [1, 1], expect: 1 }, { args: [3, 2], expect: 3 },
        { args: [10, 10], expect: 48620 }, { args: [100, 100], expect: 690285631, note: 'needs the modulus' },
      ],
      hints: ['Every path has m − 1 downs and n − 1 rights.', 'Choose which of the m + n − 2 moves are downs.', 'Or DP: ways[i][j] = ways[i − 1][j] + ways[i][j − 1], mod p.'],
      approaches: [
        { title: 'DP with one row', idea: 'Pascal’s rule on the grid; additions only.', code: String.raw`class Solution {
    public int uniquePaths(int m, int n) {
        int M = 1_000_000_007;
        int[] row = new int[n];
        java.util.Arrays.fill(row, 1);
        for (int i = 1; i < m; i++)
            for (int j = 1; j < n; j++) row[j] = (row[j] + row[j - 1]) % M;
        return row[n - 1];
    }
}`, time: 'O(m · n)', space: 'O(n)' },
        { title: 'C(m + n − 2, m − 1)', idea: 'Count arrangements of the moves.', code: String.raw`class Solution {
    static final long M = 1_000_000_007L;

    long pow(long b, long e) {
        long r = 1;
        b %= M;
        for (; e > 0; e >>= 1, b = b * b % M) if ((e & 1) == 1) r = r * b % M;
        return r;
    }

    public int uniquePaths(int m, int n) {
        int total = m + n - 2, k = m - 1;
        long num = 1, den = 1;
        for (int i = 0; i < k; i++) {
            num = num * (total - i) % M;
            den = den * (i + 1) % M;
        }
        return (int) (num * pow(den, M - 2) % M);
    }
}`, time: 'O(m + n)', space: 'O(1)' },
      ],
      expected: { time: 'O(m + n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('cm-a-1', 'C(n, r) = 0 when…', ['r = 0', 'r > n', 'r = n', 'n is even'], 1, 'You cannot choose more items than there are.', 'combinatorics'),
      choice('cm-a-2', 'After precomputing factorials and inverse factorials, one C(n, r) query costs…', ['O(n)', 'O(log n)', 'O(1)', 'O(r)'], 2, 'Three table lookups and two multiplications.', 'combinatorics'),
      choice('cm-a-3', 'Pascal’s rule is…', ['C(n, r) = C(n − 1, r − 1) + C(n − 1, r)', 'C(n, r) = n · C(n − 1, r)', 'C(n, r) = C(n, r − 1) + 1', 'C(n, r) = 2ⁿ / r'], 0, 'Item n is either chosen or not.', 'combinatorics'),
      choice('cm-a-4', 'Use Pascal’s triangle instead of inverses when…', ['n is huge', 'the modulus is not prime', 'r = 0', 'always'], 1, 'It needs only additions, so no inverses are required.', 'combinatorics'),
    ],
    problems: ['cm-ncr'],
  },
  takeaways: [
    'fact, invFact, then C(n, r) in O(1).',
    'Pascal’s triangle when the modulus isn’t prime.',
    'Many counting problems are a disguised C(n, r).',
  ],
  sources: [{ title: 'Graham, Knuth & Patashnik, Concrete Mathematics (2nd ed.), ch. 5' }],
}

export const matrixPower: Topic = {
  id: 'matrix-power',
  title: 'Matrix exponentiation',
  summary: 'A linear recurrence is one matrix multiplication per step. Raise that matrix to the n-th power by repeated squaring and you get the n-th term in O(k³ log n).',
  tagline: 'The 10¹⁸-th term in microseconds',
  hook: { big: 'O(log n)', small: 'matrix multiplications to reach term n, instead of n steps.' },
  terms: [
    { term: 'Linear recurrence', def: 'Each term is a fixed linear combination of the previous k terms.' },
    { term: 'Transition matrix', def: 'The k × k matrix T with T · (state at n) = state at n + 1.' },
  ],
  minutes: 30,
  difficulty: 'hard',
  prerequisites: ['fast-power', 'matrices', 'modular'],
  objectives: [
    'Write a recurrence as a transition matrix',
    'Raise a matrix to a power by squaring',
    'Compute huge terms mod p',
  ],
  concepts: ['math', 'matrix-power'],
  steps: {
    understand: [
      p('Fibonacci: (F(n + 1), F(n)) = [[1, 1], [1, 0]] · (F(n), F(n − 1)). Applying the matrix n times is the same as multiplying by Tⁿ, and Tⁿ is computed exactly like a number power: square the base, multiply into the result on 1-bits.'),
      table(['Recurrence', 'Transition matrix'], [['F(n) = F(n−1) + F(n−2)', '[[1, 1], [1, 0]]'], ['T(n) = T(n−1) + T(n−2) + T(n−3)', '[[1, 1, 1], [1, 0, 0], [0, 1, 0]]'], ['a(n) = 2a(n−1) + 3', '[[2, 3], [0, 1]] on (a, 1)']]),
      key('When to reach for it', 'n up to 10¹⁸ and a recurrence of small order k. For n ≤ 10⁷ a plain loop is simpler.'),
    ],
    logic: [
      ul([
        'State vector: the last k terms, newest first.',
        'First row of T holds the recurrence’s coefficients; the rows below shift the state down.',
        'Result starts as the identity matrix.',
        'Multiply k × k matrices in O(k³), reducing mod p inside the sum.',
      ]),
      warn('Off by one', 'Decide what Tⁿ gives you: with [[1, 1], [1, 0]]ⁿ the entry [0][1] is F(n). Check n = 0 and n = 1 by hand.'),
    ],
    java: [
      java('Fibonacci by matrix power', String.raw`public class Main {
    static final long M = 1_000_000_007L;

    static long[][] mul(long[][] a, long[][] b) {
        int k = a.length;
        long[][] c = new long[k][k];
        for (int i = 0; i < k; i++)
            for (int t = 0; t < k; t++)
                for (int j = 0; j < k; j++) c[i][j] = (c[i][j] + a[i][t] * b[t][j]) % M;
        return c;
    }

    static long fib(long n) {
        long[][] r = {{1, 0}, {0, 1}}, t = {{1, 1}, {1, 0}};
        for (; n > 0; n >>= 1, t = mul(t, t)) if ((n & 1) == 1) r = mul(r, t);
        return r[0][1];
    }

    public static void main(String[] args) {
        System.out.println(fib(10));
        System.out.println(fib(1000));
        System.out.println(fib(1_000_000_000_000_000_000L));
    }
}`, '55\n517691607\n209783453'),
    ],
    dryrun: [
      trace(['n left', 'Bit', 'r', 't'], [['5 (101)', '1', 'T¹', 'T²'], ['2 (10)', '0', 'T¹', 'T⁴'], ['1 (1)', '1', 'T⁵', 'T⁸']], 'T⁵ = [[8, 5], [5, 3]], so F(5) = 5'),
      q(choice('mp-dry-1', 'How many matrix multiplications does fib(10¹⁸) take, roughly?', ['10¹⁸', 'about 120 (2 per bit, 60 bits)', '18', '10⁹'], 1, '10¹⁸ < 2⁶⁰, so about 60 squarings plus up to 60 multiplies.', 'matrix-power')),
    ],
    complexity: [p('O(k³ log n) time, O(k²) space. For Fibonacci k = 2, so about 8 · 60 multiplications for n = 10¹⁸.')],
    practise: [
      q(output('mp-p-1', 'What does this print?', 'long[][] t = {{1, 1}, {1, 0}};\nlong[][] s = new long[2][2];\nfor (int i = 0; i < 2; i++)\n    for (int j = 0; j < 2; j++)\n        for (int k = 0; k < 2; k++) s[i][j] += t[i][k] * t[k][j];\nSystem.out.println(java.util.Arrays.deepToString(s));', '[[2, 1], [1, 1]]', 'T² = [[F(3), F(2)], [F(2), F(1)]].', 'matrix-power')),
      q(choice('mp-p-2', 'A recurrence uses the last 4 terms. The transition matrix is…', ['2 × 2', '4 × 4', '4 × 1', '8 × 8'], 1, 'One row and column per term in the state.', 'matrix-power')),
    ],
  },
  mistakes: [
    'Starting the result as T instead of the identity.',
    'Forgetting % M inside the inner sum (long overflow).',
    'Using it when n is small enough for a loop.',
  ],
  interview: [{ q: 'Count paths of length exactly L in a graph?', a: 'Raise the adjacency matrix to the L-th power: entry [u][v] counts walks of length L from u to v.' }],
  problems: [
    problem({
      id: 'mp-fib', title: 'Huge Fibonacci', difficulty: 'hard', concepts: ['matrix-power'],
      statement: 'F(0) = 0, F(1) = 1, F(n) = F(n − 1) + F(n − 2). Return F(n) mod 1 000 000 007.',
      constraints: ['0 ≤ n ≤ 10¹⁸'],
      sig: { name: 'fib', params: [['n', 'long']], returns: 'int' },
      tests: [
        { args: ['10'], expect: 55, sample: true }, { args: ['0'], expect: 0 }, { args: ['1'], expect: 1 },
        { args: ['50'], expect: 586268941, note: 'F(50) exceeds int' }, { args: ['1000'], expect: 517691607 }, { args: ['1000000000000000000'], expect: 209783453 },
      ],
      hints: ['A loop to 10¹⁸ is far too slow.', 'Use T = [[1, 1], [1, 0]]; Tⁿ[0][1] = F(n).', 'Raise T to n by squaring, reducing mod p.'],
      approaches: [{ title: '2 × 2 matrix power', idea: 'Square-and-multiply on matrices.', code: String.raw`class Solution {
    static final long M = 1_000_000_007L;

    long[][] mul(long[][] a, long[][] b) {
        long[][] c = new long[2][2];
        for (int i = 0; i < 2; i++)
            for (int t = 0; t < 2; t++)
                for (int j = 0; j < 2; j++) c[i][j] = (c[i][j] + a[i][t] * b[t][j]) % M;
        return c;
    }

    public int fib(long n) {
        long[][] r = {{1, 0}, {0, 1}}, t = {{1, 1}, {1, 0}};
        for (; n > 0; n >>= 1, t = mul(t, t)) if ((n & 1) == 1) r = mul(r, t);
        return (int) r[0][1];
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'mp-trib', title: 'Huge tribonacci', difficulty: 'hard', concepts: ['matrix-power'],
      statement: 'T(0) = 0, T(1) = 1, T(2) = 1, T(n) = T(n − 1) + T(n − 2) + T(n − 3). Return T(n) mod 1 000 000 007.',
      constraints: ['0 ≤ n ≤ 10¹⁸'],
      sig: { name: 'tribonacci', params: [['n', 'long']], returns: 'int' },
      tests: [
        { args: ['4'], expect: 4, sample: true }, { args: ['0'], expect: 0 }, { args: ['25'], expect: 1389537 },
        { args: ['37'], expect: 82876089, note: 'first value that needs the modulus' }, { args: ['1000000000000000000'], expect: 926781415 },
      ],
      hints: ['State (T(n), T(n − 1), T(n − 2)).', 'T = [[1, 1, 1], [1, 0, 0], [0, 1, 0]].', 'T(n) = first row of T^(n − 2) · (1, 1, 0) for n ≥ 2.'],
      approaches: [{ title: '3 × 3 matrix power', idea: 'Same method, bigger matrix.', code: String.raw`class Solution {
    static final long M = 1_000_000_007L;

    long[][] mul(long[][] a, long[][] b) {
        long[][] c = new long[3][3];
        for (int i = 0; i < 3; i++)
            for (int t = 0; t < 3; t++)
                for (int j = 0; j < 3; j++) c[i][j] = (c[i][j] + a[i][t] * b[t][j]) % M;
        return c;
    }

    public int tribonacci(long n) {
        if (n == 0) return 0;
        if (n < 3) return 1;
        long[][] r = {{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}, t = {{1, 1, 1}, {1, 0, 0}, {0, 1, 0}};
        for (long e = n - 2; e > 0; e >>= 1, t = mul(t, t)) if ((e & 1) == 1) r = mul(r, t);
        return (int) ((r[0][0] + r[0][1]) % M);
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('mp-a-1', 'Matrix power for an order-k recurrence costs…', ['O(n)', 'O(k³ log n)', 'O(k log n)', 'O(n³)'], 1, 'log n multiplications of k × k matrices.', 'matrix-power'),
      choice('mp-a-2', 'The result matrix should start as…', ['all zeros', 'the identity', 'T', 'all ones'], 1, 'The identity is the “1” of matrix multiplication.', 'matrix-power'),
      choice('mp-a-3', 'Which recurrence can matrix power not handle directly?', ['a(n) = a(n−1) + a(n−2)', 'a(n) = 3a(n−1) + 5', 'a(n) = a(n−1) · a(n−2)', 'a(n) = a(n−1) + 2a(n−3)'], 2, 'Products of terms are not linear.', 'matrix-power'),
      choice('mp-a-4', 'Entry [u][v] of Aᴸ (A the adjacency matrix) counts…', ['shortest paths', 'walks of length L from u to v', 'edges', 'cycles'], 1, 'Each multiplication extends walks by one edge.', 'matrix-power'),
    ],
    problems: ['mp-fib'],
  },
  takeaways: [
    'Linear recurrence → transition matrix.',
    'Square-and-multiply with the identity as the start.',
    'O(k³ log n): perfect for n up to 10¹⁸.',
  ],
  sources: [{ title: 'Graham, Knuth & Patashnik, Concrete Mathematics (2nd ed.), §6.6' }],
}

export const NUMBER_THEORY = [modular, combinatorics, matrixPower]
