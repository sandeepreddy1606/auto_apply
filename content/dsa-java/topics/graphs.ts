import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

const BUILD = String.raw`    static List<List<Integer>> build(int n, int[][] edges, boolean directed) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            if (!directed) adj.get(e[1]).add(e[0]);
        }
        return adj;
    }`

export const graphBasics: Topic = {
  id: 'graph-basics',
  title: 'Graphs and representations',
  summary: 'Vertices joined by edges: directed or not, weighted or not. Store them as an adjacency list (usually), a matrix, or an edge list.',
  tagline: 'Things and the links between them',
  hook: { big: 'V + E', small: 'the size of an adjacency list, and the cost of most graph algorithms.' },
  terms: [
    { term: 'Vertex / edge', def: 'A node / a connection between two nodes.' },
    { term: 'Degree', def: 'Number of edges at a vertex (in-degree and out-degree when directed).' },
    { term: 'Sparse / dense', def: 'E close to V / E close to V².' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['collections-tour', 'arrays-basics'],
  objectives: [
    'Build an adjacency list from an edge list',
    'Choose between list, matrix and edge list',
    'Use degrees to answer simple questions',
  ],
  concepts: ['graphs'],
  steps: {
    understand: [
      p('Most problems give edges as pairs [u, v] with vertices numbered 0 to n − 1. Convert them to an adjacency list: for each vertex, the list of its neighbours. Undirected edges are added in both directions.'),
      table(['Representation', 'Space', 'Is u–v an edge?', 'List neighbours of u', 'Best for'], [
        ['Adjacency list', 'O(V + E)', 'O(deg u)', 'O(deg u)', 'most problems (sparse graphs)'],
        ['Adjacency matrix', 'O(V²)', 'O(1)', 'O(V)', 'dense graphs, V ≤ ~2000'],
        ['Edge list', 'O(E)', 'O(E)', 'O(E)', 'Kruskal, Bellman-Ford'],
      ]),
      key('Handshake lemma', 'The sum of all degrees in an undirected graph is 2E: every edge touches two ends.'),
    ],
    logic: [
      ul([
        'List<List<Integer>> adj: one ArrayList per vertex.',
        'Undirected: add v to adj[u] and u to adj[v].',
        'Weighted: store int[]{v, w} pairs.',
        'Problems sometimes number vertices 1..n: allocate n + 1 lists or subtract 1.',
      ]),
      warn('Generic arrays', 'new List<Integer>[n] needs an unchecked cast; a List<List<Integer>> avoids the warning.'),
    ],
    java: [
      java('Edge list to adjacency list', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int n = 5;
        int[][] edges = {{0, 1}, {0, 2}, {1, 2}, {3, 4}};
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        System.out.println(adj);

        int[] deg = new int[n];
        int total = 0;
        for (int u = 0; u < n; u++) { deg[u] = adj.get(u).size(); total += deg[u]; }
        System.out.println(Arrays.toString(deg) + " edges=" + total / 2);
    }
}`, '[[1, 2], [0, 2], [0, 1], [4], [3]]\n[2, 2, 2, 1, 1] edges=4'),
    ],
    dryrun: [
      trace(['Edge', 'adj after'], [['[0, 1]', '0: [1]  1: [0]'], ['[0, 2]', '0: [1, 2]  2: [0]'], ['[1, 2]', '1: [0, 2]  2: [0, 1]'], ['[3, 4]', '3: [4]  4: [3]']]),
      q(choice('gb-dry-1', 'How many entries do all the lists hold in total?', ['4', '5', '8', '10'], 2, 'Each undirected edge is stored twice.', 'graphs')),
    ],
    complexity: [p('Building the adjacency list: O(V + E) time and space. A matrix costs O(V²) space regardless of E.')],
    practise: [
      q(choice('gb-p-1', 'A graph has 10⁵ vertices and 2 · 10⁵ edges. Which representation?', ['Adjacency matrix', 'Adjacency list', 'Either', 'Neither'], 1, 'A matrix would need 10¹⁰ cells.', 'graphs')),
      q(choice('gb-p-2', 'An undirected simple graph with n vertices has at most how many edges?', ['n', 'n − 1', 'n(n − 1)/2', 'n²'], 2, 'Every pair at most once.', 'graphs')),
    ],
  },
  mistakes: [
    'Adding undirected edges only one way.',
    'Off-by-one with 1-based vertex numbers.',
    'Using a matrix for a large sparse graph.',
  ],
  interview: [{ q: 'What is a tree, in graph terms?', a: 'A connected undirected graph with no cycles; equivalently, connected with exactly n − 1 edges.' }],
  problems: [
    problem({
      id: 'gb-judge', title: 'Find the judge', difficulty: 'easy', concepts: ['graphs'],
      statement: 'People are 1..n. trust[i] = [a, b] means a trusts b. The judge trusts nobody and is trusted by everyone else. Return the judge’s label, or −1.',
      constraints: ['1 ≤ n ≤ 1000', '0 ≤ trust.length ≤ 10⁴'],
      sig: { name: 'findJudge', params: [['n', 'int'], ['trust', 'int[][]']], returns: 'int' },
      tests: [
        { args: [3, [[1, 3], [2, 3]]], expect: 3, sample: true }, { args: [2, [[1, 2]]], expect: 2 }, { args: [3, [[1, 3], [2, 3], [3, 1]]], expect: -1, note: 'the candidate trusts someone' },
        { args: [1, []], expect: 1, note: 'alone' }, { args: [4, [[1, 3], [1, 4], [2, 3], [2, 4], [4, 3]]], expect: 3 },
      ],
      hints: ['Think in-degree and out-degree.', 'The judge has in-degree n − 1 and out-degree 0.', 'One score: +1 when trusted, −1 when trusting; look for n − 1.'],
      approaches: [{ title: 'Degree score', idea: 'in − out must equal n − 1.', code: String.raw`class Solution {
    public int findJudge(int n, int[][] trust) {
        int[] score = new int[n + 1];
        for (int[] t : trust) { score[t[0]]--; score[t[1]]++; }
        for (int i = 1; i <= n; i++) if (score[i] == n - 1) return i;
        return -1;
    }
}`, time: 'O(n + E)', space: 'O(n)' }],
      expected: { time: 'O(n + E)', space: 'O(n)' },
    }),
    problem({
      id: 'gb-star', title: 'Center of a star', difficulty: 'easy', concepts: ['graphs'],
      statement: 'The edges form a star: one center joined to every other vertex. Return the center.',
      constraints: ['3 ≤ n ≤ 10⁵', 'edges.length = n − 1'],
      sig: { name: 'findCenter', params: [['edges', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 2], [2, 3], [4, 2]]], expect: 2, sample: true }, { args: [[[1, 2], [5, 1], [1, 3], [1, 4]]], expect: 1 }, { args: [[[1, 3], [2, 3]]], expect: 3 },
        { args: [[[3, 1], [3, 2], [3, 4]]], expect: 3 }, { args: [[[2, 1], [1, 3]]], expect: 1 },
      ],
      hints: ['The center is on every edge.', 'So it’s on the first two edges.', 'Return the vertex they share.'],
      approaches: [{ title: 'Shared endpoint', idea: 'Two edges are enough.', code: String.raw`class Solution {
    public int findCenter(int[][] edges) {
        int a = edges[0][0], b = edges[0][1];
        return a == edges[1][0] || a == edges[1][1] ? a : b;
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('gb-a-1', 'Space for an adjacency list is…', ['O(V)', 'O(E)', 'O(V + E)', 'O(V²)'], 2, 'One list per vertex plus the entries.', 'graphs'),
      choice('gb-a-2', 'Checking “is there an edge u–v?” is O(1) with…', ['an adjacency list', 'an adjacency matrix', 'an edge list', 'none'], 1, 'Just read matrix[u][v].', 'graphs'),
      output('gb-a-3', 'What does this print?', 'int[][] edges = {{0, 1}, {1, 2}, {1, 3}};\nint[] deg = new int[4];\nfor (int[] e : edges) { deg[e[0]]++; deg[e[1]]++; }\nSystem.out.println(java.util.Arrays.toString(deg));', '[1, 3, 1, 1]', 'Vertex 1 is on all three edges.', 'graphs'),
      choice('gb-a-4', 'Sum of degrees in an undirected graph with E edges is…', ['E', '2E', 'E²', 'V'], 1, 'Each edge has two ends.', 'graphs'),
    ],
    problems: ['gb-judge'],
  },
  takeaways: [
    'Default to an adjacency list: O(V + E).',
    'Undirected edges go both ways.',
    'Degrees answer many simple questions directly.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §4.1 (Undirected graphs)' }],
}

export const bfs: Topic = {
  id: 'bfs',
  title: 'Breadth-first search',
  summary: 'Explore in rings of distance 0, 1, 2… with a queue. In an unweighted graph, BFS finds shortest paths.',
  tagline: 'Ripples on a pond',
  hook: { big: 'dist[v] = dist[u] + 1', small: 'the first time v is reached is the shortest.' },
  terms: [
    { term: 'Frontier', def: 'The vertices in the queue: discovered, not yet processed.' },
    { term: 'Parent array', def: 'Who discovered each vertex; follow it back to rebuild a path.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['graph-basics', 'queues'],
  objectives: [
    'Run BFS with a distance array',
    'Rebuild a shortest path with parents',
    'Model implicit graphs (word ladder)',
  ],
  concepts: ['graphs', 'bfs'],
  steps: {
    understand: [
      p('A queue processes vertices in the order they were discovered, so all distance-1 vertices come out before any distance-2 vertex. That ordering is why the first discovery of a vertex uses the fewest edges.'),
      key('Mark when you enqueue', 'Set dist (or visited) when a vertex is added to the queue, not when it’s polled. Otherwise it can be enqueued many times.'),
    ],
    logic: [
      ul([
        'dist[] = −1 everywhere; dist[src] = 0; offer src.',
        'Poll u; for each neighbour v with dist[v] == −1: dist[v] = dist[u] + 1, parent[v] = u, offer v.',
        'Path: follow parent from the target back to the source, then reverse.',
        'Implicit graphs: neighbours are generated on the fly (change one letter, move one square).',
      ]),
      warn('Weighted edges', 'BFS only gives shortest paths when every edge costs the same. With weights use Dijkstra (or 0-1 BFS for weights 0 and 1).'),
    ],
    java: [
      java('Distances and a shortest path', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int n = 6;
        int[][] edges = {{0, 1}, {0, 2}, {1, 3}, {2, 3}, {3, 4}};
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }

        int[] dist = new int[n], parent = new int[n];
        Arrays.fill(dist, -1);
        Arrays.fill(parent, -1);
        Deque<Integer> q = new ArrayDeque<>();
        dist[0] = 0;
        q.offer(0);
        while (!q.isEmpty()) {
            int u = q.poll();
            for (int v : adj.get(u)) if (dist[v] == -1) { dist[v] = dist[u] + 1; parent[v] = u; q.offer(v); }
        }
        System.out.println(Arrays.toString(dist));

        LinkedList<Integer> path = new LinkedList<>();
        for (int v = 4; v != -1; v = parent[v]) path.addFirst(v);
        System.out.println(path);
    }
}`, '[0, 1, 1, 2, 3, -1]\n[0, 1, 3, 4]'),
    ],
    dryrun: [
      trace(['Poll', 'New discoveries', 'Queue after'], [['0', '1 (d1), 2 (d1)', '[1, 2]'], ['1', '3 (d2, parent 1)', '[2, 3]'], ['2', '– (3 already seen)', '[3]'], ['3', '4 (d3, parent 3)', '[4]'], ['4', '–', '[]']]),
      q(choice('bfs-dry-1', 'Why does 5 keep distance −1?', ['Bug', 'It has no edges, so BFS from 0 never reaches it', 'It’s the last vertex', 'Distances start at −1 only for 5'], 1, 'Unreachable vertices stay −1.', 'bfs')),
    ],
    complexity: [p('O(V + E) time: each vertex is enqueued once and each edge examined once (twice if undirected). O(V) space.')],
    practise: [
      q(choice('bfs-p-1', 'If you mark visited only when polling, what goes wrong?', ['Nothing', 'A vertex can be enqueued several times', 'Distances become negative', 'BFS becomes DFS'], 1, 'Several neighbours can discover it before it’s polled.', 'bfs')),
      q(choice('bfs-p-2', 'Word ladder: what are the vertices?', ['Letters', 'Words', 'Positions', 'Edges'], 1, 'Two words are adjacent if they differ in one letter.', 'bfs')),
    ],
  },
  mistakes: [
    'Marking visited at poll time.',
    'Using BFS on weighted graphs.',
    'Forgetting unreachable vertices.',
  ],
  interview: [{ q: 'Shortest path when edges have weight 0 or 1?', a: '0-1 BFS: a deque, push weight-0 neighbours to the front and weight-1 neighbours to the back. O(V + E).' }],
  problems: [
    problem({
      id: 'bfs-shortest', title: 'Shortest path length', difficulty: 'medium', concepts: ['bfs'],
      statement: 'Undirected graph with vertices 0..n − 1. Return the fewest edges on a path from src to dst, or −1 if there is none.',
      constraints: ['1 ≤ n ≤ 10⁴', '0 ≤ E ≤ 2 · 10⁴'],
      sig: { name: 'shortestPath', params: [['n', 'int'], ['edges', 'int[][]'], ['src', 'int'], ['dst', 'int']], returns: 'int' },
      tests: [
        { args: [6, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], 0, 4], expect: 3, sample: true }, { args: [3, [[0, 1]], 0, 2], expect: -1, note: 'unreachable' },
        { args: [1, [], 0, 0], expect: 0 }, { args: [4, [[0, 1], [1, 2], [2, 3], [0, 3]], 0, 2], expect: 2 }, { args: [5, [[0, 1], [1, 2], [2, 3], [3, 4]], 4, 0], expect: 4 },
      ],
      hints: ['Build an adjacency list.', 'BFS from src with a distance array of −1s.', 'Return dist[dst].'],
      approaches: [{ title: 'BFS', idea: 'First discovery is shortest.', code: String.raw`import java.util.*;

class Solution {
    public int shortestPath(int n, int[][] edges, int src, int dst) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int[] dist = new int[n];
        Arrays.fill(dist, -1);
        Deque<Integer> q = new ArrayDeque<>();
        dist[src] = 0;
        q.offer(src);
        while (!q.isEmpty()) {
            int u = q.poll();
            for (int v : adj.get(u)) if (dist[v] == -1) { dist[v] = dist[u] + 1; q.offer(v); }
        }
        return dist[dst];
    }
}`, time: 'O(V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V + E)', space: 'O(V + E)' },
    }),
    problem({
      id: 'bfs-word-ladder', title: 'Word ladder', difficulty: 'hard', concepts: ['bfs'],
      statement: 'Change begin into end one letter at a time; every intermediate word (and end) must be in words. Return the number of words in the shortest sequence (including begin and end), or 0.',
      constraints: ['1 ≤ word length ≤ 10', '1 ≤ words ≤ 5000', 'lowercase, same length'],
      sig: { name: 'ladderLength', params: [['begin', 'String'], ['end', 'String'], ['words', 'String[]']], returns: 'int' },
      tests: [
        { args: ['hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log', 'cog']], expect: 5, sample: true }, { args: ['hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log']], expect: 0, note: 'end not in the list' },
        { args: ['a', 'c', ['a', 'b', 'c']], expect: 2 }, { args: ['hot', 'dog', ['hot', 'dog']], expect: 0 }, { args: ['hot', 'dot', ['dot']], expect: 2 },
      ],
      hints: ['Words are vertices; one-letter changes are edges.', 'Generate neighbours by trying all 26 letters at each position.', 'BFS by levels; remove words from the set once visited.'],
      approaches: [{ title: 'BFS over words', idea: 'Neighbours generated on the fly.', code: String.raw`import java.util.*;

class Solution {
    public int ladderLength(String begin, String end, String[] words) {
        Set<String> left = new HashSet<>(Arrays.asList(words));
        if (!left.contains(end)) return 0;
        Deque<String> q = new ArrayDeque<>();
        q.offer(begin);
        left.remove(begin);
        for (int steps = 1; !q.isEmpty(); steps++) {
            for (int k = q.size(); k > 0; k--) {
                String w = q.poll();
                if (w.equals(end)) return steps;
                char[] c = w.toCharArray();
                for (int i = 0; i < c.length; i++) {
                    char old = c[i];
                    for (char x = 'a'; x <= 'z'; x++) {
                        c[i] = x;
                        String nw = new String(c);
                        if (left.remove(nw)) q.offer(nw);
                    }
                    c[i] = old;
                }
            }
        }
        return 0;
    }
}`, time: 'O(N · L · 26)', space: 'O(N · L)' }],
      expected: { time: 'O(N · L · 26)', space: 'O(N · L)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bfs-a-1', 'BFS uses…', ['a stack', 'a queue', 'a heap', 'recursion'], 1, 'First discovered, first processed.', 'bfs'),
      choice('bfs-a-2', 'BFS finds shortest paths when…', ['edges have any weights', 'all edges have equal weight', 'the graph is a tree only', 'never'], 1, 'It counts edges.', 'bfs'),
      choice('bfs-a-3', 'BFS on an adjacency list costs…', ['O(V)', 'O(E)', 'O(V + E)', 'O(V · E)'], 2, 'Every vertex and edge once.', 'bfs'),
      choice('bfs-a-4', 'To rebuild the path, store…', ['each vertex’s parent', 'each vertex’s degree', 'the whole queue', 'nothing'], 0, 'Follow parents back from the target.', 'bfs'),
    ],
    problems: ['bfs-shortest'],
  },
  takeaways: [
    'Queue + distance array; mark when enqueuing.',
    'Shortest paths in unweighted graphs.',
    'Parents rebuild the path; implicit graphs generate neighbours.',
  ],
  sources: [{ title: 'CLRS, 4th ed., §20.2 (Breadth-first search)' }],
}

export const dfs: Topic = {
  id: 'dfs',
  title: 'Depth-first search',
  summary: 'Go as deep as possible, then backtrack. DFS finds connected components, paths and the structure later algorithms need.',
  tagline: 'Deep first, back later',
  hook: { big: 'visited[]', small: 'the one line that stops DFS looping forever.' },
  terms: [
    { term: 'Connected component', def: 'A maximal set of vertices all reachable from each other.' },
    { term: 'Visited', def: 'A boolean per vertex so each is explored once.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['graph-basics', 'recursion-basics'],
  objectives: [
    'Write recursive and iterative DFS',
    'Count connected components',
    'Answer reachability questions',
  ],
  concepts: ['graphs', 'dfs'],
  steps: {
    understand: [
      p('From a vertex, visit an unvisited neighbour and continue from there; when stuck, return to the previous vertex. Running DFS from every unvisited vertex splits the graph into components: each new start is a new component.'),
      table(['', 'BFS', 'DFS'], [['Structure', 'queue', 'stack / recursion'], ['Shortest paths (unweighted)', 'yes', 'no'], ['Components, cycles, topological order', 'possible', 'natural'], ['Memory', 'widest level', 'deepest path']]),
      key('Recursion depth', 'Java’s default stack handles roughly 10⁴ nested calls. For bigger graphs (or long paths), use an explicit stack.'),
    ],
    logic: [
      ul([
        'dfs(u): visited[u] = true; for each v not visited: dfs(v).',
        'Components: for u in 0..n−1, if not visited, count++ and dfs(u).',
        'Iterative: push the start; pop u; skip if visited; mark; push unvisited neighbours.',
      ]),
      warn('Iterative order', 'An explicit stack visits neighbours in reverse order compared with recursion. Both are valid DFS.'),
    ],
    java: [
      java('Traversal order and components', String.raw`import java.util.*;

public class Main {
    static List<List<Integer>> adj = new ArrayList<>();
    static boolean[] seen;
    static List<Integer> order = new ArrayList<>();

    static void dfs(int u) {
        seen[u] = true;
        order.add(u);
        for (int v : adj.get(u)) if (!seen[v]) dfs(v);
    }

    public static void main(String[] args) {
        int n = 6;
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : new int[][]{{0, 1}, {0, 2}, {1, 3}, {2, 4}}) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        seen = new boolean[n];
        dfs(0);
        System.out.println(order);
        int comps = 1;
        for (int u = 0; u < n; u++) if (!seen[u]) { comps++; dfs(u); }
        System.out.println(comps);
    }
}`, '[0, 1, 3, 2, 4]\n2'),
    ],
    dryrun: [
      trace(['Call', 'Neighbours', 'Action'], [['dfs(0)', '1, 2', 'go to 1'], ['dfs(1)', '0, 3', '0 seen; go to 3'], ['dfs(3)', '1', 'seen; return'], ['back in 0', '2', 'go to 2'], ['dfs(2)', '0, 4', 'go to 4'], ['dfs(4)', '2', 'return all the way']]),
      q(choice('dfs-dry-1', 'Why is 5 not in the printed order?', ['Bug', 'It’s in a different component', 'It has degree 2', 'DFS skips the last vertex'], 1, 'Nothing connects it to 0.', 'dfs')),
    ],
    complexity: [p('O(V + E) time, O(V) space for visited and the stack.')],
    practise: [
      q(choice('dfs-p-1', 'Components in 5 vertices with edges 0–1, 1–2, 3–4?', ['1', '2', '3', '5'], 1, '{0, 1, 2} and {3, 4}.', 'dfs')),
      q(choice('dfs-p-2', 'A path graph of 10⁵ vertices with recursive DFS risks…', ['wrong answers', 'StackOverflowError', 'O(n²) time', 'nothing'], 1, 'Recursion depth 10⁵.', 'dfs')),
    ],
  },
  mistakes: [
    'Forgetting the visited check (infinite recursion on cycles).',
    'Deep recursion on large graphs.',
    'Counting components without looping over all vertices.',
  ],
  interview: [{ q: 'Number of connected components as edges are added?', a: 'Union-Find: start with n components and decrement on every union that merges two different sets.' }],
  problems: [
    problem({
      id: 'dfs-components', title: 'Count components', difficulty: 'medium', concepts: ['dfs'],
      statement: 'Undirected graph with vertices 0..n − 1. Return the number of connected components.',
      constraints: ['1 ≤ n ≤ 2000', '0 ≤ E ≤ 5000'],
      sig: { name: 'countComponents', params: [['n', 'int'], ['edges', 'int[][]']], returns: 'int' },
      tests: [
        { args: [5, [[0, 1], [1, 2], [3, 4]]], expect: 2, sample: true }, { args: [5, [[0, 1], [1, 2], [2, 3], [3, 4]]], expect: 1 }, { args: [3, []], expect: 3, note: 'no edges' },
        { args: [1, []], expect: 1 }, { args: [6, [[0, 1], [2, 3], [4, 5], [1, 0]]], expect: 3, note: 'duplicate edge' },
      ],
      hints: ['Build an adjacency list.', 'Loop over all vertices; start a DFS from each unvisited one.', 'Each start is a new component.'],
      approaches: [{ title: 'DFS from every unvisited vertex', idea: 'Count the starts.', code: String.raw`import java.util.*;

class Solution {
    public int countComponents(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        boolean[] seen = new boolean[n];
        int count = 0;
        Deque<Integer> st = new ArrayDeque<>();
        for (int s = 0; s < n; s++) {
            if (seen[s]) continue;
            count++;
            seen[s] = true;
            st.push(s);
            while (!st.isEmpty()) {
                int u = st.pop();
                for (int v : adj.get(u)) if (!seen[v]) { seen[v] = true; st.push(v); }
            }
        }
        return count;
    }
}`, time: 'O(V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V + E)', space: 'O(V + E)' },
    }),
    problem({
      id: 'dfs-path', title: 'Does a path exist?', difficulty: 'easy', concepts: ['dfs'],
      statement: 'Undirected graph with vertices 0..n − 1. Return true if dst is reachable from src.',
      constraints: ['1 ≤ n ≤ 2 · 10⁴'],
      sig: { name: 'validPath', params: [['n', 'int'], ['edges', 'int[][]'], ['src', 'int'], ['dst', 'int']], returns: 'boolean' },
      tests: [
        { args: [3, [[0, 1], [1, 2], [2, 0]], 0, 2], expect: true, sample: true }, { args: [6, [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], 0, 5], expect: false },
        { args: [1, [], 0, 0], expect: true, note: 'src = dst' }, { args: [2, [[0, 1]], 1, 0], expect: true }, { args: [4, [[0, 1], [2, 3]], 0, 3], expect: false },
      ],
      hints: ['Explore from src.', 'Stop as soon as you reach dst.', 'Use an explicit stack so long paths don’t overflow.'],
      approaches: [{ title: 'Iterative DFS', idea: 'Search until dst is found.', code: String.raw`import java.util.*;

class Solution {
    public boolean validPath(int n, int[][] edges, int src, int dst) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        boolean[] seen = new boolean[n];
        Deque<Integer> st = new ArrayDeque<>();
        st.push(src);
        seen[src] = true;
        while (!st.isEmpty()) {
            int u = st.pop();
            if (u == dst) return true;
            for (int v : adj.get(u)) if (!seen[v]) { seen[v] = true; st.push(v); }
        }
        return false;
    }
}`, time: 'O(V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V + E)', space: 'O(V + E)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('dfs-a-1', 'DFS without a visited array on a graph with a cycle…', ['works', 'loops forever', 'is faster', 'finds shortest paths'], 1, 'It keeps going round the cycle.', 'dfs'),
      choice('dfs-a-2', 'DFS gives shortest paths in unweighted graphs.', ['True', 'False'], 1, 'Use BFS for that.', 'dfs'),
      choice('dfs-a-3', 'DFS runs in…', ['O(V)', 'O(V + E)', 'O(V · E)', 'O(E log V)'], 1, 'Each vertex and edge once, like BFS.', 'dfs'),
      choice('dfs-a-4', 'Each time the outer loop starts a new DFS, you’ve found…', ['a cycle', 'a new component', 'a leaf', 'the shortest path'], 1, 'Everything reachable was already marked.', 'dfs'),
    ],
    problems: ['dfs-components'],
  },
  takeaways: [
    'Recursive or explicit stack; always a visited array.',
    'Outer loop over vertices counts components.',
    'O(V + E); watch recursion depth in Java.',
  ],
  sources: [{ title: 'Tarjan, “Depth-first search and linear graph algorithms” (1972)' }],
}

export const grids: Topic = {
  id: 'grids',
  title: 'Grids as graphs',
  summary: 'Each cell is a vertex; its up/down/left/right neighbours are edges. Flood fill, islands and multi-source BFS follow directly.',
  tagline: 'Every cell is a vertex',
  hook: { big: '4 directions', small: 'replace the adjacency list in every grid problem.' },
  terms: [
    { term: 'Flood fill', def: 'Spread from a cell to all connected cells of the same kind.' },
    { term: 'Multi-source BFS', def: 'Start BFS with many cells in the queue at distance 0.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['bfs', 'dfs', 'matrices'],
  objectives: [
    'Walk the 4 neighbours with direction arrays',
    'Count islands with flood fill',
    'Run multi-source BFS for “time to spread” problems',
  ],
  concepts: ['graphs', 'grids'],
  steps: {
    understand: [
      p('A grid doesn’t need an adjacency list: from (r, c) the neighbours are (r ± 1, c) and (r, c ± 1), if they are inside the grid. You can mark visited cells by changing them in place (when allowed) instead of a separate boolean grid.'),
      key('Multi-source BFS', 'When several cells start spreading at once (rotting oranges, nearest exit), put all of them in the queue first. BFS levels are then minutes of spreading.'),
    ],
    logic: [
      ul([
        'int[] DR = {1, −1, 0, 0}, DC = {0, 0, 1, −1}.',
        'Bounds check before reading: 0 ≤ r < R and 0 ≤ c < C.',
        'Islands: for each unvisited land cell, count++ and flood-fill it to water.',
        'Shortest path in a maze: BFS with dist[r][c].',
      ]),
      warn('Recursion on big grids', 'A 1000 × 1000 grid can make recursive flood fill a million calls deep. Use BFS or an explicit stack there.'),
    ],
    java: [
      java('Islands and a maze', String.raw`import java.util.*;

public class Main {
    static int[] DR = {1, -1, 0, 0}, DC = {0, 0, 1, -1};

    static void sink(char[][] g, int r, int c) {
        if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] != '1') return;
        g[r][c] = '0';
        for (int d = 0; d < 4; d++) sink(g, r + DR[d], c + DC[d]);
    }

    public static void main(String[] args) {
        String[] rows = {"11000", "11000", "00100", "00011"};
        char[][] g = new char[rows.length][];
        for (int i = 0; i < rows.length; i++) g[i] = rows[i].toCharArray();
        int islands = 0;
        for (int r = 0; r < g.length; r++)
            for (int c = 0; c < g[0].length; c++)
                if (g[r][c] == '1') { islands++; sink(g, r, c); }
        System.out.println(islands);

        int[][] maze = {{0, 0, 0}, {1, 1, 0}, {0, 0, 0}};
        int[][] dist = new int[3][3];
        for (int[] row : dist) Arrays.fill(row, -1);
        Deque<int[]> q = new ArrayDeque<>();
        dist[0][0] = 0;
        q.offer(new int[]{0, 0});
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            for (int d = 0; d < 4; d++) {
                int nr = cur[0] + DR[d], nc = cur[1] + DC[d];
                if (nr >= 0 && nc >= 0 && nr < 3 && nc < 3 && maze[nr][nc] == 0 && dist[nr][nc] == -1) {
                    dist[nr][nc] = dist[cur[0]][cur[1]] + 1;
                    q.offer(new int[]{nr, nc});
                }
            }
        }
        System.out.println(dist[2][2]);
    }
}`, '3\n4'),
    ],
    dryrun: [
      trace(['Minute', 'Newly rotten', 'Fresh left'], [['0', '(0,0)', '6'], ['1', '(0,1) (1,0)', '4'], ['2', '(0,2) (1,1)', '2'], ['3', '(2,1)', '1'], ['4', '(2,2)', '0']], 'rotting oranges on [[2,1,1],[1,1,0],[0,1,1]]'),
      q(choice('gd-dry-1', 'In the island grid, why are the cells at (2,2) and (3,3) separate islands?', ['They’re diagonal, and only 4 directions connect', 'Different values', 'Grid edge', 'They aren’t'], 0, 'Diagonals are not neighbours here.', 'grids')),
    ],
    complexity: [p('O(R · C) time: each cell is visited once and has 4 neighbours. Space O(R · C) for the queue or recursion in the worst case.')],
    practise: [
      q(choice('gd-p-1', 'Cells of a 3 × 4 grid as a graph: how many vertices?', ['7', '12', '24', '48'], 1, 'One per cell.', 'grids')),
      q(choice('gd-p-2', 'All rotten oranges spread at once. You should…', ['BFS from each rotten one separately', 'put all rotten ones in the queue first', 'use DFS', 'sort the cells'], 1, 'Multi-source BFS: one pass, correct minutes.', 'grids')),
    ],
  },
  mistakes: [
    'Reading the grid before the bounds check.',
    'Using diagonal moves when only 4 directions are allowed.',
    'Starting separate BFS runs for each source (too slow, wrong times).',
  ],
  interview: [{ q: 'Distance from every cell to the nearest 0?', a: 'Multi-source BFS from all 0 cells at once; each cell’s distance is set when it’s first reached. O(R · C).' }],
  problems: [
    problem({
      id: 'gd-islands', title: 'Number of islands', difficulty: 'medium', concepts: ['grids', 'dfs'],
      statement: 'grid has "1" for land and "0" for water. Islands connect horizontally and vertically. Return the number of islands.',
      constraints: ['1 ≤ R, C ≤ 300'],
      sig: { name: 'numIslands', params: [['grid', 'char[][]']], returns: 'int' },
      tests: [
        { args: [[['1', '1', '1', '1', '0'], ['1', '1', '0', '1', '0'], ['1', '1', '0', '0', '0'], ['0', '0', '0', '0', '0']]], expect: 1, sample: true },
        { args: [[['1', '1', '0', '0', '0'], ['1', '1', '0', '0', '0'], ['0', '0', '1', '0', '0'], ['0', '0', '0', '1', '1']]], expect: 3 },
        { args: [[['0']]], expect: 0 }, { args: [[['1']]], expect: 1 }, { args: [[['1', '0', '1'], ['0', '1', '0'], ['1', '0', '1']]], expect: 5, note: 'diagonals don’t connect' },
      ],
      hints: ['Scan every cell.', 'On land: count it and flood-fill the whole island to water.', 'Use BFS or a stack to avoid deep recursion.'],
      approaches: [{ title: 'Flood fill with BFS', idea: 'Each island is erased when found.', code: String.raw`import java.util.*;

class Solution {
    public int numIslands(char[][] grid) {
        int R = grid.length, C = grid[0].length, count = 0;
        int[] dr = {1, -1, 0, 0}, dc = {0, 0, 1, -1};
        for (int r = 0; r < R; r++) {
            for (int c = 0; c < C; c++) {
                if (grid[r][c] != '1') continue;
                count++;
                grid[r][c] = '0';
                Deque<int[]> q = new ArrayDeque<>();
                q.offer(new int[]{r, c});
                while (!q.isEmpty()) {
                    int[] cur = q.poll();
                    for (int d = 0; d < 4; d++) {
                        int nr = cur[0] + dr[d], nc = cur[1] + dc[d];
                        if (nr >= 0 && nc >= 0 && nr < R && nc < C && grid[nr][nc] == '1') {
                            grid[nr][nc] = '0';
                            q.offer(new int[]{nr, nc});
                        }
                    }
                }
            }
        }
        return count;
    }
}`, time: 'O(R · C)', space: 'O(R · C)' }],
      expected: { time: 'O(R · C)', space: 'O(R · C)' },
    }),
    problem({
      id: 'gd-rotting', title: 'Rotting oranges', difficulty: 'medium', concepts: ['grids', 'bfs'],
      statement: '0 = empty, 1 = fresh, 2 = rotten. Each minute, fresh oranges next to a rotten one (4 directions) rot. Return the minutes until none are fresh, or −1 if that never happens.',
      constraints: ['1 ≤ R, C ≤ 10'],
      sig: { name: 'orangesRotting', params: [['grid', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[2, 1, 1], [1, 1, 0], [0, 1, 1]]], expect: 4, sample: true }, { args: [[[2, 1, 1], [0, 1, 1], [1, 0, 1]]], expect: -1, note: 'one is unreachable' },
        { args: [[[0, 2]]], expect: 0, note: 'nothing fresh' }, { args: [[[1]]], expect: -1 }, { args: [[[2, 1, 1, 1, 2]]], expect: 2, note: 'two sources' },
      ],
      hints: ['Put every rotten orange in the queue first and count the fresh ones.', 'Process the queue level by level; each level is one minute.', 'At the end, any fresh left means −1.'],
      approaches: [{ title: 'Multi-source BFS', idea: 'Levels are minutes.', code: String.raw`import java.util.*;

class Solution {
    public int orangesRotting(int[][] grid) {
        int R = grid.length, C = grid[0].length, fresh = 0, minutes = 0;
        Deque<int[]> q = new ArrayDeque<>();
        for (int r = 0; r < R; r++)
            for (int c = 0; c < C; c++) {
                if (grid[r][c] == 2) q.offer(new int[]{r, c});
                else if (grid[r][c] == 1) fresh++;
            }
        int[] dr = {1, -1, 0, 0}, dc = {0, 0, 1, -1};
        while (fresh > 0 && !q.isEmpty()) {
            minutes++;
            for (int k = q.size(); k > 0; k--) {
                int[] cur = q.poll();
                for (int d = 0; d < 4; d++) {
                    int nr = cur[0] + dr[d], nc = cur[1] + dc[d];
                    if (nr >= 0 && nc >= 0 && nr < R && nc < C && grid[nr][nc] == 1) {
                        grid[nr][nc] = 2;
                        fresh--;
                        q.offer(new int[]{nr, nc});
                    }
                }
            }
        }
        return fresh == 0 ? minutes : -1;
    }
}`, time: 'O(R · C)', space: 'O(R · C)' }],
      expected: { time: 'O(R · C)', space: 'O(R · C)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('gd-a-1', 'Neighbours of (r, c) with 4-directional moves:', ['(r ± 1, c ± 1)', '(r ± 1, c) and (r, c ± 1)', 'all 8 around', 'only (r + 1, c)'], 1, 'Up, down, left, right.', 'grids'),
      choice('gd-a-2', 'Counting islands on an R × C grid costs…', ['O(R + C)', 'O(R · C)', 'O((R · C)²)', 'O(R · C · log)'], 1, 'Each cell once.', 'grids'),
      output('gd-a-3', 'What does this print?', 'int R = 3, C = 3, r = 0, c = 2, count = 0;\nint[] dr = {1, -1, 0, 0}, dc = {0, 0, 1, -1};\nfor (int d = 0; d < 4; d++) { int nr = r + dr[d], nc = c + dc[d]; if (nr >= 0 && nc >= 0 && nr < R && nc < C) count++; }\nSystem.out.println(count);', '2', 'A corner cell has only 2 neighbours inside the grid.', 'grids'),
      choice('gd-a-4', 'Why is multi-source BFS better than one BFS per source?', ['It isn’t', 'One pass computes the nearest-source distance for every cell', 'Less code only', 'It uses DFS'], 1, 'O(R · C) instead of O(sources · R · C).', 'grids'),
    ],
    problems: ['gd-islands'],
  },
  takeaways: [
    'Direction arrays replace the adjacency list.',
    'Bounds check first; mark visited in place if allowed.',
    'Multi-source BFS for spreading and nearest-distance problems.',
  ],
  sources: [{ title: 'LeetCode 200 / 994 (classic problems)', url: 'https://leetcode.com/problems/number-of-islands/' }],
}

export const cyclesBipartite: Topic = {
  id: 'cycles-bipartite',
  title: 'Cycles and bipartite graphs',
  summary: 'Detect cycles in undirected graphs (a visited neighbour that isn’t your parent) and directed graphs (an edge back to the current path), and 2-colour bipartite graphs.',
  tagline: 'Loops and two-colourings',
  hook: { big: 'grey → grey', small: 'an edge to a vertex still on the stack is a directed cycle.' },
  terms: [
    { term: 'Back edge', def: 'An edge to an ancestor on the current DFS path.' },
    { term: 'Bipartite', def: 'Vertices split into two sides with every edge crossing between them.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['dfs', 'bfs'],
  objectives: [
    'Detect a cycle in an undirected graph',
    'Detect a cycle in a directed graph with three colours',
    'Check whether a graph is bipartite',
  ],
  concepts: ['graphs', 'cycles', 'bipartite'],
  steps: {
    understand: [
      table(['Question', 'Method', 'Cycle when…'], [
        ['Undirected cycle', 'DFS with parent', 'a visited neighbour is not the parent'],
        ['Directed cycle', 'DFS with white / grey / black', 'an edge reaches a grey vertex (on the current path)'],
        ['Bipartite', 'BFS/DFS 2-colouring', 'an edge joins two vertices of the same colour'],
      ]),
      key('Odd cycles', 'A graph is bipartite exactly when it has no odd-length cycle. A triangle can’t be 2-coloured; a square can.'),
    ],
    logic: [
      ul([
        'Directed: grey on entry, black on exit. Reaching black is fine (already finished); reaching grey is a cycle.',
        'Bipartite: colour the start 0; neighbours get 1 − colour; a clash means not bipartite.',
        'Loop over all vertices: the graph may be disconnected.',
      ]),
      warn('Undirected with parallel edges', 'The parent trick treats a duplicated edge u–v as no cycle. If the input can contain duplicates and they count, skip only one use of the parent edge (or use edge ids).'),
    ],
    java: [
      java('Cycles and 2-colouring', String.raw`import java.util.*;

public class Main {
${BUILD}

    static boolean dfsU(List<List<Integer>> adj, int u, int parent, boolean[] seen) {
        seen[u] = true;
        for (int v : adj.get(u)) {
            if (v == parent) continue;
            if (seen[v] || dfsU(adj, v, u, seen)) return true;
        }
        return false;
    }

    static boolean undirectedCycle(int n, int[][] edges) {
        List<List<Integer>> adj = build(n, edges, false);
        boolean[] seen = new boolean[n];
        for (int s = 0; s < n; s++) if (!seen[s] && dfsU(adj, s, -1, seen)) return true;
        return false;
    }

    static boolean dfsD(List<List<Integer>> adj, int u, int[] color) {
        color[u] = 1;                                // grey: on the current path
        for (int v : adj.get(u)) {
            if (color[v] == 1) return true;
            if (color[v] == 0 && dfsD(adj, v, color)) return true;
        }
        color[u] = 2;                                // black: finished
        return false;
    }

    static boolean directedCycle(int n, int[][] edges) {
        List<List<Integer>> adj = build(n, edges, true);
        int[] color = new int[n];
        for (int s = 0; s < n; s++) if (color[s] == 0 && dfsD(adj, s, color)) return true;
        return false;
    }

    static boolean bipartite(int n, int[][] edges) {
        List<List<Integer>> adj = build(n, edges, false);
        int[] side = new int[n];
        Arrays.fill(side, -1);
        for (int s = 0; s < n; s++) {
            if (side[s] != -1) continue;
            side[s] = 0;
            Deque<Integer> q = new ArrayDeque<>();
            q.offer(s);
            while (!q.isEmpty()) {
                int u = q.poll();
                for (int v : adj.get(u)) {
                    if (side[v] == -1) { side[v] = 1 - side[u]; q.offer(v); }
                    else if (side[v] == side[u]) return false;
                }
            }
        }
        return true;
    }

    public static void main(String[] args) {
        System.out.println(undirectedCycle(4, new int[][]{{0, 1}, {1, 2}, {2, 0}, {2, 3}}) + " "
            + directedCycle(3, new int[][]{{0, 1}, {1, 2}, {2, 0}}) + " "
            + directedCycle(3, new int[][]{{0, 1}, {1, 2}, {0, 2}}));
        System.out.println(bipartite(4, new int[][]{{0, 1}, {1, 2}, {2, 3}, {3, 0}}) + " "
            + bipartite(3, new int[][]{{0, 1}, {1, 2}, {2, 0}}));
    }
}`, 'true true false\ntrue false'),
    ],
    dryrun: [
      trace(['Visit', 'Colours (0, 1, 2)', 'Edge checked', 'Result'], [['0', 'grey, white, white', '0 → 1', 'go'], ['1', 'grey, grey, white', '1 → 2', 'go'], ['2', 'grey, grey, grey', '2 → 0', '0 is grey: cycle']], 'directed 0 → 1 → 2 → 0'),
      q(choice('cb-dry-1', 'In 0 → 1, 1 → 2, 0 → 2, why is reaching 2 from 0 not a cycle?', ['2 is black (finished), not on the current path', 'It is a cycle', '2 has no edges', 'Edges are undirected'], 0, 'Two paths to one vertex isn’t a loop.', 'cycles')),
    ],
    complexity: [p('All three checks are one traversal: O(V + E) time, O(V) space.')],
    practise: [
      q(choice('cb-p-1', 'Is a cycle of 5 vertices bipartite?', ['Yes', 'No'], 1, 'Odd cycles can’t be 2-coloured.', 'bipartite')),
      q(choice('cb-p-2', 'For directed graphs, why isn’t a plain visited array enough?', ['It is', 'A visited vertex may be finished (no cycle) or on the current path (cycle)', 'Directed graphs have no cycles', 'Visited arrays don’t work with DFS'], 1, 'Grey vs black tells them apart.', 'cycles')),
    ],
  },
  mistakes: [
    'Using the undirected parent trick on a directed graph.',
    'Only checking from vertex 0 in a disconnected graph.',
    'Forgetting to turn grey vertices black on exit.',
  ],
  interview: [{ q: 'Detect a cycle in an undirected graph without DFS?', a: 'Union-Find: for each edge, if both ends are already in the same set, that edge closes a cycle.' }],
  problems: [
    problem({
      id: 'cb-bipartite', title: 'Is the graph bipartite?', difficulty: 'medium', concepts: ['bipartite'],
      statement: 'graph[u] lists the neighbours of u in an undirected graph (possibly disconnected). Return true if it is bipartite.',
      constraints: ['1 ≤ n ≤ 100'],
      sig: { name: 'isBipartite', params: [['graph', 'int[][]']], returns: 'boolean' },
      tests: [
        { args: [[[1, 3], [0, 2], [1, 3], [0, 2]]], expect: true, sample: true }, { args: [[[1, 2, 3], [0, 2], [0, 1, 3], [0, 2]]], expect: false },
        { args: [[[]]], expect: true, note: 'single vertex' }, { args: [[[1], [0], [3], [2]]], expect: true, note: 'disconnected' }, { args: [[[1, 2], [0, 2], [0, 1]]], expect: false, note: 'triangle' },
      ],
      hints: ['Try to 2-colour it.', 'Start BFS from every uncoloured vertex.', 'A neighbour with the same colour means false.'],
      approaches: [{ title: 'BFS 2-colouring', idea: 'Alternate colours level by level.', code: String.raw`import java.util.*;

class Solution {
    public boolean isBipartite(int[][] graph) {
        int n = graph.length;
        int[] side = new int[n];
        Arrays.fill(side, -1);
        for (int s = 0; s < n; s++) {
            if (side[s] != -1) continue;
            side[s] = 0;
            Deque<Integer> q = new ArrayDeque<>();
            q.offer(s);
            while (!q.isEmpty()) {
                int u = q.poll();
                for (int v : graph[u]) {
                    if (side[v] == -1) { side[v] = 1 - side[u]; q.offer(v); }
                    else if (side[v] == side[u]) return false;
                }
            }
        }
        return true;
    }
}`, time: 'O(V + E)', space: 'O(V)' }],
      expected: { time: 'O(V + E)', space: 'O(V)' },
    }),
    problem({
      id: 'cb-directed-cycle', title: 'Directed cycle', difficulty: 'medium', concepts: ['cycles'],
      statement: 'Directed graph with vertices 0..n − 1 and edges [u, v] meaning u → v. Return true if it contains a cycle.',
      constraints: ['1 ≤ n ≤ 2000', '0 ≤ E ≤ 5000'],
      sig: { name: 'hasCycle', params: [['n', 'int'], ['edges', 'int[][]']], returns: 'boolean' },
      tests: [
        { args: [3, [[0, 1], [1, 2], [2, 0]]], expect: true, sample: true }, { args: [3, [[0, 1], [1, 2], [0, 2]]], expect: false, note: 'two paths, no loop' },
        { args: [1, [[0, 0]]], expect: true, note: 'self-loop' }, { args: [4, [[0, 1], [2, 3]]], expect: false }, { args: [4, [[0, 1], [1, 2], [2, 3], [3, 1]]], expect: true },
      ],
      hints: ['Three colours: unvisited, on the current path, finished.', 'An edge into an on-path vertex is a cycle.', 'Or count with Kahn’s algorithm: a cycle leaves vertices unprocessed.'],
      approaches: [
        { title: 'Three-colour DFS', idea: 'Grey to grey means a back edge.', code: String.raw`import java.util.*;

class Solution {
    private List<List<Integer>> adj;
    private int[] color;

    public boolean hasCycle(int n, int[][] edges) {
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        color = new int[n];
        for (int s = 0; s < n; s++) if (color[s] == 0 && dfs(s)) return true;
        return false;
    }

    private boolean dfs(int u) {
        color[u] = 1;
        for (int v : adj.get(u)) {
            if (color[v] == 1) return true;
            if (color[v] == 0 && dfs(v)) return true;
        }
        color[u] = 2;
        return false;
    }
}`, time: 'O(V + E)', space: 'O(V + E)' },
        { title: 'Kahn’s count', idea: 'A DAG lets every vertex reach in-degree 0.', code: String.raw`import java.util.*;

class Solution {
    public boolean hasCycle(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n];
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); indeg[e[1]]++; }
        Deque<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);
        int done = 0;
        while (!q.isEmpty()) {
            int u = q.poll();
            done++;
            for (int v : adj.get(u)) if (--indeg[v] == 0) q.offer(v);
        }
        return done < n;
    }
}`, time: 'O(V + E)', space: 'O(V + E)' },
      ],
      expected: { time: 'O(V + E)', space: 'O(V + E)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('cb-a-1', 'A graph is bipartite exactly when it has no…', ['cycle', 'odd cycle', 'even cycle', 'leaf'], 1, 'Odd cycles force a colour clash.', 'bipartite'),
      choice('cb-a-2', 'In three-colour DFS, a cycle is found when an edge reaches a vertex that is…', ['white', 'grey', 'black', 'any visited'], 1, 'Grey means still on the current path.', 'cycles'),
      choice('cb-a-3', 'Undirected DFS: a visited neighbour that is the parent means…', ['a cycle', 'nothing: it’s the edge you came in on', 'not bipartite', 'a bug'], 1, 'Skip the parent.', 'cycles'),
      choice('cb-a-4', 'Is every tree bipartite?', ['Yes', 'No'], 0, 'No cycles at all; colour by depth parity.', 'bipartite'),
    ],
    problems: ['cb-bipartite'],
  },
  takeaways: [
    'Undirected cycle: visited neighbour ≠ parent.',
    'Directed cycle: edge into a grey vertex.',
    'Bipartite ⇔ 2-colourable ⇔ no odd cycle.',
  ],
  sources: [{ title: 'CLRS, 4th ed., §20.3 (Depth-first search, edge classification)' }],
}

export const topoSort: Topic = {
  id: 'topo-sort',
  title: 'Topological sort',
  summary: 'Order the vertices of a DAG so every edge points forward: Kahn’s algorithm (in-degrees and a queue) or reverse DFS postorder.',
  tagline: 'Dependencies first',
  hook: { big: 'u before v', small: 'for every edge u → v; possible exactly when there’s no cycle.' },
  terms: [
    { term: 'DAG', def: 'Directed acyclic graph.' },
    { term: 'In-degree', def: 'Number of edges coming into a vertex.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['cycles-bipartite'],
  objectives: [
    'Run Kahn’s algorithm',
    'Produce an order from DFS postorder',
    'Detect impossible schedules',
  ],
  concepts: ['graphs', 'topological-sort'],
  steps: {
    understand: [
      p('Kahn’s algorithm repeatedly takes a vertex with no remaining prerequisites (in-degree 0), outputs it, and removes its outgoing edges. If some vertices never reach in-degree 0, they sit on a cycle and no order exists.'),
      key('DFS version', 'A vertex finishes (postorder) only after everything it points to has finished. So reverse postorder puts every vertex before its successors.'),
    ],
    logic: [
      ul([
        'Compute in-degrees; queue every vertex with in-degree 0.',
        'Poll u, append it; for each u → v, decrement in-degree[v] and queue v at zero.',
        'Output size < n means there’s a cycle.',
        'Want the lexicographically smallest order? Use a min-heap instead of a queue.',
      ]),
      warn('Edge direction', '“a requires b” is the edge b → a. Getting this backwards reverses the whole order.'),
    ],
    java: [
      java('Kahn and DFS', String.raw`import java.util.*;

public class Main {
    static void dfs(List<List<Integer>> adj, int u, boolean[] seen, List<Integer> post) {
        seen[u] = true;
        for (int v : adj.get(u)) if (!seen[v]) dfs(adj, v, seen, post);
        post.add(u);
    }

    public static void main(String[] args) {
        int n = 6;
        int[][] edges = {{5, 2}, {5, 0}, {4, 0}, {4, 1}, {2, 3}, {3, 1}};
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n];
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); indeg[e[1]]++; }

        Deque<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);
        List<Integer> order = new ArrayList<>();
        while (!q.isEmpty()) {
            int u = q.poll();
            order.add(u);
            for (int v : adj.get(u)) if (--indeg[v] == 0) q.offer(v);
        }
        System.out.println(order.size() == n ? order : "cycle");

        boolean[] seen = new boolean[n];
        List<Integer> post = new ArrayList<>();
        for (int u = 0; u < n; u++) if (!seen[u]) dfs(adj, u, seen, post);
        Collections.reverse(post);
        System.out.println(post);
    }
}`, '[4, 5, 2, 0, 3, 1]\n[5, 4, 2, 3, 1, 0]'),
    ],
    dryrun: [
      trace(['Poll', 'Edges removed', 'Becomes ready', 'Queue'], [['–', '–', '4, 5 (in-degree 0)', '[4, 5]'], ['4', '4→0, 4→1', '–', '[5]'], ['5', '5→2, 5→0', '2, 0', '[2, 0]'], ['2', '2→3', '3', '[0, 3]'], ['0', '–', '–', '[3]'], ['3', '3→1', '1', '[1]'], ['1', '–', '–', '[]']]),
      q(choice('tps-dry-1', 'Is [5, 4, 2, 3, 1, 0] also valid?', ['Yes: every edge still points forward', 'No: only one order exists', 'No: 0 must be first', 'No: 4 must be first'], 0, 'DAGs often have many topological orders.', 'topological-sort')),
    ],
    complexity: [p('O(V + E) time and space for both versions (O(V log V + E) with a min-heap for the smallest order).')],
    practise: [
      q(choice('tps-p-1', 'Kahn’s algorithm outputs 4 of 6 vertices. That means…', ['the graph is disconnected', 'there is a cycle', 'two vertices are isolated', 'it’s still correct'], 1, 'Cycle vertices never reach in-degree 0.', 'topological-sort')),
      q(choice('tps-p-2', '“Course 1 requires course 0” becomes which edge?', ['1 → 0', '0 → 1', 'both', 'none'], 1, 'Take 0 before 1.', 'topological-sort')),
    ],
  },
  mistakes: [
    'Reversing the edge direction.',
    'Not checking for a cycle (output shorter than n).',
    'Forgetting isolated vertices (in-degree 0, no edges).',
  ],
  interview: [{ q: 'Longest path in a DAG?', a: 'Process vertices in topological order, relaxing dist[v] = max(dist[v], dist[u] + w). O(V + E); impossible efficiently in general graphs.' }],
  problems: [
    problem({
      id: 'tps-order', title: 'Course order', difficulty: 'medium', concepts: ['topological-sort'],
      statement: 'Courses are 0..n − 1; [a, b] means b must be taken before a. Return an order to take all courses using Kahn’s algorithm that always picks the smallest available course, or an empty array if impossible.',
      constraints: ['1 ≤ n ≤ 2000', '0 ≤ prereqs ≤ 5000'],
      sig: { name: 'findOrder', params: [['n', 'int'], ['prereqs', 'int[][]']], returns: 'int[]' },
      tests: [
        { args: [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], expect: [0, 1, 2, 3], sample: true }, { args: [2, [[1, 0]]], expect: [0, 1] }, { args: [1, []], expect: [0] },
        { args: [2, [[1, 0], [0, 1]]], expect: [], note: 'cycle' }, { args: [5, [[0, 4], [4, 3]]], expect: [1, 2, 3, 4, 0] }, { args: [3, [[0, 2], [1, 2]]], expect: [2, 0, 1] },
      ],
      hints: ['Edge b → a; count in-degrees.', 'Keep available courses in a min-heap.', 'If fewer than n come out, return an empty array.'],
      approaches: [{ title: 'Kahn with a min-heap', idea: 'Smallest ready vertex first.', code: String.raw`import java.util.*;

class Solution {
    public int[] findOrder(int n, int[][] prereqs) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n];
        for (int[] p : prereqs) { adj.get(p[1]).add(p[0]); indeg[p[0]]++; }
        PriorityQueue<Integer> ready = new PriorityQueue<>();
        for (int i = 0; i < n; i++) if (indeg[i] == 0) ready.offer(i);
        int[] out = new int[n];
        int k = 0;
        while (!ready.isEmpty()) {
            int u = ready.poll();
            out[k++] = u;
            for (int v : adj.get(u)) if (--indeg[v] == 0) ready.offer(v);
        }
        return k == n ? out : new int[0];
    }
}`, time: 'O(V log V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V log V + E)', space: 'O(V + E)' },
    }),
    problem({
      id: 'tps-can-finish', title: 'Can you finish?', difficulty: 'medium', concepts: ['topological-sort'],
      statement: 'Courses are 0..n − 1; [a, b] means b must be taken before a. Return true if all courses can be finished.',
      constraints: ['1 ≤ n ≤ 2000', '0 ≤ prereqs ≤ 5000'],
      sig: { name: 'canFinish', params: [['n', 'int'], ['prereqs', 'int[][]']], returns: 'boolean' },
      tests: [
        { args: [2, [[1, 0]]], expect: true, sample: true }, { args: [2, [[1, 0], [0, 1]]], expect: false }, { args: [1, []], expect: true },
        { args: [3, [[0, 1], [1, 2], [2, 0]]], expect: false }, { args: [4, [[1, 0], [2, 1], [3, 2]]], expect: true },
      ],
      hints: ['It’s possible exactly when there is no cycle.', 'Run Kahn’s algorithm.', 'Check whether every course was output.'],
      approaches: [{ title: 'Kahn’s count', idea: 'All n processed ⇔ no cycle.', code: String.raw`import java.util.*;

class Solution {
    public boolean canFinish(int n, int[][] prereqs) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n];
        for (int[] p : prereqs) { adj.get(p[1]).add(p[0]); indeg[p[0]]++; }
        Deque<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);
        int done = 0;
        while (!q.isEmpty()) {
            int u = q.poll();
            done++;
            for (int v : adj.get(u)) if (--indeg[v] == 0) q.offer(v);
        }
        return done == n;
    }
}`, time: 'O(V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V + E)', space: 'O(V + E)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tps-a-1', 'A topological order exists exactly when the graph…', ['is connected', 'has no directed cycle', 'is a tree', 'is undirected'], 1, 'A cycle has no valid first vertex.', 'topological-sort'),
      choice('tps-a-2', 'Kahn’s algorithm starts with vertices of…', ['out-degree 0', 'in-degree 0', 'the highest degree', 'any degree'], 1, 'Nothing has to come before them.', 'topological-sort'),
      choice('tps-a-3', 'The DFS method outputs…', ['preorder', 'postorder', 'reverse postorder', 'level order'], 2, 'A vertex finishes after its successors.', 'topological-sort'),
      choice('tps-a-4', 'Topological sort costs…', ['O(V)', 'O(V + E)', 'O(V²)', 'O(E log E)'], 1, 'Each vertex and edge once.', 'topological-sort'),
    ],
    problems: ['tps-order'],
  },
  takeaways: [
    'Kahn: in-degree 0 queue, remove edges, repeat.',
    'Fewer than n output ⇒ cycle.',
    'DFS: reverse postorder.',
  ],
  sources: [{ title: 'Kahn, “Topological sorting of large networks” (1962)' }],
}

export const GRAPHS = [graphBasics, bfs, dfs, grids, cyclesBipartite, topoSort]
