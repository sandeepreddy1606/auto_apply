# DSA with Java: analysis and plan

Written 3 Dec 2026 against the `career_flow` working tree. Analysis and plan only; nothing has been built yet.

---

## A. The existing course

### What's there

| Part | Today | Where |
|---|---|---|
| Courses | Two: "Data Structures & Algorithms" (`dsa`) and System Design. Plain TypeScript data: course → modules → lessons → blocks. | `lib/courses/` |
| DSA content | 11 modules, 31 lessons, about 19.5 hours, 128 practice problems (all LeetCode links). Taught **by interview pattern**; all code is **Python**. | `lib/courses/dsa.ts` |
| Lesson format | Paragraphs, lists, code, tables and tips. A lesson is done when the learner presses **Mark complete**. | `app/courses/[slug]/[lesson]/page.tsx`, `components/courses/LessonBlocks.tsx` |
| Practice | Links out to LeetCode; the learner ticks a problem as solved themselves. | — |
| Progress | One record per user (kv `courses.progress`): ticked lessons, ticked problems, last lesson, items per day (streaks, calendar). | `app/api/courses/progress/route.ts`, `lib/courses/index.ts` |
| Course cards | Title, a route of **module dots** (the stages), percentage, next lesson, Continue. | `components/courses/CourseCards.tsx` |
| Code execution | In the browser for Python (Pyodide) and JavaScript (Web Worker), built for the interview room. **No Java.** | `components/interviews/runCode.ts` |
| Infrastructure | Next.js 16 / React 19, SQLite locally or Postgres hosted, one always-free ARM VM with Docker. JDK 17 is installed on the development machine. | `DEPLOY.md` |

### What's good and worth keeping

- **Accurate, dense pattern lessons:** "spot it when" lists, reusable templates, common mistakes, and problem ladders from easy to hard.
- **Infrastructure we can reuse:**
  - progress storage, streaks and the study calendar
  - the in-browser code runner design (workers, time limits)
  - the Monaco-free code editor from the interview room

### Weaknesses, against your brief

1. **Not Java.** Every snippet is Python, and there is no Java foundation (types, references, Collections, generics, memory).
2. **Starts at interview level.** There are no programming fundamentals. Complexity is one 20-minute lesson, and there are no lessons on recursion, sorting algorithms, linked-list basics, or hashing and heap internals.
3. **Missing topics:**
   - recursion as a module
   - elementary and divide-and-conquer sorting
   - counting and radix sort
   - AVL and balancing
   - segment and Fenwick trees
   - KMP, Z and Rabin–Karp
   - Bellman-Ford and Floyd-Warshall in depth
   - bitmask DP
   - computational complexity
   - competitive-programming techniques
4. **Completion means nothing.** "Mark complete" and self-ticked problems; no quizzes, no assessments, no checking of code.
5. **Practice leaves the platform** for LeetCode, so submissions can't be checked or analysed.
6. **No interactivity:** no visualisations (it links to VisuAlgo), no playground, no dry runs.
7. **The card shows the stages** (module dots), which the new brief rules out.
8. **Small details to fix in the Java version:**
   - Java's `HashMap` is O(1) average but O(log n) worst case per bucket since Java 8 (treeified buckets), not O(n).
   - Python idioms (`Counter`, `defaultdict`, tuple keys) have no Java equivalent and need Java-specific teaching (`getOrDefault`, `merge`, records or `List` as keys).

---

## B. The curriculum

Hierarchy: **Course → Module → Topic → Lesson (one subtopic) → Practice → Topic assessment.** Modules are in prerequisite order; each topic lists what it needs.

Every topic follows the same ten steps (your section 5), with your 14 parts mapped onto them:

| Step | Covers |
|---|---|
| 1. Understand | introduction, learning objectives, prerequisites, real-world analogy |
| 2. See it | visualisation or interactive demo |
| 3. Logic | how it works inside, why it's correct |
| 4. Java | clean, commented implementation, explained line by line |
| 5. Dry run | state at each step, linked to the visualiser |
| 6. Complexity | best, average and worst time; space |
| 7. Practise | small checks: predict the output, order the steps, fix the bug |
| 8. Problems | beginner to advanced ladder, with tests, hints and solutions |
| 9. Evaluate | common mistakes, interview questions, conceptual quiz |
| 10. Master | topic assessment, then key takeaways |

### Part I: Foundations

**M0. Orientation**
- How the course works
- How to study DSA (spaced practice, dry runs, the problem-solving loop)
- Using the playground

**M1. Java essentials for DSA**
- Program structure, `main`, compiling and running
- Primitive types:
  - ranges and overflow
  - `int` vs `long`
  - `double` precision
  - `char` arithmetic
- Operators:
  - integer division
  - `%` with negatives
  - precedence
  - compound assignment
- Control flow: `if`, `switch`, loops, `break` and `continue`, labelled loops
- Methods:
  - parameters
  - **pass-by-value of references**
  - overloading
  - return values
- Arrays:
  - declaration, defaults, `length`
  - 2-D and jagged arrays
  - `Arrays` utilities
- Strings:
  - immutability
  - `StringBuilder`
  - `charAt`, `substring` cost
  - `equals` vs `==`
- Input and output: `Scanner`, `BufferedReader`, fast output with `StringBuilder` and `PrintWriter`
- Reading errors and stack traces; debugging with prints and dry runs

**M2. Objects, memory and the Collections Framework**
- Classes, objects, constructors, `this`, `static`
- **Stack vs heap memory, references, `null`**, garbage collection basics
- `equals` and `hashCode` contract; immutability
- Inheritance, polymorphism, abstract classes, interfaces
- Generics (classes, methods, bounded types; why no `List<int>`)
- Wrapper classes and autoboxing pitfalls (`Integer` caching and `==`)
- Exceptions (checked vs unchecked; the common runtime ones in DSA)
- `Comparable` and `Comparator` (lambdas, `comparingInt`, `thenComparing`, reversed)
- Collections tour and when to use each:
  - `List`: `ArrayList`, `LinkedList`
  - `Deque`: `ArrayDeque`
  - `Queue`, `PriorityQueue`
  - `Map`: `HashMap`, `LinkedHashMap`, `TreeMap`
  - `Set`: `HashSet`, `TreeSet`
  - `Collections` and `Arrays` helpers
- Iterators and the for-each loop; `ConcurrentModificationException`

**M3. Problem-solving and math basics**
- Understanding a problem: inputs, outputs, constraints, examples, edge cases
- Brute force first, then improve; pseudocode; dry runs; testing your own code
- Math toolkit:
  - number systems
  - logarithms and exponents
  - sums and series
  - floor and ceil
  - `gcd`/`lcm`
  - primes and the sieve
  - modular arithmetic basics

**M4. Complexity analysis**
- Counting operations; Big-O, Ω, Θ; best, average and worst case
- Growth rates; loops in sequence vs nested; logarithmic loops
- Recurrences:
  - substitution
  - recursion tree
  - master theorem (intuition and use)
- Space: auxiliary vs total; recursion depth
- Amortised analysis (`ArrayList` doubling)
- From constraints to the target complexity (the "what fits in a second" table)

### Part II: Core data structures and algorithms

**M5. Arrays**
- Memory layout and O(1) indexing
- Traversal, update, linear search
- Insertion and deletion with shifting (visualised)
- Dynamic arrays: `ArrayList` internals, capacity, amortised add
- 2-D arrays: row/column traversal, spiral, transpose, rotate
- Reversal and rotation
- In-place techniques; Dutch national flag
- Prefix sums (1-D, 2-D); difference arrays
- Kadane's maximum subarray

**M6. Strings**
- `char`, ASCII and Unicode basics; `String` vs `StringBuilder`
- Frequency arrays; anagrams; palindromes
- Substrings vs subsequences
- Parsing and tokenising; comparison and sorting strings

**M7. Searching**
- Linear search
- Binary search:
  - invariants
  - iterative and recursive
  - overflow-safe `mid`
- Lower and upper bound; first and last occurrence
- Rotated sorted arrays; peak finding
- **Binary search on the answer**
- `Arrays.binarySearch` and `Collections.binarySearch` (and their return values)

**M8. Elementary sorting**
- What sorting gives you; stability; in-place
- Bubble, selection, insertion (with comparisons and swaps counted)
- Insertion sort on nearly sorted data

**M9. Recursion**
- Base and recursive case
- **The call stack and stack frames**
- Head vs tail recursion
- Recursion on arrays and strings
- Recursion trees; multiple recursion (Fibonacci)
- Recursion vs iteration; `StackOverflowError` and depth in Java
- Fast exponentiation
- Divide and conquer as an idea

**M10. Divide-and-conquer and linear-time sorting**
- Merge sort (merge step, recursion tree, counting inversions)
- Quick sort:
  - Lomuto and Hoare partitions
  - pivot choice
  - worst case and randomisation
- Quickselect
- The Ω(n log n) comparison lower bound
- Counting sort, radix sort, bucket sort
- What `Arrays.sort` actually does (dual-pivot quicksort for primitives, TimSort for objects)
- Custom sorting with comparators

**M11. Backtracking**
- The choose, explore, unchoose template; state-space trees
- Subsets, permutations, combinations; combination sum; duplicates
- Pruning; N-Queens; Sudoku; word search; generate parentheses

**M12. Hashing**
- Hash functions; collisions (chaining, open addressing); load factor and rehashing
- **`HashMap` internals in Java** (buckets, resize, treeified buckets)
- `HashSet`
- Frequency counting; grouping; complement lookups
- Two Sum, taught three ways: brute force, sort with two pointers (keeping original indices), hash map
- `LinkedHashMap` (insertion order, LRU preview)

**M13. Two pointers and sliding window**
- Opposite ends; same direction (read and write pointers)
- Fixed-size window; variable-size window
- The "at most k" trick; windows with maps

**M14. Linked lists**
- Nodes and references
- Singly linked list (traverse, insert, delete)
- Dummy (sentinel) nodes
- Doubly and circular lists
- Reversal (iterative and recursive)
- Fast and slow pointers (middle, Floyd's cycle detection and entry)
- Merging lists; Java's `LinkedList`
- LRU cache (hash map with a doubly linked list)

**M15. Stacks and queues**
- Stack ADT (array and linked implementations); `ArrayDeque` vs legacy `Stack`
- Balanced brackets; expression evaluation (infix to postfix); min stack
- Queue ADT; circular queue; deque
- Queue from stacks and stack from queues
- Monotonic stack:
  - next greater element
  - stock span
  - largest rectangle in a histogram
- Monotonic deque (sliding-window maximum)

### Part III: Trees and graphs

**M16. Trees**
- Terminology; binary tree representation
- Traversals: pre, in and post order (recursive and iterative); level order
- Height, depth, diameter, balanced check
- Building from traversals; views (left, right, top, bottom)
- Lowest common ancestor; path sums; serialisation

**M17. Binary search trees and balance**
- BST property; search; insert
- **Delete (three cases)**
- Validate; in-order gives sorted order; successor and predecessor; k-th smallest
- Why balance matters; AVL rotations (visualised); red-black trees (overview)
- `TreeMap` and `TreeSet`: `floor`, `ceiling`, `higher`, `lower`, ranges

**M18. Heaps and priority queues**
- Complete binary tree stored in an array
- Sift up and sift down; **build-heap in O(n)**
- Heap sort
- `PriorityQueue` with comparators
- Top-k; k-way merge; running median (two heaps); scheduling

**M19. Graphs I: traversal**
- Representations: adjacency matrix, adjacency list, edge list
- Directed, undirected and weighted graphs
- BFS and DFS (recursive and iterative); connected components
- Grids as graphs: flood fill, islands, multi-source BFS
- Cycle detection (undirected; directed with colours)
- Bipartite check
- Topological sort (Kahn's algorithm and DFS)

**M20. Union-Find**
- Disjoint sets; union by rank or size; path compression
- Applications: components, redundant edge, Kruskal preview

**M21. Graphs II: shortest paths and spanning trees**
- BFS for unweighted graphs; 0-1 BFS
- **Dijkstra** (with `PriorityQueue`; why negative edges break it)
- **Bellman-Ford** (negative cycles)
- **Floyd-Warshall**
- Minimum spanning trees: **Kruskal** and **Prim**
- Advanced: strongly connected components (Kosaraju, Tarjan); bridges and articulation points

### Part IV: Algorithm design

**M22. Greedy algorithms**
- The greedy-choice property; exchange arguments
- Activity selection and interval scheduling; merging and inserting intervals
- Fractional knapsack; Huffman coding; jump game; gas station
- When greedy fails (counterexamples)

**M23. Dynamic programming**
- From recursion to memoisation to tabulation (recursion tree, overlapping subproblems)
- The DP method: state, transition, base case, order, answer
- 1-D DP:
  - stairs
  - house robber
  - coin change
  - LIS in O(n²) and O(n log n)
- 2-D DP:
  - grid paths
  - LCS
  - edit distance
- Knapsack: 0/1 and unbounded
- DP on strings; interval DP; DP on trees; DP on DAGs
- **Bitmask DP** (travelling salesman); digit DP (advanced)
- Space optimisation; rebuilding the solution

**M24. Bit manipulation**
- Binary and two's complement
- `&`, `|`, `^`, `~`, `<<`, `>>`, **`>>>`**
- Set, clear, toggle and test a bit; lowest set bit
- XOR tricks; counting bits (`Integer.bitCount`); subsets as bitmasks

### Part V: Advanced

**M25. Advanced data structures**
- Trie (insert, search, prefix; word search II)
- **Segment tree** (range query, point update, lazy propagation)
- **Fenwick tree** (binary indexed tree)
- Sparse table (range minimum query)
- LFU cache design; skip lists (optional)

**M26. String algorithms**
- Naive matching
- **KMP** (prefix function)
- Z-algorithm
- **Rabin–Karp** (rolling hash, collisions)
- Manacher and suffix arrays (overview)

**M27. Number theory and combinatorics**
- Modular arithmetic; fast power; modular inverse
- nCr mod p
- Extended Euclid
- Matrix exponentiation

**M28. Computational complexity**
- P, NP, NP-complete in plain terms
- Reductions by example
- What to do with hard problems (approximations, heuristics, small n)

**M29. Patterns and interview preparation**
- The pattern catalogue (how to recognise each)
- The interview loop (clarify, plan, code, test, analyse)
- Mixed problem sets; **timed assessments**; mock interview sets by company style

**M30. Competitive programming in Java**
- Fast input and output
- A personal template
- Stress testing against brute force
- Overflow and recursion-depth pitfalls (iterative DFS)
- Contest strategy

**Scale**

| | Count |
|---|---|
| Modules | about 31 |
| Topics | about 150 |
| Lessons | about 350 |
| Problems, at full size | about 600, roughly 4 per topic across five levels |

**This is the biggest cost of the project:** the content, not the code. Section G phases it.

### Reference sources for writing the content

Lessons are written originally. These are the sources to cross-check correctness against, cited per topic:
- **Textbooks:**
  - Cormen et al., *Introduction to Algorithms* (CLRS)
  - Sedgewick & Wayne, *Algorithms, 4th ed.* (in Java; algs4.cs.princeton.edu)
  - Laaksonen, *Competitive Programmer's Handbook*
- **Courses:** MIT 6.006 (OpenCourseWare)
- **Java:** the Oracle Java Tutorials, the JDK 17 API documentation and the Java Language Specification
- **Algorithms and problems:**
  - cp-algorithms.com
  - the USACO Guide
  - the CSES problem set (for problem ideas, not copied statements)

---

## C. Resource analysis

| Resource | Found | Used for |
|---|---|---|
| PDFs, documents, slides, notes, videos about DSA | **None, on any branch** (the only PDFs are résumés) | Nothing to extract |
| `lib/courses/dsa.ts` (31 lessons) | Yes | Its pattern material ("spot it when", templates, mistakes, problem ladders) maps into M12–M23 and M29, translated to Java |
| External links in the course (NeetCode, Tech Interview Handbook, VisuAlgo, Big-O cheat sheet) | Links only | Not extracted. These are other sites' content; they can stay as further reading |
| `lib/courses/system-design.ts` | Yes | Out of scope; must keep working |

**What needs improving in the existing content:**
- everything is Python
- complexity is too brief
- there is no recursion module, no sorting algorithms, and nothing on linked-list, hashing or heap internals
- the `HashMap` worst case needs correcting for Java
- problems can't be evaluated because they live on LeetCode

---

## D. Interactive learning design

### One engine, many visualisers

Each algorithm is written once as a **step tracer**: a TypeScript function that runs the algorithm on the learner's input and records every step, with:
- the state (array, pointers, tree, graph, table)
- the Java line that is running
- a one-sentence explanation ("compare 5 and 3: 5 is larger, so swap")

A shared **player** handles:
- play, pause, step forward and back, speed, reset
- editing the input
- counters for comparisons and swaps

The **Java code panel** highlights the current line, and the dry-run table is built from the same steps.

**Correctness check:** in the test suite, every tracer is compared against the real Java implementation (compiled with javac) on random inputs. The animation can never drift from the code it shows.

### Renderers and what uses them

| Renderer | Used for |
|---|---|
| Array cells and bars | array insert, delete, search and traversal; all sorts; binary search with the search space shrinking; two pointers; sliding window; prefix sums; Kadane |
| Call stack and recursion tree | recursion, merge sort, quick sort, backtracking (state-space tree), memoisation (cache hits shown on the tree) |
| Linked list (nodes and arrows) | insert, delete, reverse (pointer changes animated), fast and slow pointers, cycle detection |
| Stack and queue | push and pop, enqueue and dequeue, monotonic stack, sliding-window maximum deque |
| Hash table (buckets) | hashing, collisions, resize and rehash |
| Tree | traversals, BST insert and delete, AVL rotations, LCA, heap (tree and array side by side), trie |
| Graph (draggable nodes and edges) | BFS, DFS, topological sort, Dijkstra, Bellman-Ford, Floyd-Warshall, Kruskal, Prim, Union-Find forest |
| Grid | flood fill, islands, multi-source BFS |
| DP table | state transitions, which cells each cell depends on, tabulation order, rebuilding the answer |
| Bits | bit operations, masks, `>>` vs `>>>` |
| Segment and Fenwick tree | range query and update paths |
| String matching | KMP prefix function, Z-array, rolling hash window |

### Sandboxes (learners experiment, not just watch)

- push and pop a stack
- build, link and unlink list nodes
- insert into and delete from a BST
- add nodes and edges to a graph, then run BFS, DFS or Dijkstra
- insert into a heap and extract from it
- type keys into a hash table and watch collisions
- run a recursive function and watch the frames appear and disappear

### Small interactive checks

These are cheap to build and high-value, in every lesson:
- predict the output
- order the steps
- spot the bug
- fill in the missing line
- "what's the next state?" (on a paused visualiser)
- complexity multiple choice

---

## E. UI/UX plan

### Course cards (`/courses`)

- Title, a one-line description, a progress ring
- "12 of 150 topics" completed
- Current position as a topic name only (no module dots, no stages)
- Continue
- A small stats line (streak, problems solved)

Stages appear only inside the course.

### Course home (`/courses/dsa-java`), a learning dashboard

- **Continue card:** where you are, what's next and why
- **Today:**
  - the daily goal
  - the streak
  - the daily problem
  - revision due (spaced repetition)
- **Progress:** topics mastered, problems by difficulty, accuracy, time spent
- **Strong and weak topics** (from actual attempts), each with a recommended action
- **Weekly challenge**
- **The curriculum map:**
  - parts, then modules, then topics, each with mastery state: not started, learning, practised, mastered, review due
  - expand a topic to see its lessons

### Topic page

- **Left:** sticky outline of the ten steps, with a tick as each is done
- **Main:** one step at a time (no endless page), with Next at the bottom
- **Steps 2 to 5:** the visualiser and the Java code side by side, synced
- **Step 4:** the code opens in the playground with one click

### Coding problems

- **Layout:** statement, examples and constraints on the left; the Java editor on the right
- **Run and Submit:**
  - Run checks the samples and your custom input
  - Submit checks the hidden tests, with a verdict per test
- **Errors shown clearly:**
  - compile errors with line numbers
  - runtime exceptions mapped to likely causes (`ArrayIndexOutOfBounds`, `NullPointer`, `StackOverflow`)
  - time limit exceeded
- **Hints ladder:** concept, then approach, then strategy, then the full solution. Each step is opened deliberately and recorded.
- **Solutions tab** after solving or the last hint: multiple approaches with trade-offs.

### Assessments

- A topic quiz plus coding problems
- Timed mode for interview sets
- Results by concept, with what to revise

### Accessibility and responsiveness

- Visualisers work by keyboard (Space, ←, →)
- Each step is announced to screen readers
- States are marked by shape and label, not colour alone
- With reduced motion, steps change without animation
- Phone layout stacks the visualiser above the code
- The editor is usable from tablet width up

---

## F. Technical architecture

### Content: data, not components

- **Structure:** content is TypeScript data per topic under `content/courses/dsa-java/<module>/<topic>.ts`, extending today's model:
  - Topic, Lesson, Step
  - interactive blocks (`{ t: 'visual', algo: 'merge-sort', input: [...] }`, `{ t: 'quiz', ... }`, `{ t: 'playground', file: ... }`)
  - Problem (statement, I/O format, constraints, examples, starter code, tests, hints, solutions, complexity targets, concept tags)
- **Java files:** every Java snippet and solution is a real `.java` file next to its topic.
- **Checked in the test suite:**
  - every topic matches the schema
  - every Java file compiles with javac 17
  - every reference solution passes all its tests within its time limit
  - every visualiser tracer matches its Java twin

  This is how "technically correct" is enforced instead of hoped for.
- **Extensible:** the system-design course keeps working; other courses can use the same model later.

### Running Java safely: the key decision

The rule: never run student code on the application server.

| Option | Safety | Cost and infrastructure | Fidelity | Notes |
|---|---|---|---|---|
| **1. In the browser: TeaVM's javac compiled to WebAssembly** (OpenJDK javac and TeaVM, Apache-2.0 and GPL+CE) | Runs in the learner's own browser sandbox, like today's Python runner; nothing to attack on our side | Free; static files only | javac is real, but the runtime is TeaVM's class library: the Collections we need are expected to work, while reflection and threads are limited | Must be proven by a spike first (below) |
| 2. CheerpJ (a full JVM in the browser) | Same as 1 | **Commercial licence needed** for a paid product | Highest | Pricing on request |
| 3. Judge0 on a **separate** sandbox server (isolate: namespaces and cgroups) | Strong if run on its own VM | A second server; Judge0's images are x86 (our free VM is ARM); privileged containers; upkeep | A real JDK | The fallback if 1 fails |
| 4. Public execution APIs (Piston, hosted Judge0) | Theirs | Rate limits, terms, sends student code to a third party | Real JDK | Not recommended |

**Recommendation: option 1, after a one-week spike** that proves:
- `ArrayList`, `HashMap`, `ArrayDeque`, `PriorityQueue`, `TreeMap`, `Collections.sort`, `String.format` and `Scanner`/`BufferedReader` on given input
- deep recursion behaves sensibly (`StackOverflowError`)
- exceptions report line numbers
- compile time and download size are acceptable
- an infinite loop is stopped by the worker timeout

If the spike fails, use option 3 on a separate small x86 VM.

Grading runs in the browser too: tests run in the learner's browser, so a determined learner could cheat their own practice. That's acceptable for self-study. Timed assessments that someone else relies on would need option 3 later.

### Data (new tables, Postgres and SQLite)

| Table | Holds |
|---|---|
| `learn_progress` | Per user, course and topic: status, steps done, mastery score, last review, next review |
| `learn_attempts` | Every quiz answer and code submission: item, verdict, tests passed, time, hints used, error type, concept tags (not the code, unless the learner saves it) |
| `learn_skills` | Per user and concept: a rolling, recency-weighted accuracy. This drives weak-topic detection, recommendations and problem difficulty |
| `learn_activity` | Daily goal, active minutes (only while the page is visible and the learner is doing something), streak days, badges earned |

The current kv `courses.progress` stays for the system-design course.

### Mastery and adaptivity

- **A topic is mastered** only when all of these hold:
  - every step is done
  - the topic quiz is at least 80%
  - at least two problems at Easy or above are solved, with at most one full solution revealed
  - the assessment is passed
- **Opening or reading never counts.**
- **Soft prerequisites:** you can open anything, but a topic whose prerequisites are weak shows "Review recursion first" with a link (hard locks frustrate learners and block revision).
- **Adaptive:**
  - a concept's skill score selects the next problem's difficulty
  - repeated errors of one kind (off-by-one, null handling, overflow, base case) are detected from verdicts and error types, and recommend the matching mini-lesson
  - review is due on a spaced schedule (1, 3, 7, 21 days), sooner if accuracy drops
- **AI feedback** on a failed submission (the existing AI gateway: "why did this fail?") is **optional**, a later phase, with a daily limit. The rule-based feedback comes first.

### Frontend components (reusable)

- `VisualPlayer` with renderers; `JavaPlayground`
- `ProblemWorkspace`; `HintLadder`
- `QuizBlock` (all check types)
- `StepOutline`
- `MasteryBadge`; `ProgressRing`
- `CurriculumMap`; `LearnDashboard`

They share the editor from the interview room and the worker and timeout design from `runCode.ts`.

---

## G. Phased roadmap

| Phase | Work | Depends on | Done when |
|---|---|---|---|
| **0. Spike (about 1 week)** | In-browser javac and run (option 1); measure; decide | — | The spike checklist passes, or the fallback is chosen |
| **1. Platform** | Content schema; Java playground; problem runner (samples, hidden tests, verdicts); attempts, progress and skills tables; mastery rules; new course card and course home; topic page with step outline; quiz blocks; the content test suite (javac, tests, schema) | 0 | One complete sample topic (Binary Search) works end to end and its content passes the checks |
| **2. Visual engine** | Player; renderers for array, call stack and recursion tree, linked list, stack and queue, hash table | 1 | Sorts, binary search and recursion visualised; tracers match their Java twins |
| **3. Foundations content** | M0 to M10 written: about 45 topics and about 200 problems | 1, 2 | Every topic passes its checks; reviewed for correctness |
| **4. Engagement and adaptivity** | Dashboard, daily goal, streaks, spaced review, weak topics, recommendations, daily problem, weekly challenge, badges | 1, 3 | Recommendations come from real attempts (tested with scripted learners) |
| **5. Core DS and trees** | M11 to M18 content; tree, heap and trie renderers; sandboxes | 2, 3 | As in phase 3 |
| **6. Graphs, greedy, DP** | M19 to M24; graph, grid and DP-table renderers | 5 | As in phase 3 |
| **7. Advanced and interview** | M25 to M30; segment and Fenwick tree and string-matching renderers; timed assessments | 6 | As in phase 3 |
| 8. Optional | AI feedback on submissions; a server sandbox (option 3) for verified assessments | 7 | — |

**Rough size:** phases 0 to 2 are platform work (a few weeks). Each content phase is mostly writing and verifying lessons and problems, and makes up most of the total effort. A first useful release is the end of phase 4: foundations through divide and conquer, fully interactive and assessed.

---

## H. Testing strategy

- **Content:**
  - every topic validates against the schema
  - every `.java` file compiles
  - every reference solution passes its tests (including edge and large cases) within its limit
  - every problem has at least one brute-force solution that agrees with the optimal one on random inputs (stress test)
- **Visualisers:**
  - tracer vs Java on random inputs (same result, same number of comparisons and swaps where meaningful)
  - snapshot tests of a few steps
  - keyboard controls; reduced motion
- **Code execution:**
  - compile errors
  - runtime exceptions
  - infinite loops (killed at the time limit)
  - huge output (cut off)
  - deep recursion
  - memory blow-ups
  - input handling (`Scanner`, `BufferedReader`)
  - the browser support matrix (Chrome, Edge, Firefox, Safari)
- **Learning progress:**
  - mastery is never granted by opening or reading
  - quiz and problem thresholds
  - spaced review dates
  - weak-topic detection from scripted attempt histories
  - recommendations change when performance changes
- **UI:** the existing page audit extended to the new pages (desktop, laptop, phone; no sideways scroll); an end-to-end journey from the course card through a topic, a problem and the assessment to "mastered".
- **Accessibility:** keyboard-only pass, screen-reader labels, contrast, focus order.

---

## I. Decisions needed before building

1. **Java execution:** approve the spike of in-browser Java (option 1), with Judge0 on a separate VM as the fallback?
2. **The current Python DSA course:** replace it, or keep it as "Interview patterns" until the new course covers the same ground? Its manual ticks don't mean mastery, so I wouldn't migrate that progress.
3. **Prerequisites:** soft (warn and recommend, recommended) or hard locks?
4. **First release scope:** phases 0 to 4 (foundations through divide and conquer), recommended, or something else?
5. **AI feedback on code:** include it later (it uses the AI budget), or rule-based only?

---

## Sources (Java execution research)

- [TeaVM javac (in-browser compiler)](https://github.com/konsoletyper/teavm-javac) · [TeaVM playground](https://teavm.org/playground.html) · [Khan/teavm-javac](https://github.com/Khan/teavm-javac) · [GraalVM javac on WebAssembly](https://graalvm.github.io/graalvm-demos/web-image/javac)
- [CheerpJ licensing](https://cheerpj.com/licensing/) · [CheerpJ 3 licensing](https://labs.leaningtech.com/cheerpj3/licensing)
- [Judge0 CE (hosting overview)](https://www.hostinger.com/applications/judge0-ce) · [Judge0 compilers image](https://hub.docker.com/r/yozuru/judge0-compilers)
- [Piston API docs](https://piston.readthedocs.io/en/latest/api-v2/)
