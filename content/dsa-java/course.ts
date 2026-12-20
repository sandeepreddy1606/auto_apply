/**
 * Data Structures and Algorithms with Java: the curriculum. Topics that are
 * written are imported; the rest are listed as planned so the whole path is
 * visible (docs/DSA_JAVA_COURSE_PLAN.md §B). Modules are in prerequisite
 * order; every topic lists the topics it builds on.
 */
import type { LearnCourse } from '@/lib/learn/types'

import { BACKTRACKING } from './topics/backtracking'
import { BITS } from './topics/bits'
import { BST } from './topics/bst'
import { COMPETITIVE } from './topics/competitive'
import { DP } from './topics/dp'
import { binarySearch } from './topics/binary-search'
import { GRAPHS } from './topics/graphs'
import { GREEDY } from './topics/greedy'
import { HASHING } from './topics/hashing'
import { HEAPS } from './topics/heaps'
import { INTERVIEW } from './topics/interview'
import { LINKED_LISTS } from './topics/linked-lists'
import { NUMBER_THEORY } from './topics/number-theory'
import { bsAnswer, bsRotated, linearSearch } from './topics/searching'
import { RECURSION } from './topics/recursion'
import { SHORTEST_PATHS } from './topics/shortest-paths'
import { SORTING_ADVANCED } from './topics/sorting-advanced'
import { SORTING_BASIC } from './topics/sorting-basic'
import { STRING_ALGORITHMS } from './topics/string-algorithms'
import { STACKS_QUEUES } from './topics/stacks-queues'
import { JAVA_ESSENTIALS } from './topics/java-essentials'
import { OBJECTS_COLLECTIONS } from './topics/objects-collections'
import { ADVANCED_DS } from './topics/advanced-ds'
import { ARRAYS } from './topics/arrays'
import { COMPLEXITY } from './topics/complexity'
import { COMPLEXITY_THEORY } from './topics/complexity-theory'
import { PROBLEM_SOLVING } from './topics/problem-solving'
import { STRINGS } from './topics/strings'
import { TREES } from './topics/trees'
import { TWO_POINTERS } from './topics/two-pointers'
import { UNION_FIND } from './topics/union-find'
import { howToLearn } from './topics/orientation'

const p = (id: string, title: string) => ({ id, title })

export const DSA_JAVA: LearnCourse = {
  slug: 'dsa-java',
  title: 'Data Structures and Algorithms with Java',
  short: 'DSA · Java',
  description: 'From your first Java program to interview-level problem solving. See every algorithm run, write and test Java in the browser, and master each topic before moving on.',
  level: 'Absolute beginner to advanced',
  parts: [
    {
      id: 'foundations',
      title: 'Foundations',
      modules: [
        {
          id: 'orientation', title: 'Orientation', goal: 'How this course works and how to study DSA so it sticks.', topics: [howToLearn],
          planned: [p('how-to-learn', 'How this course works')],
        },
        {
          id: 'java-essentials', title: 'Java essentials for DSA', goal: 'Enough Java to write any algorithm in this course, and to read error messages calmly.', topics: JAVA_ESSENTIALS,
          planned: [
            p('java-first-program', 'Your first Java program'), p('primitive-types', 'Primitive types and overflow'), p('operators', 'Operators'),
            p('control-flow', 'Conditions and loops'), p('methods', 'Methods and parameter passing'), p('arrays-java', 'Arrays in Java'),
            p('strings-java', 'Strings and StringBuilder'), p('input-output', 'Input and output'), p('debugging', 'Reading errors and debugging'),
          ],
        },
        {
          id: 'objects-collections', title: 'Objects, memory and collections', goal: 'How Java stores objects, and which collection to reach for.', topics: OBJECTS_COLLECTIONS,
          planned: [
            p('classes-objects', 'Classes and objects'), p('memory-references', 'Stack, heap and references'), p('equals-hashcode', 'equals and hashCode'),
            p('inheritance-interfaces', 'Inheritance, polymorphism and interfaces'), p('generics', 'Generics'), p('wrappers-boxing', 'Wrapper classes and autoboxing'),
            p('exceptions', 'Exceptions'), p('comparable-comparator', 'Comparable and Comparator'), p('collections-tour', 'The Collections Framework'),
          ],
        },
        {
          id: 'problem-solving', title: 'Problem solving and math basics', goal: 'A repeatable way to attack a problem, and the math it leans on.', topics: PROBLEM_SOLVING,
          planned: [p('solving-method', 'From problem to code'), p('math-toolkit', 'Math toolkit: logs, sums, gcd, primes, modulo')],
        },
        {
          id: 'complexity', title: 'Complexity analysis', goal: 'Predict how fast code is, and how much memory it needs, before you run it.', topics: COMPLEXITY,
          planned: [p('big-o', 'Big-O, Ω and Θ'), p('analysing-loops', 'Analysing loops'), p('recurrences', 'Recurrences and the master theorem'), p('space-amortised', 'Space and amortised cost'), p('constraints', 'From constraints to complexity')],
        },
      ],
    },
    {
      id: 'core',
      title: 'Core data structures and algorithms',
      modules: [
        {
          id: 'arrays', title: 'Arrays', goal: 'The structure under everything: indexing, shifting, 2-D grids, prefix sums.', topics: ARRAYS,
          planned: [
            p('arrays-basics', 'How arrays work'), p('array-operations', 'Insert, delete, update'), p('dynamic-arrays', 'Dynamic arrays (ArrayList)'),
            p('matrices', '2-D arrays and matrices'), p('reverse-rotate', 'Reversal and rotation'), p('prefix-sums', 'Prefix sums and difference arrays'), p('kadane', 'Maximum subarray (Kadane)'),
          ],
        },
        {
          id: 'strings', title: 'Strings', goal: 'Characters, frequency counts, palindromes and anagrams.', topics: STRINGS,
          planned: [p('string-basics', 'Strings in depth'), p('frequency', 'Frequency arrays: anagrams and more'), p('palindromes', 'Palindromes'), p('substrings', 'Substrings and subsequences')],
        },
        {
          id: 'searching', title: 'Searching', goal: 'Linear and binary search, boundaries, and searching for an answer.', topics: [linearSearch, binarySearch, bsRotated, bsAnswer],
          // The order topics are taught in; written topics (binary-search) take their place in it.
          planned: [p('linear-search', 'Linear search'), p('binary-search', 'Binary search'), p('bs-rotated', 'Rotated arrays and peaks'), p('bs-answer', 'Binary search on the answer')],
        },
        {
          id: 'sorting-basic', title: 'Elementary sorting', goal: 'Bubble, selection and insertion sort: what stability and in-place mean.', topics: SORTING_BASIC,
          planned: [p('sorting-intro', 'Why sort, and what “stable” means'), p('bubble-sort', 'Bubble sort'), p('selection-sort', 'Selection sort'), p('insertion-sort', 'Insertion sort')],
        },
        {
          id: 'recursion', title: 'Recursion', goal: 'Functions that call themselves: the call stack, recursion trees, divide and conquer.', topics: RECURSION,
          planned: [p('recursion-basics', 'Base case and recursive case'), p('call-stack', 'The call stack'), p('recursion-trees', 'Recursion trees'), p('recursion-vs-iteration', 'Recursion vs iteration'), p('fast-power', 'Fast exponentiation')],
        },
        {
          id: 'sorting-advanced', title: 'Divide-and-conquer and linear-time sorting', goal: 'Merge sort, quick sort, and sorting faster than n log n when you can.', topics: SORTING_ADVANCED,
          planned: [
            p('merge-sort', 'Merge sort'), p('quick-sort', 'Quick sort'), p('quickselect', 'Quickselect'), p('sorting-lower-bound', 'The n log n lower bound'),
            p('counting-sort', 'Counting sort'), p('radix-sort', 'Radix and bucket sort'), p('java-sorting', 'Sorting in Java: Arrays.sort and comparators'),
          ],
        },
        {
          id: 'backtracking', title: 'Backtracking', goal: 'Search every possibility, cleverly.', topics: BACKTRACKING,
          planned: [p('bt-template', 'Choose, explore, unchoose'), p('subsets-permutations', 'Subsets, permutations, combinations'), p('pruning', 'Pruning: N-Queens, Sudoku, word search')],
        },
        {
          id: 'hashing', title: 'Hashing', goal: 'O(1) lookups: how hash tables work, and how Java’s HashMap does it.', topics: HASHING,
          planned: [p('hash-tables', 'Hash functions and collisions'), p('hashmap-internals', 'Inside Java’s HashMap'), p('hashing-patterns', 'Counting, grouping and complements'), p('two-sum', 'Two Sum, three ways')],
        },
        {
          id: 'two-pointers', title: 'Two pointers and sliding window', goal: 'Linear-time scans that replace nested loops.', topics: TWO_POINTERS,
          planned: [p('two-pointers-ends', 'Pointers from both ends'), p('read-write-pointers', 'Read and write pointers'), p('fixed-window', 'Fixed-size window'), p('variable-window', 'Variable-size window')],
        },
        {
          id: 'linked-lists', title: 'Linked lists', goal: 'Nodes and references, and the pointer moves interviews love.', topics: LINKED_LISTS,
          planned: [p('ll-basics', 'Singly linked lists'), p('ll-variants', 'Doubly and circular lists'), p('ll-reverse', 'Reversing a list'), p('fast-slow', 'Fast and slow pointers'), p('lru-cache', 'LRU cache')],
        },
        {
          id: 'stacks-queues', title: 'Stacks and queues', goal: 'LIFO and FIFO, and the monotonic stack.', topics: STACKS_QUEUES,
          planned: [p('stacks', 'Stacks'), p('stack-applications', 'Brackets and expressions'), p('queues', 'Queues and deques'), p('monotonic-stack', 'Monotonic stack'), p('monotonic-queue', 'Monotonic queue')],
        },
      ],
    },
    {
      id: 'trees-graphs',
      title: 'Trees and graphs',
      modules: [
        { id: 'trees', title: 'Trees', goal: 'Hierarchies: traversals, heights, paths and ancestors.', topics: TREES, planned: [p('tree-basics', 'Binary trees'), p('tree-traversals', 'Traversals'), p('tree-properties', 'Height, diameter, balance'), p('lca', 'Lowest common ancestor'), p('tree-views', 'Views and serialisation')] },
        { id: 'bst', title: 'Binary search trees and balance', goal: 'Ordered trees, deletion, and why balance matters.', topics: BST, planned: [p('bst-basics', 'Search and insert'), p('bst-delete', 'Delete'), p('bst-order', 'Order queries'), p('avl', 'Balancing: AVL rotations'), p('treemap', 'TreeMap and TreeSet')] },
        { id: 'heaps', title: 'Heaps and priority queues', goal: 'Always know the smallest (or largest) item.', topics: HEAPS, planned: [p('heap-basics', 'Binary heaps'), p('build-heap', 'Build-heap and heap sort'), p('priority-queue', 'PriorityQueue in Java'), p('top-k', 'Top-k, k-way merge, running median')] },
        { id: 'graphs', title: 'Graphs I: traversal', goal: 'Representing graphs; BFS, DFS and what they find.', topics: GRAPHS, planned: [p('graph-basics', 'Graphs and representations'), p('bfs', 'Breadth-first search'), p('dfs', 'Depth-first search'), p('grids', 'Grids as graphs'), p('cycles-bipartite', 'Cycles and bipartite graphs'), p('topo-sort', 'Topological sort')] },
        { id: 'union-find', title: 'Union-Find', goal: 'Group things and ask “same group?” in almost O(1).', topics: UNION_FIND, planned: [p('dsu', 'Disjoint set union')] },
        { id: 'shortest-paths', title: 'Graphs II: shortest paths and spanning trees', goal: 'Weighted graphs: Dijkstra, Bellman-Ford, Floyd-Warshall, Kruskal, Prim.', topics: SHORTEST_PATHS, planned: [p('dijkstra', 'Dijkstra'), p('bellman-ford', 'Bellman-Ford'), p('floyd-warshall', 'Floyd-Warshall'), p('mst', 'Minimum spanning trees'), p('scc', 'Strongly connected components')] },
      ],
    },
    {
      id: 'design',
      title: 'Algorithm design',
      modules: [
        { id: 'greedy', title: 'Greedy algorithms', goal: 'When the locally best choice is globally right, and how to prove it.', topics: GREEDY, planned: [p('greedy-basics', 'The greedy choice'), p('intervals', 'Intervals'), p('huffman', 'Huffman coding')] },
        { id: 'dp', title: 'Dynamic programming', goal: 'From recursion to memoisation to tables.', topics: DP, planned: [p('dp-intro', 'Memoisation and tabulation'), p('dp-1d', '1-D DP'), p('dp-2d', '2-D DP: grids and strings'), p('knapsack', 'Knapsack'), p('lis', 'Longest increasing subsequence'), p('dp-intervals-trees', 'Interval and tree DP'), p('bitmask-dp', 'Bitmask DP')] },
        { id: 'bits', title: 'Bit manipulation', goal: 'Thinking in bits.', topics: BITS, planned: [p('bits-basics', 'Binary and two’s complement'), p('bit-tricks', 'Bit tricks')] },
      ],
    },
    {
      id: 'advanced',
      title: 'Advanced and interview',
      modules: [
        { id: 'advanced-ds', title: 'Advanced data structures', goal: 'Tries, segment trees, Fenwick trees, sparse tables.', topics: ADVANCED_DS, planned: [p('trie', 'Trie'), p('segment-tree', 'Segment tree'), p('fenwick', 'Fenwick tree'), p('sparse-table', 'Sparse table')] },
        { id: 'string-algorithms', title: 'String algorithms', goal: 'Pattern matching in linear time.', topics: STRING_ALGORITHMS, planned: [p('kmp', 'KMP'), p('z-algorithm', 'Z-algorithm'), p('rabin-karp', 'Rabin–Karp')] },
        { id: 'number-theory', title: 'Number theory and combinatorics', goal: 'Modular arithmetic for counting problems.', topics: NUMBER_THEORY, planned: [p('modular', 'Modular arithmetic'), p('combinatorics', 'nCr mod p'), p('matrix-power', 'Matrix exponentiation')] },
        { id: 'complexity-theory', title: 'Computational complexity', goal: 'Why some problems have no fast solution.', topics: COMPLEXITY_THEORY, planned: [p('p-np', 'P, NP and NP-complete')] },
        { id: 'interview', title: 'Patterns and interview preparation', goal: 'Recognise the pattern, then solve it out loud under time.', topics: INTERVIEW, planned: [p('patterns', 'The pattern catalogue'), p('interview-loop', 'The interview loop'), p('timed-sets', 'Timed problem sets')] },
        { id: 'competitive', title: 'Competitive programming in Java', goal: 'Fast I/O, templates and stress testing.', topics: COMPETITIVE, planned: [p('fast-io', 'Fast input and output'), p('stress-testing', 'Stress testing'), p('contest-strategy', 'Contest strategy')] },
      ],
    },
  ],
}
