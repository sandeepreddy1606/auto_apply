/**
 * The lessons of the first two courses, titles only. Their content now lives in
 * the interactive courses (/learn/python-patterns and /learn/system-design,
 * stored in the database), under the same ids. This index stays because data
 * saved before the move still points at them by "<course>/<lesson>": interview
 * debriefs recommend lessons that way, and older study progress records them.
 * Nothing here is lesson content, so it's safe in the browser.
 */

export interface LessonEntry {
  id: string
  title: string
  /** The ids of its LeetCode practice problems. */
  practice?: string[]
  /** Ends with a design exercise. */
  exercise?: true
}

export interface LessonModule {
  id: string
  title: string
  lessons: LessonEntry[]
}

export interface LessonCourse {
  slug: string
  short: string
  /** The interactive course that teaches these lessons now (same ids). */
  learn: string
  modules: LessonModule[]
}

export const LESSON_COURSES: LessonCourse[] = [
  {
    slug: 'dsa',
    short: 'Patterns',
    learn: 'python-patterns',
    modules: [
      { id: 'start', title: 'Start here', lessons: [
        { id: 'big-o', title: 'Big-O in 20 minutes' },
        { id: 'method', title: 'How to solve a problem in an interview' },
      ] },
      { id: 'arrays', title: 'Arrays & hashing', lessons: [
        { id: 'hashing', title: 'Hash maps and sets', practice: ['contains-duplicate', 'valid-anagram', 'two-sum', 'group-anagrams', 'top-k-frequent-elements', 'longest-consecutive-sequence'] },
        { id: 'prefix-sums', title: 'Prefix sums', practice: ['range-sum-query-immutable', 'product-of-array-except-self', 'subarray-sum-equals-k', 'contiguous-array'] },
      ] },
      { id: 'two-pointers', title: 'Two pointers', lessons: [
        { id: 'opposite-ends', title: 'Pointers from both ends', practice: ['valid-palindrome', 'two-sum-ii-input-array-is-sorted', '3sum', 'container-with-most-water', 'trapping-rain-water'] },
        { id: 'same-direction', title: 'Read and write pointers', practice: ['remove-duplicates-from-sorted-array', 'move-zeroes', 'sort-colors'] },
      ] },
      { id: 'sliding-window', title: 'Sliding window', lessons: [
        { id: 'variable-window', title: 'Variable-size window', practice: ['best-time-to-buy-and-sell-stock', 'longest-substring-without-repeating-characters', 'longest-repeating-character-replacement', 'minimum-window-substring'] },
        { id: 'fixed-window', title: 'Fixed-size window and monotonic deque', practice: ['maximum-average-subarray-i', 'permutation-in-string', 'sliding-window-maximum'] },
      ] },
      { id: 'stack', title: 'Stacks', lessons: [
        { id: 'stack-basics', title: 'Stack fundamentals', practice: ['valid-parentheses', 'min-stack', 'evaluate-reverse-polish-notation', 'generate-parentheses'] },
        { id: 'monotonic-stack', title: 'Monotonic stack', practice: ['next-greater-element-i', 'daily-temperatures', 'car-fleet', 'largest-rectangle-in-histogram'] },
      ] },
      { id: 'binary-search', title: 'Binary search', lessons: [
        { id: 'bs-boundaries', title: 'Binary search without off-by-one bugs', practice: ['binary-search', 'search-insert-position', 'find-first-and-last-position-of-element-in-sorted-array', 'search-a-2d-matrix'] },
        { id: 'bs-rotated', title: 'Rotated sorted arrays', practice: ['find-minimum-in-rotated-sorted-array', 'search-in-rotated-sorted-array'] },
        { id: 'bs-answer', title: 'Binary search on the answer', practice: ['koko-eating-bananas', 'capacity-to-ship-packages-within-d-days', 'median-of-two-sorted-arrays'] },
      ] },
      { id: 'linked-lists', title: 'Linked lists', lessons: [
        { id: 'll-pointers', title: 'Pointer manipulation', practice: ['reverse-linked-list', 'merge-two-sorted-lists', 'remove-nth-node-from-end-of-list', 'reorder-list'] },
        { id: 'll-fast-slow', title: 'Fast and slow pointers, and LRU cache', practice: ['middle-of-the-linked-list', 'linked-list-cycle', 'linked-list-cycle-ii', 'lru-cache', 'merge-k-sorted-lists'] },
      ] },
      { id: 'trees', title: 'Trees', lessons: [
        { id: 'tree-dfs', title: 'Depth-first search and recursion', practice: ['maximum-depth-of-binary-tree', 'invert-binary-tree', 'same-tree', 'diameter-of-binary-tree', 'balanced-binary-tree', 'subtree-of-another-tree', 'binary-tree-maximum-path-sum'] },
        { id: 'tree-bfs', title: 'Breadth-first search by level', practice: ['binary-tree-level-order-traversal', 'binary-tree-right-side-view', 'count-good-nodes-in-binary-tree'] },
        { id: 'bst', title: 'Binary search trees', practice: ['lowest-common-ancestor-of-a-binary-search-tree', 'validate-binary-search-tree', 'kth-smallest-element-in-a-bst', 'construct-binary-tree-from-preorder-and-inorder-traversal', 'serialize-and-deserialize-binary-tree'] },
      ] },
      { id: 'tries-heaps', title: 'Tries and heaps', lessons: [
        { id: 'tries', title: 'Tries (prefix trees)', practice: ['implement-trie-prefix-tree', 'design-add-and-search-words-data-structure', 'word-search-ii'] },
        { id: 'heaps', title: 'Heaps: top-k and two heaps', practice: ['last-stone-weight', 'kth-largest-element-in-an-array', 'k-closest-points-to-origin', 'task-scheduler', 'find-median-from-data-stream', 'ipo'] },
      ] },
      { id: 'backtracking', title: 'Backtracking', lessons: [
        { id: 'bt-template', title: 'Subsets, permutations, combinations', practice: ['subsets', 'combination-sum', 'permutations', 'subsets-ii', 'combination-sum-ii'] },
        { id: 'bt-search', title: 'Search with constraints', practice: ['letter-combinations-of-a-phone-number', 'word-search', 'palindrome-partitioning', 'n-queens'] },
      ] },
      { id: 'graphs', title: 'Graphs', lessons: [
        { id: 'graph-traversal', title: 'BFS and DFS on grids and graphs', practice: ['number-of-islands', 'max-area-of-island', 'clone-graph', 'rotting-oranges', 'pacific-atlantic-water-flow', 'surrounded-regions'] },
        { id: 'topo-sort', title: 'Topological sort', practice: ['course-schedule', 'course-schedule-ii', 'find-eventual-safe-states'] },
        { id: 'union-find', title: 'Union-Find (disjoint sets)', practice: ['number-of-provinces', 'redundant-connection', 'accounts-merge'] },
        { id: 'shortest-paths', title: 'Weighted shortest paths and spanning trees', practice: ['network-delay-time', 'path-with-minimum-effort', 'cheapest-flights-within-k-stops', 'min-cost-to-connect-all-points'] },
      ] },
      { id: 'dp', title: 'Dynamic programming', lessons: [
        { id: 'dp-method', title: 'The DP method, and 1-D problems', practice: ['climbing-stairs', 'house-robber', 'house-robber-ii', 'decode-ways', 'coin-change', 'word-break', 'longest-increasing-subsequence'] },
        { id: 'dp-2d', title: '2-D DP: grids, strings, knapsack', practice: ['unique-paths', 'longest-common-subsequence', 'partition-equal-subset-sum', 'target-sum', 'best-time-to-buy-and-sell-stock-with-cooldown', 'edit-distance'] },
      ] },
      { id: 'greedy-intervals', title: 'Greedy and intervals', lessons: [
        { id: 'greedy', title: 'Greedy choices', practice: ['maximum-subarray', 'jump-game', 'jump-game-ii', 'gas-station', 'hand-of-straights'] },
        { id: 'intervals', title: 'Intervals', practice: ['merge-intervals', 'insert-interval', 'non-overlapping-intervals', 'minimum-number-of-arrows-to-burst-balloons'] },
      ] },
      { id: 'bits-math', title: 'Bits and math', lessons: [
        { id: 'bits', title: 'Bit manipulation essentials', practice: ['single-number', 'number-of-1-bits', 'counting-bits', 'missing-number', 'reverse-bits', 'powx-n'] },
      ] },
    ],
  },
  {
    slug: 'system-design',
    short: 'System design',
    learn: 'system-design',
    modules: [
      { id: 'start', title: 'Start here', lessons: [
        { id: 'framework', title: 'The interview framework' },
        { id: 'estimation', title: 'Back-of-the-envelope estimation' },
      ] },
      { id: 'foundations', title: 'Foundations', lessons: [
        { id: 'networking-apis', title: 'Networking and API styles' },
        { id: 'scaling-lb', title: 'Scaling out and load balancing' },
      ] },
      { id: 'data', title: 'Data', lessons: [
        { id: 'databases', title: 'SQL, NoSQL and indexes' },
        { id: 'replication-sharding', title: 'Replication and sharding' },
        { id: 'consistency', title: 'CAP, consistency and transactions' },
      ] },
      { id: 'caching-async', title: 'Caching and messaging', lessons: [
        { id: 'caching', title: 'Caching and CDNs' },
        { id: 'queues-streams', title: 'Queues, streams and async work' },
      ] },
      { id: 'reliability', title: 'Reliability', lessons: [
        { id: 'rate-limiting', title: 'Rate limiting algorithms' },
        { id: 'resilience', title: 'Failures, retries and observability' },
      ] },
      { id: 'cases-1', title: 'Case studies: core services', lessons: [
        { id: 'url-shortener', title: 'Design a URL shortener', exercise: true },
        { id: 'rate-limiter', title: 'Design a distributed rate limiter', exercise: true },
        { id: 'notifications', title: 'Design a notification system', exercise: true },
      ] },
      { id: 'cases-2', title: 'Case studies: social and real-time', lessons: [
        { id: 'news-feed', title: 'Design a news feed', exercise: true },
        { id: 'chat', title: 'Design a chat service', exercise: true },
        { id: 'typeahead', title: 'Design search autocomplete', exercise: true },
      ] },
      { id: 'cases-3', title: 'Case studies: location and media', lessons: [
        { id: 'ride-matching', title: 'Design ride matching (nearby drivers)', exercise: true },
        { id: 'video', title: 'Design video upload and streaming', exercise: true },
      ] },
      { id: 'playbook', title: 'Interview playbook', lessons: [
        { id: 'playbook', title: 'Before and during the interview' },
      ] },
    ],
  },
]
