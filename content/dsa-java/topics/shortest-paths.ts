import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const dijkstra: Topic = {
  id: 'dijkstra',
  title: 'Dijkstra',
  summary: 'Shortest paths from one source when no edge is negative: always settle the closest unsettled vertex, using a priority queue.',
  tagline: 'Closest first',
  hook: { big: 'O((V + E) log V)', small: 'shortest paths on road-network-sized graphs.' },
  terms: [
    { term: 'Relax', def: 'If dist[u] + w < dist[v], improve dist[v].' },
    { term: 'Lazy deletion', def: 'Leave outdated queue entries in place and skip them when polled.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['bfs', 'priority-queue'],
  objectives: [
    'Implement Dijkstra with PriorityQueue',
    'Skip stale entries correctly',
    'Know why negative edges break it',
  ],
  concepts: ['graphs', 'shortest-paths'],
  steps: {
    understand: [
      p('Dijkstra is BFS with weights: instead of a queue ordered by discovery, use a min-heap ordered by distance. When the smallest distance is polled, no other route can beat it, because every other route is already at least that long and edges only add.'),
      key('Why negatives break it', 'With a negative edge, a longer-looking route could later become shorter, after the vertex was already “settled”. Use Bellman-Ford instead.'),
    ],
    logic: [
      ul([
        'dist[] = ∞, dist[src] = 0; offer (0, src).',
        'Poll (d, u); if d > dist[u] it’s stale: skip.',
        'For each edge u → v of weight w: if d + w < dist[v], set it and offer (d + w, v).',
        'Weighted adjacency list: List<List<int[]>> with {v, w}.',
      ]),
      warn('Overflow', 'With large weights use long distances, and never add to an ∞ stored as Integer.MAX_VALUE.'),
    ],
    java: [
      java('Dijkstra with lazy deletion', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int n = 5;
        int[][] edges = {{0, 1, 4}, {0, 2, 1}, {2, 1, 2}, {1, 3, 1}, {2, 3, 5}, {3, 4, 3}};
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(new int[]{e[1], e[2]});

        int[] dist = new int[n];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[0] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.offer(new int[]{0, 0});
        int skipped = 0;
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            int d = cur[0], u = cur[1];
            if (d > dist[u]) { skipped++; continue; }
            for (int[] e : adj.get(u)) {
                int v = e[0], nd = d + e[1];
                if (nd < dist[v]) { dist[v] = nd; pq.offer(new int[]{nd, v}); }
            }
        }
        System.out.println(Arrays.toString(dist) + " skipped=" + skipped);
    }
}`, '[0, 3, 1, 4, 7] skipped=2'),
    ],
    dryrun: [
      trace(['Poll (d, u)', 'Relaxations', 'dist'], [['(0, 0)', '1 → 4, 2 → 1', '[0, 4, 1, ∞, ∞]'], ['(1, 2)', '1 → 3, 3 → 6', '[0, 3, 1, 6, ∞]'], ['(3, 1)', '3 → 4', '[0, 3, 1, 4, ∞]'], ['(4, 1)', 'stale: skip', ''], ['(4, 3)', '4 → 7', '[0, 3, 1, 4, 7]'], ['(6, 3), (7, 4)', '(6, 3) stale', 'done']]),
      q(choice('dj-dry-1', 'Why is (4, 1) skipped?', ['1 was already settled with distance 3', '4 is too large', 'It’s a duplicate vertex id', 'Bug'], 0, 'An outdated entry from before the improvement.', 'shortest-paths')),
    ],
    complexity: [p('O((V + E) log V) with a binary heap; O(V + E) space. Each relaxation may add one queue entry.')],
    practise: [
      q(choice('dj-p-1', 'Dijkstra on a graph with all weights 1 behaves like…', ['DFS', 'BFS', 'Bellman-Ford', 'Prim'], 1, 'Distances grow one ring at a time.', 'shortest-paths')),
      q(choice('dj-p-2', 'One edge has weight −2 (no negative cycle). Dijkstra is…', ['still correct', 'possibly wrong', 'faster', 'undefined'], 1, 'Settled vertices could still improve.', 'shortest-paths')),
    ],
  },
  mistakes: [
    'Forgetting the stale check (still correct but slower, sometimes much slower).',
    'Using Dijkstra with negative edges.',
    'int overflow when adding to MAX_VALUE.',
  ],
  interview: [{ q: 'Shortest path with at most k edges?', a: 'Dijkstra on (vertex, edges used) states, or Bellman-Ford limited to k rounds.' }],
  problems: [
    problem({
      id: 'dj-network-delay', title: 'Network delay', difficulty: 'medium', concepts: ['shortest-paths'],
      statement: 'Nodes 1..n; times[i] = [u, v, w] is a directed edge taking w. A signal starts at k. Return the time until every node has it, or −1 if some never do.',
      constraints: ['1 ≤ n ≤ 100', '1 ≤ times ≤ 6000', '0 ≤ w ≤ 100'],
      sig: { name: 'networkDelay', params: [['times', 'int[][]'], ['n', 'int'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2], expect: 2, sample: true }, { args: [[[1, 2, 1]], 2, 1], expect: 1 }, { args: [[[1, 2, 1]], 2, 2], expect: -1, note: 'node 1 unreachable' },
        { args: [[[1, 2, 1], [2, 3, 2], [1, 3, 4]], 3, 1], expect: 3, note: 'two hops beat one' }, { args: [[[1, 2, 1], [2, 1, 3]], 2, 2], expect: 3 },
      ],
      hints: ['Shortest distance from k to every node.', 'Dijkstra with a priority queue.', 'Answer: the largest distance, or −1 if any is ∞.'],
      approaches: [{ title: 'Dijkstra', idea: 'The slowest node decides.', code: String.raw`import java.util.*;

class Solution {
    public int networkDelay(int[][] times, int n, int k) {
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] t : times) adj.get(t[0]).add(new int[]{t[1], t[2]});
        int[] dist = new int[n + 1];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[k] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.offer(new int[]{0, k});
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            if (cur[0] > dist[cur[1]]) continue;
            for (int[] e : adj.get(cur[1])) {
                int nd = cur[0] + e[1];
                if (nd < dist[e[0]]) { dist[e[0]] = nd; pq.offer(new int[]{nd, e[0]}); }
            }
        }
        int best = 0;
        for (int i = 1; i <= n; i++) {
            if (dist[i] == Integer.MAX_VALUE) return -1;
            best = Math.max(best, dist[i]);
        }
        return best;
    }
}`, time: 'O(E log V)', space: 'O(V + E)' }],
      expected: { time: 'O(E log V)', space: 'O(V + E)' },
    }),
    problem({
      id: 'dj-min-effort', title: 'Path with minimum effort', difficulty: 'medium', concepts: ['shortest-paths', 'grids'],
      statement: 'Walk from the top-left to the bottom-right of the height grid (4 directions). A route’s effort is its largest absolute height difference between consecutive cells. Return the minimum effort.',
      constraints: ['1 ≤ R, C ≤ 100', '1 ≤ h ≤ 10⁶'],
      sig: { name: 'minimumEffort', params: [['h', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 2, 2], [3, 8, 2], [5, 3, 5]]], expect: 2, sample: true }, { args: [[[1, 2, 3], [3, 8, 4], [5, 3, 5]]], expect: 1 },
        { args: [[[1, 2, 1, 1, 1], [1, 2, 1, 2, 1], [1, 2, 1, 2, 1], [1, 2, 1, 2, 1], [1, 1, 1, 2, 1]]], expect: 0 }, { args: [[[5]]], expect: 0, note: 'start is the end' }, { args: [[[1, 10]]], expect: 9 },
      ],
      hints: ['It’s a shortest path where a route’s cost is its maximum step, not its sum.', 'Dijkstra still works: relax with max(d, |step|).', 'Stop when the target is polled.'],
      approaches: [{ title: 'Dijkstra with max', idea: 'Cost combines with max instead of +.', code: String.raw`import java.util.*;

class Solution {
    public int minimumEffort(int[][] h) {
        int R = h.length, C = h[0].length;
        int[][] best = new int[R][C];
        for (int[] row : best) Arrays.fill(row, Integer.MAX_VALUE);
        best[0][0] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.offer(new int[]{0, 0, 0});
        int[] dr = {1, -1, 0, 0}, dc = {0, 0, 1, -1};
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            int d = cur[0], r = cur[1], c = cur[2];
            if (r == R - 1 && c == C - 1) return d;
            if (d > best[r][c]) continue;
            for (int k = 0; k < 4; k++) {
                int nr = r + dr[k], nc = c + dc[k];
                if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue;
                int nd = Math.max(d, Math.abs(h[nr][nc] - h[r][c]));
                if (nd < best[nr][nc]) { best[nr][nc] = nd; pq.offer(new int[]{nd, nr, nc}); }
            }
        }
        return 0;
    }
}`, time: 'O(R C log(R C))', space: 'O(R C)' }],
      expected: { time: 'O(R C log(R C))', space: 'O(R C)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('dj-a-1', 'Dijkstra requires…', ['a DAG', 'non-negative edge weights', 'an undirected graph', 'unit weights'], 1, 'Negative edges break the greedy choice.', 'shortest-paths'),
      choice('dj-a-2', 'With a binary heap, Dijkstra costs…', ['O(V + E)', 'O((V + E) log V)', 'O(V · E)', 'O(V³)'], 1, 'Each relaxation is a heap operation.', 'shortest-paths'),
      choice('dj-a-3', 'A polled entry (d, u) with d > dist[u] is…', ['an error', 'stale and should be skipped', 'the answer', 'a negative cycle'], 1, 'u was already reached more cheaply.', 'shortest-paths'),
      choice('dj-a-4', 'Edges 0→1 (5), 0→2 (2), 2→1 (1). dist[1] is…', ['5', '3', '2', '1'], 1, '0 → 2 → 1 costs 3.', 'shortest-paths'),
    ],
    problems: ['dj-network-delay'],
  },
  takeaways: [
    'Min-heap by distance; settle the closest vertex.',
    'Skip stale entries.',
    'No negative edges.',
  ],
  sources: [{ title: 'Dijkstra, “A note on two problems in connexion with graphs” (1959)' }],
}

export const bellmanFord: Topic = {
  id: 'bellman-ford',
  title: 'Bellman-Ford',
  summary: 'Relax every edge V − 1 times. Slower than Dijkstra, but it handles negative edges and detects negative cycles.',
  tagline: 'Relax everything, repeatedly',
  hook: { big: 'V − 1 rounds', small: 'enough for any shortest path, which uses at most V − 1 edges.' },
  terms: [
    { term: 'Negative cycle', def: 'A cycle whose weights sum below zero: going round it forever keeps lowering the cost.' },
    { term: 'Round', def: 'One pass relaxing every edge.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['dijkstra'],
  objectives: [
    'Implement Bellman-Ford on an edge list',
    'Detect a negative cycle with one extra round',
    'Limit paths to k edges',
  ],
  concepts: ['graphs', 'shortest-paths'],
  steps: {
    understand: [
      p('After round i, every vertex whose shortest path uses at most i edges has its correct distance. A shortest path without cycles uses at most V − 1 edges, so V − 1 rounds are enough. If a V-th round still improves something, a negative cycle exists.'),
      table(['Algorithm', 'Negative edges', 'Cost'], [['BFS', 'no (unweighted only)', 'O(V + E)'], ['Dijkstra', 'no', 'O((V + E) log V)'], ['Bellman-Ford', 'yes, detects negative cycles', 'O(V · E)']]),
      key('At most k edges', 'Run k rounds, relaxing from a copy of the previous round’s distances, so one round can’t chain several edges.'),
    ],
    logic: [
      ul([
        'dist = ∞, dist[src] = 0.',
        'Repeat V − 1 times: for each edge (u, v, w), if dist[u] ≠ ∞ and dist[u] + w < dist[v], update.',
        'One more pass: any update ⇒ negative cycle.',
        'Early exit: stop when a round changes nothing.',
      ]),
      warn('Skip ∞', 'Never relax from an unreached vertex: ∞ + (negative) could look like a real distance.'),
    ],
    java: [
      java('Bellman-Ford with cycle detection', String.raw`import java.util.*;

public class Main {
    static long[] bellman(int n, int[][] edges, int src) {
        long INF = Long.MAX_VALUE / 4;
        long[] d = new long[n];
        Arrays.fill(d, INF);
        d[src] = 0;
        for (int i = 0; i < n - 1; i++)
            for (int[] e : edges)
                if (d[e[0]] < INF && d[e[0]] + e[2] < d[e[1]]) d[e[1]] = d[e[0]] + e[2];
        for (int[] e : edges)
            if (d[e[0]] < INF && d[e[0]] + e[2] < d[e[1]]) return null;
        return d;
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(bellman(4, new int[][]{{0, 1, 4}, {0, 2, 5}, {1, 2, -3}, {2, 3, 4}}, 0)));
        long[] r = bellman(3, new int[][]{{0, 1, 1}, {1, 2, -1}, {2, 1, -1}}, 0);
        System.out.println(r == null ? "negative cycle" : Arrays.toString(r));
    }
}`, '[0, 4, 1, 5]\nnegative cycle'),
    ],
    dryrun: [
      trace(['Round', 'Edge', 'dist'], [['1', '0→1 (4)', '[0, 4, ∞, ∞]'], ['1', '0→2 (5)', '[0, 4, 5, ∞]'], ['1', '1→2 (−3)', '[0, 4, 1, ∞]'], ['1', '2→3 (4)', '[0, 4, 1, 5]'], ['2, 3', 'no change', '[0, 4, 1, 5]']]),
      q(choice('bfd-dry-1', 'Why is dist[2] = 1, not 5?', ['0 → 1 → 2 costs 4 − 3 = 1', 'Bug', '5 overflowed', 'Edges are undirected'], 0, 'The negative edge makes the longer route cheaper.', 'shortest-paths')),
    ],
    complexity: [p('O(V · E) time, O(V) space. Fine for V, E up to a few thousand.')],
    practise: [
      q(choice('bfd-p-1', 'Why exactly V − 1 rounds?', ['Tradition', 'A simple shortest path has at most V − 1 edges', 'To detect cycles', 'It’s E − 1'], 1, 'Each round extends correct paths by one edge.', 'shortest-paths')),
      q(choice('bfd-p-2', 'For “at most k edges”, why copy the previous distances each round?', ['Speed', 'So one round can’t use several edges in a chain', 'To save memory', 'Java requires it'], 1, 'Otherwise edge order decides how far a round reaches.', 'shortest-paths')),
    ],
  },
  mistakes: [
    'Relaxing from ∞.',
    'Forgetting the extra round for cycle detection.',
    'Not copying distances when edges per path are limited.',
  ],
  interview: [{ q: 'What is SPFA?', a: 'Bellman-Ford with a queue of vertices whose distance changed. Often fast in practice, but still O(V · E) in the worst case.' }],
  problems: [
    problem({
      id: 'bfd-cheapest-k', title: 'Cheapest flights within k stops', difficulty: 'medium', concepts: ['shortest-paths'],
      statement: 'flights[i] = [from, to, price]. Return the cheapest price from src to dst using at most k stops (k + 1 flights), or −1.',
      constraints: ['1 ≤ n ≤ 100', '0 ≤ k < n'],
      sig: { name: 'findCheapest', params: [['n', 'int'], ['flights', 'int[][]'], ['src', 'int'], ['dst', 'int'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [4, [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]], 0, 3, 1], expect: 700, sample: true },
        { args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 1], expect: 200 }, { args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 0], expect: 500, note: 'no stops allowed' },
        { args: [3, [[0, 1, 100]], 0, 2, 1], expect: -1 }, { args: [2, [[0, 1, 5]], 0, 1, 0], expect: 5 },
      ],
      hints: ['At most k + 1 edges.', 'Run k + 1 Bellman-Ford rounds.', 'Relax from a copy of the previous round.'],
      approaches: [{ title: 'Limited Bellman-Ford', idea: 'Round i allows i flights.', code: String.raw`import java.util.*;

class Solution {
    public int findCheapest(int n, int[][] flights, int src, int dst, int k) {
        int INF = Integer.MAX_VALUE;
        int[] dist = new int[n];
        Arrays.fill(dist, INF);
        dist[src] = 0;
        for (int i = 0; i <= k; i++) {
            int[] next = dist.clone();
            for (int[] f : flights)
                if (dist[f[0]] != INF && dist[f[0]] + f[2] < next[f[1]]) next[f[1]] = dist[f[0]] + f[2];
            dist = next;
        }
        return dist[dst] == INF ? -1 : dist[dst];
    }
}`, time: 'O(k · E)', space: 'O(n)' }],
      expected: { time: 'O(k · E)', space: 'O(n)' },
    }),
    problem({
      id: 'bfd-neg-cycle', title: 'Negative cycle?', difficulty: 'medium', concepts: ['shortest-paths'],
      statement: 'Directed graph with vertices 0..n − 1 and edges [u, v, w]. Return true if any cycle has a negative total weight.',
      constraints: ['1 ≤ n ≤ 500', '0 ≤ E ≤ 2000'],
      sig: { name: 'hasNegativeCycle', params: [['n', 'int'], ['edges', 'int[][]']], returns: 'boolean' },
      tests: [
        { args: [3, [[0, 1, 1], [1, 2, -1], [2, 1, -1]]], expect: true, sample: true }, { args: [4, [[0, 1, 4], [0, 2, 5], [1, 2, -3], [2, 3, 4]]], expect: false },
        { args: [2, [[0, 1, -5]]], expect: false, note: 'negative edge, no cycle' }, { args: [1, [[0, 0, -1]]], expect: true, note: 'negative self-loop' }, { args: [3, [[0, 1, 2], [1, 2, 3], [2, 0, -5]]], expect: false, note: 'cycle sums to 0' },
      ],
      hints: ['The cycle may be anywhere, not just reachable from 0.', 'Start every distance at 0 (like a virtual source joined to all).', 'Relax n − 1 rounds; an improvement in round n means a negative cycle.'],
      approaches: [{ title: 'Bellman-Ford from a virtual source', idea: 'All distances start at 0.', code: String.raw`class Solution {
    public boolean hasNegativeCycle(int n, int[][] edges) {
        long[] d = new long[n];
        for (int i = 0; i < n - 1; i++)
            for (int[] e : edges)
                if (d[e[0]] + e[2] < d[e[1]]) d[e[1]] = d[e[0]] + e[2];
        for (int[] e : edges)
            if (d[e[0]] + e[2] < d[e[1]]) return true;
        return false;
    }
}`, time: 'O(V · E)', space: 'O(V)' }],
      expected: { time: 'O(V · E)', space: 'O(V)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bfd-a-1', 'Bellman-Ford costs…', ['O(V + E)', 'O(E log V)', 'O(V · E)', 'O(V³)'], 2, 'V − 1 rounds over E edges.', 'shortest-paths'),
      choice('bfd-a-2', 'An improvement in round V means…', ['a bug', 'a negative cycle', 'the graph is disconnected', 'the answer is ready'], 1, 'Simple paths are already final by then.', 'shortest-paths'),
      choice('bfd-a-3', 'Which handles negative edge weights?', ['Dijkstra', 'BFS', 'Bellman-Ford', 'Prim'], 2, 'It never “settles” early.', 'shortest-paths'),
      choice('bfd-a-4', 'With a negative cycle reachable from the source, shortest distances are…', ['still defined', 'undefined (−∞ for affected vertices)', 'all zero', 'positive'], 1, 'You can loop forever to lower the cost.', 'shortest-paths'),
    ],
    problems: ['bfd-cheapest-k'],
  },
  takeaways: [
    'V − 1 rounds of relaxing every edge.',
    'Round V improves ⇒ negative cycle.',
    'O(V · E); limited rounds give “at most k edges”.',
  ],
  sources: [{ title: 'Bellman, “On a routing problem” (1958)' }],
}

export const floydWarshall: Topic = {
  id: 'floyd-warshall',
  title: 'Floyd-Warshall',
  summary: 'All-pairs shortest paths in three nested loops: allow intermediate vertex k, one k at a time.',
  tagline: 'Every pair, three loops',
  hook: { big: 'O(V³)', small: 'all pairs at once; perfect for V up to a few hundred.' },
  terms: [
    { term: 'All-pairs', def: 'Shortest distance between every ordered pair of vertices.' },
    { term: 'Transitive closure', def: 'Which vertices can reach which (true/false).' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['bellman-ford', 'matrices'],
  objectives: [
    'Implement Floyd-Warshall on a distance matrix',
    'Compute reachability (transitive closure)',
    'Choose it over repeated Dijkstra when V is small',
  ],
  concepts: ['graphs', 'shortest-paths'],
  steps: {
    understand: [
      p('d[i][j] starts as the direct edge weight (∞ if none, 0 on the diagonal). For each k, allow paths through k: d[i][j] = min(d[i][j], d[i][k] + d[k][j]). After all k, every path through any intermediate vertices has been considered.'),
      key('Loop order', 'k must be the outer loop. Putting it inside gives wrong answers.'),
    ],
    logic: [
      ul([
        'Init: d[i][i] = 0, d[u][v] = w, everything else INF.',
        'for k, for i, for j: if d[i][k] and d[k][j] are finite, relax.',
        'Negative cycle: some d[i][i] < 0 afterwards.',
        'Reachability: the same loops with booleans (reach[i][j] |= reach[i][k] && reach[k][j]).',
      ]),
      warn('INF + INF', 'Use INF like 10⁹ in int and check both parts are finite before adding, or the sum overflows.'),
    ],
    java: [
      java('All-pairs distances', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int n = 4, INF = 1_000_000_000;
        int[][] edges = {{0, 1, 3}, {1, 2, 1}, {0, 2, 6}, {2, 3, 2}, {3, 0, 1}};
        int[][] d = new int[n][n];
        for (int i = 0; i < n; i++) { Arrays.fill(d[i], INF); d[i][i] = 0; }
        for (int[] e : edges) d[e[0]][e[1]] = Math.min(d[e[0]][e[1]], e[2]);
        for (int k = 0; k < n; k++)
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                    if (d[i][k] < INF && d[k][j] < INF && d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
        for (int[] row : d) System.out.println(Arrays.toString(row));
    }
}`, '[0, 3, 4, 6]\n[4, 0, 1, 3]\n[3, 6, 0, 2]\n[1, 4, 5, 0]'),
    ],
    dryrun: [
      trace(['k', 'Improvement found'], [['0', '3→1: 3→0→1 = 4; 3→2: 3→0→2 = 7'], ['1', '0→2: 0→1→2 = 4; 3→2: 3→0→1→2 = 5'], ['2', '0→3 = 6; 1→3 = 3'], ['3', '1→0 = 4; 2→0 = 3; 2→1 = 6']]),
      q(choice('fwl-dry-1', 'Why is d[0][2] = 4 even though the direct edge costs 6?', ['0 → 1 → 2 costs 3 + 1', 'Bug', 'Undirected edges', 'k = 3'], 0, 'Allowing vertex 1 in the middle found a shorter path.', 'shortest-paths')),
    ],
    complexity: [p('O(V³) time, O(V²) space. V = 400 means 6.4 · 10⁷ steps: fine. For large sparse graphs, run Dijkstra from each vertex instead.')],
    practise: [
      q(choice('fwl-p-1', 'Which loop must be outermost?', ['i', 'j', 'k', 'any'], 2, 'Each phase adds one allowed intermediate vertex.', 'shortest-paths')),
      q(choice('fwl-p-2', 'After running, d[2][2] = −3. That means…', ['a bug', 'vertex 2 lies on a negative cycle', 'no path', 'INF overflow'], 1, 'Going round returns cheaper than staying.', 'shortest-paths')),
    ],
  },
  mistakes: [
    'Putting k in an inner loop.',
    'INF + INF overflow.',
    'Overwriting a cheaper parallel edge with a more expensive one when initialising.',
  ],
  interview: [{ q: 'All-pairs shortest paths on a big sparse graph?', a: 'Dijkstra from every vertex: O(V (V + E) log V). With negative edges, Johnson’s algorithm reweights with one Bellman-Ford first.' }],
  problems: [
    problem({
      id: 'fwl-city', title: 'City with the fewest reachable neighbours', difficulty: 'medium', concepts: ['shortest-paths'],
      statement: 'Undirected weighted graph on cities 0..n − 1. For each city, count other cities within distance ≤ limit. Return the city with the smallest count; on ties, the largest index.',
      constraints: ['2 ≤ n ≤ 100'],
      sig: { name: 'findTheCity', params: [['n', 'int'], ['edges', 'int[][]'], ['limit', 'int']], returns: 'int' },
      tests: [
        { args: [4, [[0, 1, 3], [1, 2, 1], [1, 3, 4], [2, 3, 1]], 4], expect: 3, sample: true }, { args: [5, [[0, 1, 2], [0, 4, 8], [1, 2, 3], [1, 4, 2], [2, 3, 1], [3, 4, 1]], 2], expect: 0 },
        { args: [2, [[0, 1, 5]], 4], expect: 1, note: 'tie: largest index' }, { args: [3, [[0, 1, 1], [1, 2, 1]], 1], expect: 2 }, { args: [3, [], 1], expect: 2, note: 'no edges' },
      ],
      hints: ['You need distances between all pairs.', 'Floyd-Warshall on an n × n matrix.', 'Count per row; use ≤ when comparing so later indices win ties.'],
      approaches: [{ title: 'Floyd-Warshall + count', idea: 'All pairs, then a simple scan.', code: String.raw`import java.util.*;

class Solution {
    public int findTheCity(int n, int[][] edges, int limit) {
        int INF = 1_000_000_000;
        int[][] d = new int[n][n];
        for (int i = 0; i < n; i++) { Arrays.fill(d[i], INF); d[i][i] = 0; }
        for (int[] e : edges) { d[e[0]][e[1]] = Math.min(d[e[0]][e[1]], e[2]); d[e[1]][e[0]] = Math.min(d[e[1]][e[0]], e[2]); }
        for (int k = 0; k < n; k++)
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                    if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
        int best = -1, bestCount = Integer.MAX_VALUE;
        for (int i = 0; i < n; i++) {
            int count = 0;
            for (int j = 0; j < n; j++) if (j != i && d[i][j] <= limit) count++;
            if (count <= bestCount) { bestCount = count; best = i; }
        }
        return best;
    }
}`, time: 'O(n³)', space: 'O(n²)' }],
      expected: { time: 'O(n³)', space: 'O(n²)' },
    }),
    problem({
      id: 'fwl-reachable', title: 'Prerequisite queries', difficulty: 'medium', concepts: ['shortest-paths', 'graphs'],
      statement: 'Courses 0..n − 1; [a, b] means a must be taken before b (directly). For each query [u, v], is u a prerequisite of v, directly or indirectly?',
      constraints: ['2 ≤ n ≤ 100', '1 ≤ queries ≤ 10⁴'],
      sig: { name: 'checkIfPrerequisite', params: [['n', 'int'], ['prereqs', 'int[][]'], ['queries', 'int[][]']], returns: 'boolean[]' },
      tests: [
        { args: [2, [[1, 0]], [[0, 1], [1, 0]]], expect: [false, true], sample: true }, { args: [2, [], [[1, 0], [0, 1]]], expect: [false, false] },
        { args: [3, [[1, 2], [1, 0], [2, 0]], [[1, 0], [1, 2]]], expect: [true, true] }, { args: [3, [[0, 1], [1, 2]], [[0, 2], [2, 0]]], expect: [true, false], note: 'indirect' },
        { args: [4, [[0, 1], [2, 3]], [[0, 3], [2, 3], [1, 0]]], expect: [false, true, false] },
      ],
      hints: ['It’s reachability: can u reach v?', 'Floyd-Warshall with booleans computes it for all pairs.', 'Answer each query by lookup.'],
      approaches: [{ title: 'Transitive closure', idea: 'reach[i][j] |= reach[i][k] && reach[k][j].', code: String.raw`class Solution {
    public boolean[] checkIfPrerequisite(int n, int[][] prereqs, int[][] queries) {
        boolean[][] reach = new boolean[n][n];
        for (int[] p : prereqs) reach[p[0]][p[1]] = true;
        for (int k = 0; k < n; k++)
            for (int i = 0; i < n; i++)
                if (reach[i][k])
                    for (int j = 0; j < n; j++)
                        if (reach[k][j]) reach[i][j] = true;
        boolean[] out = new boolean[queries.length];
        for (int i = 0; i < queries.length; i++) out[i] = reach[queries[i][0]][queries[i][1]];
        return out;
    }
}`, time: 'O(n³ + q)', space: 'O(n²)' }],
      expected: { time: 'O(n³ + q)', space: 'O(n²)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('fwl-a-1', 'Floyd-Warshall costs…', ['O(V²)', 'O(V³)', 'O(V · E)', 'O(E log V)'], 1, 'Three nested loops over V.', 'shortest-paths'),
      choice('fwl-a-2', 'It handles negative edges (no negative cycles)?', ['Yes', 'No'], 0, 'It just takes minimums over all intermediates.', 'shortest-paths'),
      output('fwl-a-3', 'What does this print?', 'int INF = 1_000_000_000;\nint[][] d = {{0, 2, INF}, {INF, 0, 3}, {INF, INF, 0}};\nfor (int k = 0; k < 3; k++) for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++)\n    if (d[i][k] < INF && d[k][j] < INF) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);\nSystem.out.println(d[0][2] + " " + (d[2][0] == INF));', '5 true', '0 → 1 → 2 costs 5; nothing goes back to 0.', 'shortest-paths'),
      choice('fwl-a-4', 'With V = 10⁴, Floyd-Warshall is…', ['fast', 'too slow (10¹² steps)', 'O(V)', 'memory-free'], 1, 'V³ explodes; it’s for small V.', 'shortest-paths'),
    ],
    problems: ['fwl-city'],
  },
  takeaways: [
    'k outermost; relax d[i][j] through k.',
    'O(V³) time, O(V²) space: small graphs only.',
    'Booleans give reachability; d[i][i] < 0 flags negative cycles.',
  ],
  sources: [{ title: 'Floyd, “Algorithm 97: Shortest path” (1962)' }],
}

export const mst: Topic = {
  id: 'mst',
  title: 'Minimum spanning trees',
  summary: 'Connect every vertex with the cheapest set of edges: Kruskal (sorted edges + Union-Find) or Prim (grow from a vertex with a heap).',
  tagline: 'Cheapest way to connect everything',
  hook: { big: 'V − 1 edges', small: 'and the smallest possible total weight.' },
  terms: [
    { term: 'Spanning tree', def: 'A subset of edges that connects all vertices without cycles.' },
    { term: 'Cut property', def: 'The lightest edge crossing any split of the vertices belongs to some MST.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['dsu', 'priority-queue'],
  objectives: [
    'Implement Kruskal with Union-Find',
    'Implement Prim with a priority queue',
    'Detect a disconnected graph',
  ],
  concepts: ['graphs', 'mst'],
  steps: {
    understand: [
      table(['Algorithm', 'Idea', 'Cost', 'Best for'], [
        ['Kruskal', 'take edges cheapest first, skip ones that close a cycle', 'O(E log E)', 'edge lists, sparse graphs'],
        ['Prim (heap)', 'grow one tree, always adding the cheapest edge out of it', 'O(E log V)', 'adjacency lists'],
        ['Prim (array)', 'same, scanning an array for the minimum', 'O(V²)', 'dense / complete graphs'],
      ]),
      key('Both are greedy', 'The cut property guarantees each greedy edge is safe. Ties can give different trees with the same total.'),
    ],
    logic: [
      ul([
        'Kruskal: sort edges by weight; union(u, v) succeeds → take the edge.',
        'Stop after V − 1 edges; fewer at the end means disconnected.',
        'Prim: visited set; heap of (weight, vertex); skip visited vertices when polled.',
      ]),
      warn('Not shortest paths', 'An MST minimises the total weight of the network, not the distance between two specific vertices.'),
    ],
    java: [
      java('Kruskal and Prim', String.raw`import java.util.*;

public class Main {
    static int[] parent;
    static int find(int x) { while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }

    public static void main(String[] args) {
        int n = 5;
        int[][] edges = {{0, 1, 2}, {0, 3, 6}, {1, 2, 3}, {1, 3, 8}, {1, 4, 5}, {2, 4, 7}, {3, 4, 9}};

        int[][] sorted = edges.clone();
        Arrays.sort(sorted, (a, b) -> Integer.compare(a[2], b[2]));
        parent = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        StringJoiner taken = new StringJoiner(", ");
        int total = 0;
        for (int[] e : sorted) {
            int a = find(e[0]), b = find(e[1]);
            if (a == b) continue;
            parent[a] = b;
            total += e[2];
            taken.add(e[0] + "-" + e[1]);
        }
        System.out.println("kruskal " + total + " [" + taken + "]");

        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(new int[]{e[1], e[2]}); adj.get(e[1]).add(new int[]{e[0], e[2]}); }
        boolean[] in = new boolean[n];
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.offer(new int[]{0, 0});
        int prim = 0;
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            if (in[cur[1]]) continue;
            in[cur[1]] = true;
            prim += cur[0];
            for (int[] e : adj.get(cur[1])) if (!in[e[0]]) pq.offer(new int[]{e[1], e[0]});
        }
        System.out.println("prim " + prim);
    }
}`, 'kruskal 16 [0-1, 1-2, 1-4, 0-3]\nprim 16'),
    ],
    dryrun: [
      trace(['Edge (sorted)', 'Same set?', 'Action', 'Total'], [['0-1 (2)', 'no', 'take', '2'], ['1-2 (3)', 'no', 'take', '5'], ['1-4 (5)', 'no', 'take', '10'], ['0-3 (6)', 'no', 'take', '16'], ['2-4 (7)', 'yes', 'skip (cycle)', '16']], 'Kruskal'),
      q(choice('mn-dry-1', 'Why can Kruskal stop after 0-3?', ['It has V − 1 = 4 edges', 'All edges are used', 'Weights are sorted', 'It can’t'], 0, 'A spanning tree on 5 vertices has 4 edges.', 'mst')),
    ],
    complexity: [p('Kruskal: O(E log E) for the sort plus near-linear Union-Find. Prim with a heap: O(E log V). Prim with an array: O(V²), best for complete graphs.')],
    practise: [
      q(choice('mn-p-1', 'A connected graph with V vertices: its MST has how many edges?', ['V', 'V − 1', 'E', 'E − 1'], 1, 'Any spanning tree has V − 1 edges.', 'mst')),
      q(choice('mn-p-2', 'All points on a plane, edge cost = distance. Best choice?', ['Kruskal on all V² edges', 'Prim with an O(V²) array scan', 'Dijkstra', 'BFS'], 1, 'The graph is complete, so V² is unavoidable and Prim avoids sorting it.', 'mst')),
    ],
  },
  mistakes: [
    'Confusing an MST with shortest paths.',
    'Not checking for V − 1 edges (disconnected graph).',
    'Forgetting undirected edges go into both adjacency lists for Prim.',
  ],
  interview: [{ q: 'Is the MST unique?', a: 'If all edge weights are distinct, yes. With ties there can be several, all with the same total weight.' }],
  problems: [
    problem({
      id: 'mn-kruskal', title: 'MST weight', difficulty: 'medium', concepts: ['mst'],
      statement: 'Undirected graph with vertices 0..n − 1 and edges [u, v, w]. Return the total weight of a minimum spanning tree, or −1 if the graph is disconnected.',
      constraints: ['1 ≤ n ≤ 10⁴', '0 ≤ E ≤ 5 · 10⁴'],
      sig: { name: 'mstWeight', params: [['n', 'int'], ['edges', 'int[][]']], returns: 'int' },
      tests: [
        { args: [5, [[0, 1, 2], [0, 3, 6], [1, 2, 3], [1, 3, 8], [1, 4, 5], [2, 4, 7], [3, 4, 9]]], expect: 16, sample: true }, { args: [3, [[0, 1, 1], [1, 2, 2], [0, 2, 3]]], expect: 3 },
        { args: [3, [[0, 1, 1]]], expect: -1, note: 'disconnected' }, { args: [1, []], expect: 0 }, { args: [4, [[0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 0, 5], [0, 2, 1]]], expect: 11 },
      ],
      hints: ['Sort edges by weight.', 'Take an edge if its ends are in different sets (Union-Find).', 'Count taken edges; fewer than n − 1 means −1.'],
      approaches: [{ title: 'Kruskal', idea: 'Cheapest safe edge first.', code: String.raw`import java.util.*;

class Solution {
    private int[] parent;

    public int mstWeight(int n, int[][] edges) {
        parent = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        Arrays.sort(edges, (a, b) -> Integer.compare(a[2], b[2]));
        int total = 0, used = 0;
        for (int[] e : edges) {
            int a = find(e[0]), b = find(e[1]);
            if (a == b) continue;
            parent[a] = b;
            total += e[2];
            used++;
        }
        return used == n - 1 ? total : -1;
    }

    private int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }
}`, time: 'O(E log E)', space: 'O(n)' }],
      expected: { time: 'O(E log E)', space: 'O(n)' },
    }),
    problem({
      id: 'mn-points', title: 'Connect all points', difficulty: 'medium', concepts: ['mst'],
      statement: 'Connecting points [x1, y1] and [x2, y2] costs |x1 − x2| + |y1 − y2|. Return the minimum cost to connect all points.',
      constraints: ['1 ≤ n ≤ 1000', '|x|, |y| ≤ 10⁶'],
      sig: { name: 'minCostConnectPoints', params: [['pts', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]]], expect: 20, sample: true }, { args: [[[3, 12], [-2, 5], [-4, 1]]], expect: 18 }, { args: [[[0, 0]]], expect: 0 },
        { args: [[[0, 0], [1, 1], [1, 0], [-1, 1]]], expect: 4 }, { args: [[[-1000000, -1000000], [1000000, 1000000]]], expect: 4000000 },
      ],
      hints: ['Every pair is an edge: a complete graph.', 'Prim with an array of best connection costs avoids sorting n² edges.', 'Each round, add the cheapest outside point and update the others.'],
      approaches: [{ title: 'Prim, O(n²)', idea: 'Array scan instead of a heap.', code: String.raw`import java.util.*;

class Solution {
    public int minCostConnectPoints(int[][] pts) {
        int n = pts.length, total = 0;
        int[] best = new int[n];
        Arrays.fill(best, Integer.MAX_VALUE);
        boolean[] in = new boolean[n];
        best[0] = 0;
        for (int round = 0; round < n; round++) {
            int u = -1;
            for (int i = 0; i < n; i++) if (!in[i] && (u == -1 || best[i] < best[u])) u = i;
            in[u] = true;
            total += best[u];
            for (int v = 0; v < n; v++) {
                if (in[v]) continue;
                int cost = Math.abs(pts[u][0] - pts[v][0]) + Math.abs(pts[u][1] - pts[v][1]);
                if (cost < best[v]) best[v] = cost;
            }
        }
        return total;
    }
}`, time: 'O(n²)', space: 'O(n)' }],
      expected: { time: 'O(n²)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('mn-a-1', 'Kruskal processes edges…', ['in input order', 'heaviest first', 'lightest first', 'randomly'], 2, 'Cheapest safe edge first.', 'mst'),
      choice('mn-a-2', 'Kruskal skips an edge when…', ['it’s heavy', 'both ends are already connected', 'it’s the last one', 'never'], 1, 'It would close a cycle.', 'mst'),
      choice('mn-a-3', 'Prim with a binary heap costs…', ['O(V²)', 'O(E log V)', 'O(V · E)', 'O(E)'], 1, 'Heap operations per edge.', 'mst'),
      choice('mn-a-4', 'Does an MST give the shortest path between two vertices?', ['Always', 'Not necessarily', 'Only in trees', 'Only with negative edges'], 1, 'It minimises the total, not individual routes.', 'mst'),
    ],
    problems: ['mn-kruskal'],
  },
  takeaways: [
    'Kruskal: sort edges + Union-Find.',
    'Prim: grow a tree with a heap (or array for dense graphs).',
    'V − 1 edges, or the graph is disconnected.',
  ],
  sources: [{ title: 'Kruskal, “On the shortest spanning subtree of a graph” (1956)' }],
}

export const scc: Topic = {
  id: 'scc',
  title: 'Strongly connected components',
  summary: 'In a directed graph, group vertices that can all reach each other. Kosaraju does it with two DFS passes; collapsing the groups gives a DAG.',
  tagline: 'Mutual reachability',
  hook: { big: '2 DFS passes', small: 'one on the graph, one on its reverse.' },
  terms: [
    { term: 'SCC', def: 'A maximal set of vertices where each can reach every other.' },
    { term: 'Condensation', def: 'The DAG you get by shrinking each SCC to one vertex.' },
  ],
  minutes: 30,
  difficulty: 'hard',
  prerequisites: ['topo-sort'],
  objectives: [
    'Run Kosaraju’s algorithm',
    'Count SCCs',
    'Use the condensation DAG to answer reachability questions',
  ],
  concepts: ['graphs', 'scc'],
  steps: {
    understand: [
      p('First DFS: record vertices by finish time. The vertex finishing last is in a “source” SCC of the condensation. Second pass, on the reversed graph, in decreasing finish order: each DFS can only reach its own SCC (the edges out of it were reversed into edges from earlier-processed SCCs), so each DFS collects exactly one component.'),
      key('Tarjan', 'Tarjan’s algorithm finds SCCs in one DFS using low-link values and a stack. Same O(V + E); Kosaraju is easier to get right.'),
    ],
    logic: [
      ul([
        'Pass 1 on G: DFS all vertices, append each to order when it finishes.',
        'Build the reverse graph R.',
        'Pass 2 on R: for vertices in reverse finish order, each unvisited start collects one SCC.',
        'Condensation: an edge u → v between different SCCs becomes comp[u] → comp[v].',
      ]),
      warn('Recursion depth', 'Long chains make both passes deep. For big inputs write the DFS iteratively.'),
    ],
    java: [
      java('Kosaraju', String.raw`import java.util.*;

public class Main {
    static List<List<Integer>> g = new ArrayList<>(), rg = new ArrayList<>();
    static boolean[] seen;
    static List<Integer> order = new ArrayList<>();

    static void dfs1(int u) { seen[u] = true; for (int v : g.get(u)) if (!seen[v]) dfs1(v); order.add(u); }
    static void dfs2(int u, List<Integer> comp) { seen[u] = true; comp.add(u); for (int v : rg.get(u)) if (!seen[v]) dfs2(v, comp); }

    public static void main(String[] args) {
        int n = 5;
        int[][] edges = {{0, 1}, {1, 2}, {2, 0}, {1, 3}, {3, 4}};
        for (int i = 0; i < n; i++) { g.add(new ArrayList<>()); rg.add(new ArrayList<>()); }
        for (int[] e : edges) { g.get(e[0]).add(e[1]); rg.get(e[1]).add(e[0]); }

        seen = new boolean[n];
        for (int u = 0; u < n; u++) if (!seen[u]) dfs1(u);
        seen = new boolean[n];
        List<List<Integer>> comps = new ArrayList<>();
        for (int i = order.size() - 1; i >= 0; i--) {
            int u = order.get(i);
            if (seen[u]) continue;
            List<Integer> comp = new ArrayList<>();
            dfs2(u, comp);
            Collections.sort(comp);
            comps.add(comp);
        }
        System.out.println(comps);
    }
}`, '[[0, 1, 2], [3], [4]]'),
    ],
    dryrun: [
      trace(['Pass', 'Visits', 'Result'], [['1 (on G)', '0 → 1 → 2, back; 1 → 3 → 4', 'finish order 2, 4, 3, 1, 0'], ['2 (on reverse), start 0', '0 → 2 → 1', 'SCC {0, 1, 2}'], ['2, start 3', '3 (its reverse edge leads to 1, already taken)', 'SCC {3}'], ['2, start 4', '4', 'SCC {4}']]),
      q(choice('scc-dry-1', 'Why doesn’t the second pass from 0 pull in 3 and 4?', ['In the reversed graph, 3 and 4 can’t be reached from 0', 'They were already visited', 'They are leaves', 'Bug'], 0, 'Reversal turns 1 → 3 into 3 → 1.', 'scc')),
    ],
    complexity: [p('Two DFS passes plus building the reverse graph: O(V + E) time and space.')],
    practise: [
      q(choice('scc-p-1', 'A DAG with V vertices has how many SCCs?', ['1', 'V', 'E', '0'], 1, 'No cycles, so every vertex is alone.', 'scc')),
      q(choice('scc-p-2', 'The condensation of any directed graph is…', ['a tree', 'a DAG', 'complete', 'undirected'], 1, 'A cycle between SCCs would merge them.', 'scc')),
    ],
  },
  mistakes: [
    'Running pass 2 on the original graph.',
    'Processing pass 2 in increasing finish order.',
    'Confusing SCCs with undirected components.',
  ],
  interview: [{ q: 'Where are SCCs used?', a: '2-SAT (a variable and its negation in one SCC means unsatisfiable), finding cycles of dependencies, and simplifying graphs before DP on the condensation DAG.' }],
  problems: [
    problem({
      id: 'scc-count', title: 'Count SCCs', difficulty: 'medium', concepts: ['scc'],
      statement: 'Directed graph with vertices 0..n − 1 and edges [u, v]. Return the number of strongly connected components.',
      constraints: ['1 ≤ n ≤ 2000', '0 ≤ E ≤ 5000'],
      sig: { name: 'countScc', params: [['n', 'int'], ['edges', 'int[][]']], returns: 'int' },
      tests: [
        { args: [5, [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4]]], expect: 3, sample: true }, { args: [3, []], expect: 3 }, { args: [3, [[0, 1], [1, 2], [2, 0]]], expect: 1 },
        { args: [4, [[0, 1], [1, 0], [2, 3], [3, 2]]], expect: 2 }, { args: [6, [[0, 1], [1, 2], [2, 3], [3, 1], [4, 5]]], expect: 4 },
      ],
      hints: ['Kosaraju: finish order on G, then DFS on the reverse.', 'Process pass 2 in decreasing finish time.', 'Count the starts in pass 2.'],
      approaches: [{ title: 'Kosaraju', idea: 'Each pass-2 start is one SCC.', code: String.raw`import java.util.*;

class Solution {
    private List<List<Integer>> g, rg;
    private boolean[] seen;
    private List<Integer> order;

    public int countScc(int n, int[][] edges) {
        g = new ArrayList<>(); rg = new ArrayList<>();
        for (int i = 0; i < n; i++) { g.add(new ArrayList<>()); rg.add(new ArrayList<>()); }
        for (int[] e : edges) { g.get(e[0]).add(e[1]); rg.get(e[1]).add(e[0]); }
        seen = new boolean[n];
        order = new ArrayList<>();
        for (int u = 0; u < n; u++) if (!seen[u]) dfs1(u);
        seen = new boolean[n];
        int count = 0;
        for (int i = n - 1; i >= 0; i--) {
            int u = order.get(i);
            if (!seen[u]) { count++; dfs2(u); }
        }
        return count;
    }

    private void dfs1(int u) { seen[u] = true; for (int v : g.get(u)) if (!seen[v]) dfs1(v); order.add(u); }
    private void dfs2(int u) { seen[u] = true; for (int v : rg.get(u)) if (!seen[v]) dfs2(v); }
}`, time: 'O(V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V + E)', space: 'O(V + E)' },
    }),
    problem({
      id: 'scc-mother', title: 'Reaches everything', difficulty: 'hard', concepts: ['scc'],
      statement: 'Directed graph with vertices 0..n − 1. Return the smallest vertex from which every vertex is reachable, or −1 if there is none.',
      constraints: ['1 ≤ n ≤ 2000', '0 ≤ E ≤ 5000'],
      sig: { name: 'motherVertex', params: [['n', 'int'], ['edges', 'int[][]']], returns: 'int' },
      tests: [
        { args: [7, [[0, 1], [0, 2], [1, 3], [4, 1], [6, 4], [5, 6], [5, 2], [6, 0]]], expect: 5, sample: true }, { args: [3, [[0, 1], [1, 2], [2, 0]]], expect: 0, note: 'everyone qualifies' },
        { args: [3, [[0, 1]]], expect: -1 }, { args: [1, []], expect: 0 }, { args: [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], expect: 3 },
      ],
      hints: ['Shrink SCCs: the answer lives in an SCC with no incoming edges.', 'If more than one SCC has in-degree 0, nobody reaches everything.', 'Otherwise return the smallest vertex of that SCC.'],
      approaches: [{ title: 'Condensation in-degrees', idea: 'Exactly one source SCC.', code: String.raw`import java.util.*;

class Solution {
    private List<List<Integer>> g, rg;
    private boolean[] seen;
    private List<Integer> order;
    private int[] comp;

    public int motherVertex(int n, int[][] edges) {
        g = new ArrayList<>(); rg = new ArrayList<>();
        for (int i = 0; i < n; i++) { g.add(new ArrayList<>()); rg.add(new ArrayList<>()); }
        for (int[] e : edges) { g.get(e[0]).add(e[1]); rg.get(e[1]).add(e[0]); }
        seen = new boolean[n];
        order = new ArrayList<>();
        for (int u = 0; u < n; u++) if (!seen[u]) dfs1(u);
        comp = new int[n];
        Arrays.fill(comp, -1);
        int c = 0;
        for (int i = n - 1; i >= 0; i--) if (comp[order.get(i)] == -1) dfs2(order.get(i), c++);
        boolean[] hasIn = new boolean[c];
        for (int[] e : edges) if (comp[e[0]] != comp[e[1]]) hasIn[comp[e[1]]] = true;
        int source = -1;
        for (int k = 0; k < c; k++) if (!hasIn[k]) { if (source != -1) return -1; source = k; }
        for (int u = 0; u < n; u++) if (comp[u] == source) return u;
        return -1;
    }

    private void dfs1(int u) { seen[u] = true; for (int v : g.get(u)) if (!seen[v]) dfs1(v); order.add(u); }
    private void dfs2(int u, int c) { comp[u] = c; for (int v : rg.get(u)) if (comp[v] == -1) dfs2(v, c); }
}`, time: 'O(V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V + E)', space: 'O(V + E)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('scc-a-1', 'Kosaraju’s second pass runs on…', ['the original graph', 'the reversed graph', 'an undirected copy', 'the MST'], 1, 'Reversal stops DFS leaking into other SCCs.', 'scc'),
      choice('scc-a-2', 'SCC algorithms (Kosaraju, Tarjan) cost…', ['O(V + E)', 'O(V²)', 'O(E log V)', 'O(V · E)'], 0, 'A constant number of DFS passes.', 'scc'),
      choice('scc-a-3', 'Edges 0→1, 1→0, 1→2. SCCs?', ['{0, 1, 2}', '{0, 1}, {2}', '{0}, {1}, {2}', '{0}, {1, 2}'], 1, '2 can’t get back to 1.', 'scc'),
      choice('scc-a-4', 'Shrinking every SCC to a single vertex gives…', ['a cycle', 'a DAG', 'a tree', 'a complete graph'], 1, 'That’s the condensation.', 'scc'),
    ],
    problems: ['scc-count'],
  },
  takeaways: [
    'Pass 1: finish order on G. Pass 2: reverse graph, reverse order.',
    'Each pass-2 DFS is one SCC; O(V + E).',
    'The condensation is a DAG: reason about sources and sinks there.',
  ],
  sources: [{ title: 'Sharir, “A strong-connectivity algorithm and its applications” (1981)' }],
}

export const SHORTEST_PATHS = [dijkstra, bellmanFord, floydWarshall, mst, scc]
