import type { Topic } from '@/lib/learn/types'

import { choice, java, key, multi, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const hashTables: Topic = {
  id: 'hash-tables',
  title: 'Hash functions and collisions',
  summary: 'Turn a key into an array index with a hash function; handle two keys landing in the same slot.',
  tagline: 'Key → number → slot',
  hook: { big: 'O(1)', small: 'average lookup: compute the slot, look there, done.' },
  terms: [
    { term: 'Hash function', def: 'Maps a key to an integer; equal keys must give equal hashes.' },
    { term: 'Bucket', def: 'One slot of the table, index = hash mod capacity.' },
    { term: 'Collision', def: 'Two different keys mapping to the same bucket.' },
    { term: 'Load factor', def: 'Entries ÷ buckets; grow the table when it gets too high.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['equals-hashcode', 'dynamic-arrays'],
  objectives: [
    'Explain how a key becomes a bucket index',
    'Implement separate chaining',
    'Know why resizing keeps operations O(1) on average',
  ],
  concepts: ['hashing'],
  steps: {
    understand: [
      p('An array gives O(1) access by index. A hash table makes any key into an index: index = hash(key) mod capacity. If two keys collide, the bucket holds both (a small list), and lookup checks that list with equals.'),
      table(['Strategy', 'How collisions are stored', 'Used by'], [
        ['Separate chaining', 'each bucket is a list (or tree)', 'Java HashMap'],
        ['Linear probing', 'try the next slot until a free one', 'many C/C++ tables, Python dict (variant)'],
      ]),
      key('Load factor', 'With n entries in m buckets, the average chain length is n/m. Keep it under a constant (Java: 0.75) by doubling m when needed, and operations stay O(1) on average.'),
    ],
    logic: [
      ul([
        'put: find the bucket; if the key is already there, replace the value; else append.',
        'get: find the bucket; scan it with equals.',
        'Resize: allocate 2m buckets and re-insert every entry (indices change).',
        'A bad hash (all keys → one bucket) makes everything O(n).',
      ]),
      warn('Negative hash codes', 'hashCode() can be negative, and % keeps the sign. Use Math.floorMod(h, m) or (h & 0x7fffffff) % m.'),
    ],
    java: [
      java('A tiny chained hash map', String.raw`import java.util.*;

public class Main {
    static class Entry { final String key; int value; Entry(String k, int v) { key = k; value = v; } }

    static class MyMap {
        List<Entry>[] buckets = newTable(4);
        int size = 0;

        @SuppressWarnings("unchecked")
        static List<Entry>[] newTable(int m) {
            List<Entry>[] t = new List[m];
            for (int i = 0; i < m; i++) t[i] = new ArrayList<>();
            return t;
        }

        int index(String k, int m) { return Math.floorMod(k.hashCode(), m); }

        void put(String k, int v) {
            for (Entry e : buckets[index(k, buckets.length)]) if (e.key.equals(k)) { e.value = v; return; }
            buckets[index(k, buckets.length)].add(new Entry(k, v));
            if (++size > buckets.length * 3 / 4) resize();
        }

        Integer get(String k) {
            for (Entry e : buckets[index(k, buckets.length)]) if (e.key.equals(k)) return e.value;
            return null;
        }

        void resize() {
            List<Entry>[] old = buckets;
            buckets = newTable(old.length * 2);
            for (List<Entry> b : old) for (Entry e : b) buckets[index(e.key, buckets.length)].add(e);
        }
    }

    public static void main(String[] args) {
        MyMap m = new MyMap();
        String[] words = {"apple", "pear", "fig", "kiwi", "plum", "apple"};
        for (String w : words) { Integer c = m.get(w); m.put(w, c == null ? 1 : c + 1); }
        System.out.println(m.get("apple") + " " + m.get("fig") + " " + m.get("mango"));
        System.out.println("size=" + m.size + " buckets=" + m.buckets.length);
    }
}`, '2 1 null\nsize=5 buckets=8'),
    ],
    dryrun: [
      trace(['Key', 'hash mod 8 (example)', 'Bucket contents after'], [['"apple"', '3', '[apple]'], ['"fig"', '3', '[apple, fig] (collision)'], ['get("fig")', '3', 'scan: apple ≠ fig, fig = fig ✓']]),
      q(choice('ht-dry-1', 'Two keys have the same hashCode. In a chained table they…', ['overwrite each other', 'share a bucket and are told apart by equals', 'cause an exception', 'go to bucket 0'], 1, 'Collisions are normal; equals decides.', 'hashing')),
    ],
    complexity: [table(['Operation', 'Average', 'Worst'], [['put / get / remove', 'O(1)', 'O(n) (Java 8+: O(log n) when a bucket becomes a tree)'], ['resize', 'O(n), amortised O(1) per put', '–']])],
    practise: [
      q(choice('ht-p-1', 'Why does the table grow when the load factor passes 0.75?', ['To save memory', 'To keep chains short, so operations stay O(1)', 'To sort the keys', 'Java requires a power of 2'], 1, 'Average chain length = load factor.', 'hashing')),
      q(choice('ht-p-2', 'hashCode() returns −7, capacity 4. Which index is safe?', ['−7 % 4 = −3', 'Math.floorMod(−7, 4) = 1', '7', '0'], 1, '% can be negative in Java.', 'hashing')),
    ],
  },
  mistakes: [
    'Using % on a negative hash.',
    'Forgetting to re-hash entries after resizing.',
    'Keys whose hashCode changes while they’re in the table.',
  ],
  interview: [{ q: 'Chaining vs open addressing?', a: 'Chaining tolerates high load and simple deletes; open addressing is more cache-friendly but needs a low load factor and tombstones for deletion.' }],
  problems: [
    problem({
      id: 'ht-design-set', title: 'Design a hash set', difficulty: 'medium', concepts: ['hashing'],
      statement: 'Implement a set of non-negative ints without java.util collections, using an array of buckets with chaining. Run ops: "add x", "remove x", "contains x". Return the results of the contains ops as a list of booleans written as "true"/"false".',
      constraints: ['0 ≤ x ≤ 10⁶', '1 ≤ ops ≤ 10⁴'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'List<String>' },
      tests: [
        { args: [['add 1', 'add 2', 'contains 1', 'contains 3', 'add 2', 'contains 2', 'remove 2', 'contains 2']], expect: ['true', 'false', 'true', 'false'], sample: true },
        { args: [['contains 0']], expect: ['false'] }, { args: [['add 0', 'contains 0']], expect: ['true'] },
        { args: [['add 5', 'remove 5', 'remove 5', 'contains 5']], expect: ['false'] }, { args: [['add 1000000', 'add 1', 'contains 1000000', 'contains 1']], expect: ['true', 'true'] },
      ],
      hints: ['Pick a bucket count like 1009 (a prime).', 'Each bucket: a small int array or linked nodes.', 'bucket = x % 1009; scan it for x.'],
      approaches: [{ title: 'Chained buckets of nodes', idea: 'A prime number of buckets, each a linked list.', code: String.raw`import java.util.*;

class Solution {
    static class Node { int val; Node next; Node(int v, Node n) { val = v; next = n; } }
    private final Node[] buckets = new Node[1009];

    private boolean contains(int x) {
        for (Node n = buckets[x % 1009]; n != null; n = n.next) if (n.val == x) return true;
        return false;
    }

    private void add(int x) { if (!contains(x)) buckets[x % 1009] = new Node(x, buckets[x % 1009]); }

    private void remove(int x) {
        Node dummy = new Node(0, buckets[x % 1009]);
        for (Node p = dummy; p.next != null; p = p.next) if (p.next.val == x) { p.next = p.next.next; break; }
        buckets[x % 1009] = dummy.next;
    }

    public List<String> run(String[] ops) {
        List<String> out = new ArrayList<>();
        for (String op : ops) {
            String[] p = op.split(" ");
            int x = Integer.parseInt(p[1]);
            if (p[0].equals("add")) add(x);
            else if (p[0].equals("remove")) remove(x);
            else out.add(String.valueOf(contains(x)));
        }
        return out;
    }
}`, time: 'O(1) average per op', space: 'O(n)' }],
      expected: { time: 'O(1) avg', space: 'O(n)' },
    }),
    problem({
      id: 'ht-bucket-index', title: 'Bucket indices', difficulty: 'easy', concepts: ['hashing'],
      statement: 'For each word, return Math.floorMod(word.hashCode(), m): the bucket it would land in.',
      constraints: ['1 ≤ m ≤ 10⁶'],
      sig: { name: 'buckets', params: [['words', 'String[]'], ['m', 'int']], returns: 'int[]' },
      tests: [
        { args: [['a', 'b', 'c'], 4], expect: [1, 2, 3], sample: true }, { args: [['abc'], 1], expect: [0] }, { args: [[], 10], expect: [] },
        { args: [['Aa', 'BB'], 100], expect: [12, 12], note: 'a famous collision: same hashCode' }, { args: [['polygenelubricants'], 7], expect: [5], note: 'negative hashCode' },
      ],
      hints: ['String.hashCode() is s[0]·31^(n−1) + … + s[n−1].', 'It can be negative.', 'Math.floorMod gives 0..m − 1.'],
      approaches: [{ title: 'floorMod', idea: 'Safe modulo for negative hashes.', code: String.raw`class Solution {
    public int[] buckets(String[] words, int m) {
        int[] out = new int[words.length];
        for (int i = 0; i < words.length; i++) out[i] = Math.floorMod(words[i].hashCode(), m);
        return out;
    }
}`, time: 'O(total length)', space: 'O(n)' }],
      expected: { time: 'O(L)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ht-a-1', 'A hash table’s average lookup is O(1) because…', ['keys are sorted', 'the hash points straight to a short bucket', 'it uses binary search', 'it caches everything'], 1, 'Short chains, direct index.', 'hashing'),
      choice('ht-a-2', 'If every key hashes to the same bucket, lookups become…', ['O(1)', 'O(log n)', 'O(n)', 'impossible'], 2, 'One long chain (Java trees it: O(log n)).', 'hashing'),
      output('ht-a-3', 'What does this print?', 'System.out.println("Aa".hashCode() == "BB".hashCode());', 'true', 'Both are 2112: a collision.', 'hashing'),
      choice('ht-a-4', 'After resizing, entries must be re-inserted because…', ['they are deleted', 'hash mod capacity changes', 'keys change', 'Java requires it'], 1, 'New capacity, new indices.', 'hashing'),
    ],
    problems: ['ht-design-set'],
  },
  takeaways: [
    'index = hash mod capacity; equals resolves collisions.',
    'Keep the load factor bounded by resizing: O(1) average.',
    'Use floorMod for negative hash codes.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., Ch. 11' }],
}

export const hashmapInternals: Topic = {
  id: 'hashmap-internals',
  title: 'Inside Java’s HashMap',
  summary: 'Power-of-two tables, hash spreading, treeified buckets, and the API calls that make counting and grouping one-liners.',
  tagline: 'Know the machine you use daily',
  hook: { big: '8', small: 'entries in one bucket and Java turns it into a red-black tree.' },
  terms: [
    { term: 'Table', def: 'The bucket array; its length is always a power of two.' },
    { term: 'Treeify', def: 'A bucket with ≥ 8 entries (and table ≥ 64) becomes a balanced tree.' },
    { term: 'LinkedHashMap', def: 'A HashMap that also remembers insertion (or access) order.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['hash-tables'],
  objectives: [
    'Describe how HashMap picks a bucket and when it resizes',
    'Use getOrDefault, merge, computeIfAbsent and putIfAbsent',
    'Choose between HashMap, LinkedHashMap and TreeMap',
  ],
  concepts: ['hashing', 'collections'],
  steps: {
    understand: [
      p('HashMap keeps a table whose length is a power of two (16 by default). The bucket is (h ^ (h >>> 16)) & (length − 1): the high bits are mixed into the low bits, then masked. At 0.75 full it doubles. Crowded buckets turn into trees so the worst case is O(log n).'),
      table(['Method', 'Does'], [
        ['getOrDefault(k, d)', 'value or d, never null'],
        ['merge(k, 1, Integer::sum)', 'add 1 to a count (insert 1 if absent)'],
        ['computeIfAbsent(k, x -> new ArrayList<>())', 'get the list for k, creating it if needed'],
        ['putIfAbsent(k, v)', 'insert only if k is missing'],
        ['entrySet()', 'iterate key-value pairs'],
      ]),
      key('Order', 'HashMap: no order. LinkedHashMap: insertion order (or access order: the basis of an LRU cache). TreeMap: sorted by key, O(log n).'),
    ],
    logic: [
      ul([
        'Keys may be null (one), values may be null; get returns null both for missing and null values.',
        'Presize with new HashMap<>(expected * 4 / 3 + 1) to avoid resizes.',
        'Iterating while modifying throws ConcurrentModificationException; use the iterator’s remove or removeIf.',
      ]),
      warn('get then put', 'map.put(k, map.get(k) + 1) throws when k is absent (unboxing null). Use merge or getOrDefault.'),
    ],
    java: [
      java('The everyday API', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        String[] words = {"eat", "tea", "tan", "ate", "nat", "bat"};
        Map<String, Integer> count = new HashMap<>();
        Map<String, List<String>> groups = new LinkedHashMap<>();
        for (String w : words) {
            count.merge(w.substring(0, 1), 1, Integer::sum);
            char[] k = w.toCharArray();
            Arrays.sort(k);
            groups.computeIfAbsent(new String(k), x -> new ArrayList<>()).add(w);
        }
        System.out.println(new TreeMap<>(count));
        System.out.println(groups);
        System.out.println(count.getOrDefault("z", 0));
        int h = "hello".hashCode();
        System.out.println(((h ^ (h >>> 16)) & 15));   // bucket in a 16-slot table
    }
}`, '{a=1, b=1, e=1, n=1, t=2}\n{aet=[eat, tea, ate], ant=[tan, nat], abt=[bat]}\n0\n11'),
    ],
    dryrun: [
      trace(['Word', 'Sorted key', 'groups after'], [['eat', 'aet', '{aet=[eat]}'], ['tea', 'aet', '{aet=[eat, tea]}'], ['tan', 'ant', '… ant=[tan]'], ['ate', 'aet', 'aet=[eat, tea, ate]'], ['nat', 'ant', 'ant=[tan, nat]'], ['bat', 'abt', 'abt=[bat]']]),
      q(output('hm-dry-1', 'What does this print?', 'java.util.Map<Character, Integer> m = new java.util.HashMap<>();\nfor (char c : "mississippi".toCharArray()) m.merge(c, 1, Integer::sum);\nSystem.out.println(m.get(\'s\') + " " + m.get(\'p\'));', '4 2', 's appears 4 times, p twice.', 'hashing')),
    ],
    complexity: [p('get/put/remove O(1) average, O(log n) worst with treeified buckets. Resizing is O(n) but amortised O(1). Iteration is O(capacity + n).')],
    practise: [
      q(choice('hm-p-1', 'Which map keeps keys in insertion order?', ['HashMap', 'TreeMap', 'LinkedHashMap', 'Hashtable'], 2, 'It links entries in order.', 'collections')),
      q(choice('hm-p-2', 'Why is the table length a power of two?', ['Tradition', 'So the index is a fast bit mask: h & (length − 1)', 'To save memory', 'Primes are slower to print'], 1, 'Masking replaces %.', 'hashing')),
    ],
  },
  mistakes: [
    'map.get(k) + 1 on a missing key.',
    'Relying on HashMap iteration order.',
    'Modifying a map while iterating over it.',
  ],
  interview: [{ q: 'Why does HashMap mix the high bits (h ^ h >>> 16)?', a: 'The index uses only the low bits; mixing in the high bits stops keys that differ only in high bits from colliding.' }],
  problems: [
    problem({
      id: 'hm-top-frequent', title: 'Most frequent word', difficulty: 'easy', concepts: ['hashing'],
      statement: 'Return the most frequent word; on a tie, the alphabetically smallest.',
      constraints: ['1 ≤ words.length ≤ 10⁵'],
      sig: { name: 'mostFrequent', params: [['words', 'String[]']], returns: 'String' },
      tests: [
        { args: [['a', 'b', 'a', 'c', 'b', 'a']], expect: 'a', sample: true }, { args: [['x']], expect: 'x' }, { args: [['b', 'a']], expect: 'a', note: 'tie' },
        { args: [['dog', 'cat', 'cat', 'dog']], expect: 'cat' }, { args: [['z', 'z', 'y']], expect: 'z' },
      ],
      hints: ['Count with merge.', 'Scan the entries for the best count.', 'On equal counts, keep the smaller word (compareTo).'],
      approaches: [{ title: 'Count, then pick', idea: 'One map, one scan.', code: String.raw`import java.util.*;

class Solution {
    public String mostFrequent(String[] words) {
        Map<String, Integer> c = new HashMap<>();
        for (String w : words) c.merge(w, 1, Integer::sum);
        String best = null;
        for (Map.Entry<String, Integer> e : c.entrySet()) {
            if (best == null || e.getValue() > c.get(best) || (e.getValue().equals(c.get(best)) && e.getKey().compareTo(best) < 0)) best = e.getKey();
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'hm-first-order', title: 'Distinct in first-seen order', difficulty: 'easy', concepts: ['collections'],
      statement: 'Return each distinct value of a once, in the order it first appears, followed by its count, as "value:count".',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'firstOrder', params: [['a', 'int[]']], returns: 'List<String>' },
      tests: [
        { args: [[3, 1, 3, 2, 1, 3]], expect: ['3:3', '1:2', '2:1'], sample: true }, { args: [[]], expect: [] }, { args: [[7]], expect: ['7:1'] },
        { args: [[-1, -1]], expect: ['-1:2'] }, { args: [[5, 4, 3]], expect: ['5:1', '4:1', '3:1'] },
      ],
      hints: ['You need counts and first-seen order.', 'LinkedHashMap keeps insertion order.', 'merge to count; iterate entrySet.'],
      approaches: [{ title: 'LinkedHashMap', idea: 'Counting map that remembers order.', code: String.raw`import java.util.*;

class Solution {
    public List<String> firstOrder(int[] a) {
        Map<Integer, Integer> c = new LinkedHashMap<>();
        for (int x : a) c.merge(x, 1, Integer::sum);
        List<String> out = new ArrayList<>();
        for (Map.Entry<Integer, Integer> e : c.entrySet()) out.add(e.getKey() + ":" + e.getValue());
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('hm-a-1', 'Default HashMap capacity and load factor:', ['10 and 1.0', '16 and 0.75', '8 and 0.5', '32 and 0.75'], 1, 'It doubles when 75% full.', 'hashing'),
      choice('hm-a-2', 'map.merge(k, 1, Integer::sum) when k is absent…', ['throws', 'inserts 1', 'inserts 0', 'does nothing'], 1, 'Absent → the given value.', 'hashing'),
      multi('hm-a-3', 'Which keep keys ordered in some way? (Choose all that apply.)', ['HashMap', 'LinkedHashMap', 'TreeMap', 'HashSet'], [1, 2], 'Insertion order and sorted order.', 'collections'),
      choice('hm-a-4', 'Worst-case lookup in Java 8+ HashMap with comparable keys:', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 1, 'Big buckets become red-black trees.', 'hashing'),
    ],
    problems: ['hm-top-frequent'],
  },
  takeaways: [
    'Power-of-two table, mixed hash, mask for the index; resize at 0.75.',
    'merge, getOrDefault, computeIfAbsent make counting and grouping easy.',
    'LinkedHashMap for order, TreeMap for sorted keys.',
  ],
  sources: [{ title: 'OpenJDK source: java.util.HashMap', url: 'https://github.com/openjdk/jdk17/blob/master/src/java.base/share/classes/java/util/HashMap.java' }],
}

export const hashingPatterns: Topic = {
  id: 'hashing-patterns',
  title: 'Counting, grouping and complements',
  summary: 'Four patterns that solve most hash-map problems: count, group by key, look up a complement, and remember the first index.',
  tagline: 'Remember what you’ve seen',
  hook: { big: 'O(n²) → O(n)', small: 'by asking a map instead of rescanning the array.' },
  terms: [
    { term: 'Complement', def: 'The value that would complete a pair: target − x.' },
    { term: 'Canonical key', def: 'A form that’s equal for everything in the same group (sorted letters, a difference…).' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['hashmap-internals'],
  objectives: [
    'Recognise the count, group, complement and first-index patterns',
    'Solve longest-consecutive-sequence with a set',
    'Use prefix sums with a map',
  ],
  concepts: ['hashing'],
  steps: {
    understand: [
      table(['Pattern', 'Store', 'Example'], [
        ['Count', 'value → frequency', 'anagrams, majority, top-k'],
        ['Group', 'canonical key → list', 'group anagrams, same-row points'],
        ['Complement', 'value seen so far', 'two sum, pairs with difference k'],
        ['First index', 'value → earliest index', 'longest subarray with sum k'],
        ['Membership', 'set of values', 'longest consecutive sequence, duplicates'],
      ]),
      key('Ask the right question', 'While scanning, ask “have I seen the thing that completes this one?” If the answer needs a lookup, a map makes it O(1).'),
    ],
    logic: [
      ul([
        'Check the map before inserting the current element when pairs must use two different positions.',
        'Longest consecutive: put all in a set; start counting only from x where x − 1 isn’t in the set.',
        'Longest subarray with sum k: store the first index of each prefix sum; length = i − first[P − k].',
      ]),
      warn('Insert order matters', 'In two sum, inserting x before checking target − x lets x pair with itself when target = 2x.'),
    ],
    java: [
      java('Longest consecutive run', String.raw`import java.util.*;

public class Main {
    static int longest(int[] a) {
        Set<Integer> s = new HashSet<>();
        for (int x : a) s.add(x);
        int best = 0;
        for (int x : s) {
            if (s.contains(x - 1)) continue;          // not the start of a run
            int len = 1;
            while (s.contains(x + len)) len++;
            best = Math.max(best, len);
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(longest(new int[]{100, 4, 200, 1, 3, 2}));
        System.out.println(longest(new int[]{0, 3, 7, 2, 5, 8, 4, 6, 0, 1}));
        System.out.println(longest(new int[]{}));
    }
}`, '4\n9\n0'),
    ],
    dryrun: [
      trace(['x', 'x − 1 in set?', 'Run counted'], [['100', 'no', '100 → length 1'], ['4', 'yes', 'skip'], ['200', 'no', 'length 1'], ['1', 'no', '1, 2, 3, 4 → length 4'], ['3', 'yes', 'skip'], ['2', 'yes', 'skip']]),
      q(choice('hp-dry-1', 'Why is the longest-consecutive solution O(n) despite the inner while?', ['It isn’t', 'Each number is walked over only from the start of its run', 'Sets are sorted', 'The while runs once'], 1, 'Every element is visited O(1) times in total.', 'hashing')),
    ],
    complexity: [p('Each pattern is one pass with O(1) average map operations: O(n) time, O(n) space.')],
    practise: [
      q(choice('hp-p-1', 'Pairs with difference k: for each x, look up…', ['x · k', 'x − k and x + k', 'k − x only', 'x / k'], 1, 'Either partner could have come earlier.', 'hashing')),
      q(choice('hp-p-2', 'Group points by their slope from the origin: the key is…', ['the point', 'the reduced fraction y/x (divide by gcd)', 'x + y', 'the distance'], 1, 'Same slope → same reduced fraction.', 'hashing')),
    ],
  },
  mistakes: [
    'Inserting before checking in complement problems.',
    'Starting a run count from every element (O(n²)).',
    'Overwriting the first index of a prefix sum with a later one.',
  ],
  interview: [{ q: 'Longest subarray with equal 0s and 1s?', a: 'Map 0 → −1; then it’s the longest subarray with sum 0: store the first index of each prefix sum.' }],
  problems: [
    problem({
      id: 'hp-longest-consecutive', title: 'Longest consecutive sequence', difficulty: 'medium', concepts: ['hashing'],
      statement: 'Return the length of the longest run of consecutive integers that can be formed from the values of a (order doesn’t matter), in O(n).',
      constraints: ['0 ≤ n ≤ 10⁵'],
      sig: { name: 'longestConsecutive', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[100, 4, 200, 1, 3, 2]], expect: 4, sample: true }, { args: [[]], expect: 0 }, { args: [[1, 2, 0, 1]], expect: 3 },
        { args: [[9, 1, -3, 2, 4, 8, 3, -1, 6, -2, -4, 7]], expect: 4 }, { args: [[5]], expect: 1 },
      ],
      hints: ['Sorting is O(n log n).', 'Put everything in a HashSet.', 'Only start counting from x when x − 1 is absent.'],
      approaches: [{ title: 'Set with run starts', idea: 'Count each run once from its smallest value.', code: String.raw`import java.util.*;

class Solution {
    public int longestConsecutive(int[] a) {
        Set<Integer> s = new HashSet<>();
        for (int x : a) s.add(x);
        int best = 0;
        for (int x : s) {
            if (s.contains(x - 1)) continue;
            int len = 1;
            while (s.contains(x + len)) len++;
            best = Math.max(best, len);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'hp-longest-sum-k', title: 'Longest subarray with sum k', difficulty: 'medium', concepts: ['hashing', 'prefix-sums'],
      statement: 'Return the length of the longest contiguous subarray summing to k, or 0. Values may be negative.',
      constraints: ['1 ≤ n ≤ 10⁵', '|a[i]| ≤ 10⁴'],
      sig: { name: 'longestSumK', params: [['a', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[1, -1, 5, -2, 3], 3], expect: 4, sample: true }, { args: [[-2, -1, 2, 1], 1], expect: 2 }, { args: [[1, 2, 3], 7], expect: 0 },
        { args: [[0, 0, 0], 0], expect: 3 }, { args: [[3], 3], expect: 1 },
      ],
      hints: ['sum(j + 1..i) = P(i) − P(j).', 'Store the first index where each prefix sum appears.', 'Start with first[0] = −1; length = i − first[P − k].'],
      approaches: [{ title: 'First index of each prefix', idea: 'Earliest start gives the longest subarray.', code: String.raw`import java.util.*;

class Solution {
    public int longestSumK(int[] a, int k) {
        Map<Long, Integer> first = new HashMap<>();
        first.put(0L, -1);
        long sum = 0;
        int best = 0;
        for (int i = 0; i < a.length; i++) {
            sum += a[i];
            Integer j = first.get(sum - k);
            if (j != null) best = Math.max(best, i - j);
            first.putIfAbsent(sum, i);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'hp-pairs-diff', title: 'Pairs with difference k', difficulty: 'medium', concepts: ['hashing'],
      statement: 'Return how many distinct value pairs (x, y) with y − x = k exist among the values of a.',
      constraints: ['1 ≤ n ≤ 10⁴', '0 ≤ k ≤ 10⁷'],
      sig: { name: 'countPairs', params: [['a', 'int[]'], ['k', 'int']], returns: 'int' },
      tests: [
        { args: [[3, 1, 4, 1, 5], 2], expect: 2, sample: true, note: '(1, 3) and (3, 5)' }, { args: [[1, 2, 3, 4, 5], 1], expect: 4 }, { args: [[1, 3, 1, 5, 4], 0], expect: 1, note: 'k = 0 needs a repeated value' },
        { args: [[1, 1, 1], 1], expect: 0 }, { args: [[-1, -2, -3], 1], expect: 2 },
      ],
      hints: ['Count each value.', 'For k > 0: for each distinct x, check if x + k exists.', 'For k = 0: count values appearing at least twice.'],
      approaches: [{ title: 'Frequency map', idea: 'Distinct x with x + k present.', code: String.raw`import java.util.*;

class Solution {
    public int countPairs(int[] a, int k) {
        Map<Integer, Integer> c = new HashMap<>();
        for (int x : a) c.merge(x, 1, Integer::sum);
        int pairs = 0;
        for (Map.Entry<Integer, Integer> e : c.entrySet()) {
            if (k == 0 ? e.getValue() > 1 : c.containsKey(e.getKey() + k)) pairs++;
        }
        return pairs;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('hp-a-1', 'Which pattern solves “group words by their letters”?', ['Count', 'Group by canonical key', 'Complement', 'First index'], 1, 'Sorted letters as the key.', 'hashing'),
      choice('hp-a-2', 'For the longest subarray with sum k, the map stores…', ['the last index of each prefix sum', 'the first index of each prefix sum', 'counts of values', 'the subarrays'], 1, 'Earliest start = longest.', 'hashing'),
      output('hp-a-3', 'What does this print?', 'int[] a = {2, 7, 11, 15};\njava.util.Set<Integer> seen = new java.util.HashSet<>();\nint found = -1;\nfor (int x : a) { if (seen.contains(9 - x)) { found = x; break; } seen.add(x); }\nSystem.out.println(found);', '7', 'At 7, its complement 2 was already seen.', 'hashing'),
      choice('hp-a-4', 'Typical time of these hash patterns:', ['O(n²)', 'O(n log n)', 'O(n) average', 'O(log n)'], 2, 'One pass with O(1) lookups.', 'hashing'),
    ],
    problems: ['hp-longest-consecutive'],
  },
  takeaways: [
    'Count, group, complement, first index, membership.',
    'Check before inserting when two positions are needed.',
    'O(n) time for O(n) memory.',
  ],
  sources: [{ title: 'Laakmann McDowell, Cracking the Coding Interview 6th ed., Ch. 1' }],
}

export const twoSum: Topic = {
  id: 'two-sum',
  title: 'Two Sum, three ways',
  summary: 'The most famous interview problem solved by brute force, by sorting with two pointers, and by a hash map, with the trade-offs of each.',
  tagline: 'One problem, three trade-offs',
  hook: { big: 'O(n²), O(n log n), O(n)', small: 'three correct answers to the same question.' },
  terms: [
    { term: 'Two Sum', def: 'Find two different indices whose values add up to target.' },
    { term: 'Trade-off', def: 'Spending memory (or order) to save time.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['hashing-patterns'],
  objectives: [
    'Solve Two Sum in O(n²), O(n log n) and O(n)',
    'Explain when each version is the right one',
    'Extend to sorted input and to three numbers',
  ],
  concepts: ['hashing', 'two-pointers'],
  steps: {
    understand: [
      table(['Approach', 'Time', 'Space', 'Returns indices?'], [
        ['All pairs', 'O(n²)', 'O(1)', 'yes'],
        ['Sort + two pointers', 'O(n log n)', 'O(n) (to keep original indices)', 'with extra work'],
        ['Hash map of value → index', 'O(n)', 'O(n)', 'yes'],
      ]),
      key('Already sorted?', 'Then two pointers are O(n) time and O(1) space: the best of both.'),
    ],
    logic: [
      ul([
        'Map: for each i, if map has target − a[i] return {map.get(...), i}; then map.put(a[i], i).',
        'Two pointers on sorted data: sum too small → left++; too big → right−−.',
        'Three Sum: sort, fix one element, two-pointer the rest: O(n²).',
      ]),
      warn('Same element twice', 'Put a[i] into the map after checking, so a value can’t pair with itself.'),
    ],
    java: [
      java('Three ways', String.raw`import java.util.*;

public class Main {
    static int[] brute(int[] a, int t) {
        for (int i = 0; i < a.length; i++) for (int j = i + 1; j < a.length; j++) if (a[i] + a[j] == t) return new int[]{i, j};
        return new int[0];
    }

    static int[] hashed(int[] a, int t) {
        Map<Integer, Integer> idx = new HashMap<>();
        for (int i = 0; i < a.length; i++) {
            Integer j = idx.get(t - a[i]);
            if (j != null) return new int[]{j, i};
            idx.put(a[i], i);
        }
        return new int[0];
    }

    static int[] sortedPointers(int[] s, int t) {         // s is sorted
        int l = 0, r = s.length - 1;
        while (l < r) {
            int sum = s[l] + s[r];
            if (sum == t) return new int[]{l, r};
            if (sum < t) l++; else r--;
        }
        return new int[0];
    }

    public static void main(String[] args) {
        int[] a = {2, 7, 11, 15};
        System.out.println(Arrays.toString(brute(a, 9)) + Arrays.toString(hashed(a, 26)) + Arrays.toString(sortedPointers(a, 18)));
        System.out.println(Arrays.toString(hashed(new int[]{3, 3}, 6)) + Arrays.toString(hashed(new int[]{3}, 6)));
    }
}`, '[0, 1][2, 3][1, 2]\n[0, 1][]'),
    ],
    dryrun: [
      trace(['l', 'r', 's[l] + s[r]', 'vs 18', 'Move'], [['0', '3', '2 + 15 = 17', 'small', 'l++'], ['1', '3', '7 + 15 = 22', 'big', 'r−−'], ['1', '2', '7 + 11 = 18', 'equal', 'found']], 'two pointers on [2, 7, 11, 15], target 18'),
      q(choice('ts-dry-1', 'With the map version on [3, 3], target 6, why is [0, 1] found and not [0, 0]?', ['Luck', 'At i = 0 the map is empty; 3 is added after the check', 'Maps can’t hold 3', 'It returns [0, 0]'], 1, 'Check first, insert second.', 'hashing')),
    ],
    complexity: [p('Brute force O(n²)/O(1); sorting O(n log n); hash map O(n)/O(n); sorted input with two pointers O(n)/O(1).')],
    practise: [
      q(choice('ts-p-1', 'Input is already sorted and memory is tight. Use…', ['brute force', 'hash map', 'two pointers', 'sort again'], 2, 'O(n) time, O(1) space.', 'two-pointers')),
      q(choice('ts-p-2', 'Two pointers: the sum is smaller than target. Move…', ['right pointer left', 'left pointer right', 'both', 'stop'], 1, 'A bigger left value raises the sum.', 'two-pointers')),
    ],
  },
  mistakes: [
    'Pairing an element with itself.',
    'Sorting and returning indices of the sorted copy.',
    'Using two pointers on unsorted data.',
  ],
  interview: [{ q: 'Two Sum when the array is a stream you can’t store?', a: 'You must store something to pair with later; a hash set of seen values is the minimum. With sorted storage you could use two pointers instead.' }],
  problems: [
    problem({
      id: 'ts-two-sum', title: 'Two Sum', difficulty: 'easy', concepts: ['hashing'],
      statement: 'Return the indices [i, j] (i < j) of the two numbers adding up to target. Exactly one answer exists.',
      constraints: ['2 ≤ n ≤ 10⁴', '−10⁹ ≤ a[i], target ≤ 10⁹'],
      sig: { name: 'twoSum', params: [['a', 'int[]'], ['target', 'int']], returns: 'int[]' },
      tests: [
        { args: [[2, 7, 11, 15], 9], expect: [0, 1], sample: true }, { args: [[3, 2, 4], 6], expect: [1, 2] }, { args: [[3, 3], 6], expect: [0, 1] },
        { args: [[-1, -2, -3, -4, -5], -8], expect: [2, 4] }, { args: [[0, 4, 3, 0], 0], expect: [0, 3] },
      ],
      hints: ['For each value, its partner is target − value.', 'Store value → index for values seen so far.', 'Check before inserting.'],
      approaches: [{ title: 'Hash map', idea: 'One pass with complement lookup.', code: String.raw`import java.util.*;

class Solution {
    public int[] twoSum(int[] a, int target) {
        Map<Integer, Integer> idx = new HashMap<>();
        for (int i = 0; i < a.length; i++) {
            Integer j = idx.get(target - a[i]);
            if (j != null) return new int[]{j, i};
            idx.put(a[i], i);
        }
        return new int[0];
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'ts-sorted', title: 'Two Sum on sorted input', difficulty: 'easy', concepts: ['two-pointers'],
      statement: 'a is sorted ascending. Return 1-based indices [i, j] (i < j) of the two numbers adding to target, using O(1) extra space. Exactly one answer exists.',
      constraints: ['2 ≤ n ≤ 3 · 10⁴'],
      sig: { name: 'twoSum', params: [['a', 'int[]'], ['target', 'int']], returns: 'int[]' },
      tests: [
        { args: [[2, 7, 11, 15], 9], expect: [1, 2], sample: true }, { args: [[2, 3, 4], 6], expect: [1, 3] }, { args: [[-1, 0], -1], expect: [1, 2] },
        { args: [[1, 2, 3, 4, 4, 9, 56, 90], 8], expect: [4, 5] }, { args: [[5, 25, 75], 100], expect: [2, 3] },
      ],
      hints: ['Start at both ends.', 'Too small → move left up; too big → move right down.', 'Return l + 1, r + 1.'],
      approaches: [{ title: 'Two pointers', idea: 'Sortedness tells you which way to move.', code: String.raw`class Solution {
    public int[] twoSum(int[] a, int target) {
        int l = 0, r = a.length - 1;
        while (l < r) {
            int s = a[l] + a[r];
            if (s == target) return new int[]{l + 1, r + 1};
            if (s < target) l++; else r--;
        }
        return new int[0];
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'ts-three-sum', title: 'Three Sum', difficulty: 'medium', concepts: ['two-pointers'],
      statement: 'Return all distinct triples of values [x, y, z] (x ≤ y ≤ z) from a with x + y + z = 0. Triples in any order.',
      constraints: ['3 ≤ n ≤ 3000'],
      sig: { name: 'threeSum', params: [['a', 'int[]']], returns: 'List<List<Integer>>' },
      compare: 'unordered',
      tests: [
        { args: [[-1, 0, 1, 2, -1, -4]], expect: [[-1, -1, 2], [-1, 0, 1]], sample: true }, { args: [[0, 1, 1]], expect: [] }, { args: [[0, 0, 0]], expect: [[0, 0, 0]] },
        { args: [[0, 0, 0, 0]], expect: [[0, 0, 0]] }, { args: [[-2, 0, 1, 1, 2]], expect: [[-2, 0, 2], [-2, 1, 1]] },
      ],
      hints: ['Sort first.', 'Fix a[i], then two-pointer the rest for −a[i].', 'Skip equal values for i and after each match to avoid duplicates.'],
      approaches: [{ title: 'Sort + two pointers', idea: 'O(n²) with duplicate skipping.', code: String.raw`import java.util.*;

class Solution {
    public List<List<Integer>> threeSum(int[] a) {
        int[] s = a.clone();
        Arrays.sort(s);
        List<List<Integer>> out = new ArrayList<>();
        for (int i = 0; i < s.length - 2; i++) {
            if (i > 0 && s[i] == s[i - 1]) continue;
            int l = i + 1, r = s.length - 1;
            while (l < r) {
                int sum = s[i] + s[l] + s[r];
                if (sum < 0) l++;
                else if (sum > 0) r--;
                else {
                    out.add(Arrays.asList(s[i], s[l], s[r]));
                    while (l < r && s[l] == s[l + 1]) l++;
                    while (l < r && s[r] == s[r - 1]) r--;
                    l++; r--;
                }
            }
        }
        return out;
    }
}`, time: 'O(n²)', space: 'O(n)' }],
      expected: { time: 'O(n²)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ts-a-1', 'Hash-map Two Sum costs…', ['O(n²) time, O(1) space', 'O(n) time, O(n) space', 'O(n log n), O(1)', 'O(1), O(n)'], 1, 'One pass, one map.', 'hashing'),
      choice('ts-a-2', 'Three Sum’s standard solution is…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(n³)'], 2, 'Sort, then n two-pointer passes.', 'two-pointers'),
      output('ts-a-3', 'What does this print?', 'int[] s = {1, 3, 4, 6, 9};\nint l = 0, r = 4, steps = 0;\nwhile (l < r) { steps++; int sum = s[l] + s[r]; if (sum == 10) break; if (sum < 10) l++; else r--; }\nSystem.out.println(l + " " + r + " " + steps);', '0 4 1', '1 + 9 = 10 on the first check.', 'two-pointers'),
      choice('ts-a-4', 'Why can’t you sort and then return indices directly?', ['Sorting is slow', 'Sorting moves elements, so indices change', 'Sorting removes duplicates', 'You can'], 1, 'Keep (value, original index) pairs if you sort.', 'two-pointers'),
    ],
    problems: ['ts-two-sum'],
  },
  takeaways: [
    'Brute O(n²), sort + pointers O(n log n), hash map O(n).',
    'Sorted input: two pointers, O(1) space.',
    'Three Sum = sort + two pointers per element.',
  ],
  sources: [{ title: 'LeetCode 1 / 167 / 15 (classic problems)', url: 'https://leetcode.com/problems/two-sum/' }],
}

export const HASHING = [hashTables, hashmapInternals, hashingPatterns, twoSum]
