import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

const NODE = String.raw`    static class TreeNode {
        int val; TreeNode left, right;
        TreeNode(int v) { val = v; }
        TreeNode(int v, TreeNode l, TreeNode r) { val = v; left = l; right = r; }
    }`

export const treeBasics: Topic = {
  id: 'tree-basics',
  title: 'Binary trees',
  summary: 'Nodes with up to two children. Almost every tree function is “handle null, recurse left, recurse right, combine”.',
  tagline: 'Two children, one recursion',
  hook: { big: 'f(left) + f(right)', small: 'the shape of nearly every tree solution.' },
  terms: [
    { term: 'Root / leaf', def: 'The top node / a node with no children.' },
    { term: 'Depth / height', def: 'Edges from the root down to a node / longest path from a node down to a leaf.' },
    { term: 'Subtree', def: 'A node together with everything below it.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['recursion-basics', 'll-basics'],
  objectives: [
    'Define a TreeNode class',
    'Write recursive size, sum and leaf count',
    'Modify a tree recursively (invert)',
  ],
  concepts: ['trees'],
  steps: {
    understand: [
      p('A binary tree node holds a value and two references, left and right, either of which may be null. Each child is itself the root of a smaller tree, so tree problems are naturally recursive.'),
      table(['Kind', 'Meaning'], [['Full', 'every node has 0 or 2 children'], ['Complete', 'every level full except possibly the last, filled left to right'], ['Perfect', 'all levels completely full: 2ʰ⁺¹ − 1 nodes'], ['Skewed', 'every node has one child: really a linked list']]),
      key('The recipe', 'Base case: null returns the neutral answer (0, true, null). Otherwise combine the node with the answers from left and right.'),
    ],
    logic: [
      ul([
        'size(t) = t == null ? 0 : 1 + size(left) + size(right).',
        'Leaf: left == null && right == null.',
        'invert: swap the children, recursively.',
        'Every node is visited once: O(n). The recursion depth is the height h.',
      ]),
      warn('Deep trees', 'A skewed tree of 10⁵ nodes has height 10⁵, deep enough to overflow Java’s call stack. Use an explicit stack for such inputs.'),
    ],
    java: [
      java('Size, sum, leaves and invert', String.raw`public class Main {
${NODE}

    static int size(TreeNode t) { return t == null ? 0 : 1 + size(t.left) + size(t.right); }
    static int sum(TreeNode t) { return t == null ? 0 : t.val + sum(t.left) + sum(t.right); }
    static int leaves(TreeNode t) {
        if (t == null) return 0;
        if (t.left == null && t.right == null) return 1;
        return leaves(t.left) + leaves(t.right);
    }
    static TreeNode invert(TreeNode t) {
        if (t == null) return null;
        TreeNode l = invert(t.left);
        t.left = invert(t.right);
        t.right = l;
        return t;
    }
    static String pre(TreeNode t) { return t == null ? "" : t.val + " " + pre(t.left) + pre(t.right); }

    public static void main(String[] args) {
        TreeNode root = new TreeNode(1,
            new TreeNode(2, new TreeNode(4), new TreeNode(5)),
            new TreeNode(3, null, new TreeNode(6)));
        System.out.println(size(root) + " " + sum(root) + " " + leaves(root));
        System.out.println(pre(root).trim());
        System.out.println(pre(invert(root)).trim());
    }
}`, '6 21 3\n1 2 4 5 3 6\n1 3 6 2 5 4'),
    ],
    dryrun: [
      trace(['Call', 'Returns'], [['size(4), size(5), size(6)', '1 each (children are null)'], ['size(2)', '1 + 1 + 1 = 3'], ['size(3)', '1 + 0 + 1 = 2'], ['size(1)', '1 + 3 + 2 = 6']], 'tree 1 → (2 → 4, 5), (3 → –, 6)'),
      q(choice('tb-dry-1', 'In that tree, how many leaves are there?', ['2', '3', '4', '6'], 1, 'Nodes 4, 5 and 6 have no children.', 'trees')),
    ],
    complexity: [p('Every node is visited once: O(n) time. Space O(h) for the call stack: O(log n) when balanced, O(n) when skewed.')],
    practise: [
      q(choice('tb-p-1', 'A perfect binary tree of height 3 (4 levels) has how many nodes?', ['8', '15', '16', '7'], 1, '2⁴ − 1 = 15.', 'trees')),
      q(output('tb-p-2', 'A complete tree stored in an array puts the children of index i at 2i + 1 and 2i + 2. What does this print?', 'int[] t = {10, 20, 30, 40, 50, 60};\nint i = 2;\nSystem.out.println(t[2 * i + 1] + " " + t[(4 - 1) / 2]);', '60 20', 'Left child of index 2 is index 5; the parent of index 4 is index 1.', 'trees')),
    ],
  },
  mistakes: [
    'Forgetting the null base case.',
    'Overwriting t.left before saving it when swapping.',
    'Assuming the tree is balanced (stack depth).',
  ],
  interview: [{ q: 'How do you check if a tree is symmetric?', a: 'Compare the left and right subtrees as mirrors: mirror(a, b) = both null, or a.val == b.val && mirror(a.left, b.right) && mirror(a.right, b.left).' }],
  problems: [
    problem({
      id: 'tb-invert', title: 'Invert a binary tree', difficulty: 'easy', concepts: ['trees'],
      statement: 'Mirror the tree: swap the left and right child of every node. Return the root.',
      constraints: ['0 ≤ n ≤ 100'],
      sig: { name: 'invertTree', params: [['root', 'TreeNode']], returns: 'TreeNode' },
      tests: [
        { args: [[4, 2, 7, 1, 3, 6, 9]], expect: [4, 7, 2, 9, 6, 3, 1], sample: true }, { args: [[2, 1, 3]], expect: [2, 3, 1] }, { args: [[]], expect: [], note: 'empty tree' },
        { args: [[1]], expect: [1] }, { args: [[1, 2]], expect: [1, null, 2] },
      ],
      hints: ['Null stays null.', 'Invert both subtrees.', 'Then swap them (save one first).'],
      approaches: [{ title: 'Recursive swap', idea: 'Invert children, then swap.', code: String.raw`class Solution {
    public TreeNode invertTree(TreeNode root) {
        if (root == null) return null;
        TreeNode l = invertTree(root.left);
        root.left = invertTree(root.right);
        root.right = l;
        return root;
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
    problem({
      id: 'tb-same', title: 'Same tree', difficulty: 'easy', concepts: ['trees'],
      statement: 'Return true if the two trees have the same shape and the same values.',
      constraints: ['0 ≤ n ≤ 100'],
      sig: { name: 'isSameTree', params: [['p', 'TreeNode'], ['q', 'TreeNode']], returns: 'boolean' },
      tests: [
        { args: [[1, 2, 3], [1, 2, 3]], expect: true, sample: true }, { args: [[1, 2], [1, null, 2]], expect: false, note: 'same values, different shape' },
        { args: [[1, 2, 1], [1, 1, 2]], expect: false }, { args: [[], []], expect: true }, { args: [[1], []], expect: false },
      ],
      hints: ['Both null: same.', 'One null, or different values: not the same.', 'Otherwise both subtrees must match.'],
      approaches: [{ title: 'Parallel recursion', idea: 'Walk both trees together.', code: String.raw`class Solution {
    public boolean isSameTree(TreeNode p, TreeNode q) {
        if (p == null || q == null) return p == q;
        return p.val == q.val && isSameTree(p.left, q.left) && isSameTree(p.right, q.right);
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tb-a-1', 'The base case of most tree recursions is…', ['a leaf', 'a null node', 'the root', 'depth 0'], 1, 'Null handles missing children too.', 'trees'),
      choice('tb-a-2', 'Worst-case recursion depth on a tree of n nodes is…', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'A skewed tree is a chain.', 'trees'),
      choice('tb-a-3', 'A complete tree with 10 nodes, stored in an array: the parent of index 9 is…', ['3', '4', '5', '8'], 1, '(9 − 1) / 2 = 4.', 'trees'),
      choice('tb-a-4', 'Which tree is just a linked list in disguise?', ['Perfect', 'Complete', 'Skewed', 'Full'], 2, 'Each node has one child.', 'trees'),
    ],
    problems: ['tb-invert'],
  },
  takeaways: [
    'Null base case; combine left and right.',
    'O(n) time, O(h) stack.',
    'Watch for skewed trees.',
  ],
  sources: [{ title: 'CLRS, 4th ed., §12.1 and Appendix B.5 (Trees)' }],
}

export const treeTraversals: Topic = {
  id: 'tree-traversals',
  title: 'Traversals',
  summary: 'Preorder, inorder, postorder (depth-first) and level order (breadth-first), recursively and with an explicit stack or queue.',
  tagline: 'When do you visit the node?',
  hook: { big: 'pre · in · post', small: 'the only difference is where the “visit” line goes.' },
  terms: [
    { term: 'Preorder', def: 'Node, left, right.' },
    { term: 'Inorder', def: 'Left, node, right: sorted order for a BST.' },
    { term: 'Postorder', def: 'Left, right, node: children before parents.' },
    { term: 'Level order', def: 'Level by level, left to right, using a queue.' },
  ],
  minutes: 30,
  difficulty: 'easy',
  prerequisites: ['tree-basics', 'queues'],
  objectives: [
    'Write the three depth-first traversals',
    'Write level order with a queue, level by level',
    'Write an iterative inorder with a stack',
  ],
  concepts: ['trees', 'traversal'],
  steps: {
    understand: [
      p('Depth-first traversals all recurse left then right; they differ only in when the node itself is recorded. Level order needs a queue, because it visits nodes in the order they were discovered.'),
      table(['Order', 'For tree 1 → (2 → 4, 5), (3 → –, 6)', 'Typical use'], [
        ['Pre', '1 2 4 5 3 6', 'copying / serialising a tree'],
        ['In', '4 2 5 1 3 6', 'sorted output of a BST'],
        ['Post', '4 5 2 6 3 1', 'deleting, computing heights'],
        ['Level', '[1] [2 3] [4 5 6]', 'shortest depth, views'],
      ]),
      key('Level by level', 'Before processing a level, read size = queue.size(), then poll exactly that many nodes. Their children form the next level.'),
    ],
    logic: [
      ul([
        'Iterative inorder: go left pushing nodes; pop one, visit it, move to its right; repeat.',
        'Iterative preorder: stack; pop, visit, push right then left (so left is processed first).',
        'Level order: queue; offer root; while not empty, process one level at a time.',
      ]),
      warn('Null root', 'Level order must return an empty list for a null root before offering it: ArrayDeque refuses null.'),
    ],
    java: [
      java('All four traversals', String.raw`import java.util.*;

public class Main {
${NODE}

    static void pre(TreeNode t, List<Integer> out) { if (t == null) return; out.add(t.val); pre(t.left, out); pre(t.right, out); }
    static void in(TreeNode t, List<Integer> out) { if (t == null) return; in(t.left, out); out.add(t.val); in(t.right, out); }
    static void post(TreeNode t, List<Integer> out) { if (t == null) return; post(t.left, out); post(t.right, out); out.add(t.val); }

    static List<List<Integer>> levels(TreeNode root) {
        List<List<Integer>> out = new ArrayList<>();
        if (root == null) return out;
        Deque<TreeNode> q = new ArrayDeque<>();
        q.offer(root);
        while (!q.isEmpty()) {
            List<Integer> level = new ArrayList<>();
            for (int k = q.size(); k > 0; k--) {
                TreeNode t = q.poll();
                level.add(t.val);
                if (t.left != null) q.offer(t.left);
                if (t.right != null) q.offer(t.right);
            }
            out.add(level);
        }
        return out;
    }

    public static void main(String[] args) {
        TreeNode root = new TreeNode(1,
            new TreeNode(2, new TreeNode(4), new TreeNode(5)),
            new TreeNode(3, null, new TreeNode(6)));
        List<Integer> a = new ArrayList<>(), b = new ArrayList<>(), c = new ArrayList<>();
        pre(root, a); in(root, b); post(root, c);
        System.out.println(a);
        System.out.println(b);
        System.out.println(c);
        System.out.println(levels(root));
    }
}`, '[1, 2, 4, 5, 3, 6]\n[4, 2, 5, 1, 3, 6]\n[4, 5, 2, 6, 3, 1]\n[[1], [2, 3], [4, 5, 6]]'),
    ],
    dryrun: [
      trace(['Step', 'Stack (top first)', 'Visited'], [['push 1, 2, 4 (go left)', '4 2 1', '–'], ['pop 4; right null', '2 1', '4'], ['pop 2; go right: push 5', '5 1', '4 2'], ['pop 5', '1', '4 2 5'], ['pop 1; go right: push 3', '3', '4 2 5 1'], ['pop 3; go right: push 6', '6', '… 3'], ['pop 6', '–', '4 2 5 1 3 6']], 'iterative inorder'),
      q(choice('tt-dry-1', 'In the iterative inorder, when is a node visited?', ['When pushed', 'When popped', 'When its right child is pushed', 'Twice'], 1, 'Its whole left side is done by then.', 'traversal')),
    ],
    complexity: [p('Every traversal is O(n) time. Depth-first uses O(h) stack; level order uses O(w) queue, where w is the widest level (up to n / 2).')],
    practise: [
      q(choice('tt-p-1', 'Which traversal of a BST prints the keys in sorted order?', ['Preorder', 'Inorder', 'Postorder', 'Level order'], 1, 'Left subtree < node < right subtree.', 'traversal')),
      q(choice('tt-p-2', 'To free every node safely (children first), use…', ['Preorder', 'Inorder', 'Postorder', 'Level order'], 2, 'A parent is handled after both children.', 'traversal')),
    ],
  },
  mistakes: [
    'Offering a null root into ArrayDeque.',
    'Reading queue.size() inside the inner loop condition while it changes.',
    'Iterative preorder pushing left before right.',
  ],
  interview: [{ q: 'Can you traverse in O(1) extra space?', a: 'Morris traversal: temporarily link each inorder predecessor’s right pointer back to the node, then undo it. O(n) time, O(1) space.' }],
  problems: [
    problem({
      id: 'tt-inorder', title: 'Inorder traversal', difficulty: 'easy', concepts: ['traversal'],
      statement: 'Return the inorder traversal of the tree. Try it without recursion.',
      constraints: ['0 ≤ n ≤ 100'],
      sig: { name: 'inorder', params: [['root', 'TreeNode']], returns: 'List<Integer>' },
      tests: [
        { args: [[1, null, 2, 3]], expect: [1, 3, 2], sample: true }, { args: [[]], expect: [] }, { args: [[1]], expect: [1] },
        { args: [[1, 2, 3, 4, 5, null, 6]], expect: [4, 2, 5, 1, 3, 6] }, { args: [[3, 1, null, null, 2]], expect: [1, 2, 3] },
      ],
      hints: ['Push nodes while going left.', 'Pop, record, then move to the popped node’s right child.', 'Loop while the current node is non-null or the stack isn’t empty.'],
      approaches: [{ title: 'Explicit stack', idea: 'Simulate the call stack.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> inorder(TreeNode root) {
        List<Integer> out = new ArrayList<>();
        Deque<TreeNode> st = new ArrayDeque<>();
        TreeNode cur = root;
        while (cur != null || !st.isEmpty()) {
            while (cur != null) { st.push(cur); cur = cur.left; }
            cur = st.pop();
            out.add(cur.val);
            cur = cur.right;
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
    problem({
      id: 'tt-levels', title: 'Level order traversal', difficulty: 'medium', concepts: ['traversal', 'bfs'],
      statement: 'Return the values level by level, left to right.',
      constraints: ['0 ≤ n ≤ 2000'],
      sig: { name: 'levelOrder', params: [['root', 'TreeNode']], returns: 'List<List<Integer>>' },
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expect: [[3], [9, 20], [15, 7]], sample: true }, { args: [[1]], expect: [[1]] }, { args: [[]], expect: [] },
        { args: [[1, 2, 3, 4, 5, null, 6]], expect: [[1], [2, 3], [4, 5, 6]] }, { args: [[1, 2, null, 3, null, 4]], expect: [[1], [2], [3], [4]] },
      ],
      hints: ['Use a queue.', 'Read the queue size before each level.', 'Poll exactly that many; offer their children.'],
      approaches: [{ title: 'BFS by level', idea: 'One queue, sized loops.', code: String.raw`import java.util.*;

class Solution {
    public List<List<Integer>> levelOrder(TreeNode root) {
        List<List<Integer>> out = new ArrayList<>();
        if (root == null) return out;
        Deque<TreeNode> q = new ArrayDeque<>();
        q.offer(root);
        while (!q.isEmpty()) {
            List<Integer> level = new ArrayList<>();
            for (int k = q.size(); k > 0; k--) {
                TreeNode t = q.poll();
                level.add(t.val);
                if (t.left != null) q.offer(t.left);
                if (t.right != null) q.offer(t.right);
            }
            out.add(level);
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(w)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tt-a-1', 'Preorder of 1 → (2, 3) is…', ['2 1 3', '1 2 3', '2 3 1', '3 2 1'], 1, 'Node first, then left, then right.', 'traversal'),
      choice('tt-a-2', 'Postorder of 1 → (2, 3) is…', ['2 3 1', '1 2 3', '2 1 3', '1 3 2'], 0, 'Children before the parent.', 'traversal'),
      choice('tt-a-3', 'Level order uses…', ['a stack', 'a queue', 'a heap', 'recursion only'], 1, 'Nodes are processed in discovery order.', 'traversal'),
      choice('tt-a-4', 'Iterative preorder pushes which child first?', ['left', 'right', 'either', 'neither'], 1, 'Right goes in first so left comes out first.', 'traversal'),
    ],
    problems: ['tt-levels'],
  },
  takeaways: [
    'Pre, in, post differ only in when the node is visited.',
    'Level order: queue, one level per size() batch.',
    'Iterative versions replace the call stack with a Deque.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §3.2 (traversal)' }],
}

export const treeProperties: Topic = {
  id: 'tree-properties',
  title: 'Height, diameter, balance',
  summary: 'Compute heights bottom-up, and carry extra answers (diameter, balance) out of the same pass.',
  tagline: 'Return one thing, record another',
  hook: { big: 'one pass', small: 'height and diameter together, instead of O(n²).' },
  terms: [
    { term: 'Height', def: 'Nodes on the longest root-to-leaf path (0 for an empty tree).' },
    { term: 'Diameter', def: 'Edges on the longest path between any two nodes.' },
    { term: 'Balanced', def: 'At every node, the two subtree heights differ by at most 1.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['tree-traversals'],
  objectives: [
    'Compute height in O(n)',
    'Compute diameter in one pass',
    'Check balance with an early “−1 means unbalanced” signal',
  ],
  concepts: ['trees'],
  steps: {
    understand: [
      p('Height is a postorder computation: you need both children’s heights first. Many problems ask for something else (diameter, balance) that also depends on those two heights, so compute it in the same call instead of calling height again from every node (which would be O(n²)).'),
      key('Diameter at a node', 'The longest path through a node is height(left) + height(right) edges. The diameter is the best of these over all nodes; it doesn’t have to pass through the root.'),
    ],
    logic: [
      ul([
        'height(t) = t == null ? 0 : 1 + max(height(left), height(right)).',
        'Diameter: inside height, best = max(best, l + r).',
        'Balance: return −1 for “unbalanced” and stop early.',
      ]),
      warn('Edges or nodes?', 'Problems define height and diameter differently. Check whether a single node has height 0 or 1, and whether the diameter counts edges or nodes.'),
    ],
    java: [
      java('Depth, diameter and balance', String.raw`public class Main {
${NODE}

    static int best;

    static int depth(TreeNode t) { return t == null ? 0 : 1 + Math.max(depth(t.left), depth(t.right)); }

    static int h(TreeNode t) {                   // height, recording the best path
        if (t == null) return 0;
        int l = h(t.left), r = h(t.right);
        best = Math.max(best, l + r);
        return 1 + Math.max(l, r);
    }

    static int check(TreeNode t) {               // height, or -1 if unbalanced
        if (t == null) return 0;
        int l = check(t.left); if (l < 0) return -1;
        int r = check(t.right); if (r < 0) return -1;
        if (Math.abs(l - r) > 1) return -1;
        return 1 + Math.max(l, r);
    }

    public static void main(String[] args) {
        TreeNode root = new TreeNode(1,
            new TreeNode(2, new TreeNode(4), new TreeNode(5)),
            new TreeNode(3, null, new TreeNode(6)));
        TreeNode skew = new TreeNode(1, new TreeNode(2, new TreeNode(3), null), null);
        best = 0; h(root);
        System.out.println(depth(root) + " " + best + " " + (check(root) >= 0));
        best = 0; h(skew);
        System.out.println(depth(skew) + " " + best + " " + (check(skew) >= 0));
    }
}`, '3 4 true\n3 2 false'),
    ],
    dryrun: [
      trace(['Node', 'l', 'r', 'l + r', 'returns'], [['4, 5, 6', '0', '0', '0', '1'], ['2', '1', '1', '2', '2'], ['3', '0', '1', '1', '2'], ['1', '2', '2', '4 ← best', '3']], 'h() on 1 → (2 → 4, 5), (3 → –, 6)'),
      q(choice('tp-dry-1', 'Which path gives the diameter 4?', ['1-2-4', '4-2-1-3-6', '2-4-5', '1-3-6'], 1, '4 edges through the root.', 'trees')),
    ],
    complexity: [p('One postorder pass: O(n) time, O(h) space. Calling depth() from every node instead is O(n²) on a skewed tree.')],
    practise: [
      q(choice('tp-p-1', 'Why return −1 in the balance check?', ['It’s the height of null', 'It signals “already unbalanced” so callers stop early', 'Java needs it', 'It counts edges'], 1, 'One pass, no separate flag.', 'trees')),
      q(choice('tp-p-2', 'Is 1 → (2 → (3, –), 4) balanced? (2 has left child 3; 4 is a leaf)', ['Yes', 'No'], 0, 'Root: heights 2 and 1; node 2: 1 and 0. Both differ by ≤ 1.', 'trees')),
    ],
  },
  mistakes: [
    'Calling height from every node (O(n²)).',
    'Assuming the diameter passes through the root.',
    'Mixing up edges and nodes.',
  ],
  interview: [{ q: 'Maximum path sum (values may be negative)?', a: 'Like diameter: gain(t) = t.val + max(0, gain(left), gain(right)); at each node record t.val + max(0, l) + max(0, r). O(n).' }],
  problems: [
    problem({
      id: 'tp-depth', title: 'Maximum depth', difficulty: 'easy', concepts: ['trees'],
      statement: 'Return the number of nodes on the longest root-to-leaf path (0 for an empty tree).',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'maxDepth', params: [['root', 'TreeNode']], returns: 'int' },
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expect: 3, sample: true }, { args: [[1, null, 2]], expect: 2 }, { args: [[]], expect: 0 },
        { args: [[1]], expect: 1 }, { args: [[1, 2, null, 3, null, 4]], expect: 4 },
      ],
      hints: ['Empty tree: 0.', 'Otherwise 1 + the deeper subtree.', 'Postorder: children first.'],
      approaches: [{ title: 'Recursion', idea: '1 + max of the children.', code: String.raw`class Solution {
    public int maxDepth(TreeNode root) {
        return root == null ? 0 : 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
    problem({
      id: 'tp-diameter', title: 'Diameter of a binary tree', difficulty: 'easy', concepts: ['trees'],
      statement: 'Return the number of edges on the longest path between any two nodes.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'diameter', params: [['root', 'TreeNode']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3, 4, 5]], expect: 3, sample: true }, { args: [[1, 2]], expect: 1 }, { args: [[1]], expect: 0 },
        { args: [[1, 2, null, 3, 4, 5, null, null, 6]], expect: 4, note: 'longest path avoids the root' }, { args: [[1, 2, 3, 4, 5, 6, 7]], expect: 4 },
      ],
      hints: ['The longest path through a node uses both subtree heights.', 'Compute heights in postorder.', 'Track the best l + r in a field while returning the height.'],
      approaches: [{ title: 'Height with a side answer', idea: 'Record l + r at every node.', code: String.raw`class Solution {
    private int best;

    public int diameter(TreeNode root) {
        best = 0;
        height(root);
        return best;
    }

    private int height(TreeNode t) {
        if (t == null) return 0;
        int l = height(t.left), r = height(t.right);
        best = Math.max(best, l + r);
        return 1 + Math.max(l, r);
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
    problem({
      id: 'tp-balanced', title: 'Balanced tree', difficulty: 'easy', concepts: ['trees'],
      statement: 'Return true if, at every node, the left and right subtree heights differ by at most 1.',
      constraints: ['0 ≤ n ≤ 5000'],
      sig: { name: 'isBalanced', params: [['root', 'TreeNode']], returns: 'boolean' },
      tests: [
        { args: [[3, 9, 20, null, null, 15, 7]], expect: true, sample: true }, { args: [[1, 2, 2, 3, 3, null, null, 4, 4]], expect: false }, { args: [[]], expect: true },
        { args: [[1, 2, null, 3]], expect: false }, { args: [[1, 2, 3, 4]], expect: true },
      ],
      hints: ['Compute heights bottom-up.', 'Return −1 when a subtree is unbalanced.', 'Propagate −1 straight up.'],
      approaches: [{ title: 'Height or −1', idea: 'One pass with an early exit.', code: String.raw`class Solution {
    public boolean isBalanced(TreeNode root) {
        return check(root) >= 0;
    }

    private int check(TreeNode t) {
        if (t == null) return 0;
        int l = check(t.left); if (l < 0) return -1;
        int r = check(t.right); if (r < 0) return -1;
        return Math.abs(l - r) > 1 ? -1 : 1 + Math.max(l, r);
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tp-a-1', 'Height needs which traversal order?', ['Preorder', 'Inorder', 'Postorder', 'Level order only'], 2, 'Both children’s heights come first.', 'trees'),
      choice('tp-a-2', 'Diameter of a single node (in edges) is…', ['0', '1', '2', 'undefined'], 0, 'No edges at all.', 'trees'),
      choice('tp-a-3', 'Checking balance by calling height() at every node costs…', ['O(n)', 'O(n log n) always', 'O(n²) worst case', 'O(log n)'], 2, 'Skewed trees repeat the work.', 'trees'),
      choice('tp-a-4', 'Must the diameter pass through the root?', ['Yes', 'No'], 1, 'It can sit entirely inside one subtree.', 'trees'),
    ],
    problems: ['tp-diameter'],
  },
  takeaways: [
    'Postorder: children’s answers first.',
    'Return the height; record the side answer in a field.',
    'Use −1 as an early “invalid” signal.',
  ],
  sources: [{ title: 'Skiena, The Algorithm Design Manual, 3rd ed., §3.4 (Binary trees)' }],
}

export const lca: Topic = {
  id: 'lca',
  title: 'Lowest common ancestor',
  summary: 'The deepest node that has both targets below it: one postorder pass in a binary tree, a simple walk in a BST.',
  tagline: 'Where two paths meet',
  hook: { big: 'split point', small: 'the first node where p and q go different ways.' },
  terms: [
    { term: 'Ancestor', def: 'Any node on the path from the root to a node (a node is its own ancestor).' },
    { term: 'LCA', def: 'The deepest node that is an ancestor of both p and q.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['tree-properties'],
  objectives: [
    'Find the LCA in a binary tree in O(n)',
    'Find the LCA in a BST in O(h)',
    'Explain why the recursive version works',
  ],
  concepts: ['trees', 'lca'],
  steps: {
    understand: [
      p('Search both subtrees for p and q. If they turn up on different sides, the current node is where their paths split: it’s the LCA. If both are on one side, the answer is deeper on that side. If the current node is p or q itself, it is the answer (the other is below it, or the caller will find it elsewhere).'),
      key('BST shortcut', 'In a BST the values tell you the direction: both smaller → go left; both larger → go right; otherwise you’re at the split point.'),
    ],
    logic: [
      ul([
        'lca(t): if t is null, p or q, return t.',
        'l = lca(left), r = lca(right).',
        'Both non-null → t. Otherwise return whichever is non-null.',
        'BST: loop down, comparing p and q with t.val.',
      ]),
      warn('Assumption', 'The simple version assumes both p and q are in the tree. If one might be missing, count how many you actually found.'),
    ],
    java: [
      java('LCA in a binary tree and in a BST', String.raw`public class Main {
${NODE}

    static TreeNode lca(TreeNode t, int p, int q) {
        if (t == null || t.val == p || t.val == q) return t;
        TreeNode l = lca(t.left, p, q), r = lca(t.right, p, q);
        if (l != null && r != null) return t;
        return l != null ? l : r;
    }

    static int lcaBst(TreeNode t, int p, int q) {
        while (true) {
            if (p < t.val && q < t.val) t = t.left;
            else if (p > t.val && q > t.val) t = t.right;
            else return t.val;
        }
    }

    public static void main(String[] args) {
        TreeNode root = new TreeNode(3,
            new TreeNode(5, new TreeNode(6), new TreeNode(2, new TreeNode(7), new TreeNode(4))),
            new TreeNode(1, new TreeNode(0), new TreeNode(8)));
        System.out.println(lca(root, 5, 1).val + " " + lca(root, 6, 4).val + " " + lca(root, 5, 4).val);

        TreeNode bst = new TreeNode(6,
            new TreeNode(2, new TreeNode(0), new TreeNode(4, new TreeNode(3), new TreeNode(5))),
            new TreeNode(8, new TreeNode(7), new TreeNode(9)));
        System.out.println(lcaBst(bst, 2, 8) + " " + lcaBst(bst, 3, 5) + " " + lcaBst(bst, 0, 5));
    }
}`, '3 5 5\n6 4 2'),
    ],
    dryrun: [
      trace(['Node', 'Left returns', 'Right returns', 'Returns'], [['6', '–', '–', '6 (it is p)'], ['7', 'null', 'null', 'null'], ['4', '–', '–', '4 (it is q)'], ['2', 'null', '4', '4'], ['5', '6', '4', '5 ← both sides'], ['3', '5', 'null', '5']], 'lca(6, 4)'),
      q(choice('lca-dry-1', 'Why does lca(5, 4) return 5 without searching below 5?', ['Bug', '5 is p; q is below it or elsewhere, either way 5 is the answer if both exist', '4 is not in the tree', 'BST rule'], 1, 'A node is its own ancestor.', 'lca')),
    ],
    complexity: [p('Binary tree: O(n) time, O(h) space. BST: O(h) time, O(1) space with the loop.')],
    practise: [
      q(choice('lca-p-1', 'In the BST, LCA(3, 5) is 4 because…', ['4 is the root', '3 < 4 < 5: they split at 4', '4 is a leaf', 'it is the smallest'], 1, 'The values go different ways.', 'lca')),
      q(choice('lca-p-2', 'LCA of a node and its own descendant is…', ['the root', 'the node itself', 'its parent', 'undefined'], 1, 'It is an ancestor of both.', 'lca')),
    ],
  },
  mistakes: [
    'Not treating a node as its own ancestor.',
    'Using the BST shortcut on a plain binary tree.',
    'Returning a value when the problem wants the node (or vice versa).',
  ],
  interview: [{ q: 'Many LCA queries on the same tree?', a: 'Binary lifting: store each node’s 2ᵏ-th ancestor, equalise depths, then lift both together. O(n log n) preprocessing, O(log n) per query.' }],
  problems: [
    problem({
      id: 'lca-binary', title: 'LCA of a binary tree', difficulty: 'medium', concepts: ['lca'],
      statement: 'Values are unique and p, q (p ≠ q) are both in the tree. Return the value of their lowest common ancestor.',
      constraints: ['2 ≤ n ≤ 10⁴'],
      sig: { name: 'lca', params: [['root', 'TreeNode'], ['p', 'int'], ['q', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 1], expect: 3, sample: true }, { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 4], expect: 5 },
        { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 6, 4], expect: 5 }, { args: [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 7, 8], expect: 3 }, { args: [[1, 2], 1, 2], expect: 1 },
      ],
      hints: ['If the node is null, p or q, return it.', 'Search both subtrees.', 'Found on both sides → this node is the LCA.'],
      approaches: [{ title: 'Postorder search', idea: 'The split point is where both sides report a hit.', code: String.raw`class Solution {
    public int lca(TreeNode root, int p, int q) {
        return find(root, p, q).val;
    }

    private TreeNode find(TreeNode t, int p, int q) {
        if (t == null || t.val == p || t.val == q) return t;
        TreeNode l = find(t.left, p, q), r = find(t.right, p, q);
        if (l != null && r != null) return t;
        return l != null ? l : r;
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
    problem({
      id: 'lca-bst', title: 'LCA of a BST', difficulty: 'easy', concepts: ['lca', 'bst'],
      statement: 'root is a BST with unique values; p and q are in it. Return the value of their lowest common ancestor.',
      constraints: ['2 ≤ n ≤ 10⁵'],
      sig: { name: 'lcaBst', params: [['root', 'TreeNode'], ['p', 'int'], ['q', 'int']], returns: 'int' },
      tests: [
        { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 8], expect: 6, sample: true }, { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 2, 4], expect: 2 },
        { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 3, 5], expect: 4 }, { args: [[6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], 9, 7], expect: 8 }, { args: [[2, 1], 2, 1], expect: 2 },
      ],
      hints: ['Compare both targets with the current value.', 'Both smaller: go left. Both larger: go right.', 'Otherwise you’re at the LCA.'],
      approaches: [{ title: 'Walk down', idea: 'Values decide the direction.', code: String.raw`class Solution {
    public int lcaBst(TreeNode root, int p, int q) {
        TreeNode t = root;
        while (true) {
            if (p < t.val && q < t.val) t = t.left;
            else if (p > t.val && q > t.val) t = t.right;
            else return t.val;
        }
    }
}`, time: 'O(h)', space: 'O(1)' }],
      expected: { time: 'O(h)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('lca-a-1', 'In the recursive LCA, when both subtrees return non-null, the answer is…', ['the left result', 'the right result', 'the current node', 'null'], 2, 'p and q are on different sides.', 'lca'),
      choice('lca-a-2', 'LCA in a BST costs…', ['O(n)', 'O(h)', 'O(n log n)', 'O(1)'], 1, 'One path from the root.', 'lca'),
      choice('lca-a-3', 'In tree 3 → (5, 1), LCA(5, 1) is…', ['5', '1', '3', 'none'], 2, 'They split at the root.', 'lca'),
      choice('lca-a-4', 'Can you use the BST walk on any binary tree?', ['Yes', 'No: it relies on the ordering'], 1, 'Values carry no direction otherwise.', 'lca'),
    ],
    problems: ['lca-binary'],
  },
  takeaways: [
    'Return the node if it is null, p or q.',
    'Hits on both sides: this node is the LCA.',
    'BST: follow the values down, O(h).',
  ],
  sources: [{ title: 'Bender & Farach-Colton, “The LCA Problem Revisited” (2000)' }],
}

export const treeViews: Topic = {
  id: 'tree-views',
  title: 'Views and serialisation',
  summary: 'Right and left views from level order, and turning a tree into a string and back with preorder plus null markers.',
  tagline: 'See it from the side, save it as text',
  hook: { big: '"1,2,#,#,3,#,#"', small: 'enough to rebuild the exact tree.' },
  terms: [
    { term: 'Right view', def: 'The last node of each level: what you see from the right.' },
    { term: 'Serialise', def: 'Encode a structure as a string; deserialise reverses it.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['tree-traversals'],
  objectives: [
    'Compute left and right views',
    'Serialise with preorder and null markers',
    'Deserialise with a shared index',
  ],
  concepts: ['trees', 'traversal'],
  steps: {
    understand: [
      p('A view is level order with a filter: keep the first (left view) or last (right view) node of each level. Serialisation needs more than one traversal’s values, because different trees share the same preorder. Writing a marker for every null removes the ambiguity: preorder plus nulls describes exactly one tree.'),
      key('Rebuild', 'Read tokens in the same preorder: a "#" is null; a number becomes a node whose left and right subtrees are built from the next tokens.'),
    ],
    logic: [
      ul([
        'Right view: in each level, record the node when k == 1 (the last one polled).',
        'Serialise: null → "#,"; else "val," then left, then right.',
        'Deserialise: split on ",", keep an index field, build recursively.',
      ]),
      warn('Inorder alone is not enough', 'Inorder without null markers can’t tell 1 → (2, –) from 2 → (–, 1).'),
    ],
    java: [
      java('Views and serialisation', String.raw`import java.util.*;

public class Main {
${NODE}

    static List<Integer> view(TreeNode root, boolean right) {
        List<Integer> out = new ArrayList<>();
        if (root == null) return out;
        Deque<TreeNode> q = new ArrayDeque<>();
        q.offer(root);
        while (!q.isEmpty()) {
            int size = q.size();
            for (int k = 0; k < size; k++) {
                TreeNode t = q.poll();
                if (right ? k == size - 1 : k == 0) out.add(t.val);
                if (t.left != null) q.offer(t.left);
                if (t.right != null) q.offer(t.right);
            }
        }
        return out;
    }

    static void ser(TreeNode t, StringBuilder sb) {
        if (t == null) { sb.append("#,"); return; }
        sb.append(t.val).append(',');
        ser(t.left, sb);
        ser(t.right, sb);
    }

    public static void main(String[] args) {
        TreeNode root = new TreeNode(1,
            new TreeNode(2, null, new TreeNode(5)),
            new TreeNode(3, null, new TreeNode(4)));
        System.out.println(view(root, true));
        System.out.println(view(root, false));
        StringBuilder sb = new StringBuilder();
        ser(root, sb);
        System.out.println(sb.substring(0, sb.length() - 1));
    }
}`, '[1, 3, 4]\n[1, 2, 5]\n1,2,#,5,#,#,3,#,4,#,#'),
    ],
    dryrun: [
      trace(['Token', 'Action'], [['1', 'new node 1; build its left'], ['2', 'node 2; build its left'], ['#', '2.left = null; build 2.right'], ['5', 'node 5; its children are # #'], ['3', 'back at 1: 1.right = node 3'], ['# 4 # #', '3.left = null, 3.right = 4']], 'deserialising "1,2,#,5,#,#,3,#,4,#,#"'),
      q(choice('tv-dry-1', 'How many "#" tokens does a tree with n nodes produce?', ['n − 1', 'n', 'n + 1', '2n'], 2, 'A tree with n nodes has n + 1 null child slots.', 'trees')),
    ],
    complexity: [p('Views: O(n) time, O(w) space. Serialise and deserialise: O(n) time and O(n) space for the string.')],
    practise: [
      q(choice('tv-p-1', 'The right view of 1 → (2 → (4, –), 3) is…', ['[1, 3]', '[1, 3, 4]', '[1, 2, 4]', '[1, 2, 3, 4]'], 1, '4 is the only node on level 3, so it is visible.', 'trees')),
      q(choice('tv-p-2', 'Why can’t preorder values alone (no "#") rebuild a tree?', ['Too long', 'Different shapes share the same preorder', 'Preorder is unsorted', 'They can'], 1, '1 → (2, –) and 1 → (–, 2) both give "1 2".', 'trees')),
    ],
  },
  mistakes: [
    'Assuming the right view only contains right children.',
    'Serialising without null markers.',
    'Using a local index in deserialise (each call needs the shared position).',
  ],
  interview: [{ q: 'Rebuild a tree from preorder and inorder (unique values)?', a: 'The first preorder value is the root; its position in inorder splits the left and right subtrees. With a value → index map it’s O(n).' }],
  problems: [
    problem({
      id: 'tv-right-view', title: 'Right side view', difficulty: 'medium', concepts: ['trees', 'bfs'],
      statement: 'Return the values visible from the right side, top to bottom.',
      constraints: ['0 ≤ n ≤ 100'],
      sig: { name: 'rightSideView', params: [['root', 'TreeNode']], returns: 'List<Integer>' },
      tests: [
        { args: [[1, 2, 3, null, 5, null, 4]], expect: [1, 3, 4], sample: true }, { args: [[1, null, 3]], expect: [1, 3] }, { args: [[]], expect: [] },
        { args: [[1, 2, 3, 4]], expect: [1, 3, 4], note: 'a left node can be visible' }, { args: [[1, 2]], expect: [1, 2] },
      ],
      hints: ['Level order.', 'Take the last node of each level.', 'Or DFS right-first, recording the first node seen at each depth.'],
      approaches: [{ title: 'Last of each level', idea: 'BFS, record when k == size − 1.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> rightSideView(TreeNode root) {
        List<Integer> out = new ArrayList<>();
        if (root == null) return out;
        Deque<TreeNode> q = new ArrayDeque<>();
        q.offer(root);
        while (!q.isEmpty()) {
            int size = q.size();
            for (int k = 0; k < size; k++) {
                TreeNode t = q.poll();
                if (k == size - 1) out.add(t.val);
                if (t.left != null) q.offer(t.left);
                if (t.right != null) q.offer(t.right);
            }
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(w)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'tv-serialize', title: 'Serialise a tree', difficulty: 'medium', concepts: ['trees'],
      statement: 'Return the preorder of the tree as comma-separated tokens, writing "#" for each null child. Example: 1 → (2, 3) is "1,2,#,#,3,#,#".',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'serialize', params: [['root', 'TreeNode']], returns: 'String' },
      tests: [
        { args: [[1, 2, 3, null, null, 4, 5]], expect: '1,2,#,#,3,4,#,#,5,#,#', sample: true }, { args: [[]], expect: '#' }, { args: [[1]], expect: '1,#,#' },
        { args: [[1, 2]], expect: '1,2,#,#,#' }, { args: [[-1, null, 2]], expect: '-1,#,2,#,#' },
      ],
      hints: ['Preorder: node, left, right.', 'Null writes "#".', 'Join tokens with commas (watch the trailing one).'],
      approaches: [{ title: 'Preorder with markers', idea: 'Every null slot is written.', code: String.raw`import java.util.*;

class Solution {
    public String serialize(TreeNode root) {
        List<String> out = new ArrayList<>();
        walk(root, out);
        return String.join(",", out);
    }

    private void walk(TreeNode t, List<String> out) {
        if (t == null) { out.add("#"); return; }
        out.add(String.valueOf(t.val));
        walk(t.left, out);
        walk(t.right, out);
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'tv-deserialize', title: 'Deserialise a tree', difficulty: 'medium', concepts: ['trees'],
      statement: 'data is a tree in the format of the previous problem (preorder, "#" for null, commas between tokens). Rebuild it and return the root.',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'deserialize', params: [['data', 'String']], returns: 'TreeNode' },
      tests: [
        { args: ['1,2,#,#,3,4,#,#,5,#,#'], expect: [1, 2, 3, null, null, 4, 5], sample: true }, { args: ['#'], expect: [] }, { args: ['1,#,#'], expect: [1] },
        { args: ['1,2,#,#,#'], expect: [1, 2] }, { args: ['-1,#,2,#,#'], expect: [-1, null, 2] },
      ],
      hints: ['Split into tokens.', 'Keep one shared index across the recursion.', '"#" returns null; a number builds a node, then its left, then its right.'],
      approaches: [{ title: 'Recursive rebuild', idea: 'Consume tokens in preorder.', code: String.raw`class Solution {
    private String[] tok;
    private int i;

    public TreeNode deserialize(String data) {
        tok = data.split(",");
        i = 0;
        return build();
    }

    private TreeNode build() {
        String s = tok[i++];
        if (s.equals("#")) return null;
        TreeNode t = new TreeNode(Integer.parseInt(s));
        t.left = build();
        t.right = build();
        return t;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tv-a-1', 'The left view takes which node of each level?', ['the first', 'the last', 'the largest', 'the middle'], 0, 'Seen from the left side.', 'trees'),
      choice('tv-a-2', 'Serialise 5 → (–, 6) in this format:', ['5,6', '5,#,6,#,#', '5,6,#,#,#', '#,5,6'], 1, 'Left is null, then node 6 with two nulls.', 'trees'),
      choice('tv-a-3', 'Deserialise needs the index to be…', ['local to each call', 'shared across calls', 'reset per level', 'random'], 1, 'Each token is consumed once, in order.', 'trees'),
      choice('tv-a-4', 'Serialise and deserialise each cost…', ['O(log n)', 'O(n)', 'O(n log n)', 'O(n²)'], 1, 'One visit per node and per null slot.', 'trees'),
    ],
    problems: ['tv-serialize'],
  },
  takeaways: [
    'Views are filtered level order.',
    'Preorder with null markers describes one exact tree.',
    'Rebuild with a shared token index.',
  ],
  sources: [{ title: 'LeetCode 199 / 297 (classic problems)', url: 'https://leetcode.com/problems/serialize-and-deserialize-binary-tree/' }],
}

export const TREES = [treeBasics, treeTraversals, treeProperties, lca, treeViews]
