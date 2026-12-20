import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const stacks: Topic = {
  id: 'stacks',
  title: 'Stacks',
  summary: 'Last in, first out: push, pop and peek in O(1), with an array or ArrayDeque.',
  tagline: 'Last in, first out',
  hook: { big: 'LIFO', small: 'like a pile of plates: you only touch the top.' },
  terms: [
    { term: 'push / pop / peek', def: 'Add to the top / remove the top / look at the top.' },
    { term: 'LIFO', def: 'The last item pushed is the first popped.' },
  ],
  minutes: 20,
  difficulty: 'easy',
  prerequisites: ['dynamic-arrays', 'collections-tour'],
  objectives: [
    'Implement a stack on an array',
    'Use ArrayDeque as a stack',
    'Design a stack with O(1) getMin',
  ],
  concepts: ['stacks'],
  steps: {
    understand: [
      p('A stack only exposes its top. That restriction is useful whenever the most recent unfinished thing must be handled first: undo, matching brackets, the call stack, DFS.'),
      table(['Operation', 'ArrayDeque method', 'Cost'], [['push x', 'push(x)', 'O(1) amortised'], ['pop', 'pop()', 'O(1)'], ['peek', 'peek()', 'O(1)'], ['empty?', 'isEmpty()', 'O(1)']]),
      key('Don’t use java.util.Stack', 'It’s an old synchronised class built on Vector. Deque<Integer> st = new ArrayDeque<>() is faster and is the recommended stack.'),
    ],
    logic: [
      ul([
        'Array stack: int[] data; int size; push → data[size++] = x; pop → data[−−size].',
        'Min stack: push (x, min(x, current min)) pairs, so the minimum is always at the top.',
        'pop on an empty ArrayDeque throws NoSuchElementException; check isEmpty first.',
      ]),
      warn('ArrayDeque and null', 'ArrayDeque can’t hold null. Use a sentinel value if you need “nothing”.'),
    ],
    java: [
      java('Array stack and a min stack', String.raw`import java.util.*;

public class Main {
    static class IntStack {
        int[] data = new int[4];
        int size = 0;
        void push(int x) { if (size == data.length) data = Arrays.copyOf(data, size * 2); data[size++] = x; }
        int pop() { return data[--size]; }
        int peek() { return data[size - 1]; }
        boolean isEmpty() { return size == 0; }
    }

    public static void main(String[] args) {
        IntStack s = new IntStack();
        for (int x : new int[]{1, 2, 3, 4, 5}) s.push(x);
        System.out.println(s.pop() + " " + s.pop() + " " + s.peek());

        Deque<int[]> min = new ArrayDeque<>();     // each entry: {value, min so far}
        for (int x : new int[]{5, 3, 7, 2, 8}) min.push(new int[]{x, min.isEmpty() ? x : Math.min(x, min.peek()[1])});
        System.out.print(min.peek()[1] + " ");
        min.pop(); min.pop();
        System.out.println(min.peek()[1]);
    }
}`, '5 4 3\n2 3'),
    ],
    dryrun: [
      trace(['Push', 'Stack (top first)', 'Min'], [['5', '(5,5)', '5'], ['3', '(3,3) (5,5)', '3'], ['7', '(7,3) …', '3'], ['2', '(2,2) …', '2'], ['8', '(8,2) …', '2'], ['pop, pop', '(7,3) (3,3) (5,5)', '3']]),
      q(output('sk-dry-1', 'What does this print?', 'java.util.Deque<Integer> st = new java.util.ArrayDeque<>();\nst.push(1); st.push(2); st.pop(); st.push(3);\nSystem.out.println(st.peek() + " " + st.size());', '3 2', '2 was popped; the stack is 3 on top of 1.', 'stacks')),
    ],
    complexity: [p('All operations O(1) (push amortised with a growable array). Space O(n).')],
    practise: [
      q(choice('sk-p-1', 'Which Java class should you use as a stack?', ['Stack', 'Vector', 'ArrayDeque', 'LinkedList only'], 2, 'Fast and unsynchronised.', 'stacks')),
      q(choice('sk-p-2', 'Min stack getMin is O(1) because…', ['it sorts', 'each entry stores the minimum at that depth', 'it scans', 'it uses a heap'], 1, 'The top entry knows the current min.', 'stacks')),
    ],
  },
  mistakes: [
    'Using java.util.Stack.',
    'Popping an empty stack.',
    'Storing only the current min (lost when it’s popped).',
  ],
  interview: [{ q: 'Implement a queue with two stacks?', a: 'Push into an in-stack; to dequeue, if the out-stack is empty move everything over, then pop it. Amortised O(1).' }],
  problems: [
    problem({
      id: 'sk-min-stack', title: 'Min stack', difficulty: 'medium', concepts: ['stacks', 'design'],
      statement: 'Run ops "push x", "pop", "top", "min" on a stack. Return the results of top and min, in order. All pops/tops/mins happen on a non-empty stack.',
      constraints: ['1 ≤ ops ≤ 3 · 10⁴'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'int[]' },
      tests: [
        { args: [['push -2', 'push 0', 'push -3', 'min', 'pop', 'top', 'min']], expect: [-3, 0, -2], sample: true }, { args: [['push 1', 'top', 'min']], expect: [1, 1] },
        { args: [['push 2', 'push 2', 'pop', 'min']], expect: [2] }, { args: [['push 5', 'push 1', 'push 3', 'min', 'pop', 'pop', 'min']], expect: [1, 5] },
        { args: [['push 0', 'push -1', 'push 0', 'min', 'top']], expect: [-1, 0] },
      ],
      hints: ['Store the minimum alongside each value.', 'push: (x, min(x, top’s min)).', 'min returns the top entry’s stored min.'],
      approaches: [{ title: 'Pairs of (value, min)', idea: 'Each level remembers its minimum.', code: String.raw`import java.util.*;

class Solution {
    public int[] run(String[] ops) {
        Deque<int[]> st = new ArrayDeque<>();
        List<Integer> out = new ArrayList<>();
        for (String op : ops) {
            String[] p = op.split(" ");
            switch (p[0]) {
                case "push": {
                    int x = Integer.parseInt(p[1]);
                    st.push(new int[]{x, st.isEmpty() ? x : Math.min(x, st.peek()[1])});
                    break;
                }
                case "pop": st.pop(); break;
                case "top": out.add(st.peek()[0]); break;
                default: out.add(st.peek()[1]);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}`, time: 'O(1) per op', space: 'O(n)' }],
      expected: { time: 'O(1) per op', space: 'O(n)' },
    }),
    problem({
      id: 'sk-backspace', title: 'Backspace strings', difficulty: 'easy', concepts: ['stacks'],
      statement: 'In s and t, "#" is a backspace. Return true if both produce the same text.',
      constraints: ['1 ≤ |s|, |t| ≤ 200'],
      sig: { name: 'backspaceCompare', params: [['s', 'String'], ['t', 'String']], returns: 'boolean' },
      tests: [
        { args: ['ab#c', 'ad#c'], expect: true, sample: true }, { args: ['ab##', 'c#d#'], expect: true }, { args: ['a#c', 'b'], expect: false },
        { args: ['###', ''], expect: true, note: 'backspace on empty does nothing' }, { args: ['xy#z', 'xzz#'], expect: true },
      ],
      hints: ['Typing is pushing; # is popping.', 'Build each result with a StringBuilder used as a stack.', 'Only pop when it isn’t empty.'],
      approaches: [{ title: 'Stack simulation', idea: 'StringBuilder as a char stack.', code: String.raw`class Solution {
    public boolean backspaceCompare(String s, String t) {
        return build(s).equals(build(t));
    }

    private String build(String s) {
        StringBuilder sb = new StringBuilder();
        for (char c : s.toCharArray()) {
            if (c != '#') sb.append(c);
            else if (sb.length() > 0) sb.deleteCharAt(sb.length() - 1);
        }
        return sb.toString();
    }
}`, time: 'O(n + m)', space: 'O(n + m)' }],
      expected: { time: 'O(n + m)', space: 'O(n + m)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sk-a-1', 'Push 1, 2, 3; pop twice. What is on top?', ['1', '2', '3', 'empty'], 0, '3 and 2 are removed.', 'stacks'),
      choice('sk-a-2', 'A stack is…', ['FIFO', 'LIFO', 'sorted', 'random access'], 1, 'Last in, first out.', 'stacks'),
      output('sk-a-3', 'What does this print?', 'StringBuilder sb = new StringBuilder();\nfor (char c : "ab#c##d".toCharArray()) { if (c != \'#\') sb.append(c); else if (sb.length() > 0) sb.deleteCharAt(sb.length() - 1); }\nSystem.out.println(sb);', 'd', 'ab → a → ac → a → "" → d.', 'stacks'),
      choice('sk-a-4', 'Which uses a stack naturally?', ['Printing jobs in order', 'Undo in an editor', 'A ticket line', 'Round-robin scheduling'], 1, 'The latest change is undone first.', 'stacks'),
    ],
    problems: ['sk-min-stack'],
  },
  takeaways: [
    'Push, pop, peek: all O(1).',
    'Use ArrayDeque, not Stack.',
    'Store extra state per level (like the min) when needed.',
  ],
  sources: [{ title: 'Java SE 17 API: Deque', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Deque.html' }],
}

export const stackApplications: Topic = {
  id: 'stack-applications',
  title: 'Brackets and expressions',
  summary: 'Match brackets, evaluate postfix expressions, and decode nested strings with a stack.',
  tagline: 'Nesting needs a stack',
  hook: { big: '([{}])', small: 'valid because every closer matches the most recent opener.' },
  terms: [
    { term: 'Balanced', def: 'Every opening bracket is closed by the matching type, in nesting order.' },
    { term: 'Postfix (RPN)', def: 'Operators after their operands: 3 4 + 2 × means (3 + 4) × 2.' },
  ],
  minutes: 25,
  difficulty: 'medium',
  prerequisites: ['stacks'],
  objectives: [
    'Validate brackets of several types',
    'Evaluate postfix expressions',
    'Handle nested structures like k[encoded]',
  ],
  concepts: ['stacks'],
  steps: {
    understand: [
      p('Nesting means “the most recently opened thing closes first”, exactly what a stack does. Push openers; on a closer, the top must be its partner.'),
      key('Postfix evaluation', 'Read tokens left to right. Numbers are pushed. An operator pops b then a, pushes a op b. The final stack holds the answer. No parentheses or precedence rules needed.'),
    ],
    logic: [
      ul([
        'Brackets: push openers; on a closer, fail if the stack is empty or the top doesn’t match; at the end the stack must be empty.',
        'Postfix: pop b first (right operand), then a.',
        'Decode "3[ab]": push the current count and string when you see [, pop and repeat when you see ].',
      ]),
      warn('Operand order', 'For − and ÷ the order matters: a − b where b is the first pop.'),
    ],
    java: [
      java('Brackets and postfix', String.raw`import java.util.*;

public class Main {
    static boolean valid(String s) {
        Deque<Character> st = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '[' || c == '{') st.push(c);
            else {
                if (st.isEmpty()) return false;
                char o = st.pop();
                if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{')) return false;
            }
        }
        return st.isEmpty();
    }

    static int evalRPN(String[] tokens) {
        Deque<Integer> st = new ArrayDeque<>();
        for (String t : tokens) {
            if (t.equals("+") || t.equals("-") || t.equals("*") || t.equals("/")) {
                int b = st.pop(), a = st.pop();
                st.push(t.equals("+") ? a + b : t.equals("-") ? a - b : t.equals("*") ? a * b : a / b);
            } else st.push(Integer.parseInt(t));
        }
        return st.pop();
    }

    public static void main(String[] args) {
        System.out.println(valid("([{}])") + " " + valid("([)]") + " " + valid("(("));
        System.out.println(evalRPN(new String[]{"3", "4", "+", "2", "*"}) + " " + evalRPN(new String[]{"10", "3", "-"}));
    }
}`, 'true false false\n14 7'),
    ],
    dryrun: [
      trace(['Token', 'Stack after'], [['3', '[3]'], ['4', '[3, 4]'], ['+', '[7]'], ['2', '[7, 2]'], ['*', '[14]']], '3 4 + 2 *'),
      q(choice('sx-dry-1', 'For "([)]", where does the check fail?', ['at "("', 'at ")": the top is "["', 'at the end', 'it’s valid'], 1, 'The most recent opener is "[".', 'stacks')),
    ],
    complexity: [p('One pass with O(1) stack operations: O(n) time, O(n) space in the worst case (all openers).')],
    practise: [
      q(choice('sx-p-1', 'After the loop, why check that the stack is empty?', ['Style', 'Unclosed openers would remain', 'To free memory', 'It isn’t needed'], 1, '"((" never fails inside the loop.', 'stacks')),
      q(output('sx-p-2', 'Evaluate the postfix "5 1 2 + 4 * + 3 -". What is printed?', 'java.util.Deque<Integer> st = new java.util.ArrayDeque<>();\nfor (String t : "5 1 2 + 4 * + 3 -".split(" ")) {\n    if (t.matches("[-+*]")) { int b = st.pop(), a = st.pop(); st.push(t.equals("+") ? a + b : t.equals("-") ? a - b : a * b); }\n    else st.push(Integer.parseInt(t));\n}\nSystem.out.println(st.pop());', '14', '5 + (1 + 2) × 4 − 3.', 'stacks')),
    ],
  },
  mistakes: [
    'Not checking for an empty stack on a closer.',
    'Forgetting the final empty check.',
    'Popping operands in the wrong order.',
  ],
  interview: [{ q: 'Evaluate an infix expression like 3 + 4 * 2?', a: 'Shunting-yard: an operator stack ordered by precedence converts to postfix (or evaluates on the fly) in O(n).' }],
  problems: [
    problem({
      id: 'sx-valid', title: 'Valid brackets', difficulty: 'easy', concepts: ['stacks'],
      statement: 's contains only ()[]{}. Return true if it’s balanced.',
      constraints: ['1 ≤ |s| ≤ 10⁴'],
      sig: { name: 'isValid', params: [['s', 'String']], returns: 'boolean' },
      tests: [
        { args: ['()[]{}'], expect: true, sample: true }, { args: ['(]'], expect: false }, { args: ['([)]'], expect: false },
        { args: ['{[]}'], expect: true }, { args: [']'], expect: false, note: 'closer with an empty stack' },
      ],
      hints: ['Push openers.', 'On a closer, the top must be its partner.', 'At the end the stack must be empty.'],
      approaches: [{ title: 'Stack of openers', idea: 'Match the most recent opener.', code: String.raw`import java.util.*;

class Solution {
    public boolean isValid(String s) {
        Deque<Character> st = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(') st.push(')');
            else if (c == '[') st.push(']');
            else if (c == '{') st.push('}');
            else if (st.isEmpty() || st.pop() != c) return false;
        }
        return st.isEmpty();
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'sx-rpn', title: 'Evaluate postfix', difficulty: 'medium', concepts: ['stacks'],
      statement: 'Evaluate the postfix expression. Operators are + − * /; division truncates toward zero.',
      constraints: ['1 ≤ tokens ≤ 10⁴', 'valid expression, results fit in int'],
      sig: { name: 'evalRPN', params: [['tokens', 'String[]']], returns: 'int' },
      tests: [
        { args: [['2', '1', '+', '3', '*']], expect: 9, sample: true }, { args: [['4', '13', '5', '/', '+']], expect: 6 },
        { args: [['10', '6', '9', '3', '+', '-11', '*', '/', '*', '17', '+', '5', '+']], expect: 22 }, { args: [['7']], expect: 7 }, { args: [['3', '-4', '-']], expect: 7, note: 'negative number token' },
      ],
      hints: ['Numbers go on the stack.', 'An operator pops b, then a, and pushes a op b.', 'A token like "-11" is a number, not an operator.'],
      approaches: [{ title: 'Operand stack', idea: 'Postfix needs no precedence rules.', code: String.raw`import java.util.*;

class Solution {
    public int evalRPN(String[] tokens) {
        Deque<Integer> st = new ArrayDeque<>();
        for (String t : tokens) {
            switch (t) {
                case "+": st.push(st.pop() + st.pop()); break;
                case "*": st.push(st.pop() * st.pop()); break;
                case "-": { int b = st.pop(), a = st.pop(); st.push(a - b); break; }
                case "/": { int b = st.pop(), a = st.pop(); st.push(a / b); break; }
                default: st.push(Integer.parseInt(t));
            }
        }
        return st.pop();
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'sx-decode', title: 'Decode a nested string', difficulty: 'medium', concepts: ['stacks'],
      statement: 'Decode strings like "3[a2[c]]" → "accaccacc": k[s] means s repeated k times. Input is valid; letters are lowercase.',
      constraints: ['1 ≤ |s| ≤ 30', 'output length ≤ 10⁴'],
      sig: { name: 'decode', params: [['s', 'String']], returns: 'String' },
      tests: [
        { args: ['3[a]2[bc]'], expect: 'aaabcbc', sample: true }, { args: ['3[a2[c]]'], expect: 'accaccacc' }, { args: ['2[abc]3[cd]ef'], expect: 'abcabccdcdcdef' },
        { args: ['abc'], expect: 'abc' }, { args: ['10[a]'], expect: 'aaaaaaaaaa', note: 'two-digit count' },
      ],
      hints: ['Keep the current count and current string.', 'On "[": push both, reset them.', 'On "]": pop the previous string and count; previous + current × count.'],
      approaches: [{ title: 'Two stacks', idea: 'Save the outer context at each "[".', code: String.raw`import java.util.*;

class Solution {
    public String decode(String s) {
        Deque<Integer> counts = new ArrayDeque<>();
        Deque<StringBuilder> outer = new ArrayDeque<>();
        StringBuilder cur = new StringBuilder();
        int k = 0;
        for (char c : s.toCharArray()) {
            if (Character.isDigit(c)) k = k * 10 + (c - '0');
            else if (c == '[') { counts.push(k); outer.push(cur); cur = new StringBuilder(); k = 0; }
            else if (c == ']') {
                StringBuilder prev = outer.pop();
                int times = counts.pop();
                for (int i = 0; i < times; i++) prev.append(cur);
                cur = prev;
            } else cur.append(c);
        }
        return cur.toString();
    }
}`, time: 'O(output)', space: 'O(output)' }],
      expected: { time: 'O(output)', space: 'O(output)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sx-a-1', 'Why does bracket matching need a stack?', ['Brackets are sorted', 'The most recent opener must close first', 'To count them', 'It doesn’t'], 1, 'Nesting is LIFO.', 'stacks'),
      choice('sx-a-2', 'In postfix "8 2 /", the result is…', ['0', '4', '0.25', '16'], 1, 'a = 8, b = 2: 8 / 2.', 'stacks'),
      output('sx-a-3', 'What does this print?', 'java.util.Deque<Character> st = new java.util.ArrayDeque<>();\nint maxDepth = 0;\nfor (char c : "(()(()))".toCharArray()) { if (c == \'(\') st.push(c); else st.pop(); maxDepth = Math.max(maxDepth, st.size()); }\nSystem.out.println(maxDepth);', '3', 'The deepest point has three open brackets.', 'stacks'),
      choice('sx-a-4', 'Is "(()" balanced?', ['Yes', 'No'], 1, 'One opener is never closed.', 'stacks'),
    ],
    problems: ['sx-valid'],
  },
  takeaways: [
    'Push openers; a closer must match the top.',
    'Postfix: push numbers, operators pop two.',
    'Nested structures save outer context on a stack.',
  ],
  sources: [{ title: 'Dijkstra, “Algol 60 translation” (1961): the shunting-yard algorithm' }],
}

export const queues: Topic = {
  id: 'queues',
  title: 'Queues and deques',
  summary: 'First in, first out: offer at the back, poll from the front. Deques do both ends; a circular array makes it O(1).',
  tagline: 'First come, first served',
  hook: { big: 'FIFO', small: 'the order BFS, schedulers and buffers all rely on.' },
  terms: [
    { term: 'offer / poll / peek', def: 'Add at the back / remove the front / look at the front.' },
    { term: 'Deque', def: 'Double-ended queue: add and remove at both ends.' },
    { term: 'Circular buffer', def: 'An array whose indices wrap around with % capacity.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['stacks'],
  objectives: [
    'Implement a queue on a circular array',
    'Use ArrayDeque as a queue and a deque',
    'Build a queue from two stacks',
  ],
  concepts: ['queues'],
  steps: {
    understand: [
      p('A queue serves items in arrival order. Removing from the front of a plain array would shift everything (O(n)); a circular buffer keeps a head index and wraps around instead, so both ends are O(1).'),
      table(['Use', 'ArrayDeque methods'], [['Queue', 'offer(x), poll(), peek()'], ['Stack', 'push(x), pop(), peek()'], ['Deque', 'offerFirst/offerLast, pollFirst/pollLast, peekFirst/peekLast']]),
      key('poll vs remove', 'poll() and peek() return null on an empty queue; remove() and element() throw. Pick one style and check for empty.'),
    ],
    logic: [
      ul([
        'Circular queue: head, size; back index = (head + size) % cap.',
        'offer: data[(head + size) % cap] = x; size++. poll: x = data[head]; head = (head + 1) % cap; size−−.',
        'Two stacks: in for offers; when out is empty, move all of in to out; poll from out. Amortised O(1).',
      ]),
      warn('remove(0) on ArrayList', 'Using an ArrayList as a queue makes each poll O(n). Use ArrayDeque.'),
    ],
    java: [
      java('Circular queue and two-stack queue', String.raw`import java.util.*;

public class Main {
    static class Circular {
        final int[] data; int head = 0, size = 0;
        Circular(int cap) { data = new int[cap]; }
        boolean offer(int x) { if (size == data.length) return false; data[(head + size) % data.length] = x; size++; return true; }
        int poll() { int x = data[head]; head = (head + 1) % data.length; size--; return x; }
    }

    static class TwoStackQueue {
        Deque<Integer> in = new ArrayDeque<>(), out = new ArrayDeque<>();
        void offer(int x) { in.push(x); }
        int poll() { if (out.isEmpty()) while (!in.isEmpty()) out.push(in.pop()); return out.pop(); }
    }

    public static void main(String[] args) {
        Circular c = new Circular(3);
        c.offer(1); c.offer(2); c.offer(3);
        System.out.print(c.offer(4) + " " + c.poll() + " ");
        c.offer(4);                                  // wraps into slot 0
        System.out.println(c.poll() + " " + c.poll() + " " + c.poll());

        TwoStackQueue q = new TwoStackQueue();
        q.offer(10); q.offer(20);
        System.out.print(q.poll() + " ");
        q.offer(30);
        System.out.println(q.poll() + " " + q.poll());
    }
}`, 'false 1 2 3 4\n10 20 30'),
    ],
    dryrun: [
      trace(['Op', 'data', 'head', 'size'], [['offer 1, 2, 3', '[1, 2, 3]', '0', '3'], ['offer 4', 'full → false', '0', '3'], ['poll → 1', '[1, 2, 3]', '1', '2'], ['offer 4', '[4, 2, 3]', '1', '3'], ['poll ×3', '→ 2, 3, 4', '1 → 2 → 0 → 1', '0']]),
      q(output('qu-dry-1', 'What does this print?', 'java.util.Deque<Integer> d = new java.util.ArrayDeque<>();\nd.offerLast(1); d.offerLast(2); d.offerFirst(0);\nSystem.out.println(d.pollLast() + " " + d.peekFirst());', '2 0', 'Deque is 0, 1, 2; take 2 from the back; 0 is at the front.', 'queues')),
    ],
    complexity: [p('Circular buffer: O(1) per operation. Two-stack queue: amortised O(1) (each element moves at most once). Space O(n).')],
    practise: [
      q(choice('qu-p-1', 'Why is the two-stack queue amortised O(1)?', ['Stacks are fast', 'Each element is moved from in to out at most once', 'It never moves elements', 'It is O(n)'], 1, 'Total moves ≤ total offers.', 'queues')),
      q(choice('qu-p-2', 'In a circular buffer of capacity 5 with head = 3 and size = 4, the next offer goes to index…', ['7', '2', '4', '0'], 1, '(3 + 4) % 5 = 2.', 'queues')),
    ],
  },
  mistakes: [
    'Using ArrayList.remove(0) as poll.',
    'Forgetting % capacity when wrapping.',
    'Moving elements between stacks when out is not empty (breaks order).',
  ],
  interview: [{ q: 'Implement a stack using queues?', a: 'On push, offer the new item, then rotate the queue size − 1 times so it’s at the front; pop is a poll. Push O(n), pop O(1).' }],
  problems: [
    problem({
      id: 'qu-recent', title: 'Recent requests', difficulty: 'easy', concepts: ['queues'],
      statement: 'times is increasing. For each time t, return how many requests happened in [t − 3000, t] (including this one).',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'recentCounts', params: [['times', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[1, 100, 3001, 3002]], expect: [1, 2, 3, 3], sample: true }, { args: [[5]], expect: [1] }, { args: [[1, 2, 3]], expect: [1, 2, 3] },
        { args: [[1, 5000, 10000]], expect: [1, 1, 1] }, { args: [[0, 3000, 3001]], expect: [1, 2, 2] },
      ],
      hints: ['Old requests leave from the front.', 'offer t; poll while the front < t − 3000.', 'The queue size is the answer.'],
      approaches: [{ title: 'Sliding queue', idea: 'Drop expired times from the front.', code: String.raw`import java.util.*;

class Solution {
    public int[] recentCounts(int[] times) {
        Deque<Integer> q = new ArrayDeque<>();
        int[] out = new int[times.length];
        for (int i = 0; i < times.length; i++) {
            q.offer(times[i]);
            while (q.peek() < times[i] - 3000) q.poll();
            out[i] = q.size();
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'qu-two-stacks', title: 'Queue from two stacks', difficulty: 'easy', concepts: ['queues', 'stacks'],
      statement: 'Using only two stacks, run ops "push x" (enqueue), "pop" (dequeue) and "peek". Return the results of pop and peek, in order. pop/peek are only called on a non-empty queue.',
      constraints: ['1 ≤ ops ≤ 10⁴'],
      sig: { name: 'run', params: [['ops', 'String[]']], returns: 'int[]' },
      tests: [
        { args: [['push 1', 'push 2', 'peek', 'pop', 'push 3', 'pop', 'pop']], expect: [1, 1, 2, 3], sample: true }, { args: [['push 9', 'pop']], expect: [9] },
        { args: [['push 1', 'push 2', 'push 3', 'pop', 'push 4', 'pop', 'pop', 'pop']], expect: [1, 2, 3, 4] }, { args: [['push 5', 'peek', 'peek']], expect: [5, 5] },
        { args: [['push -1', 'push 0', 'pop', 'peek']], expect: [-1, 0] },
      ],
      hints: ['in receives pushes.', 'out serves pops and peeks.', 'Refill out from in only when out is empty.'],
      approaches: [{ title: 'Lazy transfer', idea: 'Reverse in into out only when needed.', code: String.raw`import java.util.*;

class Solution {
    public int[] run(String[] ops) {
        Deque<Integer> in = new ArrayDeque<>(), out = new ArrayDeque<>();
        List<Integer> res = new ArrayList<>();
        for (String op : ops) {
            if (op.startsWith("push")) { in.push(Integer.parseInt(op.substring(5))); continue; }
            if (out.isEmpty()) while (!in.isEmpty()) out.push(in.pop());
            res.add(op.equals("pop") ? out.pop() : out.peek());
        }
        int[] r = new int[res.size()];
        for (int i = 0; i < r.length; i++) r[i] = res.get(i);
        return r;
    }
}`, time: 'O(1) amortised per op', space: 'O(n)' }],
      expected: { time: 'O(1) amortised', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('qu-a-1', 'A queue is…', ['LIFO', 'FIFO', 'sorted', 'a heap'], 1, 'First in, first out.', 'queues'),
      choice('qu-a-2', 'Which is O(1) for removing from the front?', ['ArrayList.remove(0)', 'ArrayDeque.poll()', 'Arrays.copyOfRange', 'String.substring(1)'], 1, 'Circular buffer inside.', 'queues'),
      output('qu-a-3', 'What does this print?', 'java.util.Queue<String> q = new java.util.ArrayDeque<>();\nq.offer("a"); q.offer("b"); q.poll(); q.offer("c");\nSystem.out.println(q);', '[b, c]', 'a left first.', 'queues'),
      choice('qu-a-4', 'poll() on an empty ArrayDeque…', ['throws', 'returns null', 'returns 0', 'blocks'], 1, 'remove() would throw instead.', 'queues'),
    ],
    problems: ['qu-recent'],
  },
  takeaways: [
    'Queue: offer at the back, poll from the front.',
    'Circular buffers make both ends O(1).',
    'ArrayDeque is the queue, the stack and the deque.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §1.3 (Queues)' }],
}

export const monotonicStack: Topic = {
  id: 'monotonic-stack',
  title: 'Monotonic stack',
  summary: 'Keep a stack whose values stay increasing (or decreasing) to find the next greater or smaller element for every position in O(n).',
  tagline: 'Pop everything smaller',
  hook: { big: 'O(n)', small: 'next-greater for every element, though it looks like it needs nested loops.' },
  terms: [
    { term: 'Monotonic stack', def: 'A stack kept in sorted order by popping anything that breaks it.' },
    { term: 'Next greater element', def: 'The first element to the right that is larger.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['stacks'],
  objectives: [
    'Find next greater/smaller elements in O(n)',
    'Store indices to compute distances',
    'Solve largest rectangle in a histogram',
  ],
  concepts: ['stacks', 'monotonic-stack'],
  steps: {
    understand: [
      p('Scan left to right, keeping indices of elements still waiting for a greater value. When a[i] arrives, every waiting element smaller than a[i] has found its answer: pop it and record i. Then push i. The stack’s values are always decreasing.'),
      table(['Want', 'Stack keeps', 'Pop while'], [
        ['Next greater', 'decreasing values', 'a[top] < a[i]'],
        ['Next smaller', 'increasing values', 'a[top] > a[i]'],
        ['Previous greater', 'decreasing; answer is the top after popping', 'a[top] ≤ a[i]'],
      ]),
      key('Why O(n)', 'Each index is pushed once and popped at most once, so the inner while loops do n pops in total.'),
    ],
    logic: [
      ul([
        'Push indices, not values: you often need distances (i − top).',
        'Whatever is left on the stack at the end has no answer (−1).',
        'Circular arrays: loop twice (i from 0 to 2n − 1, use i % n).',
        'Histogram: when a bar is popped, the current i is its right limit and the new top is its left limit.',
      ]),
      warn('Strict vs non-strict', '< vs ≤ in the pop condition decides how equal values are treated. Check the problem’s definition.'),
    ],
    java: [
      java('Next greater element and days to wait', String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[] a = {2, 1, 2, 4, 3};
        int[] next = new int[a.length];
        Arrays.fill(next, -1);
        Deque<Integer> st = new ArrayDeque<>();
        for (int i = 0; i < a.length; i++) {
            while (!st.isEmpty() && a[st.peek()] < a[i]) next[st.pop()] = a[i];
            st.push(i);
        }
        System.out.println(Arrays.toString(next));

        int[] temps = {73, 74, 75, 71, 69, 72, 76, 73};
        int[] wait = new int[temps.length];
        st.clear();
        for (int i = 0; i < temps.length; i++) {
            while (!st.isEmpty() && temps[st.peek()] < temps[i]) { int j = st.pop(); wait[j] = i - j; }
            st.push(i);
        }
        System.out.println(Arrays.toString(wait));
    }
}`, '[4, 2, 4, -1, -1]\n[1, 1, 4, 2, 1, 1, 0, 0]'),
    ],
    dryrun: [
      trace(['i', 'a[i]', 'Popped (answer = a[i])', 'Stack (values) after'], [['0', '2', '–', '[2]'], ['1', '1', '–', '[2, 1]'], ['2', '2', '1', '[2, 2]'], ['3', '4', '2, 2', '[4]'], ['4', '3', '–', '[4, 3]']], 'next greater for [2, 1, 2, 4, 3]'),
      q(choice('mst-dry-1', 'Why is the first 2 not popped when the second 2 arrives?', ['Bug', 'The condition is strict (<): equal isn’t greater', 'Stacks can’t hold duplicates', 'It is popped'], 1, 'Next greater means strictly larger.', 'monotonic-stack')),
    ],
    complexity: [p('O(n) time (each index pushed and popped once), O(n) space.')],
    practise: [
      q(choice('mst-p-1', 'For next smaller element, the stack’s values are kept…', ['decreasing', 'increasing', 'random', 'sorted descending by index'], 1, 'Pop while the top is bigger than a[i].', 'monotonic-stack')),
      q(choice('mst-p-2', 'Next greater in a circular array: you…', ['sort first', 'loop over 2n indices with i % n', 'use a queue', 'reverse the array'], 1, 'The second lap lets late elements see early ones.', 'monotonic-stack')),
    ],
  },
  mistakes: [
    'Pushing values when you need indices.',
    'Wrong strictness for equal values.',
    'Forgetting that leftover stack entries have no answer.',
  ],
  interview: [{ q: 'Largest rectangle in a histogram?', a: 'Increasing stack of indices; when a bar is popped, its width is i − newTop − 1 and its height is its own. O(n).' }],
  problems: [
    problem({
      id: 'mst-daily', title: 'Days until warmer', difficulty: 'medium', concepts: ['monotonic-stack'],
      statement: 'For each day, return how many days until a strictly warmer temperature, or 0 if none.',
      constraints: ['1 ≤ n ≤ 10⁵'],
      sig: { name: 'dailyTemperatures', params: [['t', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[73, 74, 75, 71, 69, 72, 76, 73]], expect: [1, 1, 4, 2, 1, 1, 0, 0], sample: true }, { args: [[30, 40, 50, 60]], expect: [1, 1, 1, 0] },
        { args: [[30, 60, 90]], expect: [1, 1, 0] }, { args: [[50, 50, 50]], expect: [0, 0, 0], note: 'equal is not warmer' }, { args: [[90, 80, 70, 100]], expect: [3, 2, 1, 0] },
      ],
      hints: ['Days waiting for a warmer day sit on a stack (as indices).', 'When today is warmer than the top, the top’s wait is today − top.', 'Pop while warmer, then push today.'],
      approaches: [{ title: 'Decreasing stack of indices', idea: 'Each day is resolved when it’s popped.', code: String.raw`import java.util.*;

class Solution {
    public int[] dailyTemperatures(int[] t) {
        int[] out = new int[t.length];
        Deque<Integer> st = new ArrayDeque<>();
        for (int i = 0; i < t.length; i++) {
            while (!st.isEmpty() && t[st.peek()] < t[i]) { int j = st.pop(); out[j] = i - j; }
            st.push(i);
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'mst-histogram', title: 'Largest rectangle in a histogram', difficulty: 'hard', concepts: ['monotonic-stack'],
      statement: 'h[i] is the height of a bar of width 1. Return the area of the largest rectangle that fits inside the histogram.',
      constraints: ['1 ≤ n ≤ 10⁵', '0 ≤ h[i] ≤ 10⁴'],
      sig: { name: 'largestRectangle', params: [['h', 'int[]']], returns: 'int' },
      tests: [
        { args: [[2, 1, 5, 6, 2, 3]], expect: 10, sample: true }, { args: [[2, 4]], expect: 4 }, { args: [[5]], expect: 5 },
        { args: [[1, 1, 1, 1]], expect: 4 }, { args: [[6, 2, 5, 4, 5, 1, 6]], expect: 12 },
      ],
      hints: ['For each bar, the widest rectangle of its height stretches to the nearest shorter bar on each side.', 'An increasing stack finds both limits: popping happens when a shorter bar arrives.', 'Width = i − (new top) − 1; push a sentinel height 0 at the end to flush the stack.'],
      approaches: [{ title: 'Increasing stack', idea: 'Each bar’s area is settled when it’s popped.', code: String.raw`import java.util.*;

class Solution {
    public int largestRectangle(int[] h) {
        Deque<Integer> st = new ArrayDeque<>();
        int best = 0;
        for (int i = 0; i <= h.length; i++) {
            int cur = i == h.length ? 0 : h[i];
            while (!st.isEmpty() && h[st.peek()] > cur) {
                int height = h[st.pop()];
                int left = st.isEmpty() ? -1 : st.peek();
                best = Math.max(best, height * (i - left - 1));
            }
            st.push(i);
        }
        return best;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'mst-circular', title: 'Next greater in a circle', difficulty: 'medium', concepts: ['monotonic-stack'],
      statement: 'a is circular (after the last element comes the first). For each element, return the next strictly greater value going forward, or −1.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'nextGreater', params: [['a', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[1, 2, 1]], expect: [2, -1, 2], sample: true }, { args: [[1, 2, 3, 4, 3]], expect: [2, 3, 4, -1, 4] }, { args: [[5]], expect: [-1] },
        { args: [[3, 3, 3]], expect: [-1, -1, -1] }, { args: [[5, 4, 3, 2, 1]], expect: [-1, 5, 5, 5, 5] },
      ],
      hints: ['Walk the array twice.', 'Use i % n; only push indices during the first lap.', 'Fill answers whenever a bigger value pops an index.'],
      approaches: [{ title: 'Two laps', idea: 'The second lap lets the end see the start.', code: String.raw`import java.util.*;

class Solution {
    public int[] nextGreater(int[] a) {
        int n = a.length;
        int[] out = new int[n];
        Arrays.fill(out, -1);
        Deque<Integer> st = new ArrayDeque<>();
        for (int i = 0; i < 2 * n; i++) {
            int x = a[i % n];
            while (!st.isEmpty() && a[st.peek()] < x) out[st.pop()] = x;
            if (i < n) st.push(i);
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('mst-a-1', 'A monotonic stack solution is O(n) because…', ['the stack is small', 'each index is pushed and popped at most once', 'it sorts', 'it uses binary search'], 1, 'Total pops ≤ n.', 'monotonic-stack'),
      choice('mst-a-2', 'For next greater element, you pop while…', ['a[top] > a[i]', 'a[top] < a[i]', 'the stack is full', 'i is even'], 1, 'Smaller waiting elements found their answer.', 'monotonic-stack'),
      output('mst-a-3', 'What does this print?', 'int[] a = {4, 5, 2, 25};\nint[] next = {-1, -1, -1, -1};\njava.util.Deque<Integer> st = new java.util.ArrayDeque<>();\nfor (int i = 0; i < 4; i++) { while (!st.isEmpty() && a[st.peek()] < a[i]) next[st.pop()] = a[i]; st.push(i); }\nSystem.out.println(java.util.Arrays.toString(next));', '[5, 25, 25, -1]', '4→5, 5→25, 2→25, 25 has none.', 'monotonic-stack'),
      choice('mst-a-4', 'Why store indices instead of values?', ['Less memory', 'To compute distances and handle duplicates', 'Java requires it', 'Values can’t be stored'], 1, 'You often need i − j.', 'monotonic-stack'),
    ],
    problems: ['mst-daily'],
  },
  takeaways: [
    'Pop while the new element resolves the top; then push.',
    'Each index in and out once: O(n).',
    'Store indices; mind strict vs non-strict comparisons.',
  ],
  sources: [{ title: 'LeetCode 739 / 84 / 503 (classic problems)', url: 'https://leetcode.com/problems/daily-temperatures/' }],
}

export const monotonicQueue: Topic = {
  id: 'monotonic-queue',
  title: 'Monotonic queue',
  summary: 'A deque kept in decreasing order gives the maximum of every sliding window in O(n) total.',
  tagline: 'The window’s max, always at the front',
  hook: { big: 'O(n)', small: 'for every window maximum, instead of O(n · k).' },
  terms: [
    { term: 'Monotonic deque', def: 'A deque of indices whose values decrease from front to back.' },
    { term: 'Expired', def: 'An index that has slid out of the window.' },
  ],
  minutes: 25,
  difficulty: 'hard',
  prerequisites: ['monotonic-stack', 'fixed-window', 'queues'],
  objectives: [
    'Compute sliding-window maximums in O(n)',
    'Remove expired indices from the front',
    'Adapt it to minimums',
  ],
  concepts: ['monotonic-queue', 'sliding-window'],
  steps: {
    understand: [
      p('When a new value arrives, any older value smaller than it can never be a window maximum again (the new one is bigger and stays longer). Remove those from the back, push the new index, and drop the front if it has left the window. The front is always the current maximum.'),
      key('Two kinds of removal', 'Back: values beaten by the newcomer. Front: indices older than i − k + 1.'),
    ],
    logic: [
      ul([
        'for i: while back value ≤ a[i], pollLast; offerLast(i).',
        'if front index ≤ i − k, pollFirst.',
        'if i ≥ k − 1, the answer for this window is a[front].',
        'For minimums, flip the comparison.',
      ]),
      warn('Store indices', 'With values you can’t tell when the front has expired.'),
    ],
    java: [
      java('Sliding window maximum', String.raw`import java.util.*;

public class Main {
    static int[] maxWindow(int[] a, int k) {
        int[] out = new int[a.length - k + 1];
        Deque<Integer> dq = new ArrayDeque<>();
        for (int i = 0; i < a.length; i++) {
            while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();
            dq.offerLast(i);
            if (dq.peekFirst() <= i - k) dq.pollFirst();
            if (i >= k - 1) out[i - k + 1] = a[dq.peekFirst()];
        }
        return out;
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(maxWindow(new int[]{1, 3, -1, -3, 5, 3, 6, 7}, 3)));
        System.out.println(Arrays.toString(maxWindow(new int[]{9, 8, 7}, 1)));
    }
}`, '[3, 3, 5, 5, 6, 7]\n[9, 8, 7]'),
    ],
    dryrun: [
      trace(['i', 'a[i]', 'Deque values (front → back)', 'Max'], [['0', '1', '[1]', '–'], ['1', '3', '[3]', '–'], ['2', '−1', '[3, −1]', '3'], ['3', '−3', '[3, −1, −3]', '3'], ['4', '5', '[5]', '5'], ['5', '3', '[5, 3]', '5'], ['6', '6', '[6]', '6'], ['7', '7', '[7]', '7']], 'k = 3'),
      q(choice('mq-dry-1', 'When 5 arrives at i = 4, why are 3, −1, −3 all removed?', ['They expired', 'They are smaller than 5 and older, so never a max again', 'The deque is full', 'Random'], 1, 'Beaten from the back.', 'monotonic-queue')),
    ],
    complexity: [p('Each index enters and leaves the deque once: O(n) time, O(k) space.')],
    practise: [
      q(choice('mq-p-1', 'The deque’s values from front to back are…', ['increasing', 'decreasing', 'random', 'equal'], 1, 'The front is the maximum.', 'monotonic-queue')),
      q(choice('mq-p-2', 'For sliding-window minimums, pop from the back while…', ['a[back] ≤ a[i]', 'a[back] ≥ a[i]', 'the deque is full', 'never'], 1, 'Flip the comparison.', 'monotonic-queue')),
    ],
  },
  mistakes: [
    'Storing values instead of indices.',
    'Forgetting to expire the front.',
    'Using a heap and getting O(n log n) (fine, but slower).',
  ],
  interview: [{ q: 'Shortest subarray with sum ≥ k when values can be negative?', a: 'Prefix sums with a monotonic increasing deque of indices: pop the front while it gives a valid sum, pop the back while its prefix is ≥ the current one. O(n).' }],
  problems: [
    problem({
      id: 'mq-window-max', title: 'Sliding window maximum', difficulty: 'hard', concepts: ['monotonic-queue'],
      statement: 'Return the maximum of every window of k consecutive elements.',
      constraints: ['1 ≤ k ≤ n ≤ 10⁵'],
      sig: { name: 'maxSlidingWindow', params: [['a', 'int[]'], ['k', 'int']], returns: 'int[]' },
      tests: [
        { args: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expect: [3, 3, 5, 5, 6, 7], sample: true }, { args: [[1], 1], expect: [1] }, { args: [[4, 2], 2], expect: [4] },
        { args: [[1, 2, 3, 4], 2], expect: [2, 3, 4] }, { args: [[5, 5, 5, 1], 3], expect: [5, 5] },
      ],
      hints: ['Keep indices in a deque with decreasing values.', 'Pop smaller-or-equal values from the back before pushing i.', 'Expire the front when it’s ≤ i − k; the front is the window max.'],
      approaches: [{ title: 'Monotonic deque', idea: 'Front is always the max of the window.', code: String.raw`import java.util.*;

class Solution {
    public int[] maxSlidingWindow(int[] a, int k) {
        int[] out = new int[a.length - k + 1];
        Deque<Integer> dq = new ArrayDeque<>();
        for (int i = 0; i < a.length; i++) {
            while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();
            dq.offerLast(i);
            if (dq.peekFirst() <= i - k) dq.pollFirst();
            if (i >= k - 1) out[i - k + 1] = a[dq.peekFirst()];
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(k)' }],
      expected: { time: 'O(n)', space: 'O(k)' },
    }),
    problem({
      id: 'mq-window-min', title: 'Sliding window minimum', difficulty: 'medium', concepts: ['monotonic-queue'],
      statement: 'Return the minimum of every window of k consecutive elements.',
      constraints: ['1 ≤ k ≤ n ≤ 10⁵'],
      sig: { name: 'minWindow', params: [['a', 'int[]'], ['k', 'int']], returns: 'int[]' },
      tests: [
        { args: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expect: [-1, -3, -3, -3, 3, 3], sample: true }, { args: [[2], 1], expect: [2] }, { args: [[4, 2, 12, 3], 2], expect: [2, 2, 3] },
        { args: [[5, 4, 3, 2, 1], 5], expect: [1] }, { args: [[1, 1, 1], 2], expect: [1, 1] },
      ],
      hints: ['Same as the maximum, with the comparison flipped.', 'Pop from the back while a[back] ≥ a[i].', 'The front is the window minimum.'],
      approaches: [{ title: 'Increasing deque', idea: 'Front holds the minimum.', code: String.raw`import java.util.*;

class Solution {
    public int[] minWindow(int[] a, int k) {
        int[] out = new int[a.length - k + 1];
        Deque<Integer> dq = new ArrayDeque<>();
        for (int i = 0; i < a.length; i++) {
            while (!dq.isEmpty() && a[dq.peekLast()] >= a[i]) dq.pollLast();
            dq.offerLast(i);
            if (dq.peekFirst() <= i - k) dq.pollFirst();
            if (i >= k - 1) out[i - k + 1] = a[dq.peekFirst()];
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(k)' }],
      expected: { time: 'O(n)', space: 'O(k)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('mq-a-1', 'Sliding-window maximum with a monotonic deque costs…', ['O(n · k)', 'O(n log k)', 'O(n)', 'O(k)'], 2, 'Each index in and out once.', 'monotonic-queue'),
      choice('mq-a-2', 'When does the front get removed?', ['When a bigger value arrives', 'When its index leaves the window', 'Never', 'Every step'], 1, 'Front removal is for expiry.', 'monotonic-queue'),
      output('mq-a-3', 'What does this print?', 'int[] a = {2, 1, 3};\njava.util.Deque<Integer> dq = new java.util.ArrayDeque<>();\nfor (int i = 0; i < 3; i++) { while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast(); dq.offerLast(i); }\nSystem.out.println(dq.size() + " " + a[dq.peekFirst()]);', '1 3', '3 beat both earlier values.', 'monotonic-queue'),
      choice('mq-a-4', 'A heap could also give window maximums. Its cost is…', ['O(n)', 'O(n log n) (or n log k)', 'O(n²)', 'O(1)'], 1, 'Each insert and lazy removal is logarithmic.', 'monotonic-queue'),
    ],
    problems: ['mq-window-max'],
  },
  takeaways: [
    'Deque of indices with decreasing values: the front is the max.',
    'Pop beaten values from the back, expired ones from the front.',
    'O(n) total.',
  ],
  sources: [{ title: 'LeetCode 239 (classic problem)', url: 'https://leetcode.com/problems/sliding-window-maximum/' }],
}

export const STACKS_QUEUES = [stacks, stackApplications, queues, monotonicStack, monotonicQueue]
