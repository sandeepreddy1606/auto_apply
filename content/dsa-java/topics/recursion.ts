import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, show, table, trace, ul, viz, warn } from '../kit'

export const recursionBasics: Topic = {
  id: 'recursion-basics',
  title: 'Base case and recursive case',
  summary: 'A method that solves a problem by calling itself on a smaller version, stopping at a base case.',
  tagline: 'Solve a smaller copy',
  hook: { big: 'n! = n × (n − 1)!', small: 'one line of maths, one line of Java.' },
  terms: [
    { term: 'Base case', def: 'An input small enough to answer directly, without recursing.' },
    { term: 'Recursive case', def: 'Reduce the problem, call yourself, combine the result.' },
    { term: 'Leap of faith', def: 'Trust the recursive call to be right for the smaller input.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['methods'],
  objectives: [
    'Write a recursive method with a correct base case',
    'Make sure every call moves towards the base case',
    'Recurse on arrays and strings with an index',
  ],
  concepts: ['recursion'],
  steps: {
    understand: [
      p('To sum 1..n: if n is 0 the sum is 0 (base case); otherwise it is n + sum(n − 1) (recursive case). You don’t trace every call in your head: assume sum(n − 1) is right and check that n + it is right too.'),
      viz('factorial', { n: 5 }, 'Each call waits for the smaller one, then multiplies on the way back.'),
      key('Three questions', 'What is the smallest input and its answer? How do I make the input smaller? How do I build my answer from the smaller answer?'),
    ],
    logic: [
      ul([
        'Base case first, at the top of the method.',
        'Every recursive call must shrink the input (n − 1, i + 1, half the range).',
        'Arrays and strings: pass an index rather than copying (substring is O(n)).',
        'A helper with extra parameters is normal: sum(a) calls sum(a, 0).',
      ]),
      warn('No base case', 'Without one, or with a step that never reaches it, the calls go on until StackOverflowError.'),
    ],
    java: [
      java('Three small recursions', String.raw`public class Main {
    static int sumTo(int n) {
        if (n == 0) return 0;                 // base case
        return n + sumTo(n - 1);              // recursive case
    }

    static int sum(int[] a, int i) {
        if (i == a.length) return 0;
        return a[i] + sum(a, i + 1);
    }

    static String reverse(String s, int i) {
        if (i < 0) return "";
        return s.charAt(i) + reverse(s, i - 1);
    }

    public static void main(String[] args) {
        System.out.println(sumTo(10));
        System.out.println(sum(new int[]{4, 5, 6}, 0));
        System.out.println(reverse("hello", 4));
    }
}`, '55\n15\nolleh'),
    ],
    dryrun: [
      trace(['Call', 'Waits for', 'Returns'], [['sumTo(3)', 'sumTo(2)', '3 + 3 = 6'], ['sumTo(2)', 'sumTo(1)', '2 + 1 = 3'], ['sumTo(1)', 'sumTo(0)', '1 + 0 = 1'], ['sumTo(0)', '–', '0 (base)']]),
      q(output('rb-dry-1', 'What does this print?', String.raw`public class Main {
    static int f(int n) { return n <= 1 ? 1 : n * f(n - 2); }
    public static void main(String[] args) { System.out.println(f(7)); }
}`, '105', '7 × 5 × 3 × 1.', 'recursion')),
    ],
    complexity: [p('Time = number of calls × work per call. Space = maximum depth (stack frames). sumTo(n) is O(n) time and O(n) space.')],
    practise: [
      q(choice('rb-p-1', 'What’s wrong? int f(int n) { return n + f(n − 1); }', ['Nothing', 'No base case', 'Wrong return type', 'It should be n * f(n − 1)'], 1, 'It never stops: StackOverflowError.', 'recursion')),
      q(choice('rb-p-2', 'Recursing on a string, why pass an index instead of s.substring(1)?', ['Strings can’t be passed', 'substring copies: O(n) per call, O(n²) total', 'Index is required', 'No difference'], 1, 'An index makes each call O(1) extra.', 'recursion')),
    ],
  },
  mistakes: [
    'Missing or unreachable base case.',
    'Not returning the recursive result (calling f(n − 1) but returning something else).',
    'Copying arrays or substrings in each call.',
  ],
  interview: [{ q: 'How do you convince yourself a recursive function is correct?', a: 'Induction: the base case is right, and if the call on a smaller input is right, the combination is right.' }],
  problems: [
    problem({
      id: 'rb-power', title: 'Power, recursively', difficulty: 'beginner', concepts: ['recursion'],
      statement: 'Return base^exp using recursion (no loops, no Math.pow).',
      constraints: ['−10 ≤ base ≤ 10', '0 ≤ exp ≤ 18', 'result fits in a long'],
      sig: { name: 'power', params: [['base', 'int'], ['exp', 'int']], returns: 'long' },
      tests: [
        { args: [2, 10], expect: 1024, sample: true }, { args: [5, 0], expect: 1, note: 'anything^0 = 1' }, { args: [-3, 3], expect: -27 },
        { args: [10, 18], expect: 1000000000000000000 }, { args: [0, 5], expect: 0 },
      ],
      hints: ['Base case: exp = 0.', 'base^exp = base × base^(exp − 1).', 'Return a long.'],
      approaches: [{ title: 'Linear recursion', idea: 'One multiplication per call.', code: String.raw`class Solution {
    public long power(int base, int exp) {
        if (exp == 0) return 1;
        return base * power(base, exp - 1);
    }
}`, time: 'O(exp)', space: 'O(exp)' }],
      expected: { time: 'O(exp)', space: 'O(exp)' },
    }),
    problem({
      id: 'rb-digits', title: 'Sum of digits', difficulty: 'beginner', concepts: ['recursion'],
      statement: 'Return the sum of the decimal digits of n, recursively.',
      constraints: ['0 ≤ n ≤ 2³¹ − 1'],
      sig: { name: 'digitSum', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [1234], expect: 10, sample: true }, { args: [0], expect: 0 }, { args: [7], expect: 7 },
        { args: [1000000], expect: 1 }, { args: [2147483647], expect: 46 },
      ],
      hints: ['The last digit is n % 10.', 'The rest is n / 10.', 'Base case: n < 10 → n.'],
      approaches: [{ title: 'Peel the last digit', idea: 'digitSum(n) = n % 10 + digitSum(n / 10).', code: String.raw`class Solution {
    public int digitSum(int n) {
        if (n < 10) return n;
        return n % 10 + digitSum(n / 10);
    }
}`, time: 'O(digits)', space: 'O(digits)' }],
      expected: { time: 'O(log n)', space: 'O(log n)' },
    }),
    problem({
      id: 'rb-palindrome', title: 'Palindrome, recursively', difficulty: 'easy', concepts: ['recursion'],
      statement: 'Return true if s is a palindrome, using recursion on two indices.',
      constraints: ['0 ≤ |s| ≤ 5000'],
      sig: { name: 'isPal', params: [['s', 'String']], returns: 'boolean' },
      tests: [
        { args: ['racecar'], expect: true, sample: true }, { args: [''], expect: true }, { args: ['ab'], expect: false },
        { args: ['abba'], expect: true }, { args: ['abca'], expect: false },
      ],
      hints: ['A helper check(s, i, j).', 'Base case: i ≥ j → true.', 'Ends must match, then recurse on (i + 1, j − 1).'],
      approaches: [{ title: 'Two-index recursion', idea: 'Compare ends, shrink inwards.', code: String.raw`class Solution {
    public boolean isPal(String s) {
        return check(s, 0, s.length() - 1);
    }

    private boolean check(String s, int i, int j) {
        if (i >= j) return true;
        return s.charAt(i) == s.charAt(j) && check(s, i + 1, j - 1);
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('rb-a-1', 'The base case is…', ['the first call', 'an input answered without recursing', 'the largest input', 'optional'], 1, 'It stops the recursion.', 'recursion'),
      output('rb-a-2', 'What does this print?', String.raw`public class Main {
    static int g(int n) { if (n == 0) return 0; return 1 + g(n / 2); }
    public static void main(String[] args) { System.out.println(g(16)); }
}`, '5', '16, 8, 4, 2, 1, then 0: five calls add 1.', 'recursion'),
      choice('rb-a-3', 'Space used by sum(a, 0) on an array of length n:', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'n + 1 frames deep.', 'recursion'),
      choice('rb-a-4', 'Each recursive call must…', ['print something', 'move closer to a base case', 'use a loop', 'return void'], 1, 'Otherwise it never stops.', 'recursion'),
    ],
    problems: ['rb-digits'],
  },
  takeaways: [
    'Base case first; every call must shrink the input.',
    'Trust the smaller call; just combine.',
    'Pass indices, not copies.',
  ],
  sources: [{ title: 'Abelson & Sussman, Structure and Interpretation of Computer Programs, §1.2' }],
}

export const callStack: Topic = {
  id: 'call-stack',
  title: 'The call stack',
  summary: 'Every call gets a frame with its own variables; frames stack up on the way down and unwind on the way back.',
  tagline: 'Last called, first finished',
  hook: { big: '~10,000', small: 'frames deep, give or take, before Java throws StackOverflowError.' },
  terms: [
    { term: 'Stack frame', def: 'One call’s parameters, locals and where to return to.' },
    { term: 'Unwinding', def: 'Frames finishing and returning, newest first.' },
    { term: 'StackOverflowError', def: 'The stack ran out of room: recursion too deep.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['recursion-basics', 'memory-references'],
  objectives: [
    'Trace the frames of a recursive call',
    'Predict output printed before and after the recursive call',
    'Know the depth limit and how to avoid hitting it',
  ],
  concepts: ['recursion', 'memory'],
  steps: {
    understand: [
      p('Calling f(3) pushes a frame. f(3) calls f(2): another frame on top, with its own n. When the top frame returns, it is popped and the one below carries on from where it paused.'),
      key('Before vs after', 'Code before the recursive call runs on the way down (in calling order); code after it runs on the way back up (in reverse order).'),
    ],
    logic: [
      ul([
        'Each frame has separate copies of parameters and locals.',
        'Objects passed in are shared: every frame sees the same array.',
        'The default stack fits thousands to tens of thousands of frames; depth 10⁵ usually overflows.',
        'Halving recursion (depth log n) is always safe; depth n recursion over large inputs is not.',
      ]),
      warn('Deep recursion on big inputs', 'Recursing once per element of a 10⁶ list will overflow. Use a loop or an explicit stack.'),
    ],
    java: [
      java('Down and back up', String.raw`public class Main {
    static void countdown(int n) {
        if (n == 0) { System.out.println("base"); return; }
        System.out.println("down " + n);
        countdown(n - 1);
        System.out.println("up " + n);
    }

    public static void main(String[] args) {
        countdown(3);
    }
}`, 'down 3\ndown 2\ndown 1\nbase\nup 1\nup 2\nup 3'),
      show('What overflow looks like', String.raw`public class Main {
    static int depth(int n) { return depth(n + 1); }   // no base case
    public static void main(String[] args) { depth(0); }
}`, 'Throws java.lang.StackOverflowError after a few thousand calls.'),
    ],
    dryrun: [
      trace(['Stack (top on the right)', 'Event'], [['countdown(3)', 'prints down 3'], ['c(3) c(2)', 'prints down 2'], ['c(3) c(2) c(1)', 'prints down 1'], ['c(3) c(2) c(1) c(0)', 'prints base, returns'], ['c(3) c(2) c(1)', 'prints up 1, returns'], ['c(3) c(2)', 'prints up 2'], ['c(3)', 'prints up 3']]),
      q(output('ck-dry-1', 'What does this print?', String.raw`public class Main {
    static void p(int n) { if (n == 0) return; p(n - 1); System.out.print(n); }
    public static void main(String[] args) { p(4); System.out.println(); }
}`, '1234', 'Printing after the call happens on the way back up.', 'recursion')),
    ],
    complexity: [p('Stack space equals the deepest chain of active calls, not the total number of calls. Naive fib(n) makes about 2ⁿ calls but is only n deep.')],
    practise: [
      q(choice('ck-p-1', 'Two frames of the same method share…', ['their local variables', 'nothing except objects they both refer to', 'their parameters', 'everything'], 1, 'Locals are per frame; objects on the heap are shared.', 'memory')),
      q(choice('ck-p-2', 'Which recursion depth is risky in Java?', ['30', '1,000', '100,000', '20'], 2, 'Tens of thousands of frames is around the default limit.', 'recursion')),
    ],
  },
  mistakes: [
    'Expecting a local variable to keep its value across frames.',
    'Recursing once per element on huge inputs.',
    'Confusing total calls with depth.',
  ],
  interview: [{ q: 'How do you avoid stack overflow in a deep DFS?', a: 'Rewrite it with an explicit stack (ArrayDeque) in a loop, or run it in a thread created with a bigger stack size.' }],
  problems: [
    problem({
      id: 'ck-print-order', title: 'Down and up', difficulty: 'beginner', concepts: ['recursion'],
      statement: 'Return the list a recursive countdown would produce for n: n, n − 1, …, 1 on the way down, then 1, 2, …, n on the way back up.',
      constraints: ['0 ≤ n ≤ 1000'],
      sig: { name: 'downUp', params: [['n', 'int']], returns: 'List<Integer>' },
      tests: [
        { args: [3], expect: [3, 2, 1, 1, 2, 3], sample: true }, { args: [0], expect: [] }, { args: [1], expect: [1, 1] },
        { args: [2], expect: [2, 1, 1, 2] }, { args: [4], expect: [4, 3, 2, 1, 1, 2, 3, 4] },
      ],
      hints: ['Add before the call and after the call.', 'Pass the list down (it’s shared by all frames).', 'Base case n == 0 adds nothing.'],
      approaches: [{ title: 'Before and after the call', idea: 'Use the stack’s order.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> downUp(int n) {
        List<Integer> out = new ArrayList<>();
        go(n, out);
        return out;
    }

    private void go(int n, List<Integer> out) {
        if (n == 0) return;
        out.add(n);
        go(n - 1, out);
        out.add(n);
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'ck-max-depth', title: 'Deepest nesting', difficulty: 'easy', concepts: ['recursion'],
      statement: 's contains only "(" and ")" and is balanced. Return the maximum nesting depth. (Think of each "(" as a call and each ")" as a return.)',
      constraints: ['0 ≤ |s| ≤ 10⁵'],
      sig: { name: 'maxDepth', params: [['s', 'String']], returns: 'int' },
      tests: [
        { args: ['(()())'], expect: 2, sample: true }, { args: [''], expect: 0 }, { args: ['()()'], expect: 1 },
        { args: ['((()))'], expect: 3 }, { args: ['(())((()))'], expect: 3 },
      ],
      hints: ['Track the current depth like a stack height.', '"(" → depth + 1; ")" → depth − 1.', 'Remember the largest depth seen.'],
      approaches: [{ title: 'Simulate the stack height', idea: 'Push on (, pop on ).', code: String.raw`class Solution {
    public int maxDepth(String s) {
        int depth = 0, best = 0;
        for (char c : s.toCharArray()) {
            if (c == '(') best = Math.max(best, ++depth);
            else depth--;
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      output('ck-a-1', 'What does this print?', String.raw`public class Main {
    static void f(int n) { if (n == 0) return; System.out.print(n); f(n - 1); System.out.print(n); }
    public static void main(String[] args) { f(2); System.out.println(); }
}`, '2112', 'Down: 2, 1. Up: 1, 2.', 'recursion'),
      choice('ck-a-2', 'When a recursive call returns, execution continues…', ['at the start of main', 'in the caller, right after the call', 'at the base case', 'in a new frame'], 1, 'The caller’s frame resumes.', 'recursion'),
      choice('ck-a-3', 'Stack space of naive fib(n):', ['O(2ⁿ)', 'O(n)', 'O(1)', 'O(log n)'], 1, 'Only one path of calls is active at a time.', 'memory'),
      choice('ck-a-4', 'Infinite recursion ends with…', ['OutOfMemoryError', 'StackOverflowError', 'a wrong answer', 'it runs forever'], 1, 'The stack fills up.', 'recursion'),
    ],
    problems: ['ck-print-order'],
  },
  takeaways: [
    'Each call gets its own frame; frames unwind newest first.',
    'Code before the call runs going down, after it coming back.',
    'Depth, not total calls, decides stack space.',
  ],
  sources: [{ title: 'The Java Virtual Machine Specification §2.5.2 (JVM Stacks)', url: 'https://docs.oracle.com/javase/specs/jvms/se17/html/jvms-2.html#jvms-2.5.2' }],
}

export const recursionTrees: Topic = {
  id: 'recursion-trees',
  title: 'Recursion trees',
  summary: 'Draw every call as a node to see how many calls happen, where work repeats, and what it costs.',
  tagline: 'Draw the calls',
  hook: { big: 'fib(30)', small: 'makes 2.7 million calls to compute one number.' },
  terms: [
    { term: 'Recursion tree', def: 'A node per call; children are the calls it makes.' },
    { term: 'Branching factor', def: 'How many recursive calls each call makes.' },
    { term: 'Overlapping subproblems', def: 'The same call appearing in many places of the tree.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['call-stack'],
  objectives: [
    'Draw the recursion tree of a function',
    'Count calls from branching factor and depth',
    'Spot repeated subproblems and fix them with a memo',
  ],
  concepts: ['recursion', 'complexity'],
  steps: {
    understand: [
      p('fib(n) calls fib(n − 1) and fib(n − 2). Drawn as a tree it has depth n and branching 2, so roughly 2ⁿ nodes. Worse, fib(n − 2) appears twice, fib(n − 3) three times: the same work, again and again.'),
      viz('fib', { n: 5 }, 'Every node is a call. Notice fib(2) and fib(1) appearing over and over.'),
      key('Count the tree', 'Calls ≈ branching^depth. Work = sum over all nodes of the work done in each.'),
    ],
    logic: [
      ul([
        'One call per level (factorial): a chain, O(n) calls.',
        'Two calls on half the input (merge sort): log n levels, n nodes at the bottom.',
        'Two calls on n − 1 and n − 2 (fib): exponential.',
        'Memoisation: store each answer the first time; later calls return it in O(1). fib becomes O(n).',
      ]),
      warn('Same tree, different shapes', 'Branching 2 is fine when the input halves (O(n) nodes), disastrous when it shrinks by 1 (O(2ⁿ)).'),
    ],
    java: [
      java('Plain vs memoised Fibonacci', String.raw`public class Main {
    static long calls;
    static long fib(int n) { calls++; return n < 2 ? n : fib(n - 1) + fib(n - 2); }

    static long[] memo = new long[91];
    static long fibMemo(int n) {
        calls++;
        if (n < 2) return n;
        if (memo[n] != 0) return memo[n];
        return memo[n] = fibMemo(n - 1) + fibMemo(n - 2);
    }

    public static void main(String[] args) {
        calls = 0;
        System.out.println(fib(30) + " in " + calls + " calls");
        calls = 0;
        System.out.println(fibMemo(30) + " in " + calls + " calls");
        System.out.println(fibMemo(90));
    }
}`, '832040 in 2692537 calls\n832040 in 59 calls\n2880067194370816120'),
    ],
    dryrun: [
      viz('fib-memo', { n: 6 }, 'With a memo, each fib(k) is computed once; repeats return immediately.'),
      q(choice('rt-dry-1', 'How many times is fib(1) called inside plain fib(5)?', ['1', '3', '5', '8'], 2, 'fib(1) appears 5 times in the tree (it equals fib(5) itself).', 'recursion')),
    ],
    complexity: [table(['Function', 'Tree shape', 'Calls'], [['factorial(n)', 'chain', 'O(n)'], ['binary search', 'chain of halves', 'O(log n)'], ['merge sort', 'binary, halving', 'O(n) calls, O(n log n) work'], ['fib(n)', 'binary, −1/−2', 'O(φⁿ) ≈ O(1.618ⁿ)'], ['fib with memo', 'each n once', 'O(n)']])],
    practise: [
      q(choice('rt-p-1', 'A function calls itself 3 times on n − 1, depth n. Calls ≈', ['3n', 'n³', '3ⁿ', 'n log 3'], 2, 'Branching 3, depth n.', 'complexity')),
      q(choice('rt-p-2', 'Memoisation helps when…', ['there are no repeated calls', 'the same arguments are computed many times', 'the recursion is a chain', 'the input is sorted'], 1, 'It removes repeated work.', 'recursion')),
    ],
  },
  mistakes: [
    'Assuming two recursive calls always means O(2ⁿ).',
    'Memoising with a structure whose “empty” value is a valid answer (use a separate filled flag or a sentinel like −1).',
    'Forgetting that memo arrays must be sized for the largest argument.',
  ],
  interview: [{ q: 'Memoisation vs dynamic programming?', a: 'Memoisation is top-down recursion with a cache; DP usually means filling the same table bottom-up with loops. Same subproblems, same complexity.' }],
  problems: [
    problem({
      id: 'rt-fib', title: 'Fast Fibonacci', difficulty: 'easy', concepts: ['recursion'],
      statement: 'Return fib(n) (fib(0) = 0, fib(1) = 1). n can be 90, so plain recursion is far too slow.',
      constraints: ['0 ≤ n ≤ 90'],
      sig: { name: 'fib', params: [['n', 'int']], returns: 'long' },
      tests: [
        { args: [10], expect: 55, sample: true }, { args: [0], expect: 0 }, { args: [1], expect: 1 },
        { args: [50], expect: 12586269025 }, { args: [90], expect: 2880067194370816120 },
      ],
      hints: ['Plain recursion repeats subproblems: ~2⁹⁰ calls.', 'Cache each fib(k) after computing it.', 'long[] memo sized n + 1; check it before recursing.'],
      approaches: [{ title: 'Memoised recursion', idea: 'Each value computed once.', code: String.raw`class Solution {
    private long[] memo;

    public long fib(int n) {
        memo = new long[n + 1];
        return go(n);
    }

    private long go(int n) {
        if (n < 2) return n;
        if (memo[n] != 0) return memo[n];
        return memo[n] = go(n - 1) + go(n - 2);
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'rt-stairs', title: 'Ways to climb stairs', difficulty: 'easy', concepts: ['recursion'],
      statement: 'You climb n stairs taking 1 or 2 steps at a time. Return the number of distinct ways.',
      constraints: ['1 ≤ n ≤ 80'],
      sig: { name: 'ways', params: [['n', 'int']], returns: 'long' },
      tests: [
        { args: [3], expect: 3, sample: true }, { args: [1], expect: 1 }, { args: [2], expect: 2 },
        { args: [10], expect: 89 }, { args: [80], expect: 37889062373143906 },
      ],
      hints: ['The last move was a 1-step or a 2-step.', 'ways(n) = ways(n − 1) + ways(n − 2).', 'Memoise, or the tree explodes for n = 80.'],
      approaches: [{ title: 'Memoised recursion', idea: 'Same shape as Fibonacci.', code: String.raw`class Solution {
    private long[] memo;

    public long ways(int n) {
        memo = new long[n + 1];
        return go(n);
    }

    private long go(int n) {
        if (n <= 2) return n;
        if (memo[n] != 0) return memo[n];
        return memo[n] = go(n - 1) + go(n - 2);
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('rt-a-1', 'Plain fib(n) is exponential because…', ['it uses long', 'it recomputes the same subproblems many times', 'recursion is slow', 'of the base case'], 1, 'The tree repeats subtrees.', 'recursion'),
      choice('rt-a-2', 'Memoised fib(n) makes about how many calls?', ['n', '2n', 'n²', '2ⁿ'], 1, 'Each value is computed once and looked up about once more.', 'recursion'),
      output('rt-a-3', 'What does this print?', String.raw`public class Main {
    static int c = 0;
    static void t(int n) { c++; if (n == 0) return; t(n - 1); t(n - 1); }
    public static void main(String[] args) { t(3); System.out.println(c); }
}`, '15', 'A full binary tree of depth 3 has 2⁴ − 1 nodes.', 'complexity'),
      choice('rt-a-4', 'Merge sort has two recursive calls but is O(n log n) because…', ['the calls are on halves, so depth is log n', 'it has no base case', 'it uses memoisation', 'it is iterative'], 0, 'Halving keeps the tree shallow.', 'complexity'),
    ],
    problems: ['rt-stairs'],
  },
  takeaways: [
    'Draw the tree: calls ≈ branching^depth.',
    'Repeated subtrees mean wasted work.',
    'Memoise to compute each subproblem once.',
  ],
  sources: [{ title: 'Cormen et al., Introduction to Algorithms 4th ed., §4.4 (recursion-tree method)' }],
}

export const recursionVsIteration: Topic = {
  id: 'recursion-vs-iteration',
  title: 'Recursion vs iteration',
  summary: 'Every recursion can be a loop and vice versa. Choose by clarity and depth, and convert with an explicit stack when needed.',
  tagline: 'Same answer, different engine',
  hook: { big: '0 frames', small: 'used by a loop, however long the input.' },
  terms: [
    { term: 'Tail call', def: 'A recursive call that is the very last thing a method does.' },
    { term: 'Explicit stack', def: 'An ArrayDeque you push and pop yourself, replacing the call stack.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['call-stack'],
  objectives: [
    'Convert simple recursion into a loop',
    'Replace deep recursion with an explicit stack',
    'Choose recursion for trees and branching, loops for linear scans',
  ],
  concepts: ['recursion'],
  steps: {
    understand: [
      table(['', 'Recursion', 'Iteration'], [
        ['Best for', 'trees, branching, divide and conquer, backtracking', 'linear scans, simple counting'],
        ['Memory', 'O(depth) stack', 'O(1) unless you add a stack'],
        ['Risk', 'StackOverflowError when deep', 'more bookkeeping for branching problems'],
      ]),
      key('Java has no tail-call optimisation', 'Even a tail-recursive method uses one frame per call in Java. For linear recursion over big inputs, write the loop.'),
    ],
    logic: [
      ul([
        'Linear recursion → loop: the parameter becomes a loop variable, the combine step an accumulator.',
        'Branching recursion → loop: push the start state on a stack; pop, process, push the children.',
        'Pushing children in reverse order reproduces the recursive visiting order.',
      ]),
      warn('Convert only when it helps', 'Recursive tree code is usually clearer. Convert when depth could exceed a few thousand.'),
    ],
    java: [
      java('The same jobs, both ways', String.raw`import java.util.*;

public class Main {
    static long factRec(int n) { return n <= 1 ? 1 : n * factRec(n - 1); }
    static long factLoop(int n) { long r = 1; for (int i = 2; i <= n; i++) r *= i; return r; }

    // Sum of a nested structure: children of i are 2i+1 and 2i+2 (a heap-shaped tree).
    static int sumRec(int[] t, int i) { return i >= t.length ? 0 : t[i] + sumRec(t, 2 * i + 1) + sumRec(t, 2 * i + 2); }
    static int sumStack(int[] t) {
        int s = 0;
        Deque<Integer> st = new ArrayDeque<>();
        st.push(0);
        while (!st.isEmpty()) {
            int i = st.pop();
            if (i >= t.length) continue;
            s += t[i];
            st.push(2 * i + 2);
            st.push(2 * i + 1);
        }
        return s;
    }

    public static void main(String[] args) {
        System.out.println(factRec(15) + " " + factLoop(15));
        int[] tree = {1, 2, 3, 4, 5, 6, 7};
        System.out.println(sumRec(tree, 0) + " " + sumStack(tree));
        long big = 0;
        for (int i = 1; i <= 1_000_000; i++) big += i;      // a recursion this deep would overflow
        System.out.println(big);
    }
}`, '1307674368000 1307674368000\n28 28\n500000500000'),
    ],
    dryrun: [
      trace(['Stack (top first)', 'Pop', 'Sum'], [['0', '0 → t = 1', '1'], ['1, 2', '1 → t = 2', '3'], ['3, 4, 2', '3 → t = 4', '7'], ['7, 8, 4, 2', '7, 8 out of range', '7'], ['4, 2', '4 → t = 5', '12'], ['…', '…', '28']], 'sumStack([1..7])'),
      q(choice('ri-dry-1', 'Why push child 2i + 2 before 2i + 1?', ['No reason', 'So 2i + 1 is popped first, matching the recursive order', 'To skip it', 'To avoid overflow'], 1, 'A stack pops the last pushed first.', 'recursion')),
    ],
    complexity: [p('Converting doesn’t change time. It moves memory from the call stack (limited, ~1 MB by default) to the heap (large).')],
    practise: [
      q(choice('ri-p-1', 'Does Java optimise tail recursion into a loop?', ['Yes, always', 'No', 'Only for static methods', 'Only with final'], 1, 'Each call still takes a frame.', 'recursion')),
      q(choice('ri-p-2', 'Best fit for recursion:', ['summing an array', 'traversing a tree', 'counting to n', 'reading input lines'], 1, 'Trees branch; recursion mirrors them.', 'recursion')),
    ],
  },
  mistakes: [
    'Recursing over a million-element list.',
    'Pushing children in the wrong order and getting a different visiting order.',
    'Converting clear tree recursion into a confusing loop for no reason.',
  ],
  interview: [{ q: 'Can every recursive algorithm be written iteratively?', a: 'Yes: simulate the call stack with an explicit stack of states. Sometimes it’s simple (tail recursion), sometimes it needs extra state per frame.' }],
  problems: [
    problem({
      id: 'ri-sum-digits-loop', title: 'Iterative digital root', difficulty: 'easy', concepts: ['recursion'],
      statement: 'Repeatedly replace n by the sum of its digits until it has one digit; return it. Write it with loops, no recursion.',
      constraints: ['0 ≤ n ≤ 2³¹ − 1'],
      sig: { name: 'digitalRoot', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [38], expect: 2, sample: true, note: '3 + 8 = 11, 1 + 1 = 2' }, { args: [0], expect: 0 }, { args: [9], expect: 9 },
        { args: [999999999], expect: 9 }, { args: [2147483647], expect: 1 },
      ],
      hints: ['Outer loop while n ≥ 10.', 'Inner loop sums the digits.', 'Assign the sum back to n.'],
      approaches: [{ title: 'Two loops', idea: 'Repeat digit sums until one digit.', code: String.raw`class Solution {
    public int digitalRoot(int n) {
        while (n >= 10) {
            int s = 0;
            while (n > 0) { s += n % 10; n /= 10; }
            n = s;
        }
        return n;
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'ri-flood-stack', title: 'Count cells reachable, with a stack', difficulty: 'medium', concepts: ['recursion'],
      statement: 'grid has 1 (open) and 0 (wall). Starting at (0, 0), moving up/down/left/right through open cells, return how many open cells you can reach (0 if the start is a wall). Use an explicit stack so large grids don’t overflow.',
      constraints: ['1 ≤ rows, cols ≤ 60'],
      sig: { name: 'reachable', params: [['grid', 'int[][]']], returns: 'int' },
      tests: [
        { args: [[[1, 1, 0], [0, 1, 0], [1, 1, 1]]], expect: 6, sample: true }, { args: [[[0, 1], [1, 1]]], expect: 0 },
        { args: [[[1]]], expect: 1 }, { args: [[[1, 0, 1], [0, 0, 0], [1, 1, 1]]], expect: 1 }, { args: [Array.from({ length: 60 }, () => Array(60).fill(1))], expect: 3600, note: 'large open grid' },
      ],
      hints: ['Push (0, 0); pop, count, push open unvisited neighbours.', 'Mark cells visited when you push them.', 'Encode a cell as r * cols + c to keep one int on the stack.'],
      approaches: [{ title: 'Explicit stack DFS', idea: 'Same as recursive flood fill, without the call stack.', code: String.raw`import java.util.*;

class Solution {
    public int reachable(int[][] grid) {
        int R = grid.length, C = grid[0].length;
        if (grid[0][0] == 0) return 0;
        boolean[][] seen = new boolean[R][C];
        Deque<Integer> st = new ArrayDeque<>();
        st.push(0);
        seen[0][0] = true;
        int count = 0;
        int[] dr = {-1, 1, 0, 0}, dc = {0, 0, -1, 1};
        while (!st.isEmpty()) {
            int cell = st.pop(), r = cell / C, c = cell % C;
            count++;
            for (int d = 0; d < 4; d++) {
                int nr = r + dr[d], nc = c + dc[d];
                if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr][nc] == 1 && !seen[nr][nc]) {
                    seen[nr][nc] = true;
                    st.push(nr * C + nc);
                }
            }
        }
        return count;
    }
}`, time: 'O(R·C)', space: 'O(R·C)' }],
      expected: { time: 'O(R·C)', space: 'O(R·C)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ri-a-1', 'Converting recursion to a loop changes…', ['the time complexity', 'where the memory for pending work lives', 'the answer', 'nothing at all'], 1, 'Heap stack instead of call stack.', 'recursion'),
      choice('ri-a-2', 'Which recursion is easiest to turn into a plain loop?', ['Tail recursion', 'Tree traversal', 'Backtracking', 'Merge sort'], 0, 'Nothing is left to do after the call.', 'recursion'),
      output('ri-a-3', 'What does this print?', 'java.util.Deque<Integer> st = new java.util.ArrayDeque<>();\nst.push(1); st.push(2); st.push(3);\nSystem.out.println(st.pop() + "" + st.pop());', '32', 'Last in, first out.', 'recursion'),
      choice('ri-a-4', 'You must process a linked list of 10⁶ nodes. Use…', ['recursion', 'a loop', 'either, both are safe', 'two recursions'], 1, 'Depth 10⁶ overflows the stack.', 'recursion'),
    ],
    problems: ['ri-flood-stack'],
  },
  takeaways: [
    'Recursion for branching structures; loops for linear work.',
    'Java doesn’t optimise tail calls.',
    'An explicit stack replaces deep recursion.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §1.3 (stacks) and §4.1 (non-recursive DFS)' }],
}

export const fastPower: Topic = {
  id: 'fast-power',
  title: 'Fast exponentiation',
  summary: 'Compute xⁿ in O(log n) multiplications by squaring, with or without a modulus.',
  tagline: 'Square and halve',
  hook: { big: '2³⁰', small: 'in 5 squarings instead of 30 multiplications.' },
  terms: [
    { term: 'Exponentiation by squaring', def: 'xⁿ = (x^(n/2))² for even n, x · xⁿ⁻¹ for odd n.' },
    { term: 'Modular power', def: 'xⁿ mod m, reducing after every multiplication.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['recursion-basics', 'math-toolkit'],
  objectives: [
    'Write recursive and iterative fast power',
    'Apply it modulo m without overflow',
    'Handle negative exponents',
  ],
  concepts: ['recursion', 'math'],
  steps: {
    understand: [
      p('x¹⁰ = (x⁵)², x⁵ = x · (x²)², x² = (x¹)². Each step halves the exponent, so only O(log n) multiplications are needed.'),
      key('Iterative view', 'Write n in binary. Walk its bits from low to high, squaring x each time; when a bit is 1, multiply it into the result. 13 = 1101₂ → x¹³ = x⁸ · x⁴ · x¹.'),
    ],
    logic: [
      ul([
        'pow(x, 0) = 1.',
        'half = pow(x, n / 2); result = half · half; if n is odd, multiply by x once more.',
        'Compute half once: calling pow(x, n/2) twice makes it O(n) again.',
        'Mod: (a · b) % m with a, b < m fits in long when m ≤ ~3 · 10⁹.',
        'Negative n: compute 1 / pow(x, −n); use a long for −n (−Integer.MIN_VALUE overflows).',
      ]),
      warn('Two recursive calls', 'return pow(x, n/2) * pow(x, n/2) recomputes the same thing: O(n) calls.'),
    ],
    java: [
      java('Recursive, iterative and modular', String.raw`public class Main {
    static long powRec(long x, int n) {
        if (n == 0) return 1;
        long half = powRec(x, n / 2);
        return n % 2 == 0 ? half * half : half * half * x;
    }

    static long powMod(long x, long n, long m) {
        long result = 1;
        x %= m;
        while (n > 0) {
            if ((n & 1) == 1) result = result * x % m;
            x = x * x % m;
            n >>= 1;
        }
        return result;
    }

    public static void main(String[] args) {
        System.out.println(powRec(2, 30) + " " + powRec(3, 13));
        System.out.println(powMod(2, 1_000_000_000L, 1_000_000_007L));
        System.out.println(powMod(7, 0, 13));
    }
}`, '1073741824 1594323\n140625001\n1'),
    ],
    dryrun: [
      trace(['n (binary)', 'Low bit', 'result', 'x after squaring'], [['13 (1101)', '1', 'x', 'x²'], ['6 (110)', '0', 'x', 'x⁴'], ['3 (11)', '1', 'x⁵', 'x⁸'], ['1 (1)', '1', 'x¹³', 'x¹⁶'], ['0', '–', 'done', '–']]),
      q(choice('fp-dry-1', 'How many squarings does fast power need for n = 1024?', ['1024', '512', 'about 10', '2'], 2, '1024 = 2¹⁰.', 'math')),
    ],
    complexity: [p('O(log n) multiplications, O(log n) stack for the recursive version, O(1) for the loop.')],
    practise: [
      q(choice('fp-p-1', 'pow(x, n) written as pow(x, n/2) * pow(x, n/2) runs in…', ['O(log n)', 'O(n)', 'O(n²)', 'O(1)'], 1, 'Two calls per level double the work back to n.', 'recursion')),
      q(choice('fp-p-2', 'In powMod, why reduce % m after every multiplication?', ['Style', 'To keep numbers small enough not to overflow a long', 'To make it faster than O(log n)', 'It is optional'], 1, 'Products of values < m stay below m².', 'math')),
    ],
  },
  mistakes: [
    'Calling the half-power twice.',
    'Overflowing before taking % m (use long).',
    'Negating Integer.MIN_VALUE for negative exponents.',
  ],
  interview: [{ q: 'Where else does fast exponentiation appear?', a: 'Matrix power for Fibonacci in O(log n), modular inverses via Fermat (a^(p−2) mod p), and RSA.' }],
  problems: [
    problem({
      id: 'fp-pow-mod', title: 'Modular power', difficulty: 'medium', concepts: ['math', 'recursion'],
      statement: 'Return xⁿ mod m.',
      constraints: ['0 ≤ x ≤ 10⁹', '0 ≤ n ≤ 10¹⁸', '1 ≤ m ≤ 2 · 10⁹'],
      sig: { name: 'powMod', params: [['x', 'long'], ['n', 'long'], ['m', 'long']], returns: 'long' },
      tests: [
        { args: [2, 10, 1000], expect: 24, sample: true }, { args: [7, 0, 13], expect: 1 }, { args: [5, 3, 1], expect: 0, note: 'everything mod 1 is 0' },
        { args: [2, 1000000000, 1000000007], expect: 140625001 }, { args: [123456789, 1000000000000000000, 1000000007], expect: 228100152, note: 'n = 10¹⁸' },
      ],
      hints: ['Square x and halve n each step.', 'Multiply into the result when n is odd.', 'Reduce % m after each multiplication; start with result = 1 % m.'],
      approaches: [{ title: 'Binary exponentiation', idea: 'Use the bits of n.', code: String.raw`class Solution {
    public long powMod(long x, long n, long m) {
        long result = 1 % m;
        x %= m;
        while (n > 0) {
            if ((n & 1) == 1) result = result * x % m;
            x = x * x % m;
            n >>= 1;
        }
        return result;
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'fp-my-pow', title: 'Power with negative exponents', difficulty: 'medium', concepts: ['recursion'],
      statement: 'Return xⁿ as a double. n may be negative.',
      constraints: ['−100 < x < 100', '−2³¹ ≤ n ≤ 2³¹ − 1', 'the result is within double range or 0'],
      sig: { name: 'myPow', params: [['x', 'double'], ['n', 'int']], returns: 'double' },
      compare: 'float',
      tests: [
        { args: [2, 10], expect: 1024, sample: true }, { args: [2, -2], expect: 0.25, sample: true }, { args: [2.1, 3], expect: 9.261 },
        { args: [1, -2147483648], expect: 1, note: 'n = Integer.MIN_VALUE' }, { args: [0.5, 0], expect: 1 },
      ],
      hints: ['xⁿ for negative n is 1 / x^(−n).', 'Store −n in a long: −(−2³¹) doesn’t fit in an int.', 'Square-and-halve on the long exponent.'],
      approaches: [{ title: 'Fast power on a long exponent', idea: 'Flip the base for negative n.', code: String.raw`class Solution {
    public double myPow(double x, int n) {
        long e = n;
        if (e < 0) { x = 1 / x; e = -e; }
        double result = 1;
        while (e > 0) {
            if ((e & 1) == 1) result *= x;
            x *= x;
            e >>= 1;
        }
        return result;
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('fp-a-1', 'Fast power needs how many multiplications for xⁿ?', ['n', 'O(log n)', 'O(√n)', 'O(n log n)'], 1, 'Halve the exponent each step.', 'math'),
      output('fp-a-2', 'What does this print?', 'long r = 1, x = 3; int n = 5;\nwhile (n > 0) { if ((n & 1) == 1) r *= x; x *= x; n >>= 1; }\nSystem.out.println(r);', '243', 'It computes 3⁵ = 243.', 'math'),
      choice('fp-a-3', 'x¹³ by bits uses which powers?', ['x¹, x², x⁸', 'x¹, x⁴, x⁸', 'x², x⁴, x⁸', 'x¹³ only'], 1, '13 = 8 + 4 + 1.', 'math'),
      choice('fp-a-4', 'Why store −n in a long?', ['Speed', '−Integer.MIN_VALUE overflows an int', 'Doubles need it', 'No reason'], 1, '2³¹ doesn’t fit in an int.', 'math'),
    ],
    problems: ['fp-pow-mod'],
  },
  takeaways: [
    'Square and halve: O(log n) multiplications.',
    'Compute the half once.',
    'Reduce mod m after every multiplication, in long.',
  ],
  sources: [{ title: 'Knuth, The Art of Computer Programming Vol. 2, §4.6.3' }],
}

export const RECURSION = [recursionBasics, callStack, recursionTrees, recursionVsIteration, fastPower]
