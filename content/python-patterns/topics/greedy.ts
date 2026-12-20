import type { Topic } from '@/lib/learn/types'

import { choice, key, lc, output, p, problem, py, q, table, tip, trace, ul, warn } from '../kit'

// ---------- greedy and intervals ----------

export const greedy: Topic = {
  id: 'greedy',
  title: 'Greedy choices',
  summary: 'When one simple choice at each step is provably never worse, skip the DP.',
  tagline: 'Best now, and never worse later',
  hook: { big: 'O(n)', small: 'one pass, one choice per step: when greedy is safe, it beats DP on time and space.' },
  terms: [
    { term: 'Greedy choice', def: 'The option that looks best right now.' },
    { term: 'Exchange argument', def: 'Showing that swapping any other choice in for the greedy one would not improve the result.' },
    { term: 'Kadane', def: 'Maximum subarray sum: extend the current run or start again.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['dp-method'],
  objectives: [
    'Justify a greedy choice with a one-sentence exchange argument',
    'Run Kadane’s algorithm for the maximum subarray',
    'Track the furthest reach or a running surplus in one pass',
  ],
  concepts: ['greedy'],
  steps: {
    understand: [
      p('Greedy works when choosing the best-looking option now never blocks a better answer later. Justify it in one sentence (an exchange argument: "swapping in any other choice would not improve the result"). If you cannot, the problem is probably DP.'),
      ul(['One pass with a running best (max subarray, furthest reach)', 'Always take the smallest / earliest / cheapest next', 'A small counterexample does not break the simple rule'], 'Spot it when'),
    ],
    logic: [
      warn('Test before trusting', 'Try two or three tiny inputs by hand. Coin change with coins [1, 3, 4] and amount 6 breaks "largest coin first": greedy gives 3 coins, the answer is 2. When a counterexample exists, use DP.'),
      table(['Problem', 'Greedy rule', 'Why it is safe'], [['Maximum subarray', 'drop the run when it goes negative', 'a negative prefix only lowers any later sum'], ['Jump game', 'track the furthest reachable index', 'any index ≤ furthest is reachable'], ['Gas station', 'if the tank goes negative, start after this station', 'no station in that stretch can be a valid start'], ['Hand of straights', 'start each group at the smallest card', 'the smallest card must begin some group']]),
    ],
    java: [
      py('Kadane: maximum subarray sum', String.raw`def max_subarray(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)      # extend, or start again here
        best = max(best, cur)
    return best

print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))`, '6'),
      py('Jump game: furthest reach', String.raw`def can_jump(nums):
    reach = 0
    for i, step in enumerate(nums):
        if i > reach:
            return False           # stuck before i
        reach = max(reach, i + step)
    return True

print(can_jump([2, 3, 1, 1, 4]), can_jump([3, 2, 1, 0, 4]))`, 'True False'),
    ],
    dryrun: [
      trace(['x', 'cur = max(x, cur + x)', 'best'], [['−2', '−2', '−2'], ['1', '1 (start again)', '1'], ['−3', '−2', '1'], ['4', '4 (start again)', '4'], ['−1', '3', '4'], ['2', '5', '5'], ['1', '6', '6'], ['−5', '1', '6'], ['4', '5', '6']], 'Kadane on [−2, 1, −3, 4, −1, 2, 1, −5, 4]'),
      q(choice('gr-dry-1', 'Kadane starts a new run at x when…', ['x is positive', 'cur + x < x, that is, the old run is negative', 'x is the maximum', 'always'], 1, 'A negative running sum can only drag down what follows.', 'greedy')),
    ],
    complexity: [
      table(['Problem', 'Time', 'Space'], [['Maximum subarray', 'O(n)', 'O(1)'], ['Jump game', 'O(n)', 'O(1)'], ['Gas station', 'O(n)', 'O(1)'], ['Hand of straights', 'O(n log n)', 'O(n)']]),
    ],
    practise: [
      q(output('gr-p-1', 'What does this print?', String.raw`gas, cost = [1, 2, 3, 4, 5], [3, 4, 5, 1, 2]
tank, start = 0, 0
for i in range(len(gas)):
    tank += gas[i] - cost[i]
    if tank < 0:
        tank, start = 0, i + 1
print(start)`, '3', 'The tank goes negative at stations 0, 1 and 2; starting at 3 works.', 'greedy')),
      q(choice('gr-p-2', 'You cannot find a one-sentence reason the greedy choice is safe. Most likely…', ['greedy still works', 'the problem needs DP (consider all choices)', 'sort first and it will work', 'use a heap'], 1, 'Greedy needs a proof; otherwise look for a counterexample and use DP.', 'greedy')),
    ],
  },
  mistakes: [
    'Using greedy without checking a small counterexample.',
    'Kadane initialised with 0 (wrong when every number is negative).',
    'Gas station: forgetting to check total gas ≥ total cost.',
    'Confusing "looks best" with "is provably safe".',
  ],
  interview: [
    { q: 'How do you prove a greedy algorithm?', a: 'Exchange argument: take any optimal answer that differs from greedy at the first choice, swap in the greedy choice, and show it is no worse.' },
    { q: 'Jump Game II (fewest jumps)?', a: 'BFS by ranges of reach: the current range is one jump; the furthest reach from it is the next range.' },
  ],
  problems: [
    problem({
      id: 'gr-max-sub', title: 'Best contiguous run', difficulty: 'medium', concepts: ['greedy'],
      statement: 'Return the largest sum of a non-empty contiguous subarray of nums.',
      constraints: ['1 ≤ len(nums) ≤ 10⁵'],
      sig: { name: 'maxSubArray', params: [['nums', 'int[]']], returns: 'int' },
      tests: [
        { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expect: 6, sample: true }, { args: [[1]], expect: 1 }, { args: [[5, 4, -1, 7, 8]], expect: 23 },
        { args: [[-3, -1, -2]], expect: -1, note: 'all negative' }, { args: [[2, -1, 2]], expect: 3 },
      ],
      hints: ['At each element, either extend the previous run or start fresh.', 'Start fresh when the previous run is negative.', 'Keep the best run seen; start from nums[0], not 0.'],
      approaches: [{ title: 'Kadane', idea: 'cur = max(x, cur + x).', code: String.raw`class Solution:
    def maxSubArray(self, nums: List[int]) -> int:
        best = cur = nums[0]
        for x in nums[1:]:
            cur = max(x, cur + x)
            best = max(best, cur)
        return best`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'gr-jump', title: 'Can you reach the end?', difficulty: 'medium', concepts: ['greedy'],
      statement: 'You start at index 0. nums[i] is the longest jump you can make from index i. Return True if you can reach the last index.',
      constraints: ['1 ≤ len(nums) ≤ 10⁴', '0 ≤ nums[i] ≤ 10⁵'],
      sig: { name: 'canJump', params: [['nums', 'int[]']], returns: 'boolean' },
      tests: [
        { args: [[2, 3, 1, 1, 4]], expect: true, sample: true }, { args: [[3, 2, 1, 0, 4]], expect: false }, { args: [[0]], expect: true },
        { args: [[1, 0, 1]], expect: false }, { args: [[2, 0, 0]], expect: true },
      ],
      hints: ['You do not need to know the path, only how far you can get.', 'Track the furthest index reachable so far.', 'If i is beyond that, you are stuck.'],
      approaches: [{ title: 'Furthest reach', idea: 'Every index up to reach is reachable.', code: String.raw`class Solution:
    def canJump(self, nums: List[int]) -> bool:
        reach = 0
        for i, step in enumerate(nums):
            if i > reach:
                return False
            reach = max(reach, i + step)
        return True`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'gr-gas', title: 'Where to start the loop', difficulty: 'medium', concepts: ['greedy'],
      statement: 'Stations sit on a circle. At station i you get gas[i], and driving to station i + 1 uses cost[i]. Starting with an empty tank, return the index where you can start and drive all the way round, or −1. The answer is unique if it exists.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'canCompleteCircuit', params: [['gas', 'int[]'], ['cost', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]], expect: 3, sample: true }, { args: [[2, 3, 4], [3, 4, 3]], expect: -1 },
        { args: [[5], [4]], expect: 0 }, { args: [[3, 1, 1], [1, 2, 2]], expect: 0 }, { args: [[1, 2], [2, 1]], expect: 1 },
      ],
      hints: ['If total gas < total cost, the answer is −1.', 'Drive from a start; if the tank goes negative at i, no station from start to i works.', 'So restart at i + 1 with an empty tank.'],
      approaches: [{ title: 'Reset on negative', idea: 'One pass with a running tank.', code: String.raw`class Solution:
    def canCompleteCircuit(self, gas: List[int], cost: List[int]) -> int:
        if sum(gas) < sum(cost):
            return -1
        tank = start = 0
        for i in range(len(gas)):
            tank += gas[i] - cost[i]
            if tank < 0:
                tank, start = 0, i + 1
        return start`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('gr-a-1', 'An exchange argument shows that…', ['greedy is fast', 'replacing any other choice with the greedy one does not make the answer worse', 'DP is wrong', 'sorting is needed'], 1, 'That is the proof greedy needs.', 'greedy'),
      choice('gr-a-2', 'Kadane on [−3, −1, −2] returns…', ['0', '−1', '−6', '−3'], 1, 'The best non-empty run is the single −1.', 'greedy'),
      output('gr-a-3', 'What does this print?', String.raw`nums = [1, 1, 0, 1]
reach = 0
for i, s in enumerate(nums):
    if i > reach:
        print("stuck at", i); break
    reach = max(reach, i + s)
else:
    print("ok")`, 'stuck at 3', 'Index 2 has 0, so reach stays 2 and index 3 is out of reach.', 'greedy'),
      choice('gr-a-4', 'Coin change with coins [1, 3, 4]: is "largest coin first" safe?', ['Yes', 'No: amount 6 gives 4 + 1 + 1, but 3 + 3 is better', 'Only for even amounts', 'Only if sorted'], 1, 'A counterexample means use DP.', 'greedy'),
    ],
    problems: ['gr-max-sub'],
  },
  takeaways: [
    'Greedy needs a one-sentence proof; otherwise DP.',
    'Kadane: extend or restart, start from nums[0].',
    'Running reach or surplus solves many one-pass problems.',
  ],
  sources: [{ title: 'Kleinberg and Tardos, Algorithm Design, Ch. 4 (greedy algorithms)' }, { title: 'Bentley, Programming Pearls 2nd ed., Column 8 (maximum subarray)' }],
  morePractice: [
    lc('maximum-subarray', 'Maximum Subarray', 'Medium'),
    lc('jump-game', 'Jump Game', 'Medium', 'Track the furthest reachable index.'),
    lc('jump-game-ii', 'Jump Game II', 'Medium', 'BFS by ranges of reach.'),
    lc('gas-station', 'Gas Station', 'Medium', 'If the tank goes negative, start after this station.'),
    lc('hand-of-straights', 'Hand of Straights', 'Medium', 'Always start a group at the smallest card.'),
  ],
}

export const intervals: Topic = {
  id: 'intervals',
  title: 'Intervals',
  summary: 'Sort by start (or end), then sweep once.',
  tagline: 'Sort, then sweep',
  hook: { big: 'O(n log n)', small: 'sort once, then a single pass decides every overlap.' },
  terms: [
    { term: 'Overlap', def: 'Two intervals [a, b] and [c, d] (sorted by start) overlap when c ≤ b.' },
    { term: 'Sweep', def: 'Walk through sorted points in order, keeping a small running state.' },
    { term: 'Event', def: 'A start (+1) or end (−1) point used to count overlaps at once.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['greedy'],
  objectives: [
    'Merge overlapping intervals after sorting by start',
    'Keep the most non-overlapping intervals by sorting by end',
    'Count the most intervals overlapping at once with a sweep',
  ],
  concepts: ['intervals', 'sorting', 'greedy'],
  steps: {
    understand: [
      p('Sort by start (or end), then sweep once. After sorting by start, an interval overlaps the previous group exactly when its start is at most the group’s end.'),
      ul(['Meetings, bookings, ranges, time windows', '"Merge", "overlap", "fewest removals", "rooms needed"', 'Points or arrows that cover ranges'], 'Spot it when'),
    ],
    logic: [
      key('Sort by end to keep the most', 'To keep the most intervals without overlap, or use the fewest arrows, sort by end and greedily take the one that finishes first. For "how many overlap at once", sort all start and end points and sweep with a counter.'),
      table(['Question', 'Sort by', 'Sweep state'], [['Merge overlapping', 'start', 'the last merged interval'], ['Most non-overlapping / fewest removals', 'end', 'the end of the last kept interval'], ['Fewest arrows', 'end', 'the last arrow position'], ['Most at once (rooms)', 'events or start + heap of ends', 'a counter or the heap size']]),
      tip('Touching ends', 'Decide whether [1, 2] and [2, 3] overlap: they do for merging (≤) in the classic problem, but not for meetings (one ends as the next starts). Read the statement.'),
    ],
    java: [
      py('Merge intervals', String.raw`def merge(intervals):
    intervals.sort(key=lambda x: x[0])
    out = [intervals[0]]
    for s, e in intervals[1:]:
        if s <= out[-1][1]:                 # overlaps the last one
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out

print(merge([[1, 3], [8, 10], [2, 6], [15, 18]]))`, '[[1, 6], [8, 10], [15, 18]]'),
      py('Rooms needed: a heap of end times', String.raw`import heapq

def rooms(meetings):
    ends = []
    for s, e in sorted(meetings):
        if ends and ends[0] <= s:
            heapq.heappop(ends)            # a room freed up
        heapq.heappush(ends, e)
    return len(ends)

print(rooms([[0, 30], [5, 10], [15, 20]]), rooms([[1, 5], [5, 10]]))`, '2 1'),
    ],
    dryrun: [
      trace(['Interval (by end)', 'Last kept end', 'Action'], [['[1, 2]', '−∞', 'keep → end 2'], ['[2, 3]', '2', '2 ≥ 2: keep → end 3'], ['[1, 3]', '3', '1 < 3: drop (1 removed)'], ['[3, 4]', '3', 'keep → end 4']], 'Fewest removals: [[1,2],[2,3],[3,4],[1,3]] → 1'),
      q(choice('iv-dry-1', 'Why sort by end, not start, to keep the most intervals?', ['It is faster', 'The interval that ends first leaves the most room for the rest', 'Starts can be equal', 'No reason'], 1, 'Exchange argument: swapping in an earlier-ending interval never hurts.', 'intervals')),
    ],
    complexity: [
      table(['Problem', 'Time', 'Space'], [['Merge', 'O(n log n)', 'O(n) output'], ['Fewest removals', 'O(n log n)', 'O(1) extra'], ['Rooms needed', 'O(n log n)', 'O(n)']]),
    ],
    practise: [
      q(output('iv-p-1', 'What does this print?', String.raw`events = []
for s, e in [[1, 4], [2, 5], [7, 9]]:
    events += [(s, 1), (e, -1)]
cur = best = 0
for _, d in sorted(events):
    cur += d
    best = max(best, cur)
print(best)`, '2', '[1, 4] and [2, 5] overlap; [7, 9] is alone.', 'intervals')),
      q(choice('iv-p-2', 'Sorted by start, the next interval [s, e] overlaps the last merged [a, b] when…', ['s < a', 's ≤ b', 'e ≤ b', 'e ≥ a'], 1, 'It starts before the group ends.', 'intervals')),
    ],
  },
  mistakes: [
    'Forgetting to sort first.',
    'Overwriting the end instead of taking max(end, e) when merging.',
    'Sorting by start when the greedy needs end.',
    'Treating touching ends inconsistently with the statement.',
  ],
  interview: [
    { q: 'Insert an interval into a sorted, non-overlapping list?', a: 'Copy intervals ending before it, merge every one that overlaps into it, then copy the rest: O(n).' },
    { q: 'Fewest arrows to burst balloons?', a: 'Sort by end; shoot at the first end; skip every balloon that starts at or before that point; repeat.' },
  ],
  problems: [
    problem({
      id: 'iv-merge', title: 'Merge the overlaps', difficulty: 'medium', concepts: ['intervals', 'sorting'],
      statement: 'Merge all overlapping intervals and return the result sorted by start. Intervals that touch (one ends where the next starts) also merge.',
      constraints: ['1 ≤ len(intervals) ≤ 10⁴'],
      sig: { name: 'merge', params: [['intervals', 'int[][]']], returns: 'int[][]' },
      tests: [
        { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expect: [[1, 6], [8, 10], [15, 18]], sample: true },
        { args: [[[1, 4], [4, 5]]], expect: [[1, 5]] }, { args: [[[1, 4]]], expect: [[1, 4]] },
        { args: [[[1, 4], [0, 4]]], expect: [[0, 4]], note: 'unsorted input' }, { args: [[[1, 4], [2, 3]]], expect: [[1, 4]], note: 'one inside another' },
      ],
      hints: ['Sort by start.', 'Compare each interval with the last merged one.', 'If it overlaps, extend the end to the larger of the two; otherwise start a new group.'],
      approaches: [{ title: 'Sort and sweep', idea: 'Extend or append.', code: String.raw`class Solution:
    def merge(self, intervals: List[List[int]]) -> List[List[int]]:
        intervals.sort(key=lambda x: x[0])
        out = [intervals[0][:]]
        for s, e in intervals[1:]:
            if s <= out[-1][1]:
                out[-1][1] = max(out[-1][1], e)
            else:
                out.append([s, e])
        return out`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'iv-erase', title: 'Fewest to remove', difficulty: 'medium', concepts: ['intervals', 'greedy'],
      statement: 'Return the fewest intervals to remove so that the rest do not overlap. Intervals that only touch ([1, 2] and [2, 3]) do not overlap.',
      constraints: ['1 ≤ len(intervals) ≤ 10⁵'],
      sig: { name: 'eraseOverlapIntervals', params: [['intervals', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 2], [2, 3], [3, 4], [1, 3]]], expect: 1, sample: true }, { args: [[[1, 2], [1, 2], [1, 2]]], expect: 2 },
        { args: [[[1, 2], [2, 3]]], expect: 0 }, { args: [[[0, 10]]], expect: 0 }, { args: [[[1, 100], [11, 22], [1, 11], [2, 12]]], expect: 2 },
      ],
      hints: ['Keep as many as possible; removals = n − kept.', 'Sort by end; keep the interval that finishes first.', 'Keep the next one only if it starts at or after the last kept end.'],
      approaches: [{ title: 'Sort by end', idea: 'Earliest finish leaves the most room.', code: String.raw`class Solution:
    def eraseOverlapIntervals(self, intervals: List[List[int]]) -> int:
        intervals.sort(key=lambda x: x[1])
        kept, end = 0, float("-inf")
        for s, e in intervals:
            if s >= end:
                kept += 1
                end = e
        return len(intervals) - kept`, time: 'O(n log n)', space: 'O(1)' }],
      expected: { time: 'O(n log n)', space: 'O(1)' },
    }),
    problem({
      id: 'iv-rooms', title: 'Rooms for every meeting', difficulty: 'medium', concepts: ['intervals', 'heap'],
      statement: 'meetings[i] = [start, end]. Return the fewest rooms needed so that no two meetings in the same room overlap. A meeting may start in a room at the moment another ends there.',
      constraints: ['1 ≤ len(meetings) ≤ 10⁴'],
      sig: { name: 'minMeetingRooms', params: [['meetings', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[0, 30], [5, 10], [15, 20]]], expect: 2, sample: true }, { args: [[[7, 10], [2, 4]]], expect: 1 }, { args: [[[1, 5]]], expect: 1 },
        { args: [[[1, 5], [5, 10]]], expect: 1, note: 'back to back' }, { args: [[[1, 10], [2, 9], [3, 8]]], expect: 3 },
      ],
      hints: ['This is the most meetings happening at once.', 'Sort by start; keep a min-heap of end times of rooms in use.', 'If the earliest end ≤ this start, reuse that room (pop) before pushing.'],
      approaches: [{ title: 'Heap of end times', idea: 'The heap size is the rooms in use.', code: String.raw`class Solution:
    def minMeetingRooms(self, meetings: List[List[int]]) -> int:
        ends = []
        for s, e in sorted(meetings):
            if ends and ends[0] <= s:
                heapq.heappop(ends)
            heapq.heappush(ends, e)
        return len(ends)`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('iv-a-1', 'To merge intervals, first sort by…', ['end', 'start', 'length', 'nothing'], 1, 'Then each one either joins the last group or starts a new one.', 'intervals'),
      choice('iv-a-2', 'To keep the most non-overlapping intervals, sort by…', ['start', 'end', 'length', 'random'], 1, 'Take whatever finishes first.', 'intervals'),
      output('iv-a-3', 'What does this print?', String.raw`out = [[1, 5]]
for s, e in [[2, 3], [4, 8], [9, 9]]:
    if s <= out[-1][1]:
        out[-1][1] = max(out[-1][1], e)
    else:
        out.append([s, e])
print(out)`, '[[1, 8], [9, 9]]', '[2, 3] is inside, [4, 8] extends to 8, [9, 9] starts a new group.', 'intervals'),
      choice('iv-a-4', 'Rooms needed equals…', ['the number of meetings', 'the most meetings overlapping at any moment', 'the longest meeting', 'meetings / 2'], 1, 'A sweep or a heap of end times finds that peak.', 'intervals'),
    ],
    problems: ['iv-merge'],
  },
  takeaways: [
    'Sort first: by start to merge, by end to keep the most.',
    'Merging: extend with max(end, e).',
    'Peak overlap: events sweep or a heap of end times.',
  ],
  sources: [{ title: 'Kleinberg and Tardos, Algorithm Design, §4.1 (interval scheduling)' }],
  morePractice: [
    lc('merge-intervals', 'Merge Intervals', 'Medium'),
    lc('insert-interval', 'Insert Interval', 'Medium'),
    lc('non-overlapping-intervals', 'Non-overlapping Intervals', 'Medium', 'Sort by end; count what you must drop.'),
    lc('minimum-number-of-arrows-to-burst-balloons', 'Minimum Number of Arrows to Burst Balloons', 'Medium'),
  ],
}

// ---------- bits and math ----------

export const bits: Topic = {
  id: 'bits',
  title: 'Bit manipulation essentials',
  summary: 'XOR cancels pairs, n & (n − 1) drops the lowest set bit, and shifts multiply by two.',
  tagline: 'A handful of tricks worth knowing',
  hook: { big: 'O(log n)', small: 'fast exponentiation: square the base and halve the exponent each step.' },
  terms: [
    { term: 'XOR (^)', def: '1 where the bits differ: a ^ a = 0, a ^ 0 = a.' },
    { term: 'Set bit', def: 'A bit that is 1.' },
    { term: 'Bitmask', def: 'An integer whose bits stand for a set of flags or chosen items.' },
  ],
  minutes: 30,
  difficulty: 'easy',
  prerequisites: ['big-o'],
  objectives: [
    'Use XOR to cancel pairs and find the value that appears once',
    'Clear, read and count bits with n & (n − 1), shifts and masks',
    'Compute xⁿ in O(log n) with fast exponentiation',
  ],
  concepts: ['bits', 'math'],
  steps: {
    understand: [
      p('XOR cancels pairs, n & (n − 1) drops the lowest set bit, and shifts multiply by two. These few tricks turn up often enough to know.'),
      table(['Trick', 'What it does'], [['a ^ a = 0, a ^ 0 = a', 'XOR of everything leaves the value that appears once'], ['n & (n − 1)', 'clears the lowest set bit (count bits, test powers of two)'], ['n & −n', 'keeps only the lowest set bit'], ['(n >> i) & 1', 'reads bit i'], ['1 << k', '2ᵏ; also a bitmask with only bit k set']]),
    ],
    logic: [
      tip('Python integers', 'Python ints never overflow and negative numbers behave as if they had infinitely many leading 1 bits. For "32-bit" problems, mask with & 0xFFFFFFFF. bin(n).count("1") or n.bit_count() (Python 3.10+) counts set bits.'),
      ul(['"Appears once, every other twice"', 'Powers of two, counting 1 bits', 'Subsets of ≤ 20 items as masks', 'xⁿ or aⁿ mod m for huge n'], 'Spot it when'),
    ],
    java: [
      py('Counting bits and fast power', String.raw`def count_bits(n):          # 0..n, O(n)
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
    return result

print(count_bits(5), my_pow(2, 10), my_pow(2, -2))`, '[0, 1, 1, 2, 1, 2] 1024 0.25'),
      py('The tricks, side by side', String.raw`n = 12                        # 0b1100
print(bin(n), bin(n & (n - 1)), bin(n & -n), (n >> 2) & 1)
print(16 & 15 == 0, 12 & 11 == 0)   # power-of-two test
x = 0
for v in [4, 1, 2, 1, 2]:
    x ^= v
print(x)`, '0b1100 0b1000 0b100 1\nTrue False\n4'),
    ],
    dryrun: [
      trace(['n (binary)', 'n & 1 → multiply?', 'result', 'x'], [['1010 (10)', '0', '1', '2 → 4'], ['101 (5)', '1', '4', '4 → 16'], ['10 (2)', '0', '4', '16 → 256'], ['1 (1)', '1', '1024', '256 → 65536'], ['0', 'stop', '1024', '–']], 'my_pow(2, 10)'),
      q(choice('bi-dry-1', 'Why does fast power take O(log n) steps?', ['It multiplies n times', 'Each step halves n (n >>= 1)', 'It uses a table', 'Python is fast'], 1, 'One step per binary digit of n.', 'bits')),
    ],
    complexity: [
      table(['Task', 'Cost'], [['XOR of n values', 'O(n), O(1) space'], ['Count set bits with n & (n − 1)', 'O(number of 1 bits)'], ['count_bits(0..n)', 'O(n)'], ['Fast power', 'O(log n)']]),
    ],
    practise: [
      q(output('bi-p-1', 'What does this print?', String.raw`n, count = 29, 0          # 0b11101
while n:
    n &= n - 1
    count += 1
print(count)`, '4', 'Each step clears one set bit; 29 has four.', 'bits')),
      q(choice('bi-p-2', 'n > 0 is a power of two exactly when…', ['n % 2 == 0', 'n & (n − 1) == 0', 'n ^ 1 == 0', 'n >> 1 == 0'], 1, 'A power of two has a single set bit; clearing it leaves 0.', 'bits')),
    ],
  },
  mistakes: [
    'Forgetting operator precedence: n & 1 == 0 parses as n & (1 == 0); add parentheses.',
    'Assuming 32-bit overflow in Python (mask with 0xFFFFFFFF when a problem expects it).',
    'Fast power without handling negative exponents.',
    'Using XOR tricks when values can appear three times.',
  ],
  interview: [
    { q: 'Find the one number that appears once when all others appear twice, in O(1) space.', a: 'XOR everything: pairs cancel to 0 and the single value remains.' },
    { q: 'Why does dp[i] = dp[i >> 1] + (i & 1) count bits?', a: 'i >> 1 is i without its last bit, already computed; add 1 if the last bit was set.' },
  ],
  problems: [
    problem({
      id: 'bi-single', title: 'The unpaired value', difficulty: 'easy', concepts: ['bits'],
      statement: 'Every value in nums appears exactly twice except one, which appears once. Return that one, using O(1) extra space.',
      constraints: ['1 ≤ len(nums) ≤ 3 · 10⁴', 'len(nums) is odd'],
      sig: { name: 'singleNumber', params: [['nums', 'int[]']], returns: 'int' },
      tests: [
        { args: [[2, 2, 1]], expect: 1, sample: true }, { args: [[4, 1, 2, 1, 2]], expect: 4 }, { args: [[1]], expect: 1 },
        { args: [[-1, -1, -2]], expect: -2 }, { args: [[0, 7, 7]], expect: 0 },
      ],
      hints: ['A set works but uses O(n) space.', 'a ^ a = 0 and a ^ 0 = a; XOR is order-independent.', 'XOR all the values together.'],
      approaches: [{ title: 'XOR everything', idea: 'Pairs cancel.', code: String.raw`class Solution:
    def singleNumber(self, nums: List[int]) -> int:
        x = 0
        for v in nums:
            x ^= v
        return x`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'bi-count', title: 'Ones in every number', difficulty: 'easy', concepts: ['bits', 'dynamic-programming'],
      statement: 'Return a list ans of length n + 1 where ans[i] is the number of 1 bits in the binary form of i.',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'countBits', params: [['n', 'int']], returns: 'int[]' },
      tests: [
        { args: [5], expect: [0, 1, 1, 2, 1, 2], sample: true }, { args: [2], expect: [0, 1, 1] }, { args: [0], expect: [0] },
        { args: [1], expect: [0, 1] }, { args: [8], expect: [0, 1, 1, 2, 1, 2, 2, 3, 1] },
      ],
      hints: ['Counting each number separately is O(n log n); aim for O(n).', 'i >> 1 drops the last bit of i, and it is smaller than i.', 'ans[i] = ans[i >> 1] + (i & 1).'],
      approaches: [{ title: 'Reuse the shifted value', idea: 'DP on i >> 1.', code: String.raw`class Solution:
    def countBits(self, n: int) -> List[int]:
        ans = [0] * (n + 1)
        for i in range(1, n + 1):
            ans[i] = ans[i >> 1] + (i & 1)
        return ans`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'bi-pow', title: 'Power in log time', difficulty: 'medium', concepts: ['bits', 'math'],
      statement: 'Return x raised to the power n (n may be negative). Do not use ** or pow.',
      constraints: ['−100 < x < 100', '−2³¹ ≤ n ≤ 2³¹ − 1'],
      sig: { name: 'myPow', params: [['x', 'double'], ['n', 'int']], returns: 'double' },
      compare: 'float',
      tests: [
        { args: [2.0, 10], expect: 1024.0, sample: true }, { args: [2.1, 3], expect: 9.261 }, { args: [2.0, -2], expect: 0.25 },
        { args: [1.0, 2147483647], expect: 1.0, note: 'n is huge' }, { args: [0.5, 4], expect: 0.0625 },
      ],
      hints: ['Multiplying n times is too slow for n near 2³¹.', 'xⁿ = (x²)^(n/2), times x when n is odd.', 'For negative n, use 1 / x and −n.'],
      approaches: [{ title: 'Square and halve', idea: 'One step per bit of n.', code: String.raw`class Solution:
    def myPow(self, x: float, n: int) -> float:
        if n < 0:
            x, n = 1 / x, -n
        result = 1.0
        while n:
            if n & 1:
                result *= x
            x *= x
            n >>= 1
        return result`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bi-a-1', 'n & (n − 1)…', ['doubles n', 'clears the lowest set bit', 'keeps the lowest set bit', 'flips every bit'], 1, 'Subtracting 1 flips the lowest 1 and the zeros below it.', 'bits'),
      choice('bi-a-2', 'XOR of [5, 3, 5] is…', ['5', '3', '0', '13'], 1, 'The two 5s cancel.', 'bits'),
      output('bi-a-3', 'What does this print?', String.raw`print(1 << 4, 40 >> 3, 6 & 3, 6 | 3, 6 ^ 3)`, '16 5 2 7 5', '1·2⁴ = 16; 40 // 8 = 5; 110 & 011 = 010; 110 | 011 = 111; 110 ^ 011 = 101.', 'bits'),
      choice('bi-a-4', 'Fast exponentiation computes xⁿ in…', ['O(n)', 'O(log n) multiplications', 'O(1)', 'O(√n)'], 1, 'It squares x and halves n each step.', 'bits'),
    ],
    problems: ['bi-single'],
  },
  takeaways: [
    'XOR cancels pairs; n & (n − 1) clears the lowest 1.',
    'ans[i] = ans[i >> 1] + (i & 1) counts bits for 0..n.',
    'Fast power: square and halve, O(log n).',
  ],
  sources: [{ title: 'Warren, Hacker’s Delight 2nd ed. (Addison-Wesley, 2012), Ch. 2 and 5' }, { title: 'Python docs: int.bit_count', url: 'https://docs.python.org/3/library/stdtypes.html#int.bit_count' }],
  morePractice: [
    lc('single-number', 'Single Number', 'Easy'),
    lc('number-of-1-bits', 'Number of 1 Bits', 'Easy'),
    lc('counting-bits', 'Counting Bits', 'Easy'),
    lc('missing-number', 'Missing Number', 'Easy', 'XOR indices and values, or use the sum formula.'),
    lc('reverse-bits', 'Reverse Bits', 'Easy'),
    lc('powx-n', 'Pow(x, n)', 'Medium'),
  ],
}

export const GREEDY_INTERVALS = [greedy, intervals]
export const BITS = [bits]
