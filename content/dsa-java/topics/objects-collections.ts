import type { Topic } from '@/lib/learn/types'

import { choice, java, key, multi, ol, output, p, problem, q, table, tip, trace, ul, warn } from '../kit'

export const classesObjects: Topic = {
  id: 'classes-objects',
  title: 'Classes and objects',
  summary: 'Fields, constructors, methods and this: bundling data with the code that uses it.',
  tagline: 'A class is a blueprint',
  hook: { big: '1 class', small: 'can make any number of objects, each with its own fields.' },
  terms: [
    { term: 'Class', def: 'A blueprint: which fields an object has and what it can do.' },
    { term: 'Object', def: 'One thing built from a class with new.' },
    { term: 'Constructor', def: 'The code that runs when new builds an object.' },
    { term: 'this', def: 'The object a method was called on.' },
  ],
  minutes: 30,
  difficulty: 'beginner',
  prerequisites: ['methods'],
  objectives: [
    'Write a class with private fields, a constructor and methods',
    'Create objects with new and call their methods',
    'Tell static members from instance members',
  ],
  concepts: ['oop', 'classes'],
  steps: {
    understand: [
      p('A class groups data (fields) with behaviour (methods). class Counter { int count; void inc() { count++; } } describes counters; new Counter() makes one. Two counters have separate counts.'),
      key('Why DSA needs it', 'Every structure ahead is a class: a Node holds a value and a next reference, a Stack holds an array and a size. Knowing classes is knowing how to build data structures.'),
    ],
    logic: [
      ul([
        'Fields: the object’s data. Make them private so only the class changes them.',
        'Constructor: same name as the class, no return type; sets the fields.',
        'this.x = x sets the field x from the parameter x.',
        'static belongs to the class (one copy); non-static belongs to each object.',
      ]),
      tip('toString', 'Override public String toString() to choose how println shows your object.'),
    ],
    java: [
      java('A class with a constructor', String.raw`public class Main {
    static class Account {
        private final String owner;
        private int balance;

        Account(String owner, int balance) {
            this.owner = owner;
            this.balance = balance;
        }

        void deposit(int amount) { balance += amount; }
        boolean withdraw(int amount) {
            if (amount > balance) return false;
            balance -= amount;
            return true;
        }
        public String toString() { return owner + ": " + balance; }
    }

    public static void main(String[] args) {
        Account a = new Account("Asha", 100);
        Account b = new Account("Ravi", 50);
        a.deposit(25);
        System.out.println(b.withdraw(80));   // not enough money
        System.out.println(a);
        System.out.println(b);
    }
}`, 'false\nAsha: 125\nRavi: 50'),
    ],
    dryrun: [
      trace(['Statement', 'a.balance', 'b.balance'], [
        ['new Account("Asha", 100)', '100', '–'],
        ['new Account("Ravi", 50)', '100', '50'],
        ['a.deposit(25)', '125', '50'],
        ['b.withdraw(80) → false', '125', '50'],
      ]),
      q(output('co-dry-1', 'What does this print?', String.raw`public class Main {
    static class C { int n; void inc() { n++; } }
    public static void main(String[] args) {
        C x = new C(), y = new C();
        x.inc(); x.inc(); y.inc();
        System.out.println(x.n + "" + y.n);
    }
}`, '21', 'Each object has its own n.', 'classes')),
    ],
    complexity: [p('Creating an object costs O(1) plus its constructor. Each object holds its fields plus a small header (about 12–16 bytes in a typical JVM).')],
    practise: [
      q(choice('co-p-1', 'A static field is…', ['copied into every object', 'shared by the whole class', 'only readable in main', 'always final'], 1, 'One copy belongs to the class.', 'oop')),
      q(choice('co-p-2', 'Why make fields private?', ['It’s faster', 'Only the class can change them, so it can keep them valid', 'Java requires it', 'To save memory'], 1, 'Encapsulation keeps rules like “balance ≥ 0” in one place.', 'oop')),
    ],
  },
  mistakes: [
    'Writing a return type on the constructor (it becomes an ordinary method).',
    'Forgetting this. when a parameter has the field’s name (the field stays unset).',
    'Calling an instance method from static main without an object.',
  ],
  interview: [{ q: 'What is encapsulation?', a: 'Hiding an object’s fields behind methods so outside code can’t break its rules.' }],
  problems: [
    problem({
      id: 'co-counter', title: 'A counter class', difficulty: 'beginner', concepts: ['classes'],
      statement: 'Write a Counter class with inc, dec and reset, then run the operations in ops ("inc", "dec", "reset") on one counter that starts at 0. Return its final value.',
      constraints: ['0 ≤ ops.length ≤ 10⁴'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'int' },
      tests: [
        { args: [['inc', 'inc', 'dec']], expect: 1, sample: true }, { args: [[]], expect: 0 },
        { args: [['inc', 'inc', 'reset', 'inc']], expect: 1 }, { args: [['dec', 'dec']], expect: -2 }, { args: [['reset']], expect: 0 },
      ],
      hints: ['A class with one int field and three methods.', 'Loop over ops; call the method whose name matches.', 'Compare with op.equals("inc"), not ==.'],
      approaches: [{ title: 'A small class', idea: 'Counter holds the value; run dispatches each op.', code: String.raw`class Solution {
    static class Counter {
        private int value;
        void inc() { value++; }
        void dec() { value--; }
        void reset() { value = 0; }
        int get() { return value; }
    }

    public int run(String[] ops) {
        Counter c = new Counter();
        for (String op : ops) {
            if (op.equals("inc")) c.inc();
            else if (op.equals("dec")) c.dec();
            else c.reset();
        }
        return c.get();
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'co-closest', title: 'Closest point to the origin', difficulty: 'easy', concepts: ['classes'],
      statement: 'points[i] = [x, y]. Make a Point class with a method distSq() returning x² + y², and return the index of the point closest to (0, 0). On a tie, return the smaller index.',
      constraints: ['1 ≤ points.length ≤ 10⁴', '−10⁴ ≤ x, y ≤ 10⁴'],
      sig: { name: 'closest', params: [['points', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[3, 4], [1, 1], [5, 0]]], expect: 1, sample: true }, { args: [[[0, 0]]], expect: 0 },
        { args: [[[2, 0], [0, 2]]], expect: 0, note: 'tie: smaller index' }, { args: [[[-1, -1], [1, 2]]], expect: 0 }, { args: [[[10000, 10000], [9999, 10000]]], expect: 1 },
      ],
      hints: ['Comparing squared distances avoids square roots.', 'Build a Point per row; keep the index of the best so far.', 'Replace the best only when strictly smaller, so ties keep the earlier index.'],
      approaches: [{ title: 'Point objects', idea: 'One Point per row; track the minimum distSq.', code: String.raw`class Solution {
    static class Point {
        final int x, y;
        Point(int x, int y) { this.x = x; this.y = y; }
        long distSq() { return (long) x * x + (long) y * y; }
    }

    public int closest(int[][] points) {
        int best = 0;
        for (int i = 1; i < points.length; i++) {
            Point p = new Point(points[i][0], points[i][1]);
            Point b = new Point(points[best][0], points[best][1]);
            if (p.distSq() < b.distSq()) best = i;
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('co-a-1', 'What runs when you write new Account("A", 5)?', ['main', 'The constructor', 'toString', 'Nothing until a method is called'], 1, 'new allocates the object and runs its constructor.', 'classes'),
      output('co-a-2', 'What does this print?', String.raw`public class Main {
    static class Box { int v; Box(int v) { v = v; } }
    public static void main(String[] args) { System.out.println(new Box(9).v); }
}`, '0', 'v = v assigns the parameter to itself; the field keeps its default 0. It needed this.v = v.', 'classes'),
      choice('co-a-3', 'Which can be called without any object?', ['An instance method', 'A static method', 'A constructor’s this', 'toString'], 1, 'static methods belong to the class.', 'oop'),
      choice('co-a-4', 'A Node class for a linked list most needs…', ['a value field and a reference to the next Node', 'a main method', 'a static array', 'a toString'], 0, 'Data plus a link: the shape of every linked structure.', 'classes'),
    ],
    problems: ['co-counter'],
  },
  takeaways: [
    'A class bundles fields and methods; new builds objects.',
    'Constructors set fields; this.x = x when names clash.',
    'static is per class, everything else per object.',
  ],
  sources: [{ title: 'The Java Tutorials: Classes and Objects', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/index.html' }],
}

export const memoryReferences: Topic = {
  id: 'memory-references',
  title: 'Stack, heap and references',
  summary: 'Where Java keeps local variables and objects, what a reference is, null, and garbage collection.',
  tagline: 'Variables hold arrows',
  hook: { big: '2 places', small: 'the stack for method locals, the heap for every object.' },
  terms: [
    { term: 'Stack', def: 'Memory for each method call’s local variables; freed when it returns.' },
    { term: 'Heap', def: 'Memory for objects and arrays made with new.' },
    { term: 'Reference', def: 'A variable’s value when its type is a class or array: where the object is.' },
    { term: 'Garbage collection', def: 'Java frees objects nothing refers to any more.' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: ['classes-objects'],
  objectives: [
    'Draw what is on the stack and the heap for a small program',
    'Predict aliasing: two references to one object',
    'Explain null and when an object can be garbage collected',
  ],
  concepts: ['references', 'memory'],
  steps: {
    understand: [
      p('A primitive variable holds its value directly. A variable of a class or array type holds a reference: an arrow to an object on the heap. Copying the variable copies the arrow, not the object.'),
      table(['Code', 'Stack', 'Heap'], [
        ['int x = 5;', 'x = 5', '–'],
        ['int[] a = {1, 2};', 'a → ①', '① [1, 2]'],
        ['int[] b = a;', 'b → ①', 'still one array'],
        ['b = new int[3];', 'b → ②', '② [0, 0, 0]'],
      ]),
      key('null', 'null is a reference to nothing. Calling a method on it throws NullPointerException.'),
    ],
    logic: [
      ul([
        'Each method call gets a stack frame with its parameters and locals.',
        'Objects live on the heap until no reference reaches them; then the garbage collector may free them.',
        'Linked structures are just objects whose fields are references to other objects.',
        'Deep recursion fills the stack: StackOverflowError.',
      ]),
      warn('Shallow copies', 'int[][] g2 = g.clone() copies the outer array only: the rows are shared. Copy each row for a deep copy.'),
    ],
    java: [
      java('Aliasing, null and copies', String.raw`import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] a = {1, 2, 3};
        int[] b = a;              // same array
        b[0] = 100;
        System.out.println(a[0]);
        b = null;                 // b points nowhere; a still works
        System.out.println(a.length);
        int[][] g = {{1, 2}, {3, 4}};
        int[][] shallow = g.clone();
        shallow[0][0] = 9;        // rows are shared
        System.out.println(g[0][0]);
        int[][] deep = new int[g.length][];
        for (int i = 0; i < g.length; i++) deep[i] = g[i].clone();
        deep[1][1] = 0;
        System.out.println(Arrays.toString(g[1]));
    }
}`, '100\n3\n9\n[3, 4]'),
    ],
    dryrun: [
      trace(['Line', 'Stack', 'Heap'], [['Node a = new Node(1)', 'a → n1', 'n1(1, next=null)'], ['a.next = new Node(2)', 'a → n1', 'n1 → n2(2)'], ['Node b = a.next', 'a → n1, b → n2', 'same two nodes'], ['a = null', 'a = null, b → n2', 'n1 unreachable: may be collected']]),
      q(output('mr-dry-1', 'What does this print?', 'StringBuilder x = new StringBuilder("a");\nStringBuilder y = x;\ny.append("b");\nSystem.out.println(x);', 'ab', 'x and y refer to the same StringBuilder.', 'references')),
    ],
    complexity: [p('Copying a reference is O(1); copying an object’s contents is O(size). A deep copy of an n × m grid is O(n·m) time and space.')],
    practise: [
      q(choice('mr-p-1', 'Where is the array from new int[1000] stored?', ['On the stack', 'On the heap', 'In the class', 'In a register'], 1, 'Everything created with new is on the heap; the variable on the stack refers to it.', 'memory')),
      q(choice('mr-p-2', 'When can an object be garbage collected?', ['When its method returns', 'When no live reference reaches it', 'Every second', 'Never in Java'], 1, 'Reachability decides.', 'memory')),
    ],
  },
  mistakes: [
    'Thinking = copies an object.',
    'Using clone() on a 2-D array and expecting the rows to be copied.',
    'Calling a method on a reference that may be null.',
  ],
  interview: [{ q: 'Why does recursion depth matter in Java?', a: 'Each call takes a stack frame; the default stack holds a few thousand to tens of thousands of frames, so very deep recursion throws StackOverflowError.' }],
  problems: [
    problem({
      id: 'mr-swap-ends', title: 'Swap the ends', difficulty: 'beginner', concepts: ['references'],
      statement: 'Swap the first and last elements of a, in place.',
      constraints: ['0 ≤ a.length ≤ 10⁴'],
      sig: { name: 'swapEnds', params: [['a', 'int[]']], returns: 'void' }, inPlace: 0,
      tests: [
        { args: [[1, 2, 3]], expect: [3, 2, 1], sample: true }, { args: [[]], expect: [], note: 'empty: nothing to swap' },
        { args: [[5]], expect: [5] }, { args: [[1, 2]], expect: [2, 1] }, { args: [[9, 8, 7, 6]], expect: [6, 8, 7, 9] },
      ],
      hints: ['The caller’s array is the one you change.', 'Use a temporary variable for the swap.', 'Guard against length < 2.'],
      approaches: [{ title: 'Temp swap', idea: 't = a[0]; a[0] = a[n − 1]; a[n − 1] = t.', code: String.raw`class Solution {
    public void swapEnds(int[] a) {
        if (a.length < 2) return;
        int t = a[0];
        a[0] = a[a.length - 1];
        a[a.length - 1] = t;
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
    problem({
      id: 'mr-transpose', title: 'Transpose a grid', difficulty: 'easy', concepts: ['references', 'memory'],
      statement: 'Return a new grid where row i is column i of g. A 2 × 3 grid becomes 3 × 2.',
      constraints: ['1 ≤ rows, cols ≤ 100'],
      sig: { name: 'transpose', params: [['g', 'int[][]']], returns: 'int[][]' },
      tests: [
        { args: [[[1, 2, 3], [4, 5, 6]]], expect: [[1, 4], [2, 5], [3, 6]], sample: true },
        { args: [[[7]]], expect: [[7]] }, { args: [[[1, 2], [3, 4]]], expect: [[1, 3], [2, 4]] },
        { args: [[[1], [2], [3]]], expect: [[1, 2, 3]] }, { args: [[[0, -1, 5]]], expect: [[0], [-1], [5]] },
      ],
      hints: ['The new grid has cols rows and rows cols.', 'Allocate it with new int[cols][rows].', 't[j][i] = g[i][j].'],
      approaches: [{ title: 'New grid, swapped indices', idea: 'Fill t[j][i] from g[i][j].', code: String.raw`class Solution {
    public int[][] transpose(int[][] g) {
        int r = g.length, c = g[0].length;
        int[][] t = new int[c][r];
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++)
                t[j][i] = g[i][j];
        return t;
    }
}`, time: 'O(r·c)', space: 'O(r·c)' }],
      expected: { time: 'O(r·c)', space: 'O(r·c)' },
    }),
  ],
  assessment: {
    quiz: [
      output('mr-a-1', 'What does this print?', 'int[] a = {1};\nint[] b = {1};\nSystem.out.println(a == b);', 'false', 'Two arrays with equal contents are still two objects.', 'references'),
      choice('mr-a-2', 'int x = 3; int y = x; y = 4; What is x?', ['3', '4', '0', 'null'], 0, 'Primitives are copied by value.', 'references'),
      choice('mr-a-3', 'Which throws NullPointerException?', ['String s = null; s.length();', 'String s = ""; s.length();', 'int[] a = new int[0];', 'Object o = null;'], 0, 'Calling a method on null.', 'references'),
      choice('mr-a-4', 'Infinite recursion ends with…', ['OutOfMemoryError on the heap', 'StackOverflowError', 'NullPointerException', 'A wrong answer'], 1, 'Each call adds a stack frame until the stack is full.', 'memory'),
    ],
    problems: ['mr-transpose'],
  },
  takeaways: [
    'Locals live on the stack; objects on the heap.',
    'Object variables hold references; = copies the reference.',
    'Unreachable objects are garbage collected.',
  ],
  sources: [{ title: 'The Java Language Specification §4.3: Reference Types and Values', url: 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-4.html#jls-4.3' }],
}

export const equalsHashCode: Topic = {
  id: 'equals-hashcode',
  title: 'equals and hashCode',
  summary: 'Make your own objects work as HashMap keys and HashSet members by overriding equals and hashCode together.',
  tagline: 'Equal objects, equal hashes',
  hook: { big: '2 methods', small: 'that must agree, or HashSet treats equal points as different.' },
  terms: [
    { term: 'equals', def: 'Decides whether two objects mean the same thing.' },
    { term: 'hashCode', def: 'An int used to pick a bucket in a hash table.' },
    { term: 'Contract', def: 'If a.equals(b) then a.hashCode() == b.hashCode().' },
  ],
  minutes: 30,
  difficulty: 'easy',
  prerequisites: ['memory-references'],
  objectives: [
    'Override equals and hashCode correctly',
    'Explain why both are needed for hash-based collections',
    'Use Objects.hash and Objects.equals',
  ],
  concepts: ['equals-hashcode', 'hashing'],
  steps: {
    understand: [
      p('By default, equals is ==: two Point objects with the same x and y are not equal, and they get different hash codes. Put both in a HashSet and it keeps both.'),
      key('The contract', 'Equal objects must have equal hash codes. HashSet first jumps to the bucket by hashCode, then checks equals there. If equal objects land in different buckets, equals never even runs.'),
    ],
    logic: [
      ol([
        'equals(Object o): if this == o return true; if o isn’t a Point return false.',
        'Cast and compare the fields that define equality.',
        'hashCode(): combine the same fields, e.g. Objects.hash(x, y) or 31 * x + y.',
        'Don’t change those fields while the object is in a set or is a map key.',
      ]),
      warn('Override, don’t overload', 'equals(Point p) is a new method, not an override. It must be equals(Object o), or HashSet ignores it.'),
    ],
    java: [
      java('A Point that works in a HashSet', String.raw`import java.util.*;

public class Main {
    static class Point {
        final int x, y;
        Point(int x, int y) { this.x = x; this.y = y; }

        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Point)) return false;
            Point p = (Point) o;
            return x == p.x && y == p.y;
        }

        @Override public int hashCode() { return 31 * x + y; }
    }

    public static void main(String[] args) {
        Set<Point> seen = new HashSet<>();
        seen.add(new Point(1, 2));
        seen.add(new Point(1, 2));      // equal: not added again
        seen.add(new Point(2, 1));
        System.out.println(seen.size());
        System.out.println(seen.contains(new Point(2, 1)));
    }
}`, '2\ntrue'),
    ],
    dryrun: [
      trace(['add', 'hashCode', 'Bucket has an equal one?', 'Size'], [['(1, 2)', '33', 'no', '1'], ['(1, 2)', '33', 'yes: skip', '1'], ['(2, 1)', '63', 'no', '2']]),
      q(choice('eh-dry-1', 'If Point overrode equals but not hashCode, adding (1, 2) twice would most likely give size…', ['1', '2', '0', 'an error'], 1, 'The two objects get different default hash codes, so they land in different buckets and equals isn’t consulted.', 'equals-hashcode')),
    ],
    complexity: [p('A good hashCode spreads objects across buckets, keeping HashSet and HashMap operations O(1) on average. A bad one (say, return 0) puts everything in one bucket and they slow toward O(n) (Java switches crowded buckets to trees, so O(log n)).')],
    practise: [
      q(choice('eh-p-1', 'Which hashCode is valid but terrible?', ['31 * x + y', 'Objects.hash(x, y)', 'return 7;', 'x ^ (y << 16)'], 2, 'It keeps the contract (equal → equal) but sends everything to one bucket.', 'hashing')),
      q(choice('eh-p-2', 'Which signature overrides equals?', ['public boolean equals(Point p)', 'public boolean equals(Object o)', 'public int equals(Object o)', 'boolean equal(Object o)'], 1, 'The parameter must be Object.', 'equals-hashcode')),
    ],
  },
  mistakes: [
    'Overriding equals without hashCode.',
    'Writing equals(Point p) instead of equals(Object o).',
    'Changing a key’s fields while it is in a HashSet.',
  ],
  interview: [{ q: 'Do two objects with the same hashCode have to be equal?', a: 'No. Collisions are allowed; only the reverse holds: equal objects must have the same hashCode.' }],
  problems: [
    problem({
      id: 'eh-distinct-points', title: 'Count distinct points', difficulty: 'easy', concepts: ['equals-hashcode', 'hashing'],
      statement: [p('points[i] = [x, y]. Return how many different points there are. The starter puts Point objects in a HashSet, but Point is missing equals and hashCode, so duplicates are counted twice. Fix Point.')],
      constraints: ['0 ≤ points.length ≤ 10⁴'],
      sig: { name: 'distinct', params: [['points', 'int[][]']], returns: 'int' },
      starter: String.raw`import java.util.*;

class Solution {
    static class Point {
        final int x, y;
        Point(int x, int y) { this.x = x; this.y = y; }
        // Add equals and hashCode
    }

    public int distinct(int[][] points) {
        Set<Point> set = new HashSet<>();
        for (int[] p : points) set.add(new Point(p[0], p[1]));
        return set.size();
    }
}`,
      tests: [
        { args: [[[1, 2], [1, 2], [2, 1]]], expect: 2, sample: true }, { args: [[]], expect: 0 },
        { args: [[[0, 0]]], expect: 1 }, { args: [[[5, 5], [5, 5], [5, 5]]], expect: 1 }, { args: [[[1, -1], [-1, 1], [1, 1], [-1, -1]]], expect: 4 },
      ],
      hints: ['HashSet needs both methods.', 'equals compares x and y; hashCode combines them.', 'equals(Object o) with instanceof; hashCode = 31 * x + y.'],
      approaches: [{ title: 'Override both', idea: 'Value equality on (x, y) with a matching hash.', code: String.raw`import java.util.*;

class Solution {
    static class Point {
        final int x, y;
        Point(int x, int y) { this.x = x; this.y = y; }
        @Override public boolean equals(Object o) {
            if (!(o instanceof Point)) return false;
            Point p = (Point) o;
            return x == p.x && y == p.y;
        }
        @Override public int hashCode() { return 31 * x + y; }
    }

    public int distinct(int[][] points) {
        Set<Point> set = new HashSet<>();
        for (int[] p : points) set.add(new Point(p[0], p[1]));
        return set.size();
    }
}`, time: 'O(n) average', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'eh-unordered-pairs', title: 'Distinct unordered pairs', difficulty: 'medium', concepts: ['equals-hashcode', 'hashing'],
      statement: 'pairs[i] = [a, b]. Treat [a, b] and [b, a] as the same pair. Return how many different pairs there are.',
      constraints: ['0 ≤ pairs.length ≤ 10⁴'],
      sig: { name: 'countPairs', params: [['pairs', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 2], [2, 1], [3, 4]]], expect: 2, sample: true }, { args: [[]], expect: 0 }, { args: [[[5, 5], [5, 5]]], expect: 1 },
        { args: [[[1, 2], [1, 3], [3, 1], [2, 1]]], expect: 2 }, { args: [[[0, -1], [-1, 0], [0, 1]]], expect: 2 },
      ],
      hints: ['Equal pairs must hash the same whatever the order.', 'Store each pair in a fixed order: smaller first.', 'Pair(min, max) with equals and hashCode on those two fields.'],
      approaches: [{ title: 'Normalise, then hash', idea: 'Store (min, max) so both orders become one object.', code: String.raw`import java.util.*;

class Solution {
    static class Pair {
        final int lo, hi;
        Pair(int a, int b) { lo = Math.min(a, b); hi = Math.max(a, b); }
        @Override public boolean equals(Object o) {
            return o instanceof Pair && ((Pair) o).lo == lo && ((Pair) o).hi == hi;
        }
        @Override public int hashCode() { return Objects.hash(lo, hi); }
    }

    public int countPairs(int[][] pairs) {
        Set<Pair> set = new HashSet<>();
        for (int[] p : pairs) set.add(new Pair(p[0], p[1]));
        return set.size();
    }
}`, time: 'O(n) average', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('eh-a-1', 'a.equals(b) is true. What must be true of their hash codes?', ['They’re different', 'They’re equal', 'Nothing', 'Both are 0'], 1, 'That is the contract.', 'equals-hashcode'),
      choice('eh-a-2', 'Why does HashSet need hashCode at all?', ['To sort elements', 'To jump to one bucket instead of checking every element', 'To print the set', 'To save memory'], 1, 'hashCode picks the bucket; equals checks inside it.', 'hashing'),
      output('eh-a-3', 'What does this print?', 'java.util.Set<String> s = new java.util.HashSet<>();\ns.add(new String("x"));\ns.add(new String("x"));\nSystem.out.println(s.size());', '1', 'String overrides equals and hashCode by content.', 'equals-hashcode'),
      choice('eh-a-4', 'A key in a HashMap changes a field used in hashCode. Then…', ['Nothing happens', 'get may no longer find it', 'The map re-sorts', 'Java throws an error'], 1, 'It now sits in a bucket its new hash doesn’t point to.', 'hashing'),
    ],
    problems: ['eh-distinct-points'],
  },
  takeaways: [
    'Override equals(Object) and hashCode together.',
    'Equal objects must have equal hash codes.',
    'Keep key fields final.',
  ],
  sources: [{ title: 'Bloch, Effective Java 3rd ed., Items 10–11' }, { title: 'Java SE 17 API: Object.hashCode', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/Object.html#hashCode()' }],
}

export const inheritanceInterfaces: Topic = {
  id: 'inheritance-interfaces',
  title: 'Inheritance, polymorphism and interfaces',
  summary: 'extends, implements, overriding, and calling the right method through a general type.',
  tagline: 'One type, many shapes',
  hook: { big: 'List<Integer> a', small: '= new ArrayList<>() is polymorphism you already use.' },
  terms: [
    { term: 'extends', def: 'A class inherits fields and methods from one parent class.' },
    { term: 'interface', def: 'A list of methods a class promises to have.' },
    { term: 'Override', def: 'A subclass replaces a parent method with its own version.' },
    { term: 'Polymorphism', def: 'The object’s real class decides which version runs.' },
  ],
  minutes: 30,
  difficulty: 'easy',
  prerequisites: ['classes-objects'],
  objectives: [
    'Write an interface and classes that implement it',
    'Override methods and predict which one runs',
    'Program to an interface: List, Map, Queue',
  ],
  concepts: ['oop', 'polymorphism'],
  steps: {
    understand: [
      p('An interface Shape { double area(); } says what a shape can do, not how. Circle and Square implement it differently. Code that takes a Shape works with both and with any shape added later.'),
      key('Why it matters here', 'Java’s collections are interfaces (List, Set, Map, Queue) with several implementations. You write List<Integer> list = new ArrayList<>() and can swap in a LinkedList without touching the rest.'),
    ],
    logic: [
      ul([
        'A class extends one class but may implement many interfaces.',
        'abstract class: may have fields and some code, can’t be built with new.',
        'The variable’s type decides which methods you may call; the object’s class decides which code runs.',
        'super.method() calls the parent’s version from inside an override.',
      ]),
      tip('@Override', 'Write @Override above overriding methods: the compiler then catches a misspelt name.'),
    ],
    java: [
      java('An interface and two shapes', String.raw`public class Main {
    interface Shape { double area(); String name(); }

    static class Square implements Shape {
        final double side;
        Square(double side) { this.side = side; }
        public double area() { return side * side; }
        public String name() { return "square"; }
    }

    static class Rect implements Shape {
        final double w, h;
        Rect(double w, double h) { this.w = w; this.h = h; }
        public double area() { return w * h; }
        public String name() { return "rect"; }
    }

    public static void main(String[] args) {
        Shape[] shapes = { new Square(3), new Rect(2, 5) };
        double total = 0;
        for (Shape s : shapes) {
            System.out.println(s.name() + " " + s.area());
            total += s.area();
        }
        System.out.println(total);
    }
}`, 'square 9.0\nrect 10.0\n19.0'),
    ],
    dryrun: [
      trace(['Variable type', 'Object', 's.area() runs'], [['Shape', 'Square(3)', 'Square.area → 9.0'], ['Shape', 'Rect(2, 5)', 'Rect.area → 10.0']]),
      q(output('ii-dry-1', 'What does this print?', String.raw`public class Main {
    static class A { String who() { return "A"; } }
    static class B extends A { String who() { return "B"; } }
    public static void main(String[] args) {
        A x = new B();
        System.out.println(x.who());
    }
}`, 'B', 'The object is a B, so B’s override runs.', 'polymorphism')),
    ],
    complexity: [p('Calling a method through an interface costs O(1): the JVM looks up the real class’s version, and usually optimises it away.')],
    practise: [
      q(choice('ii-p-1', 'How many classes can a Java class extend?', ['0', '1', '2', 'Any number'], 1, 'One parent class; any number of interfaces.', 'oop')),
      q(choice('ii-p-2', 'List<Integer> a = new ArrayList<>(); Which call fails to compile?', ['a.add(1)', 'a.get(0)', 'a.ensureCapacity(10)', 'a.size()'], 2, 'ensureCapacity is on ArrayList, not on the List interface the variable is typed as.', 'polymorphism')),
    ],
  },
  mistakes: [
    'Misspelling an overriding method so it doesn’t override (use @Override).',
    'Typing variables as the concrete class (ArrayList) when the interface (List) would do.',
    'Expecting fields to behave polymorphically like methods (they don’t).',
  ],
  interview: [{ q: 'Abstract class or interface?', a: 'Interface for a capability many unrelated classes can have; abstract class to share code and state between closely related classes.' }],
  problems: [
    problem({
      id: 'ii-total-area', title: 'Total area of shapes', difficulty: 'easy', concepts: ['polymorphism'],
      statement: 'kinds[i] is "square" (side sizes[i]) or "circle" (radius sizes[i]). Make a Shape interface with area(), build the shapes, and return the total area. Use Math.PI for circles.',
      constraints: ['0 ≤ kinds.length ≤ 10⁴', '1 ≤ sizes[i] ≤ 100'],
      sig: { name: 'totalArea', params: [['kinds', 'String[]'], ['sizes', 'int[]']], returns: 'double' },
      compare: 'float',
      tests: [
        { args: [['square', 'square'], [2, 3]], expect: 13, sample: true }, { args: [['circle'], [1]], expect: 3.141592653589793, sample: true },
        { args: [[], []], expect: 0 }, { args: [['square', 'circle'], [10, 2]], expect: 112.56637061435917 }, { args: [['circle', 'circle'], [3, 4]], expect: 78.53981633974483 },
      ],
      hints: ['One interface, two classes.', 'Create a Square or a Circle from each kind, then sum area().', 'Circle area is Math.PI * r * r.'],
      approaches: [{ title: 'Interface and two classes', idea: 'Build the right shape, sum through the interface.', code: String.raw`class Solution {
    interface Shape { double area(); }
    static class Square implements Shape { final double s; Square(double s) { this.s = s; } public double area() { return s * s; } }
    static class Circle implements Shape { final double r; Circle(double r) { this.r = r; } public double area() { return Math.PI * r * r; } }

    public double totalArea(String[] kinds, int[] sizes) {
        double total = 0;
        for (int i = 0; i < kinds.length; i++) {
            Shape s = kinds[i].equals("square") ? new Square(sizes[i]) : new Circle(sizes[i]);
            total += s.area();
        }
        return total;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'ii-speak', title: 'Animals speak', difficulty: 'easy', concepts: ['oop', 'polymorphism'],
      statement: 'Write an abstract class Animal with an abstract sound(), and Dog ("woof"), Cat ("meow") and Cow ("moo"). For each name in animals ("dog", "cat", "cow"), add its sound to the result.',
      constraints: ['0 ≤ animals.length ≤ 10⁴'],
      sig: { name: 'speak', params: [['animals', 'String[]']], returns: 'List<String>' },
      tests: [
        { args: [['dog', 'cat']], expect: ['woof', 'meow'], sample: true }, { args: [[]], expect: [] },
        { args: [['cow']], expect: ['moo'] }, { args: [['cat', 'cat', 'dog']], expect: ['meow', 'meow', 'woof'] }, { args: [['cow', 'dog', 'cat']], expect: ['moo', 'woof', 'meow'] },
      ],
      hints: ['abstract String sound(); in the parent.', 'Each subclass overrides sound.', 'A small factory: name → new Dog() / new Cat() / new Cow().'],
      approaches: [{ title: 'Abstract class and overrides', idea: 'The object’s class picks the sound.', code: String.raw`import java.util.*;

class Solution {
    static abstract class Animal { abstract String sound(); }
    static class Dog extends Animal { String sound() { return "woof"; } }
    static class Cat extends Animal { String sound() { return "meow"; } }
    static class Cow extends Animal { String sound() { return "moo"; } }

    public List<String> speak(String[] animals) {
        List<String> out = new ArrayList<>();
        for (String a : animals) {
            Animal x = a.equals("dog") ? new Dog() : a.equals("cat") ? new Cat() : new Cow();
            out.add(x.sound());
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ii-a-1', 'Shape s = new Circle(2); s.area() runs…', ['Shape’s area', 'Circle’s area', 'Whichever was defined first', 'Nothing: interfaces have no code'], 1, 'The real class decides.', 'polymorphism'),
      choice('ii-a-2', 'Which can’t be instantiated with new?', ['A class', 'An abstract class', 'A subclass', 'An ArrayList'], 1, 'Abstract classes and interfaces are incomplete by design.', 'oop'),
      multi('ii-a-3', 'Which are interfaces in java.util? (Choose all that apply.)', ['List', 'ArrayList', 'Map', 'Queue'], [0, 2, 3], 'ArrayList is a class implementing List.', 'polymorphism'),
      choice('ii-a-4', 'What does @Override do?', ['Makes the method faster', 'Asks the compiler to check it really overrides', 'Makes it static', 'Hides the parent method at run time'], 1, 'A typo in the name becomes a compile error.', 'oop'),
    ],
    problems: ['ii-total-area'],
  },
  takeaways: [
    'Interfaces say what; classes say how.',
    'The object’s class decides which overridden method runs.',
    'Declare variables by interface: List, Map, Queue.',
  ],
  sources: [{ title: 'The Java Tutorials: Interfaces and Inheritance', url: 'https://docs.oracle.com/javase/tutorial/java/IandI/index.html' }],
}

export const generics: Topic = {
  id: 'generics',
  title: 'Generics',
  summary: 'Write one class or method that works for any type, safely: List<T>, Pair<A, B>, <T extends Comparable<T>>.',
  tagline: 'Write it once, for every type',
  hook: { big: '<T>', small: 'lets one Stack class hold Integers, Strings or Nodes.' },
  terms: [
    { term: 'Type parameter', def: 'A placeholder like T, filled in when the class is used: Box<String>.' },
    { term: 'Bound', def: 'A limit on T: <T extends Comparable<T>> means T can be compared.' },
    { term: 'Erasure', def: 'Java removes generic types after compiling; at run time a List<String> is just a List.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['inheritance-interfaces'],
  objectives: [
    'Write a generic class and a generic method',
    'Use a bound to require compareTo',
    'Know the main erasure limits (no new T[], no primitives as T)',
  ],
  concepts: ['generics'],
  steps: {
    understand: [
      p('Without generics a list of Object would accept anything and every read needs a cast that can fail at run time. With List<String>, the compiler checks every add and every get is a String.'),
      key('Only reference types', 'T can’t be int: write List<Integer>, not List<int>. Java boxes the values for you.'),
    ],
    logic: [
      ul([
        'Generic class: class Box<T> { T value; }',
        'Generic method: static <T> T last(List<T> list) — the <T> before the return type declares it.',
        'Bounded: static <T extends Comparable<T>> T max(List<T> list) can call a.compareTo(b).',
        'Wildcards: List<? extends Number> reads Numbers; you’ll mostly need them in library code.',
      ]),
      warn('No new T[]', 'Erasure means Java doesn’t know T at run time. Use an ArrayList<T>, or (T[]) new Object[n] with a warning.'),
    ],
    java: [
      java('A generic class and a bounded method', String.raw`import java.util.*;

public class Main {
    static class Pair<A, B> {
        final A first; final B second;
        Pair(A first, B second) { this.first = first; this.second = second; }
        public String toString() { return "(" + first + ", " + second + ")"; }
    }

    static <T extends Comparable<T>> T max(List<T> items) {
        T best = items.get(0);
        for (T x : items) if (x.compareTo(best) > 0) best = x;
        return best;
    }

    public static void main(String[] args) {
        Pair<String, Integer> p = new Pair<>("age", 30);
        System.out.println(p);
        System.out.println(max(Arrays.asList(4, 9, 2)));
        System.out.println(max(Arrays.asList("pear", "apple", "plum")));
    }
}`, '(age, 30)\n9\nplum'),
    ],
    dryrun: [
      trace(['Call', 'T becomes', 'Result'], [['max([4, 9, 2])', 'Integer', '9'], ['max(["pear", "apple", "plum"])', 'String', 'plum (alphabetically last)']]),
      q(choice('ge-dry-1', 'Can you call max(List<Object>) with the method above?', ['Yes', 'No: Object isn’t Comparable', 'Only with a cast', 'Only for numbers'], 1, 'The bound requires T to implement Comparable<T>.', 'generics')),
    ],
    complexity: [p('Generics cost nothing at run time: they are compile-time checks. Boxing (List<Integer>) does cost memory, about 16 bytes per Integer instead of 4 for an int.')],
    practise: [
      q(choice('ge-p-1', 'Which declaration is valid?', ['List<int> a', 'List<Integer> a', 'List<Integer>[] a = new List<Integer>[3]', 'T[] a = new T[3]'], 1, 'Type arguments must be reference types; generic arrays can’t be created directly.', 'generics')),
      q(choice('ge-p-2', 'Where does a generic method declare its type parameter?', ['After the name', 'Before the return type', 'In the class only', 'In the parameters'], 1, 'static <T> T first(List<T> a).', 'generics')),
    ],
  },
  mistakes: [
    'Using raw types (List instead of List<Integer>), which turns off the checks.',
    'Trying new T[n].',
    'Forgetting the bound and then calling compareTo.',
  ],
  interview: [{ q: 'What is type erasure?', a: 'The compiler checks generic types, then removes them; at run time all List<…> are List. So you can’t ask instanceof List<String> or create new T[].' }],
  problems: [
    problem({
      id: 'ge-max-word', title: 'Largest by a generic method', difficulty: 'easy', concepts: ['generics'],
      statement: 'Write a generic method <T extends Comparable<T>> T maxOf(T[] items) and use it to return the alphabetically last word.',
      constraints: ['1 ≤ words.length ≤ 10⁴'],
      sig: { name: 'lastWord', params: [['words', 'String[]']], returns: 'String' },
      tests: [
        { args: [['pear', 'apple', 'plum']], expect: 'plum', sample: true }, { args: [['a']], expect: 'a' },
        { args: [['b', 'a', 'c', 'a']], expect: 'c' }, { args: [['Zebra', 'apple']], expect: 'apple', note: 'lowercase letters sort after capitals' }, { args: [['same', 'same']], expect: 'same' },
      ],
      hints: ['The bound gives you compareTo.', 'Track the best item; replace it when compareTo says bigger.', 'static <T extends Comparable<T>> T maxOf(T[] a) { … } then return maxOf(words).'],
      approaches: [{ title: 'Bounded generic max', idea: 'One method works for any Comparable type.', code: String.raw`class Solution {
    static <T extends Comparable<T>> T maxOf(T[] items) {
        T best = items[0];
        for (T x : items) if (x.compareTo(best) > 0) best = x;
        return best;
    }

    public String lastWord(String[] words) {
        return maxOf(words);
    }
}`, time: 'O(n·L)', space: 'O(1)' }],
      expected: { time: 'O(n·L)', space: 'O(1)' },
    }),
    problem({
      id: 'ge-reverse-list', title: 'Reverse any list', difficulty: 'easy', concepts: ['generics'],
      statement: 'Write a generic <T> List<T> reversed(List<T> list) that returns a new reversed list, and use it on nums.',
      constraints: ['0 ≤ nums.size() ≤ 10⁴'],
      sig: { name: 'reverse', params: [['nums', 'List<Integer>']], returns: 'List<Integer>' },
      tests: [
        { args: [[1, 2, 3]], expect: [3, 2, 1], sample: true }, { args: [[]], expect: [] }, { args: [[7]], expect: [7] },
        { args: [[1, 1, 2]], expect: [2, 1, 1] }, { args: [[-3, 0, 3, 6]], expect: [6, 3, 0, -3] },
      ],
      hints: ['<T> before the return type.', 'Add elements from the last index back to 0 into a new ArrayList<T>.', 'for (int i = list.size() - 1; i >= 0; i--) out.add(list.get(i));'],
      approaches: [{ title: 'Generic copy backwards', idea: 'Works for List<String>, List<Node>, anything.', code: String.raw`import java.util.*;

class Solution {
    static <T> List<T> reversed(List<T> list) {
        List<T> out = new ArrayList<>(list.size());
        for (int i = list.size() - 1; i >= 0; i--) out.add(list.get(i));
        return out;
    }

    public List<Integer> reverse(List<Integer> nums) {
        return reversed(nums);
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ge-a-1', 'What do generics mainly give you?', ['Faster code', 'Type checks at compile time without casts', 'Primitive collections', 'Smaller objects'], 1, 'Errors move from run time to compile time.', 'generics'),
      choice('ge-a-2', '<T extends Comparable<T>> means…', ['T is a subclass of a class called Comparable only', 'T can be compared with compareTo', 'T must be a number', 'T is final'], 1, 'For interfaces, extends means implements in a bound.', 'generics'),
      output('ge-a-3', 'What does this print?', 'java.util.List<String> a = new java.util.ArrayList<>();\na.add("x");\nString s = a.get(0);\nSystem.out.println(s + a.size());', 'x1', 'No cast needed: get returns String.', 'generics'),
      choice('ge-a-4', 'Why can’t you write List<int>?', ['int is too small', 'Type arguments must be reference types', 'It’s deprecated', 'It is allowed'], 1, 'Use List<Integer>; Java boxes the values.', 'generics'),
    ],
    problems: ['ge-max-word'],
  },
  takeaways: [
    'Generics give compile-time type safety with no casts.',
    '<T extends Comparable<T>> lets generic code compare.',
    'Only reference types; no new T[].',
  ],
  sources: [{ title: 'The Java Tutorials: Generics', url: 'https://docs.oracle.com/javase/tutorial/java/generics/index.html' }],
}

export const wrappersBoxing: Topic = {
  id: 'wrappers-boxing',
  title: 'Wrapper classes and autoboxing',
  summary: 'Integer, Long, Character and friends: how Java converts to and from primitives, and the == trap with Integer.',
  tagline: 'int inside, Integer outside',
  hook: { big: '127 == 127', small: 'is true for Integers, 128 == 128 is false. Use equals.' },
  terms: [
    { term: 'Wrapper', def: 'An object holding one primitive: Integer for int, Character for char…' },
    { term: 'Autoboxing', def: 'Java turns an int into an Integer automatically, and back (unboxing).' },
    { term: 'Integer cache', def: 'Integer.valueOf reuses objects for −128 to 127.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['generics'],
  objectives: [
    'Know when Java boxes and unboxes',
    'Compare wrapper values with equals or by unboxing',
    'Use Integer and Character helper methods',
  ],
  concepts: ['boxing'],
  steps: {
    understand: [
      p('Collections hold objects, so List<Integer> stores Integer objects. list.add(5) boxes 5 into an Integer; int x = list.get(0) unboxes it. It’s convenient, but each box is an object on the heap.'),
      key('== compares objects', 'For two Integers, == asks “same object?”. Small values (−128..127) are cached so it looks right in tests, then breaks on real data. Compare with a.equals(b) or a.intValue() == b.intValue().'),
    ],
    logic: [
      table(['Primitive', 'Wrapper', 'Useful methods'], [
        ['int', 'Integer', 'parseInt, MAX_VALUE, compare, toBinaryString'],
        ['long', 'Long', 'parseLong, MAX_VALUE'],
        ['char', 'Character', 'isDigit, isLetter, toLowerCase'],
        ['double', 'Double', 'parseDouble, compare'],
        ['boolean', 'Boolean', 'parseBoolean'],
      ]),
      warn('Unboxing null', 'Integer x = map.get(k); int y = x; throws NullPointerException when the key is missing. Use getOrDefault.'),
    ],
    java: [
      java('Boxing and helpers', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>();
        list.add(1000);                         // boxed
        list.add(1000);
        int sum = list.get(0) + list.get(1);   // unboxed
        System.out.println(sum);
        System.out.println(list.get(0).equals(list.get(1)));
        System.out.println(Character.isDigit('7') + " " + Character.toUpperCase('q'));
        System.out.println(Integer.toBinaryString(10));
        System.out.println(Integer.compare(3, 8));
    }
}`, '2000\ntrue\ntrue Q\n1010\n-1'),
    ],
    dryrun: [
      trace(['Code', 'What Java does'], [['Integer a = 5;', 'Integer.valueOf(5): box'], ['int b = a;', 'a.intValue(): unbox'], ['a + 1', 'unbox, add, result is int'], ['list.add(x)', 'box x if it’s an int']]),
      q(choice('wb-dry-1', 'Integer a = 1000, b = 1000; what is a == b most likely?', ['true', 'false', 'a compile error', 'a NullPointerException'], 1, '1000 is outside the cache, so two different objects.', 'boxing')),
    ],
    complexity: [p('Boxing allocates an object (except cached values): about 16 bytes versus 4 for an int, plus a reference. For big numeric data, prefer int[] over List<Integer>.')],
    practise: [
      q(choice('wb-p-1', 'Safest way to compare two Integer values a and b?', ['a == b', 'a.equals(b)', 'a = b', 'a.compareTo(b) == 1'], 1, 'equals compares values.', 'boxing')),
      q(output('wb-p-2', 'What does this print?', 'Integer x = 7;\nint y = x * 2;\nSystem.out.println(y);', '14', 'x unboxes to 7, multiplied as an int.', 'boxing')),
    ],
  },
  mistakes: [
    'Comparing Integers with ==.',
    'Unboxing a null from a map.',
    'List<Integer>.remove(1) removes index 1; remove(Integer.valueOf(1)) removes the value 1.',
  ],
  interview: [{ q: 'Why does List<Integer>.remove(1) surprise people?', a: 'remove(int index) and remove(Object o) both exist; an int argument picks the index version.' }],
  problems: [
    problem({
      id: 'wb-sum-list', title: 'Sum a list of Integers', difficulty: 'beginner', concepts: ['boxing'],
      statement: 'Return the sum of nums.',
      constraints: ['0 ≤ nums.size() ≤ 10⁵', 'values fit in an int'],
      sig: { name: 'sum', params: [['nums', 'List<Integer>']], returns: 'long' },
      tests: [
        { args: [[1, 2, 3]], expect: 6, sample: true }, { args: [[]], expect: 0 }, { args: [[-1, 1]], expect: 0 },
        { args: [[2147483647, 1]], expect: 2147483648, note: 'needs long' }, { args: [[1000, 1000]], expect: 2000 },
      ],
      hints: ['for (int x : nums) unboxes each element.', 'Add into a long.', 'long s = 0; for (int x : nums) s += x;'],
      approaches: [{ title: 'Unboxing loop', idea: 'Each Integer unboxes to int as you add.', code: String.raw`import java.util.*;

class Solution {
    public long sum(List<Integer> nums) {
        long s = 0;
        for (int x : nums) s += x;
        return s;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'wb-same-positions', title: 'Equal at the same position', difficulty: 'easy', concepts: ['boxing'],
      statement: 'a and b have the same length. Return how many indices i have a.get(i) equal to b.get(i). Watch out: values can be large.',
      constraints: ['0 ≤ a.size() = b.size() ≤ 10⁴', '−10⁶ ≤ values ≤ 10⁶'],
      sig: { name: 'samePositions', params: [['a', 'List<Integer>'], ['b', 'List<Integer>']], returns: 'int' },
      tests: [
        { args: [[1, 2, 3], [1, 5, 3]], expect: 2, sample: true }, { args: [[], []], expect: 0 },
        { args: [[1000, 2000], [1000, 2000]], expect: 2, sample: true, note: 'outside the Integer cache: == fails here' },
        { args: [[-129, 128], [-129, 127]], expect: 1 }, { args: [[5], [6]], expect: 0 },
      ],
      hints: ['These are Integer objects, not ints.', '== compares objects; small values happen to be shared.', 'Use a.get(i).equals(b.get(i)), or compare as ints.'],
      approaches: [{ title: 'equals, not ==', idea: 'Compare values, not objects.', code: String.raw`import java.util.*;

class Solution {
    public int samePositions(List<Integer> a, List<Integer> b) {
        int count = 0;
        for (int i = 0; i < a.size(); i++) {
            if (a.get(i).equals(b.get(i))) count++;
        }
        return count;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('wb-a-1', 'list.add(5) on a List<Integer> does what with 5?', ['Stores the int directly', 'Boxes it into an Integer', 'Throws an error', 'Converts it to a String'], 1, 'Collections hold objects.', 'boxing'),
      choice('wb-a-2', 'map.get(k) returns null for a missing key. int v = map.get(k); then…', ['v is 0', 'NullPointerException', 'v is −1', 'a compile error'], 1, 'Unboxing null throws.', 'boxing'),
      output('wb-a-3', 'What does this print?', 'System.out.println(Character.getNumericValue(\'8\') + 1);', '9', 'The char \'8\' has numeric value 8.', 'boxing'),
      choice('wb-a-4', 'For a million numbers, which uses the least memory?', ['ArrayList<Integer>', 'int[]', 'LinkedList<Integer>', 'Integer[]'], 1, 'No boxes, no references: 4 bytes each.', 'boxing'),
    ],
    problems: ['wb-same-positions'],
  },
  takeaways: [
    'Collections box primitives; for-each and arithmetic unbox them.',
    'Compare wrappers with equals.',
    'Unboxing null throws; use getOrDefault.',
  ],
  sources: [{ title: 'The Java Tutorials: Autoboxing and Unboxing', url: 'https://docs.oracle.com/javase/tutorial/java/data/autoboxing.html' }],
}

export const exceptions: Topic = {
  id: 'exceptions',
  title: 'Exceptions',
  summary: 'try, catch, finally, throw, and checked versus unchecked exceptions.',
  tagline: 'Fail loudly, recover deliberately',
  hook: { big: 'throw', small: 'stops the method at once and hands the problem to whoever can handle it.' },
  terms: [
    { term: 'Exception', def: 'An object describing an error; throwing it unwinds the call stack.' },
    { term: 'Checked', def: 'Must be caught or declared with throws (e.g. IOException).' },
    { term: 'Unchecked', def: 'RuntimeException and its subclasses; no declaration needed.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['inheritance-interfaces'],
  objectives: [
    'Catch an exception and recover',
    'Throw your own exception for invalid input',
    'Tell checked from unchecked exceptions',
  ],
  concepts: ['exceptions'],
  steps: {
    understand: [
      p('When code hits something it can’t handle, it throws an exception. Java leaves the current method, then the one that called it, until a matching catch is found. If none is, the program stops with a stack trace.'),
      key('In algorithms', 'Most DSA code avoids exceptions: check bounds and null first. Use them for invalid input you were promised wouldn’t happen, and for parsing user text.'),
    ],
    logic: [
      ul([
        'try { … } catch (NumberFormatException e) { … } handles one kind.',
        'finally { … } runs whether or not an exception happened.',
        'throw new IllegalArgumentException("…") reports bad input.',
        'Your own: class BadInput extends RuntimeException { … }.',
        'Checked exceptions must be caught or declared: void read() throws IOException.',
      ]),
      warn('Don’t swallow', 'catch (Exception e) { } hides every bug. Catch the specific exception you expect.'),
    ],
    java: [
      java('Catch, throw, finally', String.raw`public class Main {
    static int parseOr(String s, int fallback) {
        try {
            return Integer.parseInt(s);
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    static int checkedAge(int age) {
        if (age < 0) throw new IllegalArgumentException("negative age");
        return age;
    }

    public static void main(String[] args) {
        System.out.println(parseOr("42", 0));
        System.out.println(parseOr("4x2", -1));
        try {
            checkedAge(-5);
            System.out.println("not printed");
        } catch (IllegalArgumentException e) {
            System.out.println("caught");
        } finally {
            System.out.println("finally runs");
        }
    }
}`, '42\n-1\ncaught\nfinally runs'),
      tip('In the browser', 'Here, array-index, null and divide-by-zero errors stop the program instead of being catchable. Exceptions you throw yourself are caught normally.'),
    ],
    dryrun: [
      trace(['Step', 'What happens'], [['checkedAge(-5)', 'age < 0: throw'], ['rest of try', 'skipped'], ['catch (IllegalArgumentException)', 'matches: prints "caught"'], ['finally', 'always: prints "finally runs"']]),
      q(output('ex-dry-1', 'What does this print?', String.raw`public class Main {
    static int f() {
        try { return 1; } finally { System.out.println("f"); }
    }
    public static void main(String[] args) { System.out.println(f()); }
}`, 'f\n1', 'finally runs before the method actually returns.', 'exceptions')),
    ],
    complexity: [p('A try block costs nothing when no exception is thrown. Throwing is expensive (it records the stack trace), so don’t use exceptions for normal control flow in a hot loop.')],
    practise: [
      q(choice('ex-p-1', 'Which must be declared with throws or caught?', ['NullPointerException', 'IOException', 'IllegalArgumentException', 'ArithmeticException'], 1, 'IOException is checked; the others are RuntimeExceptions.', 'exceptions')),
      q(choice('ex-p-2', 'Integer.parseInt("abc") throws…', ['NullPointerException', 'NumberFormatException', 'IOException', 'Nothing; it returns 0'], 1, 'Text that isn’t a number.', 'exceptions')),
    ],
  },
  mistakes: [
    'Catching Exception and doing nothing.',
    'Using exceptions instead of a bounds check in a loop.',
    'Putting code after a throw in the same block (it never runs).',
  ],
  interview: [{ q: 'Checked or unchecked for bad method arguments?', a: 'Unchecked (IllegalArgumentException): it signals a bug in the caller, not a condition it should be forced to handle.' }],
  problems: [
    problem({
      id: 'ex-parse-or', title: 'Parse or fall back', difficulty: 'beginner', concepts: ['exceptions'],
      statement: 'Return s as an int, or fallback if s isn’t a valid int (letters, empty, too big for an int).',
      constraints: ['0 ≤ s.length ≤ 20'],
      sig: { name: 'parseOr', params: [['s', 'String'], ['fallback', 'int']], returns: 'int' },
      tests: [
        { args: ['42', 0], expect: 42, sample: true }, { args: ['4x2', -1], expect: -1, sample: true }, { args: ['', 7], expect: 7, note: 'empty' },
        { args: ['-15', 0], expect: -15 }, { args: ['99999999999', 3], expect: 3, note: 'too big for int' },
      ],
      hints: ['parseInt throws on bad text.', 'Wrap it in try / catch.', 'catch (NumberFormatException e) { return fallback; }'],
      approaches: [{ title: 'try / catch', idea: 'Let parseInt decide; recover in catch.', code: String.raw`class Solution {
    public int parseOr(String s, int fallback) {
        try {
            return Integer.parseInt(s);
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'ex-first-invalid', title: 'Report the first bad age', difficulty: 'easy', concepts: ['exceptions'],
      statement: 'Ages must be between 0 and 150. Write validate(int[] ages) that throws your own InvalidAge exception (holding the index) at the first bad one. checkAll catches it and returns that index, or −1 if all are fine.',
      constraints: ['0 ≤ ages.length ≤ 10⁴'],
      sig: { name: 'checkAll', params: [['ages', 'int[]']], returns: 'int' },
      tests: [
        { args: [[20, 30, 40]], expect: -1, sample: true }, { args: [[20, -1, 200]], expect: 1, sample: true }, { args: [[]], expect: -1 },
        { args: [[151]], expect: 0 }, { args: [[0, 150, 75]], expect: -1, note: 'the limits are allowed' },
      ],
      hints: ['A class extending RuntimeException with an int field.', 'validate loops and throws new InvalidAge(i).', 'checkAll: try { validate(ages); return -1; } catch (InvalidAge e) { return e.index; }'],
      approaches: [{ title: 'Custom exception', idea: 'The exception object carries the index back.', code: String.raw`class Solution {
    static class InvalidAge extends RuntimeException {
        final int index;
        InvalidAge(int index) { this.index = index; }
    }

    static void validate(int[] ages) {
        for (int i = 0; i < ages.length; i++) {
            if (ages[i] < 0 || ages[i] > 150) throw new InvalidAge(i);
        }
    }

    public int checkAll(int[] ages) {
        try {
            validate(ages);
            return -1;
        } catch (InvalidAge e) {
            return e.index;
        }
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      output('ex-a-1', 'What does this print?', String.raw`public class Main {
    public static void main(String[] args) {
        try {
            System.out.println("a");
            if (true) throw new IllegalStateException();
            System.out.println("b");
        } catch (IllegalStateException e) {
            System.out.println("c");
        }
    }
}`, 'a\nc', 'After the throw, the rest of try is skipped.', 'exceptions'),
      choice('ex-a-2', 'When does finally run?', ['Only on success', 'Only on an exception', 'Always', 'Never with return'], 2, 'Whether the try ends normally, by return, or by exception.', 'exceptions'),
      choice('ex-a-3', 'Which is unchecked?', ['IOException', 'FileNotFoundException', 'IllegalArgumentException', 'InterruptedException'], 2, 'It extends RuntimeException.', 'exceptions'),
      choice('ex-a-4', 'Best place for an index check in an algorithm?', ['Catch ArrayIndexOutOfBoundsException', 'Check the index before using it', 'Use finally', 'Make the array bigger'], 1, 'Prevent, don’t recover.', 'exceptions'),
    ],
    problems: ['ex-first-invalid'],
  },
  takeaways: [
    'throw stops the method; catch handles a specific type.',
    'finally always runs.',
    'Checked exceptions must be declared; RuntimeExceptions needn’t be.',
  ],
  sources: [{ title: 'The Java Tutorials: Exceptions', url: 'https://docs.oracle.com/javase/tutorial/essential/exceptions/' }],
}

export const comparableComparator: Topic = {
  id: 'comparable-comparator',
  title: 'Comparable and Comparator',
  summary: 'Give objects a natural order with compareTo, or sort any way you like with a Comparator.',
  tagline: 'Who comes first?',
  hook: { big: 'a.compareTo(b)', small: 'negative, zero or positive: that’s all a sort needs to know.' },
  terms: [
    { term: 'Comparable', def: 'An interface: the class defines its natural order in compareTo.' },
    { term: 'Comparator', def: 'A separate object that compares two things; many orders are possible.' },
    { term: 'Stable sort', def: 'Equal items keep their original order.' },
  ],
  minutes: 30,
  difficulty: 'easy',
  prerequisites: ['generics'],
  objectives: [
    'Implement compareTo for a natural order',
    'Write comparators with lambdas, comparing and thenComparing',
    'Avoid the subtraction-overflow comparator bug',
  ],
  concepts: ['comparators', 'sorting'],
  steps: {
    understand: [
      p('Sorting only needs one question answered: does a come before b? compare(a, b) returns a negative number if a comes first, 0 if they tie, positive if b comes first.'),
      key('Two ways', 'Comparable: one built-in order (Strings alphabetically, Integers by value). Comparator: any order, chosen at the call: sort by length, then alphabetically; by age descending…'),
    ],
    logic: [
      ul([
        'Arrays.sort(words, (a, b) -> a.length() - b.length()) — lengths are small, so subtraction is safe here.',
        'Comparator.comparingInt(String::length).thenComparing(Comparator.naturalOrder())',
        'Reverse: Comparator.reverseOrder() or .reversed()',
        'Arrays.sort on objects and Collections.sort are stable.',
      ]),
      warn('Subtraction overflows', '(a, b) -> a - b breaks when a = 2,000,000,000 and b = −2,000,000,000. Use Integer.compare(a, b).'),
      tip('int[] can’t take a comparator', 'Arrays.sort(int[]) sorts ascending only. To sort ints another way, use Integer[] or sort int[][] rows with a comparator.'),
    ],
    java: [
      java('Natural order and comparators', String.raw`import java.util.*;

public class Main {
    static class Person implements Comparable<Person> {
        final String name; final int age;
        Person(String name, int age) { this.name = name; this.age = age; }
        public int compareTo(Person o) { return Integer.compare(age, o.age); }   // natural: by age
        public String toString() { return name + age; }
    }

    public static void main(String[] args) {
        List<Person> ps = new ArrayList<>(List.of(new Person("Ravi", 30), new Person("Asha", 25), new Person("Meera", 30)));
        Collections.sort(ps);
        System.out.println(ps);
        ps.sort(Comparator.comparing((Person p) -> p.name));
        System.out.println(ps);

        String[] w = {"pear", "fig", "apple", "kiwi"};
        Arrays.sort(w, Comparator.comparingInt(String::length).thenComparing(Comparator.naturalOrder()));
        System.out.println(Arrays.toString(w));

        int[][] iv = {{5, 6}, {1, 9}, {3, 4}};
        Arrays.sort(iv, (a, b) -> Integer.compare(a[0], b[0]));
        System.out.println(iv[0][0] + " " + iv[1][0] + " " + iv[2][0]);
    }
}`, '[Asha25, Ravi30, Meera30]\n[Asha25, Meera30, Ravi30]\n[fig, kiwi, pear, apple]\n1 3 5'),
    ],
    dryrun: [
      trace(['compare', 'by length', 'then alphabet', 'Order'], [['fig vs kiwi', '3 < 4', '–', 'fig first'], ['kiwi vs pear', '4 = 4', 'k < p', 'kiwi first'], ['pear vs apple', '4 < 5', '–', 'pear first']]),
      q(choice('cc-dry-1', 'Why did Ravi stay before Meera after sorting by age?', ['Alphabetical', 'The sort is stable and they tie', 'Random', 'Ravi was added later'], 1, 'Both are 30; a stable sort keeps their original order.', 'sorting')),
    ],
    complexity: [p('Sorting with a comparator is O(n log n) comparisons; each comparison costs whatever your comparator does (O(L) for Strings of length L).')],
    practise: [
      q(choice('cc-p-1', 'compare(a, b) returns 5. Which comes first?', ['a', 'b', 'They tie', 'Undefined'], 1, 'Positive means a goes after b.', 'comparators')),
      q(choice('cc-p-2', 'Sort Integer[] a in descending order:', ['Arrays.sort(a, Collections.reverseOrder())', 'Arrays.sort(a).reverse()', 'Arrays.sort(a, -1)', 'Arrays.reverse(a)'], 0, 'reverseOrder is a comparator that flips the natural order.', 'comparators')),
    ],
  },
  mistakes: [
    'Comparator (a, b) -> a - b on values that can overflow.',
    'Trying to pass a comparator to Arrays.sort(int[]).',
    'compareTo that disagrees with equals in a TreeSet (it drops “equal” items).',
  ],
  interview: [{ q: 'How do you sort intervals by start, then by end?', a: 'Arrays.sort(iv, (a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1])).' }],
  problems: [
    problem({
      id: 'cc-by-length', title: 'Sort by length, then alphabetically', difficulty: 'easy', concepts: ['comparators'],
      statement: 'Return words sorted by length (shortest first); words of the same length in alphabetical order.',
      constraints: ['0 ≤ words.length ≤ 10⁴', 'lowercase letters'],
      sig: { name: 'sortWords', params: [['words', 'String[]']], returns: 'String[]' },
      tests: [
        { args: [['pear', 'fig', 'apple', 'kiwi']], expect: ['fig', 'kiwi', 'pear', 'apple'], sample: true }, { args: [[]], expect: [] },
        { args: [['b', 'a']], expect: ['a', 'b'] }, { args: [['ccc', 'a', 'bb']], expect: ['a', 'bb', 'ccc'] }, { args: [['dog', 'cat', 'ant']], expect: ['ant', 'cat', 'dog'] },
      ],
      hints: ['Two keys: length first, alphabet second.', 'Comparator.comparingInt(String::length) then thenComparing.', 'Arrays.sort(words, Comparator.comparingInt(String::length).thenComparing(Comparator.naturalOrder()));'],
      approaches: [{ title: 'Chained comparator', idea: 'Primary key length, tie-break natural order.', code: String.raw`import java.util.*;

class Solution {
    public String[] sortWords(String[] words) {
        Arrays.sort(words, Comparator.comparingInt(String::length).thenComparing(Comparator.naturalOrder()));
        return words;
    }
}`, time: 'O(n log n · L)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'cc-rank', title: 'Rank by score', difficulty: 'medium', concepts: ['comparators', 'sorting'],
      statement: 'names[i] scored scores[i]. Return the names ordered by score, highest first; equal scores in alphabetical order.',
      constraints: ['0 ≤ n ≤ 10⁴', '−10⁹ ≤ scores[i] ≤ 10⁹'],
      sig: { name: 'rank', params: [['names', 'String[]'], ['scores', 'int[]']], returns: 'String[]' },
      tests: [
        { args: [['asha', 'ravi', 'meera'], [70, 90, 70]], expect: ['ravi', 'asha', 'meera'], sample: true }, { args: [[], []], expect: [] },
        { args: [['x'], [5]], expect: ['x'] }, { args: [['b', 'a'], [-1000000000, 1000000000]], expect: ['a', 'b'], note: 'subtracting scores would overflow' },
        { args: [['c', 'b', 'a'], [1, 1, 1]], expect: ['a', 'b', 'c'] },
      ],
      hints: ['Sort indices (or small objects) rather than the two arrays separately.', 'Compare scores descending with Integer.compare(b, a), then names.', 'Integer[] idx; Arrays.sort(idx, comparator); build the result from idx.'],
      approaches: [{ title: 'Sort indices with a comparator', idea: 'Keep names and scores together by sorting their indices.', code: String.raw`import java.util.*;

class Solution {
    public String[] rank(String[] names, int[] scores) {
        Integer[] idx = new Integer[names.length];
        for (int i = 0; i < idx.length; i++) idx[i] = i;
        Arrays.sort(idx, (x, y) -> scores[x] != scores[y]
            ? Integer.compare(scores[y], scores[x])
            : names[x].compareTo(names[y]));
        String[] out = new String[names.length];
        for (int i = 0; i < idx.length; i++) out[i] = names[idx[i]];
        return out;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('cc-a-1', 'Comparable or Comparator to sort Strings by length?', ['Comparable', 'Comparator', 'Neither', 'Both are needed'], 1, 'String’s natural order is alphabetical; length is a different order.', 'comparators'),
      choice('cc-a-2', 'Why prefer Integer.compare(a, b) to a − b?', ['It’s shorter', 'a − b can overflow', 'a − b is not allowed', 'It sorts descending'], 1, 'Large opposite-sign values overflow.', 'comparators'),
      output('cc-a-3', 'What does this print?', 'Integer[] a = {3, 1, 2};\njava.util.Arrays.sort(a, java.util.Collections.reverseOrder());\nSystem.out.println(a[0] + "" + a[1] + a[2]);', '321', 'Descending order.', 'comparators'),
      choice('cc-a-4', 'What makes a sort stable?', ['It never swaps', 'Equal elements keep their relative order', 'It runs in O(n)', 'It uses no memory'], 1, 'Matters when you sort by one key after another.', 'sorting'),
    ],
    problems: ['cc-rank'],
  },
  takeaways: [
    'compare returns negative, zero or positive.',
    'Comparable for one natural order; Comparator for any other.',
    'Use Integer.compare, not subtraction.',
    'Object sorts in Java are stable.',
  ],
  sources: [{ title: 'Java SE 17 API: Comparator', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Comparator.html' }],
}

export const collectionsTour: Topic = {
  id: 'collections-tour',
  title: 'The Collections Framework',
  summary: 'List, Set, Map, Queue and Deque: what each is for, the main implementations, and what their operations cost.',
  tagline: 'Pick the right box',
  hook: { big: 'O(1)', small: 'HashSet.contains, versus O(n) for ArrayList.contains.' },
  terms: [
    { term: 'List', def: 'Ordered, indexed, duplicates allowed (ArrayList).' },
    { term: 'Set', def: 'No duplicates (HashSet, TreeSet sorted).' },
    { term: 'Map', def: 'Key → value (HashMap, TreeMap sorted by key).' },
    { term: 'Deque', def: 'Add or remove at both ends (ArrayDeque): a stack and a queue.' },
  ],
  minutes: 35,
  difficulty: 'easy',
  prerequisites: ['generics', 'equals-hashcode'],
  objectives: [
    'Choose List, Set, Map or Deque for a job',
    'Know the cost of the common operations',
    'Use getOrDefault, merge, and iteration over maps',
  ],
  concepts: ['collections'],
  steps: {
    understand: [
      table(['Need', 'Use', 'Key operations'], [
        ['A growable array', 'ArrayList', 'get/set O(1), add at end O(1)*, contains O(n)'],
        ['“Have I seen it?”', 'HashSet', 'add, contains, remove O(1) avg'],
        ['Count or look up by key', 'HashMap', 'get, put O(1) avg'],
        ['Sorted keys, floor/ceiling', 'TreeMap / TreeSet', 'O(log n)'],
        ['Stack or queue', 'ArrayDeque', 'push/pop, offer/poll O(1)'],
        ['Smallest item first', 'PriorityQueue', 'offer/poll O(log n), peek O(1)'],
      ], '* amortised'),
      key('Choosing is half the solution', 'Many interview problems become easy the moment you pick a HashMap or a deque. Ask: do I need order, uniqueness, lookup by key, or one end?'),
    ],
    logic: [
      ul([
        'map.getOrDefault(k, 0) avoids null.',
        'map.merge(k, 1, Integer::sum) adds 1 to a count.',
        'for (Map.Entry<K, V> e : map.entrySet()) visits pairs.',
        'HashMap iteration order is unpredictable; TreeMap is sorted; LinkedHashMap keeps insertion order.',
        'Don’t use Stack or Vector (old, synchronised). Use ArrayDeque.',
      ]),
      warn('Changing while iterating', 'Removing from a list inside a for-each throws ConcurrentModificationException. Use an Iterator’s remove or removeIf.'),
    ],
    java: [
      java('The workhorses', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        String[] words = {"to", "be", "or", "not", "to", "be"};
        Map<String, Integer> count = new TreeMap<>();          // sorted keys
        for (String w : words) count.merge(w, 1, Integer::sum);
        System.out.println(count);

        Set<String> seen = new HashSet<>(Arrays.asList(words));
        System.out.println(seen.size() + " " + seen.contains("or"));

        Deque<Integer> stack = new ArrayDeque<>();
        stack.push(1); stack.push(2); stack.push(3);
        System.out.println(stack.pop() + " " + stack.peek());

        Deque<Integer> queue = new ArrayDeque<>();
        queue.offer(1); queue.offer(2); queue.offer(3);
        System.out.println(queue.poll() + " " + queue.peek());
    }
}`, '{be=2, not=1, or=1, to=2}\n4 true\n3 2\n1 2'),
    ],
    dryrun: [
      trace(['Word', 'count after merge'], [['to', '{to=1}'], ['be', '{be=1, to=1}'], ['or', '{be=1, or=1, to=1}'], ['not', '{be=1, not=1, or=1, to=1}'], ['to', '… to=2'], ['be', '… be=2']]),
      q(output('ct-dry-1', 'What does this print?', 'java.util.Map<Character, Integer> m = new java.util.HashMap<>();\nfor (char c : "banana".toCharArray()) m.put(c, m.getOrDefault(c, 0) + 1);\nSystem.out.println(m.get(\'a\') + m.get(\'n\'));', '5', 'a appears 3 times, n twice.', 'collections')),
    ],
    complexity: [p('Hash-based operations are O(1) on average because a hash jumps straight to a bucket. Tree-based ones are O(log n) but keep keys sorted. ArrayList.contains and remove(Object) scan: O(n).')],
    practise: [
      q(choice('ct-p-1', 'You must check “is x in the set?” 10⁶ times on 10⁵ items. Use…', ['ArrayList', 'HashSet', 'LinkedList', 'an array searched linearly'], 1, 'O(1) average per check instead of O(n).', 'collections')),
      q(choice('ct-p-2', 'Which gives the smallest key ≥ x?', ['HashMap.get', 'TreeMap.ceilingKey', 'ArrayList.indexOf', 'HashSet.contains'], 1, 'Only sorted maps answer order questions.', 'collections')),
    ],
  },
  mistakes: [
    'Using ArrayList.contains inside a loop (O(n²)).',
    'Relying on HashMap iteration order.',
    'Using Stack instead of ArrayDeque.',
    'Removing from a collection during for-each.',
  ],
  interview: [{ q: 'HashMap or TreeMap?', a: 'HashMap for O(1) lookups when order doesn’t matter; TreeMap when you need sorted keys or floor/ceiling queries at O(log n).' }],
  problems: [
    problem({
      id: 'ct-first-repeat', title: 'First repeated value', difficulty: 'easy', concepts: ['collections'],
      statement: 'Return the first value in a that has already appeared earlier in a, or −1 if no value repeats.',
      constraints: ['0 ≤ a.length ≤ 10⁵'],
      sig: { name: 'firstRepeat', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 1, 4, 1, 3]], expect: 1, sample: true, note: '1 repeats at index 3, before 3 repeats at index 4' }, { args: [[1, 2, 3]], expect: -1 },
        { args: [[]], expect: -1 }, { args: [[7, 7]], expect: 7 }, { args: [[-1, 2, -1]], expect: -1, note: '-1 is the repeated value' },
      ],
      hints: ['Remember what you’ve seen.', 'A HashSet answers “seen before?” in O(1).', 'For each x: if !seen.add(x) return x.'],
      approaches: [{ title: 'HashSet', idea: 'add returns false when the value is already there.', code: String.raw`import java.util.*;

class Solution {
    public int firstRepeat(int[] a) {
        Set<Integer> seen = new HashSet<>();
        for (int x : a) if (!seen.add(x)) return x;
        return -1;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'ct-word-counts', title: 'Word counts, sorted', difficulty: 'easy', concepts: ['collections'],
      statement: 'Return "word=count" for each distinct word, in alphabetical order.',
      constraints: ['0 ≤ words.length ≤ 10⁵'],
      sig: { name: 'counts', params: [['words', 'String[]']], returns: 'List<String>' },
      tests: [
        { args: [['to', 'be', 'or', 'not', 'to', 'be']], expect: ['be=2', 'not=1', 'or=1', 'to=2'], sample: true }, { args: [[]], expect: [] },
        { args: [['a']], expect: ['a=1'] }, { args: [['b', 'a', 'b', 'b']], expect: ['a=1', 'b=3'] }, { args: [['x', 'x']], expect: ['x=2'] },
      ],
      hints: ['Count with a map.', 'A TreeMap keeps keys sorted.', 'merge(w, 1, Integer::sum), then e.getKey() + "=" + e.getValue().'],
      approaches: [{ title: 'TreeMap counts', idea: 'Sorted keys for free.', code: String.raw`import java.util.*;

class Solution {
    public List<String> counts(String[] words) {
        Map<String, Integer> m = new TreeMap<>();
        for (String w : words) m.merge(w, 1, Integer::sum);
        List<String> out = new ArrayList<>();
        for (Map.Entry<String, Integer> e : m.entrySet()) out.add(e.getKey() + "=" + e.getValue());
        return out;
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
    problem({
      id: 'ct-unique-sorted', title: 'Unique values in order', difficulty: 'easy', concepts: ['collections'],
      statement: 'Return the distinct values of a in increasing order.',
      constraints: ['0 ≤ a.length ≤ 10⁵'],
      sig: { name: 'uniqueSorted', params: [['a', 'int[]']], returns: 'List<Integer>' },
      tests: [
        { args: [[3, 1, 3, 2]], expect: [1, 2, 3], sample: true }, { args: [[]], expect: [] }, { args: [[5, 5, 5]], expect: [5] },
        { args: [[-1, 10, -1, 0]], expect: [-1, 0, 10] }, { args: [[9, 8, 7]], expect: [7, 8, 9] },
      ],
      hints: ['You need no duplicates and sorted order.', 'One collection does both.', 'Add everything to a TreeSet, then copy it into a list.'],
      approaches: [{ title: 'TreeSet', idea: 'Removes duplicates and sorts.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> uniqueSorted(int[] a) {
        TreeSet<Integer> set = new TreeSet<>();
        for (int x : a) set.add(x);
        return new ArrayList<>(set);
    }
}`, time: 'O(n log n)', space: 'O(n)' }],
      expected: { time: 'O(n log n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ct-a-1', 'Best collection for a FIFO queue?', ['Stack', 'ArrayDeque', 'TreeSet', 'ArrayList with remove(0)'], 1, 'O(1) at both ends; remove(0) on an ArrayList is O(n).', 'collections'),
      choice('ct-a-2', 'Counting word frequencies needs…', ['A Set', 'A Map from word to count', 'A sorted array', 'A Deque'], 1, 'Key: the word. Value: the count.', 'collections'),
      output('ct-a-3', 'What does this print?', 'java.util.TreeSet<Integer> s = new java.util.TreeSet<>(java.util.List.of(5, 1, 9, 3));\nSystem.out.println(s.first() + " " + s.ceiling(4));', '1 5', 'Smallest is 1; the smallest ≥ 4 is 5.', 'collections'),
      choice('ct-a-4', 'Average cost of HashMap.get?', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 0, 'One hash, one bucket.', 'collections'),
    ],
    problems: ['ct-word-counts'],
  },
  takeaways: [
    'ArrayList for indexed data; HashSet for membership; HashMap for lookups and counts.',
    'TreeMap/TreeSet when you need order: O(log n).',
    'ArrayDeque is the stack and the queue.',
  ],
  sources: [{ title: 'The Java Tutorials: Collections', url: 'https://docs.oracle.com/javase/tutorial/collections/index.html' }],
}

export const OBJECTS_COLLECTIONS = [classesObjects, memoryReferences, equalsHashCode, inheritanceInterfaces, generics, wrappersBoxing, exceptions, comparableComparator, collectionsTour]
