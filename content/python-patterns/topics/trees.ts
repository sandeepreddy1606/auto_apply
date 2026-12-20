import type { Topic } from '@/lib/learn/types'

import { choice, key, lc, multi, output, p, problem, py, q, table, tip, trace, ul, warn } from '../kit'

/** A tree node and a builder from level order (None = missing child), for runnable examples. */
const TREE = String.raw`from collections import deque

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def build(values):
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    q, i = deque([root]), 1
    while q and i < len(values):
        node = q.popleft()
        if i < len(values) and values[i] is not None:
            node.left = TreeNode(values[i]); q.append(node.left)
        i += 1
        if i < len(values) and values[i] is not None:
            node.right = TreeNode(values[i]); q.append(node.right)
        i += 1
    return root
`

// ---------------------------------------------------------------- trees

export const treeDfs: Topic = {
  id: 'tree-dfs',
  title: 'Depth-first search and recursion',
  summary: 'Most tree problems take a function that returns something useful from each subtree.',
  tagline: 'Ask each subtree, combine at the node',
  hook: { big: '3', small: 'questions solve most tree problems: what does a call return, what is the empty case, how do I combine?' },
  terms: [
    { term: 'Subtree', def: 'A node and everything below it.' },
    { term: 'Height', def: 'Nodes on the longest path from a node down to a leaf.' },
    { term: 'nonlocal', def: 'Lets an inner function update a variable of the outer function.' },
  ],
  minutes: 45,
  difficulty: 'easy',
  prerequisites: ['method'],
  objectives: [
    'Write a recursive function that returns one value per subtree',
    'Track a second answer (like the best path) in an outer variable',
    'Choose pre-, in- or post-order and state O(h) stack space',
  ],
  concepts: ['trees', 'recursion'],
  steps: {
    understand: [
      p('Decide what each call returns for its subtree (height, sum, is it balanced), handle the empty tree, and combine the left and right answers. When you need two things (for example, the best path through a node and the best path going up from it), return one and track the other in an outer variable.'),
      table(['Order', 'Visit', 'Typical use'], [['Pre-order', 'node, left, right', 'copy or serialise a tree'], ['In-order', 'left, node, right', 'BST in sorted order'], ['Post-order', 'left, right, node', 'heights, sizes, deleting']]),
    ],
    logic: [
      ul(['Base case: an empty node returns the neutral answer (0 for height, True for balanced).', 'Recurse into left and right.', 'Combine: 1 + max(l, r) for height, l + r for a path through the node.'], 'The recipe'),
      warn('Recursion depth', 'Python allows about 1,000 nested calls by default. A skewed tree of 10⁵ nodes overflows it: use an explicit stack, or sys.setrecursionlimit carefully.'),
    ],
    java: [
      py('Diameter: return height, track the best path seen', TREE + String.raw`
def diameter(root):
    best = 0
    def height(node):
        nonlocal best
        if not node:
            return 0
        l, r = height(node.left), height(node.right)
        best = max(best, l + r)    # path through this node
        return 1 + max(l, r)       # what the parent needs
    height(root)
    return best

root = build([1, 2, 3, 4, 5])
print(diameter(root), diameter(build([1])))`, '3 0'),
      py('Three traversals', TREE + String.raw`
def pre(n):  return [n.val] + pre(n.left) + pre(n.right) if n else []
def ino(n):  return ino(n.left) + [n.val] + ino(n.right) if n else []
def post(n): return post(n.left) + post(n.right) + [n.val] if n else []

root = build([4, 2, 6, 1, 3])
print(pre(root), ino(root), post(root))`, '[4, 2, 1, 3, 6] [1, 2, 3, 4, 6] [1, 3, 2, 6, 4]'),
    ],
    dryrun: [
      trace(['Node', 'l', 'r', 'best after', 'returns'], [['4', '0', '0', '0', '1'], ['5', '0', '0', '0', '1'], ['2', '1', '1', '2', '2'], ['3', '0', '0', '2', '1'], ['1', '2', '1', '3', '3']], 'diameter of [1, 2, 3, 4, 5] (post-order)'),
      q(choice('td-dry-1', 'Why does height() return 1 + max(l, r) but update best with l + r?', ['A bug', 'The parent can only extend one branch, but a path can pass through this node using both', 'To save time', 'l + r is the height'], 1, 'What you return and what you record are different questions.', 'trees')),
    ],
    complexity: [
      p('Cost: O(n) time, and O(h) space for the call stack, where h is the height (log n if balanced, n if skewed).'),
      table(['Tree shape', 'Height h', 'Stack space'], [['Balanced', '≈ log₂ n', 'O(log n)'], ['Skewed (a line)', 'n', 'O(n)']]),
    ],
    practise: [
      q(output('td-p-1', 'What does this print?', TREE + String.raw`
def depth(n):
    return 0 if not n else 1 + max(depth(n.left), depth(n.right))
print(depth(build([3, 9, 20, None, None, 15, 7])))`, '3', 'The longest root-to-leaf path is 3 → 20 → 15 (or 7).', 'trees')),
      q(choice('td-p-2', 'Max path sum through any nodes: what do you do with a negative child path?', ['Add it anyway', 'Treat it as 0 (drop that branch)', 'Return −∞', 'Stop the recursion'], 1, 'max(0, child gain): a negative branch only lowers the sum.', 'trees')),
    ],
  },
  mistakes: [
    'Forgetting the empty-tree base case.',
    'Returning the value you should be recording (diameter vs height).',
    'Deep recursion on a skewed tree hitting Python’s recursion limit.',
    'Recomputing heights at every node (O(n²) balanced check).',
  ],
  interview: [
    { q: 'How do you check balance in O(n)?', a: 'Return the height, or −1 as soon as a subtree is unbalanced, so each node is visited once.' },
    { q: 'What is the space complexity of recursive DFS?', a: 'O(h) for the call stack: O(log n) balanced, O(n) skewed.' },
  ],
  problems: [
    problem({
      id: 'td-depth', title: 'How deep is the tree?', difficulty: 'easy', concepts: ['trees', 'recursion'],
      statement: 'Return the number of nodes on the longest path from the root down to a leaf (0 for an empty tree).',
      constraints: ['0 ≤ nodes ≤ 10⁴'],
      sig: { name: 'maxDepth', params: [['root', 'TreeNode']], returns: 'int' },
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expect: 3, sample: true }, { args: [[1, null, 2]], expect: 2 },
        { args: [[]], expect: 0 }, { args: [[0]], expect: 1 }, { args: [[1, 2, null, 3, null, 4]], expect: 4 },
      ],
      hints: ['An empty tree has depth 0.', 'Depth = 1 + the deeper of the two subtrees.', 'Or BFS and count levels.'],
      approaches: [{ title: 'Recursive', idea: '1 + max(left, right).', code: String.raw`class Solution:
    def maxDepth(self, root: Optional[TreeNode]) -> int:
        if not root:
            return 0
        return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
    problem({
      id: 'td-diameter', title: 'Longest path between two nodes', difficulty: 'easy', concepts: ['trees', 'recursion'],
      statement: 'Return the number of edges on the longest path between any two nodes of the tree. The path does not have to pass through the root.',
      constraints: ['1 ≤ nodes ≤ 10⁴'],
      sig: { name: 'diameterOfBinaryTree', params: [['root', 'TreeNode']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3, 4, 5]], expect: 3, sample: true }, { args: [[1, 2]], expect: 1 }, { args: [[1]], expect: 0 },
        { args: [[1, 2, null, 3, 4, 5, null, null, 6]], expect: 4, note: 'the longest path avoids the root' }, { args: [[1, 2, 3]], expect: 2 },
      ],
      hints: ['The longest path through a node uses its left height plus its right height.', 'Return heights; record l + r in an outer variable.', 'Use nonlocal (or self.best) to update it.'],
      approaches: [{ title: 'Height + outer best', idea: 'Return height, record l + r.', code: String.raw`class Solution:
    def diameterOfBinaryTree(self, root: Optional[TreeNode]) -> int:
        best = 0

        def height(node):
            nonlocal best
            if not node:
                return 0
            l, r = height(node.left), height(node.right)
            best = max(best, l + r)
            return 1 + max(l, r)

        height(root)
        return best`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
    problem({
      id: 'td-path-sum', title: 'Best path sum', difficulty: 'hard', concepts: ['trees', 'recursion'],
      statement: 'A path is any sequence of connected nodes (each node used at most once, at least one node). Return the largest sum of node values over all paths.',
      constraints: ['1 ≤ nodes ≤ 3·10⁴', '−1000 ≤ val ≤ 1000'],
      sig: { name: 'maxPathSum', params: [['root', 'TreeNode']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3]], expect: 6, sample: true }, { args: [[-10, 9, 20, null, null, 15, 7]], expect: 42 },
        { args: [[-3]], expect: -3 }, { args: [[2, -1]], expect: 2 }, { args: [[-2, -1]], expect: -1 }, { args: [[5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1]], expect: 48 },
      ],
      hints: ['Like the diameter: return one thing, record another.', 'Return the best downward path from a node: val + max(0, left gain, right gain).', 'Record val + max(0, left) + max(0, right) as a path through the node.'],
      approaches: [{ title: 'Gain + outer best', idea: 'Drop negative branches.', code: String.raw`class Solution:
    def maxPathSum(self, root: Optional[TreeNode]) -> int:
        best = root.val

        def gain(node):
            nonlocal best
            if not node:
                return 0
            l = max(0, gain(node.left))
            r = max(0, gain(node.right))
            best = max(best, node.val + l + r)
            return node.val + max(l, r)

        gain(root)
        return best`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('td-a-1', 'Heights and subtree sizes are naturally computed in…', ['pre-order', 'in-order', 'post-order', 'level order'], 2, 'You need both children’s answers before the node’s.', 'trees'),
      choice('td-a-2', 'Recursive DFS on a balanced tree of n nodes uses how much stack?', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 1, 'Stack depth = height ≈ log n.', 'trees'),
      output('td-a-3', 'What does this print?', TREE + String.raw`
def count(n):
    return 0 if not n else 1 + count(n.left) + count(n.right)
print(count(build([1, 2, 3, None, 4])))`, '4', 'Nodes 1, 2, 3 and 4.', 'trees'),
      choice('td-a-4', 'nonlocal is used in the diameter solution to…', ['import a module', 'update best from inside the nested function', 'make recursion faster', 'declare a global'], 1, 'The inner function assigns to the outer variable.', 'recursion'),
    ],
    problems: ['td-diameter'],
  },
  takeaways: [
    'Decide what each call returns; handle the empty node.',
    'Return one answer, record the other in an outer variable.',
    'O(n) time, O(h) stack.',
  ],
  sources: [{ title: 'VisuAlgo: binary trees and BST', url: 'https://visualgo.net/en/bst', note: 'Animations of sorting, trees, graphs and more' }],
  morePractice: [
    lc('maximum-depth-of-binary-tree', 'Maximum Depth of Binary Tree', 'Easy'),
    lc('invert-binary-tree', 'Invert Binary Tree', 'Easy'),
    lc('same-tree', 'Same Tree', 'Easy'),
    lc('diameter-of-binary-tree', 'Diameter of Binary Tree', 'Easy'),
    lc('balanced-binary-tree', 'Balanced Binary Tree', 'Easy', 'Return −1 for unbalanced to stop early.'),
    lc('subtree-of-another-tree', 'Subtree of Another Tree', 'Easy'),
    lc('binary-tree-maximum-path-sum', 'Binary Tree Maximum Path Sum', 'Hard', 'Drop negative branches with max(0, …).'),
  ],
}

export const treeBfs: Topic = {
  id: 'tree-bfs',
  title: 'Breadth-first search by level',
  summary: 'Process a tree one level at a time with a queue.',
  tagline: 'Freeze the level size, then drain it',
  hook: { big: 'len(q)', small: 'taken before the inner loop is the one line that makes level-by-level work.' },
  terms: [
    { term: 'BFS', def: 'Visit nodes in order of distance from the root, using a queue.' },
    { term: 'deque', def: 'collections.deque: O(1) append and popleft.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['tree-dfs'],
  objectives: [
    'Write level-order traversal with a deque',
    'Adapt it for right side view, zigzag and level averages',
    'Carry state down a DFS when a level view is not needed',
  ],
  concepts: ['trees', 'bfs'],
  steps: {
    understand: [
      p('Fixing the level size with len(q) before the inner loop is the key line. Right side view, zigzag order and level averages are all small edits to this template.'),
      ul(['"Level by level", "each row", "right side view"', 'Shortest number of steps from the root', 'Anything about depth where you want to stop early'], 'Spot it when'),
    ],
    logic: [
      ul(['Start with the root in a deque.', 'While the queue is not empty: n = len(q), pop exactly n nodes, push their children.', 'Those n nodes are one level.'], 'The template'),
      tip('DFS with carried state', 'Some "per node" questions are easier as DFS that carries information down: "good nodes" (no larger value on the path from the root) passes the maximum so far to each child.'),
    ],
    java: [
      py('Level order', TREE + String.raw`
def level_order(root):
    if not root:
        return []
    out, q = [], deque([root])
    while q:
        level = []
        for _ in range(len(q)):    # exactly this level
            node = q.popleft()
            level.append(node.val)
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
        out.append(level)
    return out

print(level_order(build([3, 9, 20, None, None, 15, 7])))`, '[[3], [9, 20], [15, 7]]'),
      py('Right side view: the last node of each level', TREE + String.raw`
def right_view(root):
    out, q = [], deque([root] if root else [])
    while q:
        n = len(q)
        for i in range(n):
            node = q.popleft()
            if i == n - 1:
                out.append(node.val)
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
    return out

print(right_view(build([1, 2, 3, None, 5, None, 4])), right_view(build([1, 2])))`, '[1, 3, 4] [1, 2]'),
    ],
    dryrun: [
      trace(['Queue before', 'len(q)', 'Level', 'Queue after'], [['[3]', '1', '[3]', '[9, 20]'], ['[9, 20]', '2', '[9, 20]', '[15, 7]'], ['[15, 7]', '2', '[15, 7]', '[]']], 'level_order([3, 9, 20, None, None, 15, 7])'),
      q(choice('tb-dry-1', 'What goes wrong if you loop while q without fixing len(q) first?', ['Nothing', 'Children get mixed into the current level', 'It becomes DFS', 'It crashes'], 1, 'New children are appended during the loop; without a fixed count you cannot tell levels apart.', 'bfs')),
    ],
    complexity: [
      table(['Traversal', 'Time', 'Extra space'], [['BFS', 'O(n)', 'O(w): the widest level, up to n/2'], ['DFS', 'O(n)', 'O(h): the height']]),
      warn('list.pop(0)', 'Using a list as a queue makes each pop O(n). Always use collections.deque.'),
    ],
    practise: [
      q(output('tb-p-1', 'What does this print?', TREE + String.raw`
q, sums = deque([build([1, 2, 3, 4])]), []
while q:
    s = 0
    for _ in range(len(q)):
        n = q.popleft()
        s += n.val
        if n.left: q.append(n.left)
        if n.right: q.append(n.right)
    sums.append(s)
print(sums)`, '[1, 5, 4]', 'Level sums: 1; 2 + 3; 4.', 'bfs')),
      q(choice('tb-p-2', 'Zigzag level order is the template plus…', ['a stack instead of a queue', 'reversing every other level', 'sorting each level', 'DFS'], 1, 'Collect each level, reverse the odd ones.', 'bfs')),
    ],
  },
  mistakes: [
    'Using a list with pop(0) as the queue.',
    'Not fixing the level size before the inner loop.',
    'Pushing None children.',
    'Choosing BFS when a simple DFS with carried state would do.',
  ],
  interview: [
    { q: 'BFS or DFS for a tree?', a: 'BFS for level questions and shortest steps; DFS for subtree answers. BFS space is the width, DFS the height.' },
    { q: 'How would you get level averages?', a: 'Sum each level in the inner loop and divide by its fixed size.' },
  ],
  problems: [
    problem({
      id: 'tb-levels', title: 'Level by level', difficulty: 'medium', concepts: ['trees', 'bfs'],
      statement: 'Return the values of the tree level by level, left to right, as a list of lists.',
      constraints: ['0 ≤ nodes ≤ 2000'],
      sig: { name: 'levelOrder', params: [['root', 'TreeNode']], returns: 'List<List<Integer>>' },
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expect: [[3], [9, 20], [15, 7]], sample: true }, { args: [[1]], expect: [[1]] },
        { args: [[]], expect: [] }, { args: [[1, 2, 3, 4, 5, 6, 7]], expect: [[1], [2, 3], [4, 5, 6, 7]] }, { args: [[1, null, 2, null, 3]], expect: [[1], [2], [3]] },
      ],
      hints: ['A deque starting with the root.', 'Each round: n = len(q); pop n nodes into one level.', 'Push children as you pop.'],
      approaches: [{ title: 'BFS with level size', idea: 'Freeze len(q) per level.', code: String.raw`class Solution:
    def levelOrder(self, root: Optional[TreeNode]) -> List[List[int]]:
        if not root:
            return []
        out, q = [], deque([root])
        while q:
            level = []
            for _ in range(len(q)):
                node = q.popleft()
                level.append(node.val)
                if node.left:
                    q.append(node.left)
                if node.right:
                    q.append(node.right)
            out.append(level)
        return out`, time: 'O(n)', space: 'O(w)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'tb-right-view', title: 'What you see from the right', difficulty: 'medium', concepts: ['trees', 'bfs'],
      statement: 'Standing to the right of the tree, list the values you can see from top to bottom (the last node of each level).',
      constraints: ['0 ≤ nodes ≤ 100'],
      sig: { name: 'rightSideView', params: [['root', 'TreeNode']], returns: 'List<Integer>' },
      tests: [
        { args: [[1, 2, 3, null, 5, null, 4]], expect: [1, 3, 4], sample: true }, { args: [[1, null, 3]], expect: [1, 3] },
        { args: [[]], expect: [] }, { args: [[1, 2]], expect: [1, 2], note: 'a left node is visible when nothing is to its right' }, { args: [[1, 2, 3, 4]], expect: [1, 3, 4] },
      ],
      hints: ['Level order.', 'Keep the last node popped in each level.', 'Or DFS right-first, recording the first node at each new depth.'],
      approaches: [{ title: 'Last of each level', idea: 'BFS, record i == n − 1.', code: String.raw`class Solution:
    def rightSideView(self, root: Optional[TreeNode]) -> List[int]:
        out = []
        q = deque([root] if root else [])
        while q:
            n = len(q)
            for i in range(n):
                node = q.popleft()
                if i == n - 1:
                    out.append(node.val)
                if node.left:
                    q.append(node.left)
                if node.right:
                    q.append(node.right)
        return out`, time: 'O(n)', space: 'O(w)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'tb-good-nodes', title: 'Nodes nobody above beats', difficulty: 'medium', concepts: ['trees', 'recursion'],
      statement: 'A node is good if no node on the path from the root to it has a larger value. Return how many good nodes the tree has.',
      constraints: ['1 ≤ nodes ≤ 10⁵ (the tests are smaller)', '−10⁴ ≤ val ≤ 10⁴'],
      sig: { name: 'goodNodes', params: [['root', 'TreeNode']], returns: 'int' },
      tests: [
        { args: [[3, 1, 4, 3, null, 1, 5]], expect: 4, sample: true }, { args: [[3, 3, null, 4, 2]], expect: 3 },
        { args: [[1]], expect: 1 }, { args: [[2, 1, 1]], expect: 1 }, { args: [[-1, -2, 0]], expect: 2 },
      ],
      hints: ['Carry the largest value seen on the path so far.', 'A node is good if its value ≥ that maximum.', 'Pass max(best, node.val) to the children; use a stack to avoid deep recursion.'],
      approaches: [{ title: 'DFS carrying the max', idea: 'Iterative stack of (node, max so far).', code: String.raw`class Solution:
    def goodNodes(self, root: Optional[TreeNode]) -> int:
        count = 0
        stack = [(root, root.val)]
        while stack:
            node, best = stack.pop()
            if node.val >= best:
                count += 1
            best = max(best, node.val)
            if node.left:
                stack.append((node.left, best))
            if node.right:
                stack.append((node.right, best))
        return count`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tb-a-1', 'BFS on a tree uses which structure?', ['A stack', 'A queue (deque)', 'A heap', 'A set'], 1, 'First in, first out keeps levels in order.', 'bfs'),
      choice('tb-a-2', 'Extra space of BFS is proportional to…', ['the height', 'the widest level', 'log n always', '1'], 1, 'The queue holds at most one or two levels.', 'bfs'),
      output('tb-a-3', 'What does this print?', String.raw`from collections import deque
q = deque([1, 2])
q.append(3)
print(q.popleft(), list(q))`, '1 [2, 3]', 'popleft takes from the front.', 'bfs'),
      choice('tb-a-4', 'Right side view takes which node of each level?', ['The first', 'The last', 'The largest', 'The middle'], 1, 'Left to right order; the last is the rightmost.', 'bfs'),
    ],
    problems: ['tb-levels'],
  },
  takeaways: [
    'deque + len(q) per level.',
    'Right view, zigzag, averages: small edits.',
    'Carry state down a DFS for path questions.',
  ],
  sources: [{ title: 'Python docs: collections.deque', url: 'https://docs.python.org/3/library/collections.html#collections.deque' }],
  morePractice: [
    lc('binary-tree-level-order-traversal', 'Binary Tree Level Order Traversal', 'Medium'),
    lc('binary-tree-right-side-view', 'Binary Tree Right Side View', 'Medium', 'Last node of each level.'),
    lc('count-good-nodes-in-binary-tree', 'Count Good Nodes in Binary Tree', 'Medium', 'DFS carrying the max so far.'),
  ],
}

export const bst: Topic = {
  id: 'bst',
  title: 'Binary search trees',
  summary: 'Left < node < right, so in-order traversal is sorted and you can search in O(h).',
  tagline: 'Every node splits the values',
  hook: { big: 'O(h)', small: 'to search, insert or find a common ancestor: one path from the root.' },
  terms: [
    { term: 'BST property', def: 'Every value in the left subtree < node < every value in the right subtree.' },
    { term: 'LCA', def: 'Lowest common ancestor: the deepest node that has both targets below it (or is one).' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['tree-dfs', 'bs-boundaries'],
  objectives: [
    'Validate a BST with an allowed range',
    'Use in-order traversal for sorted order and the k-th smallest',
    'Find the lowest common ancestor in O(h)',
  ],
  concepts: ['bst', 'trees'],
  steps: {
    understand: [
      p('Validate a BST by passing down an allowed range (low, high), not by comparing a node only with its children. The k-th smallest is the k-th node of an in-order walk. In a BST, the lowest common ancestor is the first node whose value lies between the two targets.'),
      ul(['"Sorted order" of tree values', 'Search, insert, floor/ceiling in a tree', 'Ancestors of two values'], 'Spot it when'),
    ],
    logic: [
      warn('Children are not enough', 'Checking only node.left.val < node.val < node.right.val accepts [5, 1, 6, null, null, 3, 7]: 3 is in 5’s right subtree but smaller than 5. Pass the allowed range down.'),
      table(['Task', 'How'], [['Search', 'Go left if smaller, right if bigger'], ['k-th smallest', 'In-order walk; stop at the k-th node'], ['LCA of p and q', 'Both smaller: go left; both bigger: go right; else this node'], ['Build from pre-order + in-order', 'Pre-order gives the root; in-order splits left and right']]),
    ],
    java: [
      py('Validate with a range', TREE + String.raw`
def is_valid_bst(node, low=float('-inf'), high=float('inf')):
    if not node:
        return True
    if not (low < node.val < high):
        return False
    return (is_valid_bst(node.left, low, node.val) and
            is_valid_bst(node.right, node.val, high))

print(is_valid_bst(build([2, 1, 3])), is_valid_bst(build([5, 1, 6, None, None, 3, 7])))`, 'True False'),
      py('k-th smallest with an iterative in-order walk', TREE + String.raw`
def kth_smallest(root, k):
    stack, node = [], root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        k -= 1
        if k == 0:
            return node.val
        node = node.right

root = build([5, 3, 6, 2, 4, None, None, 1])
print(kth_smallest(root, 1), kth_smallest(root, 3), kth_smallest(root, 6))`, '1 3 6'),
    ],
    dryrun: [
      trace(['Node', 'Allowed range', 'OK?'], [['5', '(−∞, ∞)', 'yes'], ['1', '(−∞, 5)', 'yes'], ['6', '(5, ∞)', 'yes'], ['3', '(5, 6)', 'no: 3 < 5']], 'is_valid_bst([5, 1, 6, None, None, 3, 7])'),
      q(choice('bst-dry-1', 'In a BST, p = 2 and q = 8, and the root is 6. The LCA is…', ['2', '8', '6', 'unknown'], 2, '2 < 6 < 8: the paths split at the root.', 'bst')),
    ],
    complexity: [
      table(['Operation', 'Balanced', 'Skewed'], [['Search / insert', 'O(log n)', 'O(n)'], ['In-order walk', 'O(n)', 'O(n)'], ['k-th smallest', 'O(h + k)', 'O(n)'], ['LCA', 'O(log n)', 'O(n)']]),
      tip('In Python', 'There is no built-in balanced BST. For sorted-set needs, a sorted list with bisect (O(n) insert) or a heap often does; the third-party sortedcontainers library is common outside interviews.'),
    ],
    practise: [
      q(output('bst-p-1', 'What does this print?', TREE + String.raw`
def ino(n): return ino(n.left) + [n.val] + ino(n.right) if n else []
print(ino(build([8, 3, 10, 1, 6, None, 14])))`, '[1, 3, 6, 8, 10, 14]', 'In-order of a BST is sorted.', 'bst')),
      q(choice('bst-p-2', 'Why compare with strict < in the validity check?', ['Speed', 'A BST here holds distinct values; equal values would break left < node < right', 'Python needs it', 'To allow duplicates'], 1, 'The usual definition forbids duplicates (or places them consistently on one side).', 'bst')),
    ],
  },
  mistakes: [
    'Validating with children only, not a range.',
    'Recursive in-order on deep trees (recursion limit).',
    'Forgetting LCA can be one of the two nodes.',
    'Assuming O(log n) without balance.',
  ],
  interview: [
    { q: 'How would you find the k-th smallest repeatedly as the tree changes?', a: 'Store subtree sizes in each node; then each query is O(h) by choosing left or right by size.' },
    { q: 'LCA in a general binary tree (not a BST)?', a: 'Recurse: if both sides return a node, the current node is the LCA; otherwise pass up whichever side found something.' },
  ],
  problems: [
    problem({
      id: 'bst-valid', title: 'Is it a search tree?', difficulty: 'medium', concepts: ['bst'],
      statement: 'Return True if the tree is a valid binary search tree: for every node, all values in its left subtree are smaller and all in its right subtree are larger.',
      constraints: ['1 ≤ nodes ≤ 10⁴', '−2³¹ ≤ val < 2³¹'],
      sig: { name: 'isValidBST', params: [['root', 'TreeNode']], returns: 'boolean' },
      tests: [
        { args: [[2, 1, 3]], expect: true, sample: true }, { args: [[5, 1, 4, null, null, 3, 6]], expect: false },
        { args: [[5, 1, 6, null, null, 3, 7]], expect: false, note: 'children look fine, the range does not' }, { args: [[1]], expect: true },
        { args: [[2, 2, 2]], expect: false }, { args: [[10, 5, 15, 2, 7, 12, 20]], expect: true },
      ],
      hints: ['Comparing a node with its children is not enough.', 'Pass down (low, high): the allowed open range.', 'Left child gets (low, node.val), right child gets (node.val, high).'],
      approaches: [{ title: 'Range check', idea: 'Every node within its allowed range.', code: String.raw`class Solution:
    def isValidBST(self, root: Optional[TreeNode]) -> bool:
        stack = [(root, float("-inf"), float("inf"))]
        while stack:
            node, low, high = stack.pop()
            if not node:
                continue
            if not (low < node.val < high):
                return False
            stack.append((node.left, low, node.val))
            stack.append((node.right, node.val, high))
        return True`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
    problem({
      id: 'bst-kth', title: 'k-th smallest in a search tree', difficulty: 'medium', concepts: ['bst'],
      statement: 'Return the k-th smallest value (1-indexed) in a binary search tree.',
      constraints: ['1 ≤ k ≤ nodes ≤ 10⁴'],
      sig: { name: 'kthSmallest', params: [['root', 'TreeNode'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 1, 4, null, 2], 1], expect: 1, sample: true }, { args: [[5, 3, 6, 2, 4, null, null, 1], 3], expect: 3 },
        { args: [[1], 1], expect: 1 }, { args: [[2, 1, 3], 3], expect: 3 }, { args: [[5, 3, 6, 2, 4, null, null, 1], 6], expect: 6 },
      ],
      hints: ['In-order visits values in sorted order.', 'Walk in-order with a stack, counting nodes.', 'Stop at the k-th.'],
      approaches: [{ title: 'Iterative in-order', idea: 'Stop at the k-th popped node.', code: String.raw`class Solution:
    def kthSmallest(self, root: Optional[TreeNode], k: int) -> int:
        stack, node = [], root
        while stack or node:
            while node:
                stack.append(node)
                node = node.left
            node = stack.pop()
            k -= 1
            if k == 0:
                return node.val
            node = node.right
        return -1`, time: 'O(h + k)', space: 'O(h)' }],
      expected: { time: 'O(h + k)', space: 'O(h)' },
    }),
    problem({
      id: 'bst-lca', title: 'Where two paths split', difficulty: 'medium', concepts: ['bst'],
      statement: 'Given a binary search tree and two values p and q that are both in it, return the value of their lowest common ancestor (a node counts as its own ancestor).',
      constraints: ['2 ≤ nodes ≤ 10⁵', 'distinct values; p ≠ q, both present'],
      sig: { name: 'lowestCommonAncestor', params: [['root', 'TreeNode'], ['p', 'int'], ['q', 'int']], returns: 'int' },
      tests: [
        { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 8], expect: 6, sample: true }, { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 4], expect: 2 },
        { args: [[2, 1], 2, 1], expect: 2 }, { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 3, 5], expect: 4 }, { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 7, 9], expect: 8 },
      ],
      hints: ['Start at the root.', 'Both smaller than the node: go left. Both bigger: go right.', 'Otherwise the paths split here: this is the LCA.'],
      approaches: [{ title: 'Walk down', idea: 'Follow both values until they split.', code: String.raw`class Solution:
    def lowestCommonAncestor(self, root: Optional[TreeNode], p: int, q: int) -> int:
        node = root
        while node:
            if p < node.val and q < node.val:
                node = node.left
            elif p > node.val and q > node.val:
                node = node.right
            else:
                return node.val
        return -1`, time: 'O(h)', space: 'O(1)' }],
      expected: { time: 'O(h)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bst-a-1', 'In-order traversal of a BST gives…', ['level order', 'sorted order', 'reverse order', 'random order'], 1, 'Left, node, right visits smaller values first.', 'bst'),
      choice('bst-a-2', 'Search in a skewed BST (a straight line) costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 2, 'Height n means one comparison per node.', 'bst'),
      output('bst-a-3', 'What does this print?', TREE + String.raw`
def search(n, x):
    steps = 0
    while n and n.val != x:
        n = n.left if x < n.val else n.right
        steps += 1
    return steps
print(search(build([8, 3, 10, 1, 6, None, 14]), 6))`, '2', '8 → 3 → 6: two moves.', 'bst'),
      choice('bst-a-4', 'Validating a BST correctly requires…', ['comparing each node with its children', 'passing an allowed range down the tree', 'sorting the values', 'a heap'], 1, 'Deep descendants must respect every ancestor.', 'bst'),
    ],
    problems: ['bst-valid'],
  },
  takeaways: [
    'Validate with ranges, not just children.',
    'In-order is sorted: k-th smallest is the k-th visited.',
    'LCA in a BST: the first node between p and q.',
  ],
  sources: [{ title: 'VisuAlgo: binary search tree', url: 'https://visualgo.net/en/bst' }],
  morePractice: [
    lc('lowest-common-ancestor-of-a-binary-search-tree', 'Lowest Common Ancestor of a Binary Search Tree', 'Medium'),
    lc('validate-binary-search-tree', 'Validate Binary Search Tree', 'Medium'),
    lc('kth-smallest-element-in-a-bst', 'Kth Smallest Element in a BST', 'Medium'),
    lc('construct-binary-tree-from-preorder-and-inorder-traversal', 'Construct Binary Tree from Preorder and Inorder Traversal', 'Medium', 'Pre-order gives the root; in-order splits left and right.'),
    lc('serialize-and-deserialize-binary-tree', 'Serialize and Deserialize Binary Tree', 'Hard', 'Pre-order with null markers.'),
  ],
}

// ---------------------------------------------------------------- tries and heaps

export const tries: Topic = {
  id: 'tries',
  title: 'Tries (prefix trees)',
  summary: 'Store words character by character so prefix lookups cost O(length of word).',
  tagline: 'Shared prefixes, shared paths',
  hook: { big: 'O(L)', small: 'to insert, look up or check a prefix of length L, however many words are stored.' },
  terms: [
    { term: 'Trie', def: 'A tree where each edge is a character and each path from the root spells a prefix.' },
    { term: 'End marker', def: 'A flag on a node meaning a whole word ends here.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['hashing', 'tree-dfs'],
  objectives: [
    'Build a trie with nested dicts',
    'Answer word and prefix queries in O(length)',
    'Search many words at once with a trie plus DFS',
  ],
  concepts: ['trie'],
  steps: {
    understand: [
      p('Use a trie for autocomplete, word games and "search many words at once". Word Search II puts every word in a trie and does a single DFS over the board, instead of one search per word.'),
      ul(['"Starts with", autocomplete, prefix counts', 'Many words searched in the same text or board', 'Wildcards like "b.d"'], 'Spot it when'),
    ],
    logic: [
      ul(['Each node is a dict: character → child node.', 'Insert: walk and create nodes; mark the last with "$".', 'Search: walk; the word exists if the last node has "$".', 'Prefix: walk; it exists if you never fell off.', 'Wildcard ".": try every child (a DFS).'], 'Operations'),
    ],
    java: [
      py('A trie with nested dicts', String.raw`class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node['$'] = True           # end of a word

    def search(self, word):
        node = self.root
        for ch in word:
            if ch not in node:
                return False
            node = node[ch]
        return '$' in node

    def starts_with(self, prefix):
        node = self.root
        for ch in prefix:
            if ch not in node:
                return False
            node = node[ch]
        return True

t = Trie()
for w in ["apple", "app", "bat"]:
    t.insert(w)
print(t.search("app"), t.search("ap"), t.starts_with("ap"), t.starts_with("c"))`, 'True False True False'),
      key('Many words, one search', 'Searching each of k words separately in a board costs k separate DFS runs. Put all words in a trie and run one DFS that follows the trie as it walks the board: branches with no matching prefix are cut immediately.'),
    ],
    dryrun: [
      trace(['Insert', 'Path walked', 'New nodes'], [['"app"', 'a → p → p', '3, then $'], ['"apple"', 'a → p → p → l → e', '2 (l, e), then $'], ['"bat"', 'b → a → t', '3, then $']], 'Shared prefixes share nodes'),
      q(choice('tr-dry-1', 'After inserting only "apple", search("app") returns…', ['True', 'False', 'an error', 'None'], 1, 'The path exists, but no end marker sits on the second p.', 'trie')),
    ],
    complexity: [
      table(['Operation', 'Time', 'Space'], [['Insert word of length L', 'O(L)', 'O(L) new nodes at most'], ['Search / prefix', 'O(L)', 'O(1)'], ['Wildcard search', 'up to O(26^dots · L)', 'O(L) stack']]),
      p('Total space is O(total characters inserted), less when words share prefixes.'),
    ],
    practise: [
      q(output('tr-p-1', 'What does this print?', String.raw`root = {}
for w in ["to", "tea", "ted"]:
    node = root
    for ch in w:
        node = node.setdefault(ch, {})
    node["$"] = True
print(sorted(root["t"].keys()), sorted(root["t"]["e"].keys()))`, "['e', 'o'] ['a', 'd']", 'After "t": children e and o. After "te": a and d.', 'trie')),
      q(choice('tr-p-2', 'Why does Word Search II use a trie?', ['To sort the words', 'To search all words in one board DFS, cutting dead prefixes early', 'To save memory only', 'Tries are required for grids'], 1, 'One traversal serves every word.', 'trie')),
    ],
  },
  mistakes: [
    'Forgetting the end-of-word marker (prefix ≠ word).',
    'Re-running a DFS per word instead of one DFS with a trie.',
    'Not pruning found words in Word Search II (duplicates in the output).',
    'Using a list of 26 children in Python when a dict is simpler.',
  ],
  interview: [
    { q: 'Trie or hash set of words?', a: 'A set answers "is this a word" in O(L) too, but not "does any word start with this" without scanning. Tries answer prefix questions directly.' },
    { q: 'How do you support "." wildcards?', a: 'At a ".", recurse into every child; otherwise follow the one matching child.' },
  ],
  problems: [
    problem({
      id: 'tr-trie', title: 'A prefix tree', difficulty: 'medium', concepts: ['trie', 'design'],
      statement: [
        p('Simulate a trie. ops contains "insert w", "search w" (is w a stored word?) and "prefix p" (does any stored word start with p?). Return the answers to every search and prefix, in order.'),
      ],
      constraints: ['1 ≤ len(ops) ≤ 3·10⁴', 'lowercase words of length 1–2000'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'boolean[]' },
      tests: [
        { args: [['insert apple', 'search apple', 'search app', 'prefix app', 'insert app', 'search app']], expect: [true, false, true, true], sample: true },
        { args: [['search a']], expect: [false] }, { args: [['insert a', 'prefix a', 'search a']], expect: [true, true] },
        { args: [['insert abc', 'prefix abcd', 'prefix ab']], expect: [false, true] },
        { args: [['insert car', 'insert cat', 'search ca', 'prefix ca', 'search cat']], expect: [false, true, true] },
      ],
      hints: ['Nested dicts: each node maps a character to a child.', 'Mark the end of each word with a key like "$".', 'search needs the marker; prefix only needs the path.'],
      approaches: [{ title: 'Nested dicts', idea: 'Walk the characters; "$" marks a word end.', code: String.raw`class Solution:
    def run(self, ops: List[str]) -> List[bool]:
        root = {}
        out = []
        for op in ops:
            kind, word = op.split()
            node = root
            if kind == "insert":
                for ch in word:
                    node = node.setdefault(ch, {})
                node["$"] = True
                continue
            found = True
            for ch in word:
                if ch not in node:
                    found = False
                    break
                node = node[ch]
            out.append(found and (kind == "prefix" or "$" in node))
        return out`, time: 'O(L) per op', space: 'O(total chars)' }],
      expected: { time: 'O(L) per op', space: 'O(total chars)' },
    }),
    problem({
      id: 'tr-wildcard', title: 'Words with wildcards', difficulty: 'medium', concepts: ['trie', 'backtracking'],
      statement: [
        p('ops contains "add w" and "find w". In find, a "." matches any one letter. Return True or False for every find, in order.'),
      ],
      constraints: ['1 ≤ len(ops) ≤ 10⁴', 'words of length ≤ 25; at most 2 dots per find'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'boolean[]' },
      tests: [
        { args: [['add bad', 'add dad', 'add mad', 'find pad', 'find bad', 'find .ad', 'find b..']], expect: [false, true, true, true], sample: true },
        { args: [['find a']], expect: [false] }, { args: [['add a', 'find .', 'find ..']], expect: [true, false] },
        { args: [['add ab', 'find a', 'find a.']], expect: [false, true] }, { args: [['add xyz', 'find x.z', 'find ..y']], expect: [true, false] },
      ],
      hints: ['A trie for the words.', 'For a letter, follow its child; for ".", try every child.', 'At the end of the pattern, check the end marker.'],
      approaches: [{ title: 'Trie + DFS on dots', idea: 'Branch only at wildcards.', code: String.raw`class Solution:
    def run(self, ops: List[str]) -> List[bool]:
        root = {}

        def find(node, word, i):
            if i == len(word):
                return "$" in node
            ch = word[i]
            if ch == ".":
                return any(find(child, word, i + 1) for key, child in node.items() if key != "$")
            return ch in node and find(node[ch], word, i + 1)

        out = []
        for op in ops:
            kind, word = op.split()
            if kind == "add":
                node = root
                for ch in word:
                    node = node.setdefault(ch, {})
                node["$"] = True
            else:
                out.append(find(root, word, 0))
        return out`, time: 'O(L) without dots', space: 'O(total chars)' }],
      expected: { time: 'O(L)', space: 'O(total chars)' },
    }),
    problem({
      id: 'tr-word-search', title: 'Find every word on the board', difficulty: 'hard', concepts: ['trie', 'backtracking'],
      statement: 'board is a grid of letters. A word can be traced through horizontally or vertically adjacent cells, each cell used at most once per word. Return every word from words that appears on the board, in any order.',
      constraints: ['1 ≤ rows, cols ≤ 12', '1 ≤ len(words) ≤ 3·10⁴ (the tests are smaller)', 'distinct lowercase words of length ≤ 10'],
      sig: { name: 'findWords', params: [['board', 'char[][]'], ['words', 'String[]']], returns: 'List<String>' },
      compare: 'unordered',
      tests: [
        { args: [[['o', 'a', 'a', 'n'], ['e', 't', 'a', 'e'], ['i', 'h', 'k', 'r'], ['i', 'f', 'l', 'v']], ['oath', 'pea', 'eat', 'rain']], expect: ['eat', 'oath'], sample: true },
        { args: [[['a', 'b'], ['c', 'd']], ['abcb']], expect: [] }, { args: [[['a']], ['a', 'b']], expect: ['a'] },
        { args: [[['a', 'b'], ['c', 'd']], ['ab', 'abdc', 'acdb', 'ad']], expect: ['ab', 'abdc', 'acdb'] },
        { args: [[['a', 'a']], ['aaa', 'aa']], expect: ['aa'], note: 'each cell once per word' },
      ],
      hints: ['One DFS per word is too slow with many words.', 'Put all words in a trie; DFS from each cell following trie children.', 'Mark cells as visited during a path; store the word at its end node and remove it once found.'],
      approaches: [{ title: 'Trie + board DFS', idea: 'Walk the board and the trie together.', code: String.raw`class Solution:
    def findWords(self, board: List[List[str]], words: List[str]) -> List[str]:
        root = {}
        for w in words:
            node = root
            for ch in w:
                node = node.setdefault(ch, {})
            node["$"] = w
        rows, cols = len(board), len(board[0])
        found = []

        def dfs(r, c, node):
            ch = board[r][c]
            nxt = node.get(ch)
            if nxt is None:
                return
            if "$" in nxt:
                found.append(nxt.pop("$"))
            board[r][c] = "#"
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and board[nr][nc] != "#":
                    dfs(nr, nc, nxt)
            board[r][c] = ch
            if not nxt:
                node.pop(ch)

        for r in range(rows):
            for c in range(cols):
                dfs(r, c, root)
        return found`, time: 'O(cells · 4 · 3^(L−1)) worst case', space: 'O(total chars)', tradeoff: 'Pruning emptied trie branches keeps it fast in practice.' }],
      expected: { time: 'O(cells · 3^L)', space: 'O(total chars)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tr-a-1', 'Looking up a prefix of length L in a trie costs…', ['O(number of words)', 'O(L)', 'O(log n)', 'O(L²)'], 1, 'One step per character.', 'trie'),
      choice('tr-a-2', 'The end-of-word marker distinguishes…', ['words from prefixes', 'vowels from consonants', 'long words', 'duplicates'], 0, '"app" may be a prefix of "apple" without being a word.', 'trie'),
      output('tr-a-3', 'What does this print?', String.raw`root = {}
for w in ["a", "ab"]:
    n = root
    for ch in w:
        n = n.setdefault(ch, {})
    n["$"] = True
print("$" in root["a"], "$" in root["a"]["b"], len(root))`, 'True True 1', 'Both words end at their last node; the root has one child, "a".', 'trie'),
      choice('tr-a-4', 'A "." wildcard makes search…', ['impossible', 'branch into every child at that position', 'skip the character entirely', 'O(1)'], 1, 'It is a DFS over the possible letters.', 'trie'),
    ],
    problems: ['tr-trie'],
  },
  takeaways: [
    'Nested dicts + an end marker.',
    'O(L) per word or prefix, independent of the number of words.',
    'Many words in a grid: one DFS guided by a trie.',
  ],
  sources: [{ title: 'Fredkin, Trie Memory (Communications of the ACM, 1960)' }],
  morePractice: [
    lc('implement-trie-prefix-tree', 'Implement Trie (Prefix Tree)', 'Medium'),
    lc('design-add-and-search-words-data-structure', 'Design Add and Search Words Data Structure', 'Medium', 'DFS over all children on ".".'),
    lc('word-search-ii', 'Word Search II', 'Hard', 'Trie of words + board DFS; prune found words.'),
  ],
}

export const heaps: Topic = {
  id: 'heaps',
  title: 'Heaps: top-k and two heaps',
  summary: 'A heap gives the min (or max) in O(1) and inserts or removes in O(log n).',
  tagline: 'Always know the smallest',
  hook: { big: 'O(n log k)', small: 'for the k largest of n items with a heap of size k, cheaper than sorting when k is small.' },
  terms: [
    { term: 'heapq', def: 'Python’s binary min-heap on a list: heap[0] is the smallest.' },
    { term: 'Max-heap in Python', def: 'Push −x and negate when popping.' },
    { term: 'Two heaps', def: 'A max-heap of the lower half and a min-heap of the upper half.' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['big-o'],
  objectives: [
    'Use heapq for min-heaps and negation for max-heaps',
    'Keep the k largest with a size-k min-heap',
    'Maintain a running median with two heaps',
  ],
  concepts: ['heap'],
  steps: {
    understand: [
      p('Python’s heapq is a min-heap; push negated values for a max-heap. For the k largest items, keep a min-heap of size k and pop whenever it grows past k. That is O(n log k), better than sorting when k is small.'),
      ul(['"k largest / smallest / closest / most frequent"', 'Repeatedly take the best remaining item (scheduling, merging k lists)', 'A running median'], 'Spot it when'),
    ],
    logic: [
      key('Two heaps', 'For a running median, keep a max-heap of the lower half and a min-heap of the upper half, with sizes differing by at most one. The median is at the tops.'),
      table(['heapq call', 'Does', 'Cost'], [['heappush(h, x)', 'Insert', 'O(log n)'], ['heappop(h)', 'Remove the smallest', 'O(log n)'], ['h[0]', 'Peek at the smallest', 'O(1)'], ['heapify(list)', 'Make a heap in place', 'O(n)'], ['nlargest(k, it)', 'The k largest', 'O(n log k)']]),
    ],
    java: [
      py('k-th largest with a size-k min-heap', String.raw`import heapq

def kth_largest(nums, k):
    heap = []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)    # drop the smallest
    return heap[0]

print(kth_largest([3, 2, 1, 5, 6, 4], 2), kth_largest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4))
print(heapq.nlargest(3, [5, 1, 9, 7, 3]))`, '5 4\n[9, 7, 5]'),
      py('Running median with two heaps', String.raw`import heapq

lo, hi = [], []                    # lo: max-heap (negated), hi: min-heap
def add(x):
    heapq.heappush(lo, -x)
    heapq.heappush(hi, -heapq.heappop(lo))   # move lo's max to hi
    if len(hi) > len(lo):
        heapq.heappush(lo, -heapq.heappop(hi))

def median():
    return -lo[0] if len(lo) > len(hi) else (-lo[0] + hi[0]) / 2

for x in (5, 15, 1, 3):
    add(x)
    print(median())`, '5\n10.0\n5\n4.0'),
    ],
    dryrun: [
      trace(['x', 'heap (size ≤ 2) after', 'Top = 2nd largest so far'], [['3', '[3]', '–'], ['2', '[2, 3]', '2'], ['1', 'push 1, pop 1 → [2, 3]', '2'], ['5', 'push 5, pop 2 → [3, 5]', '3'], ['6', 'pop 3 → [5, 6]', '5'], ['4', 'pop 4 → [5, 6]', '5']], 'kth_largest([3, 2, 1, 5, 6, 4], k = 2)'),
      q(choice('hp-dry-1', 'Why a MIN-heap to keep the k LARGEST items?', ['A typo', 'The smallest of the kept k is at the top, ready to be evicted', 'heapq has no max-heap', 'It is faster'], 1, 'The weakest member is always the one to drop.', 'heap')),
    ],
    complexity: [
      table(['Task', 'Sort', 'Heap'], [['k largest of n', 'O(n log n)', 'O(n log k)'], ['Merge k sorted lists (N items)', 'O(N log N)', 'O(N log k)'], ['Running median, per insert', 'O(n)', 'O(log n)']]),
      tip('Tuples in heaps', 'Push (priority, tie_breaker, item) when items cannot be compared, so equal priorities never compare the items themselves.'),
    ],
    practise: [
      q(output('hp-p-1', 'What does this print?', String.raw`import heapq
h = [5, 3, 8, 1]
heapq.heapify(h)
print(heapq.heappop(h), heapq.heappop(h), h[0])`, '1 3 5', 'Pops come out smallest first.', 'heap')),
      q(choice('hp-p-2', 'How do you get a max-heap with heapq?', ['heapq.maxheap()', 'Push −x and negate on the way out', 'Sort descending', 'It is impossible'], 1, 'Negation flips the order.', 'heap')),
    ],
  },
  mistakes: [
    'Using a max-heap of all n items for "k largest" (O(n log n)).',
    'Forgetting to negate back when using a max-heap.',
    'Pushing incomparable items without a tie-breaker.',
    'Letting the two heaps’ sizes drift apart by more than one.',
  ],
  interview: [
    { q: 'Heap or sort for top k?', a: 'Heap of size k: O(n log k) time, O(k) space. Sorting is O(n log n). Quickselect gives O(n) average if order of the top k does not matter.' },
    { q: 'How do you merge k sorted lists?', a: 'A min-heap of the k current heads; pop the smallest, push its successor: O(N log k).' },
  ],
  problems: [
    problem({
      id: 'hp-kth-largest', title: 'k-th largest value', difficulty: 'medium', concepts: ['heap'],
      statement: 'Return the k-th largest element of nums (in sorted order, counting duplicates). Try not to sort the whole list.',
      constraints: ['1 ≤ k ≤ len(nums) ≤ 10⁵'],
      sig: { name: 'findKthLargest', params: [['nums', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 2, 1, 5, 6, 4], 2], expect: 5, sample: true }, { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expect: 4 },
        { args: [[1], 1], expect: 1 }, { args: [[2, 2, 2], 2], expect: 2 }, { args: [[-1, -5, 3], 3], expect: -5 },
      ],
      hints: ['Keep only the k largest seen so far.', 'A min-heap of size k: its top is the weakest kept value.', 'Push each value; pop when the size exceeds k; answer = heap[0].'],
      approaches: [{ title: 'Size-k min-heap', idea: 'Evict the smallest when over k.', code: String.raw`class Solution:
    def findKthLargest(self, nums: List[int], k: int) -> int:
        heap = []
        for x in nums:
            heapq.heappush(heap, x)
            if len(heap) > k:
                heapq.heappop(heap)
        return heap[0]`, time: 'O(n log k)', space: 'O(k)' }],
      expected: { time: 'O(n log k)', space: 'O(k)' },
    }),
    problem({
      id: 'hp-k-closest', title: 'k points nearest the origin', difficulty: 'medium', concepts: ['heap'],
      statement: 'points[i] = [x, y]. Return the k points closest to (0, 0) by straight-line distance, in any order. The answer is unique.',
      constraints: ['1 ≤ k ≤ len(points) ≤ 10⁴', '−10⁴ ≤ x, y ≤ 10⁴'],
      sig: { name: 'kClosest', params: [['points', 'int[][]'], ['k', 'int']], returns: 'int[][]' },
      compare: 'unordered',
      tests: [
        { args: [[[1, 3], [-2, 2]], 1], expect: [[-2, 2]], sample: true }, { args: [[[3, 3], [5, -1], [-2, 4]], 2], expect: [[3, 3], [-2, 4]] },
        { args: [[[0, 1]], 1], expect: [[0, 1]] }, { args: [[[1, 1], [2, 2], [3, 3]], 3], expect: [[1, 1], [2, 2], [3, 3]] }, { args: [[[0, 5], [4, 0], [1, 1]], 2], expect: [[1, 1], [4, 0]] },
      ],
      hints: ['Compare squared distances: no square roots needed.', 'Keep a max-heap of size k (push −distance).', 'Or heapq.nsmallest(k, points, key=…).'],
      approaches: [{ title: 'Size-k max-heap', idea: 'Evict the farthest when over k.', code: String.raw`class Solution:
    def kClosest(self, points: List[List[int]], k: int) -> List[List[int]]:
        heap = []
        for x, y in points:
            heapq.heappush(heap, (-(x * x + y * y), x, y))
            if len(heap) > k:
                heapq.heappop(heap)
        return [[x, y] for _, x, y in heap]`, time: 'O(n log k)', space: 'O(k)' }],
      expected: { time: 'O(n log k)', space: 'O(k)' },
    }),
    problem({
      id: 'hp-median', title: 'Median of a stream', difficulty: 'hard', concepts: ['heap', 'design'],
      statement: [
        p('ops contains "add x" and "median". After each "median", report the median of all numbers added so far (the average of the two middle values when the count is even). Return the reported medians in order. Every "median" comes after at least one "add".'),
      ],
      constraints: ['1 ≤ len(ops) ≤ 5·10⁴', '−10⁵ ≤ x ≤ 10⁵'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'double[]' },
      compare: 'float',
      tests: [
        { args: [['add 1', 'add 2', 'median', 'add 3', 'median']], expect: [1.5, 2], sample: true }, { args: [['add 5', 'median']], expect: [5] },
        { args: [['add 5', 'add 15', 'add 1', 'add 3', 'median']], expect: [4] }, { args: [['add -1', 'add -2', 'median', 'add -3', 'median']], expect: [-1.5, -2] },
        { args: [['add 2', 'add 2', 'add 2', 'median']], expect: [2] },
      ],
      hints: ['Sorting after every add is O(n log n) each time.', 'Two heaps: a max-heap for the lower half, a min-heap for the upper half.', 'Keep sizes within one; the median is at the tops.'],
      approaches: [{ title: 'Two heaps', idea: 'Lower half max-heap, upper half min-heap.', code: String.raw`class Solution:
    def run(self, ops: List[str]) -> List[float]:
        lo, hi = [], []
        out = []
        for op in ops:
            if op == "median":
                if len(lo) > len(hi):
                    out.append(float(-lo[0]))
                else:
                    out.append((-lo[0] + hi[0]) / 2)
            else:
                x = int(op.split()[1])
                heapq.heappush(lo, -x)
                heapq.heappush(hi, -heapq.heappop(lo))
                if len(hi) > len(lo):
                    heapq.heappush(lo, -heapq.heappop(hi))
        return out`, time: 'O(log n) per add, O(1) per median', space: 'O(n)' }],
      expected: { time: 'O(log n) per add', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('hp-a-1', 'heapq’s heap[0] is…', ['the largest item', 'the smallest item', 'the last inserted', 'random'], 1, 'heapq is a min-heap.', 'heap'),
      choice('hp-a-2', 'Finding the k largest of n items with a size-k heap costs…', ['O(n log n)', 'O(n log k)', 'O(k log n)', 'O(n²)'], 1, 'n pushes, each O(log k).', 'heap'),
      output('hp-a-3', 'What does this print?', String.raw`import heapq
h = []
for x in [4, 1, 7]:
    heapq.heappush(h, -x)
print(-heapq.heappop(h))`, '7', 'Negated values make the largest come out first.', 'heap'),
      choice('hp-a-4', 'In the running-median design, the lower half lives in…', ['a min-heap', 'a max-heap', 'a sorted list', 'a queue'], 1, 'Its largest value must be on top.', 'heap'),
    ],
    problems: ['hp-kth-largest'],
  },
  takeaways: [
    'heapq is a min-heap; negate for a max-heap.',
    'Top k: a size-k heap, O(n log k).',
    'Running median: two heaps balanced within one.',
  ],
  sources: [{ title: 'Python docs: heapq', url: 'https://docs.python.org/3/library/heapq.html' }],
  morePractice: [
    lc('last-stone-weight', 'Last Stone Weight', 'Easy'),
    lc('kth-largest-element-in-an-array', 'Kth Largest Element in an Array', 'Medium'),
    lc('k-closest-points-to-origin', 'K Closest Points to Origin', 'Medium'),
    lc('task-scheduler', 'Task Scheduler', 'Medium', 'Max-heap of counts plus a cooldown queue, or a counting formula.'),
    lc('find-median-from-data-stream', 'Find Median from Data Stream', 'Hard', 'Two heaps.'),
    lc('ipo', 'IPO', 'Hard', 'Sort by capital; max-heap of affordable profits.'),
  ],
}

export const TREES = [treeDfs, treeBfs, bst]
export const TRIES_HEAPS = [tries, heaps]
