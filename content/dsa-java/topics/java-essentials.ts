import type { Topic } from '@/lib/learn/types'

import { choice, java, key, multi, ol, order, output, p, problem, q, show, table, tip, trace, ul, warn } from '../kit'

export const javaFirstProgram: Topic = {
  id: 'java-first-program',
  title: 'Your first Java program',
  summary: 'The shape of every Java program: a class, a main method, statements, and printing.',
  tagline: 'class, main, println',
  hook: { big: '1 class', small: 'and one main method are all a program needs.' },
  terms: [
    { term: 'class', def: 'A container for code. Every Java file has at least one.' },
    { term: 'main', def: 'The method Java runs first: public static void main(String[] args).' },
    { term: 'Statement', def: 'One instruction, ending in a semicolon.' },
    { term: 'Variable', def: 'A named box with a type: int year = 2026;' },
  ],
  minutes: 20,
  difficulty: 'beginner',
  prerequisites: ['how-to-learn'],
  objectives: [
    'Write a class with a main method that compiles and runs',
    'Declare variables with a type and print them',
    'Join text and numbers with + and know when + adds instead',
  ],
  concepts: ['java-syntax', 'variables', 'printing'],
  steps: {
    understand: [
      p('Java runs inside a class. When you press Run, Java looks for a method called main and runs its statements top to bottom, one at a time.'),
      p('A variable is a named box with a type. The type says what fits in it: int for whole numbers, double for decimals, String for text, boolean for true/false.'),
      key('Types are fixed', 'Once declared as int, a variable holds whole numbers forever. Java checks this before running, so many mistakes show up as compile errors, not wrong answers.'),
    ],
    logic: [
      ol([
        'public class Main { … } wraps everything.',
        'public static void main(String[] args) { … } is where running starts.',
        'Each statement ends with ;',
        'System.out.println(x) prints x and a new line. print(x) prints without one.',
        '"text" + value joins them into one String.',
      ], 'The parts'),
      warn('+ means two things', '"Sum: " + 2 + 3 prints "Sum: 23" (text first, so it joins). "Sum: " + (2 + 3) prints "Sum: 5". Arithmetic happens left to right until a String appears.'),
    ],
    java: [
      java('Variables and printing', String.raw`public class Main {
    public static void main(String[] args) {
        String name = "Asha";
        int year = 2026;
        System.out.println("Hi " + name);
        System.out.println("Next year: " + (year + 1));
        System.out.print("no newline, ");
        System.out.println("then one");
    }
}`, 'Hi Asha\nNext year: 2027\nno newline, then one'),
      tip('Comments', 'Anything after // on a line is ignored by Java. Use comments to say why, not what.'),
    ],
    dryrun: [
      p('Follow the variables line by line.'),
      trace(['Line', 'name', 'year', 'Printed'], [
        ['String name = "Asha";', 'Asha', '–', ''],
        ['int year = 2026;', 'Asha', '2026', ''],
        ['println("Hi " + name)', 'Asha', '2026', 'Hi Asha'],
        ['println("Next year: " + (year + 1))', 'Asha', '2026', 'Next year: 2027'],
      ]),
      q(output('jfp-dry-1', 'What does this print?', 'int a = 4;\nint b = a * 2;\na = 10;\nSystem.out.println(a + b);', '18', 'b was set to 8 when a was 4. Changing a later doesn’t change b: 10 + 8 = 18.', 'variables')),
    ],
    complexity: [
      p('Each statement here runs once, so the program does a fixed amount of work: constant time, O(1). Loops, coming soon, are what make work grow with the input.'),
    ],
    practise: [
      q(output('jfp-p-1', 'What does this print?', 'System.out.println("Sum: " + 2 + 3);', 'Sum: 23', 'Left to right: "Sum: " + 2 is the text "Sum: 2", then + 3 joins "3".', 'printing')),
      q(choice('jfp-p-2', 'Which line declares a whole-number variable correctly?', ['int count = 5;', 'int count = 5.5;', 'count int = 5;', 'int count = "5";'], 0, 'Type first, then name, then the value. 5.5 isn’t whole and "5" is text.', 'variables')),
    ],
  },
  mistakes: [
    'Forgetting the semicolon at the end of a statement.',
    'Naming the file differently from the public class.',
    'Expecting "a" + 1 + 2 to print a3 (it prints a12).',
  ],
  interview: [
    { q: 'Why is main static?', a: 'Java calls it before any object exists, so it must belong to the class itself, not to an object.' },
  ],
  problems: [
    problem({
      id: 'jfp-greet',
      title: 'Say hello',
      difficulty: 'beginner',
      concepts: ['printing', 'variables'],
      statement: 'Return the greeting "Hello, NAME!" for the given name. For "Asha", return "Hello, Asha!".',
      constraints: ['0 ≤ name.length ≤ 50'],
      sig: { name: 'greet', params: [['name', 'String']], returns: 'String' },
      tests: [
        { args: ['Asha'], expect: 'Hello, Asha!', sample: true },
        { args: ['Ravi'], expect: 'Hello, Ravi!' },
        { args: [''], expect: 'Hello, !', note: 'empty name' },
        { args: ['Kadamly'], expect: 'Hello, Kadamly!' },
        { args: ['a b'], expect: 'Hello, a b!' },
      ],
      hints: ['Strings join with +.', 'Join three pieces: "Hello, ", the name, and "!".', 'return "Hello, " + name + "!";'],
      approaches: [{ title: 'Join the pieces', idea: 'Concatenate with +.', code: String.raw`class Solution {
    public String greet(String name) {
        return "Hello, " + name + "!";
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'jfp-seconds',
      title: 'Total seconds',
      difficulty: 'beginner',
      concepts: ['variables', 'arithmetic'],
      statement: 'Given hours, minutes and seconds, return the total number of seconds.',
      constraints: ['0 ≤ h ≤ 23', '0 ≤ m, s ≤ 59'],
      sig: { name: 'totalSeconds', params: [['h', 'int'], ['m', 'int'], ['s', 'int']], returns: 'int' },
      tests: [
        { args: [1, 0, 0], expect: 3600, sample: true },
        { args: [0, 1, 1], expect: 61, sample: true },
        { args: [0, 0, 0], expect: 0 },
        { args: [2, 30, 15], expect: 9015 },
        { args: [23, 59, 59], expect: 86399, note: 'the last second of a day' },
      ],
      hints: ['An hour is 60 minutes, a minute is 60 seconds.', 'Convert hours and minutes to seconds, then add.', 'return h * 3600 + m * 60 + s;'],
      approaches: [{ title: 'Convert and add', idea: 'h × 3600 + m × 60 + s.', code: String.raw`class Solution {
    public int totalSeconds(int h, int m, int s) {
        return h * 3600 + m * 60 + s;
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('jfp-a-1', 'Where does a Java program start running?', ['The first line of the file', 'The main method', 'The class constructor', 'Any static method'], 1, 'Java calls public static void main(String[] args).', 'java-syntax'),
      output('jfp-a-2', 'What does this print?', 'System.out.println(1 + 2 + "3" + 4 + 5);', '3345', '1 + 2 = 3 first, then text starts: "3" + "3" + "4" + "5".', 'printing'),
      choice('jfp-a-3', 'Which type holds true or false?', ['int', 'String', 'boolean', 'char'], 2, 'boolean has exactly two values.', 'variables'),
      output('jfp-a-4', 'What does this print?', 'System.out.print("a");\nSystem.out.print("b");\nSystem.out.println("c");', 'abc', 'print adds no newline, so all three land on one line.', 'printing'),
    ],
    problems: ['jfp-seconds'],
  },
  takeaways: [
    'A program is a class with a main method; statements end in ;',
    'Variables have a fixed type: int, double, boolean, char, String.',
    'With +, arithmetic happens until text appears, then everything joins.',
  ],
  sources: [{ title: 'The Java Tutorials: Getting Started', url: 'https://docs.oracle.com/javase/tutorial/getStarted/' }],
}

export const primitiveTypes: Topic = {
  id: 'primitive-types',
  title: 'Primitive types and overflow',
  summary: 'int, long, double, char and boolean: their ranges, integer division, casting, and the overflow bug.',
  tagline: 'Every number has a limit',
  hook: { big: '2,147,483,647', small: 'is the largest int. Add 1 and it wraps to a negative.' },
  terms: [
    { term: 'Primitive', def: 'A plain value (not an object): int, long, double, char, boolean and a few more.' },
    { term: 'Overflow', def: 'A result too big for its type; Java wraps it around silently.' },
    { term: 'Cast', def: 'Converting a value to another type: (long) x, (int) 3.9.' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: ['java-first-program'],
  objectives: [
    'Pick int, long or double from the size of the numbers',
    'Spot int overflow and fix it with long',
    'Predict integer division and casts',
  ],
  concepts: ['types', 'overflow', 'casting'],
  steps: {
    understand: [
      table(['Type', 'Holds', 'Range'], [
        ['int', 'whole numbers', 'about ±2.1 × 10⁹'],
        ['long', 'whole numbers', 'about ±9.2 × 10¹⁸'],
        ['double', 'decimals', '±1.8 × 10³⁰⁸, about 15 digits exact'],
        ['char', 'one character', 'a Unicode code unit, e.g. \'A\' = 65'],
        ['boolean', 'true / false', '–'],
      ]),
      key('Overflow is silent', 'Integer.MAX_VALUE + 1 doesn’t crash: it becomes Integer.MIN_VALUE. In DSA problems, sums and products of big inputs often need long.'),
    ],
    logic: [
      ul([
        'int / int is integer division: 7 / 2 is 3 (the decimal part is dropped).',
        'If either side is a double, the result is a double: 7 / 2.0 is 3.5.',
        '(int) 3.9 is 3: casting to int drops the decimals (toward zero).',
        '(long) a * b casts a first, so the multiplication happens in long.',
        'char is a number underneath: \'A\' + 1 is 66; (char) 66 is \'B\'.',
      ], 'Rules to remember'),
      warn('Cast too late', '(long) (a * b) multiplies in int first, overflows, then widens the wrong answer. Write (long) a * b.'),
      tip('Decimals are approximate', '0.1 + 0.2 is 0.30000000000000004 in a double. Never compare doubles with ==; use Math.abs(x − y) < 1e-9.'),
    ],
    java: [
      java('Limits, division and casts', String.raw`public class Main {
    public static void main(String[] args) {
        int big = Integer.MAX_VALUE;
        System.out.println(big);              // 2147483647
        System.out.println(big + 1);          // wraps around
        long safe = (long) big + 1;
        System.out.println(safe);             // 2147483648
        System.out.println(7 / 2);            // integer division
        System.out.println(7 / 2.0);          // double division
        char c = 'A';
        System.out.println(c + 1);            // a number
        System.out.println((char) (c + 1));   // back to a char
    }
}`, '2147483647\n-2147483648\n2147483648\n3\n3.5\n66\nB'),
    ],
    dryrun: [
      trace(['Expression', 'Type used', 'Result'], [
        ['100000 * 100000', 'int', '1410065408 (overflow)'],
        ['(long) 100000 * 100000', 'long', '10000000000'],
        ['5 / 2', 'int', '2'],
        ['5 / 2.0', 'double', '2.5'],
        ['(int) -3.7', 'int', '-3'],
      ]),
      q(output('pt-dry-1', 'What does this print?', 'int x = 9;\nSystem.out.println(x / 2 * 2);', '8', '9 / 2 is 4 (integer division), then 4 × 2 is 8.', 'types')),
    ],
    complexity: [
      p('Arithmetic on primitives takes constant time, O(1). An int uses 4 bytes, a long 8, a double 8. An array of a million ints is about 4 MB.'),
    ],
    practise: [
      q(choice('pt-p-1', 'n can be up to 10⁵. Which type is safe for n × n?', ['int', 'long', 'char', 'boolean'], 1, '10⁵ × 10⁵ = 10¹⁰, more than int’s 2.1 × 10⁹.', 'overflow')),
      q(output('pt-p-2', 'What does this print?', 'System.out.println((int) 7.99);', '7', 'Casting to int drops the decimal part.', 'casting')),
    ],
  },
  mistakes: [
    'Summing many large ints into an int: use long.',
    'Writing (long) (a * b) instead of (long) a * b.',
    'Comparing doubles with ==.',
    'Expecting 1 / 2 to be 0.5.',
  ],
  interview: [
    { q: 'When do you use long instead of int?', a: 'When a value can pass about 2 × 10⁹: big sums, products, or counts like n² with n ≥ 50,000.' },
  ],
  problems: [
    problem({
      id: 'pt-safe-sum',
      title: 'Add without overflow',
      difficulty: 'beginner',
      concepts: ['overflow', 'casting'],
      statement: 'Return a + b exactly, even when it doesn’t fit in an int.',
      constraints: ['Integer.MIN_VALUE ≤ a, b ≤ Integer.MAX_VALUE'],
      sig: { name: 'safeSum', params: [['a', 'int'], ['b', 'int']], returns: 'long' },
      tests: [
        { args: [1, 2], expect: 3, sample: true },
        { args: [2147483647, 1], expect: 2147483648, sample: true, note: 'just past the int limit' },
        { args: [-2147483648, -1], expect: -2147483649 },
        { args: [0, 0], expect: 0 },
        { args: [2147483647, 2147483647], expect: 4294967294 },
      ],
      hints: ['a + b is computed as an int before it’s returned.', 'Make one side a long first.', 'return (long) a + b;'],
      approaches: [{ title: 'Widen first', idea: 'Cast one operand to long so the addition is done in long.', code: String.raw`class Solution {
    public long safeSum(int a, int b) {
        return (long) a + b;
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
    problem({
      id: 'pt-average',
      title: 'Exact average',
      difficulty: 'easy',
      concepts: ['types', 'overflow'],
      statement: 'Return the average of a and b as a double, e.g. 1 and 2 give 1.5.',
      constraints: ['Integer.MIN_VALUE ≤ a, b ≤ Integer.MAX_VALUE'],
      sig: { name: 'average', params: [['a', 'int'], ['b', 'int']], returns: 'double' },
      compare: 'float',
      tests: [
        { args: [1, 2], expect: 1.5, sample: true },
        { args: [4, 4], expect: 4 },
        { args: [-3, 4], expect: 0.5 },
        { args: [0, 0], expect: 0 },
        { args: [2147483647, 2147483647], expect: 2147483647, note: 'a + b overflows int' },
      ],
      hints: ['(a + b) / 2 is integer division, and a + b can overflow.', 'Add in long, divide by a double.', 'return ((long) a + b) / 2.0;'],
      approaches: [{ title: 'Long sum, double division', idea: 'Widen before adding, divide by 2.0.', code: String.raw`class Solution {
    public double average(int a, int b) {
        return ((long) a + b) / 2.0;
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
    problem({
      id: 'pt-next-letter',
      title: 'Next letter',
      difficulty: 'easy',
      concepts: ['types', 'casting'],
      statement: 'Given a lowercase letter, return the next one. After \'z\' comes \'a\'.',
      constraints: ['c is between \'a\' and \'z\''],
      sig: { name: 'nextLetter', params: [['c', 'char']], returns: 'char' },
      tests: [
        { args: ['a'], expect: 'b', sample: true },
        { args: ['z'], expect: 'a', sample: true, note: 'wraps around' },
        { args: ['y'], expect: 'z' },
        { args: ['m'], expect: 'n' },
        { args: ['q'], expect: 'r' },
      ],
      hints: ['A char is a number: \'a\' is 97.', 'c − \'a\' is the letter’s position, 0 to 25.', 'return (char) (\'a\' + (c - \'a\' + 1) % 26);'],
      approaches: [{ title: 'Position, plus one, wrap', idea: 'Work with 0–25, add 1 mod 26, turn back into a char.', code: String.raw`class Solution {
    public char nextLetter(char c) {
        return (char) ('a' + (c - 'a' + 1) % 26);
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      output('pt-a-1', 'What does this print?', 'int x = Integer.MAX_VALUE;\nx = x + 1;\nSystem.out.println(x == Integer.MIN_VALUE);', 'true', 'Overflow wraps from the largest int to the smallest.', 'overflow'),
      output('pt-a-2', 'What does this print?', 'System.out.println(10 / 4 + 10 / 4.0);', '4.5', '10 / 4 = 2 (int), 10 / 4.0 = 2.5, sum 4.5.', 'types'),
      choice('pt-a-3', 'Which correctly computes a × b without overflow for ints a, b?', ['(long) (a * b)', '(long) a * b', 'a * b * 1L', 'Math.abs(a * b)'], 1, 'Cast before multiplying. In a * b * 1L, a * b already overflowed.', 'casting'),
      output('pt-a-4', 'What does this print?', "char c = 'a';\nc += 2;\nSystem.out.println(c);", 'c', '\'a\' + 2 is \'c\'; += keeps the char type.', 'types'),
    ],
    problems: ['pt-average'],
  },
  takeaways: [
    'int tops out near 2.1 × 10⁹; long near 9.2 × 10¹⁸.',
    'int / int drops decimals; add a double to get them.',
    'Cast before the operation: (long) a * b.',
    'Never compare doubles with ==.',
  ],
  sources: [{ title: 'The Java Tutorials: Primitive Data Types', url: 'https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html' }],
}

export const operators: Topic = {
  id: 'operators',
  title: 'Operators',
  summary: 'Arithmetic, remainder, comparison, logic and bit operators, and the precedence that decides what runs first.',
  tagline: '%, &&, << and friends',
  hook: { big: '-7 % 3', small: 'is −1 in Java, not 2. The sign follows the left side.' },
  terms: [
    { term: '%', def: 'Remainder after integer division: 17 % 5 is 2.' },
    { term: '&&, ||', def: 'Logical and/or that stop early (short-circuit).' },
    { term: 'Bitwise', def: 'Operators on the binary digits: & | ^ ~ << >> >>>.' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: ['primitive-types'],
  objectives: [
    'Use % for even/odd, last digits and wrapping around',
    'Combine conditions with && and || and know short-circuiting',
    'Read compound assignment and increment',
  ],
  concepts: ['operators', 'modulo', 'boolean-logic'],
  steps: {
    understand: [
      table(['Group', 'Operators', 'Example'], [
        ['Arithmetic', '+ − * / %', '17 % 5 → 2'],
        ['Comparison', '== != < <= > >=', '3 < 5 → true'],
        ['Logic', '&& || !', 'x > 0 && x < 10'],
        ['Assignment', '= += −= *= /= ++ −−', 'x += 3'],
        ['Bits', '& | ^ ~ << >> >>>', '1 << 4 → 16'],
      ]),
      key('% is everywhere in DSA', 'n % 2 == 0 tests even. n % 10 is the last digit, n / 10 drops it. (i + 1) % n wraps an index around a circle.'),
    ],
    logic: [
      ul([
        '* / % run before + −; comparisons before && ; && before ||.',
        'a && b skips b when a is false; a || b skips b when a is true. So i < n && a[i] > 0 is safe.',
        'x++ uses x then adds 1; ++x adds 1 then uses x.',
        'For negative n, n % m is negative or zero. Math.floorMod(n, m) is always in 0..m−1.',
      ]),
      warn('== on objects', '== compares numbers fine, but for Strings and other objects it compares references. Use .equals for content.'),
    ],
    java: [
      java('Operators in action', String.raw`public class Main {
    public static void main(String[] args) {
        System.out.println(17 / 5);                  // 3
        System.out.println(17 % 5);                  // 2
        System.out.println(-17 % 5);                 // sign follows the left side
        System.out.println(Math.floorMod(-17, 5));   // always 0..4
        int x = 5;
        x += 3;
        x++;
        System.out.println(x);                       // 9
        System.out.println(x > 5 && x < 10);         // true
        System.out.println(6 & 3);                   // 110 & 011 = 010
        System.out.println(1 << 4);                  // 1 shifted left 4 places
    }
}`, '3\n2\n-2\n3\n9\ntrue\n2\n16'),
    ],
    dryrun: [
      p('Digits of 4728, using % and /.'),
      trace(['n', 'n % 10', 'n / 10'], [['4728', '8', '472'], ['472', '2', '47'], ['47', '7', '4'], ['4', '4', '0']]),
      q(output('op-dry-1', 'What does this print?', 'int i = 3;\nint j = i++ + 10;\nSystem.out.println(i + " " + j);', '4 13', 'i++ gives 3 to the expression (j = 13), then i becomes 4.', 'operators')),
    ],
    complexity: [p('Every operator here is O(1). Bit operators are among the fastest instructions a CPU has.')],
    practise: [
      q(output('op-p-1', 'What does this print?', 'System.out.println(2 + 3 * 4 % 5);', '4', '3 * 4 = 12, 12 % 5 = 2, then 2 + 2 = 4.', 'operators')),
      q(choice('op-p-2', 'a is an array. Which condition never reads past its end?', ['a[i] > 0 && i < a.length', 'i < a.length && a[i] > 0', 'a[i] > 0 || i < a.length', 'Both orders are the same'], 1, '&& stops early: if i < a.length is false, a[i] is never read.', 'boolean-logic')),
    ],
  },
  mistakes: [
    'Testing odd with n % 2 == 1: fails for negative n. Use n % 2 != 0.',
    'Using & or | when you meant && or || (no short-circuit).',
    'Using = (assign) where == (compare) was meant.',
  ],
  interview: [{ q: 'How do you check if n is a power of two?', a: 'n > 0 && (n & (n − 1)) == 0. A power of two has exactly one 1-bit; n − 1 flips it and everything below.' }],
  problems: [
    problem({
      id: 'op-is-even', title: 'Even or odd', difficulty: 'beginner', concepts: ['modulo'],
      statement: 'Return true if n is even.',
      constraints: ['Integer.MIN_VALUE ≤ n ≤ Integer.MAX_VALUE'],
      sig: { name: 'isEven', params: [['n', 'int']], returns: 'boolean' },
      tests: [
        { args: [4], expect: true, sample: true }, { args: [7], expect: false, sample: true },
        { args: [0], expect: true }, { args: [-6], expect: true, note: 'negative even' }, { args: [-3], expect: false, note: 'negative odd: -3 % 2 is -1' },
      ],
      hints: ['Even numbers leave no remainder when divided by 2.', 'Use %.', 'return n % 2 == 0;'],
      approaches: [{ title: 'Remainder', idea: 'n % 2 == 0.', code: String.raw`class Solution {
    public boolean isEven(int n) {
        return n % 2 == 0;
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
    problem({
      id: 'op-last-digit', title: 'Last digit', difficulty: 'beginner', concepts: ['modulo'],
      statement: 'Return the last digit of n (0–9), ignoring the sign.',
      constraints: ['Integer.MIN_VALUE ≤ n ≤ Integer.MAX_VALUE'],
      sig: { name: 'lastDigit', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [1234], expect: 4, sample: true }, { args: [-57], expect: 7, sample: true },
        { args: [0], expect: 0 }, { args: [9], expect: 9 }, { args: [-2147483648], expect: 8, note: 'Math.abs(n) would overflow here' },
      ],
      hints: ['n % 10 is the last digit, but negative for negative n.', 'Take % first, then remove the sign.', 'return Math.abs(n % 10);'],
      approaches: [{ title: 'Remainder, then abs', idea: 'n % 10 is in −9..9; Math.abs of that is safe.', code: String.raw`class Solution {
    public int lastDigit(int n) {
        return Math.abs(n % 10);
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
    problem({
      id: 'op-ceil-div', title: 'Round up the division', difficulty: 'easy', concepts: ['operators', 'types'],
      statement: 'Return a / b rounded up, for a ≥ 0 and b > 0. 7 / 2 rounds up to 4. Don’t use doubles.',
      constraints: ['0 ≤ a ≤ 10⁹', '1 ≤ b ≤ 10⁹'],
      sig: { name: 'ceilDiv', params: [['a', 'int'], ['b', 'int']], returns: 'int' },
      tests: [
        { args: [7, 2], expect: 4, sample: true }, { args: [6, 2], expect: 3, sample: true },
        { args: [0, 5], expect: 0 }, { args: [1, 1000], expect: 1 }, { args: [1000000000, 3], expect: 333333334 },
      ],
      hints: ['Integer division rounds down.', 'Add something before dividing so anything with a remainder tips over.', 'return (a + b - 1) / b; (or a / b + (a % b == 0 ? 0 : 1)).'],
      approaches: [{ title: 'Add b − 1', idea: '(a + b − 1) / b rounds up for non-negative a. Here a + b − 1 ≤ 2 × 10⁹ fits in int.', code: String.raw`class Solution {
    public int ceilDiv(int a, int b) {
        return a / b + (a % b == 0 ? 0 : 1);
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      output('op-a-1', 'What does this print?', 'System.out.println(-7 % 3);', '-1', 'Java’s remainder takes the sign of the left side.', 'modulo'),
      output('op-a-2', 'What does this print?', 'int n = 5;\nSystem.out.println((n & 1) == 1);', 'true', 'The lowest bit of an odd number is 1.', 'operators'),
      choice('op-a-3', 'Index i goes round a circle of n seats. Which gives the next seat?', ['i + 1', '(i + 1) % n', '(i % n) + 1', 'i++ % n'], 1, 'After n − 1 comes 0.', 'modulo'),
      output('op-a-4', 'What does this print?', 'int x = 10;\nx -= 3;\nx *= 2;\nSystem.out.println(x);', '14', '10 − 3 = 7, then 7 × 2 = 14.', 'operators'),
    ],
    problems: ['op-ceil-div'],
  },
  takeaways: [
    '% gives the remainder; its sign follows the left operand.',
    '&& and || short-circuit: put the safety check first.',
    'n % 10 is the last digit, n / 10 removes it.',
  ],
  sources: [{ title: 'The Java Tutorials: Operators', url: 'https://docs.oracle.com/javase/tutorial/java/nutsandbolts/operators.html' }],
}

export const controlFlow: Topic = {
  id: 'control-flow',
  title: 'Conditions and loops',
  summary: 'if/else, for, while, break and continue: how code chooses and repeats.',
  tagline: 'Choose, then repeat',
  hook: { big: '3 loops', small: 'for, while and do-while. for is the one you’ll use most.' },
  terms: [
    { term: 'Condition', def: 'A boolean expression that decides which branch runs.' },
    { term: 'Loop', def: 'A block that repeats while its condition is true.' },
    { term: 'break / continue', def: 'Leave the loop now / skip to its next round.' },
  ],
  minutes: 30,
  difficulty: 'beginner',
  prerequisites: ['operators'],
  objectives: [
    'Write if / else if / else chains',
    'Pick for or while and get the bounds right',
    'Use break and continue to stop early or skip',
  ],
  concepts: ['conditions', 'loops'],
  steps: {
    understand: [
      p('if runs a block when its condition is true; else if and else cover the other cases, and exactly one branch runs. A loop repeats a block: for when you know how many times, while when you repeat until something changes.'),
      key('Count the rounds', 'for (int i = 0; i < n; i++) runs exactly n times, with i = 0, 1, …, n − 1. Most array loops look exactly like this.'),
    ],
    logic: [
      ol([
        'for (init; condition; update): init runs once, then check, body, update, check, body…',
        'while (condition): check, body, check, body… It may run zero times.',
        'break leaves the innermost loop at once.',
        'continue skips the rest of this round and goes to the update/check.',
      ]),
      warn('Off by one', 'i <= n runs n + 1 times. On an array of length n, a[n] doesn’t exist.'),
    ],
    java: [
      java('Loops, break and continue', String.raw`public class Main {
    public static void main(String[] args) {
        int sum = 0;
        for (int i = 1; i <= 5; i++) {
            sum += i;
        }
        System.out.println(sum);            // 15

        int n = 90210, digits = 0;
        while (n > 0) {
            n /= 10;
            digits++;
        }
        System.out.println(digits);         // 5

        for (int i = 1; i <= 10; i++) {
            if (i % 2 == 0) continue;       // skip evens
            if (i > 5) break;               // stop after 5
            System.out.println(i);
        }
    }
}`, '15\n5\n1\n3\n5'),
      java('if / else if / else', String.raw`public class Main {
    static String grade(int score) {
        if (score >= 90) return "A";
        else if (score >= 75) return "B";
        else if (score >= 50) return "C";
        else return "F";
    }

    public static void main(String[] args) {
        System.out.println(grade(95) + grade(75) + grade(60) + grade(10));
    }
}`, 'ABCF'),
    ],
    dryrun: [
      p('The digit-counting loop on n = 507.'),
      trace(['Round', 'n before', 'n after n /= 10', 'digits'], [['1', '507', '50', '1'], ['2', '50', '5', '2'], ['3', '5', '0', '3'], ['–', '0', 'loop ends', '3']]),
      q(output('cf-dry-1', 'What does this print?', 'int c = 0;\nfor (int i = 0; i < 10; i += 3) c++;\nSystem.out.println(c);', '4', 'i takes 0, 3, 6, 9: four rounds.', 'loops')),
    ],
    complexity: [
      p('A loop that runs n times does O(n) work if its body is O(1). Two nested loops of n each are O(n²). The counting loop above runs once per digit: O(log₁₀ n).'),
    ],
    practise: [
      q(output('cf-p-1', 'What does this print?', 'int x = 0;\nwhile (x < 20) x = x * 2 + 1;\nSystem.out.println(x);', '31', 'x: 0 → 1 → 3 → 7 → 15 → 31, which is no longer < 20.', 'loops')),
      q(choice('cf-p-2', 'How many times does for (int i = 1; i <= n; i++) run?', ['n − 1', 'n', 'n + 1', 'It depends on the body'], 1, 'i takes 1, 2, …, n.', 'loops')),
    ],
  },
  mistakes: [
    'i <= a.length in an array loop (one too many).',
    'A while loop whose variable never changes: it runs forever.',
    'A stray semicolon: for (…); { } runs an empty loop, then the block once.',
  ],
  interview: [{ q: 'for or while?', a: 'for when the number of rounds is known up front (indices); while when you loop until a condition changes (pointers meeting, a queue emptying).' }],
  problems: [
    problem({
      id: 'cf-count-digits', title: 'Count the digits', difficulty: 'beginner', concepts: ['loops'],
      statement: 'Return how many digits n has. 0 has one digit.',
      constraints: ['0 ≤ n ≤ 2³¹ − 1'],
      sig: { name: 'countDigits', params: [['n', 'int']], returns: 'int' },
      tests: [
        { args: [7], expect: 1, sample: true }, { args: [90210], expect: 5, sample: true },
        { args: [0], expect: 1, note: 'zero' }, { args: [10], expect: 2 }, { args: [2147483647], expect: 10 },
      ],
      hints: ['Each n /= 10 removes one digit.', 'Count how many times you can do that before n is 0.', 'Start count at 1 and loop while n >= 10, or handle 0 separately.'],
      approaches: [{ title: 'Divide by 10', idea: 'Remove digits until one is left.', code: String.raw`class Solution {
    public int countDigits(int n) {
        int count = 1;
        while (n >= 10) {
            n /= 10;
            count++;
        }
        return count;
    }
}`, time: 'O(log n)', space: 'O(1)' }],
      expected: { time: 'O(log n)', space: 'O(1)' },
    }),
    problem({
      id: 'cf-fizzbuzz', title: 'FizzBuzz', difficulty: 'beginner', concepts: ['conditions', 'loops'],
      statement: 'For i from 1 to n, add "FizzBuzz" if i is divisible by 3 and 5, "Fizz" if by 3, "Buzz" if by 5, otherwise i as text. Return the list.',
      constraints: ['1 ≤ n ≤ 10⁴'],
      sig: { name: 'fizzBuzz', params: [['n', 'int']], returns: 'List<String>' },
      tests: [
        { args: [3], expect: ['1', '2', 'Fizz'], sample: true },
        { args: [5], expect: ['1', '2', 'Fizz', '4', 'Buzz'], sample: true },
        { args: [1], expect: ['1'] },
        { args: [15], expect: ['1', '2', 'Fizz', '4', 'Buzz', 'Fizz', '7', '8', 'Fizz', 'Buzz', '11', 'Fizz', '13', '14', 'FizzBuzz'] },
        { args: [16], expect: ['1', '2', 'Fizz', '4', 'Buzz', 'Fizz', '7', '8', 'Fizz', 'Buzz', '11', 'Fizz', '13', '14', 'FizzBuzz', '16'] },
      ],
      hints: ['Check the most specific case first.', 'i % 15 == 0 before i % 3 and i % 5.', 'Loop i = 1..n; if/else if chain; String.valueOf(i) for the number.'],
      approaches: [{ title: 'if / else if chain', idea: 'Most specific test first.', code: String.raw`import java.util.*;

class Solution {
    public List<String> fizzBuzz(int n) {
        List<String> out = new ArrayList<>();
        for (int i = 1; i <= n; i++) {
            if (i % 15 == 0) out.add("FizzBuzz");
            else if (i % 3 == 0) out.add("Fizz");
            else if (i % 5 == 0) out.add("Buzz");
            else out.add(String.valueOf(i));
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'cf-sum-multiples', title: 'Multiples of 3 or 5', difficulty: 'easy', concepts: ['loops', 'conditions'],
      statement: 'Return the sum of every number from 1 to n − 1 that is divisible by 3 or by 5.',
      constraints: ['1 ≤ n ≤ 10⁶'],
      sig: { name: 'sumMultiples', params: [['n', 'int']], returns: 'long' },
      tests: [
        { args: [10], expect: 23, sample: true }, { args: [1], expect: 0 }, { args: [16], expect: 60 },
        { args: [20], expect: 78 }, { args: [1000000], expect: 233333166668, note: 'needs long' },
      ],
      hints: ['Loop over the numbers below n.', 'Keep a running total for those that pass the test.', 'Use || between the two divisibility checks and a long total.'],
      approaches: [{ title: 'Loop and test', idea: 'Add i when i % 3 == 0 || i % 5 == 0.', code: String.raw`class Solution {
    public long sumMultiples(int n) {
        long sum = 0;
        for (int i = 1; i < n; i++) {
            if (i % 3 == 0 || i % 5 == 0) sum += i;
        }
        return sum;
    }
}`, time: 'O(n)', space: 'O(1)', tradeoff: 'A closed formula (sum of multiples of 3 + of 5 − of 15) is O(1).' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      output('cf-a-1', 'What does this print?', 'int s = 0;\nfor (int i = 0; i < 5; i++) {\n    if (i == 3) break;\n    s += i;\n}\nSystem.out.println(s);', '3', 'i = 0, 1, 2 are added (0 + 1 + 2), then i = 3 breaks.', 'loops'),
      output('cf-a-2', 'What does this print?', 'int s = 0;\nfor (int i = 0; i < 5; i++) {\n    if (i == 3) continue;\n    s += i;\n}\nSystem.out.println(s);', '7', 'Everything except 3: 0 + 1 + 2 + 4.', 'loops'),
      choice('cf-a-3', 'Two nested loops, each running n times, with O(1) inside. Total work?', ['O(n)', 'O(2n)', 'O(n²)', 'O(log n)'], 2, 'n rounds of n rounds each.', 'loops'),
      output('cf-a-4', 'What does this print?', 'int x = 15;\nif (x > 10) System.out.println("big");\nelse if (x > 5) System.out.println("medium");\nelse System.out.println("small");', 'big', 'Only the first true branch runs.', 'conditions'),
    ],
    problems: ['cf-fizzbuzz'],
  },
  takeaways: [
    'for (int i = 0; i < n; i++) runs n times.',
    'Exactly one branch of an if / else if / else chain runs.',
    'break leaves the loop; continue skips one round.',
  ],
  sources: [{ title: 'The Java Tutorials: Control Flow Statements', url: 'https://docs.oracle.com/javase/tutorial/java/nutsandbolts/flow.html' }],
}

export const methods: Topic = {
  id: 'methods',
  title: 'Methods and parameter passing',
  summary: 'Write reusable methods, return values, overload them, and know why changing an array inside a method changes the caller’s.',
  tagline: 'Java passes copies',
  hook: { big: 'Always by value', small: 'but for an array, the value copied is a reference.' },
  terms: [
    { term: 'Parameter', def: 'A variable a method receives: int x in square(int x).' },
    { term: 'Return type', def: 'What the method gives back; void means nothing.' },
    { term: 'Overloading', def: 'Same name, different parameter types.' },
  ],
  minutes: 30,
  difficulty: 'beginner',
  prerequisites: ['control-flow'],
  objectives: [
    'Write static methods with parameters and return values',
    'Predict what a method can and can’t change in the caller',
    'Split a problem into small methods',
  ],
  concepts: ['methods', 'pass-by-value'],
  steps: {
    understand: [
      p('A method is a named piece of code you call with inputs. static int square(int x) { return x * x; } takes an int and returns an int. Calling square(7) gives 49.'),
      key('Copies go in', 'Java copies each argument into the parameter. Changing an int parameter changes only the copy. An array variable holds a reference (an address), so the copy points at the same array: changes to its elements are seen by the caller.'),
    ],
    logic: [
      ul([
        'return ends the method at once and hands back the value.',
        'A void method returns nothing; it may still use return; to stop early.',
        'Overloads: square(int) and square(double) can both exist; Java picks by argument type.',
        'Local variables live only while the method runs.',
      ]),
      tip('Name what it does', 'A method should do one job. isPrime(n), countDigits(n), maxOf(a): the name is half the documentation.'),
    ],
    java: [
      java('Pass by value', String.raw`public class Main {
    static void bump(int x) { x++; }               // changes only its copy
    static void bumpFirst(int[] a) { a[0]++; }     // same array as the caller's
    static int square(int x) { return x * x; }
    static double square(double x) { return x * x; } // overload

    public static void main(String[] args) {
        int n = 5;
        bump(n);
        System.out.println(n);         // 5
        int[] arr = {5};
        bumpFirst(arr);
        System.out.println(arr[0]);    // 6
        System.out.println(square(7));
        System.out.println(square(1.5));
    }
}`, '5\n6\n49\n2.25'),
    ],
    dryrun: [
      trace(['Call', 'Inside the method', 'Caller sees'], [
        ['bump(n) with n = 5', 'x: 5 → 6', 'n is still 5'],
        ['bumpFirst(arr)', 'a and arr point to one array; a[0]: 5 → 6', 'arr[0] is 6'],
      ]),
      q(output('me-dry-1', 'What does this print?', String.raw`public class Main {
    static void reset(int[] a) { a = new int[]{0}; }
    public static void main(String[] args) {
        int[] arr = {7};
        reset(arr);
        System.out.println(arr[0]);
    }
}`, '7', 'reset points its own copy of the reference at a new array; arr still points at the old one.', 'pass-by-value')),
    ],
    complexity: [p('Calling a method costs O(1) plus whatever its body does. Each active call uses a little stack memory, which matters for recursion later.')],
    practise: [
      q(choice('me-p-1', 'Which method header returns nothing?', ['static int f()', 'static void f()', 'static null f()', 'static f()'], 1, 'void means no return value.', 'methods')),
      q(output('me-p-2', 'What does this print?', String.raw`public class Main {
    static int twice(int x) { x = x * 2; return x; }
    public static void main(String[] args) {
        int a = 3;
        int b = twice(a);
        System.out.println(a + " " + b);
    }
}`, '3 6', 'a is copied in; only the copy doubles. b gets the returned 6.', 'pass-by-value')),
    ],
  },
  mistakes: [
    'Expecting a method to change an int you passed in.',
    'Forgetting return on some path of a non-void method (a compile error).',
    'Reassigning an array parameter and expecting the caller to see the new array.',
  ],
  interview: [{ q: 'Is Java pass-by-reference?', a: 'No. It always passes by value; for objects the value is a reference, so the method can change the object but not which object the caller’s variable points to.' }],
  problems: [
    problem({
      id: 'me-max3', title: 'Largest of three', difficulty: 'beginner', concepts: ['methods'],
      statement: 'Return the largest of a, b and c.',
      constraints: ['Integer.MIN_VALUE ≤ a, b, c ≤ Integer.MAX_VALUE'],
      sig: { name: 'maxOfThree', params: [['a', 'int'], ['b', 'int'], ['c', 'int']], returns: 'int' },
      tests: [
        { args: [1, 2, 3], expect: 3, sample: true }, { args: [3, 2, 1], expect: 3 },
        { args: [-5, -2, -9], expect: -2, note: 'all negative' }, { args: [7, 7, 7], expect: 7 }, { args: [0, -1, 0], expect: 0 },
      ],
      hints: ['Compare two at a time.', 'Math.max takes two numbers.', 'return Math.max(a, Math.max(b, c));'],
      approaches: [{ title: 'Nested max', idea: 'max(a, max(b, c)).', code: String.raw`class Solution {
    public int maxOfThree(int a, int b, int c) {
        return Math.max(a, Math.max(b, c));
    }
}`, time: 'O(1)', space: 'O(1)' }],
      expected: { time: 'O(1)', space: 'O(1)' },
    }),
    problem({
      id: 'me-double-all', title: 'Double every element', difficulty: 'beginner', concepts: ['pass-by-value', 'methods'],
      statement: 'Double every element of a, in place. Return nothing: the caller sees the change.',
      constraints: ['0 ≤ a.length ≤ 10⁴', '−10⁴ ≤ a[i] ≤ 10⁴'],
      sig: { name: 'doubleAll', params: [['a', 'int[]']], returns: 'void' },
      inPlace: 0,
      tests: [
        { args: [[1, 2, 3]], expect: [2, 4, 6], sample: true }, { args: [[]], expect: [], note: 'empty' },
        { args: [[-4]], expect: [-8] }, { args: [[0, 5]], expect: [0, 10] }, { args: [[100, -100, 7]], expect: [200, -200, 14] },
      ],
      hints: ['The array you receive is the caller’s array.', 'Change each element by index.', 'for (int i = 0; i < a.length; i++) a[i] *= 2;'],
      approaches: [{ title: 'Change elements in place', idea: 'Write through the shared reference.', code: String.raw`class Solution {
    public void doubleAll(int[] a) {
        for (int i = 0; i < a.length; i++) a[i] *= 2;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'me-is-prime', title: 'Is it prime?', difficulty: 'easy', concepts: ['methods', 'loops'],
      statement: 'Return true if n is prime: greater than 1, divisible only by 1 and itself.',
      constraints: ['0 ≤ n ≤ 2³¹ − 1'],
      sig: { name: 'isPrime', params: [['n', 'int']], returns: 'boolean' },
      tests: [
        { args: [2], expect: true, sample: true }, { args: [9], expect: false, sample: true },
        { args: [0], expect: false }, { args: [1], expect: false, note: '1 is not prime' },
        { args: [97], expect: true }, { args: [2147483647], expect: true, note: 'the largest int is prime: i * i must not overflow' },
      ],
      hints: ['If n has a factor, it has one ≤ √n.', 'Try divisors from 2 while i × i ≤ n.', 'Write the test as i <= n / i so i * i can’t overflow.'],
      approaches: [{ title: 'Trial division to √n', idea: 'Any factor pair has one side ≤ √n.', code: String.raw`class Solution {
    public boolean isPrime(int n) {
        if (n < 2) return false;
        for (int i = 2; i <= n / i; i++) {
            if (n % i == 0) return false;
        }
        return true;
    }
}`, time: 'O(√n)', space: 'O(1)' }],
      expected: { time: 'O(√n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('me-a-1', 'After calling f(x) where f does x = 0 on an int parameter, the caller’s x is…', ['0', 'unchanged', 'null', 'a compile error'], 1, 'The method changed its own copy.', 'pass-by-value'),
      choice('me-a-2', 'After calling g(arr) where g does arr[0] = 0, the caller’s arr[0] is…', ['0', 'unchanged', 'a new array', 'undefined'], 0, 'Both references point at the same array.', 'pass-by-value'),
      output('me-a-3', 'What does this print?', String.raw`public class Main {
    static int f(int n) { if (n > 5) return 1; return 2; }
    public static void main(String[] args) { System.out.println(f(9) + f(3)); }
}`, '3', 'f(9) returns 1 early; f(3) returns 2.', 'methods'),
      choice('me-a-4', 'Two methods are named area: area(int) and area(double). This is…', ['an error', 'overloading', 'overriding', 'recursion'], 1, 'Same name, different parameter types.', 'methods'),
    ],
    problems: ['me-is-prime'],
  },
  takeaways: [
    'Java copies arguments; for arrays and objects the copy is a reference.',
    'A method can change an array’s elements, not the caller’s variable.',
    'Small, well-named methods make algorithms readable.',
  ],
  sources: [{ title: 'The Java Tutorials: Passing Information to a Method', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/arguments.html' }],
}

export const arraysJava: Topic = {
  id: 'arrays-java',
  title: 'Arrays in Java',
  summary: 'Create, index, loop over and copy arrays, and the default values Java fills them with.',
  tagline: 'Fixed size, fast index',
  hook: { big: 'a[i]', small: 'reads any element in one step, however long the array.' },
  terms: [
    { term: 'Index', def: 'A position, from 0 to length − 1.' },
    { term: 'length', def: 'How many elements: a.length (a field, no brackets).' },
    { term: 'Default value', def: 'What new int[n] holds before you write: 0 (false for boolean, null for objects).' },
  ],
  minutes: 30,
  difficulty: 'beginner',
  prerequisites: ['methods'],
  objectives: [
    'Create arrays with new and with {…}',
    'Loop over an array with an index and with for-each',
    'Copy an array instead of aliasing it',
  ],
  concepts: ['arrays', 'references'],
  steps: {
    understand: [
      p('An array is a fixed number of same-typed slots in a row: int[] a = new int[5] makes five ints, all 0. a[0] is the first, a[4] the last. You can’t grow it; for that there’s ArrayList (later).'),
      key('Assignment copies the reference', 'int[] b = a; doesn’t copy the elements: a and b are two names for one array. To copy, use a.clone() or Arrays.copyOf(a, n).'),
    ],
    logic: [
      ul([
        'Read and write: a[i] = a[i] + 1.',
        'Index loop: for (int i = 0; i < a.length; i++) when you need i.',
        'for-each: for (int x : a) when you only need the values (it can’t change a).',
        'Arrays.toString(a) prints [1, 2, 3]; Arrays.fill(a, v) sets every slot; Arrays.sort(a) sorts.',
      ]),
      warn('ArrayIndexOutOfBoundsException', 'a[a.length] and a[−1] crash. Check loop bounds first when you see this error.'),
    ],
    java: [
      java('Arrays: create, read, alias, copy', String.raw`import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] a = {4, 8, 15, 16, 23, 42};
        System.out.println(a.length);                      // 6
        System.out.println(a[0] + " " + a[a.length - 1]);  // first and last
        int[] b = new int[3];
        System.out.println(b[1]);                          // default 0
        int[] alias = a;
        alias[0] = 99;
        System.out.println(a[0]);                          // 99: same array
        int[] copy = Arrays.copyOf(a, 3);
        copy[0] = 1;
        System.out.println(a[0] + " " + Arrays.toString(copy));
    }
}`, '6\n4 42\n0\n99\n99 [1, 8, 15]'),
    ],
    dryrun: [
      p('Finding the largest value in a = [3, 9, 2, 9, 5].'),
      trace(['i', 'a[i]', 'best'], [['–', '–', '3 (start with a[0])'], ['1', '9', '9'], ['2', '2', '9'], ['3', '9', '9'], ['4', '5', '9']]),
      q(output('ar-dry-1', 'What does this print?', 'int[] a = {1, 2, 3};\nint s = 0;\nfor (int x : a) s += x * x;\nSystem.out.println(s);', '14', 'Squares added: 1 + 4 + 9.', 'arrays')),
    ],
    complexity: [
      table(['Operation', 'Time'], [['Read or write a[i]', 'O(1)'], ['Loop over all', 'O(n)'], ['Copy', 'O(n)'], ['Arrays.sort', 'O(n log n)']]),
      p('An int[n] uses about 4n bytes.'),
    ],
    practise: [
      q(choice('ar-p-1', 'What is in new boolean[3]?', ['[true, true, true]', '[false, false, false]', '[null, null, null]', 'It’s empty'], 1, 'boolean slots default to false.', 'arrays')),
      q(output('ar-p-2', 'What does this print?', 'int[] a = {5, 6};\nint[] b = a;\nb[1] = 0;\nSystem.out.println(a[1]);', '0', 'b is the same array as a.', 'references')),
    ],
  },
  mistakes: [
    'a.length() with brackets (that’s for Strings).',
    'Looping to i <= a.length.',
    'Thinking b = a copies the array.',
    'Printing an array with println(a) (gives something like [I@1b6d3586). Use Arrays.toString(a).',
  ],
  interview: [{ q: 'Why is a[i] O(1)?', a: 'The elements sit one after another in memory, so the address of a[i] is start + i × size: one calculation, whatever i is.' }],
  problems: [
    problem({
      id: 'ar-sum', title: 'Sum of an array', difficulty: 'beginner', concepts: ['arrays', 'overflow'],
      statement: 'Return the sum of all elements of a.',
      constraints: ['0 ≤ a.length ≤ 10⁵', 'Integer.MIN_VALUE ≤ a[i] ≤ Integer.MAX_VALUE'],
      sig: { name: 'sum', params: [['a', 'int[]']], returns: 'long' },
      tests: [
        { args: [[1, 2, 3]], expect: 6, sample: true }, { args: [[]], expect: 0, note: 'empty' },
        { args: [[-5, 5]], expect: 0 }, { args: [[10]], expect: 10 }, { args: [[2147483647, 2147483647]], expect: 4294967294, note: 'needs a long total' },
      ],
      hints: ['Keep a running total.', 'The total can exceed int.', 'long s = 0; for (int x : a) s += x; return s;'],
      approaches: [{ title: 'Running total', idea: 'Add every element into a long.', code: String.raw`class Solution {
    public long sum(int[] a) {
        long s = 0;
        for (int x : a) s += x;
        return s;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'ar-max', title: 'Largest element', difficulty: 'beginner', concepts: ['arrays'],
      statement: 'Return the largest element of a non-empty array.',
      constraints: ['1 ≤ a.length ≤ 10⁵'],
      sig: { name: 'max', params: [['a', 'int[]']], returns: 'int' },
      tests: [
        { args: [[3, 9, 2]], expect: 9, sample: true }, { args: [[-7]], expect: -7 },
        { args: [[-3, -1, -2]], expect: -1, note: 'all negative: don’t start from 0' }, { args: [[5, 5]], expect: 5 }, { args: [[1, 2, 3, 4, 100]], expect: 100 },
      ],
      hints: ['Remember the best so far.', 'Start from a[0], not 0, or all-negative arrays break.', 'best = a[0]; for each x, best = Math.max(best, x).'],
      approaches: [{ title: 'Best so far', idea: 'Start at a[0] and keep the maximum.', code: String.raw`class Solution {
    public int max(int[] a) {
        int best = a[0];
        for (int x : a) best = Math.max(best, x);
        return best;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'ar-reversed', title: 'Reversed copy', difficulty: 'easy', concepts: ['arrays'],
      statement: 'Return a new array with the elements of a in reverse order. Don’t change a.',
      constraints: ['0 ≤ a.length ≤ 10⁵'],
      sig: { name: 'reversed', params: [['a', 'int[]']], returns: 'int[]' },
      tests: [
        { args: [[1, 2, 3]], expect: [3, 2, 1], sample: true }, { args: [[]], expect: [] },
        { args: [[7]], expect: [7] }, { args: [[1, 2]], expect: [2, 1] }, { args: [[4, -1, 0, 9]], expect: [9, 0, -1, 4] },
      ],
      hints: ['Make a new array of the same length.', 'Element i of the result is a[n − 1 − i].', 'int[] r = new int[n]; for i: r[i] = a[n - 1 - i];'],
      approaches: [{ title: 'Mirror index', idea: 'r[i] = a[n − 1 − i].', code: String.raw`class Solution {
    public int[] reversed(int[] a) {
        int n = a.length;
        int[] r = new int[n];
        for (int i = 0; i < n; i++) r[i] = a[n - 1 - i];
        return r;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      output('ar-a-1', 'What does this print?', 'int[] a = new int[4];\na[2] = 7;\nSystem.out.println(a[0] + a[2] + a.length);', '11', 'a[0] is 0, a[2] is 7, length is 4: 0 + 7 + 4.', 'arrays'),
      choice('ar-a-2', 'Which copies an array so changes to the copy don’t affect the original?', ['int[] b = a;', 'int[] b = a.clone();', 'int[] b = new int[a.length];', 'int[] b = {a};'], 1, 'clone (or Arrays.copyOf) copies the elements.', 'references'),
      choice('ar-a-3', 'Valid indices of an array of length 5 are…', ['1 to 5', '0 to 5', '0 to 4', '−1 to 4'], 2, 'Indices start at 0 and end at length − 1.', 'arrays'),
      output('ar-a-4', 'What does this print?', 'int[] a = {3, 1, 2};\njava.util.Arrays.sort(a);\nSystem.out.println(java.util.Arrays.toString(a));', '[1, 2, 3]', 'Arrays.sort sorts in place, ascending.', 'arrays'),
    ],
    problems: ['ar-max'],
  },
  takeaways: [
    'Arrays have a fixed length; indices run 0 to length − 1.',
    'new int[n] is all zeros.',
    'b = a shares the array; clone or Arrays.copyOf to copy.',
    'Arrays.toString, sort, fill and copyOf do the common jobs.',
  ],
  sources: [{ title: 'The Java Tutorials: Arrays', url: 'https://docs.oracle.com/javase/tutorial/java/nutsandbolts/arrays.html' }],
}

export const stringsJava: Topic = {
  id: 'strings-java',
  title: 'Strings and StringBuilder',
  summary: 'charAt, substring, equals, and why building a String in a loop needs StringBuilder.',
  tagline: 'Strings never change',
  hook: { big: 'O(n²)', small: 'is what s += c in a loop costs. StringBuilder makes it O(n).' },
  terms: [
    { term: 'Immutable', def: 'A String can’t be changed; every “change” makes a new String.' },
    { term: 'charAt(i)', def: 'The character at index i.' },
    { term: 'StringBuilder', def: 'A resizable buffer of characters for building text.' },
  ],
  minutes: 30,
  difficulty: 'beginner',
  prerequisites: ['arrays-java'],
  objectives: [
    'Read characters and pieces of a String',
    'Compare Strings with equals, not ==',
    'Build Strings efficiently with StringBuilder',
  ],
  concepts: ['strings', 'stringbuilder'],
  steps: {
    understand: [
      p('A String is a sequence of chars, indexed from 0 like an array: s.length(), s.charAt(i). It’s immutable: s.toUpperCase() returns a new String and leaves s alone.'),
      key('Use StringBuilder in loops', 'result += c copies the whole string every time, so n appends cost O(n²). StringBuilder.append adds to a buffer in O(1) on average; call toString() once at the end.'),
    ],
    logic: [
      table(['Method', 'Does', 'Example on "kadamly"'], [
        ['length()', 'number of chars', '7'],
        ['charAt(i)', 'char at i', 'charAt(0) → k'],
        ['substring(a, b)', 'chars a..b−1', 'substring(2, 5) → dam'],
        ['indexOf(x)', 'first index or −1', 'indexOf(\'a\') → 1'],
        ['equals(t)', 'same content?', 'equals("kadamly") → true'],
        ['toCharArray()', 'a char[] copy', 'to change chars, then new String(arr)'],
      ]),
      warn('== on Strings', '== asks “the same object?”, not “the same text?”. Two equal Strings can be different objects. Always use equals.'),
    ],
    java: [
      java('Strings and StringBuilder', String.raw`public class Main {
    public static void main(String[] args) {
        String s = "kadamly";
        System.out.println(s.length());
        System.out.println(s.charAt(0));
        System.out.println(s.substring(2, 5));
        System.out.println(s.indexOf('a'));
        System.out.println(s.toUpperCase());
        String a = "hi", b = new String("hi");
        System.out.println(a.equals(b));          // same text
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 3; i++) sb.append(i).append(',');
        System.out.println(sb);
        System.out.println(sb.reverse());
    }
}`, '7\nk\ndam\n1\nKADAMLY\ntrue\n0,1,2,\n,2,1,0'),
    ],
    dryrun: [
      p('Counting vowels in "banana": look at each char once.'),
      trace(['i', 'charAt(i)', 'vowel?', 'count'], [['0', 'b', 'no', '0'], ['1', 'a', 'yes', '1'], ['2', 'n', 'no', '1'], ['3', 'a', 'yes', '2'], ['4', 'n', 'no', '2'], ['5', 'a', 'yes', '3']]),
      q(output('st-dry-1', 'What does this print?', 'String s = "level";\nSystem.out.println(s.substring(1, 4) + s.length());', 'eve5', 'substring(1, 4) is indices 1..3: "eve"; length is 5.', 'strings')),
    ],
    complexity: [
      table(['Operation', 'Time'], [['charAt, length', 'O(1)'], ['substring, indexOf, equals', 'O(n)'], ['s += x in a loop of n', 'O(n²) total'], ['StringBuilder.append, n times', 'O(n) total']]),
    ],
    practise: [
      q(output('st-p-1', 'What does this print?', 'String s = "abc";\ns.toUpperCase();\nSystem.out.println(s);', 'abc', 'toUpperCase returns a new String; s wasn’t reassigned.', 'strings')),
      q(choice('st-p-2', 'Fastest way to build a 100,000-character String in a loop?', ['s = s + c each time', 'StringBuilder and append', 'String.concat each time', 'A char at a time with substring'], 1, 'Only StringBuilder avoids copying everything each time.', 'stringbuilder')),
    ],
  },
  mistakes: [
    'Comparing Strings with ==.',
    'Calling s.toUpperCase() without using the result.',
    'Building Strings with += inside a big loop.',
    'substring(a, b) includes a but not b.',
  ],
  interview: [{ q: 'Why are Java Strings immutable?', a: 'They can be shared safely (between threads, as HashMap keys, in the string pool) because no one can change them; the hash code can be cached.' }],
  problems: [
    problem({
      id: 'st-reverse', title: 'Reverse a string', difficulty: 'beginner', concepts: ['stringbuilder'],
      statement: 'Return s reversed.',
      constraints: ['0 ≤ s.length ≤ 10⁵'],
      sig: { name: 'reverse', params: [['s', 'String']], returns: 'String' },
      tests: [
        { args: ['abc'], expect: 'cba', sample: true }, { args: [''], expect: '' }, { args: ['a'], expect: 'a' },
        { args: ['kadamly'], expect: 'ylmadak' }, { args: ['ab cd'], expect: 'dc ba' },
      ],
      hints: ['Strings can’t change; build a new one.', 'StringBuilder has a reverse method, or append from the last char back.', 'return new StringBuilder(s).reverse().toString();'],
      approaches: [{ title: 'Append backwards', idea: 'Walk from the end, appending each char.', code: String.raw`class Solution {
    public String reverse(String s) {
        StringBuilder sb = new StringBuilder();
        for (int i = s.length() - 1; i >= 0; i--) sb.append(s.charAt(i));
        return sb.toString();
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'st-vowels', title: 'Count the vowels', difficulty: 'beginner', concepts: ['strings'],
      statement: 'Return how many of the letters a, e, i, o, u (either case) are in s.',
      constraints: ['0 ≤ s.length ≤ 10⁵'],
      sig: { name: 'countVowels', params: [['s', 'String']], returns: 'int' },
      tests: [
        { args: ['hello'], expect: 2, sample: true }, { args: [''], expect: 0 }, { args: ['AEIOU'], expect: 5, note: 'capitals count' },
        { args: ['rhythm'], expect: 0 }, { args: ['Kadamly Pro'], expect: 3 },
      ],
      hints: ['Look at each char once.', 'Lower-case it first, then check the five vowels.', '"aeiou".indexOf(Character.toLowerCase(c)) >= 0'],
      approaches: [{ title: 'Check each char', idea: 'Lower-case, then test membership in "aeiou".', code: String.raw`class Solution {
    public int countVowels(String s) {
        int count = 0;
        for (int i = 0; i < s.length(); i++) {
            if ("aeiou".indexOf(Character.toLowerCase(s.charAt(i))) >= 0) count++;
        }
        return count;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'st-compress', title: 'Run-length encoding', difficulty: 'easy', concepts: ['stringbuilder', 'strings'],
      statement: 'Replace each run of the same character with the character and the run length: "aaabbc" becomes "a3b2c1".',
      constraints: ['0 ≤ s.length ≤ 10⁵', 's has lowercase letters only'],
      sig: { name: 'compress', params: [['s', 'String']], returns: 'String' },
      tests: [
        { args: ['aaabbc'], expect: 'a3b2c1', sample: true }, { args: [''], expect: '' }, { args: ['a'], expect: 'a1' },
        { args: ['abc'], expect: 'a1b1c1' }, { args: ['zzzzzzzzzzzz'], expect: 'z12', note: 'a two-digit count' },
      ],
      hints: ['A run ends where the next char differs, or at the end.', 'Walk i forward; from each i, move j while s[j] == s[i].', 'Append s[i] and j − i, then set i = j.'],
      approaches: [{ title: 'Scan runs', idea: 'Extend j over equal chars, record the run, jump to j.', code: String.raw`class Solution {
    public String compress(String s) {
        StringBuilder sb = new StringBuilder();
        int i = 0;
        while (i < s.length()) {
            int j = i;
            while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;
            sb.append(s.charAt(i)).append(j - i);
            i = j;
        }
        return sb.toString();
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      output('st-a-1', 'What does this print?', 'String s = "algorithm";\nSystem.out.println(s.charAt(s.length() - 1));', 'm', 'The last index is length − 1.', 'strings'),
      choice('st-a-2', 'How should you compare two Strings for equal text?', ['a == b', 'a.equals(b)', 'a = b', 'a.compareTo(b) == 1'], 1, 'equals compares content.', 'strings'),
      output('st-a-3', 'What does this print?', 'StringBuilder sb = new StringBuilder("ab");\nsb.append("cd").insert(0, "x");\nSystem.out.println(sb);', 'xabcd', 'append gives "abcd", insert at 0 adds "x" in front.', 'stringbuilder'),
      output('st-a-4', 'What does this print?', 'System.out.println("banana".indexOf("na"));', '2', '"na" first starts at index 2.', 'strings'),
    ],
    problems: ['st-compress'],
  },
  takeaways: [
    'Strings are immutable; methods return new Strings.',
    'equals for content, never ==.',
    'StringBuilder for building text in loops: O(n) instead of O(n²).',
  ],
  sources: [{ title: 'Java SE 17 API: String and StringBuilder', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/String.html' }],
}

export const inputOutput: Topic = {
  id: 'input-output',
  title: 'Input and output',
  summary: 'Read input with Scanner or BufferedReader, parse numbers from text, and print large outputs fast.',
  tagline: 'Text in, text out',
  hook: { big: '1 print', small: 'of a StringBuilder beats 100,000 println calls.' },
  terms: [
    { term: 'Scanner', def: 'Reads tokens (words, numbers) from input. Simple, slow for big inputs.' },
    { term: 'BufferedReader', def: 'Reads whole lines fast; you split and parse them yourself.' },
    { term: 'Parse', def: 'Turn text into a number: Integer.parseInt("42").' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: ['strings-java'],
  objectives: [
    'Read numbers with Scanner and with BufferedReader',
    'Split a line and parse its numbers',
    'Collect output in a StringBuilder and print once',
  ],
  concepts: ['input-output', 'parsing'],
  steps: {
    understand: [
      p('On LeetCode-style problems your method gets its arguments directly. On contest sites and many online assessments you read text from standard input and print to standard output. The work in between is the same; only the edges change.'),
      key('Parse, then solve', 'Every input is text. Split it into pieces, parse the pieces with Integer.parseInt or Long.parseLong, then run your algorithm on real numbers.'),
    ],
    logic: [
      show('Reading with Scanner (needs keyboard input, so read only here)', String.raw`import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        long sum = 0;
        for (int i = 0; i < n; i++) sum += in.nextInt();
        System.out.println(sum);
    }
}`, 'Input "3\\n10 20 30" prints 60.'),
      show('Reading fast with BufferedReader', String.raw`import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine().trim());
        StringTokenizer st = new StringTokenizer(br.readLine());
        long sum = 0;
        for (int i = 0; i < n; i++) sum += Long.parseLong(st.nextToken());
        System.out.println(sum);
    }
}`, 'Several times faster than Scanner on 10⁵+ numbers.'),
    ],
    java: [
      java('Parse a line, print once', String.raw`public class Main {
    public static void main(String[] args) {
        String line = "3 10 20 30";                   // as if read from input
        String[] parts = line.trim().split("\\s+");   // split on any spaces
        int n = Integer.parseInt(parts[0]);
        int sum = 0;
        for (int i = 1; i <= n; i++) sum += Integer.parseInt(parts[i]);
        System.out.println("n=" + n + " sum=" + sum);

        StringBuilder out = new StringBuilder();
        for (int i = 1; i <= 3; i++) out.append(i * i).append('\n');
        System.out.print(out);                         // one print for all lines
    }
}`, 'n=3 sum=60\n1\n4\n9'),
    ],
    complexity: [
      p('Reading n numbers is O(n) either way, but the constant matters: Scanner parses with regular expressions and is several times slower than BufferedReader with StringTokenizer. Printing line by line flushes often; one StringBuilder print avoids that.'),
    ],
    practise: [
      q(output('io-p-1', 'What does this print?', 'String[] p = " 7  8 ".trim().split("\\\\s+");\nSystem.out.println(p.length + Integer.parseInt(p[1]));', '10', 'trim removes the outer spaces, split on runs of spaces gives ["7", "8"]: 2 + 8.', 'parsing')),
      q(choice('io-p-2', 'Input has 10⁶ numbers. What should you read them with?', ['Scanner.nextInt', 'BufferedReader + StringTokenizer', 'System.in.read one byte at a time, by hand, always', 'It doesn’t matter'], 1, 'BufferedReader is the standard fast choice in Java.', 'input-output')),
    ],
  },
  mistakes: [
    'Mixing nextInt() and nextLine(): nextLine then returns the rest of the current line (often empty).',
    'split(" ") on text with double spaces gives empty pieces; use trim().split("\\\\s+").',
    'Printing 10⁵ lines with println instead of one StringBuilder.',
  ],
  interview: [{ q: 'Why is Scanner slow?', a: 'It tokenises with regular expressions and checks types on every call. BufferedReader reads large blocks and leaves parsing to you.' }],
  problems: [
    problem({
      id: 'io-sum-line', title: 'Sum a line of numbers', difficulty: 'beginner', concepts: ['parsing'],
      statement: 'line holds whole numbers separated by one or more spaces (maybe with spaces at the ends). Return their sum.',
      constraints: ['line has 1 to 10⁵ numbers', 'each number fits in an int'],
      sig: { name: 'sumLine', params: [['line', 'String']], returns: 'long' },
      tests: [
        { args: ['1 2 3'], expect: 6, sample: true }, { args: ['  10   -4 '], expect: 6, sample: true, note: 'extra spaces' },
        { args: ['7'], expect: 7 }, { args: ['1000000000 1000000000 1000000000'], expect: 3000000000, note: 'needs long' }, { args: ['0 0'], expect: 0 },
      ],
      hints: ['Turn the text into pieces first.', 'trim(), then split on "\\\\s+".', 'Parse each piece with Long.parseLong and add.'],
      approaches: [{ title: 'Trim, split, parse', idea: 'trim().split("\\\\s+") gives clean tokens.', code: String.raw`class Solution {
    public long sumLine(String line) {
        long sum = 0;
        for (String part : line.trim().split("\\s+")) sum += Long.parseLong(part);
        return sum;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
    problem({
      id: 'io-join', title: 'Print a list', difficulty: 'beginner', concepts: ['input-output', 'stringbuilder'],
      statement: 'Return the elements of a joined by ", ". [1, 2, 3] gives "1, 2, 3"; an empty array gives "".',
      constraints: ['0 ≤ a.length ≤ 10⁵'],
      sig: { name: 'join', params: [['a', 'int[]']], returns: 'String' },
      tests: [
        { args: [[1, 2, 3]], expect: '1, 2, 3', sample: true }, { args: [[]], expect: '' }, { args: [[5]], expect: '5', note: 'no separator for one element' },
        { args: [[-1, 0, 1]], expect: '-1, 0, 1' }, { args: [[10, 20, 30, 40]], expect: '10, 20, 30, 40' },
      ],
      hints: ['The separator goes between elements, not after the last.', 'Add ", " before every element except the first.', 'if (i > 0) sb.append(", "); sb.append(a[i]);'],
      approaches: [{ title: 'Separator before all but the first', idea: 'Avoids a trailing ", ".', code: String.raw`class Solution {
    public String join(int[] a) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < a.length; i++) {
            if (i > 0) sb.append(", ");
            sb.append(a[i]);
        }
        return sb.toString();
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      output('io-a-1', 'What does this print?', 'System.out.println(Integer.parseInt("12") + Integer.parseInt("30"));', '42', 'Parsed numbers add; the Strings "12" + "30" would join to "1230".', 'parsing'),
      choice('io-a-2', 'Which reads a whole line?', ['Scanner.nextInt()', 'BufferedReader.readLine()', 'Integer.parseInt()', 'System.out.print()'], 1, 'readLine returns the next line as a String.', 'input-output'),
      output('io-a-3', 'What does this print?', 'System.out.println("a,b,,c".split(",").length);', '4', 'Empty pieces in the middle are kept: "a", "b", "", "c".', 'parsing'),
      choice('io-a-4', 'Why build output in a StringBuilder?', ['It sorts the lines', 'One print is much faster than many', 'println can’t print numbers', 'It uses less memory than nothing'], 1, 'Each println may flush; one big print does it once.', 'input-output'),
    ],
    problems: ['io-sum-line'],
  },
  takeaways: [
    'Scanner is simple; BufferedReader + StringTokenizer is fast.',
    'trim().split("\\\\s+") then parse each piece.',
    'Collect output in a StringBuilder and print once.',
  ],
  sources: [{ title: 'Java SE 17 API: BufferedReader', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/io/BufferedReader.html' }],
}

export const debugging: Topic = {
  id: 'debugging',
  title: 'Reading errors and debugging',
  summary: 'Compile errors, runtime exceptions and wrong answers: how to read each one and find the bug fast.',
  tagline: 'Read the message, then the line',
  hook: { big: '3 kinds', small: 'of bug: it won’t compile, it crashes, or it’s wrong.' },
  terms: [
    { term: 'Compile error', def: 'Java refuses to build the program; the message names the line.' },
    { term: 'Exception', def: 'A crash while running, with a name and a stack trace.' },
    { term: 'Stack trace', def: 'The chain of method calls that led to the crash; the top line is where it happened.' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: ['input-output'],
  objectives: [
    'Read a compile error and a stack trace and go to the right line',
    'Recognise the common exceptions and their usual causes',
    'Find wrong answers by tracing a small input by hand or with prints',
  ],
  concepts: ['debugging', 'exceptions'],
  steps: {
    understand: [
      table(['Message', 'Usual cause'], [
        ['cannot find symbol', 'a typo, or a variable used outside its block'],
        ['incompatible types', 'putting a double into an int, a String into an int…'],
        ['missing return statement', 'a path through the method returns nothing'],
        ['ArrayIndexOutOfBoundsException', 'an index of −1 or length'],
        ['NullPointerException', 'calling a method on a null reference'],
        ['ArithmeticException: / by zero', 'integer division by 0'],
        ['StackOverflowError', 'recursion with no reachable base case'],
      ]),
      key('Wrong answer is the hardest', 'No message tells you where. Shrink the input to the smallest one that fails, then trace it by hand or print the variables each round.'),
    ],
    logic: [
      ol([
        'Read the first error only; later ones are often caused by it.',
        'Go to the line number. For exceptions, the first “at …” line in your code.',
        'Find the smallest input that fails.',
        'Print the variables inside the loop, or trace on paper.',
        'Compare what happens with what you expected. The first difference is the bug.',
      ]),
      show('What a stack trace looks like', String.raw`Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 3 out of bounds for length 3
    at Main.sum(Main.java:5)
    at Main.main(Main.java:10)`, 'The crash is in sum, line 5, called from main, line 10.'),
    ],
    java: [
      p('Debug prints show what the code really does, round by round. This loop should add the numbers 1 to 4 but one boundary is easy to get wrong; the prints make each round visible.'),
      java('Tracing with prints', String.raw`public class Main {
    public static void main(String[] args) {
        int[] a = {1, 2, 3, 4};
        int sum = 0;
        for (int i = 0; i < a.length; i++) {
            sum += a[i];
            System.out.println("i=" + i + " sum=" + sum);
        }
    }
}`, 'i=0 sum=1\ni=1 sum=3\ni=2 sum=6\ni=3 sum=10'),
      tip('Delete them after', 'Remove debug prints before submitting: extra output makes a correct answer fail.'),
    ],
    complexity: [p('Debugging costs time, not complexity: the fastest fix comes from the smallest failing input, because there is less to trace.')],
    practise: [
      q(choice('db-p-1', 'A method crashes with NullPointerException on s.length(). Most likely…', ['s is empty', 's is null', 's is too long', 'length is misspelled'], 1, 'An empty String has length 0 and doesn’t crash; null has no methods.', 'exceptions')),
      q(choice('db-p-2', 'Your loop is for (int i = 0; i <= a.length; i++). Which exception do you expect?', ['NullPointerException', 'ArrayIndexOutOfBoundsException', 'ArithmeticException', 'None'], 1, 'The last round reads a[a.length].', 'exceptions')),
    ],
  },
  mistakes: [
    'Fixing the last compile error first instead of the first.',
    'Changing code at random instead of tracing a small input.',
    'Leaving debug prints in submitted code.',
  ],
  interview: [{ q: 'Your solution fails a hidden test. What do you do?', a: 'Think about edge cases (empty, one element, duplicates, negatives, the largest values, overflow), write a small one, trace it, and compare with a brute-force answer.' }],
  problems: [
    problem({
      id: 'db-average', title: 'Fix the average', difficulty: 'beginner', concepts: ['debugging', 'types'],
      statement: [p('The starter compiles but returns 1.0 for [1, 2] instead of 1.5. Find and fix the bug.')],
      constraints: ['1 ≤ a.length ≤ 10⁴', '−10⁴ ≤ a[i] ≤ 10⁴'],
      sig: { name: 'average', params: [['a', 'int[]']], returns: 'double' },
      compare: 'float',
      starter: String.raw`class Solution {
    public double average(int[] a) {
        int sum = 0;
        for (int i = 0; i < a.length; i++) sum += a[i];
        return sum / a.length;
    }
}`,
      tests: [
        { args: [[1, 2]], expect: 1.5, sample: true }, { args: [[4]], expect: 4 }, { args: [[1, 2, 2]], expect: 1.6666666666666667 },
        { args: [[-1, -2]], expect: -1.5 }, { args: [[0, 0, 1]], expect: 0.3333333333333333 },
      ],
      hints: ['What type is sum / a.length?', 'int / int drops the decimals before the result becomes a double.', 'return (double) sum / a.length;'],
      approaches: [{ title: 'Divide as a double', idea: 'Cast before dividing.', code: String.raw`class Solution {
    public double average(int[] a) {
        int sum = 0;
        for (int i = 0; i < a.length; i++) sum += a[i];
        return (double) sum / a.length;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'db-count-positive', title: 'Fix the counter', difficulty: 'beginner', concepts: ['debugging', 'exceptions'],
      statement: [p('The starter should count elements greater than 0 but crashes with ArrayIndexOutOfBoundsException, and it also has a second bug. Fix both.')],
      constraints: ['0 ≤ a.length ≤ 10⁴'],
      sig: { name: 'countPositive', params: [['a', 'int[]']], returns: 'int' },
      starter: String.raw`class Solution {
    public int countPositive(int[] a) {
        int count = 0;
        for (int i = 0; i <= a.length; i++) {
            if (a[i] >= 0) count++;
        }
        return count;
    }
}`,
      tests: [
        { args: [[1, -1, 2]], expect: 2, sample: true }, { args: [[]], expect: 0 }, { args: [[0]], expect: 0, note: '0 isn’t positive' },
        { args: [[-5, -6]], expect: 0 }, { args: [[3, 3, 3]], expect: 3 },
      ],
      hints: ['The crash names the line with a[i].', 'Which i is one too far? And is 0 positive?', 'Use i < a.length and a[i] > 0.'],
      approaches: [{ title: 'Right bound, right test', idea: 'i < a.length; a[i] > 0.', code: String.raw`class Solution {
    public int countPositive(int[] a) {
        int count = 0;
        for (int i = 0; i < a.length; i++) {
            if (a[i] > 0) count++;
        }
        return count;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('db-a-1', 'A stack trace lists several “at …” lines. Where did the crash happen?', ['The last line', 'The first line', 'In main always', 'It doesn’t say'], 1, 'The top frame is where the exception was thrown.', 'debugging'),
      choice('db-a-2', 'int x = 10 / n; crashes. Which exception, and why?', ['NullPointerException: n is null', 'ArithmeticException: n is 0', 'NumberFormatException', 'StackOverflowError'], 1, 'Integer division by zero throws ArithmeticException.', 'exceptions'),
      choice('db-a-3', 'A recursive method crashes with StackOverflowError. The usual cause?', ['An array too small', 'A base case that’s never reached', 'Too many variables', 'Using long'], 1, 'Without a base case the calls never stop.', 'exceptions'),
      multi('db-a-4', 'Good first steps for a wrong answer on a hidden test? (Choose all that apply.)', ['Try edge cases: empty, one element, max values', 'Shrink to the smallest failing input', 'Rewrite everything from scratch', 'Compare against a simple brute force'], [0, 1, 3], 'Small inputs and a trusted answer find the bug fastest.', 'debugging'),
    ],
    problems: ['db-count-positive'],
  },
  takeaways: [
    'Fix the first compile error first.',
    'The top of a stack trace is where it crashed.',
    'For wrong answers: smallest failing input, then trace.',
  ],
  sources: [{ title: 'The Java Tutorials: Exceptions', url: 'https://docs.oracle.com/javase/tutorial/essential/exceptions/' }],
}

export const JAVA_ESSENTIALS = [javaFirstProgram, primitiveTypes, operators, controlFlow, methods, arraysJava, stringsJava, inputOutput, debugging]
