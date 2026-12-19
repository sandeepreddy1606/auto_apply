import type { Topic } from '@/lib/learn/types'

export const binarySearch: Topic = {
  id: 'binary-search',
  title: 'Binary search',
  summary: 'Find a value in a sorted array in about 20 steps instead of a million, and the one loop invariant that keeps it bug-free.',
  tagline: 'Halve it, then halve it again',
  // log2(1,000,000) ≈ 19.9, so 20 halvings always reach one item.
  hook: { big: '20 checks', small: 'are enough for a million sorted items.' },
  terms: [
    { term: 'Search space', def: 'The part of the array where the answer can still be: indices lo to hi.' },
    { term: 'mid', def: 'The middle index you check each step: lo + (hi − lo) / 2.' },
    { term: 'O(log n)', def: 'The steps grow by one each time the array doubles in size.' },
    { term: 'Loop invariant', def: 'Something true before every pass of the loop: if the target is here, it’s inside [lo, hi].' },
    { term: 'Lower bound', def: 'The first index whose value is ≥ the target: where it is, or where it would go.' },
  ],
  minutes: 75,
  difficulty: 'easy',
  prerequisites: ['arrays-basics', 'linear-search', 'big-o'],
  objectives: [
    'Explain why a sorted array lets you discard half of the remaining values with one comparison',
    'Write binary search in Java from memory, with correct bounds and no infinite loop',
    'State and use the loop invariant: if the target is present, it lies inside [lo, hi]',
    'Find the first position where a condition becomes true (lower bound), and use it for "insert position" and "first and last occurrence"',
    'Explain why binary search is O(log n) time and O(1) space',
  ],
  concepts: ['binary-search', 'loop-invariant', 'lower-bound', 'off-by-one'],
  steps: {
    understand: [
      { t: 'p', text: 'Think of finding a word in a printed dictionary. You don’t read from page one: you open the middle, see that “lantern” comes after “karma”, and ignore the whole first half. Then you open the middle of what’s left, and again. Each look throws away half of the pages that could still contain the word.' },
      { t: 'p', text: 'Binary search does exactly this on a sorted array. Compare the target with the middle element. If they’re equal, you’re done. If the target is bigger, it can only be to the right of the middle (everything on the left is smaller). If it’s smaller, it can only be to the left.' },
      { t: 'halving', viz: 'binary-search', input: { array: [2, 5, 8, 12, 16, 23, 38, 45, 56, 72, 91], target: 38 }, caption: 'Looking for 38. Each check throws away about half of what’s left.' },
      { t: 'tip', tone: 'key', title: 'The one requirement', text: 'The array must be sorted (or, more generally, every element on the left must “fail” a test that every element on the right “passes”). Without that order, looking at the middle tells you nothing about the halves.' },
      {
        t: 'table',
        caption: 'How many looks it takes, at most',
        head: ['Array size n', 'Linear search', 'Binary search'],
        rows: [['16', '16', '5'], ['1,000', '1,000', '10'], ['1,000,000', '1,000,000', '20'], ['1,000,000,000', '1,000,000,000', '30']],
      },
    ],
    visual: [
      { t: 'p', text: 'Watch the search space [lo, hi] shrink. Grey cells have been ruled out. Change the array or the target and step through it.' },
      { t: 'viz', viz: 'binary-search', input: { array: [3, 8, 12, 17, 23, 31, 40, 46, 52, 67, 74, 88], target: 46 }, caption: 'Each comparison halves the cells that can still hold the target.' },
    ],
    logic: [
      { t: 'p', text: 'Keep two indices: lo (the leftmost index that might still hold the target) and hi (the rightmost). At the start that’s the whole array: lo = 0, hi = n − 1.' },
      {
        t: 'list',
        ordered: true,
        title: 'One step',
        items: [
          'While lo ≤ hi, there is at least one candidate left.',
          'Look at mid = lo + (hi − lo) / 2, the middle candidate.',
          'If a[mid] == target, return mid.',
          'If a[mid] < target, the target can only be to the right: set lo = mid + 1.',
          'If a[mid] > target, the target can only be to the left: set hi = mid − 1.',
          'If the loop ends (lo > hi), no candidates remain: the target isn’t there. Return −1.',
        ],
      },
      { t: 'tip', tone: 'key', title: 'The invariant', text: 'Before every iteration: if the target is in the array, its index is between lo and hi. Each branch keeps this true (we only discard indices that can’t hold the target), and the range shrinks by at least one every time (mid itself is always discarded). So the loop ends, and when it ends with an empty range the target can’t be there.' },
      { t: 'tip', tone: 'warn', title: 'Why lo + (hi − lo) / 2', text: 'In Java, (lo + hi) / 2 can overflow when lo + hi is larger than Integer.MAX_VALUE (2,147,483,647), giving a negative mid. lo + (hi − lo) / 2 never does. (An alternative is (lo + hi) >>> 1, which treats the sum as unsigned.)' },
    ],
    java: [
      {
        t: 'java',
        title: 'Binary search: returns the index of target, or -1',
        code: String.raw`public class Main {
    // Search a sorted array for target. Returns its index, or -1 if absent.
    static int binarySearch(int[] a, int target) {
        int lo = 0, hi = a.length - 1;          // the whole array is a candidate
        while (lo <= hi) {                       // at least one candidate left
            int mid = lo + (hi - lo) / 2;        // middle, without overflow
            if (a[mid] == target) {
                return mid;                      // found it
            } else if (a[mid] < target) {
                lo = mid + 1;                    // target can only be to the right
            } else {
                hi = mid - 1;                    // target can only be to the left
            }
        }
        return -1;                               // no candidates left: absent
    }

    public static void main(String[] args) {
        int[] a = {3, 8, 12, 17, 23, 31, 40, 46, 52, 67, 74, 88};
        System.out.println(binarySearch(a, 46));   // 7
        System.out.println(binarySearch(a, 3));    // 0
        System.out.println(binarySearch(a, 88));   // 11
        System.out.println(binarySearch(a, 50));   // -1
    }
}`,
        expect: '7\n0\n11\n-1',
        runnable: true,
      },
      { t: 'p', text: 'Run it, then change a target and run it again. Try an empty array: lo = 0, hi = −1, so the loop never runs and the answer is −1, which is right.' },
      { t: 'h', text: 'The lower-bound version' },
      { t: 'p', text: 'Many problems don’t ask “is it there?” but “where is the first element that is ≥ target?” (where you’d insert it, or where a run of equal values starts). This version keeps a half-open range [lo, hi) and never returns early.' },
      {
        t: 'java',
        title: 'Lower bound: the first index i with a[i] >= target (a.length if none)',
        code: String.raw`public class Main {
    static int lowerBound(int[] a, int target) {
        int lo = 0, hi = a.length;               // answer is in [lo, hi]; hi = length means "none"
        while (lo < hi) {                        // more than one place it could be
            int mid = lo + (hi - lo) / 2;
            if (a[mid] >= target) {
                hi = mid;                        // mid could be the answer: keep it
            } else {
                lo = mid + 1;                    // mid is too small: the answer is to the right
            }
        }
        return lo;                               // lo == hi: the answer
    }

    public static void main(String[] args) {
        int[] a = {2, 4, 4, 4, 7, 9};
        System.out.println(lowerBound(a, 4));    // 1  (first 4)
        System.out.println(lowerBound(a, 5));    // 4  (where 5 would go)
        System.out.println(lowerBound(a, 1));    // 0
        System.out.println(lowerBound(a, 10));   // 6  (past the end)
    }
}`,
        expect: '1\n4\n0\n6',
        runnable: true,
      },
      { t: 'tip', tone: 'tip', title: 'In the library', text: 'Arrays.binarySearch(a, key) returns the index if found; if not, it returns −(insertionPoint) − 1, a negative number that still tells you where the key would go. If there are duplicates, it returns any one of them, not necessarily the first.' },
    ],
    dryrun: [
      { t: 'p', text: 'Search for 46 in a = [3, 8, 12, 17, 23, 31, 40, 46, 52, 67, 74, 88] (12 elements).' },
      {
        t: 'trace',
        head: ['Step', 'lo', 'hi', 'mid', 'a[mid]', 'Decision'],
        rows: [
          ['1', '0', '11', '5', '31', '31 < 46 → lo = 6'],
          ['2', '6', '11', '8', '52', '52 > 46 → hi = 7'],
          ['3', '6', '7', '6', '40', '40 < 46 → lo = 7'],
          ['4', '7', '7', '7', '46', 'equal → return 7'],
        ],
      },
      { t: 'p', text: 'Four comparisons for 12 elements. Now search for 50: after step 3, lo = 7, hi = 7, mid = 7, a[7] = 46 < 50 → lo = 8. Now lo (8) > hi (7): the loop ends, return −1.' },
      { t: 'quiz', item: { id: 'bs-dry-1', kind: 'output', prompt: 'How many times does the loop body run when searching for 3 in the same array?', code: '', answer: '3', why: 'mid = 5 (31 > 3 → hi = 4), mid = 2 (12 > 3 → hi = 1), mid = 0 (3 == 3 → found). Three iterations.', concept: 'binary-search' } },
    ],
    complexity: [
      { t: 'p', text: 'Every iteration either returns or removes at least half of the remaining candidates. Starting from n candidates, after k iterations at most n / 2ᵏ remain. The loop must stop once that reaches 1, so k ≤ log₂ n + 1.' },
      {
        t: 'table',
        head: ['Case', 'Time', 'Why'],
        rows: [
          ['Best', 'O(1)', 'the first middle is the target'],
          ['Average', 'O(log n)', 'about log₂ n − 1 comparisons'],
          ['Worst', 'O(log n)', 'absent, or found on the last step: ⌊log₂ n⌋ + 1 iterations'],
        ],
      },
      { t: 'p', text: 'Space is O(1): only lo, hi and mid. A recursive version uses O(log n) space for its call stack, which is why the loop is usually preferred.' },
      { t: 'tip', tone: 'warn', title: 'The cost you can’t avoid', text: 'Binary search needs sorted data. Sorting first costs O(n log n). That’s worth it when you search many times; for a single search in unsorted data, a linear scan (O(n)) is cheaper.' },
    ],
    practise: [
      { t: 'quiz', item: { id: 'bs-p-1', kind: 'choice', prompt: 'lo = 4 and hi = 9. What is mid?', options: ['6', '6.5', '7', '13'], answer: 0, why: 'mid = 4 + (9 − 4) / 2 = 4 + 2 = 6. Integer division drops the .5.', concept: 'binary-search' } },
      { t: 'quiz', item: { id: 'bs-p-2', kind: 'choice', prompt: 'The array is [1, 3, 5, 7, 9] and a[mid] < target. Which update is correct?', options: ['lo = mid', 'lo = mid + 1', 'hi = mid - 1', 'hi = mid'], answer: 1, why: 'a[mid] is too small, so mid can’t be the answer either. Using lo = mid can loop forever when lo and hi are next to each other.', concept: 'off-by-one' } },
      { t: 'quiz', item: { id: 'bs-p-3', kind: 'choice', prompt: 'Which array can you NOT binary search for 7 directly?', options: ['[1, 4, 7, 9]', '[9, 7, 4, 1] (with the comparisons reversed)', '[4, 9, 1, 7]', '[7]'], answer: 2, why: '[4, 9, 1, 7] isn’t sorted, so looking at the middle tells you nothing about which half to keep. A descending array works if you flip the comparisons.', concept: 'binary-search' } },
      { t: 'quiz', item: { id: 'bs-p-4', kind: 'order', prompt: 'Put the loop body of lower bound in order.', items: ['int mid = lo + (hi - lo) / 2;', 'if (a[mid] >= target) {', '    hi = mid;', '} else {', '    lo = mid + 1;', '}'], why: 'Compute mid, then keep mid when it could be the answer (hi = mid) or skip past it when it’s too small (lo = mid + 1).', concept: 'lower-bound' } },
    ],
  },
  mistakes: [
    'Using lo < hi with hi = n − 1 in the “find” version: the last remaining candidate is never checked.',
    'Writing lo = mid instead of lo = mid + 1: when hi = lo + 1, mid = lo and the range never shrinks (an infinite loop).',
    'Computing mid as (lo + hi) / 2 with large indices: the sum can overflow int.',
    'Binary searching an unsorted array, or sorting it inside the search (O(n log n) every call).',
    'Assuming Arrays.binarySearch finds the first of several equal values. It finds any of them.',
    'Returning lo from the “find” version as the insertion point without checking a[lo] == target.',
  ],
  interview: [
    { q: 'Why is binary search O(log n)?', a: 'Each comparison discards at least half of the remaining candidates, so after k steps at most n/2ᵏ remain. That reaches 1 after about log₂ n steps.' },
    { q: 'How would you find the first and last position of a value that appears many times?', a: 'Two lower-bound searches: the first index with a[i] ≥ x, and the first index with a[i] ≥ x + 1 (minus one). If the first is past the end or a[first] ≠ x, the value is absent. O(log n).' },
    { q: 'What is “binary search on the answer”?', a: 'When the answer is a number and a check “is x enough?” is false then true as x grows (monotonic), binary search over x for the smallest one that passes, calling the check O(log range) times.' },
    { q: 'Iterative or recursive?', a: 'Iterative: same time, O(1) space instead of O(log n) for the call stack, and no risk of deep recursion.' },
  ],
  problems: [
    {
      id: 'bs-find',
      title: 'Find a number in a sorted list',
      difficulty: 'beginner',
      concepts: ['binary-search'],
      statement: [
        { t: 'p', text: 'You’re given an array nums of distinct integers sorted in increasing order, and an integer target. Return the index of target in nums, or −1 if it isn’t there.' },
        { t: 'p', text: 'Your solution must run in O(log n) time.' },
      ],
      constraints: ['0 ≤ nums.length ≤ 10⁴', '−10⁴ < nums[i], target < 10⁴', 'All values in nums are distinct and sorted in increasing order.'],
      method: { name: 'search', params: [{ name: 'nums', type: 'int[]' }, { name: 'target', type: 'int' }], returns: 'int' },
      starter: String.raw`class Solution {
    public int search(int[] nums, int target) {
        // Your code here
        return -1;
    }
}`,
      tests: [
        { args: [[-1, 0, 3, 5, 9, 12], 9], expect: 4, sample: true },
        { args: [[-1, 0, 3, 5, 9, 12], 2], expect: -1, sample: true },
        { args: [[5], 5], expect: 0, note: 'one element, present' },
        { args: [[5], -5], expect: -1, note: 'one element, absent' },
        { args: [[], 7], expect: -1, note: 'empty array' },
        { args: [[1, 3], 1], expect: 0 },
        { args: [[1, 3], 3], expect: 1 },
        { args: [[1, 3, 5, 7, 9, 11, 13], 13], expect: 6, note: 'last element' },
        { args: [[1, 3, 5, 7, 9, 11, 13], 0], expect: -1, note: 'smaller than everything' },
        { args: [[1, 3, 5, 7, 9, 11, 13], 14], expect: -1, note: 'larger than everything' },
      ],
      hints: [
        'The array is sorted: one comparison with a middle element tells you which half can’t contain the target.',
        'Keep a range [lo, hi] of indices that might still hold the target. Look at the middle; move lo or hi past it.',
        'Loop while lo ≤ hi. mid = lo + (hi − lo) / 2. If nums[mid] < target, lo = mid + 1; if greater, hi = mid − 1; if equal, return mid. After the loop, return −1.',
      ],
      approaches: [
        {
          title: 'Linear scan',
          idea: 'Check every element. Correct, but ignores the sorted order.',
          code: String.raw`class Solution {
    public int search(int[] nums, int target) {
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] == target) return i;
        }
        return -1;
    }
}`,
          time: 'O(n)',
          space: 'O(1)',
          tradeoff: 'Fine for tiny arrays; doesn’t meet the O(log n) requirement.',
        },
        {
          title: 'Binary search',
          idea: 'Halve the range of candidates each step.',
          code: String.raw`class Solution {
    public int search(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return -1;
    }
}`,
          time: 'O(log n)',
          space: 'O(1)',
        },
      ],
      expected: { time: 'O(log n)', space: 'O(1)' },
    },
    {
      id: 'bs-insert',
      title: 'Where would it go?',
      difficulty: 'easy',
      concepts: ['lower-bound', 'binary-search'],
      statement: [
        { t: 'p', text: 'Given a sorted array of distinct integers nums and a target, return the index of target if it’s present. If not, return the index where it would be inserted to keep the array sorted.' },
      ],
      constraints: ['1 ≤ nums.length ≤ 10⁴', '−10⁴ ≤ nums[i], target ≤ 10⁴', 'nums is sorted in increasing order with distinct values.'],
      method: { name: 'searchInsert', params: [{ name: 'nums', type: 'int[]' }, { name: 'target', type: 'int' }], returns: 'int' },
      starter: String.raw`class Solution {
    public int searchInsert(int[] nums, int target) {
        // Your code here
        return 0;
    }
}`,
      tests: [
        { args: [[1, 3, 5, 6], 5], expect: 2, sample: true },
        { args: [[1, 3, 5, 6], 2], expect: 1, sample: true },
        { args: [[1, 3, 5, 6], 7], expect: 4, sample: true, note: 'after the end' },
        { args: [[1, 3, 5, 6], 0], expect: 0, note: 'before the start' },
        { args: [[1], 1], expect: 0 },
        { args: [[1], 2], expect: 1 },
        { args: [[2, 4, 6, 8, 10, 12], 9], expect: 4 },
        { args: [[-10, -3, 0, 9], -4], expect: 1 },
      ],
      hints: [
        'Both answers are the same thing: the first index whose value is ≥ target.',
        'Use the lower-bound template with a half-open range [lo, hi) where hi starts at nums.length (meaning “after the end”).',
        'While lo < hi: mid = lo + (hi − lo) / 2; if nums[mid] ≥ target, hi = mid, else lo = mid + 1. Return lo.',
      ],
      approaches: [
        {
          title: 'Lower bound',
          idea: 'The answer is the first index i with nums[i] ≥ target, or n if there is none.',
          code: String.raw`class Solution {
    public int searchInsert(int[] nums, int target) {
        int lo = 0, hi = nums.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] >= target) hi = mid;
            else lo = mid + 1;
        }
        return lo;
    }
}`,
          time: 'O(log n)',
          space: 'O(1)',
        },
      ],
      expected: { time: 'O(log n)', space: 'O(1)' },
    },
    {
      id: 'bs-range',
      title: 'First and last copy',
      difficulty: 'medium',
      concepts: ['lower-bound', 'binary-search', 'off-by-one'],
      statement: [
        { t: 'p', text: 'nums is sorted in non-decreasing order and may contain duplicates. Return the first and last index where target appears, as [first, last]. If target isn’t present, return [−1, −1].' },
        { t: 'p', text: 'Aim for O(log n) time.' },
      ],
      constraints: ['0 ≤ nums.length ≤ 10⁵', '−10⁹ ≤ nums[i], target ≤ 10⁹', 'nums is sorted in non-decreasing order.'],
      method: { name: 'searchRange', params: [{ name: 'nums', type: 'int[]' }, { name: 'target', type: 'int' }], returns: 'int[]' },
      starter: String.raw`class Solution {
    public int[] searchRange(int[] nums, int target) {
        // Your code here
        return new int[]{-1, -1};
    }
}`,
      tests: [
        { args: [[5, 7, 7, 8, 8, 10], 8], expect: [3, 4], sample: true },
        { args: [[5, 7, 7, 8, 8, 10], 6], expect: [-1, -1], sample: true },
        { args: [[], 0], expect: [-1, -1], sample: true, note: 'empty array' },
        { args: [[2, 2, 2, 2], 2], expect: [0, 3], note: 'every element matches' },
        { args: [[1], 1], expect: [0, 0] },
        { args: [[1, 2, 3], 3], expect: [2, 2], note: 'at the very end' },
        { args: [[1, 2, 3], 4], expect: [-1, -1], note: 'larger than everything' },
        { args: [[1, 1, 2, 2, 2, 3], 1], expect: [0, 1] },
        { args: [[-1000000000, 0, 1000000000, 1000000000], 1000000000], expect: [2, 3], note: 'values near the int limits' },
      ],
      hints: [
        'The run of target values starts at the first index ≥ target and ends just before the first index ≥ target + 1.',
        'Write lower bound once and call it twice: first = lowerBound(target), end = lowerBound(target + 1).',
        'If first == n or nums[first] != target, return [−1, −1]. Otherwise return [first, end − 1]. Use long for target + 1 if values can reach Integer.MAX_VALUE (here they can’t: target ≤ 10⁹).',
      ],
      approaches: [
        {
          title: 'Find one, then walk outwards',
          idea: 'Binary search for any copy, then move left and right while the value matches.',
          code: String.raw`class Solution {
    public int[] searchRange(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1, at = -1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) { at = mid; break; }
            if (nums[mid] < target) lo = mid + 1; else hi = mid - 1;
        }
        if (at < 0) return new int[]{-1, -1};
        int l = at, r = at;
        while (l > 0 && nums[l - 1] == target) l--;
        while (r < nums.length - 1 && nums[r + 1] == target) r++;
        return new int[]{l, r};
    }
}`,
          time: 'O(log n + k), O(n) in the worst case when all values are equal',
          space: 'O(1)',
          tradeoff: 'Simple, but degrades to linear time when there are many copies.',
        },
        {
          title: 'Two lower bounds',
          idea: 'first = lowerBound(target); end = lowerBound(target + 1).',
          code: String.raw`class Solution {
    private int lowerBound(int[] a, long x) {
        int lo = 0, hi = a.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] >= x) hi = mid; else lo = mid + 1;
        }
        return lo;
    }

    public int[] searchRange(int[] nums, int target) {
        int first = lowerBound(nums, target);
        if (first == nums.length || nums[first] != target) return new int[]{-1, -1};
        int end = lowerBound(nums, (long) target + 1);
        return new int[]{first, end - 1};
    }
}`,
          time: 'O(log n)',
          space: 'O(1)',
          tradeoff: 'Always logarithmic, and one template does both ends.',
        },
      ],
      expected: { time: 'O(log n)', space: 'O(1)' },
    },
    {
      id: 'bs-sqrt',
      title: 'Whole-number square root',
      difficulty: 'medium',
      concepts: ['binary-search', 'binary-search-answer', 'overflow'],
      statement: [
        { t: 'p', text: 'Given a non-negative integer x, return the largest integer r such that r × r ≤ x (the square root rounded down). Don’t use Math.sqrt or Math.pow.' },
      ],
      constraints: ['0 ≤ x ≤ 2³¹ − 1'],
      method: { name: 'mySqrt', params: [{ name: 'x', type: 'int' }], returns: 'int' },
      starter: String.raw`class Solution {
    public int mySqrt(int x) {
        // Your code here
        return 0;
    }
}`,
      tests: [
        { args: [4], expect: 2, sample: true },
        { args: [8], expect: 2, sample: true },
        { args: [0], expect: 0 },
        { args: [1], expect: 1 },
        { args: [2], expect: 1 },
        { args: [15], expect: 3 },
        { args: [16], expect: 4 },
        { args: [2147395599], expect: 46339, note: 'just below 46340²' },
        { args: [2147483647], expect: 46340, note: 'the largest int: mid * mid overflows int' },
      ],
      hints: [
        'As r grows, r × r ≤ x is true, true, …, true, false, false. You want the last true.',
        'Binary search r between 0 and x. If mid × mid ≤ x, mid is a candidate and the answer is mid or bigger; otherwise it’s smaller.',
        'mid × mid overflows int when mid is above 46340: compute it as a long. Search for the last r with (long) r * r ≤ x.',
      ],
      approaches: [
        {
          title: 'Binary search on the answer',
          idea: 'Find the largest r in [0, x] with r² ≤ x.',
          code: String.raw`class Solution {
    public int mySqrt(int x) {
        long lo = 0, hi = x, ans = 0;
        while (lo <= hi) {
            long mid = lo + (hi - lo) / 2;
            if (mid * mid <= x) {
                ans = mid;        // mid works; try bigger
                lo = mid + 1;
            } else {
                hi = mid - 1;     // too big
            }
        }
        return (int) ans;
    }
}`,
          time: 'O(log x)',
          space: 'O(1)',
        },
        {
          title: 'Counting up',
          idea: 'Try r = 1, 2, 3, … until r² exceeds x.',
          code: String.raw`class Solution {
    public int mySqrt(int x) {
        long r = 0;
        while ((r + 1) * (r + 1) <= x) r++;
        return (int) r;
    }
}`,
          time: 'O(√x)',
          space: 'O(1)',
          tradeoff: 'About 46,000 steps at most here, so it passes, but binary search needs about 31.',
        },
      ],
      expected: { time: 'O(log x)', space: 'O(1)' },
    },
    {
      id: 'bs-capacity',
      title: 'Smallest truck that finishes on time',
      difficulty: 'hard',
      concepts: ['binary-search-answer', 'greedy-check'],
      statement: [
        { t: 'p', text: 'Parcels must be shipped in the given order. weights[i] is the weight of the i-th parcel. Each day, the truck is loaded with parcels in order until adding the next one would exceed the truck’s capacity; then it leaves. Return the smallest whole-number capacity that ships every parcel within days days.' },
      ],
      constraints: ['1 ≤ days ≤ weights.length ≤ 5 × 10⁴', '1 ≤ weights[i] ≤ 500'],
      method: { name: 'shipWithinDays', params: [{ name: 'weights', type: 'int[]' }, { name: 'days', type: 'int' }], returns: 'int' },
      starter: String.raw`class Solution {
    public int shipWithinDays(int[] weights, int days) {
        // Your code here
        return 0;
    }
}`,
      tests: [
        { args: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5], expect: 15, sample: true },
        { args: [[3, 2, 2, 4, 1, 4], 3], expect: 6, sample: true },
        { args: [[1, 2, 3, 1, 1], 4], expect: 3, sample: true },
        { args: [[10], 1], expect: 10, note: 'one parcel' },
        { args: [[5, 5, 5, 5], 4], expect: 5, note: 'one parcel a day: the heaviest decides' },
        { args: [[5, 5, 5, 5], 1], expect: 20, note: 'one day: the total decides' },
        { args: [[1, 1, 1, 1, 1, 1, 1, 1, 1, 500], 2], expect: 500 },
        { args: [[7, 2, 5, 10, 8], 2], expect: 18 },
      ],
      hints: [
        'If a capacity works, any bigger capacity also works. If it fails, any smaller one fails. That “fails, fails, works, works” shape is what binary search needs.',
        'The answer is at least the heaviest parcel (or it never fits) and at most the total weight (everything in one day). For a given capacity, simulate the days greedily to see if it fits.',
        'Binary search capacity in [max, sum] for the first one where daysNeeded(capacity) ≤ days. daysNeeded loads parcels in order and starts a new day when the next one would overflow.',
      ],
      approaches: [
        {
          title: 'Try every capacity',
          idea: 'From the heaviest parcel up to the total, return the first capacity that fits.',
          code: String.raw`class Solution {
    private int daysNeeded(int[] w, int cap) {
        int d = 1, load = 0;
        for (int x : w) {
            if (load + x > cap) { d++; load = 0; }
            load += x;
        }
        return d;
    }

    public int shipWithinDays(int[] weights, int days) {
        int max = 0, sum = 0;
        for (int x : weights) { max = Math.max(max, x); sum += x; }
        for (int cap = max; cap <= sum; cap++) {
            if (daysNeeded(weights, cap) <= days) return cap;
        }
        return sum;
    }
}`,
          time: 'O(n × (sum − max))',
          space: 'O(1)',
          tradeoff: 'Correct, but with 5 × 10⁴ parcels the range can be millions wide.',
        },
        {
          title: 'Binary search on the capacity',
          idea: 'The check is monotonic, so search [max, sum] for the first capacity that fits.',
          code: String.raw`class Solution {
    private int daysNeeded(int[] w, int cap) {
        int d = 1, load = 0;
        for (int x : w) {
            if (load + x > cap) { d++; load = 0; }
            load += x;
        }
        return d;
    }

    public int shipWithinDays(int[] weights, int days) {
        int lo = 0, hi = 0;
        for (int x : weights) { lo = Math.max(lo, x); hi += x; }
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (daysNeeded(weights, mid) <= days) hi = mid;   // fits: try smaller
            else lo = mid + 1;                                // too small
        }
        return lo;
    }
}`,
          time: 'O(n log(sum))',
          space: 'O(1)',
        },
      ],
      expected: { time: 'O(n log(sum of weights))', space: 'O(1)' },
    },
  ],
  assessment: {
    quiz: [
      { id: 'bs-a-1', kind: 'choice', prompt: 'At most how many comparisons does binary search need on 1,000,000 sorted values?', options: ['10', '20', '1,000', '500,000'], answer: 1, why: '2²⁰ ≈ 1,048,576, so about 20 halvings reach one element.', concept: 'binary-search' },
      { id: 'bs-a-2', kind: 'choice', prompt: 'What does this print?', code: 'int[] a = {1, 3, 5, 7};\nint lo = 0, hi = a.length;\nwhile (lo < hi) {\n    int mid = lo + (hi - lo) / 2;\n    if (a[mid] >= 4) hi = mid; else lo = mid + 1;\n}\nSystem.out.println(lo);', options: ['1', '2', '3', '4'], answer: 1, why: 'Lower bound of 4: the first value ≥ 4 is 5, at index 2.', concept: 'lower-bound' },
      { id: 'bs-a-3', kind: 'choice', prompt: 'Why compute mid as lo + (hi - lo) / 2?', options: ['It’s faster', 'It avoids integer overflow when lo + hi is very large', 'It rounds up instead of down', 'It works on unsorted arrays'], answer: 1, why: 'lo + hi can exceed Integer.MAX_VALUE; hi − lo can’t.', concept: 'overflow' },
      { id: 'bs-a-4', kind: 'choice', prompt: 'In “find the target” binary search with hi = n − 1, which loop condition is correct?', options: ['while (lo < hi)', 'while (lo <= hi)', 'while (lo != hi)', 'while (hi > 0)'], answer: 1, why: 'With an inclusive range, a single remaining candidate (lo == hi) must still be checked.', concept: 'off-by-one' },
      { id: 'bs-a-5', kind: 'multi', prompt: 'Which of these can be solved with binary search? (Choose all that apply.)', options: ['The smallest capacity that ships parcels within D days', 'The first bad version among 1..n (once bad, all later are bad)', 'The most frequent value in an unsorted array', 'Integer square root'], answers: [0, 1, 3], why: 'Each of the three has a monotonic yes/no check. The most frequent value has no such order.', concept: 'binary-search-answer' },
      { id: 'bs-a-6', kind: 'output', prompt: 'What does Arrays.binarySearch(new int[]{10, 20, 30}, 25) return?', code: 'System.out.println(java.util.Arrays.binarySearch(new int[]{10, 20, 30}, 25));', answer: '-3', why: '25 isn’t there; it would be inserted at index 2, so the result is −(2) − 1 = −3.', concept: 'lower-bound' },
    ],
    problems: ['bs-insert', 'bs-range'],
    pass: 0.8,
  },
  takeaways: [
    'Sorted order lets one comparison discard half the candidates: O(log n) time, O(1) space.',
    'Keep the invariant “if the target exists, it’s in [lo, hi]”, and make sure every step shrinks the range.',
    'Find-the-target uses lo ≤ hi with lo = mid + 1 / hi = mid − 1. Lower bound uses a half-open range, lo < hi, and hi = mid.',
    'mid = lo + (hi − lo) / 2 avoids overflow.',
    'Whenever a yes/no check is monotonic in some number, you can binary search that number (binary search on the answer).',
  ],
  sources: [
    { title: 'Sedgewick & Wayne, Algorithms 4th ed., §1.1 (BinarySearch) and §3.1', url: 'https://algs4.cs.princeton.edu/11model/' },
    { title: 'Cormen et al., Introduction to Algorithms, Exercise 2.3-5 (binary search)' },
    { title: 'Java SE 17 API: java.util.Arrays.binarySearch', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Arrays.html#binarySearch(int%5B%5D,int)' },
  ],
}
