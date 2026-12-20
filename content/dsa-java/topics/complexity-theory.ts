import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const pNp: Topic = {
  id: 'p-np',
  title: 'P, NP and NP-complete',
  summary: 'P problems are solvable in polynomial time. NP problems have answers you can check in polynomial time. NP-complete problems are the hardest in NP: nobody knows a fast algorithm for any of them. Spotting one tells you to use the constraints, not to hunt for a magic O(n log n).',
  tagline: 'Know when to stop looking for fast',
  hook: { big: '2⁶⁰', small: 'subsets for n = 60: about 365 years at 10⁸ checks per second.' },
  terms: [
    { term: 'P', def: 'Decision problems solvable in O(nᵏ) time for some constant k.' },
    { term: 'NP', def: 'Decision problems whose “yes” answers have a certificate checkable in polynomial time.' },
    { term: 'NP-complete', def: 'In NP, and every NP problem reduces to it in polynomial time.' },
    { term: 'NP-hard', def: 'At least as hard as every NP problem; need not be in NP (e.g. optimisation versions).' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['big-o', 'constraints', 'subsets-permutations', 'knapsack'],
  objectives: [
    'Tell P, NP, NP-complete and NP-hard apart',
    'Recognise common NP-complete problems and their easy cousins',
    'Pick a practical strategy from the constraints',
  ],
  concepts: ['complexity', 'np'],
  steps: {
    understand: [
      p('Checking is often easier than finding. Given a subset, adding it up and comparing with the target is O(n); finding such a subset seems to need trying up to 2ⁿ of them. P ⊆ NP for sure; whether P = NP is the famous open question. A reduction from a known NP-complete problem to yours proves yours is at least as hard.'),
      table(['Easy (in P)', 'Hard (NP-complete)'], [['Shortest path', 'Longest simple path'], ['Euler circuit (every edge once)', 'Hamiltonian cycle (every vertex once)'], ['2-colouring (bipartite check)', '3-colouring'], ['2-SAT', '3-SAT'], ['Fractional knapsack', '0/1 knapsack, subset sum']]),
      key('Interview reading', 'n ≤ 20 means exponential is intended: bitmask or backtracking. Values ≤ ~10⁴ with a target sum means pseudo-polynomial DP. Huge n and huge values: look for special structure or a greedy approximation.'),
    ],
    logic: [
      ul([
        'Brute force: 2ⁿ subsets (bitmask) or n! orders (permutations), with pruning.',
        'Pseudo-polynomial DP: O(n · W) is fast only while the number W is small.',
        'Special structure: on trees, bipartite or DAG inputs many hard problems become easy.',
        'Approximation or heuristics when an exact answer is not required.',
      ]),
      warn('Direction of a reduction', 'To show X is hard, reduce a known hard problem to X. Reducing X to a hard problem proves nothing about X.'),
    ],
    java: [
      java('Checking vs searching', String.raw`import java.util.*;

public class Main {
    static boolean verify(int[] a, int[] pick, long target) {
        long s = 0;
        for (int i : pick) s += a[i];
        return s == target;
    }

    static int[] search(int[] a, long target) {
        int n = a.length;
        for (int mask = 0; mask < (1 << n); mask++) {
            long s = 0;
            for (int i = 0; i < n; i++) if ((mask >> i & 1) == 1) s += a[i];
            if (s == target) {
                int[] pick = new int[Integer.bitCount(mask)];
                for (int i = 0, k = 0; i < n; i++) if ((mask >> i & 1) == 1) pick[k++] = i;
                return pick;
            }
        }
        return null;
    }

    public static void main(String[] args) {
        int[] a = {3, 34, 4, 12, 5, 2};
        int[] pick = search(a, 9);
        System.out.println(Arrays.toString(pick) + " " + verify(a, pick, 9));
        System.out.println(search(a, 30) == null ? "no subset" : "found");
    }
}`, '[2, 4] true\nno subset'),
    ],
    dryrun: [
      trace(['n', '2ⁿ subsets', 'Time at 10⁸ / s'], [['20', '≈ 10⁶', '0.01 s'], ['30', '≈ 10⁹', '≈ 11 s'], ['40', '≈ 10¹²', '≈ 3 hours'], ['60', '≈ 10¹⁸', '≈ 365 years']], 'Why constraints decide everything'),
      q(choice('pn-dry-1', 'A subset-sum problem has n ≤ 20 and values up to 10⁹. Which approach fits?', ['Try all 2ⁿ subsets', 'DP over sums up to 10⁹', 'Sort and binary search', 'Greedy by size'], 0, '2²⁰ · 20 ≈ 2 · 10⁷ operations; a sum table of 10⁹ entries is too big.', 'np')),
    ],
    complexity: [p('Exact algorithms for NP-complete problems are exponential in the worst case as far as anyone knows: O(2ⁿ · n) for subsets, O(n!) for orders, O(2ⁿ · n²) for Held–Karp TSP.')],
    practise: [
      q(output('pn-p-1', 'What does this print?', 'int[] a = {1, 2, 3, 4};\nint count = 0;\nfor (int mask = 0; mask < 16; mask++) {\n    int s = 0;\n    for (int i = 0; i < 4; i++) if ((mask >> i & 1) == 1) s += a[i];\n    if (s == 5) count++;\n}\nSystem.out.println(count);', '2', 'Only {1, 4} and {2, 3} sum to 5.', 'np')),
      q(choice('pn-p-2', 'Checking a filled-in Sudoku grid is fast. This shows Sudoku is…', ['in P', 'in NP', 'NP-hard', 'undecidable'], 1, 'A certificate (the grid) is checkable in polynomial time; that is the definition of NP.', 'np')),
    ],
  },
  mistakes: [
    'Reading NP as “not polynomial” (it means nondeterministic polynomial).',
    'Calling O(n · W) knapsack polynomial: it is pseudo-polynomial in the value W.',
    'Reducing in the wrong direction when arguing hardness.',
  ],
  interview: [{ q: 'The problem looks NP-hard. What do you say?', a: 'Name it, then use the constraints: small n → bitmask or backtracking with pruning; small values → pseudo-polynomial DP; special structure (tree, DAG) → exploit it; otherwise a greedy approximation.' }],
  problems: [
    problem({
      id: 'pn-subset-sum', title: 'Subset sum with big numbers', difficulty: 'medium', concepts: ['np', 'bitmask'],
      statement: 'Return true if some subset of nums (possibly empty) sums exactly to target. Values are large, so a DP table over sums will not fit.',
      constraints: ['1 ≤ n ≤ 20', '1 ≤ nums[i] ≤ 10⁹', '0 ≤ target ≤ 2·10¹⁰'],
      sig: { name: 'subsetSum', params: [['nums', 'int[]'], ['target', 'long']], returns: 'boolean' },
      tests: [
        { args: [[3, 34, 4, 12, 5, 2], 9], expect: true, sample: true }, { args: [[3, 34, 4, 12, 5, 2], 30], expect: false },
        { args: [[1000000000, 999999999, 1], 1000000000], expect: true }, { args: [[7], 0], expect: true, note: 'empty subset' },
        { args: [[5, 5, 5, 5], 21], expect: false }, { args: [[1000000000, 1000000000, 1000000000], '3000000000'], expect: true, note: 'sum needs long' },
      ],
      hints: ['n ≤ 20: 2ⁿ ≈ 10⁶ subsets is fine.', 'Each bitmask from 0 to 2ⁿ − 1 is one subset.', 'Sum in long; return as soon as one matches.'],
      approaches: [{ title: 'Try every subset', idea: 'Bitmask enumeration.', code: String.raw`class Solution {
    public boolean subsetSum(int[] nums, long target) {
        int n = nums.length;
        for (int mask = 0; mask < (1 << n); mask++) {
            long s = 0;
            for (int i = 0; i < n; i++) if ((mask >> i & 1) == 1) s += nums[i];
            if (s == target) return true;
        }
        return false;
    }
}`, time: 'O(2ⁿ · n)', space: 'O(1)' }],
      expected: { time: 'O(2ⁿ · n)', space: 'O(1)' },
    }),
    problem({
      id: 'pn-clique', title: 'Maximum clique', difficulty: 'hard', concepts: ['np', 'bitmask'],
      statement: 'An undirected graph has n vertices (0..n − 1) and the given edges. Return the size of the largest clique: a set of vertices that are all pairwise connected.',
      constraints: ['1 ≤ n ≤ 15', 'no self-loops or duplicate edges'],
      sig: { name: 'maxClique', params: [['n', 'int'], ['edges', 'int[][]']], returns: 'int' },
      tests: [
        { args: [4, [[0, 1], [1, 2], [2, 0], [2, 3]]], expect: 3, sample: true }, { args: [1, []], expect: 1 }, { args: [3, []], expect: 1, note: 'no edges' },
        { args: [5, [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]], expect: 5 },
        { args: [6, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3], [3, 4], [4, 5]]], expect: 4 },
        { args: [6, [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5], [2, 3]]], expect: 3 },
      ],
      hints: ['Store each vertex’s neighbours as a bitmask adj[v].', 'A mask is a clique if every v in it has (adj[v] | 1 << v) covering the mask.', 'Check all 2ⁿ masks and keep the largest bitCount.'],
      approaches: [{ title: 'Bitmask check', idea: 'Neighbour masks make each check O(n).', code: String.raw`class Solution {
    public int maxClique(int n, int[][] edges) {
        int[] adj = new int[n];
        for (int[] e : edges) {
            adj[e[0]] |= 1 << e[1];
            adj[e[1]] |= 1 << e[0];
        }
        int best = 0;
        for (int mask = 1; mask < (1 << n); mask++) {
            int size = Integer.bitCount(mask);
            if (size <= best) continue;
            boolean ok = true;
            for (int v = 0; v < n && ok; v++)
                if ((mask >> v & 1) == 1 && ((adj[v] | 1 << v) & mask) != mask) ok = false;
            if (ok) best = size;
        }
        return best;
    }
}`, time: 'O(2ⁿ · n)', space: 'O(n)' }],
      expected: { time: 'O(2ⁿ · n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('pn-a-1', 'NP is the class of problems whose “yes” answers…', ['need exponential time', 'can be checked in polynomial time', 'are not polynomial', 'have no algorithm'], 1, 'A certificate can be verified quickly.', 'np'),
      choice('pn-a-2', 'Which is in P?', ['3-colouring', 'Hamiltonian cycle', '2-colouring', 'Subset sum'], 2, '2-colouring is a BFS bipartite check.', 'np'),
      choice('pn-a-3', 'To prove problem X is NP-hard, you reduce…', ['X to SAT', 'a known NP-hard problem to X', 'X to sorting', 'nothing; you time it'], 1, 'If X were easy, the hard problem would be easy too.', 'np'),
      choice('pn-a-4', 'O(n · W) for 0/1 knapsack is called…', ['polynomial', 'pseudo-polynomial', 'logarithmic', 'exponential in n'], 1, 'It is polynomial in the numeric value W, not in its number of digits.', 'np'),
    ],
    problems: ['pn-subset-sum'],
  },
  takeaways: [
    'P: solve fast. NP: check fast. NP-complete: hardest in NP.',
    'Hard problem? Let the constraints choose: small n, small values, or special structure.',
    'Prove hardness by reducing a known hard problem to yours.',
  ],
  sources: [{ title: 'Garey & Johnson, Computers and Intractability (1979)' }],
}

export const COMPLEXITY_THEORY = [pNp]
