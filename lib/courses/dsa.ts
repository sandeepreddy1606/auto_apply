/**
 * Data Structures & Algorithms, taught by pattern. Every practice problem is a
 * free LeetCode problem (no premium ones), ordered easy to hard inside a lesson.
 */
import type { Course, Level, Problem } from './types'

const lc = (id: string, title: string, level: Level, hint?: string): Problem => ({
  id,
  title,
  level,
  url: `https://leetcode.com/problems/${id}/`,
  hint,
})

export const DSA: Course = {
  slug: 'dsa',
  title: 'Interview Patterns (Python)',
  short: 'Patterns',
  tagline: 'Learn the 20 patterns behind most coding interview questions.',
  description:
    'Most interview problems are one of about twenty patterns in disguise. Each lesson teaches one: how to spot it, a template you can write from memory, its cost, the mistakes people make, and a short ladder of free problems from easy to hard. Work through it in order. Later modules build on earlier ones.',
  level: 'Beginner to interview-ready',
  pace: '10 weeks at 6–8 hours a week',
  outcomes: [
    'Read a problem and name the likely pattern within a couple of minutes',
    'Write sliding window, binary search, BFS/DFS, backtracking and DP templates from memory',
    'State time and space complexity for anything you write, and defend it',
    'Talk through a solution the way interviewers score it: clarify, plan, code, test',
  ],
  plan: [
    { week: 'Week 1', focus: 'Start here, Arrays & hashing' },
    { week: 'Week 2', focus: 'Two pointers, Sliding window' },
    { week: 'Week 3', focus: 'Stacks, Binary search' },
    { week: 'Week 4', focus: 'Linked lists, Trees (traversals)' },
    { week: 'Week 5', focus: 'Trees (BST), Tries, Heaps' },
    { week: 'Week 6', focus: 'Backtracking' },
    { week: 'Week 7', focus: 'Graphs' },
    { week: 'Week 8', focus: 'Dynamic programming' },
    { week: 'Week 9', focus: 'Greedy, Intervals, Bits & math' },
    { week: 'Week 10', focus: 'Mixed revision: redo every problem you needed a hint for' },
  ],
  resources: [
    { title: 'NeetCode roadmap', url: 'https://neetcode.io/roadmap', note: 'Free video walkthroughs for most problems here' },
    { title: 'Tech Interview Handbook', url: 'https://www.techinterviewhandbook.org/algorithms/study-cheatsheet/', note: 'Cheatsheets per topic and an interview checklist' },
    { title: 'VisuAlgo', url: 'https://visualgo.net/en', note: 'Animations of sorting, trees, graphs and more' },
    { title: 'Big-O cheat sheet', url: 'https://www.bigocheatsheet.com/', note: 'Operation costs for common structures' },
  ],
  modules: [
    // ------------------------------------------------------------------
    {
      id: 'start',
      title: 'Start here',
      goal: 'How to measure a solution, and how to work through a problem out loud.',
      lessons: [
        {
          id: 'big-o',
          title: 'Big-O in 20 minutes',
          minutes: 20,
          summary: 'How to estimate how fast code is and how much memory it needs, without running it.',
          blocks: [
            { t: 'p', text: 'Big-O describes how the work grows as the input grows. You drop constants and keep the fastest-growing term: 3n² + 10n + 7 is O(n²). Interviewers expect it for every solution, for both time and extra space.' },
            {
              t: 'table',
              caption: 'What fits in about one second (roughly 10⁸ simple operations)',
              head: ['Complexity', 'Largest n that fits', 'Typical source'],
              rows: [
                ['O(1), O(log n)', 'any', 'hash lookup, binary search'],
                ['O(n)', '10⁸', 'one pass, two pointers, sliding window'],
                ['O(n log n)', '10⁶–10⁷', 'sorting, heap operations in a loop'],
                ['O(n²)', '10⁴', 'all pairs, simple 2-D DP'],
                ['O(2ⁿ)', '20–25', 'all subsets, backtracking'],
                ['O(n!)', '10–11', 'all permutations'],
              ],
            },
            { t: 'tip', tone: 'key', title: 'Use the constraints', text: 'Read n before you design. n ≤ 10⁵ rules out O(n²) and points at O(n log n) or O(n). n ≤ 20 is a strong hint that exponential search (backtracking or bitmasks) is expected.' },
            {
              t: 'list',
              title: 'Rules of thumb',
              items: [
                'Loops in sequence add; loops nested multiply.',
                'Halving the problem each step gives log n.',
                'Recursion costs (number of calls) × (work per call), and the call stack counts as space.',
                'Sorting is O(n log n). If you sort, your solution is at least that.',
                'Hash map operations are O(1) on average. Say "on average" in interviews.',
              ],
            },
            {
              t: 'table',
              caption: 'Costs worth knowing by heart',
              head: ['Structure', 'Access', 'Search', 'Insert / delete'],
              rows: [
                ['Array / list', 'O(1)', 'O(n)', 'O(n), or O(1) at the end'],
                ['Hash map / set', '—', 'O(1) avg', 'O(1) avg'],
                ['Linked list', 'O(n)', 'O(n)', 'O(1) given the node'],
                ['Binary heap', 'O(1) top', 'O(n)', 'O(log n)'],
                ['Balanced BST', 'O(log n)', 'O(log n)', 'O(log n)'],
              ],
            },
          ],
        },
        {
          id: 'method',
          title: 'How to solve a problem in an interview',
          minutes: 25,
          summary: 'A repeatable six-step loop that interviewers can follow and score.',
          blocks: [
            { t: 'p', text: 'Interviewers score communication and process as much as the final code. A fixed routine stops you from jumping into code too early, and it gives you something to do when you are stuck.' },
            {
              t: 'list',
              ordered: true,
              title: 'The loop',
              items: [
                'Understand: restate the problem, ask about input size, duplicates, negatives, empty input, and what to return when nothing fits.',
                'Examples: work one normal example and one edge case by hand.',
                'Brute force: say the obvious solution and its cost. It proves you understand the problem and gives a baseline.',
                'Match a pattern: sorted input → two pointers or binary search; "contiguous" → sliding window or prefix sums; "all combinations" → backtracking; "minimum steps" → BFS; "count ways / best value" with overlapping choices → DP.',
                'Plan, then code: describe the approach in two or three sentences and get a nod before writing code. Use clear names.',
                'Test and analyse: trace your example through the code, check the edge cases, then state time and space.',
              ],
            },
            { t: 'tip', tone: 'tip', title: 'When you are stuck', text: 'Say what you are thinking. Try a smaller input, sort the input, add a hash map, or ask "what if I knew the answer for the first n−1 items?" Interviewers often give hints. Taking one well still scores well.' },
            {
              t: 'list',
              title: 'How to practise with this course',
              items: [
                'Give each problem 25–30 minutes before looking at a solution.',
                'If you needed the solution, note why, and redo the problem in 3 days, then again in a week.',
                'Say your approach out loud even when practising alone.',
                'Mark a problem solved only when you can write it from scratch without help.',
              ],
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'arrays',
      title: 'Arrays & hashing',
      goal: 'Trade memory for speed: remember what you have seen so you never search twice.',
      lessons: [
        {
          id: 'hashing',
          title: 'Hash maps and sets',
          minutes: 40,
          summary: 'Turn O(n²) "look for a partner" searches into one O(n) pass.',
          blocks: [
            { t: 'p', text: 'When a brute force checks every pair, ask: "for this element, what exactly am I looking for?" If you can name it, store what you have seen in a hash map and look it up in O(1).' },
            { t: 'list', title: 'Spot it when', items: ['You need pairs that sum, match or complement each other', 'You need to count frequencies or find duplicates', 'You need to group items by a key (sorted letters, character counts)'] },
            {
              t: 'code',
              lang: 'python',
              caption: 'Two Sum: store each value’s index and look for its complement',
              code: `def two_sum(nums, target):
    seen = {}                      # value -> index
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []`,
            },
            {
              t: 'code',
              lang: 'python',
              caption: 'Grouping by a canonical key',
              code: `from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        groups[tuple(sorted(w))].append(w)   # or a 26-count tuple for O(k)
    return list(groups.values())`,
            },
            { t: 'tip', tone: 'warn', title: 'Common mistakes', text: 'Inserting before checking (pairs an element with itself); using a list as a dict key (use a tuple); forgetting that Counter and defaultdict exist.' },
            { t: 'p', text: 'Cost: O(n) time and O(n) extra space. Sorting first is the O(n log n), O(1)-space alternative. Mention it as a trade-off.' },
          ],
          practice: [
            lc('contains-duplicate', 'Contains Duplicate', 'Easy', 'A set; return as soon as you see a value twice.'),
            lc('valid-anagram', 'Valid Anagram', 'Easy', 'Compare character counts.'),
            lc('two-sum', 'Two Sum', 'Easy', 'Look up target − x before inserting x.'),
            lc('group-anagrams', 'Group Anagrams', 'Medium', 'Key = sorted word or a 26-letter count tuple.'),
            lc('top-k-frequent-elements', 'Top K Frequent Elements', 'Medium', 'Count, then bucket by frequency for O(n).'),
            lc('longest-consecutive-sequence', 'Longest Consecutive Sequence', 'Medium', 'Only start counting from x where x − 1 is not in the set.'),
          ],
        },
        {
          id: 'prefix-sums',
          title: 'Prefix sums',
          minutes: 35,
          summary: 'Answer "sum of any range" in O(1) after one pass.',
          blocks: [
            { t: 'p', text: 'prefix[i] is the sum of the first i elements. The sum of nums[l..r] is prefix[r + 1] − prefix[l]. Combined with a hash map of prefix values seen so far, you can count subarrays with a given sum in one pass, even with negative numbers (where a sliding window fails).' },
            { t: 'list', title: 'Spot it when', items: ['Many range-sum queries on an array that does not change', '"Number of subarrays whose sum is k"', 'Products or counts on each side of an index (prefix and suffix passes)'] },
            {
              t: 'code',
              lang: 'python',
              caption: 'Count subarrays summing to k',
              code: `def subarray_sum(nums, k):
    count, running = 0, 0
    seen = {0: 1}                  # prefix sum -> how many times seen
    for x in nums:
        running += x
        count += seen.get(running - k, 0)
        seen[running] = seen.get(running, 0) + 1
    return count`,
            },
            { t: 'tip', tone: 'key', text: 'Seed the map with {0: 1}. It counts subarrays that start at index 0, and it is the most common bug in this pattern.' },
          ],
          practice: [
            lc('range-sum-query-immutable', 'Range Sum Query - Immutable', 'Easy', 'Precompute prefix sums once.'),
            lc('product-of-array-except-self', 'Product of Array Except Self', 'Medium', 'Left products pass, then right products pass.'),
            lc('subarray-sum-equals-k', 'Subarray Sum Equals K', 'Medium', 'Map of prefix sums seeded with {0: 1}.'),
            lc('contiguous-array', 'Contiguous Array', 'Medium', 'Treat 0 as −1; equal prefix sums mean a balanced subarray.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'two-pointers',
      title: 'Two pointers',
      goal: 'Use order in the data to discard many candidates with each step.',
      lessons: [
        {
          id: 'opposite-ends',
          title: 'Pointers from both ends',
          minutes: 40,
          summary: 'On sorted data, move one of two pointers inward each step to search pairs in O(n).',
          blocks: [
            { t: 'p', text: 'Put one pointer at each end. Compare, then move the pointer whose move can improve the answer. Each step rules out a whole row of pairs, so n² pairs become n steps.' },
            { t: 'list', title: 'Spot it when', items: ['The input is sorted, or sorting it does not lose information', 'Pairs or triplets with a target sum', 'Palindromes, or comparing the two ends of something'] },
            {
              t: 'code',
              lang: 'python',
              caption: 'Pair sum in a sorted array',
              code: `def pair_sum(nums, target):
    l, r = 0, len(nums) - 1
    while l < r:
        s = nums[l] + nums[r]
        if s == target:
            return [l, r]
        if s < target:
            l += 1                 # need a bigger sum
        else:
            r -= 1                 # need a smaller sum
    return []`,
            },
            { t: 'p', text: '3Sum is "fix one element, then run pair sum on the rest": sort, then for each i, two pointers on i+1..n−1. That is O(n²), which is the best known for 3Sum.' },
            { t: 'tip', tone: 'warn', title: 'Duplicates', text: 'When results must be unique, skip equal neighbours after you use a value: while l < r and nums[l] == nums[l − 1]: l += 1.' },
          ],
          practice: [
            lc('valid-palindrome', 'Valid Palindrome', 'Easy', 'Skip non-alphanumerics from both sides.'),
            lc('two-sum-ii-input-array-is-sorted', 'Two Sum II - Input Array Is Sorted', 'Medium', 'The template above.'),
            lc('3sum', '3Sum', 'Medium', 'Sort, fix i, two pointers, skip duplicates.'),
            lc('container-with-most-water', 'Container With Most Water', 'Medium', 'Always move the shorter wall.'),
            lc('trapping-rain-water', 'Trapping Rain Water', 'Hard', 'Track left max and right max; move the smaller side.'),
          ],
        },
        {
          id: 'same-direction',
          title: 'Read and write pointers',
          minutes: 25,
          summary: 'Rewrite an array in place: one pointer reads, the other marks where to write.',
          blocks: [
            { t: 'p', text: 'A fast pointer scans every element; a slow pointer marks the next slot to keep. It gives O(n) time and O(1) extra space for filtering, deduplication and partitioning.' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Remove duplicates from a sorted array, in place',
              code: `def remove_duplicates(nums):
    write = 1
    for read in range(1, len(nums)):
        if nums[read] != nums[write - 1]:
            nums[write] = nums[read]
            write += 1
    return write                   # new length`,
            },
            { t: 'p', text: 'Three-way partition (Dutch national flag) uses three pointers: low, mid and high. Everything before low is 0 and everything after high is 2.' },
          ],
          practice: [
            lc('remove-duplicates-from-sorted-array', 'Remove Duplicates from Sorted Array', 'Easy'),
            lc('move-zeroes', 'Move Zeroes', 'Easy', 'Write non-zeros forward, then fill zeros.'),
            lc('sort-colors', 'Sort Colors', 'Medium', 'Dutch national flag: low, mid, high.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'sliding-window',
      title: 'Sliding window',
      goal: 'Solve "best contiguous stretch" problems in one pass.',
      lessons: [
        {
          id: 'variable-window',
          title: 'Variable-size window',
          minutes: 45,
          summary: 'Grow the right edge; shrink the left edge while the window breaks the rule.',
          blocks: [
            { t: 'p', text: 'Keep a window [left, right] that always satisfies a condition. Extend right one step at a time; while the condition breaks, move left forward. Each index enters and leaves once, so the whole thing is O(n).' },
            { t: 'list', title: 'Spot it when', items: ['"Longest / shortest substring or subarray such that…"', 'The condition can be updated incrementally as items enter and leave', 'Values are non-negative (with negatives, use prefix sums instead)'] },
            {
              t: 'code',
              lang: 'python',
              caption: 'The template: longest substring without repeating characters',
              code: `def longest_unique(s):
    count = {}
    left = best = 0
    for right, ch in enumerate(s):
        count[ch] = count.get(ch, 0) + 1
        while count[ch] > 1:               # window broke the rule
            count[s[left]] -= 1
            left += 1
        best = max(best, right - left + 1) # window is valid here
    return best`,
            },
            { t: 'tip', tone: 'key', title: 'Longest vs shortest', text: 'For the longest window, update the answer after shrinking. For the shortest window (e.g. Minimum Window Substring), update it inside the shrink loop, while the window is still valid.' },
          ],
          practice: [
            lc('best-time-to-buy-and-sell-stock', 'Best Time to Buy and Sell Stock', 'Easy', 'Track the minimum so far.'),
            lc('longest-substring-without-repeating-characters', 'Longest Substring Without Repeating Characters', 'Medium'),
            lc('longest-repeating-character-replacement', 'Longest Repeating Character Replacement', 'Medium', 'Valid while window length − max count ≤ k.'),
            lc('minimum-window-substring', 'Minimum Window Substring', 'Hard', 'Count how many required characters are satisfied.'),
          ],
        },
        {
          id: 'fixed-window',
          title: 'Fixed-size window and monotonic deque',
          minutes: 35,
          summary: 'Slide a window of size k; use a deque when you need its max or min.',
          blocks: [
            { t: 'p', text: 'With a fixed size k, add nums[i] and remove nums[i − k] on every step. For the maximum of each window, keep a deque of indices whose values are decreasing: the front is always the max, and anything smaller than a new value can never be the max again.' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Sliding window maximum in O(n)',
              code: `from collections import deque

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
    return out`,
            },
          ],
          practice: [
            lc('maximum-average-subarray-i', 'Maximum Average Subarray I', 'Easy'),
            lc('permutation-in-string', 'Permutation in String', 'Medium', 'Window of len(s1) with 26 counts.'),
            lc('sliding-window-maximum', 'Sliding Window Maximum', 'Hard', 'Monotonic decreasing deque.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'stack',
      title: 'Stacks',
      goal: 'Handle nested structure and "nearest greater or smaller" questions.',
      lessons: [
        {
          id: 'stack-basics',
          title: 'Stack fundamentals',
          minutes: 30,
          summary: 'Last in, first out: matching brackets, evaluating expressions, undo.',
          blocks: [
            { t: 'p', text: 'A stack fits whenever the most recent unfinished thing must be finished first: an open bracket waiting for its close, an operand waiting for its operator, a function call waiting to return.' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Valid parentheses',
              code: `def is_valid(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack`,
            },
            { t: 'p', text: 'Min Stack is a design favourite: push (value, min so far) pairs so getMin is O(1).' },
          ],
          practice: [
            lc('valid-parentheses', 'Valid Parentheses', 'Easy'),
            lc('min-stack', 'Min Stack', 'Medium', 'Store the running minimum with each item.'),
            lc('evaluate-reverse-polish-notation', 'Evaluate Reverse Polish Notation', 'Medium', 'Careful: division truncates toward zero.'),
            lc('generate-parentheses', 'Generate Parentheses', 'Medium', 'Backtracking with open and close counts.'),
          ],
        },
        {
          id: 'monotonic-stack',
          title: 'Monotonic stack',
          minutes: 40,
          summary: 'Find the next greater or smaller element for every index in O(n).',
          blocks: [
            { t: 'p', text: 'Keep indices on a stack with values in decreasing order. When a bigger value arrives, it is the "next greater" for everything it pops. Each index is pushed and popped once.' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Daily temperatures: days until a warmer day',
              code: `def daily_temperatures(t):
    ans = [0] * len(t)
    stack = []                     # indices, temperatures decreasing
    for i, x in enumerate(t):
        while stack and t[stack[-1]] < x:
            j = stack.pop()
            ans[j] = i - j
        stack.append(i)
    return ans`,
            },
            { t: 'tip', tone: 'key', text: 'Decreasing stack → next greater element. Increasing stack → next smaller element. Largest Rectangle in Histogram uses an increasing stack: when a bar is popped, the current index is its right boundary and the new top is its left.' },
          ],
          practice: [
            lc('next-greater-element-i', 'Next Greater Element I', 'Easy'),
            lc('daily-temperatures', 'Daily Temperatures', 'Medium'),
            lc('car-fleet', 'Car Fleet', 'Medium', 'Sort by position; compare arrival times.'),
            lc('largest-rectangle-in-histogram', 'Largest Rectangle in Histogram', 'Hard', 'Increasing stack; width from neighbours.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'binary-search',
      title: 'Binary search',
      goal: 'Halve the search space each step, on arrays and on answers.',
      lessons: [
        {
          id: 'bs-boundaries',
          title: 'Binary search without off-by-one bugs',
          minutes: 40,
          summary: 'One template that finds the first position where a condition becomes true.',
          blocks: [
            { t: 'p', text: 'Almost every binary search is "find the first index where ok(i) is true", where ok is false, false, …, true, true. Write that one template and reuse it; most off-by-one bugs come from mixing templates.' },
            {
              t: 'code',
              lang: 'python',
              caption: 'First index where ok(i) is True (returns hi if none)',
              code: `def first_true(lo, hi, ok):
    # search space is [lo, hi); invariant: answer is in [lo, hi]
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid               # mid might be the answer
        else:
            lo = mid + 1           # answer is to the right
    return lo

# lower bound of target in sorted nums:
# first_true(0, len(nums), lambda i: nums[i] >= target)`,
            },
            { t: 'list', title: 'Spot it when', items: ['The input is sorted, or sorted after a rotation', '"First / last position", "smallest x such that…"', 'n is up to 10⁹ or more: only log n work is possible'] },
          ],
          practice: [
            lc('binary-search', 'Binary Search', 'Easy'),
            lc('search-insert-position', 'Search Insert Position', 'Easy', 'Lower bound.'),
            lc('find-first-and-last-position-of-element-in-sorted-array', 'Find First and Last Position of Element in Sorted Array', 'Medium', 'Lower bound of target and of target + 1.'),
            lc('search-a-2d-matrix', 'Search a 2D Matrix', 'Medium', 'Treat it as one sorted array of m·n.'),
          ],
        },
        {
          id: 'bs-rotated',
          title: 'Rotated sorted arrays',
          minutes: 30,
          summary: 'One half is always sorted. Find out which, then decide where to go.',
          blocks: [
            { t: 'p', text: 'Compare nums[mid] with nums[hi]. If nums[mid] > nums[hi], the minimum is to the right of mid; otherwise it is at mid or to its left. To search for a target, work out which half is sorted, check whether the target lies inside that half, and discard the other.' },
            {
              t: 'code',
              lang: 'python',
              code: `def find_min(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1
        else:
            hi = mid
    return nums[lo]`,
            },
          ],
          practice: [
            lc('find-minimum-in-rotated-sorted-array', 'Find Minimum in Rotated Sorted Array', 'Medium'),
            lc('search-in-rotated-sorted-array', 'Search in Rotated Sorted Array', 'Medium'),
          ],
        },
        {
          id: 'bs-answer',
          title: 'Binary search on the answer',
          minutes: 40,
          summary: 'When checking a candidate answer is easy, search over the answers instead of the array.',
          blocks: [
            { t: 'p', text: 'If you can write feasible(x), "can it be done with x?", and feasibility is monotonic (once feasible, every larger x is feasible), binary search x over its possible range. Total cost is O(log range × cost of feasible).' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Koko eating bananas: smallest speed that finishes in h hours',
              code: `def min_eating_speed(piles, h):
    def feasible(k):
        return sum((p + k - 1) // k for p in piles) <= h
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo`,
            },
            { t: 'tip', tone: 'tip', text: 'Phrases like "minimise the maximum", "smallest capacity", "least days" or "maximise the minimum" usually mean binary search on the answer.' },
          ],
          practice: [
            lc('koko-eating-bananas', 'Koko Eating Bananas', 'Medium'),
            lc('capacity-to-ship-packages-within-d-days', 'Capacity To Ship Packages Within D Days', 'Medium', 'Range is [max(w), sum(w)].'),
            lc('median-of-two-sorted-arrays', 'Median of Two Sorted Arrays', 'Hard', 'Binary search the partition of the shorter array.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'linked-lists',
      title: 'Linked lists',
      goal: 'Rewire pointers safely, and use the fast and slow pointer trick.',
      lessons: [
        {
          id: 'll-pointers',
          title: 'Pointer manipulation',
          minutes: 40,
          summary: 'Reverse, merge and reorder lists with a dummy head and careful pointer order.',
          blocks: [
            { t: 'p', text: 'Most linked-list bugs come from losing a reference. Save next before you overwrite it, and start with a dummy node so the head needs no special case.' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Reverse a list iteratively',
              code: `def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next             # 1. save
        cur.next = prev            # 2. rewire
        prev, cur = cur, nxt       # 3. advance
    return prev`,
            },
            {
              t: 'code',
              lang: 'python',
              caption: 'Merge two sorted lists with a dummy head',
              code: `def merge(a, b):
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next`,
            },
          ],
          practice: [
            lc('reverse-linked-list', 'Reverse Linked List', 'Easy'),
            lc('merge-two-sorted-lists', 'Merge Two Sorted Lists', 'Easy'),
            lc('remove-nth-node-from-end-of-list', 'Remove Nth Node From End of List', 'Medium', 'Move one pointer n ahead, then move both.'),
            lc('reorder-list', 'Reorder List', 'Medium', 'Find the middle, reverse the second half, merge.'),
          ],
        },
        {
          id: 'll-fast-slow',
          title: 'Fast and slow pointers, and LRU cache',
          minutes: 45,
          summary: 'Find middles and cycles in O(1) space, and build the classic LRU cache.',
          blocks: [
            { t: 'p', text: 'Move slow one step and fast two steps. When fast reaches the end, slow is at the middle. If there is a cycle, they meet inside it. Then reset one pointer to the head and move both one step at a time: they meet at the start of the cycle.' },
            {
              t: 'code',
              lang: 'python',
              code: `def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False`,
            },
            { t: 'tip', tone: 'key', title: 'LRU cache', text: 'A hash map from key to node, plus a doubly linked list ordered by recency. get moves the node to the front; put inserts at the front and evicts from the back. Every operation is O(1). It is one of the most asked design questions.' },
          ],
          practice: [
            lc('middle-of-the-linked-list', 'Middle of the Linked List', 'Easy'),
            lc('linked-list-cycle', 'Linked List Cycle', 'Easy'),
            lc('linked-list-cycle-ii', 'Linked List Cycle II', 'Medium'),
            lc('lru-cache', 'LRU Cache', 'Medium', 'Hash map + doubly linked list with sentinels.'),
            lc('merge-k-sorted-lists', 'Merge k Sorted Lists', 'Hard', 'A min-heap of list heads, O(N log k).'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'trees',
      title: 'Trees',
      goal: 'Think recursively: solve for the children, then combine at the parent.',
      lessons: [
        {
          id: 'tree-dfs',
          title: 'Depth-first search and recursion',
          minutes: 45,
          summary: 'Most tree problems take a function that returns something useful from each subtree.',
          blocks: [
            { t: 'p', text: 'Decide what each call returns for its subtree (height, sum, is it balanced), handle the empty tree, and combine the left and right answers. When you need two things (for example, the best path through a node and the best path going up from it), return one and track the other in an outer variable.' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Diameter: return height, track the best path seen',
              code: `def diameter(root):
    best = 0
    def height(node):
        nonlocal best
        if not node:
            return 0
        l, r = height(node.left), height(node.right)
        best = max(best, l + r)    # path through this node
        return 1 + max(l, r)       # what the parent needs
    height(root)
    return best`,
            },
            { t: 'table', head: ['Order', 'Visit', 'Typical use'], rows: [['Pre-order', 'node, left, right', 'copy or serialise a tree'], ['In-order', 'left, node, right', 'BST in sorted order'], ['Post-order', 'left, right, node', 'heights, sizes, deleting']] },
            { t: 'p', text: 'Cost: O(n) time, and O(h) space for the call stack, where h is the height (log n if balanced, n if skewed).' },
          ],
          practice: [
            lc('maximum-depth-of-binary-tree', 'Maximum Depth of Binary Tree', 'Easy'),
            lc('invert-binary-tree', 'Invert Binary Tree', 'Easy'),
            lc('same-tree', 'Same Tree', 'Easy'),
            lc('diameter-of-binary-tree', 'Diameter of Binary Tree', 'Easy'),
            lc('balanced-binary-tree', 'Balanced Binary Tree', 'Easy', 'Return −1 for unbalanced to stop early.'),
            lc('subtree-of-another-tree', 'Subtree of Another Tree', 'Easy'),
            lc('binary-tree-maximum-path-sum', 'Binary Tree Maximum Path Sum', 'Hard', 'Drop negative branches with max(0, …).'),
          ],
        },
        {
          id: 'tree-bfs',
          title: 'Breadth-first search by level',
          minutes: 30,
          summary: 'Process a tree one level at a time with a queue.',
          blocks: [
            {
              t: 'code',
              lang: 'python',
              code: `from collections import deque

def level_order(root):
    if not root:
        return []
    out, q = [], deque([root])
    while q:
        level = []
        for _ in range(len(q)):    # exactly this level
            node = q.popleft()
            level.append(node.val)
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
        out.append(level)
    return out`,
            },
            { t: 'p', text: 'Fixing the level size with len(q) before the inner loop is the key line. Right side view, zigzag order and level averages are all small edits to this template.' },
          ],
          practice: [
            lc('binary-tree-level-order-traversal', 'Binary Tree Level Order Traversal', 'Medium'),
            lc('binary-tree-right-side-view', 'Binary Tree Right Side View', 'Medium', 'Last node of each level.'),
            lc('count-good-nodes-in-binary-tree', 'Count Good Nodes in Binary Tree', 'Medium', 'DFS carrying the max so far.'),
          ],
        },
        {
          id: 'bst',
          title: 'Binary search trees',
          minutes: 40,
          summary: 'Left < node < right, so in-order traversal is sorted and you can search in O(h).',
          blocks: [
            { t: 'p', text: 'Validate a BST by passing down an allowed range (low, high), not by comparing a node only with its children. The k-th smallest is the k-th node of an in-order walk. In a BST, the lowest common ancestor is the first node whose value lies between the two targets.' },
            {
              t: 'code',
              lang: 'python',
              code: `def is_valid_bst(node, low=float('-inf'), high=float('inf')):
    if not node:
        return True
    if not (low < node.val < high):
        return False
    return (is_valid_bst(node.left, low, node.val) and
            is_valid_bst(node.right, node.val, high))`,
            },
          ],
          practice: [
            lc('lowest-common-ancestor-of-a-binary-search-tree', 'Lowest Common Ancestor of a Binary Search Tree', 'Medium'),
            lc('validate-binary-search-tree', 'Validate Binary Search Tree', 'Medium'),
            lc('kth-smallest-element-in-a-bst', 'Kth Smallest Element in a BST', 'Medium'),
            lc('construct-binary-tree-from-preorder-and-inorder-traversal', 'Construct Binary Tree from Preorder and Inorder Traversal', 'Medium', 'Pre-order gives the root; in-order splits left and right.'),
            lc('serialize-and-deserialize-binary-tree', 'Serialize and Deserialize Binary Tree', 'Hard', 'Pre-order with null markers.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'tries-heaps',
      title: 'Tries and heaps',
      goal: 'Prefix search over words, and always knowing the smallest or largest item.',
      lessons: [
        {
          id: 'tries',
          title: 'Tries (prefix trees)',
          minutes: 30,
          summary: 'Store words character by character so prefix lookups cost O(length of word).',
          blocks: [
            {
              t: 'code',
              lang: 'python',
              code: `class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node['$'] = True           # end of a word

    def starts_with(self, prefix):
        node = self.root
        for ch in prefix:
            if ch not in node:
                return False
            node = node[ch]
        return True`,
            },
            { t: 'p', text: 'Use a trie for autocomplete, word games and "search many words at once". Word Search II puts every word in a trie and does a single DFS over the board, instead of one search per word.' },
          ],
          practice: [
            lc('implement-trie-prefix-tree', 'Implement Trie (Prefix Tree)', 'Medium'),
            lc('design-add-and-search-words-data-structure', 'Design Add and Search Words Data Structure', 'Medium', 'DFS over all children on ".".'),
            lc('word-search-ii', 'Word Search II', 'Hard', 'Trie of words + board DFS; prune found words.'),
          ],
        },
        {
          id: 'heaps',
          title: 'Heaps: top-k and two heaps',
          minutes: 40,
          summary: 'A heap gives the min (or max) in O(1) and inserts or removes in O(log n).',
          blocks: [
            { t: 'p', text: 'Python’s heapq is a min-heap; push negated values for a max-heap. For the k largest items, keep a min-heap of size k and pop whenever it grows past k. That is O(n log k), better than sorting when k is small.' },
            {
              t: 'code',
              lang: 'python',
              code: `import heapq

def kth_largest(nums, k):
    heap = []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)    # drop the smallest
    return heap[0]`,
            },
            { t: 'tip', tone: 'key', title: 'Two heaps', text: 'For a running median, keep a max-heap of the lower half and a min-heap of the upper half, with sizes differing by at most one. The median is at the tops.' },
          ],
          practice: [
            lc('last-stone-weight', 'Last Stone Weight', 'Easy'),
            lc('kth-largest-element-in-an-array', 'Kth Largest Element in an Array', 'Medium'),
            lc('k-closest-points-to-origin', 'K Closest Points to Origin', 'Medium'),
            lc('task-scheduler', 'Task Scheduler', 'Medium', 'Max-heap of counts plus a cooldown queue, or a counting formula.'),
            lc('find-median-from-data-stream', 'Find Median from Data Stream', 'Hard', 'Two heaps.'),
            lc('ipo', 'IPO', 'Hard', 'Sort by capital; max-heap of affordable profits.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'backtracking',
      title: 'Backtracking',
      goal: 'Generate every choice systematically, and prune early.',
      lessons: [
        {
          id: 'bt-template',
          title: 'Subsets, permutations, combinations',
          minutes: 45,
          summary: 'One template: choose, explore, un-choose.',
          blocks: [
            { t: 'p', text: 'Backtracking builds a solution one choice at a time. At each step: add a choice, recurse, then undo it. It is exponential by nature, so state the cost (2ⁿ subsets, n! permutations) and prune any branch that cannot lead to an answer.' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Combination sum: reuse allowed, no duplicate combinations',
              code: `def combination_sum(cands, target):
    out, path = [], []
    def go(start, remaining):
        if remaining == 0:
            out.append(path[:])            # copy!
            return
        for i in range(start, len(cands)):
            if cands[i] > remaining:
                continue                   # prune (break if sorted)
            path.append(cands[i])          # choose
            go(i, remaining - cands[i])    # explore (i: reuse allowed)
            path.pop()                     # un-choose
    go(0, target)
    return out`,
            },
            {
              t: 'table',
              head: ['Problem type', 'Loop starts at', 'Recurse with'],
              rows: [
                ['Subsets / combinations', 'start', 'i + 1'],
                ['Combinations, reuse allowed', 'start', 'i'],
                ['Permutations', '0, skipping used items', 'mark used'],
                ['Input has duplicates', 'sort first', 'skip i > start with cands[i] == cands[i − 1]'],
              ],
            },
          ],
          practice: [
            lc('subsets', 'Subsets', 'Medium'),
            lc('combination-sum', 'Combination Sum', 'Medium'),
            lc('permutations', 'Permutations', 'Medium'),
            lc('subsets-ii', 'Subsets II', 'Medium', 'Sort, then skip duplicates at the same depth.'),
            lc('combination-sum-ii', 'Combination Sum II', 'Medium'),
          ],
        },
        {
          id: 'bt-search',
          title: 'Search with constraints',
          minutes: 40,
          summary: 'Grids, partitions and boards: explore, mark, unmark.',
          blocks: [
            { t: 'p', text: 'On a grid, mark the cell as visited before recursing and unmark it after, so other paths can use it again. For N-Queens, keep sets of used columns and diagonals (r − c and r + c) so each check is O(1).' },
            {
              t: 'code',
              lang: 'python',
              code: `def exist(board, word):
    R, C = len(board), len(board[0])
    def go(r, c, i):
        if i == len(word):
            return True
        if not (0 <= r < R and 0 <= c < C) or board[r][c] != word[i]:
            return False
        board[r][c] = '#'                  # mark
        found = any(go(r + dr, c + dc, i + 1)
                    for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)))
        board[r][c] = word[i]              # unmark
        return found
    return any(go(r, c, 0) for r in range(R) for c in range(C))`,
            },
          ],
          practice: [
            lc('letter-combinations-of-a-phone-number', 'Letter Combinations of a Phone Number', 'Medium'),
            lc('word-search', 'Word Search', 'Medium'),
            lc('palindrome-partitioning', 'Palindrome Partitioning', 'Medium'),
            lc('n-queens', 'N-Queens', 'Hard', 'Sets for columns, r − c and r + c.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'graphs',
      title: 'Graphs',
      goal: 'Model the problem as nodes and edges, then pick the right traversal.',
      lessons: [
        {
          id: 'graph-traversal',
          title: 'BFS and DFS on grids and graphs',
          minutes: 50,
          summary: 'Count components, flood-fill regions, and find shortest paths when edges are unweighted.',
          blocks: [
            { t: 'p', text: 'Build an adjacency list (or treat grid neighbours as edges) and keep a visited set. DFS is simplest for "explore everything connected". BFS finds the fewest steps when every edge costs the same. Multi-source BFS starts with every source in the queue (for example, all rotten oranges at once).' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Number of islands',
              code: `def num_islands(grid):
    R, C = len(grid), len(grid[0])
    def sink(r, c):
        if 0 <= r < R and 0 <= c < C and grid[r][c] == '1':
            grid[r][c] = '0'
            sink(r+1, c); sink(r-1, c); sink(r, c+1); sink(r, c-1)
    count = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] == '1':
                count += 1
                sink(r, c)
    return count`,
            },
            { t: 'tip', tone: 'warn', text: 'Mark a node visited when you add it to the BFS queue, not when you pop it. Otherwise it can be queued many times. On large grids, deep recursion can overflow the stack; an explicit stack or BFS avoids it.' },
            { t: 'p', text: 'Cost: O(V + E). For a grid, that is O(rows × cols).' },
          ],
          practice: [
            lc('number-of-islands', 'Number of Islands', 'Medium'),
            lc('max-area-of-island', 'Max Area of Island', 'Medium'),
            lc('clone-graph', 'Clone Graph', 'Medium', 'Map old node → new node.'),
            lc('rotting-oranges', 'Rotting Oranges', 'Medium', 'Multi-source BFS, count levels.'),
            lc('pacific-atlantic-water-flow', 'Pacific Atlantic Water Flow', 'Medium', 'Search uphill from each ocean.'),
            lc('surrounded-regions', 'Surrounded Regions', 'Medium', 'Protect regions touching the border first.'),
          ],
        },
        {
          id: 'topo-sort',
          title: 'Topological sort',
          minutes: 35,
          summary: 'Order tasks that depend on each other, and detect cycles.',
          blocks: [
            { t: 'p', text: 'Kahn’s algorithm: count incoming edges for every node, start with the nodes that have none, and remove them one by one, decreasing their neighbours’ counts. If fewer than n nodes come out, there is a cycle.' },
            {
              t: 'code',
              lang: 'python',
              code: `from collections import deque

def course_order(n, prereqs):
    graph = [[] for _ in range(n)]
    indeg = [0] * n
    for course, pre in prereqs:
        graph[pre].append(course)
        indeg[course] += 1
    q = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in graph[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order if len(order) == n else []   # [] means a cycle`,
            },
          ],
          practice: [
            lc('course-schedule', 'Course Schedule', 'Medium'),
            lc('course-schedule-ii', 'Course Schedule II', 'Medium'),
            lc('find-eventual-safe-states', 'Find Eventual Safe States', 'Medium', 'Topological sort on the reversed graph.'),
          ],
        },
        {
          id: 'union-find',
          title: 'Union-Find (disjoint sets)',
          minutes: 30,
          summary: 'Merge groups and ask "are these connected?" in almost O(1).',
          blocks: [
            {
              t: 'code',
              lang: 'python',
              code: `class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # path halving
            x = self.parent[x]
        return x

    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False                                    # already joined
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a
        self.size[a] += self.size[b]
        return True`,
            },
            { t: 'p', text: 'Use it for counting components as edges arrive, finding the edge that creates a cycle, and Kruskal’s minimum spanning tree.' },
          ],
          practice: [
            lc('number-of-provinces', 'Number of Provinces', 'Medium'),
            lc('redundant-connection', 'Redundant Connection', 'Medium', 'The first union that returns False.'),
            lc('accounts-merge', 'Accounts Merge', 'Medium', 'Union emails; group by root.'),
          ],
        },
        {
          id: 'shortest-paths',
          title: 'Weighted shortest paths and spanning trees',
          minutes: 45,
          summary: 'Dijkstra for non-negative weights; Prim or Kruskal to connect everything cheaply.',
          blocks: [
            { t: 'p', text: 'Dijkstra always expands the closest unfinished node, using a min-heap of (distance, node). Skip stale heap entries whose distance is larger than the best known. It costs O(E log V) and needs non-negative weights.' },
            {
              t: 'code',
              lang: 'python',
              code: `import heapq

def dijkstra(n, edges, src):
    graph = [[] for _ in range(n)]
    for u, v, w in edges:
        graph[u].append((v, w))
    dist = [float('inf')] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue                       # stale entry
        for v, w in graph[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist`,
            },
            { t: 'table', head: ['Situation', 'Algorithm'], rows: [['Unweighted edges', 'BFS'], ['Non-negative weights', 'Dijkstra'], ['Negative weights, or at most k edges', 'Bellman-Ford (k rounds)'], ['Connect all nodes at minimum cost', 'Prim or Kruskal']] },
          ],
          practice: [
            lc('network-delay-time', 'Network Delay Time', 'Medium'),
            lc('path-with-minimum-effort', 'Path With Minimum Effort', 'Medium', 'Dijkstra where cost is the max step.'),
            lc('cheapest-flights-within-k-stops', 'Cheapest Flights Within K Stops', 'Medium', 'Bellman-Ford for k + 1 rounds.'),
            lc('min-cost-to-connect-all-points', 'Min Cost to Connect All Points', 'Medium', 'Prim with a heap.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'dp',
      title: 'Dynamic programming',
      goal: 'Define the state, write the recurrence, then fill a table.',
      lessons: [
        {
          id: 'dp-method',
          title: 'The DP method, and 1-D problems',
          minutes: 55,
          summary: 'DP is recursion plus memory. Four questions get you from problem to code.',
          blocks: [
            {
              t: 'list',
              ordered: true,
              title: 'Four questions',
              items: [
                'State: what does dp[i] mean, in one sentence? ("the most money robbing houses 0..i")',
                'Recurrence: how does dp[i] follow from smaller states? (rob i or skip it: max(dp[i−1], dp[i−2] + nums[i]))',
                'Base cases: the smallest states you know directly.',
                'Order and answer: fill so dependencies come first; say which cell holds the answer.',
              ],
            },
            {
              t: 'code',
              lang: 'python',
              caption: 'Top-down first (memoised recursion), then bottom-up',
              code: `from functools import cache

def coin_change(coins, amount):
    @cache
    def best(a):                   # fewest coins to make a
        if a == 0:
            return 0
        if a < 0:
            return float('inf')
        return 1 + min(best(a - c) for c in coins)
    r = best(amount)
    return -1 if r == float('inf') else r

def coin_change_table(coins, amount):
    dp = [0] + [float('inf')] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return -1 if dp[amount] == float('inf') else dp[amount]`,
            },
            { t: 'tip', tone: 'tip', text: 'In an interview, write the memoised recursion first. It is closest to how you think. Convert it to a table only if asked, or to save stack space. When dp[i] only needs the last one or two values, keep two variables instead of an array.' },
          ],
          practice: [
            lc('climbing-stairs', 'Climbing Stairs', 'Easy'),
            lc('house-robber', 'House Robber', 'Medium'),
            lc('house-robber-ii', 'House Robber II', 'Medium', 'Run House Robber twice: without the first, without the last.'),
            lc('decode-ways', 'Decode Ways', 'Medium'),
            lc('coin-change', 'Coin Change', 'Medium'),
            lc('word-break', 'Word Break', 'Medium', 'dp[i]: can s[:i] be split?'),
            lc('longest-increasing-subsequence', 'Longest Increasing Subsequence', 'Medium', 'O(n²) DP, or O(n log n) with patience sorting.'),
          ],
        },
        {
          id: 'dp-2d',
          title: '2-D DP: grids, strings, knapsack',
          minutes: 55,
          summary: 'Two indices: positions in two strings, a cell in a grid, or an item and a capacity.',
          blocks: [
            {
              t: 'code',
              lang: 'python',
              caption: 'Longest common subsequence',
              code: `def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m - 1, -1, -1):
        for j in range(n - 1, -1, -1):
            if a[i] == b[j]:
                dp[i][j] = 1 + dp[i + 1][j + 1]
            else:
                dp[i][j] = max(dp[i + 1][j], dp[i][j + 1])
    return dp[0][0]`,
            },
            {
              t: 'table',
              head: ['Family', 'State', 'Examples'],
              rows: [
                ['Grid paths', 'dp[r][c] = ways or cost to reach (r, c)', 'Unique Paths'],
                ['Two strings', 'dp[i][j] = answer for a[i:] and b[j:]', 'LCS, Edit Distance'],
                ['0/1 knapsack', 'dp[i][cap] = best using items i.. with capacity cap', 'Partition Equal Subset Sum, Target Sum'],
                ['State machine', 'dp[i][holding?]', 'Stock with cooldown'],
              ],
            },
            { t: 'tip', tone: 'key', text: '0/1 knapsack in one dimension: loop capacity downward, so each item is used at most once. Loop it upward and items can be reused (unbounded knapsack, like Coin Change).' },
          ],
          practice: [
            lc('unique-paths', 'Unique Paths', 'Medium'),
            lc('longest-common-subsequence', 'Longest Common Subsequence', 'Medium'),
            lc('partition-equal-subset-sum', 'Partition Equal Subset Sum', 'Medium', 'Subset sum to total / 2.'),
            lc('target-sum', 'Target Sum', 'Medium'),
            lc('best-time-to-buy-and-sell-stock-with-cooldown', 'Best Time to Buy and Sell Stock with Cooldown', 'Medium', 'States: holding, sold, resting.'),
            lc('edit-distance', 'Edit Distance', 'Medium', 'Insert, delete or replace: min of three neighbours + 1.'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'greedy-intervals',
      title: 'Greedy and intervals',
      goal: 'Make the locally best choice, and be able to say why it is safe.',
      lessons: [
        {
          id: 'greedy',
          title: 'Greedy choices',
          minutes: 35,
          summary: 'When one simple choice at each step is provably never worse, skip the DP.',
          blocks: [
            { t: 'p', text: 'Greedy works when choosing the best-looking option now never blocks a better answer later. Justify it in one sentence (an exchange argument: "swapping in any other choice would not improve the result"). If you cannot, the problem is probably DP.' },
            {
              t: 'code',
              lang: 'python',
              caption: 'Kadane: maximum subarray sum',
              code: `def max_subarray(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)      # extend, or start again here
        best = max(best, cur)
    return best`,
            },
          ],
          practice: [
            lc('maximum-subarray', 'Maximum Subarray', 'Medium'),
            lc('jump-game', 'Jump Game', 'Medium', 'Track the furthest reachable index.'),
            lc('jump-game-ii', 'Jump Game II', 'Medium', 'BFS by ranges of reach.'),
            lc('gas-station', 'Gas Station', 'Medium', 'If the tank goes negative, start after this station.'),
            lc('hand-of-straights', 'Hand of Straights', 'Medium', 'Always start a group at the smallest card.'),
          ],
        },
        {
          id: 'intervals',
          title: 'Intervals',
          minutes: 35,
          summary: 'Sort by start (or end), then sweep once.',
          blocks: [
            {
              t: 'code',
              lang: 'python',
              code: `def merge(intervals):
    intervals.sort(key=lambda x: x[0])
    out = [intervals[0]]
    for s, e in intervals[1:]:
        if s <= out[-1][1]:                 # overlaps the last one
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out`,
            },
            { t: 'tip', tone: 'key', text: 'To keep the most intervals without overlap, or use the fewest arrows, sort by end and greedily take the one that finishes first. For "how many overlap at once", sort all start and end points and sweep with a counter.' },
          ],
          practice: [
            lc('merge-intervals', 'Merge Intervals', 'Medium'),
            lc('insert-interval', 'Insert Interval', 'Medium'),
            lc('non-overlapping-intervals', 'Non-overlapping Intervals', 'Medium', 'Sort by end; count what you must drop.'),
            lc('minimum-number-of-arrows-to-burst-balloons', 'Minimum Number of Arrows to Burst Balloons', 'Medium'),
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'bits-math',
      title: 'Bits and math',
      goal: 'A handful of tricks that turn up often enough to know.',
      lessons: [
        {
          id: 'bits',
          title: 'Bit manipulation essentials',
          minutes: 30,
          summary: 'XOR cancels pairs, n & (n − 1) drops the lowest set bit, and shifts multiply by two.',
          blocks: [
            {
              t: 'table',
              head: ['Trick', 'What it does'],
              rows: [
                ['a ^ a = 0, a ^ 0 = a', 'XOR of everything leaves the value that appears once'],
                ['n & (n − 1)', 'clears the lowest set bit (count bits, test powers of two)'],
                ['n & −n', 'keeps only the lowest set bit'],
                ['(n >> i) & 1', 'reads bit i'],
                ['1 << k', '2ᵏ; also a bitmask with only bit k set'],
              ],
            },
            {
              t: 'code',
              lang: 'python',
              code: `def count_bits(n):          # 0..n, O(n)
    dp = [0] * (n + 1)
    for i in range(1, n + 1):
        dp[i] = dp[i >> 1] + (i & 1)
    return dp

def my_pow(x, n):            # fast exponentiation, O(log n)
    if n < 0:
        x, n = 1 / x, -n
    result = 1
    while n:
        if n & 1:
            result *= x
        x *= x
        n >>= 1
    return result`,
            },
          ],
          practice: [
            lc('single-number', 'Single Number', 'Easy'),
            lc('number-of-1-bits', 'Number of 1 Bits', 'Easy'),
            lc('counting-bits', 'Counting Bits', 'Easy'),
            lc('missing-number', 'Missing Number', 'Easy', 'XOR indices and values, or use the sum formula.'),
            lc('reverse-bits', 'Reverse Bits', 'Easy'),
            lc('powx-n', 'Pow(x, n)', 'Medium'),
          ],
        },
      ],
    },
  ],
}
