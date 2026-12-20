import type { Topic } from '@/lib/learn/types'

import { choice, key, lc, multi, ol, output, p, problem, py, q, table, tip, trace, ul, warn } from '../kit'

// ---------- backtracking ----------

export const btTemplate: Topic = {
  id: 'bt-template',
  title: 'Subsets, permutations, combinations',
  summary: 'One template: choose, explore, un-choose.',
  tagline: 'Choose, explore, un-choose',
  hook: { big: '2ⁿ · n!', small: 'subsets and permutations: backtracking is exponential by nature, so state the cost and prune.' },
  terms: [
    { term: 'Path', def: 'The choices made so far on the way down the recursion.' },
    { term: 'Prune', def: 'Stop exploring a branch that cannot lead to an answer.' },
    { term: 'start index', def: 'Where the loop begins, so each combination is built in one order only.' },
  ],
  minutes: 45,
  difficulty: 'medium',
  prerequisites: ['tree-dfs'],
  objectives: [
    'Write the choose / explore / un-choose template',
    'Pick the loop start and recursive index for subsets, combinations and permutations',
    'Skip duplicate branches after sorting',
  ],
  concepts: ['backtracking', 'recursion'],
  steps: {
    understand: [
      p('Backtracking builds a solution one choice at a time. At each step: add a choice, recurse, then undo it. It is exponential by nature, so state the cost (2ⁿ subsets, n! permutations) and prune any branch that cannot lead to an answer.'),
      ul(['"All subsets / combinations / permutations"', '"Every way to…", "list all…"', 'n is small (≤ 15 or so): exponential is acceptable'], 'Spot it when'),
    ],
    logic: [
      table(['Problem type', 'Loop starts at', 'Recurse with'], [['Subsets / combinations', 'start', 'i + 1'], ['Combinations, reuse allowed', 'start', 'i'], ['Permutations', '0, skipping used items', 'mark used'], ['Input has duplicates', 'sort first', 'skip i > start with cands[i] == cands[i − 1]']]),
      warn('Copy the path', 'Append path[:] (a copy), not path. The same list keeps changing as you backtrack; storing it directly leaves every answer empty at the end.'),
    ],
    java: [
      py('Combination sum: reuse allowed, no duplicate combinations', String.raw`def combination_sum(cands, target):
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
    return out

print(combination_sum([2, 3, 6, 7], 7))`, '[[2, 2, 3], [7]]'),
      py('Permutations with a used list', String.raw`def permutations(nums):
    out, path, used = [], [], [False] * len(nums)
    def go():
        if len(path) == len(nums):
            out.append(path[:])
            return
        for i, x in enumerate(nums):
            if used[i]:
                continue
            used[i] = True; path.append(x)
            go()
            used[i] = False; path.pop()
    go()
    return out

print(permutations([1, 2, 3]))`, '[[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]'),
    ],
    dryrun: [
      trace(['Call', 'path', 'Action'], [['go(0)', '[]', 'record []'], ['go(1)', '[1]', 'record [1]'], ['go(2)', '[1, 2]', 'record [1, 2]; pop 2'], ['go(2)', '[2]', 'pop 1, choose 2: record [2]; pop 2'], ['–', '[]', 'done: [], [1], [1, 2], [2]']], 'Subsets of [1, 2] (record at every node)'),
      q(choice('bk-dry-1', 'For subsets, why recurse with i + 1 rather than start + 1?', ['No reason', 'Items after the one just chosen are the only ones left to add, so each subset is built in one order', 'To allow reuse', 'Speed only'], 1, 'Recursing with i + 1 keeps the indices increasing, so {1, 2} is never also built as {2, 1}.', 'backtracking')),
    ],
    complexity: [
      table(['Problem', 'Number of answers', 'Total cost'], [['Subsets of n', '2ⁿ', 'O(n · 2ⁿ)'], ['Permutations of n', 'n!', 'O(n · n!)'], ['Combinations of k from n', 'C(n, k)', 'O(k · C(n, k))']]),
      p('The n factor is copying each answer. Recursion depth is O(n).'),
    ],
    practise: [
      q(output('bk-p-1', 'What does this print?', String.raw`out, path = [], []
def go(start):
    out.append(path[:])
    for i in range(start, 3):
        path.append(i)
        go(i + 1)
        path.pop()
go(0)
print(len(out), out[-1])`, '8 [2]', 'Eight subsets of {0, 1, 2}; the last one recorded is [2].', 'backtracking')),
      q(choice('bk-p-2', 'Input [1, 2, 2]. How do you avoid listing [1, 2] twice?', ['Use a set of tuples only', 'Sort, then skip i > start when nums[i] == nums[i − 1]', 'Recurse with i', 'Reverse the input'], 1, 'Equal values at the same depth lead to the same subtrees; take only the first.', 'backtracking')),
    ],
  },
  mistakes: [
    'Appending path instead of path[:] (every answer ends up empty).',
    'Forgetting to pop after the recursive call.',
    'Skipping duplicates with i > 0 instead of i > start (drops valid answers).',
    'Not stating the exponential cost.',
  ],
  interview: [
    { q: 'How many subsets does a set of n items have?', a: '2ⁿ: each item is in or out. Listing them costs O(n · 2ⁿ) because each copy is up to n long.' },
    { q: 'When can you prune?', a: 'Whenever the remaining choices cannot reach a valid answer: the sum already exceeds the target (break early if sorted), or not enough items are left.' },
  ],
  problems: [
    problem({
      id: 'bk-subsets', title: 'Every subset', difficulty: 'medium', concepts: ['backtracking'],
      statement: 'Given a list of distinct integers, return every subset (the power set). The order of subsets and of values inside each subset does not matter.',
      constraints: ['0 ≤ len(nums) ≤ 10', 'values are distinct'],
      sig: { name: 'subsets', params: [['nums', 'int[]']], returns: 'List<List<Integer>>' },
      compare: 'unordered-nested',
      tests: [
        { args: [[1, 2, 3]], expect: [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]], sample: true },
        { args: [[0]], expect: [[], [0]] }, { args: [[]], expect: [[]] },
        { args: [[7, 8]], expect: [[], [7], [8], [7, 8]] }, { args: [[-1, 5]], expect: [[], [-1], [5], [-1, 5]] },
      ],
      hints: ['Each value is either in or out.', 'Record the path at every call, not only at the leaves.', 'Loop from start; recurse with i + 1; pop after.'],
      approaches: [{ title: 'Backtracking', idea: 'Record every node of the choice tree.', code: String.raw`class Solution:
    def subsets(self, nums: List[int]) -> List[List[int]]:
        out, path = [], []

        def go(start):
            out.append(path[:])
            for i in range(start, len(nums)):
                path.append(nums[i])
                go(i + 1)
                path.pop()

        go(0)
        return out`, time: 'O(n · 2ⁿ)', space: 'O(n)' }],
      expected: { time: 'O(n · 2ⁿ)', space: 'O(n)' },
    }),
    problem({
      id: 'bk-permute', title: 'Every ordering', difficulty: 'medium', concepts: ['backtracking'],
      statement: 'Given a list of distinct integers, return every permutation. The order of the permutations does not matter.',
      constraints: ['1 ≤ len(nums) ≤ 6', 'values are distinct'],
      sig: { name: 'permute', params: [['nums', 'int[]']], returns: 'List<List<Integer>>' },
      compare: 'unordered',
      tests: [
        { args: [[1, 2, 3]], expect: [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]], sample: true },
        { args: [[0, 1]], expect: [[0, 1], [1, 0]] }, { args: [[1]], expect: [[1]] },
        { args: [[5, -5]], expect: [[5, -5], [-5, 5]] }, { args: [[9, 8, 7]], expect: [[9, 8, 7], [9, 7, 8], [8, 9, 7], [8, 7, 9], [7, 9, 8], [7, 8, 9]] },
      ],
      hints: ['Every position can hold any value not used yet.', 'Keep a used list; loop over all indices each time.', 'Record when the path is as long as nums.'],
      approaches: [{ title: 'Backtracking with a used list', idea: 'Choose any unused value next.', code: String.raw`class Solution:
    def permute(self, nums: List[int]) -> List[List[int]]:
        out, path, used = [], [], [False] * len(nums)

        def go():
            if len(path) == len(nums):
                out.append(path[:])
                return
            for i in range(len(nums)):
                if used[i]:
                    continue
                used[i] = True
                path.append(nums[i])
                go()
                path.pop()
                used[i] = False

        go()
        return out`, time: 'O(n · n!)', space: 'O(n)' }],
      expected: { time: 'O(n · n!)', space: 'O(n)' },
    }),
    problem({
      id: 'bk-subsets-dup', title: 'Subsets with repeats', difficulty: 'medium', concepts: ['backtracking', 'sorting'],
      statement: 'nums may contain duplicates. Return every distinct subset (no subset listed twice). The order of subsets and of values inside each does not matter.',
      constraints: ['0 ≤ len(nums) ≤ 10'],
      sig: { name: 'subsetsWithDup', params: [['nums', 'int[]']], returns: 'List<List<Integer>>' },
      compare: 'unordered-nested',
      tests: [
        { args: [[1, 2, 2]], expect: [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]], sample: true },
        { args: [[0]], expect: [[], [0]] }, { args: [[2, 2]], expect: [[], [2], [2, 2]] },
        { args: [[4, 4, 1]], expect: [[], [1], [1, 4], [1, 4, 4], [4], [4, 4]] }, { args: [[1, 2]], expect: [[], [1], [2], [1, 2]] },
      ],
      hints: ['Sort first so equal values sit together.', 'At one depth, choosing either of two equal values gives the same subtree.', 'Skip i > start when nums[i] == nums[i − 1].'],
      approaches: [{ title: 'Sort and skip', idea: 'Only the first of equal values at each depth.', code: String.raw`class Solution:
    def subsetsWithDup(self, nums: List[int]) -> List[List[int]]:
        nums.sort()
        out, path = [], []

        def go(start):
            out.append(path[:])
            for i in range(start, len(nums)):
                if i > start and nums[i] == nums[i - 1]:
                    continue
                path.append(nums[i])
                go(i + 1)
                path.pop()

        go(0)
        return out`, time: 'O(n · 2ⁿ)', space: 'O(n)' }],
      expected: { time: 'O(n · 2ⁿ)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bk-a-1', 'The three steps inside the backtracking loop are…', ['sort, search, return', 'choose, explore, un-choose', 'push, pop, peek', 'split, solve, merge'], 1, 'Add a choice, recurse, then undo it.', 'backtracking'),
      choice('bk-a-2', 'Combination sum where each candidate can be reused: recurse with…', ['i + 1', 'i', 'start + 1', '0'], 1, 'Staying at i lets the same value be chosen again.', 'backtracking'),
      output('bk-a-3', 'What does this print?', String.raw`out, path = [], []
def go():
    if len(path) == 2:
        out.append(''.join(path)); return
    for ch in 'ab':
        path.append(ch); go(); path.pop()
go()
print(out)`, "['aa', 'ab', 'ba', 'bb']", 'Two positions, each a or b: 2² strings.', 'backtracking'),
      choice('bk-a-4', 'Listing all permutations of n items costs…', ['O(n²)', 'O(2ⁿ)', 'O(n · n!)', 'O(n log n)'], 2, 'n! orderings, each copied in O(n).', 'backtracking'),
    ],
    problems: ['bk-subsets'],
  },
  takeaways: [
    'Choose, explore, un-choose; record path[:].',
    'start / i + 1 for subsets, i for reuse, used list for permutations.',
    'Sort and skip equal values at the same depth.',
  ],
  sources: [{ title: 'Skiena, The Algorithm Design Manual 3rd ed., Ch. 9 (combinatorial search)' }],
  morePractice: [
    lc('subsets', 'Subsets', 'Medium'),
    lc('combination-sum', 'Combination Sum', 'Medium'),
    lc('permutations', 'Permutations', 'Medium'),
    lc('subsets-ii', 'Subsets II', 'Medium', 'Sort, then skip duplicates at the same depth.'),
    lc('combination-sum-ii', 'Combination Sum II', 'Medium'),
  ],
}

export const btSearch: Topic = {
  id: 'bt-search',
  title: 'Search with constraints',
  summary: 'Grids, partitions and boards: explore, mark, unmark.',
  tagline: 'Mark before you go, unmark when you return',
  hook: { big: '92', small: 'ways to place 8 queens: found by trying a column per row and backing out of conflicts.' },
  terms: [
    { term: 'Mark / unmark', def: 'Flag a cell as in use before recursing; clear it after so other paths can use it.' },
    { term: 'Constraint set', def: 'A set of used columns or diagonals so each check is O(1).' },
    { term: 'Partition', def: 'Cutting a string into pieces that each satisfy a rule.' },
  ],
  minutes: 40,
  difficulty: 'hard',
  prerequisites: ['bt-template'],
  objectives: [
    'Search a grid path with mark and unmark',
    'Keep column and diagonal sets for O(1) board checks',
    'Partition a string by trying every valid first piece',
  ],
  concepts: ['backtracking', 'grids'],
  steps: {
    understand: [
      p('On a grid, mark the cell as visited before recursing and unmark it after, so other paths can use it again. For N-Queens, keep sets of used columns and diagonals (r − c and r + c) so each check is O(1).'),
      ul(['A path through a grid that may not reuse cells', 'Placing pieces under rules (queens, sudoku)', '"Every way to split a string so each piece is…"'], 'Spot it when'),
    ],
    logic: [
      ol(['Check the base case (word finished, row past the end).', 'Reject invalid states early (out of bounds, wrong letter, attacked square).', 'Mark the choice.', 'Recurse on every next choice.', 'Unmark, then return.'], 'Search template'),
      key('Diagonals as numbers', 'Every cell on one "\\" diagonal has the same r − c; every cell on one "/" diagonal has the same r + c. Two sets of integers replace any board scan.'),
    ],
    java: [
      py('Word search', String.raw`def exist(board, word):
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
    return any(go(r, c, 0) for r in range(R) for c in range(C))

b = [list("ABCE"), list("SFCS"), list("ADEE")]
print(exist(b, "ABCCED"), exist(b, "ABCB"))`, 'True False'),
      py('N-Queens with constraint sets', String.raw`def n_queens(n):
    cols, d1, d2 = set(), set(), set()
    count = 0
    def go(r):
        nonlocal count
        if r == n:
            count += 1
            return
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2:
                continue
            cols.add(c); d1.add(r - c); d2.add(r + c)
            go(r + 1)
            cols.remove(c); d1.remove(r - c); d2.remove(r + c)
    go(0)
    return count

print([n_queens(n) for n in range(1, 9)])`, '[1, 0, 0, 2, 10, 4, 40, 92]'),
    ],
    dryrun: [
      trace(['Row', 'Try column', 'Result'], [['0', '0', 'place'], ['1', '0, 1', 'attacked'], ['1', '2', 'place'], ['2', '0–3', 'all attacked → back up'], ['1', '3', 'place'], ['2', '1', 'place'], ['3', '0–3', 'all attacked → back up … eventually row 0 tries column 1']], '4-Queens, first steps'),
      q(choice('bx-dry-1', 'In word search, why restore board[r][c] after the recursive calls?', ['To save memory', 'So other paths starting elsewhere can use that cell', 'Python requires it', 'It is optional'], 1, 'The mark only means "in use on the current path".', 'backtracking')),
    ],
    complexity: [
      table(['Problem', 'Cost'], [['Word search', 'O(R · C · 3ᴸ): each step has at most 3 new directions'], ['N-Queens', 'O(n!) placements at most, far fewer with pruning'], ['Palindrome partitioning', 'O(n · 2ⁿ)']]),
    ],
    practise: [
      q(output('bx-p-1', 'What does this print?', String.raw`r, c = 2, 3
print(r - c, r + c)
print((3 - 4) == (r - c))`, '-1 5\nTrue', '(2, 3) and (3, 4) share the r − c diagonal.', 'backtracking')),
      q(multi('bx-p-2', 'Which are valid palindrome partitions of "aab"?', ['a | a | b', 'aa | b', 'a | ab', 'aab'], [0, 1], '"ab" and "aab" are not palindromes.', 'backtracking')),
    ],
  },
  mistakes: [
    'Forgetting to unmark, so later paths think the cell is used.',
    'Checking bounds after indexing the board.',
    'Scanning the whole board for attacks instead of using sets.',
    'Building strings by concatenation inside deep recursion when slicing indices would do.',
  ],
  interview: [
    { q: 'How do you avoid a visited set in word search?', a: 'Overwrite the cell with a sentinel like "#" while it is on the path, then restore it.' },
    { q: 'How do you speed up palindrome checks in partitioning?', a: 'Precompute a table is_pal[i][j] in O(n²) so each check is O(1).' },
  ],
  problems: [
    problem({
      id: 'bx-word-search', title: 'Trace the word', difficulty: 'medium', concepts: ['backtracking', 'grids'],
      statement: 'Return True if word can be spelled by a path of adjacent cells (up, down, left, right) in board, using each cell at most once.',
      constraints: ['1 ≤ rows, cols ≤ 6', '1 ≤ len(word) ≤ 15'],
      sig: { name: 'exist', params: [['board', 'char[][]'], ['word', 'String']], returns: 'boolean' },
      tests: [
        { args: [[['A', 'B', 'C', 'E'], ['S', 'F', 'C', 'S'], ['A', 'D', 'E', 'E']], 'ABCCED'], expect: true, sample: true },
        { args: [[['A', 'B', 'C', 'E'], ['S', 'F', 'C', 'S'], ['A', 'D', 'E', 'E']], 'SEE'], expect: true },
        { args: [[['A', 'B', 'C', 'E'], ['S', 'F', 'C', 'S'], ['A', 'D', 'E', 'E']], 'ABCB'], expect: false, note: 'B would be reused' },
        { args: [[['a']], 'a'], expect: true }, { args: [[['a', 'b'], ['c', 'd']], 'abdc'], expect: true }, { args: [[['a', 'b'], ['c', 'd']], 'abcd'], expect: false },
      ],
      hints: ['Try every cell as the start.', 'From a cell, recurse into the four neighbours for the next letter.', 'Mark the cell while it is on the path; restore it afterwards.'],
      approaches: [{ title: 'Mark and unmark', idea: 'DFS with the board as the visited set.', code: String.raw`class Solution:
    def exist(self, board: List[List[str]], word: str) -> bool:
        R, C = len(board), len(board[0])

        def go(r, c, i):
            if i == len(word):
                return True
            if not (0 <= r < R and 0 <= c < C) or board[r][c] != word[i]:
                return False
            board[r][c] = "#"
            found = go(r + 1, c, i + 1) or go(r - 1, c, i + 1) or go(r, c + 1, i + 1) or go(r, c - 1, i + 1)
            board[r][c] = word[i]
            return found

        return any(go(r, c, 0) for r in range(R) for c in range(C))`, time: 'O(R · C · 3ᴸ)', space: 'O(L)' }],
      expected: { time: 'O(R · C · 3ᴸ)', space: 'O(L)' },
    }),
    problem({
      id: 'bx-partition', title: 'Cut into palindromes', difficulty: 'medium', concepts: ['backtracking', 'strings'],
      statement: 'Split s into pieces so that every piece is a palindrome. Return every such split. The order of the splits does not matter; each split keeps the pieces in order.',
      constraints: ['1 ≤ len(s) ≤ 12'],
      sig: { name: 'partition', params: [['s', 'String']], returns: 'List<List<String>>' },
      compare: 'unordered',
      tests: [
        { args: ['aab'], expect: [['a', 'a', 'b'], ['aa', 'b']], sample: true }, { args: ['a'], expect: [['a']] },
        { args: ['ab'], expect: [['a', 'b']] }, { args: ['aba'], expect: [['a', 'b', 'a'], ['aba']] },
        { args: ['aaa'], expect: [['a', 'a', 'a'], ['a', 'aa'], ['aa', 'a'], ['aaa']] },
      ],
      hints: ['Choose the first piece, then split the rest.', 'Only recurse when the first piece is a palindrome.', 'When nothing is left, record the pieces.'],
      approaches: [{ title: 'Try every palindromic first piece', idea: 'Backtrack on the end index.', code: String.raw`class Solution:
    def partition(self, s: str) -> List[List[str]]:
        out, path = [], []

        def go(start):
            if start == len(s):
                out.append(path[:])
                return
            for end in range(start + 1, len(s) + 1):
                piece = s[start:end]
                if piece == piece[::-1]:
                    path.append(piece)
                    go(end)
                    path.pop()

        go(0)
        return out`, time: 'O(n · 2ⁿ)', space: 'O(n)' }],
      expected: { time: 'O(n · 2ⁿ)', space: 'O(n)' },
    }),
    problem({
      id: 'bx-queens', title: 'Count the queen layouts', difficulty: 'hard', concepts: ['backtracking'],
      statement: 'Return the number of ways to place n queens on an n × n board so that no two attack each other (no shared row, column or diagonal).',
      constraints: ['1 ≤ n ≤ 9'],
      sig: { name: 'totalNQueens', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [4], expect: 2, sample: true }, { args: [1], expect: 1 }, { args: [2], expect: 0 }, { args: [3], expect: 0 },
        { args: [5], expect: 10 }, { args: [8], expect: 92 },
      ],
      hints: ['One queen per row: choose its column.', 'Keep sets of used columns, r − c and r + c.', 'Count when every row has a queen.'],
      approaches: [{ title: 'Row by row with sets', idea: 'O(1) attack checks.', code: String.raw`class Solution:
    def totalNQueens(self, n: int) -> int:
        cols, d1, d2 = set(), set(), set()

        def go(r):
            if r == n:
                return 1
            total = 0
            for c in range(n):
                if c in cols or r - c in d1 or r + c in d2:
                    continue
                cols.add(c); d1.add(r - c); d2.add(r + c)
                total += go(r + 1)
                cols.remove(c); d1.remove(r - c); d2.remove(r + c)
            return total

        return go(0)`, time: 'O(n!)', space: 'O(n)' }],
      expected: { time: 'O(n!)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bx-a-1', 'Two queens at (r1, c1) and (r2, c2) share a "\\" diagonal when…', ['r1 + c1 == r2 + c2', 'r1 − c1 == r2 − c2', 'r1 == c2', 'c1 == c2'], 1, 'Moving down-right adds 1 to both r and c, so r − c stays fixed.', 'backtracking'),
      choice('bx-a-2', 'In grid backtracking, marking a cell means…', ['it is blocked forever', 'it is on the current path', 'it is the answer', 'it was never visited'], 1, 'Unmark when you leave so other paths can use it.', 'backtracking'),
      output('bx-a-3', 'What does this print?', String.raw`s = "abba"
pieces = [s[0:i] for i in range(1, len(s) + 1) if s[0:i] == s[0:i][::-1]]
print(pieces)`, "['a', 'abba']", 'Palindromic prefixes: "a" and "abba".', 'strings'),
      choice('bx-a-4', 'Word search tries each of R · C starts. Each later step has at most how many new directions?', ['4', '3 (it cannot go back where it came from)', '8', '1'], 1, 'Hence O(R · C · 3ᴸ).', 'backtracking'),
    ],
    problems: ['bx-word-search'],
  },
  takeaways: [
    'Reject early, mark, recurse, unmark.',
    'Columns and r − c, r + c sets make queen checks O(1).',
    'Partitioning: try every valid first piece, recurse on the rest.',
  ],
  sources: [{ title: 'Wirth, Algorithms + Data Structures = Programs (1976), §3.5 (the eight queens problem)' }],
  morePractice: [
    lc('letter-combinations-of-a-phone-number', 'Letter Combinations of a Phone Number', 'Medium'),
    lc('word-search', 'Word Search', 'Medium'),
    lc('palindrome-partitioning', 'Palindrome Partitioning', 'Medium'),
    lc('n-queens', 'N-Queens', 'Hard', 'Sets for columns, r − c and r + c.'),
  ],
}

// ---------- dynamic programming ----------

export const dpMethod: Topic = {
  id: 'dp-method',
  title: 'The DP method, and 1-D problems',
  summary: 'DP is recursion plus memory. Four questions get you from problem to code.',
  tagline: 'Recursion plus memory',
  hook: { big: '2ⁿ → n', small: 'calls for Fibonacci-style recursion once each answer is remembered.' },
  terms: [
    { term: 'State', def: 'What dp[i] means, in one sentence.' },
    { term: 'Recurrence', def: 'How dp[i] follows from smaller states.' },
    { term: 'Memoisation', def: 'Caching a recursive function’s results (top-down).' },
    { term: 'Tabulation', def: 'Filling a table from the base cases up (bottom-up).' },
  ],
  minutes: 55,
  difficulty: 'medium',
  prerequisites: ['bt-template'],
  objectives: [
    'Answer the four questions: state, recurrence, base cases, order',
    'Write a memoised recursion, then convert it to a table',
    'Shrink a 1-D table to two variables when only the last values are needed',
  ],
  concepts: ['dynamic-programming'],
  steps: {
    understand: [
      p('DP is recursion plus memory. When a recursive solution solves the same subproblem many times, store each answer once and reuse it.'),
      ol(['State: what does dp[i] mean, in one sentence? ("the most money robbing houses 0..i")', 'Recurrence: how does dp[i] follow from smaller states? (rob i or skip it: max(dp[i−1], dp[i−2] + nums[i]))', 'Base cases: the smallest states you know directly.', 'Order and answer: fill so dependencies come first; say which cell holds the answer.'], 'Four questions'),
    ],
    logic: [
      tip('Memoise first', 'In an interview, write the memoised recursion first. It is closest to how you think. Convert it to a table only if asked, or to save stack space. When dp[i] only needs the last one or two values, keep two variables instead of an array.'),
      ul(['"Minimum / maximum / number of ways"', 'Choices at each step whose effects overlap later', 'Greedy fails on a small counterexample'], 'Spot it when'),
    ],
    java: [
      py('Top-down first (memoised recursion), then bottom-up', String.raw`from functools import cache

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
    return -1 if dp[amount] == float('inf') else dp[amount]

print(coin_change([1, 2, 5], 11), coin_change_table([1, 2, 5], 11), coin_change_table([2], 3))`, '3 3 -1'),
      py('Two variables instead of an array', String.raw`def rob(nums):
    prev2, prev1 = 0, 0            # dp[i-2], dp[i-1]
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1

print(rob([2, 7, 9, 3, 1]))`, '12'),
    ],
    dryrun: [
      trace(['i', 'nums[i]', 'dp[i] = max(dp[i−1], dp[i−2] + nums[i])'], [['0', '2', '2'], ['1', '7', 'max(2, 0 + 7) = 7'], ['2', '9', 'max(7, 2 + 9) = 11'], ['3', '3', 'max(11, 7 + 3) = 11'], ['4', '1', 'max(11, 11 + 1) = 12']], 'House robber on [2, 7, 9, 3, 1]'),
      q(choice('dp-dry-1', 'Without @cache, how many calls does the plain recursion for Fibonacci(n) make?', ['O(n)', 'O(n²)', 'exponential, about 1.6ⁿ', 'O(log n)'], 2, 'Each call branches twice and the same values are recomputed.', 'dynamic-programming')),
    ],
    complexity: [
      p('Cost = number of states × work per state. Coin change: amount states × len(coins) choices = O(amount · len(coins)).'),
      table(['Problem', 'States', 'Per state', 'Total'], [['Climbing stairs', 'n', 'O(1)', 'O(n), O(1) space'], ['House robber', 'n', 'O(1)', 'O(n), O(1) space'], ['Coin change', 'amount', 'len(coins)', 'O(amount · k)'], ['Word break', 'n', 'O(n) slices', 'O(n²) to O(n³)']]),
    ],
    practise: [
      q(output('dp-p-1', 'What does this print?', String.raw`from functools import cache
calls = 0
@cache
def ways(n):
    global calls
    calls += 1
    return 1 if n <= 1 else ways(n - 1) + ways(n - 2)
print(ways(10), calls)`, '89 11', 'Each n from 0 to 10 is computed once.', 'dynamic-programming')),
      q(choice('dp-p-2', 'dp[i] = "can s[:i] be split into dictionary words?" The base case is…', ['dp[0] = False', 'dp[0] = True (the empty prefix)', 'dp[1] = True', 'dp[n] = True'], 1, 'The empty string is trivially split; every real split builds on it.', 'dynamic-programming')),
    ],
  },
  mistakes: [
    'Not writing down what dp[i] means before coding.',
    'Using a mutable default or global cache across test cases.',
    'Deep recursion on n = 10⁵ (use a table).',
    'Returning inf instead of −1 when there is no answer.',
  ],
  interview: [
    { q: 'Top-down or bottom-up?', a: 'Top-down is easier to derive and computes only needed states; bottom-up avoids recursion limits and allows space savings.' },
    { q: 'How do you know it is DP and not greedy?', a: 'Find a small case where the locally best choice loses. If one exists, you need to consider all choices: DP.' },
  ],
  problems: [
    problem({
      id: 'dp-rob', title: 'Rob without alarms', difficulty: 'medium', concepts: ['dynamic-programming'],
      statement: 'nums[i] is the money in house i along a street. Robbing two adjacent houses sets off an alarm. Return the most money you can take.',
      constraints: ['1 ≤ len(nums) ≤ 100', '0 ≤ nums[i] ≤ 400'],
      sig: { name: 'rob', params: [['nums', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3, 1]], expect: 4, sample: true }, { args: [[2, 7, 9, 3, 1]], expect: 12 }, { args: [[5]], expect: 5 },
        { args: [[2, 1]], expect: 2 }, { args: [[2, 1, 1, 2]], expect: 4, note: 'skip two in a row' },
      ],
      hints: ['At house i, you either rob it or skip it.', 'Rob: nums[i] + best up to i − 2. Skip: best up to i − 1.', 'Only the last two answers matter: keep two variables.'],
      approaches: [{ title: 'Two variables', idea: 'dp[i] = max(dp[i−1], dp[i−2] + nums[i]).', code: String.raw`class Solution:
    def rob(self, nums: List[int]) -> int:
        prev2 = prev1 = 0
        for x in nums:
            prev2, prev1 = prev1, max(prev1, prev2 + x)
        return prev1`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'dp-coins', title: 'Fewest coins', difficulty: 'medium', concepts: ['dynamic-programming'],
      statement: 'Given coin values (unlimited supply of each) and an amount, return the fewest coins that add up to the amount, or −1 if it cannot be made.',
      constraints: ['1 ≤ len(coins) ≤ 12', '0 ≤ amount ≤ 10⁴'],
      sig: { name: 'coinChange', params: [['coins', 'int[]'], ['amount', 'int']], returns: 'int' },
      tests: [
        { args: [[1, 2, 5], 11], expect: 3, sample: true }, { args: [[2], 3], expect: -1 }, { args: [[1], 0], expect: 0 },
        { args: [[1, 3, 4], 6], expect: 2, note: 'greedy would take 4 + 1 + 1' }, { args: [[186, 419, 83, 408], 6249], expect: 20 },
      ],
      hints: ['Greedy (largest coin first) fails: try coins [1, 3, 4] and amount 6.', 'dp[a] = fewest coins for amount a; dp[0] = 0.', 'dp[a] = 1 + min(dp[a − c]) over coins c ≤ a.'],
      approaches: [{ title: 'Bottom-up table', idea: 'Unbounded knapsack over amounts.', code: String.raw`class Solution:
    def coinChange(self, coins: List[int], amount: int) -> int:
        INF = amount + 1
        dp = [0] + [INF] * amount
        for a in range(1, amount + 1):
            for c in coins:
                if c <= a and dp[a - c] + 1 < dp[a]:
                    dp[a] = dp[a - c] + 1
        return dp[amount] if dp[amount] < INF else -1`, time: 'O(amount · k)', space: 'O(amount)' }],
      expected: { time: 'O(amount · k)', space: 'O(amount)' },
    }),
    problem({
      id: 'dp-word-break', title: 'Split into words', difficulty: 'medium', concepts: ['dynamic-programming', 'strings'],
      statement: 'Return True if s can be split into a sequence of one or more words from words (a word may be used many times).',
      constraints: ['1 ≤ len(s) ≤ 300', '1 ≤ len(words) ≤ 1000'],
      sig: { name: 'wordBreak', params: [['s', 'String'], ['words', 'String[]']], returns: 'boolean' },
      tests: [
        { args: ['leetcode', ['leet', 'code']], expect: true, sample: true }, { args: ['applepenapple', ['apple', 'pen']], expect: true },
        { args: ['catsandog', ['cats', 'dog', 'sand', 'and', 'cat']], expect: false }, { args: ['a', ['b']], expect: false },
        { args: ['aaaa', ['a', 'aa']], expect: true },
      ],
      hints: ['dp[i]: can s[:i] be split?', 'dp[0] is True (the empty prefix).', 'dp[i] is True if some j < i has dp[j] and s[j:i] in the word set.'],
      approaches: [{ title: 'Prefix DP', idea: 'Try every last word.', code: String.raw`class Solution:
    def wordBreak(self, s: str, words: List[str]) -> bool:
        vocab = set(words)
        longest = max(len(w) for w in words)
        dp = [True] + [False] * len(s)
        for i in range(1, len(s) + 1):
            for j in range(max(0, i - longest), i):
                if dp[j] and s[j:i] in vocab:
                    dp[i] = True
                    break
        return dp[len(s)]`, time: 'O(n · L²)', space: 'O(n)', tradeoff: 'L is the longest word; only the last L positions can start the final word.' }],
      expected: { time: 'O(n²)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('dp-a-1', 'The first thing to write down for a DP problem is…', ['the loops', 'what dp[i] means', 'the answer', 'the base case'], 1, 'Everything else follows from the state’s meaning.', 'dynamic-programming'),
      choice('dp-a-2', 'DP total cost is…', ['states + choices', 'states × work per state', 'always O(n²)', 'always O(n)'], 1, 'Each state is solved once.', 'dynamic-programming'),
      output('dp-a-3', 'What does this print?', String.raw`dp = [1, 1]
for i in range(2, 6):
    dp.append(dp[-1] + dp[-2])
print(dp[5])`, '8', 'Ways to climb 5 stairs taking 1 or 2 steps: 1, 1, 2, 3, 5, 8.', 'dynamic-programming'),
      choice('dp-a-4', 'Coins [1, 3, 4], amount 6. Greedy takes 4 + 1 + 1. The DP answer is…', ['3', '2 (3 + 3)', '1', '6'], 1, 'This is why coin change needs DP.', 'dynamic-programming'),
    ],
    problems: ['dp-coins'],
  },
  takeaways: [
    'State, recurrence, base cases, order.',
    'Memoised recursion first; a table when needed.',
    'Keep two variables when only the last two states matter.',
  ],
  sources: [{ title: 'Bellman, Dynamic Programming (Princeton University Press, 1957)' }, { title: 'Erickson, Algorithms (2019), Ch. 3: Dynamic Programming', url: 'https://jeffe.cs.illinois.edu/teaching/algorithms/' }],
  morePractice: [
    lc('climbing-stairs', 'Climbing Stairs', 'Easy'),
    lc('house-robber', 'House Robber', 'Medium'),
    lc('house-robber-ii', 'House Robber II', 'Medium', 'Run House Robber twice: without the first, without the last.'),
    lc('decode-ways', 'Decode Ways', 'Medium'),
    lc('coin-change', 'Coin Change', 'Medium'),
    lc('word-break', 'Word Break', 'Medium', 'dp[i]: can s[:i] be split?'),
    lc('longest-increasing-subsequence', 'Longest Increasing Subsequence', 'Medium', 'O(n²) DP, or O(n log n) with patience sorting.'),
  ],
}

export const dp2d: Topic = {
  id: 'dp-2d',
  title: '2-D DP: grids, strings, knapsack',
  summary: 'Two indices: positions in two strings, a cell in a grid, or an item and a capacity.',
  tagline: 'Two indices, one table',
  hook: { big: 'm × n', small: 'cells in the table: each answer depends on a few neighbours already filled.' },
  terms: [
    { term: 'dp[i][j]', def: 'The answer for a pair of positions, such as a[i:] and b[j:].' },
    { term: '0/1 knapsack', def: 'Each item is taken at most once, under a capacity.' },
    { term: 'Rolling row', def: 'Keeping only the previous row of the table to save space.' },
  ],
  minutes: 55,
  difficulty: 'hard',
  prerequisites: ['dp-method'],
  objectives: [
    'Recognise the four 2-D families: grids, two strings, knapsack, state machines',
    'Fill a table in an order where dependencies come first',
    'Collapse 0/1 knapsack to one dimension with a downward loop',
  ],
  concepts: ['dynamic-programming', 'strings'],
  steps: {
    understand: [
      p('When the state needs two numbers (positions in two strings, a cell in a grid, or an item and a capacity), the table is 2-D. The four questions are the same.'),
      table(['Family', 'State', 'Examples'], [['Grid paths', 'dp[r][c] = ways or cost to reach (r, c)', 'Unique Paths'], ['Two strings', 'dp[i][j] = answer for a[i:] and b[j:]', 'LCS, Edit Distance'], ['0/1 knapsack', 'dp[i][cap] = best using items i.. with capacity cap', 'Partition Equal Subset Sum, Target Sum'], ['State machine', 'dp[i][holding?]', 'Stock with cooldown']]),
    ],
    logic: [
      key('1-D knapsack', '0/1 knapsack in one dimension: loop capacity downward, so each item is used at most once. Loop it upward and items can be reused (unbounded knapsack, like Coin Change).'),
      ul(['Equal characters: 1 + dp[i + 1][j + 1].', 'Different: max (LCS) or 1 + min of three neighbours (edit distance).', 'Add one extra row and column for the empty suffix.'], 'Two strings'),
    ],
    java: [
      py('Longest common subsequence', String.raw`def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m - 1, -1, -1):
        for j in range(n - 1, -1, -1):
            if a[i] == b[j]:
                dp[i][j] = 1 + dp[i + 1][j + 1]
            else:
                dp[i][j] = max(dp[i + 1][j], dp[i][j + 1])
    return dp[0][0]

print(lcs("abcde", "ace"), lcs("abc", "def"))`, '3 0'),
      py('0/1 knapsack in one row: can we reach each sum?', String.raw`def reachable(nums, target):
    can = [True] + [False] * target
    for x in nums:
        for s in range(target, x - 1, -1):     # downward: each x used once
            can[s] = can[s] or can[s - x]
    return can

print(reachable([1, 5, 11, 5], 11)[11], reachable([2], 4)[4])`, 'True False'),
    ],
    dryrun: [
      trace(['', '""', 'r', 'o', 's'], [['""', '0', '1', '2', '3'], ['h', '1', '1', '2', '3'], ['o', '2', '2', '1', '2'], ['r', '3', '2', '2', '2'], ['s', '4', '3', '3', '2'], ['e', '5', '4', '4', '3']], 'Edit distance prefixes: "horse" (rows) → "ros" (columns); answer 3'),
      q(choice('d2-dry-1', 'In 1-D 0/1 knapsack, what goes wrong if capacity loops upward?', ['Nothing', 'An item can be counted several times (it becomes unbounded knapsack)', 'It is slower', 'It crashes'], 1, 'can[s − x] may already include x from this same pass.', 'dynamic-programming')),
    ],
    complexity: [
      table(['Problem', 'Time', 'Space (rolling)'], [['Unique paths m × n', 'O(m · n)', 'O(n)'], ['LCS / edit distance', 'O(m · n)', 'O(min(m, n))'], ['Subset sum to T', 'O(n · T)', 'O(T)']]),
    ],
    practise: [
      q(output('d2-p-1', 'What does this print?', String.raw`m, n = 3, 3
dp = [[1] * n for _ in range(m)]
for r in range(1, m):
    for c in range(1, n):
        dp[r][c] = dp[r - 1][c] + dp[r][c - 1]
print(dp[-1][-1])`, '6', 'Paths in a 3 × 3 grid moving right or down: C(4, 2) = 6.', 'dynamic-programming')),
      q(choice('d2-p-2', 'Edit distance, characters differ: dp = 1 + min of which three?', ['insert, delete, replace neighbours', 'only the diagonal', 'the row above twice', 'the whole row'], 0, 'Insert, delete or replace: min of three neighbours + 1.', 'dynamic-programming')),
    ],
  },
  mistakes: [
    'Forgetting the extra row and column for empty prefixes or suffixes.',
    'Building the table as [[0] * n] * m (every row is the same list).',
    'Looping 0/1 knapsack capacity upward.',
    'Filling cells before the cells they depend on.',
  ],
  interview: [
    { q: 'How do you cut LCS to O(n) space?', a: 'Each row only reads the row below (or above), so keep two rows, or one row plus a saved diagonal value.' },
    { q: 'Partition Equal Subset Sum as knapsack?', a: 'If the total is odd, no. Otherwise ask whether some subset sums to total / 2, with a 1-D boolean table looping downward.' },
  ],
  problems: [
    problem({
      id: 'd2-paths', title: 'Paths across a grid', difficulty: 'medium', concepts: ['dynamic-programming'],
      statement: 'A robot starts at the top-left of an m × n grid and can only move right or down. Return the number of different paths to the bottom-right.',
      constraints: ['1 ≤ m, n ≤ 100'],
      sig: { name: 'uniquePaths', params: [['m', 'int'], ['n', 'int']], returns: 'int' },
      tests: [
        { args: [3, 7], expect: 28, sample: true }, { args: [3, 2], expect: 3 }, { args: [1, 1], expect: 1 }, { args: [7, 3], expect: 28 }, { args: [10, 10], expect: 48620 },
      ],
      hints: ['Paths to a cell = paths to the cell above + paths to the cell on the left.', 'The first row and column have exactly one path each.', 'One row is enough: row[c] += row[c − 1].'],
      approaches: [{ title: 'Rolling row', idea: 'dp[r][c] = dp[r − 1][c] + dp[r][c − 1].', code: String.raw`class Solution:
    def uniquePaths(self, m: int, n: int) -> int:
        row = [1] * n
        for _ in range(1, m):
            for c in range(1, n):
                row[c] += row[c - 1]
        return row[-1]`, time: 'O(m · n)', space: 'O(n)' }],
      expected: { time: 'O(m · n)', space: 'O(n)' },
    }),
    problem({
      id: 'd2-partition', title: 'Two equal halves', difficulty: 'medium', concepts: ['dynamic-programming'],
      statement: 'Return True if nums can be split into two groups with equal sums (every number goes into exactly one group).',
      constraints: ['1 ≤ len(nums) ≤ 200', '1 ≤ nums[i] ≤ 100'],
      sig: { name: 'canPartition', params: [['nums', 'int[]']], returns: 'boolean' },
      tests: [
        { args: [[1, 5, 11, 5]], expect: true, sample: true }, { args: [[1, 2, 3, 5]], expect: false }, { args: [[1, 1]], expect: true },
        { args: [[2]], expect: false }, { args: [[3, 3, 3, 4, 5]], expect: true }, { args: [[1, 2, 5]], expect: false, note: 'even total is not enough' },
      ],
      hints: ['An odd total cannot be split.', 'Otherwise: is there a subset that sums to total / 2?', '1-D boolean table over sums, looping each number downward.'],
      approaches: [{ title: 'Subset sum, 1-D', idea: '0/1 knapsack on reachable sums.', code: String.raw`class Solution:
    def canPartition(self, nums: List[int]) -> bool:
        total = sum(nums)
        if total % 2:
            return False
        half = total // 2
        can = [True] + [False] * half
        for x in nums:
            for s in range(half, x - 1, -1):
                if can[s - x]:
                    can[s] = True
        return can[half]`, time: 'O(n · S)', space: 'O(S)' }],
      expected: { time: 'O(n · S)', space: 'O(S)' },
    }),
    problem({
      id: 'd2-edit', title: 'Fewest edits', difficulty: 'hard', concepts: ['dynamic-programming', 'strings'],
      statement: 'Return the minimum number of single-character edits (insert, delete or replace) needed to turn a into b.',
      constraints: ['0 ≤ len(a), len(b) ≤ 500'],
      sig: { name: 'minDistance', params: [['a', 'String'], ['b', 'String']], returns: 'int' },
      tests: [
        { args: ['horse', 'ros'], expect: 3, sample: true }, { args: ['intention', 'execution'], expect: 5 }, { args: ['', 'a'], expect: 1 },
        { args: ['abc', 'abc'], expect: 0 }, { args: ['kitten', 'sitting'], expect: 3 },
      ],
      hints: ['dp[i][j] = edits to turn a[:i] into b[:j].', 'Row 0 and column 0: turning into or from the empty string costs its length.', 'Equal last characters: dp[i−1][j−1]; otherwise 1 + min(insert, delete, replace).'],
      approaches: [{ title: 'Prefix table', idea: 'Min of three neighbours + 1.', code: String.raw`class Solution:
    def minDistance(self, a: str, b: str) -> int:
        m, n = len(a), len(b)
        dp = [[0] * (n + 1) for _ in range(m + 1)]
        for i in range(m + 1):
            dp[i][0] = i
        for j in range(n + 1):
            dp[0][j] = j
        for i in range(1, m + 1):
            for j in range(1, n + 1):
                if a[i - 1] == b[j - 1]:
                    dp[i][j] = dp[i - 1][j - 1]
                else:
                    dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
        return dp[m][n]`, time: 'O(m · n)', space: 'O(m · n)' }],
      expected: { time: 'O(m · n)', space: 'O(m · n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('d2-a-1', 'LCS with a[i] == b[j]: dp[i][j] =', ['dp[i + 1][j]', '1 + dp[i + 1][j + 1]', 'max(dp[i + 1][j], dp[i][j + 1])', '0'], 1, 'Match both characters and move past them.', 'dynamic-programming'),
      choice('d2-a-2', 'To use each item at most once in 1-D knapsack, loop capacity…', ['upward', 'downward', 'either way', 'twice'], 1, 'Downward reads only last item’s values.', 'dynamic-programming'),
      output('d2-a-3', 'What does this print?', String.raw`grid = [[0] * 3] * 2
grid[0][0] = 9
print(grid[1][0])`, '9', 'Both rows are the same list object: build rows with a comprehension.', 'dynamic-programming'),
      choice('d2-a-4', 'Stock with cooldown is which 2-D family?', ['grid paths', 'two strings', 'knapsack', 'state machine (holding, sold, resting)'], 3, 'The second index is the state you are in that day.', 'dynamic-programming'),
    ],
    problems: ['d2-edit'],
  },
  takeaways: [
    'Grids, two strings, knapsack, state machines.',
    'Extra row and column for empty prefixes; fill dependencies first.',
    '0/1 knapsack in 1-D: capacity loops downward.',
  ],
  sources: [{ title: 'Wagner and Fischer, The String-to-String Correction Problem (JACM, 1974)' }, { title: 'Cormen et al., Introduction to Algorithms 4th ed., Ch. 14 (dynamic programming)' }],
  morePractice: [
    lc('unique-paths', 'Unique Paths', 'Medium'),
    lc('longest-common-subsequence', 'Longest Common Subsequence', 'Medium'),
    lc('partition-equal-subset-sum', 'Partition Equal Subset Sum', 'Medium', 'Subset sum to total / 2.'),
    lc('target-sum', 'Target Sum', 'Medium'),
    lc('best-time-to-buy-and-sell-stock-with-cooldown', 'Best Time to Buy and Sell Stock with Cooldown', 'Medium', 'States: holding, sold, resting.'),
    lc('edit-distance', 'Edit Distance', 'Medium', 'Insert, delete or replace: min of three neighbours + 1.'),
  ],
}

export const BACKTRACKING = [btTemplate, btSearch]
export const DP = [dpMethod, dp2d]
