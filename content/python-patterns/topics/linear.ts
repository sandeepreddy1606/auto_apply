import type { Topic } from '@/lib/learn/types'

import { choice, key, lc, multi, output, p, problem, py, q, table, tip, trace, ul, warn } from '../kit'

// ---------------------------------------------------------------- stacks

export const stackBasics: Topic = {
  id: 'stack-basics',
  title: 'Stack fundamentals',
  summary: 'Last in, first out: matching brackets, evaluating expressions, undo.',
  tagline: 'Finish the most recent thing first',
  hook: { big: 'LIFO', small: 'last in, first out. A Python list is a stack: append and pop at the end are O(1).' },
  terms: [
    { term: 'push / pop', def: 'list.append(x) / list.pop(): add and remove at the top.' },
    { term: 'top', def: 'stack[-1]: the most recent item, without removing it.' },
    { term: 'RPN', def: 'Reverse Polish notation: operators come after their operands, "3 4 +".' },
  ],
  minutes: 30,
  difficulty: 'easy',
  prerequisites: ['hashing'],
  objectives: [
    'Recognise problems where the most recent unfinished item must be finished first',
    'Match brackets and evaluate postfix expressions with a stack',
    'Design a stack with O(1) minimum',
  ],
  concepts: ['stack'],
  steps: {
    understand: [
      p('A stack fits whenever the most recent unfinished thing must be finished first: an open bracket waiting for its close, an operand waiting for its operator, a function call waiting to return.'),
      ul(['Nested structure: brackets, tags, folders', 'Undo, back buttons, "the last thing I did"', 'Evaluating expressions', 'Replacing recursion with a loop'], 'Spot it when'),
    ],
    logic: [
      ul(['An opening item: push it.', 'A closing item: it must match the top; pop it.', 'At the end, the stack must be empty.'], 'Matching pairs'),
      p('Min Stack is a design favourite: push (value, min so far) pairs so getMin is O(1).'),
    ],
    java: [
      py('Valid parentheses', String.raw`def is_valid(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack

print(is_valid("([]{})"), is_valid("(]"), is_valid("(("))`, 'True False False'),
      py('Min stack: each entry remembers the minimum so far', String.raw`class MinStack:
    def __init__(self):
        self.items = []            # (value, min so far)

    def push(self, x):
        low = min(x, self.items[-1][1]) if self.items else x
        self.items.append((x, low))

    def pop(self):
        self.items.pop()

    def top(self):
        return self.items[-1][0]

    def get_min(self):
        return self.items[-1][1]

s = MinStack()
for x in (5, 3, 7):
    s.push(x)
print(s.get_min(), s.top())
s.pop(); s.pop()
print(s.get_min())`, '3 7\n5'),
    ],
    dryrun: [
      trace(['ch', 'Action', 'Stack after'], [['(', 'push', '['], ['[', 'push', '( ['], [']', 'top is [: pop', '('], ['{', 'push', '( {'], ['}', 'top is {: pop', '('], [')', 'top is (: pop', 'empty → valid']], 'is_valid("([]{})")'),
      q(choice('sb-dry-1', 'is_valid("(()") ends with one "(" on the stack. It returns…', ['True', 'False', 'an error', 'None'], 1, 'An unclosed opener remains: return not stack is False.', 'stack')),
    ],
    complexity: [
      table(['Operation', 'Python', 'Cost'], [['push', 'stack.append(x)', 'O(1) amortised'], ['pop', 'stack.pop()', 'O(1)'], ['top', 'stack[-1]', 'O(1)'], ['pop from the front', 'stack.pop(0)', 'O(n): use deque for queues']]),
      warn('Division in RPN', 'Python’s // floors toward −∞: -7 // 2 is −4. Problems that ask for truncation toward zero need int(a / b).'),
    ],
    practise: [
      q(output('sb-p-1', 'What does this print?', String.raw`stack = []
for tok in "3 4 + 2 *".split():
    if tok in "+-*":
        b, a = stack.pop(), stack.pop()
        stack.append(a + b if tok == "+" else a - b if tok == "-" else a * b)
    else:
        stack.append(int(tok))
print(stack)`, '[14]', '(3 + 4) × 2 = 14.', 'stack')),
      q(output('sb-p-2', 'What does this print?', String.raw`print(-7 // 2, int(-7 / 2))`, '-4 -3', '// floors toward −∞; int() truncates toward zero.', 'stack')),
    ],
  },
  mistakes: [
    'Popping from an empty stack (check first).',
    'Forgetting the stack must be empty at the end.',
    'Getting operand order wrong for − and ÷ in RPN (pop b, then a).',
    'Using // when truncation toward zero is required.',
  ],
  interview: [
    { q: 'Design a stack with O(1) getMin.', a: 'Store (value, min so far) with each entry, or keep a second stack of minimums pushed when a new minimum arrives.' },
    { q: 'When do you choose a stack over recursion?', a: 'When depth could exceed Python’s recursion limit (about 1,000 by default), or to make the order of work explicit.' },
  ],
  problems: [
    problem({
      id: 'sb-valid', title: 'Balanced brackets', difficulty: 'easy', concepts: ['stack'],
      statement: 's contains only the characters ()[]{}. Return True if every bracket is closed by the same type, in the right order.',
      constraints: ['1 ≤ len(s) ≤ 10⁴'],
      sig: { name: 'isValid', params: [['s', 'String']], returns: 'boolean' },
      tests: [
        { args: ['()[]{}'], expect: true, sample: true }, { args: ['(]'], expect: false }, { args: ['([)]'], expect: false },
        { args: ['{[]}'], expect: true }, { args: ['('], expect: false }, { args: [']'], expect: false },
      ],
      hints: ['Openers wait for their closers: push them.', 'A closer must match the top of the stack.', 'Empty stack at the end means balanced.'],
      approaches: [{ title: 'Stack of openers', idea: 'Push openers; match closers against the top.', code: String.raw`class Solution:
    def isValid(self, s: str) -> bool:
        pairs = {")": "(", "]": "[", "}": "{"}
        stack = []
        for ch in s:
            if ch in pairs:
                if not stack or stack.pop() != pairs[ch]:
                    return False
            else:
                stack.append(ch)
        return not stack`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'sb-rpn', title: 'Evaluate postfix', difficulty: 'medium', concepts: ['stack'],
      statement: 'tokens is an expression in reverse Polish notation using + − * / and integers. Division truncates toward zero. Return its value.',
      constraints: ['1 ≤ len(tokens) ≤ 10⁴', 'the expression is valid; no division by zero'],
      sig: { name: 'evalRPN', params: [['tokens', 'String[]']], returns: 'int' },
      tests: [
        { args: [['2', '1', '+', '3', '*']], expect: 9, sample: true }, { args: [['4', '13', '5', '/', '+']], expect: 6 },
        { args: [['10', '6', '9', '3', '+', '-11', '*', '/', '*', '17', '+', '5', '+']], expect: 22 },
        { args: [['7', '-2', '/']], expect: -3, note: 'truncate toward zero' }, { args: [['42']], expect: 42 },
      ],
      hints: ['Numbers wait on a stack for their operator.', 'On an operator: pop b, then a; push a op b.', 'For division use int(a / b), not a // b.'],
      approaches: [{ title: 'Operand stack', idea: 'Pop two, apply, push.', code: String.raw`class Solution:
    def evalRPN(self, tokens: List[str]) -> int:
        stack = []
        for t in tokens:
            if t in ("+", "-", "*", "/"):
                b = stack.pop()
                a = stack.pop()
                if t == "+":
                    stack.append(a + b)
                elif t == "-":
                    stack.append(a - b)
                elif t == "*":
                    stack.append(a * b)
                else:
                    stack.append(int(a / b))
            else:
                stack.append(int(t))
        return stack[0]`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'sb-min-stack', title: 'Stack with a minimum', difficulty: 'medium', concepts: ['stack', 'design'],
      statement: [
        p('Simulate a stack that also reports its minimum in O(1). ops is a list of commands: "push x", "pop", "top" and "min". Return the answers to every "top" and "min", in order. Commands are always valid (no pop or top on an empty stack).'),
      ],
      constraints: ['1 ≤ len(ops) ≤ 3·10⁴', '−2³¹ ≤ x < 2³¹'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'List<Integer>' },
      tests: [
        { args: [['push -2', 'push 0', 'push -3', 'min', 'pop', 'top', 'min']], expect: [-3, 0, -2], sample: true },
        { args: [['push 1', 'min', 'top']], expect: [1, 1] }, { args: [['push 2', 'push 2', 'pop', 'min']], expect: [2] },
        { args: [['push 5', 'push 3', 'push 4', 'min', 'pop', 'pop', 'min']], expect: [3, 5] },
        { args: [['push 0', 'push 1', 'push 0', 'min', 'pop', 'min']], expect: [0, 0] },
      ],
      hints: ['A second value per entry: the minimum at the time it was pushed.', 'Push (x, min(x, current min)).', 'min is the top entry’s stored minimum.'],
      approaches: [{ title: 'Pairs of (value, min so far)', idea: 'Every entry remembers the minimum below it.', code: String.raw`class Solution:
    def run(self, ops: List[str]) -> List[int]:
        items = []
        out = []
        for op in ops:
            parts = op.split()
            if parts[0] == "push":
                x = int(parts[1])
                low = min(x, items[-1][1]) if items else x
                items.append((x, low))
            elif parts[0] == "pop":
                items.pop()
            elif parts[0] == "top":
                out.append(items[-1][0])
            else:
                out.append(items[-1][1])
        return out`, time: 'O(1) per op', space: 'O(n)' }],
      expected: { time: 'O(1) per op', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sb-a-1', 'Which problem fits a stack best?', ['Shortest path in a grid', 'Checking that HTML tags are properly nested', 'Finding the k largest items', 'Counting word frequencies'], 1, 'Nesting is last-opened, first-closed.', 'stack'),
      choice('sb-a-2', 'stack.pop(0) on a Python list costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'Every remaining element shifts left. Use collections.deque.', 'stack'),
      output('sb-a-3', 'What does this print?', String.raw`s = []
for x in [3, 1, 4]:
    s.append(x)
s.pop()
s.append(5)
print(s[-1], len(s))`, '5 3', 'After pushes [3, 1, 4], pop → [3, 1], push 5 → [3, 1, 5].', 'stack'),
      choice('sb-a-4', 'For "a b −" in RPN, which is the result?', ['b − a', 'a − b', 'a + b', '−a − b'], 1, 'Pop b first, then a; compute a − b.', 'stack'),
    ],
    problems: ['sb-valid'],
  },
  takeaways: [
    'Most recent unfinished thing first → stack.',
    'A Python list is a stack: append, pop, [-1].',
    'Min stack: store the running minimum with each entry.',
  ],
  sources: [{ title: 'Python docs: using lists as stacks', url: 'https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks' }],
  morePractice: [
    lc('valid-parentheses', 'Valid Parentheses', 'Easy'),
    lc('min-stack', 'Min Stack', 'Medium', 'Store the running minimum with each item.'),
    lc('evaluate-reverse-polish-notation', 'Evaluate Reverse Polish Notation', 'Medium', 'Careful: division truncates toward zero.'),
    lc('generate-parentheses', 'Generate Parentheses', 'Medium', 'Backtracking with open and close counts.'),
  ],
}

export const monotonicStack: Topic = {
  id: 'monotonic-stack',
  title: 'Monotonic stack',
  summary: 'Find the next greater or smaller element for every index in O(n).',
  tagline: 'The new value answers everything it pops',
  hook: { big: '2n', small: 'pushes and pops at most: each index enters the stack once and leaves once.' },
  terms: [
    { term: 'Monotonic stack', def: 'A stack whose values stay in decreasing (or increasing) order.' },
    { term: 'Next greater element', def: 'The first value to the right that is bigger.' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['stack-basics'],
  objectives: [
    'Find the next greater or smaller element for every index in O(n)',
    'Choose a decreasing or increasing stack',
    'Use popped elements’ boundaries for histogram-style problems',
  ],
  concepts: ['monotonic-stack'],
  steps: {
    understand: [
      p('Keep indices on a stack with values in decreasing order. When a bigger value arrives, it is the "next greater" for everything it pops. Each index is pushed and popped once.'),
      ul(['"Next greater / smaller element", "days until warmer"', 'For each bar, how far can it extend left and right?', 'Stock span, visible people in a queue'], 'Spot it when'),
    ],
    logic: [
      key('Which direction?', 'Decreasing stack → next greater element. Increasing stack → next smaller element. Largest Rectangle in Histogram uses an increasing stack: when a bar is popped, the current index is its right boundary and the new top is its left.'),
      ul(['While the new value beats the value at the top index: pop that index and record its answer.', 'Push the new index.', 'Indices left at the end have no answer (use the default, like 0 or −1).'], 'The loop'),
    ],
    java: [
      py('Daily temperatures: days until a warmer day', String.raw`def daily_temperatures(t):
    ans = [0] * len(t)
    stack = []                     # indices, temperatures decreasing
    for i, x in enumerate(t):
        while stack and t[stack[-1]] < x:
            j = stack.pop()
            ans[j] = i - j
        stack.append(i)
    return ans

print(daily_temperatures([73, 74, 75, 71, 69, 72, 76, 73]))`, '[1, 1, 4, 2, 1, 1, 0, 0]'),
      py('Largest rectangle in a histogram', String.raw`def largest_rectangle(heights):
    stack = []                     # indices, heights increasing
    best = 0
    for i, h in enumerate(heights + [0]):   # a final 0 pops everything
        while stack and heights[stack[-1]] >= h:
            top = stack.pop()
            left = stack[-1] if stack else -1
            best = max(best, heights[top] * (i - left - 1))
        stack.append(i)
    return best

print(largest_rectangle([2, 1, 5, 6, 2, 3]), largest_rectangle([2, 4]))`, '10 4'),
    ],
    dryrun: [
      trace(['i', 't[i]', 'Popped (answer)', 'Stack (temps)'], [
        ['0', '73', '–', '[73]'], ['1', '74', '0 (1)', '[74]'], ['2', '75', '1 (1)', '[75]'], ['3', '71', '–', '[75, 71]'],
        ['4', '69', '–', '[75, 71, 69]'], ['5', '72', '4 (1), 3 (2)', '[75, 72]'], ['6', '76', '5 (1), 2 (4)', '[76]'], ['7', '73', '–', '[76, 73]'],
      ], 'daily_temperatures'),
      q(choice('ms-dry-1', 'Why is this O(n) despite the inner while loop?', ['It is O(n²)', 'Each index is pushed once and popped at most once', 'Temperatures are small', 'Python optimises it'], 1, 'At most n pushes and n pops in total.', 'monotonic-stack')),
    ],
    complexity: [
      table(['Problem', 'Brute force', 'Monotonic stack'], [['Next greater for every index', 'O(n²)', 'O(n)'], ['Largest rectangle in histogram', 'O(n²)', 'O(n)']]),
      tip('Circular arrays', 'For a circular array, loop over indices 0..2n−1 and use i % n, pushing only in the first pass.'),
    ],
    practise: [
      q(choice('ms-p-1', 'To find the next smaller element for each index, keep the stack…', ['decreasing', 'increasing', 'sorted by index descending', 'empty'], 1, 'An increasing stack is popped by a smaller value.', 'monotonic-stack')),
      q(output('ms-p-2', 'What does this print?', String.raw`nums = [2, 1, 2, 4, 3]
ans = [-1] * len(nums)
st = []
for i, x in enumerate(nums):
    while st and nums[st[-1]] < x:
        ans[st.pop()] = x
    st.append(i)
print(ans)`, '[4, 2, 4, -1, -1]', 'Next greater values; 4 and 3 have none.', 'monotonic-stack')),
    ],
  },
  mistakes: [
    'Storing values instead of indices (you need distances or positions).',
    'Using < vs <= inconsistently with duplicates.',
    'Forgetting the sentinel that flushes the stack at the end.',
    'Choosing a decreasing stack for "next smaller".',
  ],
  interview: [
    { q: 'How do you get both left and right boundaries?', a: 'When an index is popped, the current index is its right boundary and the new top is its left boundary.' },
    { q: 'Why does each element get its answer exactly when popped?', a: 'It is popped by the first later value that beats it, which is precisely the next greater (or smaller) element.' },
  ],
  problems: [
    problem({
      id: 'ms-next-greater', title: 'Next greater value', difficulty: 'easy', concepts: ['monotonic-stack'],
      statement: 'For each position, return the first value to its right that is strictly greater, or −1 if there is none.',
      constraints: ['1 ≤ len(nums) ≤ 10⁵'],
      sig: { name: 'nextGreater', params: [['nums', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[2, 1, 2, 4, 3]], expect: [4, 2, 4, -1, -1], sample: true }, { args: [[5]], expect: [-1] },
        { args: [[1, 2, 3]], expect: [2, 3, -1] }, { args: [[3, 2, 1]], expect: [-1, -1, -1] }, { args: [[1, 1, 2]], expect: [2, 2, -1], note: 'strictly greater' },
      ],
      hints: ['Keep indices whose answer is not known yet.', 'Their values are decreasing on the stack.', 'A new value pops every smaller value: it is their answer.'],
      approaches: [{ title: 'Decreasing stack', idea: 'Pop smaller values; the popper is their answer.', code: String.raw`class Solution:
    def nextGreater(self, nums: List[int]) -> List[int]:
        ans = [-1] * len(nums)
        stack = []
        for i, x in enumerate(nums):
            while stack and nums[stack[-1]] < x:
                ans[stack.pop()] = x
            stack.append(i)
        return ans`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'ms-warmer', title: 'Days until warmer', difficulty: 'medium', concepts: ['monotonic-stack'],
      statement: 'temps[i] is the temperature on day i. For each day, return how many days you wait for a strictly warmer day, or 0 if none comes.',
      constraints: ['1 ≤ len(temps) ≤ 10⁵', '30 ≤ temps[i] ≤ 100'],
      sig: { name: 'dailyTemperatures', params: [['temps', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[73, 74, 75, 71, 69, 72, 76, 73]], expect: [1, 1, 4, 2, 1, 1, 0, 0], sample: true }, { args: [[30, 40, 50, 60]], expect: [1, 1, 1, 0] },
        { args: [[30, 60, 90]], expect: [1, 1, 0] }, { args: [[50]], expect: [0] }, { args: [[70, 70, 71]], expect: [2, 1, 0] },
      ],
      hints: ['Next greater element, but store the distance.', 'Keep indices with decreasing temperatures.', 'When popping index j at day i, the answer is i − j.'],
      approaches: [{ title: 'Decreasing stack of indices', idea: 'Distance to the next greater.', code: String.raw`class Solution:
    def dailyTemperatures(self, temps: List[int]) -> List[int]:
        ans = [0] * len(temps)
        stack = []
        for i, x in enumerate(temps):
            while stack and temps[stack[-1]] < x:
                j = stack.pop()
                ans[j] = i - j
            stack.append(i)
        return ans`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'ms-histogram', title: 'Largest rectangle under the bars', difficulty: 'hard', concepts: ['monotonic-stack'],
      statement: 'heights[i] is the height of a bar of width 1. Return the area of the largest rectangle that fits entirely under the bars.',
      constraints: ['1 ≤ len(heights) ≤ 10⁵', '0 ≤ heights[i] ≤ 10⁴'],
      sig: { name: 'largestRectangle', params: [['heights', 'int[]']], returns: 'int' },
      tests: [
        { args: [[2, 1, 5, 6, 2, 3]], expect: 10, sample: true }, { args: [[2, 4]], expect: 4 }, { args: [[1]], expect: 1 },
        { args: [[2, 2, 2, 2]], expect: 8 }, { args: [[6, 2, 5, 4, 5, 1, 6]], expect: 12 }, { args: [[0, 0]], expect: 0 },
      ],
      hints: ['For each bar, the widest rectangle of its height spans to the nearest smaller bar on each side.', 'An increasing stack finds both: the popper is the right boundary, the new top the left.', 'Append a 0 so every bar gets popped.'],
      approaches: [{ title: 'Increasing stack', idea: 'Width from neighbours when a bar is popped.', code: String.raw`class Solution:
    def largestRectangle(self, heights: List[int]) -> int:
        stack = []
        best = 0
        hs = heights + [0]
        for i, h in enumerate(hs):
            while stack and hs[stack[-1]] >= h:
                top = stack.pop()
                left = stack[-1] if stack else -1
                best = max(best, hs[top] * (i - left - 1))
            stack.append(i)
        return best`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ms-a-1', 'A decreasing monotonic stack finds…', ['the next smaller element', 'the next greater element', 'the median', 'duplicates'], 1, 'A greater value pops the smaller ones below it.', 'monotonic-stack'),
      choice('ms-a-2', 'In the histogram problem, when a bar is popped, its right boundary is…', ['the stack top', 'the current index', 'the end of the array', 'index 0'], 1, 'The current bar is the first smaller one to the right.', 'monotonic-stack'),
      output('ms-a-3', 'What does this print?', String.raw`t = [30, 20, 40]
ans, st = [0] * 3, []
for i, x in enumerate(t):
    while st and t[st[-1]] < x:
        j = st.pop()
        ans[j] = i - j
    st.append(i)
print(ans)`, '[2, 1, 0]', 'Day 0 waits 2 days for 40, day 1 waits 1, day 2 never.', 'monotonic-stack'),
      choice('ms-a-4', 'The total running time of a monotonic-stack pass is…', ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'], 1, 'Each index is pushed and popped at most once.', 'monotonic-stack'),
    ],
    problems: ['ms-warmer'],
  },
  takeaways: [
    'Decreasing stack → next greater; increasing → next smaller.',
    'Store indices; answer each one as it is popped.',
    'Popped bar: right boundary = current index, left = new top.',
  ],
  sources: [{ title: 'NeetCode roadmap: stack', url: 'https://neetcode.io/roadmap' }],
  morePractice: [
    lc('next-greater-element-i', 'Next Greater Element I', 'Easy'),
    lc('daily-temperatures', 'Daily Temperatures', 'Medium'),
    lc('car-fleet', 'Car Fleet', 'Medium', 'Sort by position; compare arrival times.'),
    lc('largest-rectangle-in-histogram', 'Largest Rectangle in Histogram', 'Hard', 'Increasing stack; width from neighbours.'),
  ],
}

// ---------------------------------------------------------------- binary search

export const bsBoundaries: Topic = {
  id: 'bs-boundaries',
  title: 'Binary search without off-by-one bugs',
  summary: 'One template that finds the first position where a condition becomes true.',
  tagline: 'false, false, …, true, true: find the first true',
  hook: { big: '30', small: 'steps are enough to search a billion sorted items.' },
  terms: [
    { term: 'ok(i)', def: 'A yes/no question that is false, false, …, then true, true for increasing i.' },
    { term: 'Lower bound', def: 'The first index with nums[i] ≥ target (bisect_left).' },
    { term: 'Half-open range', def: '[lo, hi): lo is included, hi is not.' },
  ],
  minutes: 40,
  difficulty: 'easy',
  prerequisites: ['big-o'],
  objectives: [
    'Write the first-true template from memory',
    'Express lower bound, upper bound and exact search with it',
    'Use Python’s bisect module',
  ],
  concepts: ['binary-search'],
  steps: {
    understand: [
      p('Almost every binary search is "find the first index where ok(i) is true", where ok is false, false, …, true, true. Write that one template and reuse it; most off-by-one bugs come from mixing templates.'),
      ul(['The input is sorted, or sorted after a rotation', '"First / last position", "smallest x such that…"', 'n is up to 10⁹ or more: only log n work is possible'], 'Spot it when'),
    ],
    logic: [
      ul(['If ok(mid) is true, the answer is mid or to its left: hi = mid.', 'If ok(mid) is false, the answer is to its right: lo = mid + 1.', 'The loop ends when lo == hi: that is the first true (or hi if none).'], 'Why the template is safe'),
      table(['Question', 'ok(i)', 'Python'], [['First index ≥ target', 'nums[i] >= target', 'bisect_left(nums, target)'], ['First index > target', 'nums[i] > target', 'bisect_right(nums, target)'], ['Last index ≤ target', 'first index > target, minus 1', 'bisect_right(nums, target) − 1']]),
    ],
    java: [
      py('First index where ok(i) is True (returns hi if none)', String.raw`def first_true(lo, hi, ok):
    # search space is [lo, hi); invariant: answer is in [lo, hi]
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid               # mid might be the answer
        else:
            lo = mid + 1           # answer is to the right
    return lo

nums = [1, 3, 3, 3, 5, 8]
lower = first_true(0, len(nums), lambda i: nums[i] >= 3)
upper = first_true(0, len(nums), lambda i: nums[i] > 3)
print(lower, upper, upper - lower)`, '1 4 3'),
      py('The same with bisect', String.raw`from bisect import bisect_left, bisect_right

nums = [1, 3, 3, 3, 5, 8]
print(bisect_left(nums, 3), bisect_right(nums, 3), bisect_left(nums, 4), bisect_left(nums, 9))`, '1 4 4 6'),
    ],
    dryrun: [
      trace(['lo', 'hi', 'mid', 'nums[mid] ≥ 5?', 'Move'], [['0', '6', '3', '3 ≥ 5 no', 'lo = 4'], ['4', '6', '5', '8 ≥ 5 yes', 'hi = 5'], ['4', '5', '4', '5 ≥ 5 yes', 'hi = 4'], ['4', '4', '–', '–', 'return 4']], 'first_true for nums[i] ≥ 5 in [1, 3, 3, 3, 5, 8]'),
      q(choice('bsb-dry-1', 'Why hi = mid and not hi = mid − 1 when ok(mid) is true?', ['Speed', 'mid itself may be the first true', 'Python rounding', 'It does not matter'], 1, 'Discarding mid could throw away the answer.', 'binary-search')),
    ],
    complexity: [
      table(['n', 'Steps (≈ log₂ n)'], [['1,000', '10'], ['1,000,000', '20'], ['1,000,000,000', '30']]),
      p('Binary search is O(log n) time and O(1) space. The search range must shrink every step; with lo = mid + 1 and hi = mid and a floor midpoint, it always does.'),
    ],
    practise: [
      q(output('bsb-p-1', 'What does this print?', String.raw`from bisect import bisect_left
a = [2, 4, 6, 8]
print(bisect_left(a, 5), bisect_left(a, 8), bisect_left(a, 1))`, '2 3 0', '5 would go before 6 (index 2); 8 is at index 3; 1 goes first.', 'binary-search')),
      q(choice('bsb-p-2', 'A sorted m × n matrix (each row continues the last) can be searched by…', ['scanning each row', 'treating it as one sorted list of m·n and mapping i to (i // n, i % n)', 'a heap', 'sorting it again'], 1, 'One binary search over m·n positions: O(log(m·n)).', 'binary-search')),
    ],
  },
  mistakes: [
    'Mixing templates (lo <= hi with hi = mid) and looping forever.',
    'Forgetting the "not found" case: check that the index is in range and holds the target.',
    'Using a range that does not include the answer "none".',
    'Rewriting bisect when the library would do.',
  ],
  interview: [
    { q: 'How do you find the first and last position of a target?', a: 'Lower bound of target, and lower bound of target + 1 minus 1 (or bisect_right − 1); check the first is in range and equals target.' },
    { q: 'How do you avoid infinite loops?', a: 'Use one template: while lo < hi, mid = (lo + hi) // 2, then hi = mid or lo = mid + 1. The range shrinks every step.' },
  ],
  problems: [
    problem({
      id: 'bsb-search', title: 'Find it in a sorted list', difficulty: 'easy', concepts: ['binary-search'],
      statement: 'nums is sorted in increasing order with distinct values. Return the index of target, or −1 if it is not there. Use O(log n) time.',
      constraints: ['1 ≤ len(nums) ≤ 10⁴'],
      sig: { name: 'search', params: [['nums', 'int[]'], ['target', 'int']], returns: 'int' },
      tests: [
        { args: [[-1, 0, 3, 5, 9, 12], 9], expect: 4, sample: true }, { args: [[-1, 0, 3, 5, 9, 12], 2], expect: -1 },
        { args: [[5], 5], expect: 0 }, { args: [[5], -5], expect: -1 }, { args: [[1, 2, 3, 4, 5, 6, 7, 8], 1], expect: 0 }, { args: [[1, 2, 3], 4], expect: -1 },
      ],
      hints: ['Find the first index with nums[i] ≥ target.', 'Use the first-true template over [0, len(nums)).', 'Check that the index is in range and holds target.'],
      approaches: [{ title: 'Lower bound, then check', idea: 'First index ≥ target, then verify.', code: String.raw`class Solution:
    def search(self, nums: List[int], target: int) -> int:
        lo, hi = 0, len(nums)
        while lo < hi:
            mid = (lo + hi) // 2
            if nums[mid] >= target:
                hi = mid
            else:
                lo = mid + 1
        return lo if lo < len(nums) and nums[lo] == target else -1`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'bsb-range', title: 'First and last position', difficulty: 'medium', concepts: ['binary-search'],
      statement: 'nums is sorted (with repeats). Return [first, last]: the first and last index of target, or [−1, −1] if it does not appear. O(log n).',
      constraints: ['0 ≤ len(nums) ≤ 10⁵'],
      sig: { name: 'searchRange', params: [['nums', 'int[]'], ['target', 'int']], returns: 'int[]' },
      tests: [
        { args: [[5, 7, 7, 8, 8, 10], 8], expect: [3, 4], sample: true }, { args: [[5, 7, 7, 8, 8, 10], 6], expect: [-1, -1] },
        { args: [[], 0], expect: [-1, -1] }, { args: [[2, 2, 2], 2], expect: [0, 2] }, { args: [[1], 1], expect: [0, 0] },
      ],
      hints: ['Two lower bounds.', 'first = lower bound of target; last = lower bound of target + 1, minus 1.', 'If first is out of range or nums[first] ≠ target, return [−1, −1].'],
      approaches: [{ title: 'Two lower bounds', idea: 'bisect_left for target and target + 1.', code: String.raw`class Solution:
    def searchRange(self, nums: List[int], target: int) -> List[int]:
        first = bisect.bisect_left(nums, target)
        if first == len(nums) or nums[first] != target:
            return [-1, -1]
        return [first, bisect.bisect_left(nums, target + 1) - 1]`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'bsb-matrix', title: 'Search a sorted grid', difficulty: 'medium', concepts: ['binary-search'],
      statement: 'Each row of matrix is sorted, and each row starts with a value bigger than the last value of the row above. Return True if target is in the matrix. O(log(m·n)).',
      constraints: ['1 ≤ m, n ≤ 100'],
      sig: { name: 'searchMatrix', params: [['matrix', 'int[][]'], ['target', 'int']], returns: 'boolean' },
      tests: [
        { args: [[[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], 3], expect: true, sample: true },
        { args: [[[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], 13], expect: false },
        { args: [[[1]], 1], expect: true }, { args: [[[1, 3]], 2], expect: false }, { args: [[[1], [3], [5]], 5], expect: true },
      ],
      hints: ['Read the grid row by row: it is one sorted list.', 'Binary search positions 0..m·n − 1.', 'Position i is matrix[i // n][i % n].'],
      approaches: [{ title: 'One virtual sorted list', idea: 'Map a flat index to (row, col).', code: String.raw`class Solution:
    def searchMatrix(self, matrix: List[List[int]], target: int) -> bool:
        m, n = len(matrix), len(matrix[0])
        lo, hi = 0, m * n
        while lo < hi:
            mid = (lo + hi) // 2
            if matrix[mid // n][mid % n] >= target:
                hi = mid
            else:
                lo = mid + 1
        return lo < m * n and matrix[lo // n][lo % n] == target`, time: 'O(log(m·n))', space: 'O(1)' }],
      expected: { time: 'O(log(m·n))', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bsb-a-1', 'Binary search needs ok(i) to be…', ['random', 'false…false then true…true (monotonic)', 'always true', 'sorted descending'], 1, 'Monotonicity is what lets you discard half.', 'binary-search'),
      output('bsb-a-2', 'What does this print?', String.raw`from bisect import bisect_right
print(bisect_right([1, 2, 2, 2, 3], 2))`, '4', 'The first index with a value > 2 is 4.', 'binary-search'),
      choice('bsb-a-3', 'Searching 10⁹ sorted items takes about how many steps?', ['30', '1,000', '10⁶', '10⁹'], 0, 'log₂(10⁹) ≈ 30.', 'binary-search'),
      choice('bsb-a-4', 'With while lo < hi and hi = mid, the midpoint must be…', ['(lo + hi + 1) // 2', '(lo + hi) // 2', 'lo', 'hi'], 1, 'The floor midpoint keeps mid < hi so the range always shrinks.', 'binary-search'),
    ],
    problems: ['bsb-search'],
  },
  takeaways: [
    'One template: first index where ok(i) is true.',
    'Lower bound = bisect_left; upper bound = bisect_right.',
    'Check the "not found" case after the loop.',
  ],
  sources: [{ title: 'Python docs: bisect', url: 'https://docs.python.org/3/library/bisect.html' }, { title: 'Knuth, The Art of Computer Programming Vol. 3, §6.2.1' }],
  morePractice: [
    lc('binary-search', 'Binary Search', 'Easy'),
    lc('search-insert-position', 'Search Insert Position', 'Easy', 'Lower bound.'),
    lc('find-first-and-last-position-of-element-in-sorted-array', 'Find First and Last Position of Element in Sorted Array', 'Medium', 'Lower bound of target and of target + 1.'),
    lc('search-a-2d-matrix', 'Search a 2D Matrix', 'Medium', 'Treat it as one sorted array of m·n.'),
  ],
}

export const bsRotated: Topic = {
  id: 'bs-rotated',
  title: 'Rotated sorted arrays',
  summary: 'One half is always sorted. Find out which, then decide where to go.',
  tagline: 'One half is always in order',
  hook: { big: 'O(log n)', small: 'still, even after the sorted array was cut and swapped around.' },
  terms: [
    { term: 'Rotation', def: '[0, 1, 2, 4, 5, 6, 7] rotated at 4 becomes [4, 5, 6, 7, 0, 1, 2].' },
    { term: 'Pivot', def: 'The position of the smallest value: where the order restarts.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['bs-boundaries'],
  objectives: [
    'Find the minimum of a rotated sorted array in O(log n)',
    'Search for a target by deciding which half is sorted',
    'Handle the edge cases: no rotation, one element',
  ],
  concepts: ['binary-search'],
  steps: {
    understand: [
      p('Compare nums[mid] with nums[hi]. If nums[mid] > nums[hi], the minimum is to the right of mid; otherwise it is at mid or to its left. To search for a target, work out which half is sorted, check whether the target lies inside that half, and discard the other.'),
      ul(['"Sorted, then rotated"', 'A sorted array where the order breaks once', 'Find the minimum or the rotation point'], 'Spot it when'),
    ],
    logic: [
      ul(['If nums[lo] ≤ nums[mid], the left half lo..mid is sorted.', 'If target lies in that sorted half, go there; otherwise go to the other half.', 'Otherwise the right half mid..hi is sorted: same reasoning.'], 'Searching for a target'),
      warn('Compare with hi, not lo', 'For finding the minimum, comparing nums[mid] with nums[lo] fails on an array that is not rotated at all. nums[mid] vs nums[hi] works in every case.'),
    ],
    java: [
      py('Find the minimum', String.raw`def find_min(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1
        else:
            hi = mid
    return nums[lo]

print(find_min([4, 5, 6, 7, 0, 1, 2]), find_min([3, 4, 5, 1, 2]), find_min([1, 2, 3]))`, '0 1 1'),
      py('Search in a rotated array', String.raw`def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:              # left half sorted
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                   # right half sorted
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1

print(search([4, 5, 6, 7, 0, 1, 2], 0), search([4, 5, 6, 7, 0, 1, 2], 3), search([1], 1))`, '4 -1 0'),
    ],
    dryrun: [
      trace(['lo', 'hi', 'mid', 'nums[mid] vs nums[hi]', 'Move'], [['0', '6', '3', '7 > 2', 'lo = 4'], ['4', '6', '5', '1 ≤ 2', 'hi = 5'], ['4', '5', '4', '0 ≤ 1', 'hi = 4'], ['4', '4', '–', '–', 'min = nums[4] = 0']], 'find_min([4, 5, 6, 7, 0, 1, 2])'),
      q(choice('bsr-dry-1', 'nums[mid] > nums[hi]. Where is the minimum?', ['At mid', 'Strictly right of mid', 'Left of mid', 'At hi'], 1, 'The order breaks somewhere after mid.', 'binary-search')),
    ],
    complexity: [
      table(['Task', 'Time', 'Space'], [['Find the minimum', 'O(log n)', 'O(1)'], ['Search for a target', 'O(log n)', 'O(1)'], ['With duplicates allowed', 'O(n) worst case', 'O(1)']]),
      p('With duplicates, nums[mid] == nums[hi] tells you nothing; shrinking hi by one keeps it correct but can degrade to O(n).'),
    ],
    practise: [
      q(choice('bsr-p-1', 'In [6, 7, 1, 2, 3, 4, 5], mid = 3 (value 2). Which half is sorted?', ['Left (6, 7, 1, 2)', 'Right (2, 3, 4, 5)', 'Both', 'Neither'], 1, 'nums[lo] = 6 > 2, so the left half contains the break; the right is sorted.', 'binary-search')),
      q(output('bsr-p-2', 'What does this print?', String.raw`nums = [5, 1, 2, 3, 4]
lo, hi = 0, len(nums) - 1
while lo < hi:
    mid = (lo + hi) // 2
    if nums[mid] > nums[hi]:
        lo = mid + 1
    else:
        hi = mid
print(lo, nums[lo])`, '1 1', 'The minimum 1 sits at index 1.', 'binary-search')),
    ],
  },
  mistakes: [
    'Comparing with nums[lo] when finding the minimum.',
    'Using < instead of ≤ at the sorted-half boundary checks.',
    'Forgetting the unrotated case.',
    'Claiming O(log n) when duplicates are allowed.',
  ],
  interview: [
    { q: 'Can you search in one pass rather than finding the pivot first?', a: 'Yes: at each step one half is sorted; check whether the target is inside it and discard the other half.' },
    { q: 'What changes with duplicates?', a: 'When nums[lo] == nums[mid] == nums[hi] you cannot tell which half is sorted; shrink the ends by one, giving O(n) worst case.' },
  ],
  problems: [
    problem({
      id: 'bsr-min', title: 'Minimum after rotation', difficulty: 'medium', concepts: ['binary-search'],
      statement: 'A sorted list of distinct numbers was rotated some number of times (maybe zero). Return its minimum in O(log n).',
      constraints: ['1 ≤ len(nums) ≤ 5000', 'distinct values'],
      sig: { name: 'findMin', params: [['nums', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 4, 5, 1, 2]], expect: 1, sample: true }, { args: [[4, 5, 6, 7, 0, 1, 2]], expect: 0 },
        { args: [[11, 13, 15, 17]], expect: 11, note: 'not rotated' }, { args: [[2, 1]], expect: 1 }, { args: [[7]], expect: 7 },
      ],
      hints: ['Compare nums[mid] with nums[hi].', 'Bigger: the minimum is right of mid. Otherwise it is mid or left.', 'Loop while lo < hi; return nums[lo].'],
      approaches: [{ title: 'Compare with hi', idea: 'Halve toward the break.', code: String.raw`class Solution:
    def findMin(self, nums: List[int]) -> int:
        lo, hi = 0, len(nums) - 1
        while lo < hi:
            mid = (lo + hi) // 2
            if nums[mid] > nums[hi]:
                lo = mid + 1
            else:
                hi = mid
        return nums[lo]`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'bsr-search', title: 'Search a rotated list', difficulty: 'medium', concepts: ['binary-search'],
      statement: 'nums is a rotated sorted list of distinct numbers. Return the index of target, or −1. O(log n).',
      constraints: ['1 ≤ len(nums) ≤ 5000', 'distinct values'],
      sig: { name: 'search', params: [['nums', 'int[]'], ['target', 'int']], returns: 'int' },
      tests: [
        { args: [[4, 5, 6, 7, 0, 1, 2], 0], expect: 4, sample: true }, { args: [[4, 5, 6, 7, 0, 1, 2], 3], expect: -1 },
        { args: [[1], 0], expect: -1 }, { args: [[3, 1], 1], expect: 1 }, { args: [[5, 1, 3], 5], expect: 0 }, { args: [[1, 3, 5], 5], expect: 2 },
      ],
      hints: ['At every step one half is sorted.', 'Is the target inside the sorted half’s range? Go there; otherwise the other half.', 'nums[lo] ≤ nums[mid] means the left half is sorted.'],
      approaches: [{ title: 'Pick the sorted half', idea: 'Check the target against the sorted half’s range.', code: String.raw`class Solution:
    def search(self, nums: List[int], target: int) -> int:
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[lo] <= nums[mid]:
                if nums[lo] <= target < nums[mid]:
                    hi = mid - 1
                else:
                    lo = mid + 1
            else:
                if nums[mid] < target <= nums[hi]:
                    lo = mid + 1
                else:
                    hi = mid - 1
        return -1`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bsr-a-1', 'In a rotated sorted array, at any mid…', ['both halves are unsorted', 'at least one half is sorted', 'the left half is always sorted', 'mid is the minimum'], 1, 'The single break lies in at most one half.', 'binary-search'),
      choice('bsr-a-2', 'To find the minimum, compare nums[mid] with…', ['nums[lo]', 'nums[hi]', 'target', 'nums[0]'], 1, 'nums[hi] works whether or not the array is rotated.', 'binary-search'),
      output('bsr-a-3', 'What does this print?', String.raw`nums = [30, 40, 10, 20]
lo, hi = 0, 3
while lo < hi:
    mid = (lo + hi) // 2
    if nums[mid] > nums[hi]:
        lo = mid + 1
    else:
        hi = mid
print(nums[lo])`, '10', 'mid = 1: 40 > 20 → lo = 2; mid = 2: 10 ≤ 20 → hi = 2.', 'binary-search'),
      choice('bsr-a-4', 'With many duplicates, the worst case becomes…', ['O(log n)', 'O(n)', 'O(n log n)', 'O(1)'], 1, 'Equal ends hide which half is sorted.', 'binary-search'),
    ],
    problems: ['bsr-search'],
  },
  takeaways: [
    'One half is always sorted; check if the target is inside it.',
    'For the minimum, compare mid with hi.',
    'Duplicates can force O(n).',
  ],
  sources: [{ title: 'NeetCode roadmap: binary search', url: 'https://neetcode.io/roadmap' }],
  morePractice: [
    lc('find-minimum-in-rotated-sorted-array', 'Find Minimum in Rotated Sorted Array', 'Medium'),
    lc('search-in-rotated-sorted-array', 'Search in Rotated Sorted Array', 'Medium'),
  ],
}

export const bsAnswer: Topic = {
  id: 'bs-answer',
  title: 'Binary search on the answer',
  summary: 'When checking a candidate answer is easy, search over the answers instead of the array.',
  tagline: 'Guess an answer, check it, halve',
  hook: { big: 'log(range)', small: 'checks find the smallest feasible answer, even when the range is a billion wide.' },
  terms: [
    { term: 'feasible(x)', def: '"Can it be done with x?" — true for every x at or above the answer.' },
    { term: 'Answer range', def: 'The smallest and largest values the answer could possibly take.' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['bs-boundaries'],
  objectives: [
    'Recognise "minimise the maximum" style problems',
    'Write a feasibility check and a monotonic answer range',
    'State the cost as O(log range × cost of feasible)',
  ],
  concepts: ['binary-search'],
  steps: {
    understand: [
      p('If you can write feasible(x), "can it be done with x?", and feasibility is monotonic (once feasible, every larger x is feasible), binary search x over its possible range. Total cost is O(log range × cost of feasible).'),
      tip('Phrases to listen for', 'Phrases like "minimise the maximum", "smallest capacity", "least days" or "maximise the minimum" usually mean binary search on the answer.'),
    ],
    logic: [
      ul(['Pick lo = the smallest possible answer, hi = one that surely works.', 'feasible(mid)? hi = mid. Not feasible? lo = mid + 1.', 'Return lo: the smallest feasible value.'], 'The recipe'),
      table(['Problem', 'Answer x', 'feasible(x)', 'Range'], [['Eat all piles in h hours', 'eating speed', 'sum(ceil(p / x)) ≤ h', '[1, max(piles)]'], ['Ship in d days', 'ship capacity', 'greedy loading takes ≤ d days', '[max(w), sum(w)]'], ['Split array, minimise largest sum', 'largest sum', 'greedy split uses ≤ k parts', '[max, sum]']]),
    ],
    java: [
      py('Koko eating bananas: smallest speed that finishes in h hours', String.raw`def min_eating_speed(piles, h):
    def feasible(k):
        return sum((p + k - 1) // k for p in piles) <= h
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

print(min_eating_speed([3, 6, 7, 11], 8), min_eating_speed([30, 11, 23, 4, 20], 5), min_eating_speed([30, 11, 23, 4, 20], 6))`, '4 30 23'),
      key('Ceiling without floats', '(p + k − 1) // k is ceil(p / k) for positive integers, with no floating-point rounding risk.'),
    ],
    dryrun: [
      trace(['lo', 'hi', 'mid', 'hours at mid', 'feasible (≤ 8)?'], [['1', '11', '6', '1+1+2+2 = 6', 'yes → hi = 6'], ['1', '6', '3', '1+2+3+4 = 10', 'no → lo = 4'], ['4', '6', '5', '1+2+2+3 = 8', 'yes → hi = 5'], ['4', '5', '4', '1+2+2+3 = 8', 'yes → hi = 4'], ['4', '4', '–', '–', 'answer 4']], 'min_eating_speed([3, 6, 7, 11], h = 8)'),
      q(choice('bsa-dry-1', 'Why is "feasible" monotonic for Koko?', ['Bananas are sorted', 'Eating faster never takes more hours', 'h is fixed', 'It is not'], 1, 'If speed k works, any speed above k works too.', 'binary-search')),
    ],
    complexity: [
      p('Koko: O(n · log(max pile)). Shipping: O(n · log(sum of weights)). The check is usually a greedy O(n) pass, and the search adds a log factor over the range of answers, not over n.'),
    ],
    practise: [
      q(choice('bsa-p-1', 'For "ship all packages in d days", the smallest possible capacity is…', ['1', 'max(weights)', 'sum(weights)', 'd'], 1, 'The heaviest package must fit on its own.', 'binary-search')),
      q(output('bsa-p-2', 'What does this print?', String.raw`piles, k = [7, 5, 9], 4
print(sum((p + k - 1) // k for p in piles))`, '7', 'ceil(7/4) + ceil(5/4) + ceil(9/4) = 2 + 2 + 3.', 'binary-search')),
    ],
  },
  mistakes: [
    'A range that does not contain the answer (lo too high or hi too low).',
    'A feasibility check that is not monotonic.',
    'Floating-point ceil instead of integer arithmetic.',
    'Binary searching the array instead of the answers.',
  ],
  interview: [
    { q: 'How do you spot binary search on the answer?', a: 'You are asked for the minimum (or maximum) value of something, and checking a given value is easy and monotonic.' },
    { q: 'What is the complexity?', a: 'O(log(range) × cost of the check); with a linear greedy check, O(n log range).' },
  ],
  problems: [
    problem({
      id: 'bsa-koko', title: 'Slowest speed that finishes', difficulty: 'medium', concepts: ['binary-search'],
      statement: 'piles[i] bananas are in pile i. Each hour you pick one pile and eat up to k bananas from it (if it has fewer, you finish it and wait out the hour). Return the smallest integer k that finishes all piles within h hours.',
      constraints: ['1 ≤ len(piles) ≤ 10⁴', 'len(piles) ≤ h ≤ 10⁹', '1 ≤ piles[i] ≤ 10⁹'],
      sig: { name: 'minEatingSpeed', params: [['piles', 'int[]'], ['h', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 6, 7, 11], 8], expect: 4, sample: true }, { args: [[30, 11, 23, 4, 20], 5], expect: 30 },
        { args: [[30, 11, 23, 4, 20], 6], expect: 23 }, { args: [[1], 1], expect: 1 }, { args: [[1000000000], 2], expect: 500000000 },
      ],
      hints: ['Faster is always feasible if slower is: monotonic.', 'Hours at speed k = Σ ceil(p / k).', 'Binary search k over [1, max(piles)].'],
      approaches: [{ title: 'Binary search the speed', idea: 'Smallest k with Σ ceil(p/k) ≤ h.', code: String.raw`class Solution:
    def minEatingSpeed(self, piles: List[int], h: int) -> int:
        lo, hi = 1, max(piles)
        while lo < hi:
            mid = (lo + hi) // 2
            if sum((p + mid - 1) // mid for p in piles) <= h:
                hi = mid
            else:
                lo = mid + 1
        return lo`, time: 'O(n log max)', space: 'O(1)' }],
      expected: { time: 'O(n log max)', space: 'O(1)' },
    }),
    problem({
      id: 'bsa-ship', title: 'Smallest ship that makes it', difficulty: 'medium', concepts: ['binary-search', 'greedy'],
      statement: 'Packages must ship in the given order; weights[i] is the weight of package i. Each day the ship is loaded with consecutive packages up to its capacity. Return the smallest capacity that ships everything within days days.',
      constraints: ['1 ≤ days ≤ len(weights) ≤ 5·10⁴', '1 ≤ weights[i] ≤ 500'],
      sig: { name: 'shipWithinDays', params: [['weights', 'int[]'], ['days', 'int']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5], expect: 15, sample: true }, { args: [[3, 2, 2, 4, 1, 4], 3], expect: 6 },
        { args: [[1, 2, 3, 1, 1], 4], expect: 3 }, { args: [[10], 1], expect: 10 }, { args: [[5, 5, 5], 3], expect: 5 },
      ],
      hints: ['The capacity is at least max(weights) and at most sum(weights).', 'Check a capacity greedily: fill each day until the next package does not fit.', 'Binary search the smallest capacity whose greedy day count ≤ days.'],
      approaches: [{ title: 'Binary search + greedy check', idea: 'Range [max, sum]; count days greedily.', code: String.raw`class Solution:
    def shipWithinDays(self, weights: List[int], days: int) -> int:
        def days_needed(cap):
            d, load = 1, 0
            for w in weights:
                if load + w > cap:
                    d += 1
                    load = 0
                load += w
            return d

        lo, hi = max(weights), sum(weights)
        while lo < hi:
            mid = (lo + hi) // 2
            if days_needed(mid) <= days:
                hi = mid
            else:
                lo = mid + 1
        return lo`, time: 'O(n log(sum))', space: 'O(1)' }],
      expected: { time: 'O(n log(sum))', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bsa-a-1', 'Binary search on the answer requires…', ['a sorted input array', 'a monotonic feasibility check', 'a heap', 'unique values'], 1, 'Feasible for x implies feasible for every larger x.', 'binary-search'),
      choice('bsa-a-2', '"Minimise the largest sum when splitting into k parts" suggests…', ['DP only', 'binary search on the largest sum with a greedy check', 'two pointers', 'a hash map'], 1, 'Classic minimise-the-maximum.', 'binary-search'),
      output('bsa-a-3', 'What does this print?', String.raw`w, cap = [4, 3, 3, 2], 6
d, load = 1, 0
for x in w:
    if load + x > cap:
        d += 1
        load = 0
    load += x
print(d)`, '3', 'Days: [4], [3, 3], [2].', 'binary-search'),
      choice('bsa-a-4', 'The cost is…', ['O(log n)', 'O(log(range) × cost of feasible)', 'O(n²)', 'O(range)'], 1, 'One check per halving of the answer range.', 'binary-search'),
    ],
    problems: ['bsa-koko'],
  },
  takeaways: [
    '"Smallest x that works" + easy check → search the answers.',
    'Range: the smallest possible to a surely-feasible value.',
    'O(log range × check); use integer ceil.',
  ],
  sources: [{ title: 'Tech Interview Handbook: binary search', url: 'https://www.techinterviewhandbook.org/algorithms/binary-search/' }],
  morePractice: [
    lc('koko-eating-bananas', 'Koko Eating Bananas', 'Medium'),
    lc('capacity-to-ship-packages-within-d-days', 'Capacity To Ship Packages Within D Days', 'Medium', 'Range is [max(w), sum(w)].'),
    lc('median-of-two-sorted-arrays', 'Median of Two Sorted Arrays', 'Hard', 'Binary search the partition of the shorter array.'),
  ],
}

// ---------------------------------------------------------------- linked lists

const NODE = String.raw`class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(values):
    dummy = tail = ListNode()
    for v in values:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out
`

export const llPointers: Topic = {
  id: 'll-pointers',
  title: 'Pointer manipulation',
  summary: 'Reverse, merge and reorder lists with a dummy head and careful pointer order.',
  tagline: 'Save next, rewire, advance',
  hook: { big: '3', small: 'lines in the right order reverse any list: save next, rewire, advance.' },
  terms: [
    { term: 'Node', def: 'An object with a val and a next reference.' },
    { term: 'Dummy head', def: 'A fake node before the real head, so the head needs no special case.' },
  ],
  minutes: 40,
  difficulty: 'easy',
  prerequisites: ['big-o'],
  objectives: [
    'Reverse a list iteratively without losing nodes',
    'Merge sorted lists with a dummy head',
    'Use a gap of n between two pointers to find the n-th node from the end',
  ],
  concepts: ['linked-list'],
  steps: {
    understand: [
      p('Most linked-list bugs come from losing a reference. Save next before you overwrite it, and start with a dummy node so the head needs no special case.'),
      ul(['"Reverse", "merge", "reorder", "remove the n-th from the end"', 'O(1) extra space is required', 'Splicing nodes rather than copying values'], 'Spot it when'),
    ],
    logic: [
      ul(['Draw three boxes and arrows before you code.', 'Save cur.next before changing it.', 'Return dummy.next, not the old head (it may have moved).', 'For "n-th from the end": move a lead pointer n steps ahead, then move both until the lead hits the end.'], 'Habits that prevent bugs'),
    ],
    java: [
      py('Reverse a list iteratively', NODE + String.raw`
def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next             # 1. save
        cur.next = prev            # 2. rewire
        prev, cur = cur, nxt       # 3. advance
    return prev

print(to_list(reverse(build([1, 2, 3, 4]))), to_list(reverse(None)))`, '[4, 3, 2, 1] []'),
      py('Merge two sorted lists with a dummy head', NODE + String.raw`
def merge(a, b):
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next

print(to_list(merge(build([1, 2, 4]), build([1, 3, 4]))))`, '[1, 1, 2, 3, 4, 4]'),
    ],
    dryrun: [
      trace(['Step', 'prev', 'cur', 'List so far (reversed part)'], [['start', 'None', '1', '–'], ['1', '1', '2', '1'], ['2', '2', '3', '2 → 1'], ['3', '3', 'None', '3 → 2 → 1']], 'reverse(1 → 2 → 3)'),
      q(choice('llp-dry-1', 'What breaks if you write cur.next = prev before saving nxt = cur.next?', ['Nothing', 'The rest of the list is lost', 'It reverses twice', 'An infinite loop always'], 1, 'Overwriting next drops the only reference to the remaining nodes.', 'linked-list')),
    ],
    complexity: [
      table(['Operation', 'Time', 'Extra space'], [['Reverse (iterative)', 'O(n)', 'O(1)'], ['Reverse (recursive)', 'O(n)', 'O(n) call stack'], ['Merge two sorted lists', 'O(n + m)', 'O(1)'], ['Remove n-th from end', 'O(n), one pass', 'O(1)']]),
    ],
    practise: [
      q(choice('llp-p-1', 'Why use a dummy head when removing nodes?', ['Speed', 'Removing the real head needs no special case', 'Python requires it', 'To save memory'], 1, 'The node before the head always exists.', 'linked-list')),
      q(output('llp-p-2', 'What does this print?', NODE + String.raw`
head = build([1, 2, 3, 4, 5])
lead = lag = head
for _ in range(2):
    lead = lead.next
while lead.next:
    lead, lag = lead.next, lag.next
lag.next = lag.next.next
print(to_list(head))`, '[1, 2, 3, 5]', 'A gap of 2 leaves lag just before the 2nd node from the end (4), which is removed.', 'linked-list')),
    ],
  },
  mistakes: [
    'Overwriting next before saving it.',
    'Returning the old head after it moved.',
    'Off-by-one in the gap for n-th from the end.',
    'Recursion on long lists (Python’s limit is about 1,000 frames).',
  ],
  interview: [
    { q: 'Iterative or recursive reverse?', a: 'Iterative: O(1) extra space and no recursion limit. Recursive is shorter but uses O(n) stack.' },
    { q: 'Reorder list L0 → Ln → L1 → Ln−1 …?', a: 'Find the middle (fast/slow), reverse the second half, then merge the halves alternately. O(n) time, O(1) space.' },
  ],
  problems: [
    problem({
      id: 'llp-reverse', title: 'Reverse the chain', difficulty: 'easy', concepts: ['linked-list'],
      statement: 'Reverse a singly linked list and return the new head.',
      constraints: ['0 ≤ number of nodes ≤ 5000'],
      sig: { name: 'reverseList', params: [['head', 'ListNode']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 3, 4, 5]], expect: [5, 4, 3, 2, 1], sample: true }, { args: [[1, 2]], expect: [2, 1] },
        { args: [[]], expect: [] }, { args: [[7]], expect: [7] }, { args: [[1, 1, 2]], expect: [2, 1, 1] },
      ],
      hints: ['Walk the list with prev and cur.', 'Save cur.next, point cur.next at prev, advance both.', 'prev is the new head at the end.'],
      approaches: [{ title: 'Iterative', idea: 'Save, rewire, advance.', code: String.raw`class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        prev, cur = None, head
        while cur:
            nxt = cur.next
            cur.next = prev
            prev, cur = cur, nxt
        return prev`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'llp-merge', title: 'Merge two sorted chains', difficulty: 'easy', concepts: ['linked-list'],
      statement: 'a and b are sorted linked lists. Splice their nodes into one sorted list and return its head.',
      constraints: ['0 ≤ nodes in each ≤ 50'],
      sig: { name: 'mergeTwoLists', params: [['a', 'ListNode'], ['b', 'ListNode']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 4], [1, 3, 4]], expect: [1, 1, 2, 3, 4, 4], sample: true }, { args: [[], []], expect: [] },
        { args: [[], [0]], expect: [0] }, { args: [[5], [1, 2, 3]], expect: [1, 2, 3, 5] }, { args: [[-3, 10], [-2, 9]], expect: [-3, -2, 9, 10] },
      ],
      hints: ['A dummy node and a tail pointer.', 'Attach the smaller head, advance it and the tail.', 'Attach whatever remains at the end.'],
      approaches: [{ title: 'Dummy head', idea: 'Always attach the smaller front node.', code: String.raw`class Solution:
    def mergeTwoLists(self, a: Optional[ListNode], b: Optional[ListNode]) -> Optional[ListNode]:
        dummy = tail = ListNode()
        while a and b:
            if a.val <= b.val:
                tail.next, a = a, a.next
            else:
                tail.next, b = b, b.next
            tail = tail.next
        tail.next = a or b
        return dummy.next`, time: 'O(n + m)', space: 'O(1)' }],
      expected: { time: 'O(n + m)', space: 'O(1)' },
    }),
    problem({
      id: 'llp-remove-nth', title: 'Drop the n-th from the end', difficulty: 'medium', concepts: ['linked-list', 'two-pointers'],
      statement: 'Remove the n-th node from the end of the list (n = 1 is the last node) in one pass, and return the head.',
      constraints: ['1 ≤ n ≤ number of nodes ≤ 30'],
      sig: { name: 'removeNthFromEnd', params: [['head', 'ListNode'], ['n', 'int']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 3, 4, 5], 2], expect: [1, 2, 3, 5], sample: true }, { args: [[1], 1], expect: [] },
        { args: [[1, 2], 1], expect: [1] }, { args: [[1, 2], 2], expect: [2], note: 'removes the head' }, { args: [[1, 2, 3], 3], expect: [2, 3] },
      ],
      hints: ['Start two pointers at a dummy node.', 'Move the lead n + 1 steps ahead.', 'Move both until the lead is None; the lag is just before the node to remove.'],
      approaches: [{ title: 'Gap of n', idea: 'Lead n + 1 ahead of lag, from a dummy.', code: String.raw`class Solution:
    def removeNthFromEnd(self, head: Optional[ListNode], n: int) -> Optional[ListNode]:
        dummy = ListNode(0, head)
        lead = lag = dummy
        for _ in range(n + 1):
            lead = lead.next
        while lead:
            lead, lag = lead.next, lag.next
        lag.next = lag.next.next
        return dummy.next`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('llp-a-1', 'The safe order inside the reverse loop is…', ['rewire, save, advance', 'save next, rewire, advance', 'advance, save, rewire', 'any order'], 1, 'Saving first keeps the rest of the list reachable.', 'linked-list'),
      choice('llp-a-2', 'Merging two sorted lists of lengths n and m costs…', ['O(n · m)', 'O(n + m)', 'O(log n)', 'O((n + m) log(n + m))'], 1, 'Each node is attached once.', 'linked-list'),
      output('llp-a-3', 'What does this print?', NODE + String.raw`
a = build([1, 2, 3])
a.next = a.next.next
print(to_list(a))`, '[1, 3]', 'Skipping a node is one assignment.', 'linked-list'),
      choice('llp-a-4', 'A dummy head helps most when…', ['the list is sorted', 'the head itself may change', 'the list is circular', 'values are negative'], 1, 'Return dummy.next regardless of what happened to the head.', 'linked-list'),
    ],
    problems: ['llp-reverse'],
  },
  takeaways: [
    'Save next, rewire, advance.',
    'A dummy head removes the head special case.',
    'Two pointers with a gap find the n-th from the end in one pass.',
  ],
  sources: [{ title: 'Tech Interview Handbook: linked list cheatsheet', url: 'https://www.techinterviewhandbook.org/algorithms/linked-list/' }],
  morePractice: [
    lc('reverse-linked-list', 'Reverse Linked List', 'Easy'),
    lc('merge-two-sorted-lists', 'Merge Two Sorted Lists', 'Easy'),
    lc('remove-nth-node-from-end-of-list', 'Remove Nth Node From End of List', 'Medium', 'Move one pointer n ahead, then move both.'),
    lc('reorder-list', 'Reorder List', 'Medium', 'Find the middle, reverse the second half, merge.'),
  ],
}

export const llFastSlow: Topic = {
  id: 'll-fast-slow',
  title: 'Fast and slow pointers, and LRU cache',
  summary: 'Find middles and cycles in O(1) space, and build the classic LRU cache.',
  tagline: 'One step and two steps',
  hook: { big: 'O(1)', small: 'space to find a cycle and where it starts: two pointers, one twice as fast.' },
  terms: [
    { term: 'Floyd’s algorithm', def: 'Tortoise and hare: if there is a cycle, the fast pointer catches the slow one.' },
    { term: 'LRU cache', def: 'Evicts the least recently used key when full; get and put are O(1).' },
    { term: 'OrderedDict', def: 'A dict that remembers order and can move a key to the end in O(1).' },
  ],
  minutes: 45,
  difficulty: 'medium',
  prerequisites: ['ll-pointers', 'hashing'],
  objectives: [
    'Find the middle of a list and detect a cycle in O(1) space',
    'Find where a cycle starts',
    'Build an LRU cache with O(1) get and put',
  ],
  concepts: ['linked-list', 'two-pointers', 'design'],
  steps: {
    understand: [
      p('Move slow one step and fast two steps. When fast reaches the end, slow is at the middle. If there is a cycle, they meet inside it. Then reset one pointer to the head and move both one step at a time: they meet at the start of the cycle.'),
      ul(['"Middle of the list", "is it a palindrome?" in O(1) space', '"Does it loop?", "where does the loop start?"', 'Repeated function application (happy numbers, duplicate finder)'], 'Spot it when'),
    ],
    logic: [
      key('LRU cache', 'A hash map from key to node, plus a doubly linked list ordered by recency. get moves the node to the front; put inserts at the front and evicts from the back. Every operation is O(1). It is one of the most asked design questions.'),
      tip('In Python', 'collections.OrderedDict already is a hash map plus a doubly linked list: move_to_end(key) and popitem(last=False) are O(1). Interviewers may still ask you to build the list yourself.'),
    ],
    java: [
      py('Middle and cycle detection', NODE + String.raw`
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow.val

def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False

head = build([1, 2, 3, 4, 5])
print(middle(head), has_cycle(head))
head.next.next.next.next.next = head.next.next   # 5 -> 3: a loop
print(has_cycle(head))`, '3 False\nTrue'),
      py('LRU cache with OrderedDict', String.raw`from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity):
        self.cap = capacity
        self.data = OrderedDict()

    def get(self, key):
        if key not in self.data:
            return -1
        self.data.move_to_end(key)          # most recent at the end
        return self.data[key]

    def put(self, key, value):
        self.data[key] = value
        self.data.move_to_end(key)
        if len(self.data) > self.cap:
            self.data.popitem(last=False)   # least recent at the front

c = LRUCache(2)
c.put(1, 1); c.put(2, 2)
print(c.get(1))      # 1 is now most recent
c.put(3, 3)          # evicts 2
print(c.get(2), c.get(3))`, '1\n-1 3'),
    ],
    dryrun: [
      trace(['Step', 'slow', 'fast'], [['0', '1', '1'], ['1', '2', '3'], ['2', '3', '5'], ['3', '4', '4 (5 → 3 → 4): meet']], '1 → 2 → 3 → 4 → 5 → back to 3'),
      q(choice('llf-dry-1', 'After slow and fast meet inside a cycle, how do you find where the cycle starts?', ['Restart both at the head', 'Move one pointer to the head; step both by one until they meet', 'Count the cycle length only', 'It cannot be found in O(1) space'], 1, 'The distance from the head to the start equals the distance from the meeting point to the start (mod the cycle length).', 'linked-list')),
    ],
    complexity: [
      table(['Task', 'Time', 'Space'], [['Middle of list', 'O(n)', 'O(1)'], ['Cycle detection (Floyd)', 'O(n)', 'O(1)'], ['Cycle detection (set of seen nodes)', 'O(n)', 'O(n)'], ['LRU get / put', 'O(1)', 'O(capacity)']]),
    ],
    practise: [
      q(choice('llf-p-1', 'For an even-length list 1 → 2 → 3 → 4, the loop while fast and fast.next stops with slow at…', ['2', '3', '4', '1'], 1, 'It returns the second middle; use fast.next and fast.next.next to get the first.', 'linked-list')),
      q(multi('llf-p-2', 'An LRU cache needs which pieces for O(1) operations?', ['A hash map from key to node', 'A doubly linked list ordered by recency', 'A sorted array', 'A min-heap of timestamps'], [0, 1], 'The map finds a node; the list moves and evicts it in O(1). A heap would be O(log n).', 'design')),
    ],
  },
  mistakes: [
    'Checking fast.next.next without checking fast.next first.',
    'Comparing values (==) instead of identity (is) for cycle detection.',
    'Forgetting to move a key to most-recent on get in an LRU cache.',
    'Evicting from the wrong end.',
  ],
  interview: [
    { q: 'Why does Floyd’s algorithm find the cycle start?', a: 'When they meet, the slow pointer has walked k steps and fast 2k; the extra k is a multiple of the cycle length, so walking from the head and from the meeting point at equal speed meets at the start.' },
    { q: 'Build an LRU cache without OrderedDict.', a: 'A dict key → node and a doubly linked list with head and tail sentinels; on access, unlink the node and insert it after head; evict tail.prev when over capacity.' },
  ],
  problems: [
    problem({
      id: 'llf-middle', title: 'Middle of the chain', difficulty: 'easy', concepts: ['linked-list', 'two-pointers'],
      statement: 'Return the middle node of the list (the list from that node onwards). With two middles, return the second.',
      constraints: ['1 ≤ number of nodes ≤ 100'],
      sig: { name: 'middleNode', params: [['head', 'ListNode']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 3, 4, 5]], expect: [3, 4, 5], sample: true }, { args: [[1, 2, 3, 4, 5, 6]], expect: [4, 5, 6] },
        { args: [[1]], expect: [1] }, { args: [[1, 2]], expect: [2] }, { args: [[9, 8, 7]], expect: [8, 7] },
      ],
      hints: ['Two pointers from the head.', 'slow moves one step, fast two.', 'When fast cannot move, slow is the middle.'],
      approaches: [{ title: 'Fast and slow', idea: 'Fast moves twice as fast.', code: String.raw`class Solution:
    def middleNode(self, head: Optional[ListNode]) -> Optional[ListNode]:
        slow = fast = head
        while fast and fast.next:
            slow = slow.next
            fast = fast.next.next
        return slow`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'llf-palindrome', title: 'Palindrome chain', difficulty: 'medium', concepts: ['linked-list', 'two-pointers'],
      statement: 'Return True if the list’s values read the same forwards and backwards. Aim for O(n) time and O(1) extra space.',
      constraints: ['1 ≤ number of nodes ≤ 10⁵'],
      sig: { name: 'isPalindrome', params: [['head', 'ListNode']], returns: 'boolean' },
      tests: [
        { args: [[1, 2, 2, 1]], expect: true, sample: true }, { args: [[1, 2]], expect: false }, { args: [[1]], expect: true },
        { args: [[1, 2, 3, 2, 1]], expect: true }, { args: [[1, 2, 3, 1]], expect: false },
      ],
      hints: ['O(n) space: copy values to a list and compare with its reverse.', 'O(1) space: find the middle with fast/slow.', 'Reverse the second half, then compare it with the first half.'],
      approaches: [
        { title: 'Middle + reverse half', idea: 'Compare the first half with the reversed second half.', code: String.raw`class Solution:
    def isPalindrome(self, head: Optional[ListNode]) -> bool:
        slow = fast = head
        while fast and fast.next:
            slow, fast = slow.next, fast.next.next
        prev = None
        while slow:
            nxt = slow.next
            slow.next = prev
            prev, slow = slow, nxt
        a, b = head, prev
        while b:
            if a.val != b.val:
                return False
            a, b = a.next, b.next
        return True`, time: 'O(n)', space: 'O(1)' },
        { title: 'Copy to a list', idea: 'Simple, O(n) extra space.', code: String.raw`class Solution:
    def isPalindrome(self, head: Optional[ListNode]) -> bool:
        vals = []
        while head:
            vals.append(head.val)
            head = head.next
        return vals == vals[::-1]`, time: 'O(n)', space: 'O(n)' },
      ],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'llf-lru', title: 'An LRU cache', difficulty: 'medium', concepts: ['design', 'hashing', 'linked-list'],
      statement: [
        p('Simulate a least-recently-used cache of the given capacity. ops holds commands: "put k v" stores v under k (evicting the least recently used key if the cache is over capacity), and "get k" returns the value or −1. Both get and put count as a use. Return the results of every "get", in order.'),
      ],
      constraints: ['1 ≤ capacity ≤ 3000', '1 ≤ len(ops) ≤ 2·10⁵'],
      sig: { name: 'run', params: [['capacity', 'int'], ['ops', 'String[]']], returns: 'List<Integer>' },
      tests: [
        { args: [2, ['put 1 1', 'put 2 2', 'get 1', 'put 3 3', 'get 2', 'put 4 4', 'get 1', 'get 3', 'get 4']], expect: [1, -1, -1, 3, 4], sample: true },
        { args: [1, ['put 1 1', 'put 2 2', 'get 1', 'get 2']], expect: [-1, 2] },
        { args: [2, ['put 1 1', 'put 1 5', 'get 1']], expect: [5], note: 'update an existing key' },
        { args: [2, ['get 7']], expect: [-1] },
        { args: [2, ['put 2 1', 'put 1 1', 'put 2 3', 'put 4 1', 'get 1', 'get 2']], expect: [-1, 3] },
      ],
      hints: ['A dict finds a key in O(1); you also need recency order.', 'OrderedDict: move_to_end on every use, popitem(last=False) to evict.', 'Or build a dict + doubly linked list with sentinels.'],
      approaches: [{ title: 'OrderedDict', idea: 'Most recent at the end; evict from the front.', code: String.raw`class Solution:
    def run(self, capacity: int, ops: List[str]) -> List[int]:
        cache = OrderedDict()
        out = []
        for op in ops:
            parts = op.split()
            k = int(parts[1])
            if parts[0] == "get":
                if k in cache:
                    cache.move_to_end(k)
                    out.append(cache[k])
                else:
                    out.append(-1)
            else:
                cache[k] = int(parts[2])
                cache.move_to_end(k)
                if len(cache) > capacity:
                    cache.popitem(last=False)
        return out`, time: 'O(1) per op', space: 'O(capacity)' }],
      expected: { time: 'O(1) per op', space: 'O(capacity)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('llf-a-1', 'Floyd’s cycle detection uses how much extra space?', ['O(n)', 'O(log n)', 'O(1)', 'O(n²)'], 2, 'Just two pointers.', 'linked-list'),
      choice('llf-a-2', 'In an LRU cache, get(key) must also…', ['delete the key', 'mark the key as most recently used', 'evict a key', 'nothing else'], 1, 'Reads count as use.', 'design'),
      output('llf-a-3', 'What does this print?', String.raw`from collections import OrderedDict
d = OrderedDict([(1, "a"), (2, "b"), (3, "c")])
d.move_to_end(1)
print(d.popitem(last=False))`, "(2, 'b')", 'After moving 1 to the end, the front is 2.', 'design'),
      choice('llf-a-4', 'To detect a cycle you compare nodes with…', ['==', 'is', '<', 'hash()'], 1, 'Identity: the same node object, not just an equal value.', 'linked-list'),
    ],
    problems: ['llf-lru'],
  },
  takeaways: [
    'Slow one step, fast two: middle, cycle, cycle start.',
    'LRU = hash map + doubly linked list (OrderedDict in Python).',
    'Compare nodes with is, not ==.',
  ],
  sources: [{ title: 'Python docs: OrderedDict', url: 'https://docs.python.org/3/library/collections.html#collections.OrderedDict' }, { title: 'Knuth, TAOCP Vol. 2, §3.1 exercise 6 (Floyd’s cycle-finding)' }],
  morePractice: [
    lc('middle-of-the-linked-list', 'Middle of the Linked List', 'Easy'),
    lc('linked-list-cycle', 'Linked List Cycle', 'Easy'),
    lc('linked-list-cycle-ii', 'Linked List Cycle II', 'Medium'),
    lc('lru-cache', 'LRU Cache', 'Medium', 'Hash map + doubly linked list with sentinels.'),
    lc('merge-k-sorted-lists', 'Merge k Sorted Lists', 'Hard', 'A min-heap of list heads, O(N log k).'),
  ],
}

export const STACK = [stackBasics, monotonicStack]
export const BINARY_SEARCH = [bsBoundaries, bsRotated, bsAnswer]
export const LINKED_LISTS = [llPointers, llFastSlow]
