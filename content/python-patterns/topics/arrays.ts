import type { Topic } from '@/lib/learn/types'

import { choice, key, lc, output, p, problem, py, q, table, tip, trace, ul, warn } from '../kit'

// ---------------------------------------------------------------- arrays & hashing

export const hashing: Topic = {
  id: 'hashing',
  title: 'Hash maps and sets',
  summary: 'Turn O(n²) "look for a partner" searches into one O(n) pass.',
  tagline: 'Remember what you have seen',
  hook: { big: 'n² → n', small: 'Store what you have seen in a dict, and every "is its partner here?" becomes one O(1) lookup.' },
  terms: [
    { term: 'dict / set', def: 'Python’s hash map and hash set: O(1) average lookup, insert and delete.' },
    { term: 'Counter', def: 'collections.Counter: a dict that counts things.' },
    { term: 'defaultdict', def: 'A dict that creates a default value (a list, 0) for missing keys.' },
    { term: 'Canonical key', def: 'One key shared by everything that should group together, e.g. the sorted letters of a word.' },
  ],
  minutes: 40,
  difficulty: 'easy',
  prerequisites: ['method'],
  objectives: [
    'Replace a pair search with a single pass and a dict',
    'Count and group with Counter, defaultdict and canonical keys',
    'State the time/space trade-off against sorting',
  ],
  concepts: ['hashing'],
  steps: {
    understand: [
      p('When a brute force checks every pair, ask: "for this element, what exactly am I looking for?" If you can name it, store what you have seen in a hash map and look it up in O(1).'),
      ul(['You need pairs that sum, match or complement each other', 'You need to count frequencies or find duplicates', 'You need to group items by a key (sorted letters, character counts)'], 'Spot it when'),
    ],
    logic: [
      ul([
        'Walk the input once.',
        'For each x, compute what you need (target − x, a key, a count) and look it up.',
        'Only then record x, so an element never pairs with itself.',
      ], 'The template'),
      warn('Common mistakes', 'Inserting before checking (pairs an element with itself); using a list as a dict key (use a tuple); forgetting that Counter and defaultdict exist.'),
    ],
    java: [
      py('Two Sum: store each value’s index and look for its complement', String.raw`def two_sum(nums, target):
    seen = {}                      # value -> index
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []

print(two_sum([2, 7, 11, 15], 9))
print(two_sum([3, 3], 6))`, '[0, 1]\n[0, 1]'),
      py('Grouping by a canonical key', String.raw`from collections import defaultdict, Counter

def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        groups[tuple(sorted(w))].append(w)   # or a 26-count tuple for O(k)
    return list(groups.values())

print(group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"]))
print(Counter("banana").most_common(2))`, "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]\n[('a', 3), ('n', 2)]"),
    ],
    dryrun: [
      trace(['i', 'x', 'target − x', 'in seen?', 'seen after'], [
        ['0', '2', '7', 'no', '{2: 0}'],
        ['1', '7', '2', 'yes → [0, 1]', '–'],
      ], 'two_sum([2, 7, 11, 15], 9)'),
      q(choice('hs-dry-1', 'In two_sum, why check target − x before storing x?', ['It is faster', 'So x cannot pair with itself when target = 2x', 'Dicts require it', 'To keep order'], 1, 'With [3] and target 6, storing first would wrongly find 3 + 3 using one element.', 'hashing')),
    ],
    complexity: [
      p('Cost: O(n) time and O(n) extra space. Sorting first is the O(n log n), O(1)-space alternative. Mention it as a trade-off.'),
      table(['Approach', 'Time', 'Extra space'], [['Check every pair', 'O(n²)', 'O(1)'], ['Sort + two pointers', 'O(n log n)', 'O(1)*'], ['One pass with a dict', 'O(n)', 'O(n)']]),
    ],
    practise: [
      q(output('hs-p-1', 'What does this print?', String.raw`from collections import Counter
c = Counter([1, 2, 2, 3, 3, 3])
print(c[3], c[4], len(c))`, '3 0 3', 'Counter returns 0 for missing keys without adding them; there are 3 distinct values.', 'hashing')),
      q(choice('hs-p-2', 'Which works as a dict key for a group of anagrams?', ['sorted(word) (a list)', 'tuple(sorted(word))', 'set(word)', 'word.split()'], 1, 'Keys must be hashable: lists are not. A set loses repeated letters.', 'hashing')),
    ],
  },
  mistakes: [
    'Inserting x before checking for its partner.',
    'Using a list as a dict key.',
    'x in list inside a loop: O(n²) without noticing.',
    'Forgetting to say "O(1) on average".',
  ],
  interview: [
    { q: 'Can you do it without extra memory?', a: 'Sort and use two pointers: O(n log n) time, O(1) extra space, but you lose original indices unless you sort (value, index) pairs.' },
    { q: 'What is the worst case of a hash map?', a: 'O(n) per operation if many keys collide. In practice Python’s dict is O(1) on average.' },
  ],
  problems: [
    problem({
      id: 'hs-two-sum', title: 'Two Sum', difficulty: 'easy', concepts: ['hashing'],
      statement: 'Return the indices [i, j] (i < j) of the two numbers in nums that add up to target. Exactly one answer exists.',
      constraints: ['2 ≤ len(nums) ≤ 10⁴', '−10⁹ ≤ nums[i], target ≤ 10⁹', 'exactly one solution'],
      sig: { name: 'twoSum', params: [['nums', 'int[]'], ['target', 'int']], returns: 'int[]' },
      tests: [
        { args: [[2, 7, 11, 15], 9], expect: [0, 1], sample: true }, { args: [[3, 2, 4], 6], expect: [1, 2] },
        { args: [[3, 3], 6], expect: [0, 1] }, { args: [[-1, -2, -3, -4, -5], -8], expect: [2, 4] },
        { args: [[0, 4, 3, 0], 0], expect: [0, 3] },
      ],
      hints: ['For each x, the partner is target − x.', 'Store value → index for the numbers before i.', 'Check for the partner before storing x.'],
      approaches: [{ title: 'One pass with a dict', idea: 'Look up the complement among earlier values.', code: String.raw`class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], i]
            seen[x] = i
        return []`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'hs-group-anagrams', title: 'Group anagrams', difficulty: 'medium', concepts: ['hashing'],
      statement: 'Group the words that are anagrams of each other (same letters, any order). Return the groups in any order; the words inside a group may be in any order too.',
      constraints: ['1 ≤ len(words) ≤ 10⁴', '0 ≤ len(word) ≤ 100, lowercase letters'],
      sig: { name: 'groupAnagrams', params: [['words', 'String[]']], returns: 'List<List<String>>' },
      compare: 'unordered-nested',
      tests: [
        { args: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']], expect: [['bat'], ['nat', 'tan'], ['ate', 'eat', 'tea']], sample: true },
        { args: [['']], expect: [['']] }, { args: [['a']], expect: [['a']] },
        { args: [['ab', 'ba', 'abc', 'cab', 'b']], expect: [['ab', 'ba'], ['abc', 'cab'], ['b']] },
        { args: [['aab', 'aba', 'abb']], expect: [['aab', 'aba'], ['abb']], note: 'same letters, different counts' },
      ],
      hints: ['Anagrams become equal when their letters are sorted.', 'Use the sorted letters (as a tuple or string) as a dict key.', 'defaultdict(list), append each word to its key, return the values.'],
      approaches: [
        { title: 'Sorted-letters key', idea: 'Group by "".join(sorted(w)).', code: String.raw`class Solution:
    def groupAnagrams(self, words: List[str]) -> List[List[str]]:
        groups = defaultdict(list)
        for w in words:
            groups["".join(sorted(w))].append(w)
        return list(groups.values())`, time: 'O(n · k log k)', space: 'O(n · k)' },
        { title: 'Letter-count key', idea: 'A 26-count tuple avoids sorting each word.', code: String.raw`class Solution:
    def groupAnagrams(self, words: List[str]) -> List[List[str]]:
        groups = defaultdict(list)
        for w in words:
            counts = [0] * 26
            for ch in w:
                counts[ord(ch) - ord("a")] += 1
            groups[tuple(counts)].append(w)
        return list(groups.values())`, time: 'O(n · k)', space: 'O(n · k)' },
      ],
      expected: { time: 'O(n · k log k)', space: 'O(n · k)' },
    }),
    problem({
      id: 'hs-longest-run', title: 'Longest consecutive run', difficulty: 'medium', concepts: ['hashing'],
      statement: 'Return the length of the longest run of consecutive integers (like 4, 5, 6, 7) that can be formed from the values in nums, in any order. Aim for O(n).',
      constraints: ['0 ≤ len(nums) ≤ 10⁵', '−10⁹ ≤ nums[i] ≤ 10⁹'],
      sig: { name: 'longestRun', params: [['nums', 'int[]']], returns: 'int' },
      tests: [
        { args: [[100, 4, 200, 1, 3, 2]], expect: 4, sample: true }, { args: [[]], expect: 0 },
        { args: [[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]], expect: 9 }, { args: [[1, 2, 0, 1]], expect: 3, note: 'duplicates' },
        { args: [[-2, -1, 5]], expect: 2 },
      ],
      hints: ['Sorting works in O(n log n). For O(n), put everything in a set.', 'Only start counting from x when x − 1 is not in the set: x starts a run.', 'From a start, count x + 1, x + 2, … while present.'],
      approaches: [{ title: 'Set + run starts', idea: 'Count upward only from numbers with no predecessor.', code: String.raw`class Solution:
    def longestRun(self, nums: List[int]) -> int:
        s = set(nums)
        best = 0
        for x in s:
            if x - 1 not in s:
                y = x
                while y + 1 in s:
                    y += 1
                best = max(best, y - x + 1)
        return best`, time: 'O(n)', space: 'O(n)', tradeoff: 'Each number is visited by at most one inner loop, so the total is O(n).' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('hs-a-1', 'The signal for a hash map is…', ['the input is sorted', '"for this element, I am looking for a specific partner or key"', 'you need all subsets', 'a grid'], 1, 'If you can name what you are looking for, a dict finds it in O(1).', 'hashing'),
      output('hs-a-2', 'What does this print?', String.raw`from collections import defaultdict
g = defaultdict(list)
for w in ["ab", "ba", "c"]:
    g["".join(sorted(w))].append(w)
print(len(g), g["ab"])`, "2 ['ab', 'ba']", 'Two keys ("ab" and "c"); "ab" and "ba" share the sorted key "ab".', 'hashing'),
      choice('hs-a-3', 'One-pass Two Sum uses how much extra space?', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'The dict can hold up to n entries.', 'hashing'),
      choice('hs-a-4', 'In "longest consecutive run", why start only from x where x − 1 is missing?', ['To skip duplicates', 'So each run is counted once, keeping the total O(n)', 'Sets require it', 'To handle negatives'], 1, 'Starting from every x would recount runs and become O(n²).', 'hashing'),
    ],
    problems: ['hs-two-sum', 'hs-group-anagrams'],
  },
  takeaways: [
    'Name what you are looking for, then store what you have seen.',
    'Check before inserting; keys must be hashable (tuples, not lists).',
    'O(n) time and space; sorting is the O(1)-space alternative.',
  ],
  sources: [{ title: 'Python docs: collections (Counter, defaultdict)', url: 'https://docs.python.org/3/library/collections.html' }, { title: 'NeetCode roadmap', url: 'https://neetcode.io/roadmap', note: 'Free video walkthroughs for most problems here' }],
  morePractice: [
    lc('contains-duplicate', 'Contains Duplicate', 'Easy', 'A set; return as soon as you see a value twice.'),
    lc('valid-anagram', 'Valid Anagram', 'Easy', 'Compare character counts.'),
    lc('two-sum', 'Two Sum', 'Easy', 'Look up target − x before inserting x.'),
    lc('group-anagrams', 'Group Anagrams', 'Medium', 'Key = sorted word or a 26-letter count tuple.'),
    lc('top-k-frequent-elements', 'Top K Frequent Elements', 'Medium', 'Count, then bucket by frequency for O(n).'),
    lc('longest-consecutive-sequence', 'Longest Consecutive Sequence', 'Medium', 'Only start counting from x where x − 1 is not in the set.'),
  ],
}

export const prefixSums: Topic = {
  id: 'prefix-sums',
  title: 'Prefix sums',
  summary: 'Answer "sum of any range" in O(1) after one pass.',
  tagline: 'Precompute once, subtract forever',
  hook: { big: 'O(1)', small: 'for any range sum after one O(n) pass: sum(l..r) = prefix[r + 1] − prefix[l].' },
  terms: [
    { term: 'prefix[i]', def: 'The sum of the first i elements (prefix[0] = 0).' },
    { term: 'Running sum', def: 'The prefix sum so far while scanning.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['hashing'],
  objectives: [
    'Build prefix sums and answer range queries in O(1)',
    'Count subarrays with a given sum using a dict of prefix sums',
    'Use prefix and suffix passes for "everything except me"',
  ],
  concepts: ['prefix-sums', 'hashing'],
  steps: {
    understand: [
      p('prefix[i] is the sum of the first i elements. The sum of nums[l..r] is prefix[r + 1] − prefix[l]. Combined with a hash map of prefix values seen so far, you can count subarrays with a given sum in one pass, even with negative numbers (where a sliding window fails).'),
      ul(['Many range-sum queries on an array that does not change', '"Number of subarrays whose sum is k"', 'Products or counts on each side of an index (prefix and suffix passes)'], 'Spot it when'),
    ],
    logic: [
      ul([
        'A subarray l..r sums to k exactly when running(r) − running(l − 1) = k.',
        'So at each r, count how many earlier prefixes equal running − k.',
        'Store prefix → how many times seen, seeded with {0: 1}.',
      ], 'Why the dict works'),
      key('Seed the map', 'Seed the map with {0: 1}. It counts subarrays that start at index 0, and it is the most common bug in this pattern.'),
    ],
    java: [
      py('Range sums with itertools.accumulate', String.raw`from itertools import accumulate

nums = [3, -1, 4, 1, 5]
prefix = [0] + list(accumulate(nums))
print(prefix)

def range_sum(l, r):               # inclusive
    return prefix[r + 1] - prefix[l]

print(range_sum(1, 3), range_sum(0, 4))`, '[0, 3, 2, 6, 7, 12]\n4 12'),
      py('Count subarrays summing to k', String.raw`def subarray_sum(nums, k):
    count, running = 0, 0
    seen = {0: 1}                  # prefix sum -> how many times seen
    for x in nums:
        running += x
        count += seen.get(running - k, 0)
        seen[running] = seen.get(running, 0) + 1
    return count

print(subarray_sum([1, 1, 1], 2), subarray_sum([1, 2, 3], 3), subarray_sum([1, -1, 0], 0))`, '2 2 3'),
    ],
    dryrun: [
      trace(['x', 'running', 'running − k', 'seen[running − k]', 'count', 'seen after'], [
        ['1', '1', '−1', '0', '0', '{0:1, 1:1}'],
        ['1', '2', '0', '1', '1', '{0:1, 1:1, 2:1}'],
        ['1', '3', '1', '1', '2', '{…, 3:1}'],
      ], 'subarray_sum([1, 1, 1], k = 2)'),
      q(choice('ps-dry-1', 'Without the {0: 1} seed, subarray_sum([2], 2) returns…', ['1', '0', '2', 'an error'], 1, 'The subarray [2] starts at index 0; only the seed counts it.', 'prefix-sums')),
    ],
    complexity: [
      table(['Task', 'Time', 'Space'], [['Build prefix sums', 'O(n)', 'O(n)'], ['Each range query', 'O(1)', '–'], ['Count subarrays with sum k', 'O(n)', 'O(n)']]),
      tip('Why not a sliding window?', 'A window shrinks when the sum is too big, which only makes sense if every number is non-negative. With negatives, prefix sums plus a dict is the tool.'),
    ],
    practise: [
      q(output('ps-p-1', 'What does this print?', String.raw`from itertools import accumulate
print(list(accumulate([2, 2, 2, 2])))`, '[2, 4, 6, 8]', 'accumulate yields running sums.', 'prefix-sums')),
      q(choice('ps-p-2', 'For "count subarrays with sum k" when nums has negatives, use…', ['a sliding window', 'prefix sums with a dict', 'sorting', 'binary search'], 1, 'Windows need non-negative numbers; prefix sums do not.', 'prefix-sums')),
    ],
  },
  mistakes: [
    'Forgetting the {0: 1} seed.',
    'Off-by-one between prefix[r + 1] and prefix[r].',
    'Using a sliding window when numbers can be negative.',
    'Updating seen before counting (counts empty subarrays when k = 0).',
  ],
  interview: [
    { q: 'Why does prefix − k in the map count subarrays?', a: 'If an earlier prefix p satisfies running − p = k, the elements between them sum to k; the map counts how many such p exist.' },
    { q: 'Product of array except self without division?', a: 'One pass of prefix products from the left, one pass of suffix products from the right, multiplied together.' },
  ],
  problems: [
    problem({
      id: 'ps-subarray-k', title: 'Subarrays with sum k', difficulty: 'medium', concepts: ['prefix-sums', 'hashing'],
      statement: 'Return how many non-empty contiguous subarrays of nums sum to exactly k. Values may be negative.',
      constraints: ['1 ≤ len(nums) ≤ 2·10⁴', '−1000 ≤ nums[i] ≤ 1000', '−10⁷ ≤ k ≤ 10⁷'],
      sig: { name: 'subarraySum', params: [['nums', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[1, 1, 1], 2], expect: 2, sample: true }, { args: [[1, 2, 3], 3], expect: 2 },
        { args: [[1, -1, 0], 0], expect: 3 }, { args: [[5], 5], expect: 1 }, { args: [[0, 0, 0], 0], expect: 6 },
        { args: [[3, 4, 7, 2, -3, 1, 4, 2], 7], expect: 4 },
      ],
      hints: ['A sliding window fails with negatives.', 'Subarray l..r sums to k when running(r) − running(l − 1) = k.', 'Keep a dict prefix → count seeded with {0: 1}; add seen[running − k] at each step.'],
      approaches: [{ title: 'Prefix sums + dict', idea: 'Count earlier prefixes equal to running − k.', code: String.raw`class Solution:
    def subarraySum(self, nums: List[int], k: int) -> int:
        count = running = 0
        seen = {0: 1}
        for x in nums:
            running += x
            count += seen.get(running - k, 0)
            seen[running] = seen.get(running, 0) + 1
        return count`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'ps-except-self', title: 'Product of everything else', difficulty: 'medium', concepts: ['prefix-sums'],
      statement: 'Return a list where position i holds the product of every element of nums except nums[i]. Do not use division, and run in O(n).',
      constraints: ['2 ≤ len(nums) ≤ 10⁵', '−30 ≤ nums[i] ≤ 30'],
      sig: { name: 'productExceptSelf', params: [['nums', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[1, 2, 3, 4]], expect: [24, 12, 8, 6], sample: true }, { args: [[-1, 1, 0, -3, 3]], expect: [0, 0, 9, 0, 0] },
        { args: [[2, 3]], expect: [3, 2] }, { args: [[0, 0]], expect: [0, 0] }, { args: [[5, 1, 1, 1]], expect: [1, 5, 5, 5] },
      ],
      hints: ['out[i] = (product of everything left of i) × (product of everything right of i).', 'Fill out with left products in one pass.', 'Walk back from the right with a running product and multiply it in.'],
      approaches: [{ title: 'Left pass, right pass', idea: 'Prefix products times suffix products, O(1) extra space besides the output.', code: String.raw`class Solution:
    def productExceptSelf(self, nums: List[int]) -> List[int]:
        n = len(nums)
        out = [1] * n
        left = 1
        for i in range(n):
            out[i] = left
            left *= nums[i]
        right = 1
        for i in range(n - 1, -1, -1):
            out[i] *= right
            right *= nums[i]
        return out`, time: 'O(n)', space: 'O(1) extra' }],
      expected: { time: 'O(n)', space: 'O(1) extra' },
    }),
    problem({
      id: 'ps-balanced', title: 'Longest balanced stretch', difficulty: 'medium', concepts: ['prefix-sums', 'hashing'],
      statement: 'nums contains only 0s and 1s. Return the length of the longest contiguous subarray with as many 0s as 1s.',
      constraints: ['1 ≤ len(nums) ≤ 10⁵'],
      sig: { name: 'longestBalanced', params: [['nums', 'int[]']], returns: 'int' },
      tests: [
        { args: [[0, 1]], expect: 2, sample: true }, { args: [[0, 1, 0]], expect: 2 }, { args: [[0, 0, 0]], expect: 0 },
        { args: [[0, 0, 1, 0, 0, 0, 1, 1]], expect: 6 }, { args: [[1, 0, 1, 1, 0, 0]], expect: 6 },
      ],
      hints: ['Treat 0 as −1. A balanced subarray then sums to 0.', 'Two equal prefix sums mean the stretch between them sums to 0.', 'Store the first index of each prefix sum, seeded with {0: −1}.'],
      approaches: [{ title: 'First index of each prefix', idea: '0 → −1; the longest gap between equal prefix sums.', code: String.raw`class Solution:
    def longestBalanced(self, nums: List[int]) -> int:
        first = {0: -1}
        running = best = 0
        for i, x in enumerate(nums):
            running += 1 if x == 1 else -1
            if running in first:
                best = max(best, i - first[running])
            else:
                first[running] = i
        return best`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ps-a-1', 'With prefix = [0, a0, a0+a1, …], the sum of nums[l..r] is…', ['prefix[r] − prefix[l]', 'prefix[r + 1] − prefix[l]', 'prefix[r + 1] − prefix[l + 1]', 'prefix[r] + prefix[l]'], 1, 'prefix[r + 1] includes nums[r]; prefix[l] excludes nums[l].', 'prefix-sums'),
      choice('ps-a-2', 'In the longest-balanced problem, the map stores…', ['the last index of each prefix sum', 'the first index of each prefix sum', 'counts of prefix sums', 'nothing'], 1, 'The first occurrence gives the longest stretch.', 'prefix-sums'),
      output('ps-a-3', 'What does this print?', String.raw`nums = [2, -2, 3]
running, seen, count = 0, {0: 1}, 0
for x in nums:
    running += x
    count += seen.get(running, 0)
    seen[running] = seen.get(running, 0) + 1
print(count)`, '1', 'k = 0 here: only [2, −2] sums to 0 (prefix 0 appears again after two steps).', 'prefix-sums'),
      choice('ps-a-4', 'Product of array except self without division uses…', ['a heap', 'prefix and suffix products', 'sorting', 'binary search'], 1, 'Left products times right products.', 'prefix-sums'),
    ],
    problems: ['ps-subarray-k'],
  },
  takeaways: [
    'sum(l..r) = prefix[r + 1] − prefix[l].',
    'Count subarrays with a dict of prefix sums seeded with {0: 1}.',
    'Prefix and suffix passes answer "everything except me".',
  ],
  sources: [{ title: 'Python docs: itertools.accumulate', url: 'https://docs.python.org/3/library/itertools.html#itertools.accumulate' }],
  morePractice: [
    lc('range-sum-query-immutable', 'Range Sum Query - Immutable', 'Easy', 'Precompute prefix sums once.'),
    lc('product-of-array-except-self', 'Product of Array Except Self', 'Medium', 'Left products pass, then right products pass.'),
    lc('subarray-sum-equals-k', 'Subarray Sum Equals K', 'Medium', 'Map of prefix sums seeded with {0: 1}.'),
    lc('contiguous-array', 'Contiguous Array', 'Medium', 'Treat 0 as −1; equal prefix sums mean a balanced subarray.'),
  ],
}

// ---------------------------------------------------------------- two pointers

export const oppositeEnds: Topic = {
  id: 'opposite-ends',
  title: 'Pointers from both ends',
  summary: 'On sorted data, move one of two pointers inward each step to search pairs in O(n).',
  tagline: 'Each step rules out a whole row of pairs',
  hook: { big: 'n² → n', small: 'pairs checked: on sorted data, every pointer move discards all pairs it can no longer be part of.' },
  terms: [
    { term: 'l, r', def: 'The left and right pointers, starting at the two ends.' },
    { term: '3Sum reduction', def: 'Fix one element, then run pair sum on the rest.' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['hashing'],
  objectives: [
    'Find pairs in sorted data with two pointers in O(n)',
    'Reduce 3Sum to pair sum and skip duplicates',
    'Argue why moving the shorter side is safe in container problems',
  ],
  concepts: ['two-pointers'],
  steps: {
    understand: [
      p('Put one pointer at each end. Compare, then move the pointer whose move can improve the answer. Each step rules out a whole row of pairs, so n² pairs become n steps.'),
      ul(['The input is sorted, or sorting it does not lose information', 'Pairs or triplets with a target sum', 'Palindromes, or comparing the two ends of something'], 'Spot it when'),
    ],
    logic: [
      ul([
        'Sum too small: only moving l right can make it bigger.',
        'Sum too big: only moving r left can make it smaller.',
        'Either way, the pair you leave behind could never be part of an answer.',
      ], 'Why it is safe'),
      p('3Sum is "fix one element, then run pair sum on the rest": sort, then for each i, two pointers on i+1..n−1. That is O(n²), which is the best known for 3Sum.'),
      warn('Duplicates', 'When results must be unique, skip equal neighbours after you use a value: while l < r and nums[l] == nums[l − 1]: l += 1.'),
    ],
    java: [
      py('Pair sum in a sorted array', String.raw`def pair_sum(nums, target):
    l, r = 0, len(nums) - 1
    while l < r:
        s = nums[l] + nums[r]
        if s == target:
            return [l, r]
        if s < target:
            l += 1                 # need a bigger sum
        else:
            r -= 1                 # need a smaller sum
    return []

print(pair_sum([1, 3, 4, 6, 8, 11], 10))
print(pair_sum([1, 2, 3], 7))`, '[2, 3]\n[]'),
      py('Palindrome check from both ends', String.raw`def is_palindrome(s):
    l, r = 0, len(s) - 1
    while l < r:
        if not s[l].isalnum():
            l += 1
        elif not s[r].isalnum():
            r -= 1
        elif s[l].lower() != s[r].lower():
            return False
        else:
            l, r = l + 1, r - 1
    return True

print(is_palindrome("A man, a plan, a canal: Panama"), is_palindrome("race a car"))`, 'True False'),
    ],
    dryrun: [
      trace(['l', 'r', 'nums[l] + nums[r]', 'Move'], [
        ['0 (1)', '5 (11)', '12 > 10', 'r −= 1'],
        ['0 (1)', '4 (8)', '9 < 10', 'l += 1'],
        ['1 (3)', '4 (8)', '11 > 10', 'r −= 1'],
        ['1 (3)', '3 (6)', '9 < 10', 'l += 1'],
        ['2 (4)', '3 (6)', '10 ✓', 'return [2, 3]'],
      ], 'pair_sum([1, 3, 4, 6, 8, 11], 10)'),
      q(choice('op-dry-1', 'nums[l] + nums[r] is too small. Why is it safe to move l right?', ['l is always wrong', 'nums[l] with any r′ ≤ r is even smaller, so nums[l] can never reach the target', 'It is not safe', 'r is too big'], 1, 'All pairs using nums[l] are ruled out at once.', 'two-pointers')),
    ],
    complexity: [
      table(['Problem', 'Time', 'Space'], [['Pair sum (sorted)', 'O(n)', 'O(1)'], ['Pair sum (unsorted, sort first)', 'O(n log n)', 'O(1)–O(n)'], ['3Sum', 'O(n²)', 'O(1) besides output'], ['Container with most water', 'O(n)', 'O(1)']]),
    ],
    practise: [
      q(choice('op-p-1', 'Container with most water: which wall do you move?', ['The taller one', 'The shorter one', 'Both', 'Alternate'], 1, 'The area is capped by the shorter wall; moving the taller one can only shrink the width without raising the cap.', 'two-pointers')),
      q(output('op-p-2', 'What does this print?', String.raw`s = "Was it a car"
t = [c.lower() for c in s if c.isalnum()]
print(t == t[::-1], len(t))`, 'False 9', '"wasitacar" (9 letters) reversed is "racatisaw": not a palindrome.', 'two-pointers')),
    ],
  },
  mistakes: [
    'Using two pointers on unsorted data without sorting.',
    'Not skipping duplicates in 3Sum.',
    'l <= r instead of l < r (pairs an element with itself).',
    'Moving the taller wall in container problems.',
  ],
  interview: [
    { q: 'Why is 3Sum O(n²) and not O(n³)?', a: 'Sorting is O(n log n); for each of n fixed elements the pair search is O(n), so O(n²) total.' },
    { q: 'Hash map or two pointers for pair sum?', a: 'Unsorted and you need indices: a dict, O(n) time and space. Already sorted: two pointers, O(n) time, O(1) space.' },
  ],
  problems: [
    problem({
      id: 'op-palindrome', title: 'Palindrome, ignoring the noise', difficulty: 'easy', concepts: ['two-pointers', 'strings'],
      statement: 'Return True if s reads the same forwards and backwards when you keep only letters and digits and ignore case.',
      constraints: ['1 ≤ len(s) ≤ 2·10⁵', 'printable ASCII'],
      sig: { name: 'isPalindrome', params: [['s', 'String']], returns: 'boolean' },
      tests: [
        { args: ['A man, a plan, a canal: Panama'], expect: true, sample: true }, { args: ['race a car'], expect: false },
        { args: [' '], expect: true, note: 'nothing left is a palindrome' }, { args: ['0P'], expect: false }, { args: ['ab_a'], expect: true },
      ],
      hints: ['Two pointers from the ends.', 'Skip characters that are not alphanumeric (str.isalnum).', 'Compare lowercased characters; move both inward on a match.'],
      approaches: [{ title: 'Two pointers, skipping noise', idea: 'Compare from both ends in O(1) extra space.', code: String.raw`class Solution:
    def isPalindrome(self, s: str) -> bool:
        l, r = 0, len(s) - 1
        while l < r:
            if not s[l].isalnum():
                l += 1
            elif not s[r].isalnum():
                r -= 1
            elif s[l].lower() != s[r].lower():
                return False
            else:
                l += 1
                r -= 1
        return True`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'op-three-sum', title: 'Triples that sum to zero', difficulty: 'medium', concepts: ['two-pointers', 'sorting'],
      statement: 'Return every distinct triple [a, b, c] of values from nums (at three different positions) with a + b + c = 0. No duplicate triples. Any order of triples is fine, and the order inside a triple does not matter.',
      constraints: ['3 ≤ len(nums) ≤ 3000', '−10⁵ ≤ nums[i] ≤ 10⁵'],
      sig: { name: 'threeSum', params: [['nums', 'int[]']], returns: 'List<List<Integer>>' },
      compare: 'unordered-nested',
      tests: [
        { args: [[-1, 0, 1, 2, -1, -4]], expect: [[-1, -1, 2], [-1, 0, 1]], sample: true }, { args: [[0, 1, 1]], expect: [] },
        { args: [[0, 0, 0]], expect: [[0, 0, 0]] }, { args: [[0, 0, 0, 0]], expect: [[0, 0, 0]], note: 'duplicates' },
        { args: [[-2, 0, 1, 1, 2]], expect: [[-2, 0, 2], [-2, 1, 1]] },
      ],
      hints: ['Sort first.', 'Fix nums[i]; find pairs summing to −nums[i] with two pointers on the rest.', 'Skip a value of i equal to the previous one, and skip equal neighbours after a match.'],
      approaches: [{ title: 'Sort + two pointers', idea: 'Fix one value, pair-sum the rest, skip duplicates.', code: String.raw`class Solution:
    def threeSum(self, nums: List[int]) -> List[List[int]]:
        nums.sort()
        out = []
        for i in range(len(nums) - 2):
            if i > 0 and nums[i] == nums[i - 1]:
                continue
            l, r = i + 1, len(nums) - 1
            while l < r:
                s = nums[i] + nums[l] + nums[r]
                if s < 0:
                    l += 1
                elif s > 0:
                    r -= 1
                else:
                    out.append([nums[i], nums[l], nums[r]])
                    l += 1
                    r -= 1
                    while l < r and nums[l] == nums[l - 1]:
                        l += 1
        return out`, time: 'O(n²)', space: 'O(1) besides output' }],
      expected: { time: 'O(n²)', space: 'O(1)' },
    }),
    problem({
      id: 'op-water', title: 'Biggest container', difficulty: 'medium', concepts: ['two-pointers', 'greedy'],
      statement: 'height[i] is the height of a vertical wall at x = i. Pick two walls; the water they hold is min(height) × distance. Return the most water any pair can hold.',
      constraints: ['2 ≤ len(height) ≤ 10⁵', '0 ≤ height[i] ≤ 10⁴'],
      sig: { name: 'maxArea', params: [['height', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], expect: 49, sample: true }, { args: [[1, 1]], expect: 1 },
        { args: [[4, 3, 2, 1, 4]], expect: 16 }, { args: [[1, 2, 1]], expect: 2 }, { args: [[0, 0]], expect: 0 },
      ],
      hints: ['Start with the widest pair: the two ends.', 'The shorter wall caps the area.', 'Move the shorter wall inward; moving the taller one can never help.'],
      approaches: [{ title: 'Move the shorter wall', idea: 'Greedy two pointers from the ends.', code: String.raw`class Solution:
    def maxArea(self, height: List[int]) -> int:
        l, r = 0, len(height) - 1
        best = 0
        while l < r:
            best = max(best, min(height[l], height[r]) * (r - l))
            if height[l] < height[r]:
                l += 1
            else:
                r -= 1
        return best`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('op-a-1', 'Two pointers from both ends requires…', ['a hash map', 'sorted data (or a structure with a similar order)', 'a heap', 'recursion'], 1, 'Order is what makes each move rule out a row of pairs.', 'two-pointers'),
      choice('op-a-2', '3Sum with sorting and two pointers runs in…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(n³)'], 2, 'n fixed values × an O(n) pair search.', 'two-pointers'),
      output('op-a-3', 'What does this print?', String.raw`nums = [1, 2, 4, 7]
l, r, steps = 0, 3, 0
while l < r:
    steps += 1
    s = nums[l] + nums[r]
    if s == 6:
        break
    if s < 6:
        l += 1
    else:
        r -= 1
print(l, r, steps)`, '1 2 3', '1+7=8 → r=2; 1+4=5 → l=1; 2+4=6 → stop at step 3.', 'two-pointers'),
      choice('op-a-4', 'Why use while l < r rather than l <= r?', ['Speed', 'A pair needs two different positions', 'Python requires it', 'To skip duplicates'], 1, 'l == r would use one element twice.', 'two-pointers'),
    ],
    problems: ['op-three-sum'],
  },
  takeaways: [
    'Sorted data + pairs → two pointers from the ends, O(n).',
    '3Sum = fix one + pair sum; skip duplicates.',
    'Move the pointer whose move can improve the answer.',
  ],
  sources: [{ title: 'Tech Interview Handbook: array cheatsheet', url: 'https://www.techinterviewhandbook.org/algorithms/array/' }],
  morePractice: [
    lc('valid-palindrome', 'Valid Palindrome', 'Easy', 'Skip non-alphanumerics from both sides.'),
    lc('two-sum-ii-input-array-is-sorted', 'Two Sum II - Input Array Is Sorted', 'Medium', 'The template above.'),
    lc('3sum', '3Sum', 'Medium', 'Sort, fix i, two pointers, skip duplicates.'),
    lc('container-with-most-water', 'Container With Most Water', 'Medium', 'Always move the shorter wall.'),
    lc('trapping-rain-water', 'Trapping Rain Water', 'Hard', 'Track left max and right max; move the smaller side.'),
  ],
}

export const sameDirection: Topic = {
  id: 'same-direction',
  title: 'Read and write pointers',
  summary: 'Rewrite an array in place: one pointer reads, the other marks where to write.',
  tagline: 'Filter in place, O(1) space',
  hook: { big: 'O(1)', small: 'extra space to filter, dedupe or partition an array: a reader and a writer share it.' },
  terms: [
    { term: 'Read pointer', def: 'Scans every element once.' },
    { term: 'Write pointer', def: 'Marks the next slot to keep; everything before it is the answer so far.' },
    { term: 'Dutch national flag', def: 'Three-way partition with low, mid and high pointers.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['opposite-ends'],
  objectives: [
    'Filter or dedupe an array in place with read and write pointers',
    'Partition into three groups in one pass',
    'Keep the loop invariant straight',
  ],
  concepts: ['two-pointers', 'in-place'],
  steps: {
    understand: [
      p('A fast pointer scans every element; a slow pointer marks the next slot to keep. It gives O(n) time and O(1) extra space for filtering, deduplication and partitioning.'),
      ul(['"In place" or "O(1) extra space"', 'Remove, keep, or move some elements while keeping order', 'Group values into two or three kinds'], 'Spot it when'),
    ],
    logic: [
      ul(['Invariant: nums[:write] holds exactly the kept elements, in order.', 'When nums[read] should be kept, copy it to nums[write] and advance write.', 'At the end, write is the new length.'], 'The invariant'),
      p('Three-way partition (Dutch national flag) uses three pointers: low, mid and high. Everything before low is 0 and everything after high is 2.'),
    ],
    java: [
      py('Remove duplicates from a sorted array, in place', String.raw`def remove_duplicates(nums):
    write = 1
    for read in range(1, len(nums)):
        if nums[read] != nums[write - 1]:
            nums[write] = nums[read]
            write += 1
    return write                   # new length

a = [0, 0, 1, 1, 1, 2, 2, 3]
k = remove_duplicates(a)
print(k, a[:k])`, '4 [0, 1, 2, 3]'),
      py('Dutch national flag: sort 0s, 1s and 2s in one pass', String.raw`def sort_colors(nums):
    low, mid, high = 0, 0, len(nums) - 1
    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1              # do not advance mid: the swapped-in value is unchecked

a = [2, 0, 2, 1, 1, 0]
sort_colors(a)
print(a)`, '[0, 0, 1, 1, 2, 2]'),
    ],
    dryrun: [
      trace(['read', 'nums[read]', 'nums[write − 1]', 'Action', 'write'], [
        ['1', '0', '0', 'skip', '1'],
        ['2', '1', '0', 'nums[1] = 1', '2'],
        ['3', '1', '1', 'skip', '2'],
        ['4', '2', '1', 'nums[2] = 2', '3'],
      ], 'remove_duplicates([0, 0, 1, 1, 2])'),
      q(choice('sdp-dry-1', 'In sort_colors, why does mid not advance after swapping with high?', ['A bug', 'The value swapped in from high has not been checked yet', 'To save time', 'high might be 0'], 1, 'Only values that came from the left of mid are known to be 0 or 1.', 'two-pointers')),
    ],
    complexity: [
      table(['Task', 'Time', 'Extra space'], [['Dedupe sorted array', 'O(n)', 'O(1)'], ['Move zeroes', 'O(n)', 'O(1)'], ['Three-way partition', 'O(n), one pass', 'O(1)'], ['Build a new filtered list instead', 'O(n)', 'O(n)']]),
      tip('In Python', 'A list comprehension is the readable answer when extra space is allowed. When the interviewer says "in place", they want the pointer version.'),
    ],
    practise: [
      q(output('sdp-p-1', 'What does this print?', String.raw`nums = [3, 0, 1, 0, 5]
w = 0
for x in nums:
    if x != 0:
        nums[w] = x
        w += 1
for i in range(w, len(nums)):
    nums[i] = 0
print(nums)`, '[3, 1, 5, 0, 0]', 'Non-zeros are written forward in order, then the tail is zero-filled.', 'two-pointers')),
      q(choice('sdp-p-2', 'After the loop in remove_duplicates, what is guaranteed about nums[:write]?', ['It is reversed', 'It holds each distinct value once, in order', 'It is empty', 'Nothing'], 1, 'That is the loop invariant.', 'two-pointers')),
    ],
  },
  mistakes: [
    'Advancing mid after swapping with high.',
    'Returning the list instead of the new length (or vice versa).',
    'Comparing with nums[read − 1] instead of the last written value.',
    'Allocating a new list when the problem says in place.',
  ],
  interview: [
    { q: 'Can you keep relative order?', a: 'Read/write pointers keep order for the kept elements. The three-way partition does not keep order within a group.' },
    { q: 'Minimise writes when moving zeroes?', a: 'Swap nums[read] with nums[write] only when they differ, so already-placed elements are not rewritten.' },
  ],
  problems: [
    problem({
      id: 'sdp-move-zeroes', title: 'Zeroes to the back', difficulty: 'easy', concepts: ['two-pointers', 'in-place'],
      statement: 'Move every 0 in nums to the end, keeping the order of the other elements. Change nums in place; return nothing.',
      constraints: ['1 ≤ len(nums) ≤ 10⁴'],
      sig: { name: 'moveZeroes', params: [['nums', 'int[]']], returns: 'void' },
      inPlace: 0,
      tests: [
        { args: [[0, 1, 0, 3, 12]], expect: [1, 3, 12, 0, 0], sample: true }, { args: [[0]], expect: [0] },
        { args: [[1, 2]], expect: [1, 2] }, { args: [[0, 0, 1]], expect: [1, 0, 0] }, { args: [[4, 0, 0, -1, 0, 2]], expect: [4, -1, 2, 0, 0, 0] },
      ],
      hints: ['A write pointer marks where the next non-zero goes.', 'Copy (or swap) each non-zero to nums[write], then advance write.', 'Swapping keeps zeros behind automatically; or zero-fill the tail after.'],
      approaches: [{ title: 'Swap forward', idea: 'Swap each non-zero into the write slot.', code: String.raw`class Solution:
    def moveZeroes(self, nums: List[int]) -> None:
        write = 0
        for read in range(len(nums)):
            if nums[read] != 0:
                nums[write], nums[read] = nums[read], nums[write]
                write += 1`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'sdp-sort-colors', title: 'Three colours, one pass', difficulty: 'medium', concepts: ['two-pointers', 'in-place'],
      statement: 'nums contains only 0, 1 and 2. Sort it in place in a single pass with O(1) extra space, without calling sort. Return nothing.',
      constraints: ['1 ≤ len(nums) ≤ 300'],
      sig: { name: 'sortColors', params: [['nums', 'int[]']], returns: 'void' },
      inPlace: 0,
      tests: [
        { args: [[2, 0, 2, 1, 1, 0]], expect: [0, 0, 1, 1, 2, 2], sample: true }, { args: [[2, 0, 1]], expect: [0, 1, 2] },
        { args: [[0]], expect: [0] }, { args: [[2, 2, 2]], expect: [2, 2, 2] }, { args: [[1, 2, 0, 0, 2, 1, 0]], expect: [0, 0, 0, 1, 1, 2, 2] },
      ],
      hints: ['Three pointers: low (next 0 slot), mid (scanner), high (next 2 slot).', '0: swap to low, advance both. 1: advance mid. 2: swap to high, shrink high.', 'Stop when mid passes high.'],
      approaches: [{ title: 'Dutch national flag', idea: 'low / mid / high pointers.', code: String.raw`class Solution:
    def sortColors(self, nums: List[int]) -> None:
        low, mid, high = 0, 0, len(nums) - 1
        while mid <= high:
            if nums[mid] == 0:
                nums[low], nums[mid] = nums[mid], nums[low]
                low += 1
                mid += 1
            elif nums[mid] == 1:
                mid += 1
            else:
                nums[mid], nums[high] = nums[high], nums[mid]
                high -= 1`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sdp-a-1', 'Read/write pointers give…', ['O(n log n) time', 'O(n) time and O(1) extra space', 'O(n²) time', 'O(n) space'], 1, 'One scan, writing into the same list.', 'two-pointers'),
      choice('sdp-a-2', 'In the Dutch national flag, everything after high is…', ['0', '1', '2', 'unknown'], 2, 'high marks where the next 2 goes; beyond it are 2s.', 'two-pointers'),
      output('sdp-a-3', 'What does this print?', String.raw`nums = [1, 1, 2, 3, 3]
w = 1
for r in range(1, len(nums)):
    if nums[r] != nums[w - 1]:
        nums[w] = nums[r]
        w += 1
print(w, nums)`, '3 [1, 2, 3, 3, 3]', 'Three distinct values are written forward; the tail keeps old values, which do not matter.', 'two-pointers'),
      choice('sdp-a-4', 'When is a list comprehension the better answer?', ['Never', 'When extra space is allowed and clarity matters', 'When the list is sorted', 'For three-way partitions'], 1, 'In place is only required when the problem says so.', 'in-place'),
    ],
    problems: ['sdp-move-zeroes'],
  },
  takeaways: [
    'Reader scans, writer marks the next kept slot.',
    'Invariant: nums[:write] is the answer so far.',
    'Three groups: low / mid / high in one pass.',
  ],
  sources: [{ title: 'Dijkstra, A Discipline of Programming (1976), ch. 14: the Dutch national flag problem' }],
  morePractice: [
    lc('remove-duplicates-from-sorted-array', 'Remove Duplicates from Sorted Array', 'Easy'),
    lc('move-zeroes', 'Move Zeroes', 'Easy', 'Write non-zeros forward, then fill zeros.'),
    lc('sort-colors', 'Sort Colors', 'Medium', 'Dutch national flag: low, mid, high.'),
  ],
}

// ---------------------------------------------------------------- sliding window

export const variableWindow: Topic = {
  id: 'variable-window',
  title: 'Variable-size window',
  summary: 'Grow the right edge; shrink the left edge while the window breaks the rule.',
  tagline: 'Grow right, shrink left',
  hook: { big: '2n', small: 'pointer moves at most: every index enters the window once and leaves once.' },
  terms: [
    { term: 'Window', def: 'The current stretch s[left..right].' },
    { term: 'Valid', def: 'The window satisfies the rule (no repeats, at most k changes…).' },
  ],
  minutes: 45,
  difficulty: 'medium',
  prerequisites: ['hashing', 'opposite-ends'],
  objectives: [
    'Write the grow-right, shrink-left template from memory',
    'Keep the window state (counts) updated incrementally',
    'Know where to update the answer for longest vs shortest windows',
  ],
  concepts: ['sliding-window'],
  steps: {
    understand: [
      p('Keep a window [left, right] that always satisfies a condition. Extend right one step at a time; while the condition breaks, move left forward. Each index enters and leaves once, so the whole thing is O(n).'),
      ul(['"Longest / shortest substring or subarray such that…"', 'The condition can be updated incrementally as items enter and leave', 'Values are non-negative (with negatives, use prefix sums instead)'], 'Spot it when'),
    ],
    logic: [
      ul(['Add s[right] to the window state.', 'While the window is invalid: remove s[left], left += 1.', 'Now the window is valid: update the answer.'], 'The template'),
      key('Longest vs shortest', 'For the longest window, update the answer after shrinking. For the shortest window (e.g. Minimum Window Substring), update it inside the shrink loop, while the window is still valid.'),
    ],
    java: [
      py('The template: longest substring without repeating characters', String.raw`def longest_unique(s):
    count = {}
    left = best = 0
    for right, ch in enumerate(s):
        count[ch] = count.get(ch, 0) + 1
        while count[ch] > 1:               # window broke the rule
            count[s[left]] -= 1
            left += 1
        best = max(best, right - left + 1) # window is valid here
    return best

print(longest_unique("abcabcbb"), longest_unique("bbbbb"), longest_unique("pwwkew"), longest_unique(""))`, '3 1 3 0'),
      py('Best time to buy and sell: a window over days', String.raw`def max_profit(prices):
    lowest = float("inf")
    best = 0
    for p in prices:
        lowest = min(lowest, p)            # best day to buy so far
        best = max(best, p - lowest)       # sell today
    return best

print(max_profit([7, 1, 5, 3, 6, 4]), max_profit([7, 6, 4, 3, 1]))`, '5 0'),
    ],
    dryrun: [
      trace(['right', 'ch', 'window after shrink', 'best'], [
        ['0', 'a', 'a', '1'], ['1', 'b', 'ab', '2'], ['2', 'c', 'abc', '3'], ['3', 'a', 'bca', '3'], ['4', 'b', 'cab', '3'], ['5', 'c', 'abc', '3'], ['6', 'b', 'cb', '3'], ['7', 'b', 'b', '3'],
      ], 'longest_unique("abcabcbb")'),
      q(choice('vw-dry-1', 'Why is the nested while loop still O(n) overall?', ['It rarely runs', 'left only moves forward, at most n times in total', 'Python optimises it', 'It is O(n²)'], 1, 'Each index leaves the window at most once across the whole run.', 'sliding-window')),
    ],
    complexity: [
      table(['Window state', 'Time', 'Space'], [['Counts in a dict', 'O(n)', 'O(alphabet)'], ['Running sum', 'O(n)', 'O(1)'], ['Brute force over all substrings', 'O(n²) or O(n³)', 'O(1)']]),
      warn('Negative numbers', 'If values can be negative, shrinking does not reliably make a sum smaller, and the window logic breaks. Use prefix sums.'),
    ],
    practise: [
      q(choice('vw-p-1', 'Longest substring with at most k character replacements: the window is valid while…', ['length ≤ k', 'length − (count of the most common letter) ≤ k', 'all letters are equal', 'k > 0'], 1, 'The letters that are not the most common one are the ones you would replace.', 'sliding-window')),
      q(output('vw-p-2', 'What does this print?', String.raw`s = "aab"
seen, left, best = {}, 0, 0
for right, ch in enumerate(s):
    if ch in seen and seen[ch] >= left:
        left = seen[ch] + 1
    seen[ch] = right
    best = max(best, right - left + 1)
print(best)`, '2', 'A last-seen-index variant: "ab" is the longest without repeats.', 'sliding-window')),
    ],
  },
  mistakes: [
    'Updating the answer before the window is valid again.',
    'Forgetting to remove s[left] from the counts when shrinking.',
    'Using a window when values can be negative.',
    'Resetting left to 0 instead of moving it forward.',
  ],
  interview: [
    { q: 'How do you know a sliding window applies?', a: 'Contiguous stretch, a rule you can update as items enter and leave, and monotonic behaviour (shrinking never makes a broken window worse).' },
    { q: 'What changes for the shortest valid window?', a: 'Shrink while the window is valid and record the answer inside the loop, before it becomes invalid.' },
  ],
  problems: [
    problem({
      id: 'vw-longest-unique', title: 'Longest stretch without repeats', difficulty: 'medium', concepts: ['sliding-window', 'hashing'],
      statement: 'Return the length of the longest substring of s in which no character appears twice.',
      constraints: ['0 ≤ len(s) ≤ 5·10⁴', 'letters, digits, symbols and spaces'],
      sig: { name: 'lengthOfLongest', params: [['s', 'String']], returns: 'int' },
      tests: [
        { args: ['abcabcbb'], expect: 3, sample: true }, { args: ['bbbbb'], expect: 1 }, { args: ['pwwkew'], expect: 3 },
        { args: [''], expect: 0 }, { args: ['dvdf'], expect: 3 }, { args: ['abba'], expect: 2, note: 'left must never move backwards' },
      ],
      hints: ['Keep a window with no repeats.', 'Extend right; while the new character repeats, move left forward.', 'Or store each character’s last index and jump left past it (never backwards).'],
      approaches: [{ title: 'Counts + shrink', idea: 'The variable-window template.', code: String.raw`class Solution:
    def lengthOfLongest(self, s: str) -> int:
        count = {}
        left = best = 0
        for right, ch in enumerate(s):
            count[ch] = count.get(ch, 0) + 1
            while count[ch] > 1:
                count[s[left]] -= 1
                left += 1
            best = max(best, right - left + 1)
        return best`, time: 'O(n)', space: 'O(alphabet)' }],
      expected: { time: 'O(n)', space: 'O(alphabet)' },
    }),
    problem({
      id: 'vw-replace-k', title: 'Same letter after k changes', difficulty: 'medium', concepts: ['sliding-window'],
      statement: 's contains uppercase letters. You may change at most k characters to any letter. Return the length of the longest substring that can be made of one repeated letter.',
      constraints: ['1 ≤ len(s) ≤ 10⁵', '0 ≤ k ≤ len(s)'],
      sig: { name: 'characterReplacement', params: [['s', 'String'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: ['ABAB', 2], expect: 4, sample: true }, { args: ['AABABBA', 1], expect: 4 }, { args: ['A', 0], expect: 1 },
        { args: ['ABCD', 0], expect: 1 }, { args: ['AAAA', 2], expect: 4 }, { args: ['ABBBCC', 2], expect: 5 },
      ],
      hints: ['In a window, keep the most common letter and change the rest.', 'Valid while window length − max count ≤ k.', 'Track max count as you add letters; shrink by one when invalid.'],
      approaches: [{ title: 'Window with max count', idea: 'Valid while len − maxCount ≤ k.', code: String.raw`class Solution:
    def characterReplacement(self, s: str, k: int) -> int:
        count = {}
        left = most = best = 0
        for right, ch in enumerate(s):
            count[ch] = count.get(ch, 0) + 1
            most = max(most, count[ch])
            while (right - left + 1) - most > k:
                count[s[left]] -= 1
                left += 1
            best = max(best, right - left + 1)
        return best`, time: 'O(n)', space: 'O(26)', tradeoff: 'most is never decreased: a stale max only keeps the window from growing, so the answer stays correct.' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'vw-stock', title: 'One buy, one sell', difficulty: 'easy', concepts: ['sliding-window', 'greedy'],
      statement: 'prices[i] is a stock’s price on day i. Buy on one day and sell on a later day. Return the largest profit, or 0 if no profit is possible.',
      constraints: ['1 ≤ len(prices) ≤ 10⁵', '0 ≤ prices[i] ≤ 10⁴'],
      sig: { name: 'maxProfit', params: [['prices', 'int[]']], returns: 'int' },
      tests: [
        { args: [[7, 1, 5, 3, 6, 4]], expect: 5, sample: true }, { args: [[7, 6, 4, 3, 1]], expect: 0 }, { args: [[5]], expect: 0 },
        { args: [[2, 4, 1]], expect: 2 }, { args: [[3, 2, 6, 5, 0, 3]], expect: 4 },
      ],
      hints: ['For each day, the best buy is the cheapest earlier day.', 'Track the minimum so far.', 'Profit today = price − minimum so far; keep the best.'],
      approaches: [{ title: 'Minimum so far', idea: 'One pass keeping the cheapest buy.', code: String.raw`class Solution:
    def maxProfit(self, prices: List[int]) -> int:
        lowest = prices[0]
        best = 0
        for p in prices:
            lowest = min(lowest, p)
            best = max(best, p - lowest)
        return best`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('vw-a-1', 'A variable window is the right tool for…', ['all subsets of an array', 'the longest substring satisfying a rule you can update incrementally', 'sorting', 'shortest paths'], 1, 'Contiguous + incremental rule = window.', 'sliding-window'),
      choice('vw-a-2', 'For the shortest valid window, update the answer…', ['after the loop', 'inside the shrink loop while the window is still valid', 'before adding s[right]', 'never'], 1, 'Once it becomes invalid you have shrunk too far.', 'sliding-window'),
      output('vw-a-3', 'What does this print?', String.raw`prices = [4, 2, 8, 1, 3]
low, best = prices[0], 0
for p in prices:
    low = min(low, p)
    best = max(best, p - low)
print(best)`, '6', 'Buy at 2, sell at 8.', 'sliding-window'),
      choice('vw-a-4', 'Each index enters and leaves the window at most once, so the template is…', ['O(n²)', 'O(n log n)', 'O(n)', 'O(1)'], 2, 'At most 2n pointer moves.', 'sliding-window'),
    ],
    problems: ['vw-longest-unique'],
  },
  takeaways: [
    'Grow right; shrink left while invalid; record when valid.',
    'Longest: record after shrinking. Shortest: record while shrinking.',
    'Non-negative values only; otherwise prefix sums.',
  ],
  sources: [{ title: 'Tech Interview Handbook: string cheatsheet (sliding window)', url: 'https://www.techinterviewhandbook.org/algorithms/string/' }],
  morePractice: [
    lc('best-time-to-buy-and-sell-stock', 'Best Time to Buy and Sell Stock', 'Easy', 'Track the minimum so far.'),
    lc('longest-substring-without-repeating-characters', 'Longest Substring Without Repeating Characters', 'Medium'),
    lc('longest-repeating-character-replacement', 'Longest Repeating Character Replacement', 'Medium', 'Valid while window length − max count ≤ k.'),
    lc('minimum-window-substring', 'Minimum Window Substring', 'Hard', 'Count how many required characters are satisfied.'),
  ],
}

export const fixedWindow: Topic = {
  id: 'fixed-window',
  title: 'Fixed-size window and monotonic deque',
  summary: 'Slide a window of size k; use a deque when you need its max or min.',
  tagline: 'Add one, drop one',
  hook: { big: 'O(n)', small: 'for the maximum of every window of size k, with a deque of decreasing values.' },
  terms: [
    { term: 'Fixed window', def: 'Always exactly k items: add nums[i], drop nums[i − k].' },
    { term: 'Monotonic deque', def: 'A deque whose values stay decreasing (or increasing) from front to back.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['variable-window'],
  objectives: [
    'Slide a fixed window updating its state in O(1) per step',
    'Compare windows of character counts for anagram checks',
    'Keep the window maximum with a monotonic deque',
  ],
  concepts: ['sliding-window', 'monotonic-deque'],
  steps: {
    understand: [
      p('With a fixed size k, add nums[i] and remove nums[i − k] on every step. For the maximum of each window, keep a deque of indices whose values are decreasing: the front is always the max, and anything smaller than a new value can never be the max again.'),
      ul(['"Every window of size k", "subarray of length k"', 'An anagram or permutation of a pattern inside a string (window of len(pattern))', 'Max or min of each window'], 'Spot it when'),
    ],
    logic: [
      ul(['Pop from the back while the back value ≤ the new value: it can never be a maximum again.', 'Push the new index at the back.', 'Pop from the front if it fell out of the window (index ≤ i − k).', 'The front is the maximum of the current window.'], 'The monotonic deque'),
    ],
    java: [
      py('Sliding window maximum in O(n)', String.raw`from collections import deque

def max_sliding_window(nums, k):
    dq, out = deque(), []          # indices, values decreasing
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:         # front fell out of the window
            dq.popleft()
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out

print(max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3))`, '[3, 3, 5, 5, 6, 7]'),
      py('Fixed window of counts: is a permutation of p inside s?', String.raw`from collections import Counter

def has_permutation(p, s):
    k = len(p)
    need, window = Counter(p), Counter(s[:k])
    if window == need:
        return True
    for i in range(k, len(s)):
        window[s[i]] += 1
        window[s[i - k]] -= 1
        if window[s[i - k]] == 0:
            del window[s[i - k]]
        if window == need:
            return True
    return False

print(has_permutation("ab", "eidbaooo"), has_permutation("ab", "eidboaoo"))`, 'True False'),
    ],
    dryrun: [
      trace(['i', 'x', 'deque (values) after', 'window max'], [
        ['0', '1', '[1]', '–'], ['1', '3', '[3]', '–'], ['2', '−1', '[3, −1]', '3'], ['3', '−3', '[3, −1, −3]', '3'],
        ['4', '5', '[5]', '5'], ['5', '3', '[5, 3]', '5'], ['6', '6', '[6]', '6'], ['7', '7', '[7]', '7'],
      ], 'max_sliding_window([1, 3, −1, −3, 5, 3, 6, 7], k = 3)'),
      q(choice('fx-dry-1', 'Why can a value be popped from the back when a bigger value arrives?', ['To save memory only', 'The bigger value is newer and larger, so the smaller one can never be a window maximum again', 'Deques require it', 'It is a bug'], 1, 'The newer, larger value outlives it in every future window.', 'monotonic-deque')),
    ],
    complexity: [
      table(['Task', 'Naive', 'Window'], [['Sum or average of each window', 'O(n·k)', 'O(n)'], ['Max of each window', 'O(n·k)', 'O(n) with a deque'], ['Permutation of p in s', 'O(n·k log k)', 'O(n) with counts']]),
      p('Each index is pushed and popped at most once from the deque, so the whole pass is O(n) even with the inner while loop.'),
    ],
    practise: [
      q(output('fx-p-1', 'What does this print?', String.raw`nums, k = [1, 12, -5, -6, 50, 3], 4
s = sum(nums[:k])
best = s
for i in range(k, len(nums)):
    s += nums[i] - nums[i - k]
    best = max(best, s)
print(best / k)`, '12.75', 'Window sums: 2, 51, 42; the best is 51, average 12.75.', 'sliding-window')),
      q(choice('fx-p-2', 'For the minimum of each window, keep the deque values…', ['decreasing', 'increasing', 'sorted descending by index', 'random'], 1, 'Mirror image: pop backs that are ≥ the new value.', 'monotonic-deque')),
    ],
  },
  mistakes: [
    'Recomputing the whole window each step (O(n·k)).',
    'Storing values instead of indices in the deque (cannot tell when they leave).',
    'Off-by-one on when the first full window starts (i ≥ k − 1).',
    'Not deleting zero counts before comparing Counters.',
  ],
  interview: [
    { q: 'Why store indices in the deque?', a: 'To know when the front has slid out of the window (index ≤ i − k); values alone cannot tell you.' },
    { q: 'Could a heap work for window maximum?', a: 'Yes, with lazy deletion, in O(n log n). The deque is O(n) and simpler.' },
  ],
  problems: [
    problem({
      id: 'fx-max-average', title: 'Best average of k in a row', difficulty: 'easy', concepts: ['sliding-window'],
      statement: 'Return the largest average of any k consecutive elements of nums.',
      constraints: ['1 ≤ k ≤ len(nums) ≤ 10⁵', '−10⁴ ≤ nums[i] ≤ 10⁴'],
      sig: { name: 'findMaxAverage', params: [['nums', 'int[]'], ['k', 'int']], returns: 'double' },
      compare: 'float',
      tests: [
        { args: [[1, 12, -5, -6, 50, 3], 4], expect: 12.75, sample: true }, { args: [[5], 1], expect: 5 },
        { args: [[-1, -2, -3], 2], expect: -1.5 }, { args: [[0, 4, 0, 3, 2], 1], expect: 4 }, { args: [[3, 3, 4, 3, 0], 3], expect: 3.3333333333 },
      ],
      hints: ['Compute the sum of the first k.', 'Slide: add nums[i], subtract nums[i − k].', 'Track the best sum; divide by k at the end.'],
      approaches: [{ title: 'Running window sum', idea: 'Add one, drop one.', code: String.raw`class Solution:
    def findMaxAverage(self, nums: List[int], k: int) -> float:
        s = sum(nums[:k])
        best = s
        for i in range(k, len(nums)):
            s += nums[i] - nums[i - k]
            best = max(best, s)
        return best / k`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'fx-permutation', title: 'Hidden anagram', difficulty: 'medium', concepts: ['sliding-window', 'hashing'],
      statement: 'Return True if some substring of s is a rearrangement of p (same letters, same counts), else False.',
      constraints: ['1 ≤ len(p), len(s) ≤ 10⁴', 'lowercase letters'],
      sig: { name: 'checkInclusion', params: [['p', 'String'], ['s', 'String']], returns: 'boolean' },
      tests: [
        { args: ['ab', 'eidbaooo'], expect: true, sample: true }, { args: ['ab', 'eidboaoo'], expect: false },
        { args: ['abc', 'ab'], expect: false, note: 'p longer than s' }, { args: ['a', 'a'], expect: true }, { args: ['adc', 'dcda'], expect: true },
      ],
      hints: ['The substring must have length len(p).', 'Slide a window of that size, keeping 26 letter counts.', 'Compare the window counts with p’s counts at each step.'],
      approaches: [{ title: 'Count arrays', idea: 'Two 26-count lists, compared each slide.', code: String.raw`class Solution:
    def checkInclusion(self, p: str, s: str) -> bool:
        k = len(p)
        if k > len(s):
            return False
        need = [0] * 26
        have = [0] * 26
        for ch in p:
            need[ord(ch) - 97] += 1
        for i, ch in enumerate(s):
            have[ord(ch) - 97] += 1
            if i >= k:
                have[ord(s[i - k]) - 97] -= 1
            if have == need:
                return True
        return False`, time: 'O(26 · n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'fx-window-max', title: 'Maximum of every window', difficulty: 'hard', concepts: ['sliding-window', 'monotonic-deque'],
      statement: 'Return a list with the maximum of each window of k consecutive elements, from left to right.',
      constraints: ['1 ≤ k ≤ len(nums) ≤ 10⁵', '−10⁴ ≤ nums[i] ≤ 10⁴'],
      sig: { name: 'maxSlidingWindow', params: [['nums', 'int[]'], ['k', 'int']], returns: 'int[]' },
      tests: [
        { args: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expect: [3, 3, 5, 5, 6, 7], sample: true }, { args: [[1], 1], expect: [1] },
        { args: [[9, 8, 7, 6], 2], expect: [9, 8, 7] }, { args: [[1, 2, 3, 4], 4], expect: [4] }, { args: [[4, 4, 4, 1], 2], expect: [4, 4, 4] },
      ],
      hints: ['A heap works in O(n log n). For O(n), think about which values can never be a maximum.', 'Keep a deque of indices with decreasing values.', 'Pop smaller values from the back, expired indices from the front; the front is the max.'],
      approaches: [{ title: 'Monotonic deque', idea: 'Decreasing deque of indices.', code: String.raw`class Solution:
    def maxSlidingWindow(self, nums: List[int], k: int) -> List[int]:
        dq = deque()
        out = []
        for i, x in enumerate(nums):
            while dq and nums[dq[-1]] <= x:
                dq.pop()
            dq.append(i)
            if dq[0] <= i - k:
                dq.popleft()
            if i >= k - 1:
                out.append(nums[dq[0]])
        return out`, time: 'O(n)', space: 'O(k)' }],
      expected: { time: 'O(n)', space: 'O(k)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('fx-a-1', 'In the window-maximum deque, the front holds…', ['the newest index', 'the index of the current maximum', 'the smallest value', 'the window start'], 1, 'Values decrease from front to back.', 'monotonic-deque'),
      choice('fx-a-2', 'Each slide of a fixed window updates the state in…', ['O(k)', 'O(1) (add one, drop one)', 'O(log k)', 'O(n)'], 1, 'That is what makes the whole pass O(n).', 'sliding-window'),
      output('fx-a-3', 'What does this print?', String.raw`from collections import deque
nums, k = [2, 1, 5, 1], 2
dq, out = deque(), []
for i, x in enumerate(nums):
    while dq and nums[dq[-1]] <= x:
        dq.pop()
    dq.append(i)
    if dq[0] <= i - k:
        dq.popleft()
    if i >= k - 1:
        out.append(nums[dq[0]])
print(out)`, '[2, 5, 5]', 'Windows [2, 1], [1, 5], [5, 1].', 'monotonic-deque'),
      choice('fx-a-4', 'Why does the deque store indices, not values?', ['Indices are smaller', 'To detect when the front has left the window', 'Python deques need ints', 'To sort them'], 1, 'Expiry is decided by position.', 'monotonic-deque'),
    ],
    problems: ['fx-window-max'],
  },
  takeaways: [
    'Fixed window: add nums[i], drop nums[i − k].',
    'Anagram-in-string: compare counts of a len(p) window.',
    'Window max/min: monotonic deque of indices, O(n).',
  ],
  sources: [{ title: 'Python docs: collections.deque', url: 'https://docs.python.org/3/library/collections.html#collections.deque' }],
  morePractice: [
    lc('maximum-average-subarray-i', 'Maximum Average Subarray I', 'Easy'),
    lc('permutation-in-string', 'Permutation in String', 'Medium', 'Window of len(s1) with 26 counts.'),
    lc('sliding-window-maximum', 'Sliding Window Maximum', 'Hard', 'Monotonic decreasing deque.'),
  ],
}

export const ARRAYS = [hashing, prefixSums]
export const TWO_POINTERS = [oppositeEnds, sameDirection]
export const SLIDING_WINDOW = [variableWindow, fixedWindow]
