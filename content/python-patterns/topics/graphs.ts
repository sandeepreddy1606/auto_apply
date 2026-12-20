import type { Topic } from '@/lib/learn/types'

import { choice, key, lc, multi, output, p, problem, py, q, table, tip, trace, ul, warn } from '../kit'

export const graphTraversal: Topic = {
  id: 'graph-traversal',
  title: 'BFS and DFS on grids and graphs',
  summary: 'Count components, flood-fill regions, and find shortest paths when edges are unweighted.',
  tagline: 'Neighbours, a visited set, and a queue or a stack',
  hook: { big: 'O(V + E)', small: 'for any traversal: every node and every edge is looked at once. On a grid, rows × cols.' },
  terms: [
    { term: 'Adjacency list', def: 'For each node, the list of its neighbours: graph[u] = [v, …].' },
    { term: 'Component', def: 'A group of nodes all reachable from each other.' },
    { term: 'Multi-source BFS', def: 'BFS that starts with several nodes in the queue at distance 0.' },
  ],
  minutes: 50,
  difficulty: 'medium',
  prerequisites: ['tree-bfs', 'tree-dfs'],
  objectives: [
    'Build an adjacency list, or treat grid neighbours as edges',
    'Count components with DFS and find fewest steps with BFS',
    'Run multi-source BFS and count its levels',
  ],
  concepts: ['graphs', 'bfs', 'dfs'],
  steps: {
    understand: [
      p('Build an adjacency list (or treat grid neighbours as edges) and keep a visited set. DFS is simplest for "explore everything connected". BFS finds the fewest steps when every edge costs the same. Multi-source BFS starts with every source in the queue (for example, all rotten oranges at once).'),
      ul(['Grids of cells: islands, regions, mazes', '"Connected", "reachable", "groups"', '"Minimum number of steps / minutes" with equal-cost moves'], 'Spot it when'),
    ],
    logic: [
      warn('Visit when you enqueue', 'Mark a node visited when you add it to the BFS queue, not when you pop it. Otherwise it can be queued many times. On large grids, deep recursion can overflow the stack; an explicit stack or BFS avoids it.'),
      table(['Question', 'Use'], [['Is there a path? How many groups?', 'DFS (or BFS)'], ['Fewest steps, equal costs', 'BFS'], ['Spread from many starts at once', 'Multi-source BFS'], ['Edges have weights', 'Dijkstra (later topic)']]),
    ],
    java: [
      py('Number of islands (iterative, no recursion limit)', String.raw`def num_islands(grid):
    R, C = len(grid), len(grid[0])
    count = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] == '1':
                count += 1
                stack = [(r, c)]
                grid[r][c] = '0'                     # sink as you push
                while stack:
                    i, j = stack.pop()
                    for ni, nj in ((i+1, j), (i-1, j), (i, j+1), (i, j-1)):
                        if 0 <= ni < R and 0 <= nj < C and grid[ni][nj] == '1':
                            grid[ni][nj] = '0'
                            stack.append((ni, nj))
    return count

grid = [list("11000"), list("11000"), list("00100"), list("00011")]
print(num_islands(grid))`, '3'),
      py('BFS shortest path in a maze', String.raw`from collections import deque

def steps(maze, start, goal):
    R, C = len(maze), len(maze[0])
    q = deque([(start, 0)])
    seen = {start}
    while q:
        (r, c), d = q.popleft()
        if (r, c) == goal:
            return d
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= nr < R and 0 <= nc < C and maze[nr][nc] == '.' and (nr, nc) not in seen:
                seen.add((nr, nc))
                q.append(((nr, nc), d + 1))
    return -1

maze = ["..#", ".##", "..."]
print(steps(maze, (0, 0), (2, 2)), steps(maze, (0, 0), (0, 2)))`, '4 -1'),
    ],
    dryrun: [
      trace(['Minute', 'Queue (rotten cells)', 'Fresh left'], [['0', '(0,0)', '6'], ['1', '(0,1), (1,0)', '4'], ['2', '(0,2), (1,1)', '2'], ['3', '(2,1)', '1'], ['4', '(2,2)', '0 → answer 4']], 'Rotting oranges on [[2,1,1],[1,1,0],[0,1,1]]'),
      q(choice('gt-dry-1', 'Why mark a cell visited when it is pushed, not when it is popped?', ['Style', 'Otherwise the same cell can be pushed many times by different neighbours', 'It is faster to type', 'DFS requires it'], 1, 'Marking on push guarantees each cell enters the queue once.', 'bfs')),
    ],
    complexity: [
      p('Cost: O(V + E). For a grid, that is O(rows × cols).'),
      table(['Representation', 'Space', 'Neighbour lookup'], [['Adjacency list', 'O(V + E)', 'O(degree)'], ['Adjacency matrix', 'O(V²)', 'O(V) to list neighbours'], ['Grid (implicit)', 'O(1) extra', '4 or 8 neighbours']]),
    ],
    practise: [
      q(output('gt-p-1', 'What does this print?', String.raw`from collections import defaultdict
edges = [(0, 1), (1, 2), (3, 4)]
g = defaultdict(list)
for a, b in edges:
    g[a].append(b); g[b].append(a)
seen, groups = set(), 0
for start in range(5):
    if start in seen:
        continue
    groups += 1
    stack = [start]
    seen.add(start)
    while stack:
        u = stack.pop()
        for v in g[u]:
            if v not in seen:
                seen.add(v); stack.append(v)
print(groups)`, '2', 'Components {0, 1, 2} and {3, 4}.', 'graphs')),
      q(choice('gt-p-2', 'All rotten oranges spread at the same time. The right start is…', ['BFS from each rotten orange separately', 'One BFS with every rotten orange in the queue at minute 0', 'DFS', 'Sorting'], 1, 'Multi-source BFS: one level per minute.', 'bfs')),
    ],
  },
  mistakes: [
    'Marking visited on pop (cells queued many times).',
    'Recursive DFS on a 10⁶-cell grid (recursion limit).',
    'Forgetting bounds checks on grid neighbours.',
    'Using DFS for fewest steps.',
  ],
  interview: [
    { q: 'DFS or BFS?', a: 'Either for connectivity; BFS for fewest steps with equal costs. In Python prefer iterative versions to avoid the recursion limit.' },
    { q: 'How do you avoid modifying the input grid?', a: 'Keep a separate visited set (or boolean grid) instead of overwriting cells.' },
  ],
  problems: [
    problem({
      id: 'gt-islands', title: 'Count the islands', difficulty: 'medium', concepts: ['graphs', 'dfs'],
      statement: 'grid holds "1" (land) and "0" (water). Land cells connect up, down, left and right. Return the number of islands.',
      constraints: ['1 ≤ rows, cols ≤ 300'],
      sig: { name: 'numIslands', params: [['grid', 'char[][]']], returns: 'int' },
      tests: [
        { args: [[['1', '1', '0', '0', '0'], ['1', '1', '0', '0', '0'], ['0', '0', '1', '0', '0'], ['0', '0', '0', '1', '1']]], expect: 3, sample: true },
        { args: [[['1', '1', '1'], ['0', '1', '0'], ['1', '1', '1']]], expect: 1 }, { args: [[['0']]], expect: 0 },
        { args: [[['1', '0', '1', '0', '1']]], expect: 3 }, { args: [[['1', '0'], ['0', '1']]], expect: 2, note: 'diagonals do not connect' },
      ],
      hints: ['Each unvisited land cell starts a new island.', 'Flood-fill from it, marking every connected land cell.', 'Use a stack or deque so deep islands do not hit the recursion limit.'],
      approaches: [{ title: 'Flood fill with a stack', idea: 'Count starts; sink each island.', code: String.raw`class Solution:
    def numIslands(self, grid: List[List[str]]) -> int:
        R, C = len(grid), len(grid[0])
        count = 0
        for r in range(R):
            for c in range(C):
                if grid[r][c] != "1":
                    continue
                count += 1
                grid[r][c] = "0"
                stack = [(r, c)]
                while stack:
                    i, j = stack.pop()
                    for ni, nj in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                        if 0 <= ni < R and 0 <= nj < C and grid[ni][nj] == "1":
                            grid[ni][nj] = "0"
                            stack.append((ni, nj))
        return count`, time: 'O(R·C)', space: 'O(R·C)' }],
      expected: { time: 'O(R·C)', space: 'O(R·C)' },
    }),
    problem({
      id: 'gt-max-area', title: 'Biggest island', difficulty: 'medium', concepts: ['graphs', 'dfs'],
      statement: 'grid holds 1 (land) and 0 (water); land connects in four directions. Return the area (number of cells) of the largest island, or 0 if there is none.',
      constraints: ['1 ≤ rows, cols ≤ 50'],
      sig: { name: 'maxAreaOfIsland', params: [['grid', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[0, 0, 1, 0, 0], [0, 1, 1, 0, 0], [0, 0, 0, 1, 1], [1, 0, 0, 1, 1]]], expect: 4, sample: true },
        { args: [[[0, 0, 0]]], expect: 0 }, { args: [[[1]]], expect: 1 }, { args: [[[1, 1], [1, 1]]], expect: 4 }, { args: [[[1, 0, 1], [0, 1, 0], [1, 0, 1]]], expect: 1 },
      ],
      hints: ['The same flood fill as counting islands.', 'Count cells as you sink them.', 'Keep the largest count.'],
      approaches: [{ title: 'Flood fill, counting', idea: 'Return the size of each fill.', code: String.raw`class Solution:
    def maxAreaOfIsland(self, grid: List[List[int]]) -> int:
        R, C = len(grid), len(grid[0])
        best = 0
        for r in range(R):
            for c in range(C):
                if grid[r][c] != 1:
                    continue
                grid[r][c] = 0
                stack, area = [(r, c)], 0
                while stack:
                    i, j = stack.pop()
                    area += 1
                    for ni, nj in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                        if 0 <= ni < R and 0 <= nj < C and grid[ni][nj] == 1:
                            grid[ni][nj] = 0
                            stack.append((ni, nj))
                best = max(best, area)
        return best`, time: 'O(R·C)', space: 'O(R·C)' }],
      expected: { time: 'O(R·C)', space: 'O(R·C)' },
    }),
    problem({
      id: 'gt-rotting', title: 'Minutes until all rot', difficulty: 'medium', concepts: ['graphs', 'bfs'],
      statement: 'grid cells are 0 (empty), 1 (fresh orange) or 2 (rotten). Each minute, every fresh orange next to a rotten one (four directions) rots. Return the minutes until no fresh orange is left, or −1 if some never rot.',
      constraints: ['1 ≤ rows, cols ≤ 10'],
      sig: { name: 'orangesRotting', params: [['grid', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[2, 1, 1], [1, 1, 0], [0, 1, 1]]], expect: 4, sample: true }, { args: [[[2, 1, 1], [0, 1, 1], [1, 0, 1]]], expect: -1 },
        { args: [[[0, 2]]], expect: 0, note: 'nothing fresh' }, { args: [[[1]]], expect: -1 }, { args: [[[2, 1, 1, 1, 2]]], expect: 2 },
      ],
      hints: ['All rotten oranges spread at once: put them all in the queue first.', 'BFS level by level; each level is one minute.', 'Count fresh oranges; if any remain at the end, return −1.'],
      approaches: [{ title: 'Multi-source BFS', idea: 'Every rotten orange starts at minute 0.', code: String.raw`class Solution:
    def orangesRotting(self, grid: List[List[int]]) -> int:
        R, C = len(grid), len(grid[0])
        q = deque()
        fresh = 0
        for r in range(R):
            for c in range(C):
                if grid[r][c] == 2:
                    q.append((r, c))
                elif grid[r][c] == 1:
                    fresh += 1
        minutes = 0
        while q and fresh:
            minutes += 1
            for _ in range(len(q)):
                i, j = q.popleft()
                for ni, nj in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                    if 0 <= ni < R and 0 <= nj < C and grid[ni][nj] == 1:
                        grid[ni][nj] = 2
                        fresh -= 1
                        q.append((ni, nj))
        return minutes if fresh == 0 else -1`, time: 'O(R·C)', space: 'O(R·C)' }],
      expected: { time: 'O(R·C)', space: 'O(R·C)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('gt-a-1', 'Fewest moves in a grid where every move costs 1:', ['DFS', 'BFS', 'Dijkstra required', 'Sorting'], 1, 'BFS visits cells in order of distance.', 'bfs'),
      choice('gt-a-2', 'Traversing a graph with V nodes and E edges costs…', ['O(V)', 'O(E log V)', 'O(V + E)', 'O(V²) always'], 2, 'Each node and edge is handled once.', 'graphs'),
      output('gt-a-3', 'What does this print?', String.raw`from collections import deque
g = {0: [1, 2], 1: [3], 2: [3], 3: []}
dist = {0: 0}
q = deque([0])
while q:
    u = q.popleft()
    for v in g[u]:
        if v not in dist:
            dist[v] = dist[u] + 1
            q.append(v)
print(dist[3], len(dist))`, '2 4', 'Node 3 is two edges from 0; all four nodes are reached.', 'bfs'),
      choice('gt-a-4', 'Rotting oranges is best solved with…', ['one BFS per rotten orange', 'multi-source BFS', 'backtracking', 'union-find'], 1, 'All sources start together; levels are minutes.', 'bfs'),
    ],
    problems: ['gt-islands'],
  },
  takeaways: [
    'Adjacency list (or grid neighbours) + visited set.',
    'DFS to explore; BFS for fewest equal-cost steps.',
    'Mark on push; prefer iterative traversals in Python.',
  ],
  sources: [{ title: 'VisuAlgo: graph traversal', url: 'https://visualgo.net/en/dfsbfs' }, { title: 'Cormen et al., Introduction to Algorithms 4th ed., Ch. 20 (elementary graph algorithms)' }],
  morePractice: [
    lc('number-of-islands', 'Number of Islands', 'Medium'),
    lc('max-area-of-island', 'Max Area of Island', 'Medium'),
    lc('clone-graph', 'Clone Graph', 'Medium', 'Map old node → new node.'),
    lc('rotting-oranges', 'Rotting Oranges', 'Medium', 'Multi-source BFS, count levels.'),
    lc('pacific-atlantic-water-flow', 'Pacific Atlantic Water Flow', 'Medium', 'Search uphill from each ocean.'),
    lc('surrounded-regions', 'Surrounded Regions', 'Medium', 'Protect regions touching the border first.'),
  ],
}

export const topoSort: Topic = {
  id: 'topo-sort',
  title: 'Topological sort',
  summary: 'Order tasks that depend on each other, and detect cycles.',
  tagline: 'Do what has no prerequisites left',
  hook: { big: '< n', small: 'nodes coming out of Kahn’s algorithm means there is a cycle: some tasks can never start.' },
  terms: [
    { term: 'DAG', def: 'Directed acyclic graph: edges have a direction and there are no cycles.' },
    { term: 'In-degree', def: 'How many edges point into a node: its unmet prerequisites.' },
    { term: 'Topological order', def: 'An order where every edge goes from earlier to later.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['graph-traversal'],
  objectives: [
    'Run Kahn’s algorithm with in-degrees and a queue',
    'Detect a cycle from the number of nodes output',
    'Pick the smallest available node with a heap for a unique order',
  ],
  concepts: ['graphs', 'topological-sort'],
  steps: {
    understand: [
      p('Kahn’s algorithm: count incoming edges for every node, start with the nodes that have none, and remove them one by one, decreasing their neighbours’ counts. If fewer than n nodes come out, there is a cycle.'),
      ul(['Tasks with prerequisites, build orders, course schedules', '"Is this possible?" with dependencies (cycle detection)', 'An order of letters from a sorted alien dictionary'], 'Spot it when'),
    ],
    logic: [
      ul(['Edge pre → course means pre must come first.', 'Queue every node with in-degree 0.', 'Pop u, output it, and decrement each neighbour; enqueue those that reach 0.', 'Output length < n → a cycle.'], 'Kahn’s algorithm'),
      tip('Several valid orders', 'A DAG usually has many topological orders. If one specific order is required (say, smallest number first), use a min-heap instead of a queue.'),
    ],
    java: [
      py('Kahn’s algorithm', String.raw`from collections import deque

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
    return order if len(order) == n else []   # [] means a cycle

print(course_order(4, [[1, 0], [2, 0], [3, 1], [3, 2]]))
print(course_order(2, [[0, 1], [1, 0]]))`, '[0, 1, 2, 3]\n[]'),
    ],
    dryrun: [
      trace(['Pop', 'Output', 'In-degrees after (0, 1, 2, 3)', 'Queue'], [['–', '[]', '0, 1, 1, 2', '[0]'], ['0', '[0]', '–, 0, 0, 2', '[1, 2]'], ['1', '[0, 1]', '–, –, 0, 1', '[2]'], ['2', '[0, 1, 2]', '–, –, –, 0', '[3]'], ['3', '[0, 1, 2, 3]', 'all done', '[]']], 'course_order(4, [[1,0],[2,0],[3,1],[3,2]])'),
      q(choice('ts-dry-1', 'With prerequisites [[0,1],[1,0]], no node starts with in-degree 0. The result is…', ['[0, 1]', '[1, 0]', '[] (a cycle)', 'an error'], 2, 'Each needs the other first: impossible.', 'topological-sort')),
    ],
    complexity: [
      table(['Step', 'Cost'], [['Build graph and in-degrees', 'O(V + E)'], ['Process every node and edge once', 'O(V + E)'], ['With a min-heap for a unique order', 'O(V log V + E)']]),
    ],
    practise: [
      q(output('ts-p-1', 'What does this print?', String.raw`indeg = [0, 2, 1]
edges = {0: [1, 2], 2: [1], 1: []}
order, ready = [], [0]
while ready:
    u = ready.pop()
    order.append(u)
    for v in edges[u]:
        indeg[v] -= 1
        if indeg[v] == 0:
            ready.append(v)
print(order)`, '[0, 2, 1]', 'Node 1 needs both 0 and 2, so it comes last.', 'topological-sort')),
      q(choice('ts-p-2', 'DFS-based topological sort outputs nodes in…', ['pre-order', 'reverse post-order', 'in-order', 'level order'], 1, 'A node finishes after everything it points to; reversing the finish order gives a valid order.', 'topological-sort')),
    ],
  },
  mistakes: [
    'Reversing the edge direction (course → prerequisite).',
    'Not checking that all n nodes were output.',
    'Assuming the topological order is unique.',
    'Forgetting nodes that have no edges at all.',
  ],
  interview: [
    { q: 'How do you detect a cycle in a directed graph?', a: 'Kahn’s algorithm outputs fewer than n nodes; or DFS with three colours finds a back edge to a node still in progress.' },
    { q: 'Kahn or DFS?', a: 'Kahn is iterative (no recursion limit) and gives cycle detection for free; DFS is short and natural when you already have a DFS.' },
  ],
  problems: [
    problem({
      id: 'ts-can-finish', title: 'Can every course be taken?', difficulty: 'medium', concepts: ['topological-sort'],
      statement: 'There are n courses numbered 0..n−1. prereqs[i] = [a, b] means you must take b before a. Return True if you can take all of them.',
      constraints: ['1 ≤ n ≤ 2000', '0 ≤ len(prereqs) ≤ 5000'],
      sig: { name: 'canFinish', params: [['n', 'int'], ['prereqs', 'int[][]']], returns: 'boolean' },
      tests: [
        { args: [2, [[1, 0]]], expect: true, sample: true }, { args: [2, [[1, 0], [0, 1]]], expect: false },
        { args: [3, []], expect: true }, { args: [3, [[0, 1], [1, 2], [2, 0]]], expect: false }, { args: [4, [[1, 0], [2, 1], [3, 2]]], expect: true },
      ],
      hints: ['Prerequisites form a directed graph; you need it to have no cycle.', 'Count in-degrees; start with courses that need nothing.', 'If you can output all n courses, the answer is True.'],
      approaches: [{ title: 'Kahn’s algorithm', idea: 'Output count must reach n.', code: String.raw`class Solution:
    def canFinish(self, n: int, prereqs: List[List[int]]) -> bool:
        graph = [[] for _ in range(n)]
        indeg = [0] * n
        for a, b in prereqs:
            graph[b].append(a)
            indeg[a] += 1
        q = deque(i for i in range(n) if indeg[i] == 0)
        done = 0
        while q:
            u = q.popleft()
            done += 1
            for v in graph[u]:
                indeg[v] -= 1
                if indeg[v] == 0:
                    q.append(v)
        return done == n`, time: 'O(V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V + E)', space: 'O(V + E)' },
    }),
    problem({
      id: 'ts-order', title: 'A course order, smallest first', difficulty: 'medium', concepts: ['topological-sort', 'heap'],
      statement: 'Same setup: prereqs[i] = [a, b] means b before a. Return an order to take all n courses; whenever several courses are available, take the smallest-numbered one first (so the answer is unique). Return [] if it is impossible.',
      constraints: ['1 ≤ n ≤ 2000'],
      sig: { name: 'findOrder', params: [['n', 'int'], ['prereqs', 'int[][]']], returns: 'int[]' },
      tests: [
        { args: [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], expect: [0, 1, 2, 3], sample: true }, { args: [2, [[0, 1]]], expect: [1, 0] },
        { args: [1, []], expect: [0] }, { args: [2, [[0, 1], [1, 0]]], expect: [] }, { args: [5, [[0, 4], [1, 4], [2, 3]]], expect: [3, 2, 4, 0, 1] },
      ],
      hints: ['Kahn’s algorithm gives a valid order.', 'Use a min-heap of available courses instead of a queue.', 'Return [] if fewer than n courses come out.'],
      approaches: [{ title: 'Kahn with a min-heap', idea: 'Always take the smallest available course.', code: String.raw`class Solution:
    def findOrder(self, n: int, prereqs: List[List[int]]) -> List[int]:
        graph = [[] for _ in range(n)]
        indeg = [0] * n
        for a, b in prereqs:
            graph[b].append(a)
            indeg[a] += 1
        heap = [i for i in range(n) if indeg[i] == 0]
        heapq.heapify(heap)
        order = []
        while heap:
            u = heapq.heappop(heap)
            order.append(u)
            for v in graph[u]:
                indeg[v] -= 1
                if indeg[v] == 0:
                    heapq.heappush(heap, v)
        return order if len(order) == n else []`, time: 'O(V log V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V log V + E)', space: 'O(V + E)' },
    }),
    problem({
      id: 'ts-safe', title: 'Nodes that always stop', difficulty: 'medium', concepts: ['topological-sort', 'graphs'],
      statement: 'graph[i] lists the nodes that node i has edges to. A node is safe if every path starting from it ends at a node with no outgoing edges (it can never reach a cycle). Return all safe nodes in increasing order.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'eventualSafeNodes', params: [['graph', 'int[][]']], returns: 'List<Integer>' },
      tests: [
        { args: [[[1, 2], [2, 3], [5], [0], [5], [], []]], expect: [2, 4, 5, 6], sample: true }, { args: [[[1, 2, 3, 4], [1, 2], [3, 4], [0, 4], []]], expect: [4] },
        { args: [[[]]], expect: [0] }, { args: [[[0]]], expect: [], note: 'a self-loop' }, { args: [[[1], [2], []]], expect: [0, 1, 2] },
      ],
      hints: ['Nodes with no outgoing edges are safe.', 'Reverse the edges; run Kahn’s algorithm on out-degrees.', 'A node becomes safe when all of its out-edges lead to safe nodes.'],
      approaches: [{ title: 'Kahn on the reversed graph', idea: 'Peel off nodes whose out-degree drops to 0.', code: String.raw`class Solution:
    def eventualSafeNodes(self, graph: List[List[int]]) -> List[int]:
        n = len(graph)
        rev = [[] for _ in range(n)]
        out = [len(graph[i]) for i in range(n)]
        for u in range(n):
            for v in graph[u]:
                rev[v].append(u)
        q = deque(i for i in range(n) if out[i] == 0)
        safe = [False] * n
        while q:
            v = q.popleft()
            safe[v] = True
            for u in rev[v]:
                out[u] -= 1
                if out[u] == 0:
                    q.append(u)
        return [i for i in range(n) if safe[i]]`, time: 'O(V + E)', space: 'O(V + E)' }],
      expected: { time: 'O(V + E)', space: 'O(V + E)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ts-a-1', 'Kahn’s algorithm starts with nodes that have…', ['the most edges', 'in-degree 0', 'out-degree 0', 'the smallest number'], 1, 'They have no unmet prerequisites.', 'topological-sort'),
      choice('ts-a-2', 'A topological order exists exactly when the graph…', ['is connected', 'has no directed cycle', 'is a tree', 'is undirected'], 1, 'A cycle makes every member wait for another.', 'topological-sort'),
      output('ts-a-3', 'What does this print?', String.raw`n, pre = 3, [[1, 0], [2, 1]]
indeg = [0] * n
for a, b in pre:
    indeg[a] += 1
print(indeg)`, '[0, 1, 1]', 'Courses 1 and 2 each have one prerequisite.', 'topological-sort'),
      choice('ts-a-4', 'To force the smallest-numbered available node first, replace the queue with…', ['a stack', 'a min-heap', 'a set', 'recursion'], 1, 'The heap always yields the smallest ready node.', 'topological-sort'),
    ],
    problems: ['ts-can-finish'],
  },
  takeaways: [
    'In-degrees + a queue: Kahn’s algorithm, O(V + E).',
    'Fewer than n outputs → a cycle.',
    'A min-heap gives the unique smallest-first order.',
  ],
  sources: [{ title: 'Kahn, Topological sorting of large networks (Communications of the ACM, 1962)' }],
  morePractice: [
    lc('course-schedule', 'Course Schedule', 'Medium'),
    lc('course-schedule-ii', 'Course Schedule II', 'Medium'),
    lc('find-eventual-safe-states', 'Find Eventual Safe States', 'Medium', 'Topological sort on the reversed graph.'),
  ],
}

export const unionFind: Topic = {
  id: 'union-find',
  title: 'Union-Find (disjoint sets)',
  summary: 'Merge groups and ask "are these connected?" in almost O(1).',
  tagline: 'Every group has one leader',
  hook: { big: '≈ O(1)', small: 'per union or find with path compression and union by size: effectively constant.' },
  terms: [
    { term: 'find(x)', def: 'The representative (root) of x’s group.' },
    { term: 'union(a, b)', def: 'Merge the groups of a and b; returns False if they were already joined.' },
    { term: 'Path compression', def: 'Point nodes closer to the root while finding it.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['graph-traversal'],
  objectives: [
    'Implement union-find with path compression and union by size',
    'Count components as edges arrive',
    'Find the edge that creates a cycle',
  ],
  concepts: ['union-find', 'graphs'],
  steps: {
    understand: [
      p('Use it for counting components as edges arrive, finding the edge that creates a cycle, and Kruskal’s minimum spanning tree.'),
      ul(['Edges arrive one at a time and you need connectivity after each', '"Are a and b in the same group?" many times', 'Merging accounts, friend circles, equivalent items'], 'Spot it when'),
    ],
    logic: [
      ul(['Each node starts as its own root (parent[x] = x).', 'find walks up to the root, shortening the path.', 'union attaches the smaller tree under the larger root.', 'Components = n − (successful unions).'], 'How it works'),
      key('union returns a signal', 'If union(a, b) finds a and b already share a root, the edge (a, b) closes a cycle. That one boolean solves "redundant connection".'),
    ],
    java: [
      py('A disjoint-set union', String.raw`class DSU:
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
        return True

d = DSU(5)
print(d.union(0, 1), d.union(1, 2), d.union(0, 2), d.union(3, 4))
print(d.find(2) == d.find(0), d.find(3) == d.find(0))`, 'True True False True\nTrue False'),
    ],
    dryrun: [
      trace(['Edge', 'union result', 'Groups after', 'Components'], [['–', '–', '{0} {1} {2} {3} {4}', '5'], ['(0, 1)', 'True', '{0,1} {2} {3} {4}', '4'], ['(1, 2)', 'True', '{0,1,2} {3} {4}', '3'], ['(0, 2)', 'False → cycle', 'same', '3'], ['(3, 4)', 'True', '{0,1,2} {3,4}', '2']], 'Edges arriving one by one'),
      q(choice('uf-dry-1', 'union(0, 2) returned False. What does that mean?', ['An error', '0 and 2 were already connected: this edge closes a cycle', '0 is not in the set', 'The sizes are equal'], 1, 'Same root before the union.', 'union-find')),
    ],
    complexity: [
      table(['Version', 'Per operation'], [['Plain (no tricks)', 'O(n) worst case'], ['Union by size only', 'O(log n)'], ['Size + path compression', 'O(α(n)): under 5 for any real input']]),
    ],
    practise: [
      q(output('uf-p-1', 'What does this print?', String.raw`parent = list(range(4))
def find(x):
    while parent[x] != x:
        x = parent[x]
    return x
for a, b in [(0, 1), (2, 3), (1, 3)]:
    parent[find(a)] = find(b)
print(len({find(x) for x in range(4)}))`, '1', 'All four end up in one group.', 'union-find')),
      q(choice('uf-p-2', 'Union-find or BFS for "number of components" when the graph is given all at once?', ['Only union-find works', 'Either works; union-find shines when edges arrive over time', 'Only BFS works', 'Neither'], 1, 'Both are O(V + E)-ish; union-find also answers incrementally.', 'union-find')),
    ],
  },
  mistakes: [
    'Setting parent[a] = b instead of parent[find(a)] = find(b).',
    'Comparing parent[a] == parent[b] instead of find(a) == find(b).',
    'Skipping union by size and path compression (slow worst cases).',
    'Forgetting that union returning False signals a cycle.',
  ],
  interview: [
    { q: 'Why is it nearly O(1)?', a: 'Union by size keeps trees shallow and path compression flattens them; together the amortised cost is the inverse Ackermann function, at most 4 in practice.' },
    { q: 'Where does Kruskal’s algorithm use it?', a: 'Sort edges by weight; add an edge only if union succeeds (it connects two different components).' },
  ],
  problems: [
    problem({
      id: 'uf-provinces', title: 'Count the friend groups', difficulty: 'medium', concepts: ['union-find'],
      statement: 'isConnected is an n × n matrix: isConnected[i][j] = 1 if cities i and j are directly connected. Connection is transitive. Return the number of separate groups.',
      constraints: ['1 ≤ n ≤ 200', 'isConnected[i][i] = 1, symmetric'],
      sig: { name: 'findCircleNum', params: [['isConnected', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 1, 0], [1, 1, 0], [0, 0, 1]]], expect: 2, sample: true }, { args: [[[1, 0, 0], [0, 1, 0], [0, 0, 1]]], expect: 3 },
        { args: [[[1]]], expect: 1 }, { args: [[[1, 0, 0, 1], [0, 1, 1, 0], [0, 1, 1, 1], [1, 0, 1, 1]]], expect: 1 }, { args: [[[1, 1], [1, 1]]], expect: 1 },
      ],
      hints: ['Start with n groups.', 'For every 1 above the diagonal, union the two cities.', 'Each successful union reduces the count by one.'],
      approaches: [{ title: 'Union-find', idea: 'n minus successful unions.', code: String.raw`class Solution:
    def findCircleNum(self, isConnected: List[List[int]]) -> int:
        n = len(isConnected)
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        groups = n
        for i in range(n):
            for j in range(i + 1, n):
                if isConnected[i][j]:
                    a, b = find(i), find(j)
                    if a != b:
                        parent[a] = b
                        groups -= 1
        return groups`, time: 'O(n² α(n))', space: 'O(n)' }],
      expected: { time: 'O(n²)', space: 'O(n)' },
    }),
    problem({
      id: 'uf-redundant', title: 'The extra edge', difficulty: 'medium', concepts: ['union-find'],
      statement: 'A tree with nodes 1..n had one extra edge added, making a cycle. edges lists all n edges. Return the edge that can be removed to leave a tree; if there are several, return the one that appears last in edges.',
      constraints: ['3 ≤ n ≤ 1000'],
      sig: { name: 'findRedundantConnection', params: [['edges', 'int[][]']], returns: 'int[]' },
      tests: [
        { args: [[[1, 2], [1, 3], [2, 3]]], expect: [2, 3], sample: true }, { args: [[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]], expect: [1, 4] },
        { args: [[[1, 2], [2, 3], [1, 3]]], expect: [1, 3] }, { args: [[[3, 4], [1, 2], [2, 4], [3, 5], [2, 5]]], expect: [2, 5] }, { args: [[[1, 3], [3, 4], [1, 5], [3, 5], [2, 3]]], expect: [3, 5] },
      ],
      hints: ['Add edges one at a time.', 'An edge whose endpoints are already connected closes the cycle.', 'With union-find, that is the first union that returns False.'],
      approaches: [{ title: 'First failing union', idea: 'Already connected → redundant.', code: String.raw`class Solution:
    def findRedundantConnection(self, edges: List[List[int]]) -> List[int]:
        parent = list(range(len(edges) + 1))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        for a, b in edges:
            ra, rb = find(a), find(b)
            if ra == rb:
                return [a, b]
            parent[ra] = rb
        return []`, time: 'O(n α(n))', space: 'O(n)', tradeoff: 'The first edge that closes a cycle is also the last one in the cycle’s order of appearance.' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'uf-accounts', title: 'Merge the accounts', difficulty: 'medium', concepts: ['union-find', 'hashing'],
      statement: 'Each account is [name, email1, email2, …]. Two accounts belong to the same person if they share any email. Merge them: return one entry per person as [name, emails in sorted order…]. The order of the entries does not matter.',
      constraints: ['1 ≤ len(accounts) ≤ 1000', 'all accounts of one person have the same name'],
      sig: { name: 'accountsMerge', params: [['accounts', 'List<List<String>>']], returns: 'List<List<String>>' },
      compare: 'unordered',
      tests: [
        { args: [[['John', 'a@x', 'b@x'], ['John', 'c@x'], ['John', 'a@x', 'd@x'], ['Mary', 'm@x']]], expect: [['John', 'a@x', 'b@x', 'd@x'], ['John', 'c@x'], ['Mary', 'm@x']], sample: true },
        { args: [[['A', 'a@1']]], expect: [['A', 'a@1']] },
        { args: [[['A', 'x'], ['A', 'y'], ['A', 'x', 'y']]], expect: [['A', 'x', 'y']], note: 'joined through a third account' },
        { args: [[['B', 'p', 'q'], ['B', 'q', 'r'], ['B', 'r', 's']]], expect: [['B', 'p', 'q', 'r', 's']] },
        { args: [[['C', 'z'], ['D', 'w']]], expect: [['C', 'z'], ['D', 'w']] },
      ],
      hints: ['Union the emails within each account.', 'Remember a name for each email.', 'Group emails by their root, sort each group, put the name first.'],
      approaches: [{ title: 'Union emails', idea: 'Union-find keyed by email.', code: String.raw`class Solution:
    def accountsMerge(self, accounts: List[List[str]]) -> List[List[str]]:
        parent = {}
        name = {}

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        for acc in accounts:
            for e in acc[1:]:
                parent.setdefault(e, e)
                name[e] = acc[0]
                parent[find(e)] = find(acc[1])
        groups = defaultdict(list)
        for e in parent:
            groups[find(e)].append(e)
        return [[name[root]] + sorted(es) for root, es in groups.items()]`, time: 'O(E log E)', space: 'O(E)' }],
      expected: { time: 'O(E log E)', space: 'O(E)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('uf-a-1', 'find(x) returns…', ['x’s parent', 'the root (representative) of x’s group', 'the size of the group', 'the number of groups'], 1, 'Two nodes are connected exactly when their roots match.', 'union-find'),
      choice('uf-a-2', 'union(a, b) returning False means…', ['a or b is missing', 'they were already in the same group', 'the union failed due to size', 'nothing'], 1, 'Adding that edge would close a cycle.', 'union-find'),
      output('uf-a-3', 'What does this print?', String.raw`parent = [0, 0, 1, 2]
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x
print(find(3), parent)`, '0 [0, 0, 1, 1]', 'Path halving points 3 at its grandparent (1) on the way to root 0.', 'union-find'),
      choice('uf-a-4', 'With path compression and union by size, each operation is…', ['O(n)', 'O(log n) worst case only', 'effectively constant (inverse Ackermann)', 'O(1) exactly'], 2, 'α(n) grows so slowly it is ≤ 4 in practice.', 'union-find'),
    ],
    problems: ['uf-redundant'],
  },
  takeaways: [
    'parent list + find with compression + union by size.',
    'Components = n − successful unions.',
    'A failing union means the edge closes a cycle.',
  ],
  sources: [{ title: 'Tarjan, Efficiency of a Good But Not Linear Set Union Algorithm (JACM, 1975)' }],
  morePractice: [
    lc('number-of-provinces', 'Number of Provinces', 'Medium'),
    lc('redundant-connection', 'Redundant Connection', 'Medium', 'The first union that returns False.'),
    lc('accounts-merge', 'Accounts Merge', 'Medium', 'Union emails; group by root.'),
  ],
}

export const shortestPaths: Topic = {
  id: 'shortest-paths',
  title: 'Weighted shortest paths and spanning trees',
  summary: 'Dijkstra for non-negative weights; Prim or Kruskal to connect everything cheaply.',
  tagline: 'Always expand the closest',
  hook: { big: 'O(E log V)', small: 'Dijkstra with a heap: the closest unfinished node is always final.' },
  terms: [
    { term: 'Dijkstra', def: 'Shortest paths from one source with non-negative weights, using a min-heap.' },
    { term: 'Bellman-Ford', def: 'Relax every edge, round after round; round k finds paths of up to k edges.' },
    { term: 'MST', def: 'Minimum spanning tree: connects all nodes with the least total edge weight.' },
  ],
  minutes: 45,
  difficulty: 'hard',
  prerequisites: ['graph-traversal', 'heaps', 'union-find'],
  objectives: [
    'Run Dijkstra with a heap and skip stale entries',
    'Use Bellman-Ford rounds for "at most k edges"',
    'Build a minimum spanning tree with Prim or Kruskal',
  ],
  concepts: ['graphs', 'shortest-path', 'heap'],
  steps: {
    understand: [
      p('Dijkstra always expands the closest unfinished node, using a min-heap of (distance, node). Skip stale heap entries whose distance is larger than the best known. It costs O(E log V) and needs non-negative weights.'),
      table(['Situation', 'Algorithm'], [['Unweighted edges', 'BFS'], ['Non-negative weights', 'Dijkstra'], ['Negative weights, or at most k edges', 'Bellman-Ford (k rounds)'], ['Connect all nodes at minimum cost', 'Prim or Kruskal']]),
    ],
    logic: [
      ul(['Push (0, src).', 'Pop the smallest (d, u); if d > dist[u], it is stale: skip.', 'For each edge u → v with weight w: if d + w < dist[v], update and push.'], 'Dijkstra'),
      warn('Negative edges', 'Dijkstra finalises a node when it is popped. A negative edge found later could make that node cheaper, so the answer would be wrong. Use Bellman-Ford.'),
      key('At most k stops', 'Run Bellman-Ford for k + 1 rounds, relaxing from a copy of the previous round’s distances. Each round allows one more edge.'),
    ],
    java: [
      py('Dijkstra with a heap', String.raw`import heapq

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
    return dist

print(dijkstra(4, [(0, 1, 4), (0, 2, 1), (2, 1, 2), (1, 3, 1), (2, 3, 5)], 0))`, '[0, 3, 1, 4]'),
      py('Prim’s minimum spanning tree', String.raw`import heapq

def prim(n, edges):
    graph = [[] for _ in range(n)]
    for u, v, w in edges:
        graph[u].append((w, v)); graph[v].append((w, u))
    seen, total, heap = set(), 0, [(0, 0)]
    while heap and len(seen) < n:
        w, u = heapq.heappop(heap)
        if u in seen:
            continue
        seen.add(u)
        total += w
        for e in graph[u]:
            if e[1] not in seen:
                heapq.heappush(heap, e)
    return total

print(prim(4, [(0, 1, 1), (1, 2, 2), (0, 2, 4), (2, 3, 3), (1, 3, 5)]))`, '6'),
    ],
    dryrun: [
      trace(['Pop (d, u)', 'Relaxations', 'dist after'], [['(0, 0)', '1 ← 4, 2 ← 1', '[0, 4, 1, ∞]'], ['(1, 2)', '1 ← 3, 3 ← 6', '[0, 3, 1, 6]'], ['(3, 1)', '3 ← 4', '[0, 3, 1, 4]'], ['(4, 1)', 'stale (dist[1] = 3), skipped', 'same'], ['(4, 3)', 'no out-edges', 'same'], ['(6, 3)', 'stale, skipped', 'final: [0, 3, 1, 4]']], 'dijkstra from node 0'),
      q(choice('sp-dry-1', 'A popped entry has d > dist[u]. Why skip it?', ['It is an error', 'A shorter path to u was already found and processed; this entry is outdated', 'To save memory', 'Heaps require it'], 1, 'Lazy deletion: old entries stay in the heap and are ignored when popped.', 'shortest-path')),
    ],
    complexity: [
      table(['Algorithm', 'Time', 'Handles'], [['BFS', 'O(V + E)', 'equal weights'], ['Dijkstra (heap)', 'O(E log V)', 'non-negative weights'], ['Bellman-Ford', 'O(V · E), or O(k · E) for k rounds', 'negative weights, edge limits'], ['Prim (heap) / Kruskal', 'O(E log V) / O(E log E)', 'MST']]),
    ],
    practise: [
      q(choice('sp-p-1', 'Edge weights are all 1. The simplest correct choice is…', ['Dijkstra', 'BFS', 'Bellman-Ford', 'Floyd-Warshall'], 1, 'BFS already visits nodes in order of distance.', 'shortest-path')),
      q(multi('sp-p-2', 'Which build a minimum spanning tree?', ['Prim', 'Kruskal', 'Dijkstra', 'Topological sort'], [0, 1], 'Dijkstra minimises distance from one source, not total tree weight.', 'graphs')),
    ],
  },
  mistakes: [
    'Using Dijkstra with negative edges.',
    'Not skipping stale heap entries (correct but slow), or skipping with the wrong comparison.',
    'Relaxing Bellman-Ford rounds in place when an edge limit matters.',
    'Confusing shortest-path trees with minimum spanning trees.',
  ],
  interview: [
    { q: 'Why does Dijkstra need non-negative weights?', a: 'It assumes the closest unfinished node cannot get any closer; a negative edge discovered later could break that.' },
    { q: 'Cheapest flight with at most k stops?', a: 'Bellman-Ford for k + 1 rounds using the previous round’s distances, or BFS by levels with a distance array.' },
  ],
  problems: [
    problem({
      id: 'sp-network-delay', title: 'Signal reaches everyone', difficulty: 'medium', concepts: ['shortest-path', 'heap'],
      statement: 'times[i] = [u, v, w]: a signal takes w time to travel from node u to node v (one way). Nodes are 1..n. A signal starts at node k. Return the time until every node has received it, or −1 if some never do.',
      constraints: ['1 ≤ n ≤ 100', '0 ≤ w ≤ 100'],
      sig: { name: 'networkDelayTime', params: [['times', 'int[][]'], ['n', 'int'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2], expect: 2, sample: true }, { args: [[[1, 2, 1]], 2, 1], expect: 1 },
        { args: [[[1, 2, 1]], 2, 2], expect: -1 }, { args: [[], 1, 1], expect: 0 }, { args: [[[1, 2, 5], [1, 3, 1], [3, 2, 1]], 3, 1], expect: 2 },
      ],
      hints: ['Shortest time from k to every node: Dijkstra.', 'The answer is the largest of those times.', 'If any node is unreachable, return −1.'],
      approaches: [{ title: 'Dijkstra', idea: 'Max over shortest distances.', code: String.raw`class Solution:
    def networkDelayTime(self, times: List[List[int]], n: int, k: int) -> int:
        graph = defaultdict(list)
        for u, v, w in times:
            graph[u].append((v, w))
        dist = {}
        heap = [(0, k)]
        while heap:
            d, u = heapq.heappop(heap)
            if u in dist:
                continue
            dist[u] = d
            for v, w in graph[u]:
                if v not in dist:
                    heapq.heappush(heap, (d + w, v))
        return max(dist.values()) if len(dist) == n else -1`, time: 'O(E log V)', space: 'O(V + E)' }],
      expected: { time: 'O(E log V)', space: 'O(V + E)' },
    }),
    problem({
      id: 'sp-cheapest-k', title: 'Cheapest trip with few stops', difficulty: 'medium', concepts: ['shortest-path'],
      statement: 'flights[i] = [from, to, price]. Return the cheapest price from src to dst using at most k stops (so at most k + 1 flights), or −1 if there is no such route.',
      constraints: ['1 ≤ n ≤ 100', '0 ≤ k < n'],
      sig: { name: 'findCheapestPrice', params: [['n', 'int'], ['flights', 'int[][]'], ['src', 'int'], ['dst', 'int'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [4, [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]], 0, 3, 1], expect: 700, sample: true },
        { args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 1], expect: 200 }, { args: [3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 0], expect: 500 },
        { args: [3, [[0, 1, 100]], 0, 2, 1], expect: -1 }, { args: [2, [[0, 1, 5]], 1, 0, 1], expect: -1, note: 'flights are one way' },
      ],
      hints: ['Dijkstra ignores the stop limit; think in rounds of flights.', 'Bellman-Ford: k + 1 rounds, each relaxing every flight.', 'Relax from a copy of the previous round so one round adds only one flight.'],
      approaches: [{ title: 'Bellman-Ford, k + 1 rounds', idea: 'Each round allows one more flight.', code: String.raw`class Solution:
    def findCheapestPrice(self, n: int, flights: List[List[int]], src: int, dst: int, k: int) -> int:
        INF = float("inf")
        dist = [INF] * n
        dist[src] = 0
        for _ in range(k + 1):
            prev = dist[:]
            for u, v, w in flights:
                if prev[u] + w < dist[v]:
                    dist[v] = prev[u] + w
        return dist[dst] if dist[dst] < INF else -1`, time: 'O(k · E)', space: 'O(n)' }],
      expected: { time: 'O(k · E)', space: 'O(n)' },
    }),
    problem({
      id: 'sp-connect-points', title: 'Wire up all the points', difficulty: 'medium', concepts: ['graphs', 'heap'],
      statement: 'points[i] = [x, y]. Connecting two points costs their Manhattan distance |x1 − x2| + |y1 − y2|. Return the minimum total cost to connect all points (every pair connected by some path).',
      constraints: ['1 ≤ len(points) ≤ 1000'],
      sig: { name: 'minCostConnectPoints', params: [['points', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]]], expect: 20, sample: true }, { args: [[[3, 12], [-2, 5], [-4, 1]]], expect: 18 },
        { args: [[[0, 0]]], expect: 0 }, { args: [[[0, 0], [1, 1]]], expect: 2 }, { args: [[[0, 0], [1, 0], [2, 0], [3, 0]]], expect: 3 },
      ],
      hints: ['This is a minimum spanning tree on a complete graph.', 'Prim: grow the tree from point 0, always adding the cheapest edge to a new point.', 'With n ≤ 1000, an O(n²) Prim without a heap is simplest.'],
      approaches: [{ title: 'Prim, O(n²)', idea: 'Keep the cheapest connection cost for each point not yet in the tree.', code: String.raw`class Solution:
    def minCostConnectPoints(self, points: List[List[int]]) -> int:
        n = len(points)
        best = [float("inf")] * n
        best[0] = 0
        used = [False] * n
        total = 0
        for _ in range(n):
            u = min((i for i in range(n) if not used[i]), key=lambda i: best[i])
            used[u] = True
            total += best[u]
            ux, uy = points[u]
            for v in range(n):
                if not used[v]:
                    d = abs(ux - points[v][0]) + abs(uy - points[v][1])
                    if d < best[v]:
                        best[v] = d
        return total`, time: 'O(n²)', space: 'O(n)' }],
      expected: { time: 'O(n²)', space: 'O(n)' },
      timeLimitMs: 8000,
    }),
  ],
  assessment: {
    quiz: [
      choice('sp-a-1', 'Dijkstra requires that edge weights are…', ['equal', 'non-negative', 'integers', 'distinct'], 1, 'Negative edges break the "closest is final" rule.', 'shortest-path'),
      choice('sp-a-2', 'Bellman-Ford’s round k finds shortest paths using at most…', ['k nodes', 'k edges', 'k seconds', 'k heap pops'], 1, 'Each round extends paths by one edge.', 'shortest-path'),
      output('sp-a-3', 'What does this print?', String.raw`import heapq
h = [(5, 'b'), (2, 'a'), (9, 'c')]
heapq.heapify(h)
print(heapq.heappop(h)[1])`, 'a', 'The smallest distance comes out first.', 'heap'),
      choice('sp-a-4', 'Kruskal’s algorithm adds edges in order of…', ['node number', 'increasing weight, skipping those that close a cycle', 'decreasing weight', 'BFS order'], 1, 'Union-find detects the cycles.', 'graphs'),
    ],
    problems: ['sp-network-delay'],
  },
  takeaways: [
    'Equal weights → BFS; non-negative → Dijkstra; edge limits or negatives → Bellman-Ford.',
    'Dijkstra: heap of (distance, node), skip stale entries.',
    'MST: Prim (heap) or Kruskal (sort + union-find).',
  ],
  sources: [{ title: 'Dijkstra, A note on two problems in connexion with graphs (Numerische Mathematik, 1959)' }, { title: 'Cormen et al., Introduction to Algorithms 4th ed., Ch. 21–22 (MST, single-source shortest paths)' }],
  morePractice: [
    lc('network-delay-time', 'Network Delay Time', 'Medium'),
    lc('path-with-minimum-effort', 'Path With Minimum Effort', 'Medium', 'Dijkstra where cost is the max step.'),
    lc('cheapest-flights-within-k-stops', 'Cheapest Flights Within K Stops', 'Medium', 'Bellman-Ford for k + 1 rounds.'),
    lc('min-cost-to-connect-all-points', 'Min Cost to Connect All Points', 'Medium', 'Prim with a heap.'),
  ],
}

export const GRAPHS = [graphTraversal, topoSort, unionFind, shortestPaths]
