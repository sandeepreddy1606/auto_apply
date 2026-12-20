import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const dsu: Topic = {
  id: 'dsu',
  title: 'Disjoint set union',
  summary: 'Track groups that merge over time. find returns a group’s representative; union joins two groups. With path compression and union by size, both are almost O(1).',
  tagline: 'Same group?',
  hook: { big: 'α(n) ≤ 4', small: 'the amortised cost per operation for any realistic n.' },
  terms: [
    { term: 'Representative (root)', def: 'One element that names its whole set.' },
    { term: 'Path compression', def: 'During find, point nodes closer to the root.' },
    { term: 'Union by size', def: 'Attach the smaller tree under the larger one.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['dfs', 'arrays-basics'],
  objectives: [
    'Implement find with path compression and union by size',
    'Count components as edges arrive',
    'Detect the edge that closes a cycle',
  ],
  concepts: ['union-find'],
  steps: {
    understand: [
      p('Each set is a tree stored in a parent array; the root is the representative. find(x) climbs to the root; union(a, b) links one root under the other. Without care the trees become long chains, so two tricks keep them flat.'),
      table(['Version', 'Cost per operation'], [['Plain', 'O(n) worst case'], ['Union by size (or rank)', 'O(log n)'], ['Both tricks', 'O(α(n)), effectively constant']]),
      key('When to use it', 'Edges arrive and you only ask “connected?” or “how many groups?”: Union-Find beats running DFS again. It can’t split groups apart.'),
    ],
    logic: [
      ul([
        'Init: parent[i] = i, size[i] = 1, components = n.',
        'find: while parent[x] != x, set parent[x] = parent[parent[x]] (path halving) and move up.',
        'union: find both roots; if equal, they were already joined (an edge that would close a cycle).',
        'Otherwise attach the smaller root under the larger, add sizes, components−−.',
      ]),
      warn('Compare roots', 'Two elements are in the same set when find(a) == find(b), not when parent[a] == parent[b].'),
    ],
    java: [
      java('Union-Find with both tricks', String.raw`public class Main {
    static int[] parent, size;
    static int comps;

    static int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }

    static boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra;
        size[ra] += size[rb];
        comps--;
        return true;
    }

    public static void main(String[] args) {
        int n = 6;
        parent = new int[n];
        size = new int[n];
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
        comps = n;
        union(0, 1); union(1, 2); union(3, 4);
        System.out.println((find(2) == find(0)) + " " + (find(3) == find(5)) + " " + comps);
        union(2, 4);
        System.out.println(comps + " " + size[find(0)]);
    }
}`, 'true false 3\n2 5'),
    ],
    dryrun: [
      trace(['Op', 'parent', 'Components'], [['start', '[0, 1, 2, 3, 4, 5]', '6'], ['union(0, 1)', '[0, 0, 2, 3, 4, 5]', '5'], ['union(1, 2)', '[0, 0, 0, 3, 4, 5]', '4'], ['union(3, 4)', '[0, 0, 0, 3, 3, 5]', '3'], ['union(2, 4)', '[0, 0, 0, 0, 3, 5]', '2']]),
      q(choice('uf-dry-1', 'In union(2, 4), why does root 3 go under root 0 (not the reverse)?', ['3 > 0', 'Set {0, 1, 2} is larger than {3, 4}', 'Random', '4 was second'], 1, 'Smaller tree under larger keeps it flat.', 'union-find')),
    ],
    complexity: [p('O(α(n)) amortised per find or union with both tricks; O(n) space. α is the inverse Ackermann function, below 5 for any input that fits in the universe.')],
    practise: [
      q(choice('uf-p-1', 'union returns false when…', ['the sets are large', 'both elements already have the same root', 'one element is a root', 'never'], 1, 'Adding that edge would close a cycle.', 'union-find')),
      q(choice('uf-p-2', 'Can Union-Find remove an edge and split a group?', ['Yes, in O(1)', 'No, it only merges', 'Yes, in O(log n)', 'Only with path compression'], 1, 'Splitting needs other structures (or offline tricks).', 'union-find')),
    ],
  },
  mistakes: [
    'Comparing parent[a] with parent[b] instead of roots.',
    'Forgetting to decrement the component count only on a real merge.',
    'Skipping union by size (and getting long chains without compression).',
  ],
  interview: [{ q: 'Union-Find or DFS for connectivity?', a: 'Static graph, one question: DFS is fine. Edges arriving over time with queries in between: Union-Find answers each in near O(1).' }],
  problems: [
    problem({
      id: 'uf-redundant', title: 'Redundant connection', difficulty: 'medium', concepts: ['union-find'],
      statement: 'A tree on vertices 1..n had one extra edge added, giving n edges. Return the edge that can be removed to leave a tree; if several work, return the one that appears last.',
      constraints: ['3 ≤ n ≤ 1000'],
      sig: { name: 'findRedundant', params: [['edges', 'int[][]']], returns: 'int[]' },
      tests: [
        { args: [[[1, 2], [1, 3], [2, 3]]], expect: [2, 3], sample: true }, { args: [[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]], expect: [1, 4] },
        { args: [[[1, 2], [2, 3], [1, 3]]], expect: [1, 3] }, { args: [[[3, 4], [1, 2], [2, 4], [3, 5], [2, 5]]], expect: [2, 5] }, { args: [[[1, 2], [1, 3], [1, 4], [3, 4]]], expect: [3, 4] },
      ],
      hints: ['Add edges one at a time.', 'An edge whose ends are already connected closes the cycle.', 'With union-find, that’s when union returns false.'],
      approaches: [{ title: 'First failed union', idea: 'The cycle-closing edge is redundant.', code: String.raw`class Solution {
    private int[] parent;

    public int[] findRedundant(int[][] edges) {
        parent = new int[edges.length + 1];
        for (int i = 0; i < parent.length; i++) parent[i] = i;
        for (int[] e : edges) {
            int a = find(e[0]), b = find(e[1]);
            if (a == b) return e;
            parent[a] = b;
        }
        return new int[0];
    }

    private int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }
}`, time: 'O(n α(n))', space: 'O(n)' }],
      expected: { time: 'O(n α(n))', space: 'O(n)' },
    }),
    problem({
      id: 'uf-provinces', title: 'Number of provinces', difficulty: 'medium', concepts: ['union-find'],
      statement: 'm[i][j] = 1 if cities i and j are directly connected (m is symmetric, m[i][i] = 1). Return the number of connected groups.',
      constraints: ['1 ≤ n ≤ 200'],
      sig: { name: 'findCircleNum', params: [['m', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 1, 0], [1, 1, 0], [0, 0, 1]]], expect: 2, sample: true }, { args: [[[1, 0, 0], [0, 1, 0], [0, 0, 1]]], expect: 3 }, { args: [[[1]]], expect: 1 },
        { args: [[[1, 0, 0, 1], [0, 1, 1, 0], [0, 1, 1, 1], [1, 0, 1, 1]]], expect: 1 }, { args: [[[1, 1], [1, 1]]], expect: 1 },
      ],
      hints: ['Start with n groups.', 'Union i and j for every 1 above the diagonal.', 'Each successful union removes one group.'],
      approaches: [{ title: 'Union per connection', idea: 'Count successful merges.', code: String.raw`class Solution {
    private int[] parent;

    public int findCircleNum(int[][] m) {
        int n = m.length, groups = n;
        parent = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)
                if (m[i][j] == 1) {
                    int a = find(i), b = find(j);
                    if (a != b) { parent[a] = b; groups--; }
                }
        return groups;
    }

    private int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }
}`, time: 'O(n² α(n))', space: 'O(n)' }],
      expected: { time: 'O(n²)', space: 'O(n)' },
    }),
    problem({
      id: 'uf-equations', title: 'Satisfiable equations', difficulty: 'medium', concepts: ['union-find'],
      statement: 'Each equation is "x==y" or "x!=y" for lowercase letters x, y. Return true if all can hold at once.',
      constraints: ['1 ≤ equations ≤ 500'],
      sig: { name: 'equationsPossible', params: [['eqs', 'String[]']], returns: 'boolean' },
      tests: [
        { args: [['a==b', 'b!=a']], expect: false, sample: true }, { args: [['b==a', 'a==b']], expect: true }, { args: [['a==b', 'b==c', 'a==c']], expect: true },
        { args: [['a==b', 'b!=c', 'c==a']], expect: false, note: 'order doesn’t matter' }, { args: [['c==c', 'b==d', 'x!=z']], expect: true },
      ],
      hints: ['Equalities group letters together.', 'Process all "==" first with union.', 'Then any "!=" whose letters share a root is a contradiction.'],
      approaches: [{ title: 'Two passes', idea: 'Merge equals, then check the not-equals.', code: String.raw`class Solution {
    private final int[] parent = new int[26];

    public boolean equationsPossible(String[] eqs) {
        for (int i = 0; i < 26; i++) parent[i] = i;
        for (String e : eqs)
            if (e.charAt(1) == '=') parent[find(e.charAt(0) - 'a')] = find(e.charAt(3) - 'a');
        for (String e : eqs)
            if (e.charAt(1) == '!' && find(e.charAt(0) - 'a') == find(e.charAt(3) - 'a')) return false;
        return true;
    }

    private int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }
}`, time: 'O(n α(26))', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('uf-a-1', 'With path compression and union by size, each operation costs…', ['O(n)', 'O(log n)', 'O(α(n)), nearly constant', 'O(1) exactly'], 2, 'Amortised inverse Ackermann.', 'union-find'),
      choice('uf-a-2', 'Two elements are in the same set when…', ['parent[a] == parent[b]', 'find(a) == find(b)', 'a == b', 'size[a] == size[b]'], 1, 'Only roots identify sets.', 'union-find'),
      output('uf-a-3', 'What does this print?', 'int[] parent = {0, 0, 1, 2};\nint x = 3;\nwhile (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }\nSystem.out.println(x + " " + java.util.Arrays.toString(parent));', '0 [0, 0, 1, 1]', 'Path halving pointed 3 at its grandparent 1, then reached 0.', 'union-find'),
      choice('uf-a-4', 'Kruskal’s MST algorithm uses Union-Find to…', ['sort edges', 'skip edges that would form a cycle', 'find shortest paths', 'colour vertices'], 1, 'An edge inside one set closes a cycle.', 'union-find'),
    ],
    problems: ['uf-redundant'],
  },
  takeaways: [
    'Parent array; roots name sets.',
    'Path compression + union by size: near O(1).',
    'Failed union ⇒ the edge closes a cycle.',
  ],
  sources: [{ title: 'Tarjan, “Efficiency of a good but not linear set union algorithm” (1975)' }],
}

export const UNION_FIND = [dsu]
