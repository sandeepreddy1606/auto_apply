import type { Topic } from '@/lib/learn/types'

import { choice, java, key, multi, ol, order, output, p, q, table, tip } from '../kit'

export const howToLearn: Topic = {
  id: 'how-to-learn',
  title: 'How this course works',
  summary: 'Five stages per topic, Java that runs in your browser, and the study loop that makes DSA stick.',
  tagline: 'Read it, watch it, write it, test it',
  hook: { big: '5 stages', small: 'in every topic. Nothing is marked done by reading alone.' },
  terms: [
    { term: 'Topic', def: 'One idea, taught in five stages and closed by a quiz.' },
    { term: 'Playground', def: 'The editor beside each example. Edit the Java and run it.' },
    { term: 'Hidden tests', def: 'Extra cases checked when you submit, beyond the samples you can see.' },
  ],
  minutes: 10,
  difficulty: 'beginner',
  prerequisites: [],
  objectives: [
    'Name the five stages of a topic and what each one asks of you',
    'Run and edit Java in the playground',
    'Use hints in order, and know when to look at the solution',
  ],
  concepts: ['study-method'],
  steps: {
    understand: [
      p('Every topic follows the same path. You read the idea, watch it run on real data, write the code yourself, test it against hidden cases, then pass a short quiz. A topic counts as mastered only from that evidence.'),
      table(['Stage', 'What you do'], [
        ['Read', 'The idea, how it works, and what it costs'],
        ['Watch it run', 'An animation or a dry-run table, step by step'],
        ['Write it', 'Solve the first problem from a starter'],
        ['Test it', 'More problems, checked against hidden tests'],
        ['Quiz', 'Questions plus a problem, 80% to pass'],
      ]),
    ],
    logic: [
      ol([
        'Read once without notes. Then close the page and say the idea out loud.',
        'Predict before you run: guess the output, then press Run.',
        'Try the problem for 15 minutes before opening a hint.',
        'Hints go concept → approach → strategy. Take one at a time.',
        'After the solution, rewrite it from memory the next day.',
      ], 'The study loop'),
      key('Struggle is the point', 'The minutes you spend stuck are the minutes you learn in. A hint too early skips them.'),
    ],
    java: [
      p('Every example with a Run button is a real program. Change it and run it again.'),
      java('Your first run', String.raw`public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Kadamly");
        System.out.println(2 + 3);
    }
}`, 'Hello, Kadamly\n5'),
      tip('Two runners', 'Examples run in your browser. A few Java features (reading keyboard input, printf with decimals) need a full JDK and are marked “read only”.'),
    ],
    complexity: [
      p('From the Complexity analysis module on, every topic ends its reading with what the code costs in time and memory. You will learn to estimate that before you run anything.'),
    ],
    practise: [
      q(choice('htl-p-1', 'You have tried a problem for 5 minutes and feel stuck. What next?', ['Open the full solution', 'Keep going, then take the first hint after about 15 minutes', 'Skip the topic', 'Copy the starter and submit'], 1, 'Effort before hints is what makes it stick. Then take hints one at a time.', 'study-method')),
    ],
  },
  mistakes: [
    'Reading every topic without writing code: it feels like progress but fades in days.',
    'Opening all hints at once instead of one at a time.',
    'Moving on after a pass without rewriting the solution from memory.',
  ],
  interview: [
    { q: 'How do you prepare for coding interviews?', a: 'Topic by topic: learn the pattern, solve problems with it, and re-solve them later from memory, timed.' },
  ],
  problems: [],
  assessment: {
    quiz: [
      order('htl-a-1', 'Put the stages of a topic in order.', ['Read', 'Watch it run', 'Write it', 'Test it', 'Quiz'], 'Understand first, then see it, then build it, then prove it.', 'study-method'),
      choice('htl-a-2', 'What marks a topic as mastered?', ['Opening every page', 'Passing its tests and quiz', 'Watching the animation', 'Spending 30 minutes on it'], 1, 'Only evidence counts: passing tests and the quiz.', 'study-method'),
      multi('htl-a-3', 'Which habits help DSA stick? (Choose all that apply.)', ['Predict output before running', 'Rewrite solutions from memory later', 'Read all hints first', 'Explain the idea out loud'], [0, 1, 3], 'Active recall works; reading hints first skips the thinking.', 'study-method'),
      output('htl-a-4', 'What does this print?', 'System.out.println(2 + 3 + "x");', '5x', 'Left to right: 2 + 3 is 5, then 5 + "x" joins to "5x".', 'study-method'),
    ],
    problems: [],
  },
  takeaways: [
    'Every topic: Read, Watch it run, Write it, Test it, Quiz.',
    'Predict, then run. Try, then hint.',
    'Rewrite from memory to make it last.',
  ],
  sources: [{ title: 'Brown, Roediger & McDaniel, Make It Stick (2014): retrieval practice and spacing' }],
}
