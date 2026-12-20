import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const bitsBasics: Topic = {
  id: 'bits-basics',
  title: 'Binary and two’s complement',
  summary: 'An int is 32 bits. Negative numbers use two’s complement, and the operators & | ^ ~ << >> >>> work on the bits directly.',
  tagline: 'What an int really is',
  hook: { big: '−1 = 0xFFFFFFFF', small: 'all 32 bits set, thanks to two’s complement.' },
  terms: [
    { term: 'Two’s complement', def: '−x is ~x + 1. The top bit is the sign.' },
    { term: '>> vs >>>', def: 'Arithmetic shift (copies the sign bit) vs logical shift (fills with 0).' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['primitive-types', 'operators'],
  objectives: [
    'Read and write numbers in binary',
    'Use the six bitwise operators',
    'Explain overflow and negative shifts',
  ],
  concepts: ['bits'],
  steps: {
    understand: [
      table(['Operator', 'Meaning', '13 (1101) with 6 (0110)'], [['a & b', '1 where both are 1', '0100 = 4'], ['a | b', '1 where either is 1', '1111 = 15'], ['a ^ b', '1 where they differ', '1011 = 11'], ['~a', 'flip every bit', '~13 = −14'], ['a << k', 'shift left (× 2ᵏ)', '13 << 2 = 52'], ['a >> k', 'shift right, keep sign (÷ 2ᵏ, rounding down)', '−16 >> 2 = −4']]),
      key('Two’s complement', 'Bits wrap around: Integer.MAX_VALUE + 1 becomes Integer.MIN_VALUE. ~x equals −x − 1 for every int.'),
    ],
    logic: [
      ul([
        'Bit i of x: (x >> i) & 1.',
        'Integer.toBinaryString(x) shows the bits (32 digits for negatives).',
        'Integer.bitCount(x) counts the 1 bits.',
        'Shift counts are taken mod 32 for int (mod 64 for long): 1 << 32 == 1.',
      ]),
      warn('1 << 31 is negative', '1 << 31 is Integer.MIN_VALUE. Use 1L << k for bit positions 31 and above.'),
    ],
    java: [
      java('Bits in action', String.raw`public class Main {
    public static void main(String[] args) {
        int x = 13;
        System.out.println(Integer.toBinaryString(x) + " " + Integer.toBinaryString(-1).length());
        System.out.println((x & 6) + " " + (x | 2) + " " + (x ^ 5) + " " + (~x));
        System.out.println((x << 2) + " " + (-16 >> 2) + " " + (-16 >>> 28));
        System.out.println(Integer.MAX_VALUE + 1);
    }
}`, '1101 32\n4 15 8 -14\n52 -4 15\n-2147483648'),
    ],
    dryrun: [
      trace(['Step', 'Bits (8-bit view)', 'Value'], [['5', '0000 0101', '5'], ['~5', '1111 1010', '−6'], ['~5 + 1', '1111 1011', '−5']], 'negating with two’s complement'),
      q(choice('bb-dry-1', 'Why is −16 >>> 28 equal to 15?', ['>>> fills with zeros, so the top four 1 bits of −16 land at the bottom', 'Overflow', 'It rounds', '>>> keeps the sign'], 0, '−16 is 0xFFFFFFF0; shifting 28 leaves 0xF.', 'bits')),
    ],
    complexity: [p('Every bitwise operator is O(1). bitCount and friends are single CPU instructions on most machines.')],
    practise: [
      q(output('bb-p-1', 'What does this print?', 'int a = 10, b = 12;\nSystem.out.println((a & b) + " " + (a | b) + " " + (a ^ b));', '8 14 6', '1010 & 1100 = 1000, | = 1110, ^ = 0110.', 'bits')),
      q(choice('bb-p-2', 'x >> 1 for x = −7 gives…', ['−3', '−4', '3', '2147483644'], 1, 'Arithmetic shift rounds toward −∞.', 'bits')),
    ],
  },
  mistakes: [
    'Using 1 << k for k ≥ 31 with int.',
    'Expecting >> to behave like division for negative numbers.',
    'Forgetting operator precedence: x & 1 == 0 parses as x & (1 == 0).',
  ],
  interview: [{ q: 'Why does −x equal ~x + 1?', a: 'x + ~x is all ones, which is −1 in two’s complement. So ~x = −1 − x, and ~x + 1 = −x.' }],
  problems: [
    problem({
      id: 'bb-hamming', title: 'Hamming distance', difficulty: 'easy', concepts: ['bits'],
      statement: 'Return the number of bit positions where x and y differ (as 32-bit ints).',
      constraints: ['x, y span the full int range'],
      sig: { name: 'hammingDistance', params: [['x', 'int'], ['y', 'int']], returns: 'int' },
      tests: [
        { args: [1, 4], expect: 2, sample: true }, { args: [3, 1], expect: 1 }, { args: [0, 0], expect: 0 },
        { args: [-1, 0], expect: 32, note: 'all bits differ' }, { args: [7, 8], expect: 4 },
      ],
      hints: ['XOR marks the differing bits.', 'Count the 1 bits of x ^ y.', 'Integer.bitCount does it in one call.'],
      approaches: [{ title: 'XOR + bitCount', idea: 'Differences become ones.', code: String.raw`class Solution {
    public int hammingDistance(int x, int y) {
        return Integer.bitCount(x ^ y);
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
    problem({
      id: 'bb-count-bits', title: 'Counting bits', difficulty: 'easy', concepts: ['bits', 'dp'],
      statement: 'Return an array whose i-th entry is the number of 1 bits in i, for 0 ≤ i ≤ n.',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'countBits', params: [['n', 'int']], returns: 'int[]' },
      tests: [
        { args: [5], expect: [0, 1, 1, 2, 1, 2], sample: true }, { args: [2], expect: [0, 1, 1] }, { args: [0], expect: [0] },
        { args: [1], expect: [0, 1] }, { args: [8], expect: [0, 1, 1, 2, 1, 2, 2, 3, 1] },
      ],
      hints: ['i >> 1 has the same bits as i, minus the lowest one.', 'bits[i] = bits[i >> 1] + (i & 1).', 'Fill in increasing i.'],
      approaches: [{ title: 'Reuse i >> 1', idea: 'Tiny DP on bits.', code: String.raw`class Solution {
    public int[] countBits(int n) {
        int[] out = new int[n + 1];
        for (int i = 1; i <= n; i++) out[i] = out[i >> 1] + (i & 1);
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bb-a-1', '~0 in Java is…', ['0', '1', '−1', 'Integer.MAX_VALUE'], 2, 'All 32 bits set.', 'bits'),
      choice('bb-a-2', '5 << 3 equals…', ['15', '40', '8', '53'], 1, 'Shifting left by 3 multiplies by 2³: 5 × 8.', 'bits'),
      output('bb-a-3', 'What does this print?', 'int x = 0b1011;\nSystem.out.println(((x >> 2) & 1) + " " + Integer.bitCount(x));', '0 3', 'Bit 2 of 1011 is 0; three bits are set.', 'bits'),
      choice('bb-a-4', 'Which shift fills the top bits with zeros?', ['<<', '>>', '>>>', 'none'], 2, 'Logical (unsigned) right shift.', 'bits'),
    ],
    problems: ['bb-hamming'],
  },
  takeaways: [
    'int = 32 bits; negatives are two’s complement.',
    '& | ^ ~ << >> >>> act on bits in O(1).',
    'Mind 1L for high bits and operator precedence.',
  ],
  sources: [{ title: 'Java Language Specification §15.19 (Shift operators)', url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.19' }],
}

export const bitTricks: Topic = {
  id: 'bit-tricks',
  title: 'Bit tricks',
  summary: 'x & (x − 1) drops the lowest set bit, x & −x isolates it, and XOR cancels pairs. A handful of identities solve a family of problems in O(1) space.',
  tagline: 'Small identities, big shortcuts',
  hook: { big: 'a ^ a = 0', small: 'so XOR of everything leaves only the unpaired value.' },
  terms: [
    { term: 'Lowest set bit', def: 'The rightmost 1 bit: x & −x.' },
    { term: 'Power of two', def: 'Exactly one bit set: x > 0 && (x & (x − 1)) == 0.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['bits-basics'],
  objectives: [
    'Use x & (x − 1) and x & −x',
    'Find unpaired or missing values with XOR',
    'Get, set, clear and toggle a bit',
  ],
  concepts: ['bits'],
  steps: {
    understand: [
      table(['Trick', 'Code', 'Example (x = 12 = 1100)'], [
        ['Drop lowest set bit', 'x & (x − 1)', '1000 = 8'],
        ['Isolate lowest set bit', 'x & −x', '0100 = 4'],
        ['Power of two?', 'x > 0 && (x & (x − 1)) == 0', 'false'],
        ['Set / clear / toggle bit i', 'x | 1<<i, x & ~(1<<i), x ^ 1<<i', ''],
        ['XOR identities', 'a ^ a = 0, a ^ 0 = a, order doesn’t matter', ''],
      ]),
      key('XOR cancels pairs', 'XOR every element: values appearing twice cancel to 0, leaving the one that appears once.'),
    ],
    logic: [
      ul([
        'Count bits by repeatedly doing x &= x − 1 (one loop per set bit).',
        'Missing number in 0..n: XOR all indices and all values; pairs cancel.',
        'Integer.numberOfTrailingZeros, highestOneBit, lowestOneBit exist built in.',
      ]),
      warn('Readability', 'Bit tricks are compact but cryptic. Name helpers (isPowerOfTwo) or add a short comment.'),
    ],
    java: [
      java('A few classic tricks', String.raw`public class Main {
    public static void main(String[] args) {
        int x = 12;
        System.out.println((x & (x - 1)) + " " + (x & -x) + " " + Integer.bitCount(x) + " " + ((x & (x - 1)) == 0));

        int s = 0;
        for (int v : new int[]{4, 1, 2, 1, 2}) s ^= v;
        System.out.println(s);

        int p = 5, q = 9;
        p ^= q; q ^= p; p ^= q;
        System.out.println(p + " " + q);

        System.out.println(Integer.numberOfTrailingZeros(40) + " " + Integer.highestOneBit(40) + " " + Integer.toBinaryString(40));
    }
}`, '8 4 2 false\n4\n9 5\n3 32 101000'),
    ],
    dryrun: [
      trace(['x', 'x − 1', 'x & (x − 1)', 'count'], [['1100 (12)', '1011', '1000', '1'], ['1000 (8)', '0111', '0000', '2']], 'counting set bits by dropping the lowest'),
      q(choice('bk-dry-1', 'How many iterations does this loop take for x = 255?', ['1', '8', '255', '32'], 1, 'One per set bit; 255 has eight.', 'bits')),
    ],
    complexity: [p('Each trick is O(1). XOR over an array is O(n) time and O(1) space.')],
    practise: [
      q(output('bk-p-1', 'What does this print?', 'int x = 0b10110;\nSystem.out.println((x & -x) + " " + (x | (1 << 0)) + " " + (x & ~(1 << 2)));', '2 23 18', 'Lowest bit 10 = 2; set bit 0 → 10111; clear bit 2 → 10010.', 'bits')),
      q(choice('bk-p-2', 'Is 0 a power of two by the test x > 0 && (x & (x − 1)) == 0?', ['Yes', 'No'], 1, 'The x > 0 guard rejects it.', 'bits')),
    ],
  },
  mistakes: [
    'Forgetting x > 0 in the power-of-two test.',
    'Precedence: x & 1 << i means x & (1 << i), but x & 1 == 0 is not (x & 1) == 0.',
    'XOR swap when both variables are the same location (zeroes it).',
  ],
  interview: [{ q: 'Two numbers appear once, all others twice. Find both.', a: 'XOR all to get a ^ b. Its lowest set bit d differs between a and b; XOR the numbers with that bit set separately from those without.' }],
  problems: [
    problem({
      id: 'bk-single', title: 'Single number', difficulty: 'easy', concepts: ['bits'],
      statement: 'Every value appears exactly twice except one. Return it, using O(1) extra space.',
      constraints: ['1 ≤ n ≤ 3 · 10⁴ (n odd)'],
      sig: { name: 'singleNumber', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[4, 1, 2, 1, 2]], expect: 4, sample: true }, { args: [[2, 2, 1]], expect: 1 }, { args: [[1]], expect: 1 },
        { args: [[-3, 7, 7]], expect: -3, note: 'negative' }, { args: [[0, 5, 5]], expect: 0 },
      ],
      hints: ['a ^ a = 0.', 'XOR is order-independent.', 'XOR everything together.'],
      approaches: [{ title: 'XOR all', idea: 'Pairs cancel.', code: String.raw`class Solution {
    public int singleNumber(int[] a) {
        int x = 0;
        for (int v : a) x ^= v;
        return x;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'bk-power', title: 'Power of two', difficulty: 'easy', concepts: ['bits'],
      statement: 'Return true if n is a power of two.',
      constraints: ['n spans the full int range'],
      sig: { name: 'isPowerOfTwo', params: [['n', 'int']], returns: 'boolean' },
      tests: [
        { args: [16], expect: true, sample: true }, { args: [1], expect: true, note: '2⁰' }, { args: [3], expect: false },
        { args: [0], expect: false }, { args: [-16], expect: false, note: 'negative' }, { args: [1073741824], expect: true },
      ],
      hints: ['A power of two has exactly one set bit.', 'x & (x − 1) clears it.', 'Guard against 0 and negatives.'],
      approaches: [{ title: 'One set bit', idea: 'Clearing it leaves zero.', code: String.raw`class Solution {
    public boolean isPowerOfTwo(int n) {
        return n > 0 && (n & (n - 1)) == 0;
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
    problem({
      id: 'bk-missing', title: 'Missing number', difficulty: 'easy', concepts: ['bits'],
      statement: 'a contains n distinct numbers from 0..n. Return the one that is missing.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'missingNumber', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 0, 1]], expect: 2, sample: true }, { args: [[0, 1]], expect: 2, note: 'n is missing' }, { args: [[9, 6, 4, 2, 3, 5, 7, 0, 1]], expect: 8 },
        { args: [[0]], expect: 1 }, { args: [[1]], expect: 0 },
      ],
      hints: ['XOR all indices 0..n and all values.', 'Every present number cancels with its index.', 'What remains is the missing one.'],
      approaches: [{ title: 'XOR indices and values', idea: 'Everything pairs up except the gap.', code: String.raw`class Solution {
    public int missingNumber(int[] a) {
        int x = a.length;
        for (int i = 0; i < a.length; i++) x ^= i ^ a[i];
        return x;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bk-a-1', 'x & (x − 1)…', ['doubles x', 'clears the lowest set bit', 'sets the lowest bit', 'negates x'], 1, 'The borrow flips the lowest 1 and the zeros below it.', 'bits'),
      choice('bk-a-2', 'x & −x gives…', ['the highest set bit', 'the lowest set bit', 'zero', 'x'], 1, 'Two’s complement keeps only the lowest 1 in common.', 'bits'),
      output('bk-a-3', 'What does this print?', 'int x = 0;\nfor (int v : new int[]{7, 3, 7, 5, 3}) x ^= v;\nSystem.out.println(x);', '5', '7 and 3 cancel out.', 'bits'),
      choice('bk-a-4', 'To toggle bit i of x:', ['x | (1 << i)', 'x & ~(1 << i)', 'x ^ (1 << i)', 'x >> i'], 2, 'XOR flips that bit only.', 'bits'),
    ],
    problems: ['bk-single'],
  },
  takeaways: [
    'x & (x − 1) drops, x & −x isolates the lowest bit.',
    'XOR cancels pairs: find singles and gaps in O(1) space.',
    'Guard edge cases (0, negatives) and mind precedence.',
  ],
  sources: [{ title: 'Warren, Hacker’s Delight, 2nd ed., Chapter 2' }],
}

export const BITS = [bitsBasics, bitTricks]
