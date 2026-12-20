import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const trie: Topic = {
  id: 'trie',
  title: 'Trie',
  summary: 'A tree of characters: each path from the root spells a prefix. Insert, search and prefix queries cost O(length of the word), independent of how many words are stored.',
  tagline: 'Words that share a prefix share a path',
  hook: { big: 'O(L)', small: 'per lookup, whether the trie holds ten words or ten million.' },
  terms: [
    { term: 'Node', def: 'Holds up to 26 children (one per letter) and an end-of-word flag.' },
    { term: 'Prefix count', def: 'How many stored words pass through a node.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['tree-basics', 'hash-tables'],
  objectives: [
    'Implement insert, search and startsWith',
    'Count words with a given prefix',
    'Know when a trie beats a HashSet',
  ],
  concepts: ['trie'],
  steps: {
    understand: [
      p('Insert walks from the root, creating a child for each character that doesn’t exist yet, and marks the last node as the end of a word. Search walks the same way: a missing child means the word isn’t there; reaching the end needs the end flag for a full word, but not for a prefix.'),
      table(['Need', 'HashSet<String>', 'Trie'], [['Is word w stored?', 'O(L) average', 'O(L)'], ['Any word starting with p?', 'O(n · L) scan', 'O(L)'], ['All words with prefix p', 'scan everything', 'walk the subtree'], ['Memory', 'one entry per word', 'one node per distinct prefix (can be large)']]),
      key('Children as an array', 'For lowercase letters use Node[26] indexed by c − \'a\'. For large alphabets use a HashMap<Character, Node>.'),
    ],
    logic: [
      ul([
        'insert(w): for each c, create next[c] if null, move; finally end = true.',
        'search(w): walk; return node != null && node.end.',
        'startsWith(p): walk; return node != null.',
        'Store a pass counter per node to answer “how many words have this prefix?”.',
      ]),
      warn('End flag', '“app” must not be found just because “apple” was inserted: check the end flag for whole-word search.'),
    ],
    java: [
      java('Trie with prefix counts', String.raw`public class Main {
    static class Node { Node[] next = new Node[26]; boolean end; int pass; }
    static Node root = new Node();

    static void insert(String w) {
        Node cur = root;
        for (char c : w.toCharArray()) {
            int i = c - 'a';
            if (cur.next[i] == null) cur.next[i] = new Node();
            cur = cur.next[i];
            cur.pass++;
        }
        cur.end = true;
    }

    static Node walk(String p) {
        Node cur = root;
        for (char c : p.toCharArray()) {
            cur = cur.next[c - 'a'];
            if (cur == null) return null;
        }
        return cur;
    }

    public static void main(String[] args) {
        for (String w : new String[]{"apple", "app", "apt", "bat"}) insert(w);
        Node a = walk("app"), b = walk("ap");
        System.out.println((a != null && a.end) + " " + (b != null && b.end) + " " + (b != null) + " " + (b == null ? 0 : b.pass));
    }
}`, 'true false true 3'),
    ],
    dryrun: [
      trace(['Insert', 'New nodes', 'Shared prefix'], [['apple', 'a p p l e', '–'], ['app', 'none (end flag on 2nd p)', 'app'], ['apt', 't', 'ap'], ['bat', 'b a t', '–']]),
      q(choice('tr-dry-1', 'How many nodes (excluding the root) does the trie have?', ['11', '8', '9', '14'], 2, 'a-p-p-l-e (5) + t (1) + b-a-t (3).', 'trie')),
    ],
    complexity: [p('Insert and search: O(L) time. Space: O(total characters × alphabet) in the worst case with arrays.')],
    practise: [
      q(choice('tr-p-1', 'After inserting only "apple", search("app") returns…', ['true', 'false'], 1, 'The node exists but isn’t marked as a word end.', 'trie')),
      q(choice('tr-p-2', 'Autocomplete for a typed prefix is natural with…', ['a sorted array only', 'a trie', 'a stack', 'a queue'], 1, 'Walk to the prefix, then list its subtree.', 'trie')),
    ],
  },
  mistakes: [
    'Forgetting the end-of-word flag.',
    'Allocating 26 children for huge alphabets (use a map).',
    'Treating startsWith and search the same way.',
  ],
  interview: [{ q: 'Find all dictionary words in a letter grid?', a: 'Insert the dictionary into a trie, then DFS from each cell, following trie children; prune when the path leaves the trie.' }],
  problems: [
    problem({
      id: 'tr-ops', title: 'Implement a trie', difficulty: 'medium', concepts: ['trie'],
      statement: 'Run ops "insert w", "search w" (whole word stored?) and "prefix w" (any stored word starts with w?). Return the answers to search and prefix, in order.',
      constraints: ['1 ≤ ops ≤ 3 · 10⁴', 'lowercase words, 1 ≤ length ≤ 2000'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'boolean[]' },
      tests: [
        { args: [['insert apple', 'search apple', 'search app', 'prefix app', 'insert app', 'search app']], expect: [true, false, true, true], sample: true },
        { args: [['search a']], expect: [false], note: 'empty trie' }, { args: [['insert a', 'prefix a', 'search a']], expect: [true, true] },
        { args: [['insert abc', 'prefix abcd', 'prefix ab']], expect: [false, true] }, { args: [['insert hello', 'insert help', 'prefix hel', 'search hel', 'search help']], expect: [true, false, true] },
      ],
      hints: ['Node[26] children plus an end flag.', 'search and prefix share the same walk.', 'search also checks the end flag.'],
      approaches: [{ title: 'Array-children trie', idea: 'One node per prefix.', code: String.raw`import java.util.*;

class Solution {
    static class Node { Node[] next = new Node[26]; boolean end; }

    public boolean[] run(String[] ops) {
        Node root = new Node();
        List<Boolean> out = new ArrayList<>();
        for (String op : ops) {
            int sp = op.indexOf(' ');
            String cmd = op.substring(0, sp), w = op.substring(sp + 1);
            Node cur = root;
            if (cmd.equals("insert")) {
                for (char c : w.toCharArray()) {
                    if (cur.next[c - 'a'] == null) cur.next[c - 'a'] = new Node();
                    cur = cur.next[c - 'a'];
                }
                cur.end = true;
                continue;
            }
            for (char c : w.toCharArray()) { cur = cur.next[c - 'a']; if (cur == null) break; }
            out.add(cur != null && (cmd.equals("prefix") || cur.end));
        }
        boolean[] r = new boolean[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}`, time: 'O(L) per op', space: 'O(total chars · 26)' }],
      expected: { time: 'O(L) per op', space: 'O(total chars)' },
    }),
    problem({
      id: 'tr-lcp', title: 'Longest common prefix', difficulty: 'easy', concepts: ['trie'],
      statement: 'Return the longest prefix shared by all words ("" if none).',
      constraints: ['1 ≤ n ≤ 200', 'lowercase, 1 ≤ length ≤ 200'],
      sig: { name: 'longestCommonPrefix', params: [['words', 'String[]']], returns: 'String' },
      tests: [
        { args: [['flower', 'flow', 'flight']], expect: 'fl', sample: true }, { args: [['dog', 'racecar', 'car']], expect: '' }, { args: [['a']], expect: 'a' },
        { args: [['ab', 'ab']], expect: 'ab' }, { args: [['abc', 'abd', 'ab']], expect: 'ab', note: 'a word ends inside the prefix' },
      ],
      hints: ['Insert every word into a trie.', 'From the root, follow nodes that have exactly one child.', 'Stop at a branch or at the end of a word.'],
      approaches: [{ title: 'Walk the single-child path', idea: 'The shared prefix is the trie’s trunk.', code: String.raw`class Solution {
    static class Node { Node[] next = new Node[26]; int kids; boolean end; }

    public String longestCommonPrefix(String[] words) {
        Node root = new Node();
        for (String w : words) {
            Node cur = root;
            for (char c : w.toCharArray()) {
                int i = c - 'a';
                if (cur.next[i] == null) { cur.next[i] = new Node(); cur.kids++; }
                cur = cur.next[i];
            }
            cur.end = true;
        }
        StringBuilder sb = new StringBuilder();
        Node cur = root;
        while (cur.kids == 1 && !cur.end) {
            for (int i = 0; i < 26; i++)
                if (cur.next[i] != null) { sb.append((char) ('a' + i)); cur = cur.next[i]; break; }
        }
        return sb.toString();
    }
}`, time: 'O(total chars)', space: 'O(total chars)' }],
      expected: { time: 'O(total chars)', space: 'O(total chars)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tr-a-1', 'Searching a word of length L in a trie costs…', ['O(1)', 'O(L)', 'O(n)', 'O(n · L)'], 1, 'One step per character.', 'trie'),
      choice('tr-a-2', 'What distinguishes search(w) from startsWith(w)?', ['Nothing', 'search also needs the end flag', 'startsWith needs the end flag', 'search uses a HashMap'], 1, 'A prefix need not be a whole word.', 'trie'),
      output('tr-a-3', 'Inserting "car", "cart", "care" creates how many nodes (excluding the root)?', 'String[] ws = {"car", "cart", "care"};\njava.util.Set<String> prefixes = new java.util.HashSet<>();\nfor (String w : ws) for (int i = 1; i <= w.length(); i++) prefixes.add(w.substring(0, i));\nSystem.out.println(prefixes.size());', '5', 'One node per distinct prefix: c, ca, car, cart, care.', 'trie'),
      choice('tr-a-4', 'For Unicode words, children are best stored in…', ['Node[26]', 'a HashMap', 'a linked list only', 'a String'], 1, 'An array of 65 536 slots per node would waste memory.', 'trie'),
    ],
    problems: ['tr-ops'],
  },
  takeaways: [
    'Each path spells a prefix; mark word ends.',
    'O(L) insert, search and prefix queries.',
    'Great for autocomplete and prefix counting.',
  ],
  sources: [{ title: 'Fredkin, “Trie memory” (1960)' }],
}

export const segmentTree: Topic = {
  id: 'segment-tree',
  title: 'Segment tree',
  summary: 'A binary tree over array ranges. Each node stores the sum (or min, max…) of its range, so range queries and point updates are O(log n).',
  tagline: 'Range answers, with updates',
  hook: { big: 'O(log n)', small: 'for both “sum of a[l..r]” and “change a[i]”.' },
  terms: [
    { term: 'Node range', def: 'The node for [l, r] has children [l, m] and [m + 1, r].' },
    { term: 'Associative operation', def: 'Sum, min, max, gcd: (a ∘ b) ∘ c = a ∘ (b ∘ c), so ranges combine.' },
  ],
  minutes: 35,
  difficulty: 'hard',
  prerequisites: ['prefix-sums', 'tree-traversals'],
  objectives: [
    'Build a segment tree in O(n)',
    'Answer range queries and point updates in O(log n)',
    'Switch the operation (sum → min)',
  ],
  concepts: ['segment-tree'],
  steps: {
    understand: [
      p('Prefix sums answer range sums in O(1) but an update costs O(n). A segment tree balances both: a query touches O(log n) nodes whose ranges exactly cover [l, r], and an update changes one leaf and its O(log n) ancestors.'),
      table(['Structure', 'Query', 'Point update'], [['Plain array', 'O(n)', 'O(1)'], ['Prefix sums', 'O(1)', 'O(n)'], ['Segment tree', 'O(log n)', 'O(log n)'], ['Fenwick tree', 'O(log n)', 'O(log n), sums only (invertible ops)']]),
      key('Array layout', 'Store nodes in an array of size 4n: node k has children 2k and 2k + 1, with the root at 1.'),
    ],
    logic: [
      ul([
        'Query [ql, qr] at node [l, r]: no overlap → neutral (0 for sum); fully inside → node value; else recurse both ways.',
        'Update i: recurse to the leaf, set it, recompute parents on the way back.',
        'An iterative bottom-up version uses 2n slots: leaves at n..2n − 1.',
        'Range updates need lazy propagation (store pending changes per node).',
      ]),
      warn('Neutral element', 'The no-overlap case must return the identity: 0 for sum, +∞ for min, −∞ for max.'),
    ],
    java: [
      java('Recursive range sum tree', String.raw`public class Main {
    static int[] t;

    static void build(int[] a, int k, int l, int r) {
        if (l == r) { t[k] = a[l]; return; }
        int m = (l + r) / 2;
        build(a, 2 * k, l, m);
        build(a, 2 * k + 1, m + 1, r);
        t[k] = t[2 * k] + t[2 * k + 1];
    }

    static void update(int k, int l, int r, int i, int v) {
        if (l == r) { t[k] = v; return; }
        int m = (l + r) / 2;
        if (i <= m) update(2 * k, l, m, i, v); else update(2 * k + 1, m + 1, r, i, v);
        t[k] = t[2 * k] + t[2 * k + 1];
    }

    static int query(int k, int l, int r, int ql, int qr) {
        if (qr < l || r < ql) return 0;
        if (ql <= l && r <= qr) return t[k];
        int m = (l + r) / 2;
        return query(2 * k, l, m, ql, qr) + query(2 * k + 1, m + 1, r, ql, qr);
    }

    public static void main(String[] args) {
        int[] a = {1, 3, 5, 7, 9, 11};
        int n = a.length;
        t = new int[4 * n];
        build(a, 1, 0, n - 1);
        int before = query(1, 0, n - 1, 1, 3);
        update(1, 0, n - 1, 1, 10);
        System.out.println(before + " " + query(1, 0, n - 1, 1, 3) + " " + query(1, 0, n - 1, 0, 5));
    }
}`, '15 22 43'),
    ],
    dryrun: [
      trace(['Node range', 'vs query [1, 3]', 'Returns'], [['[0, 5]', 'partial', 'left + right'], ['[0, 2]', 'partial', 'left + right'], ['[0, 1]', 'partial', '[0, 0] → 0, [1, 1] → 3'], ['[2, 2]', 'inside', '5'], ['[3, 5]', 'partial', '[3, 4] partial → [3, 3] = 7, [4, 4] → 0; [5, 5] → 0']], 'sum(1, 3) on [1, 3, 5, 7, 9, 11]'),
      q(choice('sg-dry-1', 'Why does a node outside the query return 0?', ['0 is the identity for sum', 'It is an error', 'Its values are 0', 'Random'], 0, 'Adding 0 changes nothing.', 'segment-tree')),
    ],
    complexity: [p('Build O(n); query and point update O(log n); space O(n) (4n ints recursively, 2n iteratively).')],
    practise: [
      q(choice('sg-p-1', 'For range minimum, the no-overlap case returns…', ['0', 'Integer.MAX_VALUE', '−1', 'the leftmost value'], 1, 'The identity for min.', 'segment-tree')),
      q(choice('sg-p-2', 'Adding x to every element of a range efficiently needs…', ['rebuilding', 'lazy propagation', 'a hash map', 'sorting'], 1, 'Pending updates stored on nodes.', 'segment-tree')),
    ],
  },
  mistakes: [
    'Array size 2n for the recursive layout (needs up to 4n).',
    'Returning the wrong identity for non-overlapping nodes.',
    'Forgetting to recompute parents after an update.',
  ],
  interview: [{ q: 'Segment tree or Fenwick tree?', a: 'Fenwick is shorter and faster for prefix sums with point updates. Segment trees handle any associative operation (min, max, gcd) and range updates with lazy propagation.' }],
  problems: [
    problem({
      id: 'sg-range-sum', title: 'Range sum with updates', difficulty: 'medium', concepts: ['segment-tree'],
      statement: 'Start from nums. Run ops "update i v" (set nums[i] = v) and "sum l r" (sum of nums[l..r]). Return the sums in order.',
      constraints: ['1 ≤ n ≤ 3 · 10⁴', '1 ≤ ops ≤ 3 · 10⁴', 'sums fit in int'],
      sig: { name: 'run', params: [['nums', 'int[]'], ['ops', 'String[]']], returns: 'int[]' },
      tests: [
        { args: [[1, 3, 5], ['sum 0 2', 'update 1 2', 'sum 0 2']], expect: [9, 8], sample: true }, { args: [[7], ['sum 0 0', 'update 0 -3', 'sum 0 0']], expect: [7, -3] },
        { args: [[1, 2, 3, 4, 5], ['sum 1 3', 'sum 0 4', 'update 4 0', 'sum 3 4']], expect: [9, 15, 4] }, { args: [[0, 0, 0], ['update 2 5', 'sum 0 1', 'sum 1 2']], expect: [0, 5] },
        { args: [[-1, 2, -3, 4], ['sum 0 3', 'update 0 1', 'sum 0 1']], expect: [2, 3] },
      ],
      hints: ['Prefix sums make updates O(n): too slow when mixed.', 'A segment tree gives O(log n) for both.', 'Iterative version: leaves at n..2n − 1, parents at i = (child) / 2.'],
      approaches: [{ title: 'Iterative segment tree', idea: 'Bottom-up, 2n slots.', code: String.raw`import java.util.*;

class Solution {
    public int[] run(int[] nums, String[] ops) {
        int n = nums.length;
        int[] t = new int[2 * n];
        for (int i = 0; i < n; i++) t[n + i] = nums[i];
        for (int i = n - 1; i > 0; i--) t[i] = t[2 * i] + t[2 * i + 1];
        List<Integer> out = new ArrayList<>();
        for (String op : ops) {
            String[] p = op.split(" ");
            int a = Integer.parseInt(p[1]), b = Integer.parseInt(p[2]);
            if (p[0].equals("update")) {
                int i = a + n;
                t[i] = b;
                for (i >>= 1; i > 0; i >>= 1) t[i] = t[2 * i] + t[2 * i + 1];
            } else {
                int s = 0;
                for (int l = a + n, r = b + n + 1; l < r; l >>= 1, r >>= 1) {
                    if ((l & 1) == 1) s += t[l++];
                    if ((r & 1) == 1) s += t[--r];
                }
                out.add(s);
            }
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}`, time: 'O((n + q) log n)', space: 'O(n)' }],
      expected: { time: 'O(log n) per op', space: 'O(n)' },
    }),
    problem({
      id: 'sg-range-min', title: 'Range minimum', difficulty: 'medium', concepts: ['segment-tree'],
      statement: 'For each query [l, r], return the minimum of a[l..r].',
      constraints: ['1 ≤ n, q ≤ 10⁵'],
      sig: { name: 'rangeMin', params: [['a', 'int[]'], ['queries', 'int[][]']], returns: 'int[]' },
      tests: [
        { args: [[5, 2, 8, 1, 9], [[0, 2], [1, 4], [3, 3], [0, 4], [2, 4]]], expect: [2, 1, 1, 1, 1], sample: true }, { args: [[3], [[0, 0]]], expect: [3] },
        { args: [[4, 4, 4], [[0, 2], [1, 1]]], expect: [4, 4] }, { args: [[9, 8, 7, 6], [[0, 1], [2, 3], [0, 3]]], expect: [8, 6, 6] }, { args: [[-5, 10, -20, 3], [[0, 1], [1, 3], [1, 1]]], expect: [-5, -20, 10] },
      ],
      hints: ['Same tree, but each node stores the minimum of its range.', 'Non-overlapping nodes return Integer.MAX_VALUE.', 'Combine children with Math.min.'],
      approaches: [{ title: 'Min segment tree', idea: 'Swap + for min.', code: String.raw`class Solution {
    private int[] t;

    public int[] rangeMin(int[] a, int[][] queries) {
        int n = a.length;
        t = new int[4 * n];
        build(a, 1, 0, n - 1);
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) out[i] = query(1, 0, n - 1, queries[i][0], queries[i][1]);
        return out;
    }

    private void build(int[] a, int k, int l, int r) {
        if (l == r) { t[k] = a[l]; return; }
        int m = (l + r) / 2;
        build(a, 2 * k, l, m);
        build(a, 2 * k + 1, m + 1, r);
        t[k] = Math.min(t[2 * k], t[2 * k + 1]);
    }

    private int query(int k, int l, int r, int ql, int qr) {
        if (qr < l || r < ql) return Integer.MAX_VALUE;
        if (ql <= l && r <= qr) return t[k];
        int m = (l + r) / 2;
        return Math.min(query(2 * k, l, m, ql, qr), query(2 * k + 1, m + 1, r, ql, qr));
    }
}`, time: 'O(n + q log n)', space: 'O(n)' }],
      expected: { time: 'O(n + q log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sg-a-1', 'Range query and point update in a segment tree cost…', ['O(1) and O(n)', 'O(log n) each', 'O(n) each', 'O(√n) each'], 1, 'One root-to-leaf path or O(log n) covering nodes.', 'segment-tree'),
      choice('sg-a-2', 'Which operation can a plain segment tree NOT combine directly?', ['sum', 'min', 'gcd', 'median'], 3, 'The median of two halves isn’t determined by their medians.', 'segment-tree'),
      output('sg-a-3', 'What does this print?', 'int n = 4;\nint[] t = new int[2 * n];\nint[] a = {2, 7, 1, 8};\nfor (int i = 0; i < n; i++) t[n + i] = a[i];\nfor (int i = n - 1; i > 0; i--) t[i] = t[2 * i] + t[2 * i + 1];\nSystem.out.println(t[1] + " " + t[2] + " " + t[3]);', '18 9 9', 'Root = total; t[2] = 2 + 7; t[3] = 1 + 8.', 'segment-tree'),
      choice('sg-a-4', 'A recursive segment tree array needs about…', ['n slots', '2n slots', '4n slots', 'n² slots'], 2, '4n is a safe bound for any n.', 'segment-tree'),
    ],
    problems: ['sg-range-sum'],
  },
  takeaways: [
    'Nodes store range answers; children split the range.',
    'Query and update in O(log n).',
    'Return the operation’s identity outside the query.',
  ],
  sources: [{ title: 'cp-algorithms: Segment Tree', url: 'https://cp-algorithms.com/data_structures/segment_tree.html' }],
}

export const fenwick: Topic = {
  id: 'fenwick',
  title: 'Fenwick tree',
  summary: 'A binary indexed tree: prefix sums with point updates in O(log n) using one array and the i & −i trick. Ideal for counting inversions and “how many smaller so far”.',
  tagline: 'Prefix sums that can change',
  hook: { big: 'i & −i', small: 'the lowest set bit decides which range each cell covers.' },
  terms: [
    { term: 'BIT cell i', def: 'Stores the sum of the last (i & −i) elements ending at i (1-indexed).' },
    { term: 'Coordinate compression', def: 'Map large values to ranks 1..k so they can index the tree.' },
  ],
  minutes: 30,
  difficulty: 'hard',
  prerequisites: ['segment-tree', 'bit-tricks'],
  objectives: [
    'Implement add and prefix in O(log n)',
    'Count inversions with a Fenwick tree',
    'Compress coordinates for large values',
  ],
  concepts: ['fenwick'],
  steps: {
    understand: [
      p('Cell i (1-indexed) covers (i − lowbit(i), i]. A prefix sum walks down: i −= i & −i, summing O(log n) cells. An update walks up: i += i & −i, touching every cell that covers position i.'),
      key('Counting with a BIT', 'Treat values as positions. Scanning from the right, “how many smaller values have I seen?” is prefix(v − 1), then add(v, 1).'),
    ],
    logic: [
      ul([
        'add(i, d): for (i++; i ≤ n; i += i & −i) t[i] += d.',
        'prefix(i) (sum of a[0..i]): for (i++; i > 0; i −= i & −i) s += t[i].',
        'range(l, r) = prefix(r) − prefix(l − 1).',
        'Large or negative values: sort the distinct values and use their rank.',
      ]),
      warn('1-indexed inside', 'The i & −i trick needs indices ≥ 1. Shift by one at the boundary (i++) and keep the public API 0-indexed.'),
    ],
    java: [
      java('Prefix sums and inversions', String.raw`public class Main {
    static class Fenwick {
        int[] t;
        Fenwick(int n) { t = new int[n + 1]; }
        void add(int i, int d) { for (i++; i < t.length; i += i & -i) t[i] += d; }
        int prefix(int i) { int s = 0; for (i++; i > 0; i -= i & -i) s += t[i]; return s; }   // a[0..i]
    }

    public static void main(String[] args) {
        int[] a = {1, 2, 3, 4, 5};
        Fenwick f = new Fenwick(a.length);
        for (int i = 0; i < a.length; i++) f.add(i, a[i]);
        int before = f.prefix(2);
        f.add(2, 10);
        System.out.println(before + " " + f.prefix(2) + " " + (f.prefix(3) - f.prefix(0)));

        int[] b = {2, 4, 1, 3, 5};
        Fenwick g = new Fenwick(6);
        long inv = 0;
        for (int i = b.length - 1; i >= 0; i--) { inv += g.prefix(b[i] - 1); g.add(b[i], 1); }
        System.out.println(inv);
    }
}`, '6 16 19\n3'),
    ],
    dryrun: [
      trace(['Value (right to left)', 'Smaller already seen', 'Inversions'], [['5', '0', '0'], ['3', '0', '0'], ['1', '0', '0'], ['4', '2 (1 and 3)', '2'], ['2', '1 (the 1)', '3']], 'counting inversions in [2, 4, 1, 3, 5]'),
      q(choice('fn-dry-1', 'Which 1-indexed cells does prefix(7) read (i = 7 → 6 → 4)?', ['7, 6, 4', '7 only', '1 to 7', '4, 2, 1'], 0, '7 − 1 = 6, 6 − 2 = 4, 4 − 4 = 0.', 'fenwick')),
    ],
    complexity: [p('add and prefix: O(log n). Build by n adds: O(n log n). Space O(n). Inversions: O(n log n) including compression.')],
    practise: [
      q(output('fn-p-1', 'What does this print?', 'int i = 12;\nSystem.out.println((i & -i) + " " + (i + (i & -i)) + " " + (i - (i & -i)));', '4 16 8', '12 = 1100: lowbit 4; next up 16; next down 8.', 'fenwick')),
      q(choice('fn-p-2', 'Values up to 10⁹ with n = 10⁵. Before using a Fenwick tree you…', ['allocate 10⁹ cells', 'compress values to ranks 1..n', 'sort the array in place', 'use doubles'], 1, 'Only relative order matters for counting.', 'fenwick')),
    ],
  },
  mistakes: [
    'Using index 0 inside the tree (infinite loop with i += i & −i).',
    'Forgetting coordinate compression for big values.',
    'int overflow when counting inversions (use long).',
  ],
  interview: [{ q: 'Range update, point query with a Fenwick tree?', a: 'Store differences: add(l, x) and add(r + 1, −x); the value at i is prefix(i).' }],
  problems: [
    problem({
      id: 'fn-inversions', title: 'Count inversions', difficulty: 'hard', concepts: ['fenwick'],
      statement: 'Return the number of pairs i < j with a[i] > a[j].',
      constraints: ['1 ≤ n ≤ 10⁵', 'values span the full int range'],
      sig: { name: 'countInversions', params: [['a', 'int[]']], returns: 'long' },
      tests: [
        { args: [[2, 4, 1, 3, 5]], expect: 3, sample: true }, { args: [[5, 4, 3, 2, 1]], expect: 10 }, { args: [[1]], expect: 0 },
        { args: [[1, 1, 1]], expect: 0, note: 'equal is not an inversion' }, { args: [[3, 1, 2, 3, 1]], expect: 5 }, { args: [[-1, -2]], expect: 1 },
      ],
      hints: ['Compress values to ranks.', 'Scan right to left; add the count of smaller ranks seen so far.', 'Then record this rank in the Fenwick tree.'],
      approaches: [{ title: 'Compression + Fenwick', idea: 'Count smaller elements to the right.', code: String.raw`import java.util.*;

class Solution {
    private int[] t;

    public long countInversions(int[] a) {
        int[] sorted = a.clone();
        Arrays.sort(sorted);
        int k = 0;
        for (int i = 0; i < sorted.length; i++) if (i == 0 || sorted[i] != sorted[i - 1]) sorted[k++] = sorted[i];
        t = new int[k + 1];
        long inv = 0;
        for (int i = a.length - 1; i >= 0; i--) {
            int r = Arrays.binarySearch(sorted, 0, k, a[i]) + 1;     // rank 1..k
            inv += prefix(r - 1);
            add(r);
        }
        return inv;
    }

    private void add(int i) { for (; i < t.length; i += i & -i) t[i]++; }
    private int prefix(int i) { int s = 0; for (; i > 0; i -= i & -i) s += t[i]; return s; }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'fn-count-smaller', title: 'Count smaller to the right', difficulty: 'hard', concepts: ['fenwick'],
      statement: 'For each i, return how many elements to the right of i are strictly smaller than a[i].',
      constraints: ['1 ≤ n ≤ 10⁵', '−10⁴ ≤ a[i] ≤ 10⁴'],
      sig: { name: 'countSmaller', params: [['a', 'int[]']], returns: 'List<Integer>' },
      tests: [
        { args: [[5, 2, 6, 1]], expect: [2, 1, 1, 0], sample: true }, { args: [[-1]], expect: [0] }, { args: [[-1, -1]], expect: [0, 0] },
        { args: [[1, 2, 3]], expect: [0, 0, 0] }, { args: [[3, 2, 1]], expect: [2, 1, 0] },
      ],
      hints: ['Shift values to positive indices (add 10⁴ + 1).', 'Scan from the right: answer = prefix(v − 1), then add(v).', 'Fill the answers backwards.'],
      approaches: [{ title: 'Offset values + Fenwick', idea: 'The value range is small, so no sorting needed.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> countSmaller(int[] a) {
        int OFF = 10001, N = 20003;
        int[] t = new int[N + 1];
        Integer[] out = new Integer[a.length];
        for (int i = a.length - 1; i >= 0; i--) {
            int v = a[i] + OFF;
            int s = 0;
            for (int j = v - 1; j > 0; j -= j & -j) s += t[j];
            out[i] = s;
            for (int j = v; j <= N; j += j & -j) t[j]++;
        }
        return Arrays.asList(out);
    }
}`, time: 'O(n log V)', space: 'O(V)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('fn-a-1', 'A Fenwick tree supports, in O(log n)…', ['range min with updates', 'prefix sums with point updates', 'sorting', 'median queries'], 1, 'Invertible operations like +.', 'fenwick'),
      choice('fn-a-2', 'In add(i, d), the next index is…', ['i − (i & −i)', 'i + (i & −i)', 'i / 2', '2i'], 1, 'Move up to the next cell covering i.', 'fenwick'),
      choice('fn-a-3', 'Why can’t a Fenwick tree do range min as easily as range sum?', ['It can', 'min can’t be “subtracted” to remove a prefix', 'It’s too slow', 'Memory'], 1, 'range(l, r) relies on prefix(r) − prefix(l − 1).', 'fenwick'),
      choice('fn-a-4', 'Counting inversions of n = 10⁵ elements with a BIT costs…', ['O(n²)', 'O(n log n)', 'O(n)', 'O(log n)'], 1, 'n updates and queries of O(log n).', 'fenwick'),
    ],
    problems: ['fn-inversions'],
  },
  takeaways: [
    'Cell i covers lowbit(i) elements; walk with i ± (i & −i).',
    'Prefix sums and point updates in O(log n), tiny code.',
    'Compress values to count “smaller so far”.',
  ],
  sources: [{ title: 'Fenwick, “A new data structure for cumulative frequency tables” (1994)' }],
}

export const sparseTable: Topic = {
  id: 'sparse-table',
  title: 'Sparse table',
  summary: 'Precompute answers for every power-of-two-length range in O(n log n). Then range min, max or gcd queries on a static array take O(1).',
  tagline: 'Two overlapping blocks, one answer',
  hook: { big: 'O(1)', small: 'range minimum queries after O(n log n) preprocessing.' },
  terms: [
    { term: 'sp[k][i]', def: 'The answer for the range starting at i of length 2ᵏ.' },
    { term: 'Idempotent', def: 'x ∘ x = x (min, max, gcd), so overlapping ranges are harmless.' },
  ],
  minutes: 25,
  difficulty: 'hard',
  prerequisites: ['segment-tree', 'bits-basics'],
  objectives: [
    'Build a sparse table',
    'Answer idempotent range queries in O(1)',
    'Know when to use it instead of a segment tree',
  ],
  concepts: ['sparse-table'],
  steps: {
    understand: [
      p('sp[0] is the array. sp[k][i] combines two halves: sp[k − 1][i] and sp[k − 1][i + 2ᵏ⁻¹]. For a query [l, r], let k be the largest power with 2ᵏ ≤ length; the two blocks starting at l and ending at r overlap but cover the range exactly, and for min the overlap doesn’t matter.'),
      table(['Structure', 'Build', 'Query', 'Updates'], [['Sparse table', 'O(n log n)', 'O(1) (idempotent ops)', 'no'], ['Segment tree', 'O(n)', 'O(log n)', 'yes'], ['Prefix sums', 'O(n)', 'O(1) (sums)', 'no']]),
      key('Static only', 'Any update would invalidate O(n log n) entries. Use a sparse table for read-only arrays with many queries.'),
    ],
    logic: [
      ul([
        'K = floor(log₂ n) + 1 levels.',
        'Build level k from level k − 1 for i + 2ᵏ ≤ n.',
        'Query: k = 31 − numberOfLeadingZeros(r − l + 1); combine sp[k][l] and sp[k][r − 2ᵏ + 1].',
        'Sums aren’t idempotent: overlapping would double-count (use prefix sums).',
      ]),
      warn('Memory', 'n = 10⁶ with 20 levels is 2 · 10⁷ ints (80 MB). Check limits.'),
    ],
    java: [
      java('Range minimum in O(1)', String.raw`public class Main {
    static int[][] sp;

    static int query(int l, int r) {
        int k = 31 - Integer.numberOfLeadingZeros(r - l + 1);
        return Math.min(sp[k][l], sp[k][r - (1 << k) + 1]);
    }

    public static void main(String[] args) {
        int[] a = {5, 2, 8, 1, 9, 3};
        int n = a.length, K = 32 - Integer.numberOfLeadingZeros(n);
        sp = new int[K][];
        sp[0] = a.clone();
        for (int k = 1; k < K; k++) {
            sp[k] = new int[n - (1 << k) + 1];
            for (int i = 0; i + (1 << k) <= n; i++) sp[k][i] = Math.min(sp[k - 1][i], sp[k - 1][i + (1 << (k - 1))]);
        }
        System.out.println(query(0, 2) + " " + query(1, 4) + " " + query(4, 5));
    }
}`, '2 1 3'),
    ],
    dryrun: [
      trace(['Level k (length 2ᵏ)', 'sp[k]'], [['0 (1)', '[5, 2, 8, 1, 9, 3]'], ['1 (2)', '[2, 2, 1, 1, 3]'], ['2 (4)', '[1, 1, 1]']], 'query(1, 4): length 4, k = 2: min(sp[2][1], sp[2][1]) = 1'),
      q(choice('sps-dry-1', 'For query(0, 2), which two blocks are combined?', ['[0, 1] and [1, 2]', '[0, 0] and [2, 2]', '[0, 3]', '[0, 2] directly'], 0, 'k = 1: blocks of length 2 from each end, overlapping at index 1.', 'sparse-table')),
    ],
    complexity: [p('Build O(n log n) time and space; each query O(1).')],
    practise: [
      q(choice('sps-p-1', 'Can a sparse table answer range sums in O(1) with overlapping blocks?', ['Yes', 'No: overlap double-counts'], 1, 'Sum isn’t idempotent; use prefix sums.', 'sparse-table')),
      q(output('sps-p-2', 'What does this print?', 'int len = 13;\nint k = 31 - Integer.numberOfLeadingZeros(len);\nSystem.out.println(k + " " + (1 << k));', '3 8', 'The largest power of two ≤ 13 is 8 = 2³.', 'sparse-table')),
    ],
  },
  mistakes: [
    'Using it for sums (overlap counts twice).',
    'Using it when the array changes.',
    'Off-by-one in the second block’s start (r − 2ᵏ + 1).',
  ],
  interview: [{ q: 'How does LCA relate to range minimum?', a: 'Record an Euler tour of the tree with depths; the LCA of u and v is the shallowest node between their first occurrences. A sparse table makes each query O(1).' }],
  problems: [
    problem({
      id: 'sps-range-max', title: 'Range maximum', difficulty: 'medium', concepts: ['sparse-table'],
      statement: 'For each query [l, r], return the maximum of a[l..r]. The array never changes.',
      constraints: ['1 ≤ n ≤ 10⁵', '1 ≤ q ≤ 10⁵'],
      sig: { name: 'rangeMax', params: [['a', 'int[]'], ['queries', 'int[][]']], returns: 'int[]' },
      tests: [
        { args: [[1, 3, 2, 7, 9, 11], [[1, 4], [0, 0], [2, 3], [0, 5]]], expect: [9, 1, 7, 11], sample: true }, { args: [[5], [[0, 0]]], expect: [5] },
        { args: [[2, 2], [[0, 1]]], expect: [2] }, { args: [[-3, -1, -2], [[0, 2], [2, 2]]], expect: [-1, -2] }, { args: [[4, 8, 1, 6], [[1, 3], [2, 3], [0, 2]]], expect: [8, 6, 8] },
      ],
      hints: ['max is idempotent.', 'Build levels of power-of-two lengths.', 'Answer with two overlapping blocks.'],
      approaches: [{ title: 'Sparse table', idea: 'O(1) per query.', code: String.raw`class Solution {
    public int[] rangeMax(int[] a, int[][] queries) {
        int n = a.length, K = 32 - Integer.numberOfLeadingZeros(n);
        int[][] sp = new int[K][];
        sp[0] = a.clone();
        for (int k = 1; k < K; k++) {
            sp[k] = new int[n - (1 << k) + 1];
            for (int i = 0; i + (1 << k) <= n; i++) sp[k][i] = Math.max(sp[k - 1][i], sp[k - 1][i + (1 << (k - 1))]);
        }
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) {
            int l = queries[i][0], r = queries[i][1];
            int k = 31 - Integer.numberOfLeadingZeros(r - l + 1);
            out[i] = Math.max(sp[k][l], sp[k][r - (1 << k) + 1]);
        }
        return out;
    }
}`, time: 'O(n log n + q)', space: 'O(n log n)' }],
      expected: { time: 'O(n log n + q)', space: 'O(n log n)' },
    }),
    problem({
      id: 'sps-gcd', title: 'Range GCD', difficulty: 'medium', concepts: ['sparse-table'],
      statement: 'For each query [l, r], return the gcd of a[l..r]. All values are positive.',
      constraints: ['1 ≤ n ≤ 10⁵', '1 ≤ a[i] ≤ 10⁹'],
      sig: { name: 'rangeGcd', params: [['a', 'int[]'], ['queries', 'int[][]']], returns: 'int[]' },
      tests: [
        { args: [[12, 18, 24, 6], [[0, 1], [1, 2], [0, 3], [2, 2]]], expect: [6, 6, 6, 24], sample: true }, { args: [[7], [[0, 0]]], expect: [7] },
        { args: [[4, 6, 9], [[0, 2], [1, 2], [0, 1]]], expect: [1, 3, 2] }, { args: [[5, 10, 15, 20], [[1, 3], [3, 3]]], expect: [5, 20] }, { args: [[8, 8, 8], [[0, 2]]], expect: [8] },
      ],
      hints: ['gcd(x, x) = x, so gcd is idempotent.', 'Same sparse table with gcd instead of min.', 'Euclid’s algorithm for gcd.'],
      approaches: [{ title: 'GCD sparse table', idea: 'Overlap is harmless for gcd.', code: String.raw`class Solution {
    public int[] rangeGcd(int[] a, int[][] queries) {
        int n = a.length, K = 32 - Integer.numberOfLeadingZeros(n);
        int[][] sp = new int[K][];
        sp[0] = a.clone();
        for (int k = 1; k < K; k++) {
            sp[k] = new int[n - (1 << k) + 1];
            for (int i = 0; i + (1 << k) <= n; i++) sp[k][i] = gcd(sp[k - 1][i], sp[k - 1][i + (1 << (k - 1))]);
        }
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) {
            int l = queries[i][0], r = queries[i][1];
            int k = 31 - Integer.numberOfLeadingZeros(r - l + 1);
            out[i] = gcd(sp[k][l], sp[k][r - (1 << k) + 1]);
        }
        return out;
    }

    private int gcd(int x, int y) { while (y != 0) { int t = x % y; x = y; y = t; } return x; }
}`, time: 'O(n log n log V + q log V)', space: 'O(n log n)' }],
      expected: { time: 'O(n log n + q)', space: 'O(n log n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sps-a-1', 'Sparse table queries cost…', ['O(1) for idempotent operations', 'O(log n) always', 'O(n)', 'O(√n)'], 0, 'Two lookups and one combine.', 'sparse-table'),
      choice('sps-a-2', 'Which operation works with overlapping blocks?', ['sum', 'product', 'min', 'count'], 2, 'min(x, x) = x.', 'sparse-table'),
      choice('sps-a-3', 'If the array receives updates, prefer…', ['a sparse table', 'a segment tree', 'rebuilding each time', 'nothing works'], 1, 'Sparse tables are static.', 'sparse-table'),
      choice('sps-a-4', 'Building the table costs…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 1, 'log n levels of n entries.', 'sparse-table'),
    ],
    problems: ['sps-range-max'],
  },
  takeaways: [
    'sp[k][i] covers 2ᵏ elements from i.',
    'Two overlapping blocks answer idempotent queries in O(1).',
    'Static arrays only; O(n log n) memory.',
  ],
  sources: [{ title: 'cp-algorithms: Sparse Table', url: 'https://cp-algorithms.com/data_structures/sparse-table.html' }],
}

export const ADVANCED_DS = [trie, segmentTree, fenwick, sparseTable]
