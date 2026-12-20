/**
 * Interview Patterns (Python): the twenty-odd patterns behind most coding
 * interview questions, one topic each. Python runs in the browser (Pyodide);
 * every example and solution is checked on a real Python by the content tests.
 * Topic ids match the lessons of the old reading-only course (lib/courses/dsa.ts),
 * so old links redirect straight to the same lesson.
 */
import type { LearnCourse } from '@/lib/learn/types'

import { ARRAYS, SLIDING_WINDOW, TWO_POINTERS } from './topics/arrays'
import { BINARY_SEARCH, LINKED_LISTS, STACK } from './topics/linear'
import { GRAPHS } from './topics/graphs'
import { BITS, GREEDY_INTERVALS } from './topics/greedy'
import { BACKTRACKING, DP } from './topics/optimisation'
import { START } from './topics/start'
import { TREES, TRIES_HEAPS } from './topics/trees'

export const PYTHON_PATTERNS: LearnCourse = {
  slug: 'python-patterns',
  lang: 'python',
  title: 'Interview Patterns (Python)',
  short: 'Patterns · Python',
  description: 'Most interview problems are one of about twenty patterns in disguise. Each topic teaches one: how to spot it, a template you can write from memory, its cost and its traps. Then you solve problems in Python, right in the browser.',
  level: 'Beginner to interview-ready',
  parts: [
    {
      id: 'foundations', title: 'Foundations', short: 'Foundations',
      summary: 'How to measure a solution, then the array patterns: hashing, prefix sums, two pointers and sliding windows.',
      modules: [
        { id: 'start', title: 'Start here', goal: 'How to measure a solution, and how to work through a problem out loud.', topics: START },
        { id: 'arrays', title: 'Arrays & hashing', goal: 'Trade memory for speed: remember what you have seen so you never search twice.', topics: ARRAYS },
        { id: 'two-pointers', title: 'Two pointers', goal: 'Use order in the data to discard many candidates with each step.', topics: TWO_POINTERS },
        { id: 'sliding-window', title: 'Sliding window', goal: 'Solve "best contiguous stretch" problems in one pass.', topics: SLIDING_WINDOW },
      ],
    },
    {
      id: 'linear', title: 'Linear structures & search', short: 'Linear & search',
      summary: 'Stacks, monotonic stacks, binary search in all its forms, and linked-list pointer work.',
      modules: [
        { id: 'stack', title: 'Stacks', goal: 'Handle nested structure and "nearest greater or smaller" questions.', topics: STACK },
        { id: 'binary-search', title: 'Binary search', goal: 'Halve the search space each step, on arrays and on answers.', topics: BINARY_SEARCH },
        { id: 'linked-lists', title: 'Linked lists', goal: 'Rewire pointers safely, and use the fast and slow pointer trick.', topics: LINKED_LISTS },
      ],
    },
    {
      id: 'trees-graphs', title: 'Trees & graphs', short: 'Trees & graphs',
      summary: 'Tree recursion and level order, BSTs, tries and heaps, then graph traversal, topological sort, union-find and shortest paths.',
      modules: [
        { id: 'trees', title: 'Trees', goal: 'Think recursively: solve for the children, then combine at the parent.', topics: TREES },
        { id: 'tries-heaps', title: 'Tries and heaps', goal: 'Prefix search over words, and always knowing the smallest or largest item.', topics: TRIES_HEAPS },
        { id: 'graphs', title: 'Graphs', goal: 'Model the problem as nodes and edges, then pick the right traversal.', topics: GRAPHS },
      ],
    },
    {
      id: 'optimisation', title: 'Search & optimisation', short: 'Optimisation',
      summary: 'Backtracking, dynamic programming, greedy choices, intervals, and bit tricks.',
      modules: [
        { id: 'backtracking', title: 'Backtracking', goal: 'Generate every choice systematically, and prune early.', topics: BACKTRACKING },
        { id: 'dp', title: 'Dynamic programming', goal: 'Define the state, write the recurrence, then fill a table.', topics: DP },
        { id: 'greedy-intervals', title: 'Greedy and intervals', goal: 'Make the locally best choice, and be able to say why it is safe.', topics: GREEDY_INTERVALS },
        { id: 'bits-math', title: 'Bits and math', goal: 'A handful of tricks that turn up often enough to know.', topics: BITS },
      ],
    },
  ],
}
