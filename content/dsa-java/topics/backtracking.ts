import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

/** Expected outputs for the larger tests, generated rather than typed. */
function parens(n: number): string[] {
  const out: string[] = []
  const go = (s: string, open: number, close: number) => {
    if (s.length === 2 * n) { out.push(s); return }
    if (open < n) go(s + '(', open + 1, close)
    if (close < open) go(s + ')', open, close + 1)
  }
  go('', 0, 0)
  return out
}
function noOnes(n: number): string[] {
  const out: string[] = []
  const go = (s: string) => {
    if (s.length === n) { out.push(s); return }
    go(s + '0')
    if (!s.endsWith('1')) go(s + '1')
  }
  go('')
  return out
}

export const btTemplate: Topic = {
  id: 'bt-template',
  title: 'Choose, explore, unchoose',
  summary: 'Build a solution one choice at a time; when a path can’t work, undo the last choice and try the next.',
  tagline: 'Try, recurse, undo',
  hook: { big: '3 lines', small: 'at the heart of every backtracking solution: choose, explore, unchoose.' },
  terms: [
    { term: 'State', def: 'The partial solution built so far (a path, a board, a set).' },
    { term: 'Choice', def: 'One way to extend the state.' },
    { term: 'Backtrack', def: 'Undo the last choice so the state is ready for the next one.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['recursion-trees'],
  objectives: [
    'Write the choose / explore / unchoose template',
    'Copy the path when recording a solution',
    'Estimate the size of the search tree',
  ],
  concepts: ['backtracking', 'recursion'],
  steps: {
    understand: [
      p('Backtracking explores a tree of decisions. At each node you try every allowed choice: add it to the state, recurse, then remove it. Leaves that satisfy the goal are recorded.'),
      table(['Part', 'In code'], [
        ['Goal check', 'if (path is complete) { record a copy; return; }'],
        ['Choices', 'for each option still allowed'],
        ['Choose', 'path.add(option); mark it used'],
        ['Explore', 'recurse'],
        ['Unchoose', 'path.remove(last); unmark it'],
      ]),
      key('Copy when recording', 'result.add(path) stores a reference to the one list you keep changing; at the end every entry is empty. Store new ArrayList<>(path).'),
    ],
    logic: [
      ul([
        'One shared path, mutated and restored, is O(depth) memory.',
        'Search tree size ≈ (choices per level)^(depth): fine for n ≤ ~20.',
        'Prune early: stop a branch as soon as it can’t lead to a solution.',
      ]),
      warn('Forgetting to unchoose', 'Without the undo, later branches see leftovers from earlier ones and the results are wrong.'),
    ],
    java: [
      java('All binary strings of length n', String.raw`import java.util.*;

public class Main {
    static List<String> out = new ArrayList<>();

    static void build(StringBuilder path, int n) {
        if (path.length() == n) { out.add(path.toString()); return; }   // goal: record a copy
        for (char c : new char[]{'0', '1'}) {
            path.append(c);                       // choose
            build(path, n);                       // explore
            path.deleteCharAt(path.length() - 1); // unchoose
        }
    }

    public static void main(String[] args) {
        build(new StringBuilder(), 3);
        System.out.println(out);
    }
}`, '[000, 001, 010, 011, 100, 101, 110, 111]'),
    ],
    dryrun: [
      trace(['Path', 'Action'], [['""', 'choose 0'], ['"0"', 'choose 0'], ['"00"', 'choose 0 → "000" recorded, undo'], ['"00"', 'choose 1 → "001" recorded, undo'], ['"0"', 'undo; choose 1'], ['"01"', '…']]),
      q(output('bt-dry-1', 'What does this print?', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<List<Integer>> res = new ArrayList<>();
        List<Integer> path = new ArrayList<>();
        path.add(1); res.add(path);
        path.add(2); res.add(path);
        path.clear();
        System.out.println(res);
    }
}`, '[[], []]', 'Both entries are the same list object, now cleared. Copy when recording.', 'backtracking')),
    ],
    complexity: [p('Time is the number of nodes in the search tree times the work per node, usually exponential: 2ⁿ for subsets, n! for permutations. Extra space is the recursion depth plus the output.')],
    practise: [
      q(choice('bt-p-1', 'The “unchoose” step exists to…', ['speed things up', 'restore the state for the next choice', 'record a solution', 'end the recursion'], 1, 'The shared state must look as it did before the choice.', 'backtracking')),
      q(choice('bt-p-2', 'Generating all strings of length n over {a, b, c} makes how many leaves?', ['3n', 'n³', '3ⁿ', 'n!'], 2, 'Three choices at each of n levels.', 'backtracking')),
    ],
  },
  mistakes: [
    'Adding the shared path instead of a copy.',
    'Missing the undo.',
    'No pruning when the tree is huge.',
  ],
  interview: [{ q: 'Backtracking vs brute force?', a: 'Both explore possibilities, but backtracking builds them incrementally and abandons a branch the moment it can’t succeed.' }],
  problems: [
    problem({
      id: 'bt-binary', title: 'Binary strings without consecutive 1s', difficulty: 'medium', concepts: ['backtracking'],
      statement: 'Return all binary strings of length n that contain no "11", in lexicographic order.',
      constraints: ['1 ≤ n ≤ 15'],
      sig: { name: 'generate', params: [['n', 'int']], returns: 'List<String>' },
      tests: [
        { args: [3], expect: ['000', '001', '010', '100', '101'], sample: true }, { args: [1], expect: ['0', '1'] }, { args: [2], expect: ['00', '01', '10'] },
        { args: [4], expect: ['0000', '0001', '0010', '0100', '0101', '1000', '1001', '1010'] }, { args: [5], expect: noOnes(5) },
      ],
      hints: ['Choose 0 or 1 at each position.', 'Prune: don’t append 1 if the last char is 1.', 'Try 0 before 1 for lexicographic order.'],
      approaches: [{ title: 'Backtracking with a prune', idea: 'Skip the choice that would make "11".', code: String.raw`import java.util.*;

class Solution {
    public List<String> generate(int n) {
        List<String> out = new ArrayList<>();
        go(new StringBuilder(), n, out);
        return out;
    }

    private void go(StringBuilder sb, int n, List<String> out) {
        if (sb.length() == n) { out.add(sb.toString()); return; }
        sb.append('0'); go(sb, n, out); sb.deleteCharAt(sb.length() - 1);
        if (sb.length() == 0 || sb.charAt(sb.length() - 1) != '1') {
            sb.append('1'); go(sb, n, out); sb.deleteCharAt(sb.length() - 1);
        }
    }
}`, time: 'O(F(n) · n)', space: 'O(n)' }],
      expected: { time: 'O(output · n)', space: 'O(n)' },
    }),
    problem({
      id: 'bt-parens', title: 'Generate parentheses', difficulty: 'medium', concepts: ['backtracking'],
      statement: 'Return all strings of n pairs of balanced parentheses, in lexicographic order ("(" before ")").',
      constraints: ['1 ≤ n ≤ 8'],
      sig: { name: 'generate', params: [['n', 'int']], returns: 'List<String>' },
      tests: [
        { args: [3], expect: ['((()))', '(()())', '(())()', '()(())', '()()()'], sample: true }, { args: [1], expect: ['()'] }, { args: [2], expect: ['(())', '()()'] },
        { args: [4], expect: parens(4) },
        { args: [5], expect: parens(5) },
      ],
      hints: ['Track how many "(" and ")" you have used.', 'You may add "(" while open < n.', 'You may add ")" while close < open.'],
      approaches: [{ title: 'Count-guided backtracking', idea: 'Only valid prefixes are ever built.', code: String.raw`import java.util.*;

class Solution {
    public List<String> generate(int n) {
        List<String> out = new ArrayList<>();
        go(new StringBuilder(), 0, 0, n, out);
        return out;
    }

    private void go(StringBuilder sb, int open, int close, int n, List<String> out) {
        if (sb.length() == 2 * n) { out.add(sb.toString()); return; }
        if (open < n) { sb.append('('); go(sb, open + 1, close, n, out); sb.deleteCharAt(sb.length() - 1); }
        if (close < open) { sb.append(')'); go(sb, open, close + 1, n, out); sb.deleteCharAt(sb.length() - 1); }
    }
}`, time: 'O(Catalan(n) · n)', space: 'O(n)' }],
      expected: { time: 'O(Cₙ · n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bt-a-1', 'The three steps of backtracking are…', ['sort, search, return', 'choose, explore, unchoose', 'divide, conquer, merge', 'push, pop, peek'], 1, 'Try a choice, recurse, undo it.', 'backtracking'),
      choice('bt-a-2', 'Why store new ArrayList<>(path) instead of path?', ['Speed', 'path keeps changing; a copy freezes this solution', 'Java requires it', 'To sort it'], 1, 'Otherwise every stored entry is the same list.', 'backtracking'),
      choice('bt-a-3', 'Pruning means…', ['deleting results', 'abandoning a branch that can’t lead to a solution', 'sorting the input', 'memoising'], 1, 'It cuts whole subtrees.', 'backtracking'),
      output('bt-a-4', 'How many strings does this print?', String.raw`public class Main {
    static int c = 0;
    static void go(int depth) { if (depth == 4) { c++; return; } go(depth + 1); go(depth + 1); }
    public static void main(String[] args) { go(0); System.out.println(c); }
}`, '16', 'Two choices at each of 4 levels: 2⁴.', 'backtracking'),
    ],
    problems: ['bt-parens'],
  },
  takeaways: [
    'Choose, explore, unchoose.',
    'Record a copy of the path.',
    'Prune as early as you can.',
  ],
  sources: [{ title: 'Skiena, The Algorithm Design Manual 3rd ed., §9.1' }],
}

export const subsetsPermutations: Topic = {
  id: 'subsets-permutations',
  title: 'Subsets, permutations, combinations',
  summary: 'The three classic generators: include-or-skip for subsets, used[] for permutations, a start index for combinations.',
  tagline: 'Three shapes of search',
  hook: { big: '2ⁿ, n!, C(n, k)', small: 'how many each generator produces.' },
  terms: [
    { term: 'Subset', def: 'Any selection of elements, order ignored.' },
    { term: 'Permutation', def: 'An ordering of all elements.' },
    { term: 'Combination', def: 'A selection of exactly k elements, order ignored.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['bt-template'],
  objectives: [
    'Generate subsets, permutations and k-combinations',
    'Skip duplicates when the input has repeated values',
    'Solve combination-sum style problems',
  ],
  concepts: ['backtracking'],
  steps: {
    understand: [
      table(['Generate', 'Choice at each step', 'Count'], [
        ['Subsets', 'include a[i] or skip it (or: pick any later index)', '2ⁿ'],
        ['Permutations', 'any unused element', 'n!'],
        ['k-combinations', 'any element after the last one picked', 'C(n, k)'],
      ]),
      key('The start index', 'For subsets and combinations, loop from start and recurse with i + 1. That stops [1, 2] and [2, 1] from both appearing.'),
    ],
    logic: [
      ul([
        'Subsets: record the path at every node, then for i = start..n−1 choose a[i] and recurse with i + 1.',
        'Permutations: boolean[] used; for every unused i choose it, recurse, unmark.',
        'Duplicates: sort first; skip a[i] when i > start and a[i] == a[i − 1] (for permutations: when the equal previous one is unused).',
        'Combination sum (reuse allowed): recurse with i instead of i + 1.',
      ]),
      warn('Duplicates in the input', 'Without sorting and skipping, [1, 2, 2] produces [1, 2] twice.'),
    ],
    java: [
      java('Subsets and permutations', String.raw`import java.util.*;

public class Main {
    static void subsets(int[] a, int start, List<Integer> path, List<List<Integer>> out) {
        out.add(new ArrayList<>(path));
        for (int i = start; i < a.length; i++) {
            path.add(a[i]);
            subsets(a, i + 1, path, out);
            path.remove(path.size() - 1);
        }
    }

    static void perms(int[] a, boolean[] used, List<Integer> path, List<List<Integer>> out) {
        if (path.size() == a.length) { out.add(new ArrayList<>(path)); return; }
        for (int i = 0; i < a.length; i++) {
            if (used[i]) continue;
            used[i] = true; path.add(a[i]);
            perms(a, used, path, out);
            path.remove(path.size() - 1); used[i] = false;
        }
    }

    public static void main(String[] args) {
        List<List<Integer>> s = new ArrayList<>(), p = new ArrayList<>();
        subsets(new int[]{1, 2, 3}, 0, new ArrayList<>(), s);
        perms(new int[]{1, 2, 3}, new boolean[3], new ArrayList<>(), p);
        System.out.println(s);
        System.out.println(p);
    }
}`, '[[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]\n[[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]'),
    ],
    dryrun: [
      trace(['Path', 'start', 'Recorded'], [['[]', '0', '[]'], ['[1]', '1', '[1]'], ['[1, 2]', '2', '[1, 2]'], ['[1, 2, 3]', '3', '[1, 2, 3]'], ['[1, 3]', '3', '[1, 3]'], ['[2]', '2', '[2]'], ['…', '', '']]),
      q(choice('sp-dry-1', 'How many subsets does [1, 2, 3, 4] have?', ['8', '12', '16', '24'], 2, '2⁴, including the empty set.', 'backtracking')),
    ],
    complexity: [table(['Generator', 'Time'], [['Subsets', 'O(2ⁿ · n)'], ['Permutations', 'O(n! · n)'], ['k-combinations', 'O(C(n, k) · k)']], 'The · n is copying each result.')],
    practise: [
      q(choice('sp-p-1', 'For combinations, the recursive call passes…', ['i', 'i + 1', 'start + 1', '0'], 1, 'Only later elements may follow, so no reorderings repeat.', 'backtracking')),
      q(choice('sp-p-2', 'Permutations need used[] because…', ['order doesn’t matter', 'each element appears exactly once, at any position', 'it’s faster', 'of duplicates only'], 1, 'Any unused element can go next.', 'backtracking')),
    ],
  },
  mistakes: [
    'Passing start + 1 instead of i + 1.',
    'Forgetting to sort before skipping duplicates.',
    'Recording only at leaves for subsets (misses smaller subsets).',
  ],
  interview: [{ q: 'Subsets without recursion?', a: 'Bitmasks: for mask in 0..2ⁿ − 1, include a[i] when bit i is set.' }],
  problems: [
    problem({
      id: 'sp-subsets-dup', title: 'Subsets with duplicates', difficulty: 'medium', concepts: ['backtracking'],
      statement: 'a may contain duplicates. Return all distinct subsets, in any order (each subset’s elements in any order).',
      constraints: ['1 ≤ n ≤ 10'],
      sig: { name: 'subsets', params: [['a', 'int[]']], returns: 'List<List<Integer>>' },
      compare: 'unordered-nested',
      tests: [
        { args: [[1, 2, 2]], expect: [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]], sample: true }, { args: [[0]], expect: [[], [0]] },
        { args: [[1, 1]], expect: [[], [1], [1, 1]] }, { args: [[3, 1]], expect: [[], [1], [1, 3], [3]] }, { args: [[2, 2, 2]], expect: [[], [2], [2, 2], [2, 2, 2]] },
      ],
      hints: ['Sort so equal values are adjacent.', 'At each level, use each distinct value once.', 'Skip a[i] when i > start and a[i] == a[i − 1].'],
      approaches: [{ title: 'Sorted backtracking with skip', idea: 'One branch per distinct value per level.', code: String.raw`import java.util.*;

class Solution {
    public List<List<Integer>> subsets(int[] a) {
        int[] b = a.clone();
        Arrays.sort(b);
        List<List<Integer>> out = new ArrayList<>();
        go(b, 0, new ArrayList<>(), out);
        return out;
    }

    private void go(int[] a, int start, List<Integer> path, List<List<Integer>> out) {
        out.add(new ArrayList<>(path));
        for (int i = start; i < a.length; i++) {
            if (i > start && a[i] == a[i - 1]) continue;
            path.add(a[i]);
            go(a, i + 1, path, out);
            path.remove(path.size() - 1);
        }
    }
}`, time: 'O(2ⁿ · n)', space: 'O(n)' }],
      expected: { time: 'O(2ⁿ · n)', space: 'O(n)' },
    }),
    problem({
      id: 'sp-combination-sum', title: 'Combination sum', difficulty: 'medium', concepts: ['backtracking'],
      statement: 'Return all combinations of the distinct positive numbers in c that sum to target. Each number may be used any number of times. Order doesn’t matter.',
      constraints: ['1 ≤ c.length ≤ 30', '1 ≤ target ≤ 40'],
      sig: { name: 'combinationSum', params: [['c', 'int[]'], ['target', 'int']], returns: 'List<List<Integer>>' },
      compare: 'unordered-nested',
      tests: [
        { args: [[2, 3, 6, 7], 7], expect: [[2, 2, 3], [7]], sample: true }, { args: [[2, 3, 5], 8], expect: [[2, 2, 2, 2], [2, 3, 3], [3, 5]] },
        { args: [[2], 1], expect: [] }, { args: [[1], 2], expect: [[1, 1]] }, { args: [[7, 3], 6], expect: [[3, 3]] },
      ],
      hints: ['Choose a number, subtract it from the target, recurse.', 'Recurse with the same index i (reuse allowed).', 'Sort and break when c[i] > remaining.'],
      approaches: [{ title: 'Backtracking with reuse', idea: 'Start index stays at i.', code: String.raw`import java.util.*;

class Solution {
    public List<List<Integer>> combinationSum(int[] c, int target) {
        int[] s = c.clone();
        Arrays.sort(s);
        List<List<Integer>> out = new ArrayList<>();
        go(s, 0, target, new ArrayList<>(), out);
        return out;
    }

    private void go(int[] c, int start, int left, List<Integer> path, List<List<Integer>> out) {
        if (left == 0) { out.add(new ArrayList<>(path)); return; }
        for (int i = start; i < c.length && c[i] <= left; i++) {
            path.add(c[i]);
            go(c, i, left - c[i], path, out);
            path.remove(path.size() - 1);
        }
    }
}`, time: 'exponential', space: 'O(target)' }],
      expected: { time: 'O(n^(t/m))', space: 'O(target)' },
    }),
    problem({
      id: 'sp-permutations', title: 'Permutations', difficulty: 'medium', concepts: ['backtracking'],
      statement: 'Return all permutations of the distinct values in a, in any order.',
      constraints: ['1 ≤ n ≤ 7'],
      sig: { name: 'permute', params: [['a', 'int[]']], returns: 'List<List<Integer>>' },
      compare: 'unordered',
      tests: [
        { args: [[1, 2, 3]], expect: [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]], sample: true },
        { args: [[0, 1]], expect: [[0, 1], [1, 0]] }, { args: [[1]], expect: [[1]] },
        { args: [[5, -1]], expect: [[5, -1], [-1, 5]] }, { args: [[1, 2, 3, 4]], expect: [[1, 2, 3, 4], [1, 2, 4, 3], [1, 3, 2, 4], [1, 3, 4, 2], [1, 4, 2, 3], [1, 4, 3, 2], [2, 1, 3, 4], [2, 1, 4, 3], [2, 3, 1, 4], [2, 3, 4, 1], [2, 4, 1, 3], [2, 4, 3, 1], [3, 1, 2, 4], [3, 1, 4, 2], [3, 2, 1, 4], [3, 2, 4, 1], [3, 4, 1, 2], [3, 4, 2, 1], [4, 1, 2, 3], [4, 1, 3, 2], [4, 2, 1, 3], [4, 2, 3, 1], [4, 3, 1, 2], [4, 3, 2, 1]] },
      ],
      hints: ['Any unused element can go next.', 'boolean[] used.', 'Record when the path has n elements.'],
      approaches: [{ title: 'used[] backtracking', idea: 'Try every unused element at each position.', code: String.raw`import java.util.*;

class Solution {
    public List<List<Integer>> permute(int[] a) {
        List<List<Integer>> out = new ArrayList<>();
        go(a, new boolean[a.length], new ArrayList<>(), out);
        return out;
    }

    private void go(int[] a, boolean[] used, List<Integer> path, List<List<Integer>> out) {
        if (path.size() == a.length) { out.add(new ArrayList<>(path)); return; }
        for (int i = 0; i < a.length; i++) {
            if (used[i]) continue;
            used[i] = true; path.add(a[i]);
            go(a, used, path, out);
            path.remove(path.size() - 1); used[i] = false;
        }
    }
}`, time: 'O(n! · n)', space: 'O(n)' }],
      expected: { time: 'O(n! · n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sp-a-1', 'Number of permutations of 5 distinct items:', ['25', '32', '120', '3125'], 2, 'It is 5! = 5 · 4 · 3 · 2 · 1 = 120.', 'backtracking'),
      choice('sp-a-2', 'C(5, 2) = ?', ['10', '20', '25', '32'], 0, 'C(5, 2) = 5 · 4 / 2 = 10.', 'backtracking'),
      choice('sp-a-3', 'Combination sum with unlimited reuse recurses with…', ['i + 1', 'i', '0', 'start'], 1, 'The same number may be picked again.', 'backtracking'),
      output('sp-a-4', 'What does this print?', 'int n = 3, count = 0;\nfor (int mask = 0; mask < (1 << n); mask++) if (Integer.bitCount(mask) == 2) count++;\nSystem.out.println(count);', '3', 'C(3, 2) = 3 masks with two bits set.', 'backtracking'),
    ],
    problems: ['sp-subsets-dup'],
  },
  takeaways: [
    'Subsets: record at every node, recurse with i + 1.',
    'Permutations: used[], record at depth n.',
    'Duplicates: sort, skip equal neighbours at the same level.',
  ],
  sources: [{ title: 'Skiena, The Algorithm Design Manual 3rd ed., §9.3' }],
}

export const pruning: Topic = {
  id: 'pruning',
  title: 'Pruning: N-Queens, Sudoku, word search',
  summary: 'Backtracking on boards and grids, made fast by rejecting bad partial states immediately.',
  tagline: 'Fail fast',
  hook: { big: '8 queens', small: '92 solutions, found by checking only a few thousand boards.' },
  terms: [
    { term: 'Constraint', def: 'A rule every partial solution must obey (no two queens attack).' },
    { term: 'Pruning', def: 'Rejecting a partial state the moment it breaks a constraint.' },
  ],
  minutes: 30,
  difficulty: 'hard',
  prerequisites: ['subsets-permutations', 'matrices'],
  objectives: [
    'Solve N-Queens with column and diagonal sets',
    'Search a word in a grid with visited marking',
    'Explain why pruning changes the running time so much',
  ],
  concepts: ['backtracking'],
  steps: {
    understand: [
      p('N-Queens places one queen per row. Before placing in column c of row r, check the column, the r − c diagonal and the r + c anti-diagonal. If any is taken, skip: the whole subtree below is never explored.'),
      key('O(1) checks', 'Keep boolean arrays cols[n], diag[2n], anti[2n]. Index diag by r − c + n − 1 so it isn’t negative.'),
    ],
    logic: [
      ul([
        'N-Queens: one row per level; try each column; mark, recurse, unmark.',
        'Word search: from each cell matching word[0], DFS to neighbours matching the next letter; mark visited, unmark on return.',
        'Sudoku: pick an empty cell, try digits allowed by its row, column and box.',
        'Order choices well: the most constrained cell first prunes most.',
      ]),
      warn('Unmarking visited cells', 'In word search, a cell used on one path must be free again for other paths. Restore it on the way back.'),
    ],
    java: [
      java('N-Queens count', String.raw`public class Main {
    static int n, count;
    static boolean[] cols, diag, anti;

    static void place(int r) {
        if (r == n) { count++; return; }
        for (int c = 0; c < n; c++) {
            if (cols[c] || diag[r - c + n - 1] || anti[r + c]) continue;   // prune
            cols[c] = diag[r - c + n - 1] = anti[r + c] = true;
            place(r + 1);
            cols[c] = diag[r - c + n - 1] = anti[r + c] = false;
        }
    }

    public static void main(String[] args) {
        for (int size : new int[]{4, 6, 8}) {
            n = size; count = 0;
            cols = new boolean[n]; diag = new boolean[2 * n]; anti = new boolean[2 * n];
            place(0);
            System.out.println(size + " queens: " + count + " solutions");
        }
    }
}`, '4 queens: 2 solutions\n6 queens: 4 solutions\n8 queens: 92 solutions'),
    ],
    dryrun: [
      trace(['Row', 'Try col', 'Blocked by', 'Result'], [['0', '0', '–', 'place'], ['1', '0, 1', 'column, diagonal', 'skip'], ['1', '2', '–', 'place'], ['2', '0–3', 'all blocked', 'backtrack'], ['1', '3', '–', 'place'], ['2', '1', '–', 'place'], ['3', '0–3', 'all blocked', 'backtrack…']], '4-queens, starting with a queen at (0, 0)'),
      q(choice('pr-dry-1', 'Two queens at (1, 3) and (3, 1) share…', ['a column', 'the r − c diagonal', 'the r + c anti-diagonal', 'nothing'], 2, '1 + 3 = 3 + 1 = 4.', 'backtracking')),
    ],
    complexity: [p('Without pruning, placing n queens one per row is nⁿ boards. With column and diagonal pruning it is far less than n!, and in practice tiny for n ≤ 12. Word search: O(R · C · 3ᴸ) for a word of length L.')],
    practise: [
      q(choice('pr-p-1', 'Why index the diagonal array by r − c + n − 1?', ['Speed', 'r − c can be negative', 'It is the anti-diagonal', 'No reason'], 1, 'The shift makes every index 0..2n − 2.', 'backtracking')),
      q(choice('pr-p-2', 'Best order for filling Sudoku cells?', ['Top-left first always', 'The cell with the fewest allowed digits first', 'Random', 'The last cell first'], 1, 'Fewest options means the least branching.', 'backtracking')),
    ],
  },
  mistakes: [
    'Checking conflicts by scanning the board each time (slow).',
    'Not restoring visited cells in grid searches.',
    'Exploring choices that are already known to fail.',
  ],
  interview: [{ q: 'How do you speed up N-Queens further?', a: 'Use bitmasks for columns and diagonals and iterate only over free positions with lowest-bit tricks.' }],
  problems: [
    problem({
      id: 'pr-queens', title: 'Count N-Queens solutions', difficulty: 'hard', concepts: ['backtracking'],
      statement: 'Return how many ways n queens can be placed on an n × n board so that no two attack each other.',
      constraints: ['1 ≤ n ≤ 10'],
      sig: { name: 'totalNQueens', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [4], expect: 2, sample: true }, { args: [1], expect: 1 }, { args: [2], expect: 0 },
        { args: [3], expect: 0 }, { args: [8], expect: 92 },
      ],
      hints: ['One queen per row.', 'Track used columns, diagonals (r − c) and anti-diagonals (r + c).', 'Skip a column if any of the three is used.'],
      approaches: [{ title: 'Row-by-row with O(1) checks', idea: 'Three boolean arrays.', code: String.raw`class Solution {
    private int count;

    public int totalNQueens(int n) {
        count = 0;
        go(0, n, new boolean[n], new boolean[2 * n], new boolean[2 * n]);
        return count;
    }

    private void go(int r, int n, boolean[] cols, boolean[] d, boolean[] a) {
        if (r == n) { count++; return; }
        for (int c = 0; c < n; c++) {
            if (cols[c] || d[r - c + n - 1] || a[r + c]) continue;
            cols[c] = d[r - c + n - 1] = a[r + c] = true;
            go(r + 1, n, cols, d, a);
            cols[c] = d[r - c + n - 1] = a[r + c] = false;
        }
    }
}`, time: 'O(n!) worst', space: 'O(n)' }],
      expected: { time: 'O(n!)', space: 'O(n)' },
    }),
    problem({
      id: 'pr-word-search', title: 'Word search', difficulty: 'medium', concepts: ['backtracking'],
      statement: 'Return true if word can be traced in the letter grid by moving up/down/left/right, using each cell at most once.',
      constraints: ['1 ≤ rows, cols ≤ 6', '1 ≤ |word| ≤ 15'],
      sig: { name: 'exist', params: [['board', 'char[][]'], ['word', 'String']], returns: 'boolean' },
      tests: [
        { args: [[['A', 'B', 'C', 'E'], ['S', 'F', 'C', 'S'], ['A', 'D', 'E', 'E']], 'ABCCED'], expect: true, sample: true },
        { args: [[['A', 'B', 'C', 'E'], ['S', 'F', 'C', 'S'], ['A', 'D', 'E', 'E']], 'ABCB'], expect: false, note: 'B would be reused' },
        { args: [[['A']], 'A'], expect: true }, { args: [[['A', 'B']], 'BA'], expect: true }, { args: [[['A', 'A']], 'AAA'], expect: false },
      ],
      hints: ['Start a DFS from every cell.', 'Match word[k]; mark the cell visited; recurse on neighbours with k + 1.', 'Unmark on return; succeed when k reaches word.length().'],
      approaches: [{ title: 'DFS with visited marking', idea: 'Temporarily overwrite the cell.', code: String.raw`class Solution {
    public boolean exist(char[][] board, String word) {
        for (int r = 0; r < board.length; r++)
            for (int c = 0; c < board[0].length; c++)
                if (dfs(board, word, r, c, 0)) return true;
        return false;
    }

    private boolean dfs(char[][] b, String w, int r, int c, int k) {
        if (k == w.length()) return true;
        if (r < 0 || c < 0 || r >= b.length || c >= b[0].length || b[r][c] != w.charAt(k)) return false;
        char saved = b[r][c];
        b[r][c] = '#';
        boolean found = dfs(b, w, r + 1, c, k + 1) || dfs(b, w, r - 1, c, k + 1)
            || dfs(b, w, r, c + 1, k + 1) || dfs(b, w, r, c - 1, k + 1);
        b[r][c] = saved;
        return found;
    }
}`, time: 'O(R·C·3ᴸ)', space: 'O(L)' }],
      expected: { time: 'O(R·C·3ᴸ)', space: 'O(L)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('pr-a-1', 'How many solutions does 8-Queens have?', ['8', '40', '92', '512'], 2, 'A classic result.', 'backtracking'),
      choice('pr-a-2', 'Queens at (r1, c1) and (r2, c2) share a diagonal when…', ['r1 = r2', 'r1 − c1 = r2 − c2 or r1 + c1 = r2 + c2', 'c1 = c2', 'r1 + r2 = c1 + c2'], 1, 'Both diagonal directions.', 'backtracking'),
      choice('pr-a-3', 'In word search, why restore the cell after exploring?', ['To print it', 'Other paths may use it', 'Speed', 'It isn’t needed'], 1, 'Visited is only for the current path.', 'backtracking'),
      output('pr-a-4', 'What does this print?', 'int n = 5, r = 1, c = 3;\nSystem.out.println((r - c + n - 1) + " " + (r + c));', '2 4', 'Diagonal index 2, anti-diagonal index 4.', 'backtracking'),
    ],
    problems: ['pr-queens'],
  },
  takeaways: [
    'Check constraints before recursing, in O(1) if you can.',
    'Mark and unmark visited state on grids.',
    'Most constrained choice first.',
  ],
  sources: [{ title: 'Wirth, Algorithms + Data Structures = Programs (1976), §3.5 (eight queens)' }],
}

export const BACKTRACKING = [btTemplate, subsetsPermutations, pruning]
