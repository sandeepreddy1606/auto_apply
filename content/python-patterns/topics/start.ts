import type { Topic } from '@/lib/learn/types'

import { choice, key, multi, ol, order, output, p, problem, py, q, table, tip, trace, ul, warn } from '../kit'

export const bigO: Topic = {
  id: 'big-o',
  title: 'Big-O in 20 minutes',
  summary: 'How to estimate how fast code is and how much memory it needs, without running it.',
  tagline: 'Count how the work grows',
  hook: { big: '10⁸', small: 'simple operations is roughly what fits in one second. The constraints tell you which Big-O you can afford.' },
  terms: [
    { term: 'Big-O', def: 'How the work grows with input size n, ignoring constants: 3n² + 10n + 7 is O(n²).' },
    { term: 'Extra space', def: 'Memory you allocate beyond the input, including the recursion call stack.' },
    { term: 'Amortised', def: 'Averaged over many operations: list.append is O(1) amortised even though it sometimes copies.' },
  ],
  minutes: 20,
  difficulty: 'beginner',
  prerequisites: [],
  objectives: [
    'State the time and extra space of a piece of code',
    'Read n in the constraints and pick the Big-O that fits',
    'Know the cost of the common operations on lists, dicts, sets and heaps',
  ],
  concepts: ['complexity'],
  steps: {
    understand: [
      p('Big-O describes how the work grows as the input grows. You drop constants and keep the fastest-growing term: 3n² + 10n + 7 is O(n²). Interviewers expect it for every solution, for both time and extra space.'),
      table(['Complexity', 'Largest n that fits', 'Typical source'], [
        ['O(1), O(log n)', 'any', 'hash lookup, binary search'],
        ['O(n)', '10⁸', 'one pass, two pointers, sliding window'],
        ['O(n log n)', '10⁶–10⁷', 'sorting, heap operations in a loop'],
        ['O(n²)', '10⁴', 'all pairs, simple 2-D DP'],
        ['O(2ⁿ)', '20–25', 'all subsets, backtracking'],
        ['O(n!)', '10–11', 'all permutations'],
      ], 'What fits in about one second (roughly 10⁸ simple operations)'),
      key('Use the constraints', 'Read n before you design. n ≤ 10⁵ rules out O(n²) and points at O(n log n) or O(n). n ≤ 20 is a strong hint that exponential search (backtracking or bitmasks) is expected.'),
      warn('Python is slower', 'Pure Python runs about 10⁷ simple steps a second, ten times fewer than C++ or Java. The Big-O you need is the same, but a borderline O(n²) that passes in Java may time out in Python.'),
    ],
    logic: [
      ul([
        'Loops in sequence add; loops nested multiply.',
        'Halving the problem each step gives log n.',
        'Recursion costs (number of calls) × (work per call), and the call stack counts as space.',
        'Sorting is O(n log n). If you sort, your solution is at least that.',
        'Hash map operations are O(1) on average. Say "on average" in interviews.',
      ], 'Rules of thumb'),
      table(['Structure', 'Access', 'Search', 'Insert / delete'], [
        ['Array / list', 'O(1)', 'O(n)', 'O(n), or O(1) at the end'],
        ['Hash map / set', '—', 'O(1) avg', 'O(1) avg'],
        ['Linked list', 'O(n)', 'O(n)', 'O(1) given the node'],
        ['Binary heap', 'O(1) top', 'O(n)', 'O(log n)'],
        ['Balanced BST', 'O(log n)', 'O(log n)', 'O(log n)'],
      ], 'Costs worth knowing by heart'),
    ],
    java: [
      table(['Python', 'Cost', 'Trap'], [
        ['x in list', 'O(n)', 'Inside a loop it makes the loop O(n²). Use a set.'],
        ['x in set / dict', 'O(1) avg', '–'],
        ['list.pop() / append()', 'O(1)', '–'],
        ['list.pop(0) / insert(0, x)', 'O(n)', 'Use collections.deque for a queue.'],
        ['s[a:b], list(a), sorted(a)', 'O(k), O(n), O(n log n)', 'Slicing copies.'],
        ['s += c in a loop', 'O(n²) worst case', 'Collect parts in a list, then "".join(parts).'],
      ], 'The Python costs that bite'),
      py('Counting the steps', String.raw`def steps_linear(n):
    count = 0
    for i in range(n):
        count += 1
    return count

def steps_nested(n):
    count = 0
    for i in range(n):
        for j in range(n):
            count += 1
    return count

def steps_halving(n):
    count = 0
    while n > 1:
        n //= 2
        count += 1
    return count

for n in (8, 1024):
    print(n, steps_linear(n), steps_nested(n), steps_halving(n))`, '8 8 64 3\n1024 1024 1048576 10'),
    ],
    dryrun: [
      trace(['n', 'O(n) steps', 'O(n²) steps', 'O(log n) steps'], [['8', '8', '64', '3'], ['1,024', '1,024', '1,048,576', '10'], ['10⁶', '10⁶', '10¹² (hours)', '20']], 'Multiply n by 1,000 and see what happens'),
      q(choice('bo-dry-1', 'n grows from 1,000 to 1,000,000. An O(n²) solution now does about how much more work?', ['1,000×', '1,000,000×', '2×', '20×'], 1, 'n is 1,000× bigger, so n² is 1,000² = 10⁶ times bigger.', 'complexity')),
    ],
    complexity: [
      p('Time and space are separate answers. A solution that stores every element in a set is O(n) extra space even if it runs in O(n) time; sorting in place is O(1) extra space but O(n log n) time. State both, and say which one you traded for the other.'),
      table(['Code shape', 'Time', 'Extra space'], [
        ['One loop with a set', 'O(n)', 'O(n)'],
        ['Sort, then one loop', 'O(n log n)', 'O(1) to O(n)'],
        ['Two nested loops', 'O(n²)', 'O(1)'],
        ['Recursion depth d', '–', 'O(d) call stack'],
      ]),
    ],
    practise: [
      q(output('bo-p-1', 'How many times does the loop run for n = 100?', String.raw`n = 100
count = 0
while n > 1:
    n //= 2
    count += 1
print(count)`, '6', '100 → 50 → 25 → 12 → 6 → 3 → 1: six halvings, about log₂ 100.', 'complexity')),
      q(choice('bo-p-2', 'Constraints say n ≤ 10⁵. Which is the slowest Big-O that is safe?', ['O(n²)', 'O(n log n)', 'O(2ⁿ)', 'O(n³)'], 1, 'n² = 10¹⁰ is far too many; n log n ≈ 1.7 × 10⁶ fits.', 'complexity')),
      q(multi('bo-p-3', 'Which are O(n) in Python, not O(1)?', ['x in some_list', 'some_list.pop(0)', 'some_dict[k] = v', 'some_list.append(x)'], [0, 1], 'Searching a list scans it; pop(0) shifts every element. Dict assignment and append are O(1).', 'complexity')),
    ],
  },
  mistakes: [
    'Using x in list inside a loop and calling it O(n).',
    'Forgetting the recursion stack when stating space.',
    'Saying a hash map is O(1) without "on average".',
    'Designing before reading the constraints.',
  ],
  interview: [
    { q: 'What is the complexity of your solution?', a: 'Give time and extra space separately, name the dominant step ("sorting makes it O(n log n)"), and say "on average" for hash operations.' },
    { q: 'Can you do better?', a: 'Compare with the lower bound: you must read the input (O(n)), and comparison sorting is Ω(n log n). If you are already there, say so.' },
  ],
  problems: [
    problem({
      id: 'bo-sum-to-n', title: 'Sum to n, fast', difficulty: 'beginner', concepts: ['complexity'],
      statement: 'Return 1 + 2 + … + n. n can be as large as 10⁸, so a loop is too slow in Python: find an O(1) answer.',
      constraints: ['0 ≤ n ≤ 10⁸'],
      sig: { name: 'sumTo', params: [['n', 'long']], returns: 'long' },
      tests: [
        { args: [5], expect: 15, sample: true }, { args: [0], expect: 0 }, { args: [1], expect: 1 },
        { args: [100], expect: 5050 }, { args: [100000000], expect: 5000000050000000, note: 'a loop times out here' },
      ],
      hints: ['Pair the first and last numbers: 1 + n, 2 + (n − 1), …', 'There are n/2 such pairs.', 'n · (n + 1) // 2'],
      approaches: [{ title: 'Gauss’s formula', idea: 'Pair 1 with n, 2 with n − 1: n/2 pairs of n + 1.', code: String.raw`class Solution:
    def sumTo(self, n: int) -> int:
        return n * (n + 1) // 2`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
      timeLimitMs: 3000,
    }),
    problem({
      id: 'bo-halvings', title: 'How many halvings?', difficulty: 'easy', concepts: ['complexity'],
      statement: 'Return how many times you can replace n with n // 2 before it reaches 1. This is the number of steps in a binary search over n items: floor(log₂ n).',
      constraints: ['1 ≤ n ≤ 10¹⁵'],
      sig: { name: 'halvings', params: [['n', 'long']], returns: 'int' },
      tests: [
        { args: [8], expect: 3, sample: true }, { args: [1], expect: 0 }, { args: [2], expect: 1 },
        { args: [10], expect: 3 }, { args: [1000000000000000], expect: 49 },
      ],
      hints: ['Simulate it: loop while n > 1.', 'Each loop does n //= 2 and counts one step.', 'Or: n.bit_length() − 1.'],
      approaches: [
        { title: 'Simulate', idea: 'Halve until 1, counting.', code: String.raw`class Solution:
    def halvings(self, n: int) -> int:
        count = 0
        while n > 1:
            n //= 2
            count += 1
        return count`, time: 'O(log n)', space: 'O(1)' },
        { title: 'Bit length', idea: 'floor(log₂ n) is the index of the highest set bit.', code: String.raw`class Solution:
    def halvings(self, n: int) -> int:
        return n.bit_length() - 1`, time: 'O(1)', space: 'O(1)' },
      ],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bo-a-1', 'What is the Big-O of 4n² + 100n log n + 7?', ['O(n log n)', 'O(n²)', 'O(4n²)', 'O(n³)'], 1, 'Drop constants, keep the fastest-growing term: n².', 'complexity'),
      choice('bo-a-2', 'n ≤ 20 in the constraints usually means…', ['O(n) is required', 'exponential search (subsets, backtracking) is expected', 'use a heap', 'binary search'], 1, '2²⁰ ≈ 10⁶ fits easily; 20 is the classic hint for subsets or bitmasks.', 'complexity'),
      output('bo-a-3', 'What does this print?', String.raw`n = 4
for i in range(n):
    for j in range(i):
        print(i, j)`, '1 0\n2 0\n2 1\n3 0\n3 1\n3 2', 'The inner loop runs i times: 0 + 1 + 2 + 3 = 6 lines. About n²/2 in general, which is still O(n²).', 'complexity'),
      choice('bo-a-4', 'A recursive function calls itself n levels deep and does O(1) work per call. Its extra space is…', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'Each pending call holds a stack frame: n frames.', 'complexity'),
    ],
    problems: ['bo-sum-to-n'],
  },
  takeaways: [
    'Drop constants and lower terms; give time and extra space.',
    'Constraints point at the Big-O: 10⁵ → n log n, 20 → 2ⁿ.',
    'In Python, x in list and list.pop(0) are O(n): use sets and deques.',
  ],
  sources: [
    { title: 'Python wiki: TimeComplexity', url: 'https://wiki.python.org/moin/TimeComplexity', note: 'Costs of list, dict, set and deque operations' },
    { title: 'Big-O cheat sheet', url: 'https://www.bigocheatsheet.com/', note: 'Operation costs for common structures' },
  ],
}

export const method: Topic = {
  id: 'method',
  title: 'How to solve a problem in an interview',
  summary: 'A repeatable six-step loop that interviewers can follow and score.',
  tagline: 'Clarify, plan, code, test',
  hook: { big: '6', small: 'steps, the same every time, so you never freeze and never jump into code too early.' },
  terms: [
    { term: 'Brute force', def: 'The obvious, slow solution. Saying it first proves you understand the problem.' },
    { term: 'Edge case', def: 'An input at the boundary: empty, one element, all equal, negatives, the largest n.' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: ['big-o'],
  objectives: [
    'Run the six-step loop on any problem',
    'Go from a brute force to a better solution by asking what you are searching for',
    'Test your own code by tracing an example and the edge cases',
  ],
  concepts: ['problem-solving'],
  steps: {
    understand: [
      p('Interviewers score communication and process as much as the final code. A fixed routine stops you from jumping into code too early, and it gives you something to do when you are stuck.'),
      ol([
        'Understand: restate the problem, ask about input size, duplicates, negatives, empty input, and what to return when nothing fits.',
        'Examples: work one normal example and one edge case by hand.',
        'Brute force: say the obvious solution and its cost. It proves you understand the problem and gives a baseline.',
        'Match a pattern: sorted input → two pointers or binary search; "contiguous" → sliding window or prefix sums; "all combinations" → backtracking; "minimum steps" → BFS; "count ways / best value" with overlapping choices → DP.',
        'Plan, then code: describe the approach in two or three sentences and get a nod before writing code. Use clear names.',
        'Test and analyse: trace your example through the code, check the edge cases, then state time and space.',
      ], 'The loop'),
    ],
    logic: [
      table(['Signal in the problem', 'Try first'], [
        ['Sorted array, pairs or triples', 'Two pointers, binary search'],
        ['"Contiguous subarray / substring"', 'Sliding window, prefix sums'],
        ['"Have I seen this before?"', 'Hash set or map'],
        ['"All combinations / permutations"', 'Backtracking'],
        ['"Minimum steps" in a grid or graph', 'BFS'],
        ['"Number of ways", "best value" with overlapping choices', 'Dynamic programming'],
        ['"k largest / smallest", "next best"', 'Heap'],
      ], 'From signal to pattern'),
      tip('When you are stuck', 'Say what you are thinking. Try a smaller input, sort the input, add a hash map, or ask "what if I knew the answer for the first n−1 items?" Interviewers often give hints. Taking one well still scores well.'),
    ],
    java: [
      p('Here is the loop on a small problem: given the numbers 0..n with one missing, find it.'),
      py('Brute force, then better', String.raw`def missing_brute(nums):          # O(n²): x in list scans the list
    for x in range(len(nums) + 1):
        if x not in nums:
            return x

def missing_set(nums):            # O(n) time, O(n) space
    seen = set(nums)
    for x in range(len(nums) + 1):
        if x not in seen:
            return x

def missing_sum(nums):            # O(n) time, O(1) space
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)

nums = [3, 0, 1]
print(missing_brute(nums), missing_set(nums), missing_sum(nums))
print(missing_sum([0]), missing_sum([1]))`, '2 2 2\n1 0'),
      key('Say each version out loud', '"The brute force checks each candidate against the list: O(n²). A set makes each check O(1): O(n) time and space. The sum of 0..n minus the sum of the list leaves the missing number: O(1) space." That is three sentences, and the interviewer heard your whole thought process.'),
    ],
    dryrun: [
      trace(['Step', 'What you say or do'], [
        ['Understand', '"Numbers 0..n, all distinct, exactly one missing? Can the list be empty?"'],
        ['Examples', '[3, 0, 1] → 2; edge: [0] → 1, [1] → 0'],
        ['Brute force', 'Try 0..n, check membership: O(n²)'],
        ['Pattern', '"Have I seen it?" → a set; or a formula'],
        ['Plan, code', 'expected sum − actual sum'],
        ['Test', 'Trace [3, 0, 1]: 6 − 4 = 2 ✓; [0]: 1 − 0 = 1 ✓'],
      ], 'The loop on "missing number"'),
      q(order('me-dry-1', 'Put the loop in order.', ['Understand and ask questions', 'Work examples by hand', 'State a brute force and its cost', 'Match a pattern', 'Plan, then code', 'Test and state the complexity'], 'Clarify first, code late, test last. Skipping straight to code is the most common way to fail.', 'problem-solving')),
    ],
    complexity: [
      p('Always end with time and space, and compare with the brute force: "O(n) time and O(1) space, down from O(n²)." If the interviewer asks for better, think about what every solution must do at minimum (read the input: O(n)).'),
      tip('How to practise with this course', 'Give each problem 25–30 minutes before looking at a solution. If you needed the solution, note why, and redo the problem in 3 days, then again in a week. Say your approach out loud even when practising alone. Count a problem as solved only when you can write it from scratch without help.'),
    ],
    practise: [
      q(choice('me-p-1', 'The problem says "find the longest contiguous substring with…". Which pattern do you try first?', ['Backtracking', 'Sliding window', 'Heap', 'Union-find'], 1, '"Contiguous" plus "longest" is the sliding-window signal.', 'problem-solving')),
      q(choice('me-p-2', 'Why say a brute force before optimising?', ['It is usually the best answer', 'It shows you understand the problem and gives a baseline to improve on', 'Interviewers require O(n²)', 'To fill time'], 1, 'It proves understanding, and every better idea is measured against it.', 'problem-solving')),
    ],
  },
  mistakes: [
    'Writing code before agreeing on the approach.',
    'Not asking about empty input, duplicates or negatives.',
    'Going silent when stuck instead of thinking out loud.',
    'Stopping at "it works" without tracing an example and stating the complexity.',
  ],
  interview: [
    { q: 'I am stuck. What should I do?', a: 'Say what you have tried. Shrink the input, sort it, add a hash map, or ask "if I knew the answer for n − 1 items, could I get n?" Take hints gracefully: using one well still scores.' },
    { q: 'How do I test without running the code?', a: 'Trace a small example line by line, out loud, tracking variables. Then run the edge cases in your head: empty, one element, all the same, the largest values.' },
  ],
  problems: [
    problem({
      id: 'me-missing', title: 'The missing number', difficulty: 'easy', concepts: ['problem-solving', 'hashing'],
      statement: 'nums holds n distinct numbers taken from 0, 1, …, n. Exactly one number in that range is missing. Return it. Aim for O(n) time and O(1) extra space.',
      constraints: ['1 ≤ n ≤ 10⁴', 'all values distinct, 0 ≤ nums[i] ≤ n'],
      sig: { name: 'missingNumber', params: [['nums', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 0, 1]], expect: 2, sample: true }, { args: [[0, 1]], expect: 2 }, { args: [[0]], expect: 1 },
        { args: [[1]], expect: 0 }, { args: [[9, 6, 4, 2, 3, 5, 7, 0, 1]], expect: 8 },
      ],
      hints: ['Brute force: for each x in 0..n, check whether x is in nums.', 'A set makes each check O(1).', 'Without extra space: the sum of 0..n minus the sum of nums.'],
      approaches: [
        { title: 'Sum difference', idea: 'Expected sum minus actual sum.', code: String.raw`class Solution:
    def missingNumber(self, nums: List[int]) -> int:
        n = len(nums)
        return n * (n + 1) // 2 - sum(nums)`, time: 'O(n)', space: 'O(1)' },
        { title: 'Set', idea: 'Check each candidate against a set.', code: String.raw`class Solution:
    def missingNumber(self, nums: List[int]) -> int:
        seen = set(nums)
        for x in range(len(nums) + 1):
            if x not in seen:
                return x
        return -1`, time: 'O(n)', space: 'O(n)', tradeoff: 'Easier to get right, but uses O(n) memory.' },
      ],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'me-pair-exists', title: 'Is there a pair?', difficulty: 'easy', concepts: ['problem-solving', 'hashing'],
      statement: 'Return True if two different positions in nums hold values that add up to target, else False. Start from the brute force, then find the O(n) idea by asking: for this number, what partner am I looking for?',
      constraints: ['0 ≤ len(nums) ≤ 10⁵', '−10⁹ ≤ nums[i], target ≤ 10⁹'],
      sig: { name: 'hasPair', params: [['nums', 'int[]'], ['target', 'int']], returns: 'boolean' },
      tests: [
        { args: [[2, 7, 11, 15], 9], expect: true, sample: true }, { args: [[3], 6], expect: false, note: 'one element cannot pair with itself' },
        { args: [[3, 3], 6], expect: true }, { args: [[], 0], expect: false }, { args: [[1, -2, 5, 10], -1], expect: true },
        { args: [[1, 2, 3, 4], 100], expect: false },
      ],
      hints: ['Brute force: check every pair, O(n²).', 'For x, the partner is target − x.', 'Keep a set of numbers seen so far; check before adding x.'],
      approaches: [{ title: 'Set of seen values', idea: 'Look for target − x among earlier numbers.', code: String.raw`class Solution:
    def hasPair(self, nums: List[int], target: int) -> bool:
        seen = set()
        for x in nums:
            if target - x in seen:
                return True
            seen.add(x)
        return False`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('me-a-1', 'What is the first thing to do when you hear a problem?', ['Start coding the obvious solution', 'Restate it and ask about edge cases and input size', 'Pick a data structure', 'Write tests'], 1, 'Clarifying first avoids solving the wrong problem.', 'problem-solving'),
      choice('me-a-2', '"Minimum number of moves to reach the exit of a grid" suggests…', ['DP on subsets', 'BFS', 'A heap of moves', 'Two pointers'], 1, 'Fewest steps in an unweighted grid is BFS.', 'problem-solving'),
      choice('me-a-3', 'You are stuck. Which is NOT a good move?', ['Try a smaller input by hand', 'Sort the input and look again', 'Go quiet until you have the full answer', 'Ask what a hash map would give you'], 2, 'Silence hides your thinking; interviewers cannot hint into a void.', 'problem-solving'),
      choice('me-a-4', 'When are you finished?', ['When the code compiles', 'After tracing an example, checking edge cases and stating time and space', 'When the interviewer stops you', 'After writing the brute force'], 1, 'Testing and analysis are part of the answer.', 'problem-solving'),
    ],
    problems: ['me-missing'],
  },
  takeaways: [
    'Clarify, examples, brute force, pattern, plan, code, test: every time.',
    'Ask "for this element, what am I looking for?" to find the faster idea.',
    'Finish by tracing an example and stating time and space.',
  ],
  sources: [
    { title: 'Tech Interview Handbook: coding interview techniques', url: 'https://www.techinterviewhandbook.org/coding-interview-techniques/' },
    { title: 'Tech Interview Handbook: study cheatsheet', url: 'https://www.techinterviewhandbook.org/algorithms/study-cheatsheet/', note: 'Cheatsheets per topic and an interview checklist' },
  ],
}

export const START = [bigO, method]
