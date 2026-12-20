import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const llBasics: Topic = {
  id: 'll-basics',
  title: 'Singly linked lists',
  summary: 'Nodes holding a value and a reference to the next node: traverse, insert, delete, and the dummy-head trick.',
  tagline: 'Follow the arrows',
  hook: { big: 'O(1)', small: 'to insert after a node you hold, but O(n) to find the k-th one.' },
  terms: [
    { term: 'Node', def: 'An object with val and next.' },
    { term: 'Head', def: 'The first node; the list is reached only through it.' },
    { term: 'Dummy head', def: 'A placeholder node before the real head, so the first node needs no special case.' },
  ],
  minutes: 30,
  difficulty: 'easy',
  prerequisites: ['memory-references', 'classes-objects'],
  objectives: [
    'Traverse, count and search a linked list',
    'Insert and delete nodes by rewiring next',
    'Use a dummy head to simplify edge cases',
  ],
  concepts: ['linked-lists'],
  steps: {
    understand: [
      p('A linked list is a chain of nodes: head → 1 → 2 → 3 → null. There’s no index: to reach the k-th node you follow next k times. In exchange, inserting or removing next to a node you already hold is O(1): just change references.'),
      table(['Operation', 'Array', 'Linked list'], [
        ['Access k-th', 'O(1)', 'O(k)'],
        ['Insert/delete at front', 'O(n)', 'O(1)'],
        ['Insert/delete after a known node', 'O(n)', 'O(1)'],
        ['Search', 'O(n)', 'O(n)'],
      ]),
      key('Dummy head', 'ListNode dummy = new ListNode(0, head). Now every real node has a predecessor, deleting the head is like deleting any node, and the answer is dummy.next.'),
    ],
    logic: [
      ul([
        'Traverse: for (ListNode p = head; p != null; p = p.next).',
        'Insert after p: node.next = p.next; p.next = node (in that order).',
        'Delete after p: p.next = p.next.next.',
        'To delete a node you need its predecessor: walk with p.next.',
      ]),
      warn('Order of rewiring', 'Setting p.next = node first loses the rest of the list. Link the new node to p.next before changing p.next.'),
    ],
    java: [
      java('Build, insert, delete', String.raw`public class Main {
    static class ListNode { int val; ListNode next; ListNode(int v, ListNode n) { val = v; next = n; } }

    static String show(ListNode h) {
        StringBuilder sb = new StringBuilder();
        for (ListNode p = h; p != null; p = p.next) sb.append(p.val).append(p.next != null ? " -> " : "");
        return sb.toString();
    }

    static ListNode removeAll(ListNode head, int x) {
        ListNode dummy = new ListNode(0, head);
        for (ListNode p = dummy; p.next != null; ) {
            if (p.next.val == x) p.next = p.next.next; else p = p.next;
        }
        return dummy.next;
    }

    public static void main(String[] args) {
        ListNode head = new ListNode(1, new ListNode(2, new ListNode(4, null)));
        ListNode two = head.next;
        two.next = new ListNode(3, two.next);        // insert 3 after 2
        System.out.println(show(head));
        head = new ListNode(0, head);                // insert at front
        System.out.println(show(head));
        System.out.println(show(removeAll(new ListNode(7, new ListNode(1, new ListNode(7, null))), 7)));
    }
}`, '1 -> 2 -> 3 -> 4\n0 -> 1 -> 2 -> 3 -> 4\n1'),
    ],
    dryrun: [
      trace(['p', 'p.next.val', 'Action', 'List from dummy'], [['dummy', '7', 'unlink', 'd → 1 → 7'], ['dummy', '1', 'advance', 'd → 1 → 7'], ['1', '7', 'unlink', 'd → 1'], ['1', '–', 'stop', 'answer 1']], 'removeAll([7, 1, 7], 7)'),
      q(output('lk-dry-1', 'What does this print?', String.raw`public class Main {
    static class N { int v; N next; N(int v, N n) { this.v = v; next = n; } }
    public static void main(String[] args) {
        N h = new N(1, new N(2, new N(3, null)));
        int s = 0;
        for (N p = h; p != null; p = p.next) s += p.v;
        System.out.println(s);
    }
}`, '6', 'The loop visits 1, 2 and 3.', 'linked-lists')),
    ],
    complexity: [p('Traversal O(n); insert/delete at a held node O(1); finding the node first is O(n). Each node costs an object header plus the reference.')],
    practise: [
      q(choice('lk-p-1', 'To delete node X you need…', ['X only', 'the node before X', 'the head only', 'the tail'], 1, 'Its predecessor’s next must skip X.', 'linked-lists')),
      q(choice('lk-p-2', 'Why use a dummy head?', ['Speed', 'So removing or inserting at the front needs no special case', 'Java requires it', 'To store the length'], 1, 'Every real node gets a predecessor.', 'linked-lists')),
    ],
  },
  mistakes: [
    'Losing the rest of the list by rewiring in the wrong order.',
    'Advancing p after deleting p.next (skips a node).',
    'Dereferencing null at the end of the list.',
  ],
  interview: [{ q: 'Delete a node when you’re given only that node (not the head)?', a: 'Copy the next node’s value into it and unlink the next node. Impossible for the tail.' }],
  problems: [
    problem({
      id: 'lk-remove', title: 'Remove a value', difficulty: 'easy', concepts: ['linked-lists'],
      statement: 'Remove every node whose value is x and return the new head.',
      constraints: ['0 ≤ n ≤ 10⁴'],
      sig: { name: 'removeElements', params: [['head', 'ListNode'], ['x', 'int']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 6, 3, 4, 5, 6], 6], expect: [1, 2, 3, 4, 5], sample: true }, { args: [[], 1], expect: [] }, { args: [[7, 7, 7], 7], expect: [], note: 'all removed' },
        { args: [[7, 1], 7], expect: [1], note: 'head removed' }, { args: [[1, 2], 3], expect: [1, 2] },
      ],
      hints: ['Removing the head is the awkward case.', 'Put a dummy node before the head.', 'If p.next.val == x unlink it; otherwise advance p.'],
      approaches: [{ title: 'Dummy head', idea: 'Every node has a predecessor.', code: String.raw`class Solution {
    public ListNode removeElements(ListNode head, int x) {
        ListNode dummy = new ListNode(0, head);
        ListNode p = dummy;
        while (p.next != null) {
            if (p.next.val == x) p.next = p.next.next;
            else p = p.next;
        }
        return dummy.next;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'lk-merge', title: 'Merge two sorted lists', difficulty: 'easy', concepts: ['linked-lists'],
      statement: 'a and b are sorted. Return one sorted list made by splicing their nodes together.',
      constraints: ['0 ≤ |a|, |b| ≤ 50'],
      sig: { name: 'merge', params: [['a', 'ListNode'], ['b', 'ListNode']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 4], [1, 3, 4]], expect: [1, 1, 2, 3, 4, 4], sample: true }, { args: [[], []], expect: [] }, { args: [[], [0]], expect: [0] },
        { args: [[5], [1, 2, 3]], expect: [1, 2, 3, 5] }, { args: [[-3, 10], [-2, 9, 11]], expect: [-3, -2, 9, 10, 11] },
      ],
      hints: ['A dummy head and a tail pointer.', 'Attach the smaller front node to the tail; advance that list.', 'Attach whatever remains at the end.'],
      approaches: [{ title: 'Tail splicing', idea: 'Like merging arrays, but rewiring nodes.', code: String.raw`class Solution {
    public ListNode merge(ListNode a, ListNode b) {
        ListNode dummy = new ListNode(0), tail = dummy;
        while (a != null && b != null) {
            if (a.val <= b.val) { tail.next = a; a = a.next; }
            else { tail.next = b; b = b.next; }
            tail = tail.next;
        }
        tail.next = a != null ? a : b;
        return dummy.next;
    }
}`, time: 'O(n + m)', space: 'O(1)' }],
      expected: { time: 'O(n + m)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('lk-a-1', 'Accessing the k-th node of a linked list costs…', ['O(1)', 'O(log k)', 'O(k)', 'O(n²)'], 2, 'Follow next k times.', 'linked-lists'),
      choice('lk-a-2', 'Correct order to insert node x after p:', ['p.next = x; x.next = p.next', 'x.next = p.next; p.next = x', 'x.next = p; p.next = x', 'p = x'], 1, 'Link x to the rest first.', 'linked-lists'),
      choice('lk-a-3', 'Inserting at the front of a linked list costs…', ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'], 0, 'new ListNode(v, head).', 'linked-lists'),
      output('lk-a-4', 'What does this print?', String.raw`public class Main {
    static class N { int v; N next; N(int v, N n) { this.v = v; next = n; } }
    public static void main(String[] args) {
        N h = new N(1, new N(2, new N(3, null)));
        h.next = h.next.next;
        System.out.println(h.v + " " + h.next.v + " " + (h.next.next == null));
    }
}`, '1 3 true', 'Node 2 was unlinked.', 'linked-lists'),
    ],
    problems: ['lk-merge'],
  },
  takeaways: [
    'Nodes linked by next; reach them only from the head.',
    'Rewire carefully: link the new node before changing p.next.',
    'A dummy head removes front-of-list special cases.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §1.3 (Linked lists)' }],
}

export const llVariants: Topic = {
  id: 'll-variants',
  title: 'Doubly and circular lists',
  summary: 'Nodes with prev and next for O(1) removal anywhere, sentinel nodes, and lists whose tail points back to the head.',
  tagline: 'Links both ways',
  hook: { big: 'O(1)', small: 'to remove any node you hold, when it knows its predecessor.' },
  terms: [
    { term: 'Doubly linked', def: 'Each node has prev and next.' },
    { term: 'Sentinel', def: 'Permanent dummy head and tail nodes, so there are never null neighbours.' },
    { term: 'Circular', def: 'The last node’s next is the first node.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['ll-basics'],
  objectives: [
    'Insert and remove in a doubly linked list with sentinels',
    'Traverse a circular list safely',
    'Know what java.util.LinkedList and ArrayDeque offer',
  ],
  concepts: ['linked-lists'],
  steps: {
    understand: [
      p('With prev links, a node can unlink itself: node.prev.next = node.next; node.next.prev = node.prev. With sentinel head and tail nodes that are never removed, those neighbours always exist, so there are no null checks.'),
      key('Where it’s used', 'LRU caches, browser history, the undo stack of editors, and java.util.LinkedList (a doubly linked list). A circular list models round-robin turns.'),
    ],
    logic: [
      ul([
        'Insert x after node a: x.prev = a; x.next = a.next; a.next.prev = x; a.next = x.',
        'Remove x: x.prev.next = x.next; x.next.prev = x.prev.',
        'Circular traversal: do { … p = p.next; } while (p != start).',
        'java.util.LinkedList: addFirst/addLast/removeFirst/removeLast O(1), get(i) O(n).',
      ]),
      warn('Four links, not two', 'Forgetting one of the four assignments on insert leaves the list inconsistent forwards or backwards.'),
    ],
    java: [
      java('Doubly linked list with sentinels', String.raw`public class Main {
    static class Node { int val; Node prev, next; Node(int v) { val = v; } }
    static Node head = new Node(0), tail = new Node(0);

    static void addLast(Node x) { x.prev = tail.prev; x.next = tail; tail.prev.next = x; tail.prev = x; }
    static void remove(Node x) { x.prev.next = x.next; x.next.prev = x.prev; }

    static String forward() { StringBuilder sb = new StringBuilder(); for (Node p = head.next; p != tail; p = p.next) sb.append(p.val); return sb.toString(); }
    static String backward() { StringBuilder sb = new StringBuilder(); for (Node p = tail.prev; p != head; p = p.prev) sb.append(p.val); return sb.toString(); }

    public static void main(String[] args) {
        head.next = tail; tail.prev = head;
        Node[] n = new Node[5];
        for (int i = 0; i < 5; i++) { n[i] = new Node(i + 1); addLast(n[i]); }
        remove(n[2]);                 // O(1): node 3 unlinks itself
        remove(n[0]);
        System.out.println(forward() + " " + backward());
    }
}`, '245 542'),
    ],
    dryrun: [
      trace(['Step', 'Forward from head'], [['start', 'H ⇄ 1 ⇄ 2 ⇄ 3 ⇄ 4 ⇄ 5 ⇄ T'], ['remove 3', 'H ⇄ 1 ⇄ 2 ⇄ 4 ⇄ 5 ⇄ T'], ['remove 1', 'H ⇄ 2 ⇄ 4 ⇄ 5 ⇄ T']]),
      q(choice('lv-dry-1', 'Removing a node from a doubly linked list with sentinels needs how many assignments?', ['1', '2', '4', 'n'], 1, 'prev.next and next.prev.', 'linked-lists')),
    ],
    complexity: [p('Insert/remove at a known node O(1); search O(n). Extra memory: one more reference per node.')],
    practise: [
      q(choice('lv-p-1', 'Sentinel nodes are useful because…', ['they store data', 'every real node always has non-null neighbours', 'they speed up search', 'they sort the list'], 1, 'No edge cases at the ends.', 'linked-lists')),
      q(choice('lv-p-2', 'java.util.LinkedList.get(i) costs…', ['O(1)', 'O(log n)', 'O(n)', 'O(1) amortised'], 2, 'It walks from the nearer end.', 'linked-lists')),
    ],
  },
  mistakes: [
    'Missing one of the four links on insert.',
    'Infinite loops when traversing a circular list with p != null.',
    'Using LinkedList.get(i) in a loop (O(n²)).',
  ],
  interview: [{ q: 'Josephus problem: every k-th person leaves a circle; who remains?', a: 'Simulate with a circular list (O(n·k)), or use the recurrence J(n) = (J(n − 1) + k) mod n in O(n).' }],
  problems: [
    problem({
      id: 'lv-josephus', title: 'Last one standing', difficulty: 'medium', concepts: ['linked-lists'],
      statement: 'People 1..n stand in a circle. Starting from person 1, count k people (including the current one); the k-th leaves, and counting restarts from the next person. Return who remains.',
      constraints: ['1 ≤ n ≤ 500', '1 ≤ k ≤ 500'],
      sig: { name: 'lastStanding', params: [['n', 'int'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [5, 2], expect: 3, sample: true }, { args: [1, 7], expect: 1 }, { args: [6, 5], expect: 1 },
        { args: [7, 3], expect: 4 }, { args: [10, 1], expect: 10 },
      ],
      hints: ['Build a circular list 1 → 2 → … → n → 1.', 'Keep a pointer to the node before the current one.', 'Move k − 1 steps, unlink the next node; repeat until one is left.'],
      approaches: [
        { title: 'Circular list simulation', idea: 'Unlink every k-th node.', code: String.raw`class Solution {
    static class Node { int v; Node next; Node(int v) { this.v = v; } }

    public int lastStanding(int n, int k) {
        Node first = new Node(1), prev = first;
        for (int i = 2; i <= n; i++) { prev.next = new Node(i); prev = prev.next; }
        prev.next = first;                       // prev is the node before person 1
        while (prev.next != prev) {
            for (int s = 1; s < k; s++) prev = prev.next;
            prev.next = prev.next.next;          // remove the k-th
        }
        return prev.v;
    }
}`, time: 'O(n · k)', space: 'O(n)' },
        { title: 'Recurrence', idea: 'J(1) = 0; J(m) = (J(m − 1) + k) % m; answer J(n) + 1.', code: String.raw`class Solution {
    public int lastStanding(int n, int k) {
        int j = 0;
        for (int m = 2; m <= n; m++) j = (j + k) % m;
        return j + 1;
    }
}`, time: 'O(n)', space: 'O(1)' },
      ],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'lv-browser', title: 'Browser history', difficulty: 'medium', concepts: ['linked-lists'],
      statement: 'Start on "home". ops are "visit url" (go to url; forward history is cleared), "back k" and "forward k" (move up to k steps). Return the current page after each back/forward.',
      constraints: ['1 ≤ ops ≤ 5000'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'List<String>' },
      tests: [
        { args: [['visit a', 'visit b', 'visit c', 'back 1', 'back 1', 'forward 1', 'visit d', 'forward 2', 'back 2', 'back 7']], expect: ['b', 'a', 'b', 'd', 'a', 'home'], sample: true },
        { args: [['back 1']], expect: ['home'] }, { args: [['forward 3']], expect: ['home'] },
        { args: [['visit x', 'back 1', 'visit y', 'forward 1']], expect: ['home', 'y'] }, { args: [['visit a', 'visit b', 'back 5', 'forward 5']], expect: ['home', 'b'] },
      ],
      hints: ['A doubly linked list of pages and a cursor.', 'visit: cut everything after the cursor, append, move the cursor.', 'back/forward: follow prev/next up to k times while they exist.'],
      approaches: [{ title: 'Doubly linked cursor', idea: 'prev for back, next for forward.', code: String.raw`import java.util.*;

class Solution {
    static class Page { String url; Page prev, next; Page(String u) { url = u; } }

    public List<String> run(String[] ops) {
        Page cur = new Page("home");
        List<String> out = new ArrayList<>();
        for (String op : ops) {
            String[] p = op.split(" ");
            if (p[0].equals("visit")) {
                Page n = new Page(p[1]);
                cur.next = n; n.prev = cur; cur = n;
            } else {
                int k = Integer.parseInt(p[1]);
                boolean back = p[0].equals("back");
                while (k-- > 0 && (back ? cur.prev : cur.next) != null) cur = back ? cur.prev : cur.next;
                out.add(cur.url);
            }
        }
        return out;
    }
}`, time: 'O(total steps)', space: 'O(visits)' }],
      expected: { time: 'O(steps)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('lv-a-1', 'A doubly linked node stores…', ['val and next', 'val, prev and next', 'only val', 'an index'], 1, 'Links both ways.', 'linked-lists'),
      choice('lv-a-2', 'Safe loop over a circular list starting at s:', ['while (p != null)', 'do { … } while (p != s)', 'for (;;) forever', 'while (p.next != null)'], 1, 'There’s no null to stop at.', 'linked-lists'),
      output('lv-a-3', 'What does this print?', 'java.util.LinkedList<Integer> l = new java.util.LinkedList<>();\nl.addFirst(2); l.addFirst(1); l.addLast(3);\nl.removeFirst();\nSystem.out.println(l);', '[2, 3]', '1 was added first then removed.', 'linked-lists'),
      choice('lv-a-4', 'Removing a node you hold from a doubly linked list costs…', ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'], 0, 'It knows both neighbours.', 'linked-lists'),
    ],
    problems: ['lv-browser'],
  },
  takeaways: [
    'prev links make removal of any held node O(1).',
    'Sentinels remove all null checks at the ends.',
    'Circular lists: stop when you return to the start.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., §10.2' }],
}

export const llReverse: Topic = {
  id: 'll-reverse',
  title: 'Reversing a list',
  summary: 'Flip every next pointer with three references (prev, cur, next); then reverse a sub-range and groups of k.',
  tagline: 'Turn every arrow around',
  hook: { big: '3 pointers', small: 'reverse any list in one pass with O(1) memory.' },
  terms: [
    { term: 'prev / cur / next', def: 'The node already reversed, the one being flipped, and the rest saved before flipping.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['ll-basics'],
  objectives: [
    'Reverse a list iteratively and recursively',
    'Reverse only positions left..right',
    'Check a palindrome list with reversal',
  ],
  concepts: ['linked-lists'],
  steps: {
    understand: [
      p('Walk the list. For each node, remember its next, point it back at prev, then move prev and cur forward. When cur is null, prev is the new head.'),
      key('Save next first', 'next = cur.next must happen before cur.next = prev, or the rest of the list is lost.'),
    ],
    logic: [
      ul([
        'while (cur != null) { next = cur.next; cur.next = prev; prev = cur; cur = next; } return prev;',
        'Recursive: newHead = reverse(head.next); head.next.next = head; head.next = null.',
        'Sub-range: walk to the node before left, reverse right − left + 1 nodes, reconnect both ends.',
      ]),
      warn('Recursion depth', 'The recursive version uses O(n) stack: fine for interviews, risky for 10⁵ nodes.'),
    ],
    java: [
      java('Iterative and recursive', String.raw`public class Main {
    static class N { int v; N next; N(int v, N n) { this.v = v; next = n; } }

    static N reverse(N head) {
        N prev = null, cur = head;
        while (cur != null) { N next = cur.next; cur.next = prev; prev = cur; cur = next; }
        return prev;
    }

    static N reverseRec(N head) {
        if (head == null || head.next == null) return head;
        N newHead = reverseRec(head.next);
        head.next.next = head;
        head.next = null;
        return newHead;
    }

    static String show(N h) { StringBuilder sb = new StringBuilder(); for (; h != null; h = h.next) sb.append(h.v); return sb.toString(); }

    public static void main(String[] args) {
        N a = new N(1, new N(2, new N(3, new N(4, null))));
        a = reverse(a);
        System.out.println(show(a));
        System.out.println(show(reverseRec(a)));
    }
}`, '4321\n1234'),
    ],
    dryrun: [
      trace(['Step', 'prev', 'cur', 'Reversed part'], [['start', 'null', '1', '–'], ['flip 1', '1', '2', '1 → null'], ['flip 2', '2', '3', '2 → 1 → null'], ['flip 3', '3', '4', '3 → 2 → 1'], ['flip 4', '4', 'null', '4 → 3 → 2 → 1']]),
      q(choice('lr-dry-1', 'After the loop ends, the new head is…', ['cur', 'prev', 'head', 'null'], 1, 'cur is null; prev is the last node flipped.', 'linked-lists')),
    ],
    complexity: [p('O(n) time. Iterative O(1) space; recursive O(n) stack.')],
    practise: [
      q(choice('lr-p-1', 'Which line must come first inside the loop?', ['cur.next = prev', 'next = cur.next', 'prev = cur', 'cur = next'], 1, 'Save the rest before breaking the link.', 'linked-lists')),
      q(choice('lr-p-2', 'Is a list a palindrome? A common O(1)-space method:', ['copy to an array', 'reverse the second half and compare with the first', 'sort it', 'use recursion only'], 1, 'Find the middle with fast/slow, reverse, compare.', 'linked-lists')),
    ],
  },
  mistakes: [
    'Breaking cur.next before saving it.',
    'Returning head (now the tail) instead of prev.',
    'Not reconnecting the ends when reversing a sub-range.',
  ],
  interview: [{ q: 'Reverse nodes in groups of k?', a: 'Check k nodes exist, reverse them with the three-pointer loop, connect the previous group’s tail to the new group head, and continue.' }],
  problems: [
    problem({
      id: 'lr-reverse', title: 'Reverse a linked list', difficulty: 'easy', concepts: ['linked-lists'],
      statement: 'Reverse the list and return the new head.',
      constraints: ['0 ≤ n ≤ 5000'],
      sig: { name: 'reverseList', params: [['head', 'ListNode']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 3, 4, 5]], expect: [5, 4, 3, 2, 1], sample: true }, { args: [[]], expect: [] }, { args: [[1]], expect: [1] },
        { args: [[1, 2]], expect: [2, 1] }, { args: [[3, 3, 1]], expect: [1, 3, 3] },
      ],
      hints: ['Three references: prev, cur, next.', 'Save next, flip cur.next, advance.', 'Return prev.'],
      approaches: [{ title: 'Iterative', idea: 'Flip one arrow per step.', code: String.raw`class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null, cur = head;
        while (cur != null) {
            ListNode next = cur.next;
            cur.next = prev;
            prev = cur;
            cur = next;
        }
        return prev;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'lr-between', title: 'Reverse between positions', difficulty: 'medium', concepts: ['linked-lists'],
      statement: 'Reverse the nodes from position left to position right (1-based, inclusive) and return the head.',
      constraints: ['1 ≤ left ≤ right ≤ n ≤ 500'],
      sig: { name: 'reverseBetween', params: [['head', 'ListNode'], ['left', 'int'], ['right', 'int']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 3, 4, 5], 2, 4], expect: [1, 4, 3, 2, 5], sample: true }, { args: [[5], 1, 1], expect: [5] }, { args: [[1, 2], 1, 2], expect: [2, 1] },
        { args: [[1, 2, 3], 1, 2], expect: [2, 1, 3] }, { args: [[1, 2, 3], 3, 3], expect: [1, 2, 3] },
      ],
      hints: ['A dummy head handles left = 1.', 'Walk to the node before position left.', 'Repeatedly move the node after the sub-list’s first node to the front of the sub-list (right − left times).'],
      approaches: [{ title: 'Front insertion', idea: 'Pull nodes to the front of the range one by one.', code: String.raw`class Solution {
    public ListNode reverseBetween(ListNode head, int left, int right) {
        ListNode dummy = new ListNode(0, head), before = dummy;
        for (int i = 1; i < left; i++) before = before.next;
        ListNode first = before.next;
        for (int i = 0; i < right - left; i++) {
            ListNode move = first.next;
            first.next = move.next;
            move.next = before.next;
            before.next = move;
        }
        return dummy.next;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'lr-palindrome', title: 'Palindrome list', difficulty: 'medium', concepts: ['linked-lists'],
      statement: 'Return true if the list reads the same forwards and backwards. Aim for O(1) extra space.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'isPalindrome', params: [['head', 'ListNode']], returns: 'boolean' },
      tests: [
        { args: [[1, 2, 2, 1]], expect: true, sample: true }, { args: [[1, 2]], expect: false }, { args: [[7]], expect: true },
        { args: [[1, 2, 3, 2, 1]], expect: true }, { args: [[1, 2, 3, 1]], expect: false },
      ],
      hints: ['Find the middle with slow/fast pointers.', 'Reverse the second half.', 'Compare the halves node by node.'],
      approaches: [{ title: 'Middle + reverse + compare', idea: 'O(1) space.', code: String.raw`class Solution {
    public boolean isPalindrome(ListNode head) {
        ListNode slow = head, fast = head;
        while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
        ListNode prev = null;
        while (slow != null) { ListNode next = slow.next; slow.next = prev; prev = slow; slow = next; }
        for (ListNode a = head, b = prev; b != null; a = a.next, b = b.next) if (a.val != b.val) return false;
        return true;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('lr-a-1', 'Reversing a list iteratively needs extra space…', ['O(n)', 'O(1)', 'O(log n)', 'O(n²)'], 1, 'Three references.', 'linked-lists'),
      choice('lr-a-2', 'Recursive reversal uses stack space…', ['O(1)', 'O(log n)', 'O(n)', 'none'], 2, 'One frame per node.', 'linked-lists'),
      output('lr-a-3', 'What does this print?', String.raw`public class Main {
    static class N { int v; N next; N(int v, N n) { this.v = v; next = n; } }
    public static void main(String[] args) {
        N prev = null, cur = new N(1, new N(2, null));
        while (cur != null) { N nx = cur.next; cur.next = prev; prev = cur; cur = nx; }
        System.out.println(prev.v + " " + prev.next.v + " " + (prev.next.next == null));
    }
}`, '2 1 true', 'Reversed: 2 → 1 → null.', 'linked-lists'),
      choice('lr-a-4', 'In head.next.next = head (recursive version), what happens?', ['head is deleted', 'the node after head points back to head', 'the list is copied', 'nothing'], 1, 'It flips one arrow on the way back up.', 'linked-lists'),
    ],
    problems: ['lr-reverse'],
  },
  takeaways: [
    'Save next, flip, advance; return prev.',
    'Iterative O(1) space; recursive O(n) stack.',
    'Sub-range reversal: walk to the node before left, then splice.',
  ],
  sources: [{ title: 'LeetCode 206 / 92 / 234 (classic problems)', url: 'https://leetcode.com/problems/reverse-linked-list/' }],
}

export const fastSlow: Topic = {
  id: 'fast-slow',
  title: 'Fast and slow pointers',
  summary: 'Two pointers moving at different speeds find the middle, the k-th from the end, and detect cycles (Floyd).',
  tagline: 'The hare and the tortoise',
  hook: { big: '2×', small: 'speed means when the fast pointer finishes, the slow one is halfway.' },
  terms: [
    { term: 'Slow / fast', def: 'Pointers moving 1 and 2 steps at a time.' },
    { term: 'Floyd’s cycle detection', def: 'If there’s a cycle, the fast pointer eventually laps and meets the slow one.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['ll-basics'],
  objectives: [
    'Find the middle node in one pass',
    'Find the k-th node from the end with a gap',
    'Detect a cycle and find where it starts',
  ],
  concepts: ['linked-lists', 'two-pointers'],
  steps: {
    understand: [
      p('Move slow one step and fast two steps. When fast reaches the end, slow is in the middle. With a gap of k between two same-speed pointers, when the front one hits the end the back one is k from the end.'),
      key('Cycles', 'In a cycle, fast gains one step per move on slow, so they must meet. To find the cycle’s start, move one pointer back to the head and advance both one step at a time: they meet at the start.'),
    ],
    logic: [
      ul([
        'Middle: while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }',
        'For even length that gives the second middle.',
        'k-th from end: advance front k steps, then move both until front is null.',
        'The same idea works on any “next” function: arrays of next indices, number sequences (happy numbers).',
      ]),
      warn('Null checks', 'Check fast != null && fast.next != null before fast.next.next.'),
    ],
    java: [
      java('Middle, k-th from end, cycle', String.raw`public class Main {
    static class N { int v; N next; N(int v) { this.v = v; } }

    public static void main(String[] args) {
        N[] n = new N[6];
        for (int i = 0; i < 6; i++) n[i] = new N(i + 1);
        for (int i = 0; i < 5; i++) n[i].next = n[i + 1];

        N slow = n[0], fast = n[0];
        while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
        System.out.println("middle " + slow.v);

        N front = n[0], back = n[0];
        for (int i = 0; i < 2; i++) front = front.next;
        while (front != null) { front = front.next; back = back.next; }
        System.out.println("2nd from end " + back.v);

        n[5].next = n[2];                         // make a cycle: 6 -> 3
        slow = fast = n[0];
        do { slow = slow.next; fast = fast.next.next; } while (slow != fast);
        slow = n[0];
        while (slow != fast) { slow = slow.next; fast = fast.next; }
        System.out.println("cycle starts at " + slow.v);
    }
}`, 'middle 4\n2nd from end 5\ncycle starts at 3'),
    ],
    dryrun: [
      trace(['Step', 'slow', 'fast'], [['0', '1', '1'], ['1', '2', '3'], ['2', '3', '5'], ['3', '4', 'null (past 6)']], 'middle of 1 → … → 6'),
      q(choice('fs-dry-1', 'If the list has no cycle, Floyd’s loop ends when…', ['slow == fast', 'fast or fast.next is null', 'slow is null', 'never'], 1, 'Fast reaches the end first.', 'two-pointers')),
    ],
    complexity: [p('All three are O(n) time and O(1) space. A HashSet of visited nodes also detects cycles but uses O(n) memory.')],
    practise: [
      q(choice('fs-p-1', 'Middle of 1 → 2 → 3 → 4 with the standard loop is…', ['2', '3', '2.5', '4'], 1, 'For even length it stops at the second middle.', 'two-pointers')),
      q(choice('fs-p-2', 'Why must slow and fast meet inside a cycle?', ['Luck', 'The gap shrinks by one each step', 'They start together', 'Cycles are short'], 1, 'Fast gains exactly one node per move.', 'two-pointers')),
    ],
  },
  mistakes: [
    'Missing the fast.next null check.',
    'Off-by-one in the k-gap (advance exactly k steps).',
    'Expecting the meeting point itself to be the cycle start.',
  ],
  interview: [{ q: 'Find the duplicate in an array of n + 1 values in 1..n without extra memory?', a: 'Treat i → a[i] as a linked list; the duplicate is the start of its cycle, found with Floyd.' }],
  problems: [
    problem({
      id: 'fs-middle', title: 'Middle of the list', difficulty: 'easy', concepts: ['two-pointers'],
      statement: 'Return the middle node (the list from the middle on). For even length, return the second middle.',
      constraints: ['1 ≤ n ≤ 100'],
      sig: { name: 'middleNode', params: [['head', 'ListNode']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 3, 4, 5]], expect: [3, 4, 5], sample: true }, { args: [[1, 2, 3, 4, 5, 6]], expect: [4, 5, 6] }, { args: [[1]], expect: [1] },
        { args: [[1, 2]], expect: [2] }, { args: [[9, 8, 7]], expect: [8, 7] },
      ],
      hints: ['Two pointers from the head.', 'slow moves 1, fast moves 2.', 'Stop when fast is null or fast.next is null.'],
      approaches: [{ title: 'Slow and fast', idea: 'Half speed lands in the middle.', code: String.raw`class Solution {
    public ListNode middleNode(ListNode head) {
        ListNode slow = head, fast = head;
        while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
        return slow;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'fs-remove-nth', title: 'Remove the n-th node from the end', difficulty: 'medium', concepts: ['two-pointers', 'linked-lists'],
      statement: 'Remove the k-th node from the end of the list in one pass and return the head.',
      constraints: ['1 ≤ k ≤ size ≤ 30'],
      sig: { name: 'removeNthFromEnd', params: [['head', 'ListNode'], ['k', 'int']], returns: 'ListNode' },
      tests: [
        { args: [[1, 2, 3, 4, 5], 2], expect: [1, 2, 3, 5], sample: true }, { args: [[1], 1], expect: [] }, { args: [[1, 2], 1], expect: [1] },
        { args: [[1, 2], 2], expect: [2], note: 'remove the head' }, { args: [[4, 5, 6], 3], expect: [5, 6] },
      ],
      hints: ['Use a dummy head.', 'Move front k + 1 steps from the dummy, so back stops just before the target.', 'Then move both until front is null; unlink back.next.'],
      approaches: [{ title: 'Gap of k + 1', idea: 'back ends on the node before the one to remove.', code: String.raw`class Solution {
    public ListNode removeNthFromEnd(ListNode head, int k) {
        ListNode dummy = new ListNode(0, head), front = dummy, back = dummy;
        for (int i = 0; i <= k; i++) front = front.next;
        while (front != null) { front = front.next; back = back.next; }
        back.next = back.next.next;
        return dummy.next;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'fs-cycle-start', title: 'Where does the cycle start?', difficulty: 'medium', concepts: ['two-pointers'],
      statement: 'Node i’s next is next[i] (−1 means none). Starting at node 0, return the index of the node where a cycle begins, or −1 if the walk ends. Use O(1) extra space.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'cycleStart', params: [['next', 'int[]']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3, 1]], expect: 1, sample: true, note: '0 → 1 → 2 → 3 → 1' }, { args: [[1, 2, -1]], expect: -1 }, { args: [[0]], expect: 0, note: 'self-loop' },
        { args: [[-1]], expect: -1 }, { args: [[1, 2, 3, 4, 5, 3]], expect: 3 },
      ],
      hints: ['Treat next[] as the pointers of a linked list.', 'Floyd: slow = next[slow], fast = next[next[fast]] until they meet or fast hits −1.', 'Then restart one at 0 and step both by one until they meet.'],
      approaches: [{ title: 'Floyd on indices', idea: 'Linked-list reasoning on an array.', code: String.raw`class Solution {
    public int cycleStart(int[] next) {
        int slow = 0, fast = 0;
        while (true) {
            if (fast == -1 || next[fast] == -1) return -1;
            slow = next[slow];
            fast = next[next[fast]];
            if (slow == fast) break;
        }
        slow = 0;
        while (slow != fast) { slow = next[slow]; fast = next[fast]; }
        return slow;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('fs-a-1', 'Floyd’s algorithm detects a cycle using extra space…', ['O(n)', 'O(1)', 'O(log n)', 'O(n²)'], 1, 'Two pointers only.', 'two-pointers'),
      choice('fs-a-2', 'To find the k-th node from the end in one pass:', ['count first', 'keep two pointers k apart', 'reverse the list', 'use recursion'], 1, 'When the front hits the end, the back is k from it.', 'two-pointers'),
      output('fs-a-3', 'What does this print?', 'int[] next = {1, 2, 0};\nint slow = 0, fast = 0, steps = 0;\ndo { slow = next[slow]; fast = next[next[fast]]; steps++; } while (slow != fast);\nSystem.out.println(steps);', '3', 'A 3-cycle: they meet back at node 0 after 3 moves.', 'two-pointers'),
      choice('fs-a-4', 'After they meet, how do you find the cycle start?', ['It is the meeting node', 'Move one pointer to head; step both by one until they meet', 'Reverse the list', 'Count the cycle length only'], 1, 'The distances work out exactly.', 'two-pointers'),
    ],
    problems: ['fs-remove-nth'],
  },
  takeaways: [
    'Slow/fast finds the middle; a k-gap finds k-th from the end.',
    'Floyd detects cycles in O(1) space; reset to head to find the start.',
    'Works on any “next” function, not just ListNode.',
  ],
  sources: [{ title: 'Knuth, The Art of Computer Programming Vol. 2, §3.1 Ex. 6 (Floyd’s cycle-finding)' }],
}

export const lruCache: Topic = {
  id: 'lru-cache',
  title: 'LRU cache',
  summary: 'A HashMap for O(1) lookup plus a doubly linked list for O(1) recency updates: the classic design problem.',
  tagline: 'Map + list = O(1) everything',
  hook: { big: 'O(1)', small: 'get and put, evicting the least recently used item when full.' },
  terms: [
    { term: 'LRU', def: 'Least recently used: the item untouched for the longest.' },
    { term: 'Eviction', def: 'Removing an item to make room.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['ll-variants', 'hashmap-internals'],
  objectives: [
    'Combine a HashMap and a doubly linked list',
    'Implement get and put in O(1)',
    'Know LinkedHashMap’s access-order shortcut',
  ],
  concepts: ['linked-lists', 'hashing', 'design'],
  steps: {
    understand: [
      p('The map takes a key straight to its node. The list keeps nodes in recency order: most recent at the front, least recent at the back. get moves the node to the front; put inserts at the front and, if over capacity, removes the back node and its map entry.'),
      key('Why both', 'A map alone doesn’t know recency order. A list alone can’t find a key in O(1). Together every operation is O(1).'),
    ],
    logic: [
      ul([
        'get(k): missing → −1; else move node to front, return its value.',
        'put(k, v): exists → update value, move to front; else add a node at the front and to the map; if size > capacity remove tail.prev from list and map.',
        'Sentinel head and tail keep insert/remove branch-free.',
        'Shortcut: new LinkedHashMap<>(cap, 0.75f, true) with removeEldestEntry.',
      ]),
      warn('Forgetting the map', 'When evicting the tail node, also remove its key from the map, or get will find a dead node.'),
    ],
    java: [
      java('LRU with map + doubly linked list', String.raw`import java.util.*;

public class Main {
    static class LRU {
        class Node { int key, val; Node prev, next; Node(int k, int v) { key = k; val = v; } }
        final int cap;
        final Map<Integer, Node> map = new HashMap<>();
        final Node head = new Node(0, 0), tail = new Node(0, 0);

        LRU(int cap) { this.cap = cap; head.next = tail; tail.prev = head; }
        void unlink(Node x) { x.prev.next = x.next; x.next.prev = x.prev; }
        void addFront(Node x) { x.next = head.next; x.prev = head; head.next.prev = x; head.next = x; }

        int get(int k) {
            Node x = map.get(k);
            if (x == null) return -1;
            unlink(x); addFront(x);
            return x.val;
        }

        void put(int k, int v) {
            Node x = map.get(k);
            if (x != null) { x.val = v; unlink(x); addFront(x); return; }
            x = new Node(k, v);
            map.put(k, x); addFront(x);
            if (map.size() > cap) { Node lru = tail.prev; unlink(lru); map.remove(lru.key); }
        }
    }

    public static void main(String[] args) {
        LRU c = new LRU(2);
        c.put(1, 1); c.put(2, 2);
        System.out.print(c.get(1) + " ");   // 1 is now most recent
        c.put(3, 3);                        // evicts 2
        System.out.print(c.get(2) + " ");
        c.put(4, 4);                        // evicts 1
        System.out.println(c.get(1) + " " + c.get(3) + " " + c.get(4));
    }
}`, '1 -1 -1 3 4'),
    ],
    dryrun: [
      trace(['Op', 'List (most → least recent)', 'Result'], [['put(1,1)', '1', '–'], ['put(2,2)', '2, 1', '–'], ['get(1)', '1, 2', '1'], ['put(3,3)', '3, 1 (evict 2)', '–'], ['get(2)', '3, 1', '−1'], ['put(4,4)', '4, 3 (evict 1)', '–'], ['get(1), get(3), get(4)', '4, 3 → 3, 4 → 4, 3', '−1, 3, 4']]),
      q(choice('lru-dry-1', 'Which node does the cache evict?', ['head.next', 'tail.prev', 'a random node', 'the largest key'], 1, 'The back of the list is least recently used.', 'design')),
    ],
    complexity: [p('get and put are O(1): one hash lookup and a constant number of pointer changes. Space O(capacity).')],
    practise: [
      q(choice('lru-p-1', 'Why a doubly (not singly) linked list?', ['Less memory', 'To unlink a node in O(1) you need its predecessor', 'Sorting', 'No reason'], 1, 'prev gives the predecessor instantly.', 'linked-lists')),
      q(choice('lru-p-2', 'LinkedHashMap with accessOrder = true keeps entries in…', ['insertion order', 'least to most recently accessed order', 'key order', 'random order'], 1, 'Its eldest entry is the LRU one.', 'hashing')),
    ],
  },
  mistakes: [
    'Not moving a node to the front on get.',
    'Evicting from the list but not the map.',
    'Updating an existing key without refreshing its recency.',
  ],
  interview: [{ q: 'How would you build an LFU (least frequently used) cache?', a: 'Map key → node, plus a map frequency → doubly linked list of nodes, and track the minimum frequency; all operations O(1).' }],
  problems: [
    problem({
      id: 'lru-run', title: 'LRU cache', difficulty: 'medium', concepts: ['design', 'linked-lists', 'hashing'],
      statement: 'Simulate an LRU cache with the given capacity. ops are "put k v" or "get k". Return the results of the get ops (−1 for missing).',
      constraints: ['1 ≤ capacity ≤ 3000', '1 ≤ ops ≤ 10⁴'],
      sig: { name: 'run', params: [['capacity', 'int'], ['ops', 'String[]']], returns: 'int[]' },
      tests: [
        { args: [2, ['put 1 1', 'put 2 2', 'get 1', 'put 3 3', 'get 2', 'put 4 4', 'get 1', 'get 3', 'get 4']], expect: [1, -1, -1, 3, 4], sample: true },
        { args: [1, ['put 2 1', 'get 2', 'put 3 2', 'get 2', 'get 3']], expect: [1, -1, 2] },
        { args: [2, ['put 2 1', 'put 2 2', 'get 2', 'put 1 1', 'put 4 1', 'get 2']], expect: [2, -1], note: 'updating refreshes recency' },
        { args: [2, ['get 5']], expect: [-1] }, { args: [3, ['put 1 1', 'put 2 2', 'put 3 3', 'get 1', 'put 4 4', 'get 2', 'get 1']], expect: [1, -1, 1] },
      ],
      hints: ['HashMap key → node; doubly linked list in recency order.', 'get and put move the node to the front.', 'When over capacity, remove tail.prev from both list and map.'],
      approaches: [
        { title: 'Map + doubly linked list', idea: 'O(1) lookup and O(1) reordering.', code: String.raw`import java.util.*;

class Solution {
    class Node { int key, val; Node prev, next; Node(int k, int v) { key = k; val = v; } }
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0), tail = new Node(0, 0);

    private void unlink(Node x) { x.prev.next = x.next; x.next.prev = x.prev; }
    private void addFront(Node x) { x.next = head.next; x.prev = head; head.next.prev = x; head.next = x; }

    public int[] run(int capacity, String[] ops) {
        head.next = tail; tail.prev = head;
        List<Integer> out = new ArrayList<>();
        for (String op : ops) {
            String[] p = op.split(" ");
            int k = Integer.parseInt(p[1]);
            Node x = map.get(k);
            if (p[0].equals("get")) {
                if (x == null) { out.add(-1); continue; }
                unlink(x); addFront(x);
                out.add(x.val);
            } else {
                int v = Integer.parseInt(p[2]);
                if (x != null) { x.val = v; unlink(x); addFront(x); continue; }
                x = new Node(k, v);
                map.put(k, x); addFront(x);
                if (map.size() > capacity) { Node lru = tail.prev; unlink(lru); map.remove(lru.key); }
            }
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}`, time: 'O(1) per op', space: 'O(capacity)' },
        { title: 'LinkedHashMap (access order)', idea: 'The library already keeps recency order.', code: String.raw`import java.util.*;

class Solution {
    public int[] run(int capacity, String[] ops) {
        LinkedHashMap<Integer, Integer> m = new LinkedHashMap<>(16, 0.75f, true) {
            protected boolean removeEldestEntry(Map.Entry<Integer, Integer> e) { return size() > capacity; }
        };
        List<Integer> out = new ArrayList<>();
        for (String op : ops) {
            String[] p = op.split(" ");
            int k = Integer.parseInt(p[1]);
            if (p[0].equals("get")) out.add(m.getOrDefault(k, -1));
            else m.put(k, Integer.parseInt(p[2]));
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}`, time: 'O(1) per op', space: 'O(capacity)' },
      ],
      expected: { time: 'O(1) per op', space: 'O(capacity)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('lru-a-1', 'An LRU cache combines…', ['an array and a stack', 'a HashMap and a doubly linked list', 'a heap and a set', 'two queues'], 1, 'Lookup plus order.', 'design'),
      choice('lru-a-2', 'On get(k) for a present key, the cache…', ['does nothing else', 'moves k to the most-recent end', 'evicts k', 'moves k to the back'], 1, 'Access refreshes recency.', 'design'),
      choice('lru-a-3', 'Time of put when the cache is full:', ['O(n)', 'O(log n)', 'O(1)', 'O(capacity)'], 2, 'Evict tail.prev in O(1).', 'design'),
      output('lru-a-4', 'What does this print?', 'java.util.LinkedHashMap<Integer, Integer> m = new java.util.LinkedHashMap<>(16, 0.75f, true);\nm.put(1, 1); m.put(2, 2); m.put(3, 3);\nm.get(1);\nSystem.out.println(m.keySet());', '[2, 3, 1]', 'Access order: 1 was used last, so it moves to the end.', 'hashing'),
    ],
    problems: ['lru-run'],
  },
  takeaways: [
    'Map for O(1) find; doubly linked list for O(1) reorder and evict.',
    'Every get/put refreshes recency.',
    'Evict from both structures.',
  ],
  sources: [{ title: 'LeetCode 146 (classic problem)', url: 'https://leetcode.com/problems/lru-cache/' }],
}

export const LINKED_LISTS = [llBasics, llVariants, llReverse, fastSlow, lruCache]
