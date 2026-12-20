import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

const NODE = String.raw`    static class TreeNode {
        int val; TreeNode left, right;
        TreeNode(int v) { val = v; }
    }`

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

export const bstBasics: Topic = {
  id: 'bst-basics',
  title: 'Search and insert',
  summary: 'A binary search tree keeps smaller keys on the left and larger on the right, so search and insert follow one path: O(h).',
  tagline: 'Binary search, as a tree',
  hook: { big: 'O(h)', small: 'one root-to-leaf path per search or insert.' },
  terms: [
    { term: 'BST property', def: 'Every key in the left subtree < node < every key in the right subtree.' },
    { term: 'h', def: 'The tree’s height: log n when balanced, n when degenerate.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['tree-traversals', 'binary-search'],
  objectives: [
    'Search and insert in a BST',
    'Validate a BST with min/max bounds',
    'Explain why sorted insertion order is bad',
  ],
  concepts: ['bst'],
  steps: {
    understand: [
      p('At each node, compare the key: smaller goes left, larger goes right. Each step discards a whole subtree, like binary search discards half an array. Inorder traversal of a BST visits the keys in sorted order.'),
      table(['Insert order', 'Shape', 'Height'], [['5 3 8 1 4 9', 'bushy', '3'], ['1 3 4 5 8 9', 'a chain to the right', '6']]),
      key('Validate with bounds', 'Checking only parent vs child is wrong: every node must fit inside a (low, high) window inherited from all its ancestors.'),
    ],
    logic: [
      ul([
        'search: while t != null, go left or right; equal means found.',
        'insert: recurse to the null spot and return a new node there.',
        'valid(t, lo, hi): lo < t.val < hi, then left gets (lo, t.val) and right gets (t.val, hi).',
      ]),
      warn('Bounds overflow', 'Use long bounds (or null for “no bound”) so a node holding Integer.MAX_VALUE still validates.'),
    ],
    java: [
      java('Insert, search, validate', String.raw`public class Main {
${NODE}

    static TreeNode insert(TreeNode t, int x) {
        if (t == null) return new TreeNode(x);
        if (x < t.val) t.left = insert(t.left, x);
        else if (x > t.val) t.right = insert(t.right, x);
        return t;
    }

    static boolean contains(TreeNode t, int x) {
        while (t != null) {
            if (x == t.val) return true;
            t = x < t.val ? t.left : t.right;
        }
        return false;
    }

    static boolean valid(TreeNode t, long lo, long hi) {
        if (t == null) return true;
        if (t.val <= lo || t.val >= hi) return false;
        return valid(t.left, lo, t.val) && valid(t.right, t.val, hi);
    }

    static void in(TreeNode t, StringBuilder sb) { if (t == null) return; in(t.left, sb); sb.append(t.val).append(' '); in(t.right, sb); }

    public static void main(String[] args) {
        TreeNode root = null;
        for (int x : new int[]{5, 3, 8, 1, 4, 9}) root = insert(root, x);
        StringBuilder sb = new StringBuilder();
        in(root, sb);
        System.out.println(sb.toString().trim());
        System.out.println(contains(root, 4) + " " + contains(root, 6));
        System.out.println(valid(root, Long.MIN_VALUE, Long.MAX_VALUE));
        root.left.right.val = 7;                 // 4 becomes 7, inside 5's left subtree
        System.out.println(valid(root, Long.MIN_VALUE, Long.MAX_VALUE));
    }
}`, '1 3 4 5 8 9\ntrue false\ntrue\nfalse'),
    ],
    dryrun: [
      trace(['Node', 'Compare 6', 'Go'], [['5', '6 > 5', 'right'], ['8', '6 < 8', 'left'], ['null', '–', 'not found']], 'contains(6) on 5 → (3 → 1, 4), (8 → –, 9)'),
      q(choice('bn-dry-1', 'After changing 4 to 7, why is the tree invalid even though 7 > 3 (its parent)?', ['It isn’t', '7 sits in 5’s left subtree, so it must be < 5', '7 is a leaf', 'Duplicates'], 1, 'Every ancestor sets a bound.', 'bst')),
    ],
    complexity: [p('Search and insert: O(h), where h is log n for a balanced tree and n for a chain. Validation visits all n nodes.')],
    practise: [
      q(choice('bn-p-1', 'Inserting 1, 2, 3, …, n in order gives a tree of height…', ['log n', 'n', '√n', '2'], 1, 'Each key becomes the right child of the last.', 'bst')),
      q(choice('bn-p-2', 'Inorder traversal of a BST gives…', ['insertion order', 'sorted order', 'reverse order', 'level order'], 1, 'Left < node < right at every node.', 'bst')),
    ],
  },
  mistakes: [
    'Validating only parent–child pairs.',
    'int bounds that break on Integer.MIN_VALUE / MAX_VALUE.',
    'Forgetting to assign the result of the recursive insert (t.left = insert(...)).',
  ],
  interview: [{ q: 'Validate a BST without bounds?', a: 'Inorder traversal must be strictly increasing: keep the previous value and compare.' }],
  problems: [
    problem({
      id: 'bn-insert', title: 'Insert into a BST', difficulty: 'medium', concepts: ['bst'],
      statement: 'Insert val (not already present) as a new leaf in the standard BST position. Return the root.',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'insertIntoBST', params: [['root', 'TreeNode'], ['val', 'int']], returns: 'TreeNode' },
      tests: [
        { args: [[4, 2, 7, 1, 3], 5], expect: [4, 2, 7, 1, 3, 5], sample: true }, { args: [[], 5], expect: [5], note: 'empty tree' },
        { args: [[40, 20, 60, 10, 30, 50, 70], 25], expect: [40, 20, 60, 10, 30, 50, 70, null, null, 25] }, { args: [[2], 1], expect: [2, 1] }, { args: [[2], 3], expect: [2, null, 3] },
      ],
      hints: ['Walk down as if searching.', 'The null spot you reach is where it goes.', 'Recursively: t.left = insert(t.left, val), and return t.'],
      approaches: [{ title: 'Recursive insert', idea: 'Return the (possibly new) subtree root.', code: String.raw`class Solution {
    public TreeNode insertIntoBST(TreeNode root, int val) {
        if (root == null) return new TreeNode(val);
        if (val < root.val) root.left = insertIntoBST(root.left, val);
        else root.right = insertIntoBST(root.right, val);
        return root;
    }
}`, time: 'O(h)', space: 'O(h)' }],
      expected: { time: 'O(h)', space: 'O(h)' },
    }),
    problem({
      id: 'bn-validate', title: 'Validate a BST', difficulty: 'medium', concepts: ['bst'],
      statement: 'Return true if the tree is a valid BST (strict: no duplicates).',
      constraints: ['1 ≤ n ≤ 10⁴', 'values span the full int range'],
      sig: { name: 'isValidBST', params: [['root', 'TreeNode']], returns: 'boolean' },
      tests: [
        { args: [[2, 1, 3]], expect: true, sample: true }, { args: [[5, 1, 4, null, null, 3, 6]], expect: false },
        { args: [[5, 4, 6, null, null, 3, 7]], expect: false, note: '3 is below 6 but in 5’s right subtree' }, { args: [[1, 1]], expect: false, note: 'duplicate' }, { args: [[2147483647]], expect: true },
      ],
      hints: ['Each node must lie in an open interval (lo, hi).', 'Going left tightens hi; going right tightens lo.', 'Use long bounds.'],
      approaches: [
        { title: 'Bounds', idea: 'Pass the allowed window down.', code: String.raw`class Solution {
    public boolean isValidBST(TreeNode root) {
        return ok(root, Long.MIN_VALUE, Long.MAX_VALUE);
    }

    private boolean ok(TreeNode t, long lo, long hi) {
        if (t == null) return true;
        if (t.val <= lo || t.val >= hi) return false;
        return ok(t.left, lo, t.val) && ok(t.right, t.val, hi);
    }
}`, time: 'O(n)', space: 'O(h)' },
        { title: 'Inorder increasing', idea: 'Inorder must be strictly increasing.', code: String.raw`class Solution {
    private Integer prev;

    public boolean isValidBST(TreeNode root) {
        prev = null;
        return in(root);
    }

    private boolean in(TreeNode t) {
        if (t == null) return true;
        if (!in(t.left)) return false;
        if (prev != null && t.val <= prev) return false;
        prev = t.val;
        return in(t.right);
    }
}`, time: 'O(n)', space: 'O(h)' },
      ],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bn-a-1', 'Searching a balanced BST of 10⁶ keys takes about…', ['20 steps', '1000 steps', '10⁶ steps', '1 step'], 0, 'log₂ 10⁶ ≈ 20.', 'bst'),
      choice('bn-a-2', 'Where does 6 go when inserted into 5 → (3, 8)?', ['5’s left', '3’s right', '8’s left', '8’s right'], 2, '6 > 5, then 6 < 8.', 'bst'),
      choice('bn-a-3', 'Is 10 → (5 → (–, 12), 15) a valid BST?', ['Yes', 'No'], 1, '12 is in 10’s left subtree.', 'bst'),
      choice('bn-a-4', 'Worst-case search in an unbalanced BST is…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 2, 'The tree can be a chain.', 'bst'),
    ],
    problems: ['bn-validate'],
  },
  takeaways: [
    'Left < node < right, at every level.',
    'Search and insert are O(h).',
    'Validate with inherited bounds or an increasing inorder.',
  ],
  sources: [{ title: 'CLRS, 4th ed., Chapter 12 (Binary search trees)' }],
}

export const bstDelete: Topic = {
  id: 'bst-delete',
  title: 'Delete',
  summary: 'Removing a key has three cases: a leaf, a node with one child, and a node with two children (replace it with its inorder successor).',
  tagline: 'Three cases, one successor',
  hook: { big: '3 cases', small: 'and only the two-children case needs thought.' },
  terms: [
    { term: 'Inorder successor', def: 'The next larger key: the leftmost node of the right subtree.' },
    { term: 'Predecessor', def: 'The next smaller key: the rightmost node of the left subtree.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['bst-basics'],
  objectives: [
    'Delete a leaf and a one-child node',
    'Delete a two-children node via its successor',
    'Trim a BST to a range',
  ],
  concepts: ['bst'],
  steps: {
    understand: [
      table(['Case', 'What to do'], [['Leaf', 'return null'], ['One child', 'return that child (it takes the node’s place)'], ['Two children', 'copy the successor’s key into the node, then delete the successor from the right subtree']]),
      key('Why the successor works', 'It’s larger than everything on the left and smaller than everything else on the right, so it can sit where the deleted key was. It has no left child, so deleting it is an easy case.'),
    ],
    logic: [
      ul([
        'Recurse to the node, assigning results back: t.left = delete(t.left, key).',
        'Found: if left is null return right; if right is null return left.',
        'Else s = leftmost of t.right; t.val = s.val; t.right = delete(t.right, s.val).',
      ]),
      warn('Re-link', 'Deletion changes the subtree root, so every recursive call must assign its result back to the parent’s pointer.'),
    ],
    java: [
      java('All three cases', String.raw`public class Main {
${NODE}

    static TreeNode insert(TreeNode t, int x) {
        if (t == null) return new TreeNode(x);
        if (x < t.val) t.left = insert(t.left, x); else t.right = insert(t.right, x);
        return t;
    }

    static TreeNode delete(TreeNode t, int key) {
        if (t == null) return null;
        if (key < t.val) t.left = delete(t.left, key);
        else if (key > t.val) t.right = delete(t.right, key);
        else {
            if (t.left == null) return t.right;
            if (t.right == null) return t.left;
            TreeNode s = t.right;
            while (s.left != null) s = s.left;
            t.val = s.val;
            t.right = delete(t.right, s.val);
        }
        return t;
    }

    static String in(TreeNode t) { return t == null ? "" : in(t.left) + t.val + " " + in(t.right); }

    public static void main(String[] args) {
        TreeNode root = null;
        for (int x : new int[]{50, 30, 70, 20, 40, 60, 80}) root = insert(root, x);
        root = delete(root, 20);                 // leaf
        System.out.println(in(root) + "root=" + root.val);
        root = delete(root, 30);                 // one child (40)
        System.out.println(in(root) + "root=" + root.val);
        root = delete(root, 50);                 // two children: successor 60
        System.out.println(in(root) + "root=" + root.val);
    }
}`, '30 40 50 60 70 80 root=50\n40 50 60 70 80 root=50\n40 60 70 80 root=60'),
    ],
    dryrun: [
      trace(['Step', 'Tree'], [['start', '50 → (40), (70 → 60, 80)'], ['delete 50: successor = leftmost of right = 60', 'copy 60 into the root'], ['delete 60 from the right subtree (a leaf)', '60 → (40), (70 → –, 80)']]),
      q(choice('bdl-dry-1', 'Why can the successor always be deleted easily?', ['It’s a leaf or has only a right child', 'It’s the root', 'It has two children', 'It’s the smallest key'], 0, 'Being leftmost, it has no left child.', 'bst')),
    ],
    complexity: [p('O(h): one path down to the node and one more down to its successor.')],
    practise: [
      q(choice('bdl-p-1', 'The inorder successor of a node with a right subtree is…', ['its parent', 'the leftmost node of its right subtree', 'its right child always', 'the root'], 1, 'The smallest key larger than it.', 'bst')),
      q(choice('bdl-p-2', 'Deleting a node with one child…', ['needs the successor', 'replaces it with that child', 'is impossible', 'rebuilds the tree'], 1, 'The child moves up into its place.', 'bst')),
    ],
  },
  mistakes: [
    'Not assigning the recursive result back.',
    'Copying the successor but deleting from the wrong subtree.',
    'Losing the subtree when a one-child node is removed.',
  ],
  interview: [{ q: 'Delete without copying values (keys are big objects)?', a: 'Detach the successor and relink it into the deleted node’s position: it takes over both children. Same O(h).' }],
  problems: [
    problem({
      id: 'bdl-delete', title: 'Delete a node', difficulty: 'medium', concepts: ['bst'],
      statement: 'Delete key from the BST if present and return the root. When the node has two children, replace its value with its inorder successor (the smallest key in its right subtree) and delete that successor.',
      constraints: ['0 ≤ n ≤ 10⁴', 'unique values'],
      sig: { name: 'deleteNode', params: [['root', 'TreeNode'], ['key', 'int']], returns: 'TreeNode' },
      tests: [
        { args: [[5, 3, 6, 2, 4, null, 7], 3], expect: [5, 4, 6, 2, null, null, 7], sample: true }, { args: [[5, 3, 6, 2, 4, null, 7], 0], expect: [5, 3, 6, 2, 4, null, 7], note: 'key missing' },
        { args: [[5, 3, 6, 2, 4, null, 7], 5], expect: [6, 3, 7, 2, 4], note: 'delete the root' }, { args: [[5, 3, 6, 2, 4, null, 7], 7], expect: [5, 3, 6, 2, 4] }, { args: [[1], 1], expect: [] },
      ],
      hints: ['Find the node recursively, assigning results back.', 'Zero or one child: return the other side.', 'Two children: copy the successor’s value, then delete it from the right subtree.'],
      approaches: [{ title: 'Successor replacement', idea: 'Reduce the hard case to an easy one.', code: String.raw`class Solution {
    public TreeNode deleteNode(TreeNode t, int key) {
        if (t == null) return null;
        if (key < t.val) t.left = deleteNode(t.left, key);
        else if (key > t.val) t.right = deleteNode(t.right, key);
        else {
            if (t.left == null) return t.right;
            if (t.right == null) return t.left;
            TreeNode s = t.right;
            while (s.left != null) s = s.left;
            t.val = s.val;
            t.right = deleteNode(t.right, s.val);
        }
        return t;
    }
}`, time: 'O(h)', space: 'O(h)' }],
      expected: { time: 'O(h)', space: 'O(h)' },
    }),
    problem({
      id: 'bdl-trim', title: 'Trim a BST', difficulty: 'medium', concepts: ['bst'],
      statement: 'Remove every node whose value is outside [lo, hi], keeping the relative structure of the rest. Return the new root.',
      constraints: ['1 ≤ n ≤ 10⁴', 'unique values'],
      sig: { name: 'trimBST', params: [['root', 'TreeNode'], ['lo', 'int'], ['hi', 'int']], returns: 'TreeNode' },
      tests: [
        { args: [[1, 0, 2], 1, 2], expect: [1, null, 2], sample: true }, { args: [[3, 0, 4, null, 2, null, null, 1], 1, 3], expect: [3, 2, null, 1] },
        { args: [[1], 1, 1], expect: [1] }, { args: [[1, null, 2], 2, 4], expect: [2] }, { args: [[5, 3, 8], 6, 7], expect: [], note: 'nothing survives' },
      ],
      hints: ['If t.val < lo, the whole left subtree is too small too.', 'Then the answer is trim(t.right).', 'Otherwise trim both children and keep t.'],
      approaches: [{ title: 'Recursive trim', idea: 'Skip whole subtrees that are out of range.', code: String.raw`class Solution {
    public TreeNode trimBST(TreeNode t, int lo, int hi) {
        if (t == null) return null;
        if (t.val < lo) return trimBST(t.right, lo, hi);
        if (t.val > hi) return trimBST(t.left, lo, hi);
        t.left = trimBST(t.left, lo, hi);
        t.right = trimBST(t.right, lo, hi);
        return t;
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bdl-a-1', 'Deleting a leaf: the parent’s pointer becomes…', ['the leaf’s value', 'null', 'the root', 'the successor'], 1, 'Nothing takes its place.', 'bst'),
      choice('bdl-a-2', 'In 50 → (30, 70 → (60, 80)), the successor of 50 is…', ['30', '60', '70', '80'], 1, 'Leftmost of the right subtree.', 'bst'),
      choice('bdl-a-3', 'Deletion in a BST costs…', ['O(1)', 'O(h)', 'O(n log n)', 'O(n²)'], 1, 'One or two downward paths.', 'bst'),
      choice('bdl-a-4', 'Could the predecessor be used instead of the successor?', ['Yes', 'No'], 0, 'The rightmost of the left subtree works symmetrically.', 'bst'),
    ],
    problems: ['bdl-delete'],
  },
  takeaways: [
    'Leaf → null; one child → that child.',
    'Two children → copy the successor, delete it below.',
    'Always assign recursive results back.',
  ],
  sources: [{ title: 'Hibbard, “Some combinatorial properties of certain trees” (1962): Hibbard deletion' }],
}

export const bstOrder: Topic = {
  id: 'bst-order',
  title: 'Order queries',
  summary: 'Floor, ceiling, k-th smallest and range sums: the BST’s ordering lets you skip whole subtrees.',
  tagline: 'Sorted data, tree speed',
  hook: { big: 'floor(17)', small: 'the largest key ≤ 17, in one walk down.' },
  terms: [
    { term: 'Floor / ceiling', def: 'Largest key ≤ x / smallest key ≥ x.' },
    { term: 'k-th smallest', def: 'The key at position k in sorted (inorder) order.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['bst-basics'],
  objectives: [
    'Find floor and ceiling in O(h)',
    'Find the k-th smallest by inorder counting',
    'Prune subtrees in range queries',
  ],
  concepts: ['bst'],
  steps: {
    understand: [
      p('Walking down for floor(x): if the node is ≤ x it’s a candidate, and anything better is to its right; if it’s > x, the answer must be on the left. Record candidates as you go. Range queries use the same idea: a node below the range means its left subtree is too, so skip it.'),
      table(['Query', 'Idea', 'Cost'], [['floor / ceiling', 'walk down, remember candidates', 'O(h)'], ['k-th smallest', 'inorder, stop at the k-th', 'O(h + k)'], ['range sum [lo, hi]', 'skip subtrees outside the range', 'O(h + matches)']]),
      key('Faster k-th', 'Store each node’s subtree size; then k-th is O(h): compare k with size(left) + 1 and go left or right.'),
    ],
    logic: [
      ul([
        'floor: t.val == x → x; t.val < x → best = t.val, go right; else go left.',
        'ceiling: mirror image.',
        'k-th: iterative inorder; decrement k at each pop; return at zero.',
      ]),
      warn('No answer', 'floor of a value below the minimum doesn’t exist; return null (Integer) or a sentinel, not 0.'),
    ],
    java: [
      java('Floor, ceiling and k-th', String.raw`import java.util.*;

public class Main {
${NODE}

    static TreeNode insert(TreeNode t, int x) {
        if (t == null) return new TreeNode(x);
        if (x < t.val) t.left = insert(t.left, x); else t.right = insert(t.right, x);
        return t;
    }

    static Integer floor(TreeNode t, int x) {
        Integer best = null;
        while (t != null) {
            if (t.val == x) return x;
            if (t.val < x) { best = t.val; t = t.right; } else t = t.left;
        }
        return best;
    }

    static Integer ceil(TreeNode t, int x) {
        Integer best = null;
        while (t != null) {
            if (t.val == x) return x;
            if (t.val > x) { best = t.val; t = t.left; } else t = t.right;
        }
        return best;
    }

    static int kth(TreeNode root, int k) {
        Deque<TreeNode> st = new ArrayDeque<>();
        TreeNode cur = root;
        while (true) {
            while (cur != null) { st.push(cur); cur = cur.left; }
            cur = st.pop();
            if (--k == 0) return cur.val;
            cur = cur.right;
        }
    }

    public static void main(String[] args) {
        TreeNode root = null;
        for (int x : new int[]{20, 10, 30, 5, 15, 25, 35}) root = insert(root, x);
        System.out.println(floor(root, 17) + " " + ceil(root, 17) + " " + floor(root, 4) + " " + ceil(root, 36));
        System.out.println(kth(root, 3) + " " + kth(root, 7));
    }
}`, '15 20 null null\n15 35'),
    ],
    dryrun: [
      trace(['Node', 'vs 17', 'best', 'Go'], [['20', '20 > 17', '–', 'left'], ['10', '10 < 17', '10', 'right'], ['15', '15 < 17', '15', 'right'], ['null', '–', '15', 'stop']], 'floor(17)'),
      q(choice('bor-dry-1', 'What would ceil(17) visit?', ['20 only', '20, 10, 15', '20, 30', '10, 15'], 1, 'Same path; 20 is recorded at the first step.', 'bst')),
    ],
    complexity: [p('floor/ceiling: O(h). k-th by inorder: O(h + k). With subtree sizes: O(h).')],
    practise: [
      q(choice('bor-p-1', 'Range sum [10, 15]: at a node with value 5, you…', ['visit both children', 'skip its left subtree', 'skip its right subtree', 'stop'], 1, 'Everything left of 5 is smaller still.', 'bst')),
      q(choice('bor-p-2', 'Keys 5 10 15 20 25 30 35: the 4th smallest is…', ['15', '20', '25', '10'], 1, 'Count in sorted order.', 'bst')),
    ],
  },
  mistakes: [
    'Returning 0 when there is no floor.',
    'Visiting every node in a range query.',
    'Collecting the full inorder list just to read the k-th item.',
  ],
  interview: [{ q: 'k-th smallest when the tree is modified often?', a: 'Augment nodes with subtree sizes, updated on insert/delete: each query is then O(h).' }],
  problems: [
    problem({
      id: 'bor-kth', title: 'K-th smallest in a BST', difficulty: 'medium', concepts: ['bst'],
      statement: 'Return the k-th smallest value (1-indexed).',
      constraints: ['1 ≤ k ≤ n ≤ 10⁴'],
      sig: { name: 'kthSmallest', params: [['root', 'TreeNode'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 1, 4, null, 2], 1], expect: 1, sample: true }, { args: [[5, 3, 6, 2, 4, null, null, 1], 3], expect: 3 }, { args: [[1], 1], expect: 1 },
        { args: [[3, 1, 4, null, 2], 4], expect: 4, note: 'k = n' }, { args: [[5, 3, 6, 2, 4, null, null, 1], 6], expect: 6 },
      ],
      hints: ['Inorder is sorted.', 'Count as you pop nodes.', 'Stop as soon as the count reaches k.'],
      approaches: [{ title: 'Iterative inorder', idea: 'Stop early at the k-th pop.', code: String.raw`import java.util.*;

class Solution {
    public int kthSmallest(TreeNode root, int k) {
        Deque<TreeNode> st = new ArrayDeque<>();
        TreeNode cur = root;
        while (true) {
            while (cur != null) { st.push(cur); cur = cur.left; }
            cur = st.pop();
            if (--k == 0) return cur.val;
            cur = cur.right;
        }
    }
}`, time: 'O(h + k)', space: 'O(h)' }],
      expected: { time: 'O(h + k)', space: 'O(h)' },
    }),
    problem({
      id: 'bor-range-sum', title: 'Range sum of a BST', difficulty: 'easy', concepts: ['bst'],
      statement: 'Return the sum of all values in [lo, hi].',
      constraints: ['1 ≤ n ≤ 2 · 10⁴', 'unique values'],
      sig: { name: 'rangeSumBST', params: [['root', 'TreeNode'], ['lo', 'int'], ['hi', 'int']], returns: 'int' },
      tests: [
        { args: [[10, 5, 15, 3, 7, null, 18], 7, 15], expect: 32, sample: true }, { args: [[10, 5, 15, 3, 7, 13, 18, 1, null, 6], 6, 10], expect: 23 },
        { args: [[1], 1, 1], expect: 1 }, { args: [[10, 5, 15], 16, 20], expect: 0, note: 'nothing in range' }, { args: [[10, 5, 15, 3, 7, null, 18], 0, 100], expect: 58 },
      ],
      hints: ['Below lo: only the right subtree can help.', 'Above hi: only the left subtree.', 'Inside: count it and visit both sides.'],
      approaches: [{ title: 'Pruned DFS', idea: 'Skip subtrees outside the range.', code: String.raw`class Solution {
    public int rangeSumBST(TreeNode t, int lo, int hi) {
        if (t == null) return 0;
        if (t.val < lo) return rangeSumBST(t.right, lo, hi);
        if (t.val > hi) return rangeSumBST(t.left, lo, hi);
        return t.val + rangeSumBST(t.left, lo, hi) + rangeSumBST(t.right, lo, hi);
    }
}`, time: 'O(h + matches)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('bor-a-1', 'Keys {5, 10, 15, 20}: ceiling(12) is…', ['10', '15', '12', 'none'], 1, 'Smallest key ≥ 12.', 'bst'),
      choice('bor-a-2', 'Keys {5, 10, 15, 20}: floor(3) is…', ['5', '0', 'none', '3'], 2, 'Nothing is ≤ 3.', 'bst'),
      choice('bor-a-3', 'Storing subtree sizes makes k-th smallest…', ['O(n)', 'O(h)', 'O(k)', 'O(1)'], 1, 'One comparison per level.', 'bst'),
      choice('bor-a-4', 'Floor walks down; when the node is less than x you…', ['stop', 'record it and go right', 'go left', 'record it and go left'], 1, 'A larger candidate may be on the right.', 'bst'),
    ],
    problems: ['bor-kth'],
  },
  takeaways: [
    'Floor/ceiling: walk down, remember the best candidate.',
    'k-th: inorder with early stop (or subtree sizes).',
    'Range queries prune whole subtrees.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §3.2 (ordered operations)' }],
}

export const avl: Topic = {
  id: 'avl',
  title: 'Balancing: AVL rotations',
  summary: 'An AVL tree keeps every node’s subtree heights within 1 of each other using rotations, so height stays O(log n).',
  tagline: 'Rotate to stay short',
  hook: { big: '1.44 log n', small: 'the worst-case height of an AVL tree.' },
  terms: [
    { term: 'Balance factor', def: 'height(left) − height(right); must stay in {−1, 0, 1}.' },
    { term: 'Rotation', def: 'A local re-link of three nodes that keeps BST order but changes heights.' },
  ],
  minutes: 35,
  difficulty: 'hard',
  prerequisites: ['bst-delete', 'tree-properties'],
  objectives: [
    'Perform left and right rotations',
    'Recognise the four imbalance cases',
    'Insert into an AVL tree',
  ],
  concepts: ['bst', 'balanced-trees'],
  steps: {
    understand: [
      p('A plain BST degrades to a chain on sorted input. AVL trees store a height in each node; after an insert, walk back up and rotate wherever the balance factor reaches ±2. A rotation lifts the taller child into its parent’s place while keeping the inorder sequence.'),
      table(['Case', 'Shape', 'Fix'], [['Left-Left', 'inserted into left child’s left', 'rotate right'], ['Right-Right', 'inserted into right child’s right', 'rotate left'], ['Left-Right', 'left child’s right', 'rotate left at child, then right'], ['Right-Left', 'right child’s left', 'rotate right at child, then left']]),
      key('Other balanced trees', 'Red-black trees (used by Java’s TreeMap) relax the rule to fewer rotations; the guarantee is the same: O(log n) height.'),
    ],
    logic: [
      ul([
        'rotateRight(y): x = y.left; y.left = x.right; x.right = y; update y then x heights.',
        'After inserting below n: update n’s height, compute the balance factor.',
        'bal > 1: if the key went into the left child’s right, rotate that child left first; then rotate n right.',
        'Mirror for bal < −1.',
      ]),
      warn('Height order', 'Update the lower node’s height before the upper one after a rotation.'),
    ],
    java: [
      java('AVL insert', String.raw`public class Main {
    static class Node { int key, h = 1; Node left, right; Node(int k) { key = k; } }

    static int h(Node n) { return n == null ? 0 : n.h; }
    static void fix(Node n) { n.h = 1 + Math.max(h(n.left), h(n.right)); }
    static Node rotRight(Node y) { Node x = y.left; y.left = x.right; x.right = y; fix(y); fix(x); return x; }
    static Node rotLeft(Node x) { Node y = x.right; x.right = y.left; y.left = x; fix(x); fix(y); return y; }

    static Node insert(Node n, int k) {
        if (n == null) return new Node(k);
        if (k < n.key) n.left = insert(n.left, k);
        else if (k > n.key) n.right = insert(n.right, k);
        else return n;
        fix(n);
        int bal = h(n.left) - h(n.right);
        if (bal > 1) { if (k > n.left.key) n.left = rotLeft(n.left); return rotRight(n); }
        if (bal < -1) { if (k < n.right.key) n.right = rotRight(n.right); return rotLeft(n); }
        return n;
    }

    static String pre(Node n) { return n == null ? "" : n.key + " " + pre(n.left) + pre(n.right); }

    public static void main(String[] args) {
        Node a = null;
        for (int k = 1; k <= 7; k++) a = insert(a, k);
        System.out.println(pre(a).trim() + " | height " + a.h);
        Node b = null;
        for (int k : new int[]{10, 20, 30, 40, 50, 25}) b = insert(b, k);
        System.out.println(pre(b).trim() + " | height " + b.h);
    }
}`, '4 2 1 3 6 5 7 | height 3\n30 20 10 25 40 50 | height 3'),
    ],
    dryrun: [
      trace(['Insert', 'Imbalance', 'Fix', 'Tree (preorder)'], [['10 20 30', '10: −2 (Right-Right)', 'rotate left at 10', '20 10 30'], ['40 50', '30: −2 (Right-Right)', 'rotate left at 30', '20 10 40 30 50'], ['25', '20: −2, 25 went to 40’s left (Right-Left)', 'right at 40, then left at 20', '30 20 10 25 40 50']]),
      q(choice('avl-dry-1', 'Inserting 1, 2, 3 into an empty AVL tree triggers…', ['no rotation', 'one left rotation', 'one right rotation', 'a double rotation'], 1, 'A Right-Right case at 1.', 'balanced-trees')),
    ],
    complexity: [p('Height ≤ about 1.44 log₂ n, so search, insert and delete are O(log n). Insert needs at most one (single or double) rotation.')],
    practise: [
      q(choice('avl-p-1', 'Inserting 3, 1, 2 is which case?', ['Left-Left', 'Left-Right', 'Right-Left', 'Right-Right'], 1, '2 goes into 3’s left child’s right.', 'balanced-trees')),
      q(choice('avl-p-2', 'Which Java class is backed by a red-black tree?', ['HashMap', 'TreeMap', 'ArrayList', 'PriorityQueue'], 1, 'TreeMap keeps keys sorted with O(log n) operations.', 'balanced-trees')),
    ],
  },
  mistakes: [
    'Updating heights in the wrong order after a rotation.',
    'Handling only single rotations (missing Left-Right and Right-Left).',
    'Forgetting to return the new subtree root from a rotation.',
  ],
  interview: [{ q: 'AVL or red-black?', a: 'AVL is more strictly balanced (faster lookups); red-black does fewer rotations on updates. Standard libraries usually choose red-black.' }],
  problems: [
    problem({
      id: 'avl-height', title: 'Height after AVL inserts', difficulty: 'hard', concepts: ['balanced-trees'],
      statement: 'Insert the keys into an empty AVL tree in order (duplicates are ignored). Return the final height in nodes.',
      constraints: ['1 ≤ n ≤ 5000'],
      sig: { name: 'avlHeight', params: [['keys', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3, 4, 5, 6, 7]], expect: 3, sample: true }, { args: [[10, 20, 30, 40, 50, 25]], expect: 3 }, { args: [[5]], expect: 1 },
        { args: [[3, 2, 1]], expect: 2 }, { args: [range(1, 15)], expect: 4, note: 'sorted input stays balanced' }, { args: [[2, 2, 2]], expect: 1, note: 'duplicates ignored' },
      ],
      hints: ['Store a height in every node.', 'After inserting below a node, update its height and check the balance factor.', 'Use single or double rotations for the four cases.'],
      approaches: [{ title: 'AVL tree', idea: 'Rebalance on the way back up.', code: String.raw`class Solution {
    static class Node { int key, h = 1; Node left, right; Node(int k) { key = k; } }

    public int avlHeight(int[] keys) {
        Node root = null;
        for (int k : keys) root = insert(root, k);
        return h(root);
    }

    private int h(Node n) { return n == null ? 0 : n.h; }
    private void fix(Node n) { n.h = 1 + Math.max(h(n.left), h(n.right)); }
    private Node rotRight(Node y) { Node x = y.left; y.left = x.right; x.right = y; fix(y); fix(x); return x; }
    private Node rotLeft(Node x) { Node y = x.right; x.right = y.left; y.left = x; fix(x); fix(y); return y; }

    private Node insert(Node n, int k) {
        if (n == null) return new Node(k);
        if (k < n.key) n.left = insert(n.left, k);
        else if (k > n.key) n.right = insert(n.right, k);
        else return n;
        fix(n);
        int bal = h(n.left) - h(n.right);
        if (bal > 1) { if (k > n.left.key) n.left = rotLeft(n.left); return rotRight(n); }
        if (bal < -1) { if (k < n.right.key) n.right = rotRight(n.right); return rotLeft(n); }
        return n;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'avl-check', title: 'Is it an AVL tree?', difficulty: 'medium', concepts: ['balanced-trees', 'bst'],
      statement: 'Return true if the tree is a valid BST (strict) and every node’s subtree heights differ by at most 1.',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'isAvl', params: [['root', 'TreeNode']], returns: 'boolean' },
      tests: [
        { args: [[2, 1, 3]], expect: true, sample: true }, { args: [[3, 2, null, 1]], expect: false, note: 'unbalanced' }, { args: [[2, 3, 1]], expect: false, note: 'not a BST' },
        { args: [[]], expect: true }, { args: [[5, 3, 8, 1, 4, 7, 9, 0]], expect: true },
      ],
      hints: ['Two checks: ordering and balance.', 'Bounds check for the BST part.', 'Height-or-−1 for the balance part.'],
      approaches: [{ title: 'Two passes', idea: 'Validate order, then balance.', code: String.raw`class Solution {
    public boolean isAvl(TreeNode root) {
        return ordered(root, Long.MIN_VALUE, Long.MAX_VALUE) && height(root) >= 0;
    }

    private boolean ordered(TreeNode t, long lo, long hi) {
        if (t == null) return true;
        if (t.val <= lo || t.val >= hi) return false;
        return ordered(t.left, lo, t.val) && ordered(t.right, t.val, hi);
    }

    private int height(TreeNode t) {
        if (t == null) return 0;
        int l = height(t.left); if (l < 0) return -1;
        int r = height(t.right); if (r < 0) return -1;
        return Math.abs(l - r) > 1 ? -1 : 1 + Math.max(l, r);
    }
}`, time: 'O(n)', space: 'O(h)' }],
      expected: { time: 'O(n)', space: 'O(h)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('avl-a-1', 'An AVL node’s balance factor must be in…', ['{0}', '{−1, 0, 1}', '{−2 … 2}', 'any range'], 1, 'Heights differ by at most 1.', 'balanced-trees'),
      choice('avl-a-2', 'A rotation changes…', ['the inorder sequence', 'heights, but not the inorder sequence', 'the keys', 'nothing'], 1, 'BST order is preserved.', 'balanced-trees'),
      output('avl-a-3', 'What does this print? (minimum nodes in an AVL tree of height h: N(h) = N(h−1) + N(h−2) + 1)', 'int[] n = new int[7];\nn[1] = 1; n[2] = 2;\nfor (int h = 3; h < 7; h++) n[h] = n[h - 1] + n[h - 2] + 1;\nSystem.out.println(n[6]);', '20', '1, 2, 4, 7, 12, 20: Fibonacci-like growth, so height is O(log n).', 'balanced-trees'),
      choice('avl-a-4', 'Inserting 30, 10, 20 needs…', ['a right rotation', 'a left rotation', 'left at 10, then right at 30', 'nothing'], 2, 'Left-Right case.', 'balanced-trees'),
    ],
    problems: ['avl-height'],
  },
  takeaways: [
    'Balance factor in {−1, 0, 1} keeps height O(log n).',
    'Four cases: two single, two double rotations.',
    'Rotations keep the inorder order.',
  ],
  sources: [{ title: 'Adelson-Velsky & Landis, “An algorithm for the organization of information” (1962)' }],
}

export const treemap: Topic = {
  id: 'treemap',
  title: 'TreeMap and TreeSet',
  summary: 'Java’s balanced BSTs: sorted keys with floor, ceiling, first, last and range views, all in O(log n).',
  tagline: 'A sorted map, ready to use',
  hook: { big: 'floorKey', small: 'turns many “find the nearest” problems into one line.' },
  terms: [
    { term: 'NavigableMap', def: 'TreeMap’s interface: floorKey, ceilingKey, lowerKey, higherKey, headMap, tailMap.' },
    { term: 'TreeSet', def: 'A sorted set backed by a TreeMap.' },
  ],
  minutes: 20,
  difficulty: 'medium',
  prerequisites: ['avl', 'collections-tour'],
  objectives: [
    'Use TreeMap and TreeSet navigation methods',
    'Choose between HashMap and TreeMap',
    'Solve interval and nearest-value problems',
  ],
  concepts: ['bst', 'treemap'],
  steps: {
    understand: [
      table(['Method', 'Returns', 'Cost'], [
        ['floorKey(x) / ceilingKey(x)', 'largest ≤ x / smallest ≥ x, or null', 'O(log n)'],
        ['lowerKey(x) / higherKey(x)', 'largest < x / smallest > x, or null', 'O(log n)'],
        ['firstKey() / lastKey()', 'min / max', 'O(log n)'],
        ['headMap(x) / tailMap(x)', 'views of keys < x / ≥ x', 'O(log n) to create'],
        ['pollFirstEntry()', 'removes and returns the min', 'O(log n)'],
      ]),
      key('HashMap or TreeMap?', 'HashMap is O(1) but unordered. Use TreeMap only when you need order: sorted iteration, nearest keys, ranges.'),
    ],
    logic: [
      ul([
        'Navigation methods return null when nothing qualifies: use Integer, not int.',
        'Custom order: new TreeMap<>(Comparator.reverseOrder()).',
        'Interval booking: store start → end; a new [s, e) clashes if floor’s end > s or ceiling’s start < e.',
      ]),
      warn('Unboxing null', 'int x = map.floorKey(5) throws NullPointerException when there is no floor.'),
    ],
    java: [
      java('Navigating a TreeMap and TreeSet', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        TreeMap<Integer, String> m = new TreeMap<>();
        m.put(30, "c"); m.put(10, "a"); m.put(20, "b"); m.put(40, "d");
        System.out.println(m);
        System.out.println(m.floorKey(25) + " " + m.ceilingKey(25) + " " + m.lowerKey(10) + " " + m.higherKey(40));
        System.out.println(m.headMap(30) + " " + m.tailMap(30, false));
        System.out.println(m.firstKey() + " " + m.lastEntry().getValue());

        TreeSet<Integer> s = new TreeSet<>(List.of(5, 1, 9, 3));
        System.out.println(s.pollFirst() + " " + s.descendingSet());
    }
}`, '{10=a, 20=b, 30=c, 40=d}\n20 30 null null\n{10=a, 20=b} {40=d}\n10 d\n1 [9, 5, 3]'),
    ],
    dryrun: [
      trace(['Booking', 'floor (start ≤ s)', 'ceiling (start ≥ s)', 'Result'], [['[10, 20)', '–', '–', 'accept'], ['[15, 25)', '10 → ends 20 > 15', '–', 'reject'], ['[20, 30)', '10 → ends 20 ≤ 20', '–', 'accept']], 'calendar with a TreeMap start → end'),
      q(choice('tm-dry-1', 'Would [5, 10) be accepted after those?', ['Yes: ceiling start 10 is not < 10', 'No: it touches 10', 'No: floor clashes', 'Only if empty'], 0, 'Half-open intervals may touch.', 'treemap')),
    ],
    complexity: [p('Every navigation, insert and delete is O(log n); iterating all keys in order is O(n).')],
    practise: [
      q(output('tm-p-1', 'What does this print?', 'java.util.TreeSet<Integer> s = new java.util.TreeSet<>(java.util.List.of(2, 8, 4, 6));\nSystem.out.println(s.ceiling(5) + " " + s.lower(2) + " " + s.headSet(6));', '6 null [2, 4]', 'ceiling(5) = 6; nothing below 2; headSet is exclusive.', 'treemap')),
      q(choice('tm-p-2', 'You need counts per word, printed alphabetically. Use…', ['HashMap then sort', 'TreeMap', 'Either works; TreeMap keeps it sorted as you go', 'ArrayList'], 2, 'Both are valid; TreeMap avoids the separate sort.', 'treemap')),
    ],
  },
  mistakes: [
    'Unboxing a null result into int.',
    'Using TreeMap when HashMap would do (slower for no reason).',
    'Forgetting headMap is exclusive and tailMap inclusive by default.',
  ],
  interview: [{ q: 'Count of keys in a range [a, b]?', a: 'subMap(a, true, b, true).size() is O(size) in Java. For O(log n), use a Fenwick tree over compressed keys or an order-statistic tree.' }],
  problems: [
    problem({
      id: 'tm-calendar', title: 'Booking calendar', difficulty: 'medium', concepts: ['treemap'],
      statement: 'Process bookings [start, end) in order. Accept one if it doesn’t overlap any accepted booking. Return whether each was accepted.',
      constraints: ['1 ≤ n ≤ 1000', '0 ≤ start < end ≤ 10⁹'],
      sig: { name: 'book', params: [['bookings', 'int[][]']], returns: 'boolean[]' },
      tests: [
        { args: [[[10, 20], [15, 25], [20, 30]]], expect: [true, false, true], sample: true }, { args: [[[1, 2]]], expect: [true] },
        { args: [[[5, 10], [1, 5], [4, 6]]], expect: [true, true, false] }, { args: [[[1, 10], [2, 3], [10, 11], [0, 1]]], expect: [true, false, true, true] },
        { args: [[[3, 4], [3, 4]]], expect: [true, false], note: 'identical booking' },
      ],
      hints: ['Keep accepted bookings in a TreeMap start → end.', 'Check the booking starting just before s, and the one starting at or after s.', 'Clash if the earlier one ends after s, or the later one starts before e.'],
      approaches: [{ title: 'TreeMap neighbours', idea: 'Only two neighbours can overlap.', code: String.raw`import java.util.*;

class Solution {
    public boolean[] book(int[][] bookings) {
        TreeMap<Integer, Integer> cal = new TreeMap<>();
        boolean[] out = new boolean[bookings.length];
        for (int i = 0; i < bookings.length; i++) {
            int s = bookings[i][0], e = bookings[i][1];
            Map.Entry<Integer, Integer> before = cal.floorEntry(s);
            Integer after = cal.ceilingKey(s);
            if ((before == null || before.getValue() <= s) && (after == null || after >= e)) {
                cal.put(s, e);
                out[i] = true;
            }
        }
        return out;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'tm-nearby', title: 'Nearby almost-duplicate', difficulty: 'hard', concepts: ['treemap', 'sliding-window'],
      statement: 'Return true if there are indices i ≠ j with |i − j| ≤ k and |a[i] − a[j]| ≤ t.',
      constraints: ['2 ≤ n ≤ 10⁵', '1 ≤ k ≤ 10⁵', '0 ≤ t ≤ 10⁹', 'values span the full int range'],
      sig: { name: 'nearby', params: [['a', 'int[]'], ['k', 'int'], ['t', 'int']], returns: 'boolean' },
      tests: [
        { args: [[1, 2, 3, 1], 3, 0], expect: true, sample: true }, { args: [[1, 5, 9, 1, 5, 9], 2, 3], expect: false }, { args: [[1, 2], 1, 1], expect: true },
        { args: [[2147483647, -2147483648], 1, 1], expect: false, note: 'difference overflows int' }, { args: [[4, 1, 6, 3], 100, 1], expect: true },
      ],
      hints: ['Keep the last k values in a sorted set.', 'For a[i], the smallest value ≥ a[i] − t must also be ≤ a[i] + t.', 'Use long to avoid overflow; remove a[i − k] as the window slides.'],
      approaches: [{ title: 'Sliding TreeSet', idea: 'ceiling finds the nearest candidate.', code: String.raw`import java.util.*;

class Solution {
    public boolean nearby(int[] a, int k, int t) {
        TreeSet<Long> win = new TreeSet<>();
        for (int i = 0; i < a.length; i++) {
            Long c = win.ceiling((long) a[i] - t);
            if (c != null && c <= (long) a[i] + t) return true;
            win.add((long) a[i]);
            if (i >= k) win.remove((long) a[i - k]);
        }
        return false;
    }
}`, time: 'O(n log k)', space: 'O(k)' }],
      expected: { time: 'O(n log k)', space: 'O(k)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('tm-a-1', 'TreeMap.get costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 1, 'Balanced tree lookup.', 'treemap'),
      choice('tm-a-2', 'floorKey(x) returns…', ['smallest key ≥ x', 'largest key ≤ x', 'largest key < x', 'the first key'], 1, 'Floor: at most x.', 'treemap'),
      output('tm-a-3', 'What does this print?', 'java.util.TreeMap<String, Integer> m = new java.util.TreeMap<>();\nm.put("pear", 1); m.put("apple", 2); m.put("fig", 3);\nSystem.out.println(m.firstKey() + " " + m.higherKey("fig"));', 'apple pear', 'Keys sorted: apple, fig, pear.', 'treemap'),
      choice('tm-a-4', 'You only need fast lookups by key, no ordering. Choose…', ['TreeMap', 'HashMap', 'TreeSet', 'LinkedList'], 1, 'O(1) average beats O(log n).', 'treemap'),
    ],
    problems: ['tm-calendar'],
  },
  takeaways: [
    'TreeMap/TreeSet: sorted, O(log n), with nearest-key queries.',
    'Results can be null: use wrapper types.',
    'Use them only when you need order.',
  ],
  sources: [{ title: 'Java SE 17 API: TreeMap', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/TreeMap.html' }],
}

export const BST = [bstBasics, bstDelete, bstOrder, avl, treemap]
