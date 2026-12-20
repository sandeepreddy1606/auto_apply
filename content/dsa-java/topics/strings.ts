import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, tip, trace, ul, warn } from '../kit'

export const stringBasics: Topic = {
  id: 'string-basics',
  title: 'Strings in depth',
  summary: 'Immutability, the cost of each String operation, StringBuilder, and chars as numbers.',
  tagline: 'Know what each call costs',
  hook: { big: 'O(n²)', small: 'is what s += c in a loop really costs.' },
  terms: [
    { term: 'Immutable', def: 'A String never changes; “changing” it builds a new one.' },
    { term: 'StringBuilder', def: 'A mutable, growable char buffer: append is amortised O(1).' },
    { term: 'char arithmetic', def: 'chars are numbers: \'c\' − \'a\' is 2.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['strings-java', 'analysing-loops'],
  objectives: [
    'Know the cost of charAt, substring, concatenation, equals',
    'Build strings with StringBuilder',
    'Convert between chars, digits and indices',
  ],
  concepts: ['strings'],
  steps: {
    understand: [
      table(['Operation', 'Cost'], [
        ['s.charAt(i), s.length()', 'O(1)'],
        ['s.substring(i, j)', 'O(j − i) (it copies)'],
        ['s + t', 'O(|s| + |t|)'],
        ['s.equals(t), s.compareTo(t)', 'O(min length)'],
        ['s.indexOf(t), s.contains(t)', 'O(|s| · |t|) worst case'],
        ['sb.append(c)', 'O(1) amortised'],
        ['s.toCharArray()', 'O(n) copy'],
      ]),
      key('Change it? Use char[] or StringBuilder', 'To edit characters, convert to a char[] (then new String(arr)) or use a StringBuilder (setCharAt, reverse, deleteCharAt).'),
    ],
    logic: [
      ul([
        'Letter to index: c − \'a\'. Index to letter: (char) (\'a\' + i).',
        'Digit char to int: c − \'0\'.',
        'Character.isLetterOrDigit, toLowerCase help with messy input.',
        'Compare strings with equals, never ==.',
      ]),
      warn('Hidden O(n) calls', 'substring and + inside a loop make it O(n²). Pass indices instead of substrings when you can.'),
    ],
    java: [
      java('Builders and char arithmetic', String.raw`public class Main {
    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder();
        for (char c = 'a'; c <= 'e'; c++) sb.append(c);
        String forward = sb.toString();
        System.out.println(forward + " " + sb.reverse());
        char[] arr = "hello".toCharArray();
        arr[0] = Character.toUpperCase(arr[0]);
        System.out.println(new String(arr));
        String num = "4096";
        int value = 0;
        for (char c : num.toCharArray()) value = value * 10 + (c - '0');
        System.out.println(value + 1);
        System.out.println((char) ('a' + 25) + " " + ('z' - 'a'));
    }
}`, 'abcde edcba\nHello\n4097\nz 25'),
    ],
    dryrun: [
      trace(['c', 'c − \'0\'', 'value = value·10 + d'], [['4', '4', '4'], ['0', '0', '40'], ['9', '9', '409'], ['6', '6', '4096']]),
      q(output('sb-dry-1', 'What does this print?', 'String s = "abc";\ns.toUpperCase();\nSystem.out.println(s);', 'abc', 'Strings are immutable: toUpperCase returns a new string, which was thrown away.', 'strings')),
    ],
    complexity: [p('Building a string of length n with StringBuilder is O(n); with += it is O(n²). Most string algorithms ahead are O(n) or O(n · alphabet).')],
    practise: [
      q(choice('sb-p-1', 'Cost of s.substring(0, n/2)?', ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], 2, 'It copies n/2 characters.', 'strings')),
      q(choice('sb-p-2', '(char) (\'a\' + 2) is…', ['\'b\'', '\'c\'', '99', '\'a2\''], 1, 'a = 0, b = 1, c = 2.', 'strings')),
    ],
  },
  mistakes: [
    'Calling a String method and ignoring its result.',
    'Using += in loops.',
    'Comparing strings with ==.',
  ],
  interview: [{ q: 'Why are Java Strings immutable?', a: 'They can be shared safely (string pool, hash keys, threads) and their hash code can be cached.' }],
  problems: [
    problem({
      id: 'sb-to-int', title: 'Parse a number by hand', difficulty: 'easy', concepts: ['strings'],
      statement: 's is an optional "-" followed by digits. Return its value without Integer.parseInt. It fits in an int.',
      constraints: ['1 ≤ s.length ≤ 11'],
      sig: { name: 'toInt', params: [['s', 'String']], returns: 'int' },
      tests: [
        { args: ['4096'], expect: 4096, sample: true }, { args: ['-42'], expect: -42, sample: true }, { args: ['0'], expect: 0 },
        { args: ['007'], expect: 7, note: 'leading zeros' }, { args: ['-2147483648'], expect: -2147483648, note: 'the smallest int' },
      ],
      hints: ['Each digit: value = value · 10 + (c − \'0\').', 'Remember the sign and skip the "-".', 'Accumulate in a long, then apply the sign, so −2³¹ doesn’t overflow.'],
      approaches: [{ title: 'Digit by digit', idea: 'Horner’s rule on the digits.', code: String.raw`class Solution {
    public int toInt(String s) {
        int i = 0;
        boolean neg = s.charAt(0) == '-';
        if (neg) i = 1;
        long v = 0;
        for (; i < s.length(); i++) v = v * 10 + (s.charAt(i) - '0');
        return (int) (neg ? -v : v);
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'sb-caesar', title: 'Shift letters', difficulty: 'easy', concepts: ['strings'],
      statement: 's has lowercase letters and spaces. Shift each letter k places forward in the alphabet, wrapping z → a. Keep spaces.',
      constraints: ['0 ≤ s.length ≤ 10⁵', '0 ≤ k ≤ 10⁹'],
      sig: { name: 'shift', params: [['s', 'String'], ['k', 'int']], returns: 'String' },
      tests: [
        { args: ['abc', 1], expect: 'bcd', sample: true }, { args: ['xyz', 3], expect: 'abc' }, { args: ['', 5], expect: '' },
        { args: ['hello world', 26], expect: 'hello world' }, { args: ['a', 1000000000], expect: 'm', note: 'reduce k mod 26' },
      ],
      hints: ['Letter → index 0..25 → shift → letter.', '(c − \'a\' + k) % 26, after k %= 26.', 'Use a StringBuilder or char[].'],
      approaches: [{ title: 'char arithmetic', idea: 'Map to 0..25, add, wrap, map back.', code: String.raw`class Solution {
    public String shift(String s, int k) {
        k %= 26;
        char[] a = s.toCharArray();
        for (int i = 0; i < a.length; i++) {
            if (a[i] != ' ') a[i] = (char) ('a' + (a[i] - 'a' + k) % 26);
        }
        return new String(a);
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('sb-a-1', 'Appending n characters with s += c costs…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'], 2, 'Each += copies the whole string so far.', 'strings'),
      choice('sb-a-2', 'Which converts the digit char c to its value?', ['(int) c', 'c − \'0\'', 'Integer.valueOf(c)', 'c − \'a\''], 1, '\'7\' − \'0\' = 7.', 'strings'),
      output('sb-a-3', 'What does this print?', 'StringBuilder sb = new StringBuilder("abc");\nsb.setCharAt(1, \'X\');\nsb.append(\'d\');\nSystem.out.println(sb);', 'aXcd', 'StringBuilder changes in place.', 'strings'),
      choice('sb-a-4', 's.charAt(i) costs…', ['O(1)', 'O(i)', 'O(n)', 'O(log n)'], 0, 'Strings are backed by an array.', 'strings'),
    ],
    problems: ['sb-caesar'],
  },
  takeaways: [
    'Strings are immutable; use StringBuilder or char[] to build or edit.',
    'charAt is O(1); substring and + copy.',
    'c − \'a\' and c − \'0\' turn chars into numbers.',
  ],
  sources: [{ title: 'Java SE 17 API: String', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/String.html' }],
}

export const frequency: Topic = {
  id: 'frequency',
  title: 'Frequency arrays: anagrams and more',
  summary: 'Count characters with int[26] to compare, group and check strings in linear time.',
  tagline: 'Count, then compare',
  hook: { big: 'int[26]', small: 'answers “same letters?” faster than sorting.' },
  terms: [
    { term: 'Frequency array', def: 'count[c − \'a\'] = how many times letter c appears.' },
    { term: 'Anagram', def: 'Same letters, same counts, any order: listen / silent.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['string-basics'],
  objectives: [
    'Build and compare frequency arrays',
    'Check anagrams in O(n)',
    'Group anagrams with a canonical key',
  ],
  concepts: ['strings', 'counting'],
  steps: {
    understand: [
      p('Two strings are anagrams exactly when every letter appears the same number of times. Count letters of the first (+1), uncount the second (−1); they are anagrams if every count ends at 0.'),
      key('Array beats map', 'For 26 lowercase letters, int[26] is faster and simpler than HashMap<Character, Integer>. Use a map only when the alphabet is large or unknown.'),
    ],
    logic: [
      ul([
        'Anagram: lengths equal, then +1 / −1 counts, all zero.',
        'First unique character: count everything, then scan for count 1.',
        'Group anagrams: key = sorted letters, or the 26 counts joined into a string.',
        'Can s be built from t’s letters? count t, subtract s, nothing goes negative.',
      ]),
      tip('Beyond letters', 'int[128] covers ASCII; int[256] all bytes.'),
    ],
    java: [
      java('Anagrams and first unique', String.raw`import java.util.*;

public class Main {
    static boolean anagram(String a, String b) {
        if (a.length() != b.length()) return false;
        int[] c = new int[26];
        for (int i = 0; i < a.length(); i++) { c[a.charAt(i) - 'a']++; c[b.charAt(i) - 'a']--; }
        for (int x : c) if (x != 0) return false;
        return true;
    }

    public static void main(String[] args) {
        System.out.println(anagram("listen", "silent") + " " + anagram("rat", "car"));
        String s = "leetcode";
        int[] c = new int[26];
        for (char ch : s.toCharArray()) c[ch - 'a']++;
        for (int i = 0; i < s.length(); i++) if (c[s.charAt(i) - 'a'] == 1) { System.out.println(i); break; }
        char[] k = "eat".toCharArray();
        Arrays.sort(k);
        System.out.println(new String(k));
    }
}`, 'true false\n0\naet'),
    ],
    dryrun: [
      trace(['i', 'a[i] +1', 'b[i] −1', 'non-zero counts'], [['0', 'l', 's', 'l:1 s:−1'], ['1', 'i', 'i', 'l:1 s:−1'], ['2', 's', 'l', 'none'], ['3', 't', 'e', 't:1 e:−1'], ['4', 'e', 'n', 't:1 n:−1'], ['5', 'n', 't', 'none → anagram']], 'listen vs silent'),
      q(choice('fq-dry-1', 'Key for grouping anagrams of "tea", "eat", "ate":', ['"tea"', '"aet"', 'their length', 'their first letter'], 1, 'All three sort to the same "aet".', 'counting')),
    ],
    complexity: [p('Counting is O(n) time and O(26) = O(1) space. Grouping m words of length L: O(m · L log L) with sorted keys, O(m · L) with count keys.')],
    practise: [
      q(choice('fq-p-1', 'Fastest anagram check for lowercase strings of length n?', ['Sort both: O(n log n)', 'int[26] counts: O(n)', 'Compare all permutations', 'HashSet of chars'], 1, 'A set loses counts; sorting is slower.', 'counting')),
      q(choice('fq-p-2', 'Why does a HashSet<Character> fail as an anagram check?', ['It’s slow', 'It ignores how many times each letter appears', 'It can’t hold chars', 'It sorts'], 1, '"aab" and "abb" have the same set.', 'counting')),
    ],
  },
  mistakes: [
    'Forgetting the length check.',
    'Using a set and losing counts.',
    'Indexing int[26] with an uppercase letter or space.',
  ],
  interview: [{ q: 'Find all anagrams of p inside s?', a: 'Slide a window of length |p| over s, updating counts as letters enter and leave; compare to p’s counts. O(n · 26) or O(n) with a match counter.' }],
  problems: [
    problem({
      id: 'fq-anagram', title: 'Valid anagram', difficulty: 'easy', concepts: ['counting'],
      statement: 'Return true if t is an anagram of s. Both are lowercase letters.',
      constraints: ['1 ≤ |s|, |t| ≤ 5 · 10⁴'],
      sig: { name: 'isAnagram', params: [['s', 'String'], ['t', 'String']], returns: 'boolean' },
      tests: [
        { args: ['anagram', 'nagaram'], expect: true, sample: true }, { args: ['rat', 'car'], expect: false }, { args: ['a', 'ab'], expect: false, note: 'lengths differ' },
        { args: ['aab', 'abb'], expect: false, note: 'same letters, different counts' }, { args: ['z', 'z'], expect: true },
      ],
      hints: ['Different lengths can’t be anagrams.', 'Count letters of s up and t down.', 'All 26 counts must end at zero.'],
      approaches: [{ title: 'Count array', idea: '+1 for s, −1 for t.', code: String.raw`class Solution {
    public boolean isAnagram(String s, String t) {
        if (s.length() != t.length()) return false;
        int[] c = new int[26];
        for (int i = 0; i < s.length(); i++) { c[s.charAt(i) - 'a']++; c[t.charAt(i) - 'a']--; }
        for (int x : c) if (x != 0) return false;
        return true;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'fq-first-unique', title: 'First unique character', difficulty: 'easy', concepts: ['counting'],
      statement: 'Return the index of the first character in s that appears exactly once, or −1.',
      constraints: ['1 ≤ |s| ≤ 10⁵', 'lowercase letters'],
      sig: { name: 'firstUnique', params: [['s', 'String']], returns: 'int' },
      tests: [
        { args: ['leetcode'], expect: 0, sample: true }, { args: ['loveleetcode'], expect: 2 }, { args: ['aabb'], expect: -1 },
        { args: ['z'], expect: 0 }, { args: ['aabbc'], expect: 4 },
      ],
      hints: ['Two passes.', 'First count every letter.', 'Then scan s in order and return the first index with count 1.'],
      approaches: [{ title: 'Count, then scan', idea: 'Counts first, order second.', code: String.raw`class Solution {
    public int firstUnique(String s) {
        int[] c = new int[26];
        for (int i = 0; i < s.length(); i++) c[s.charAt(i) - 'a']++;
        for (int i = 0; i < s.length(); i++) if (c[s.charAt(i) - 'a'] == 1) return i;
        return -1;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'fq-group', title: 'Group anagrams', difficulty: 'medium', concepts: ['counting', 'hashing'],
      statement: 'Group the words that are anagrams of each other. Return the groups in any order; words inside a group in any order.',
      constraints: ['1 ≤ words.length ≤ 10⁴', '0 ≤ |word| ≤ 100, lowercase'],
      sig: { name: 'group', params: [['words', 'String[]']], returns: 'List<List<String>>' },
      compare: 'unordered-nested',
      tests: [
        { args: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']], expect: [['bat'], ['nat', 'tan'], ['ate', 'eat', 'tea']], sample: true },
        { args: [['']], expect: [['']] }, { args: [['a']], expect: [['a']] },
        { args: [['ab', 'ba', 'abc', 'cab', 'x']], expect: [['ab', 'ba'], ['abc', 'cab'], ['x']] }, { args: [['aa', 'a']], expect: [['aa'], ['a']] },
      ],
      hints: ['Anagrams need the same key.', 'Sorting a word’s letters gives a key.', 'HashMap<String, List<String>>; return new ArrayList<>(map.values()).'],
      approaches: [{ title: 'Sorted-letters key', idea: 'Words with the same sorted letters share a bucket.', code: String.raw`import java.util.*;

class Solution {
    public List<List<String>> group(String[] words) {
        Map<String, List<String>> m = new HashMap<>();
        for (String w : words) {
            char[] k = w.toCharArray();
            Arrays.sort(k);
            m.computeIfAbsent(new String(k), x -> new ArrayList<>()).add(w);
        }
        return new ArrayList<>(m.values());
    }
}`, time: 'O(m · L log L)', space: 'O(m · L)' }],
      expected: { time: 'O(m · L log L)', space: 'O(m · L)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('fq-a-1', 'int[26] counting uses how much extra space?', ['O(n)', 'O(1)', 'O(26n)', 'O(log n)'], 1, 'Fixed size, whatever n is.', 'counting'),
      choice('fq-a-2', '"aab" and "aba" are…', ['not anagrams', 'anagrams', 'equal', 'palindromes only'], 1, 'Two a’s and one b each.', 'counting'),
      output('fq-a-3', 'What does this print?', 'int[] c = new int[26];\nfor (char ch : "banana".toCharArray()) c[ch - \'a\']++;\nSystem.out.println(c[0] + "" + c[1] + c[13]);', '312', 'a ×3, b ×1, n ×2.', 'counting'),
      choice('fq-a-4', 'Good key for grouping anagrams:', ['the word itself', 'the sorted word', 'the length', 'the hash code of the word'], 1, 'All anagrams sort to the same string.', 'counting'),
    ],
    problems: ['fq-group'],
  },
  takeaways: [
    'Count letters with int[26].',
    'Anagram = same counts.',
    'Group with a canonical key.',
  ],
  sources: [{ title: 'Sedgewick & Wayne, Algorithms 4th ed., §5.1 (key-indexed counting)' }],
}

export const palindromes: Topic = {
  id: 'palindromes',
  title: 'Palindromes',
  summary: 'Check palindromes with two pointers, and find the longest palindromic substring by expanding around centres.',
  tagline: 'Same both ways',
  hook: { big: '2n − 1', small: 'centres to expand from, and every palindrome has one.' },
  terms: [
    { term: 'Palindrome', def: 'Reads the same forwards and backwards: racecar, abba.' },
    { term: 'Centre', def: 'A character (odd length) or a gap between two (even length).' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['string-basics'],
  objectives: [
    'Check a palindrome with two pointers, skipping what doesn’t count',
    'Find the longest palindromic substring in O(n²)',
    'Know when one deletion can make a palindrome',
  ],
  concepts: ['strings', 'two-pointers'],
  steps: {
    understand: [
      p('Compare s[i] with s[j] from the outside in. If every pair matches, it’s a palindrome. To find the longest palindrome inside s, grow outward from each of the 2n − 1 centres while the ends match.'),
      key('Odd and even', 'Odd palindromes centre on a character (aba); even ones on a gap (abba). Expand from (i, i) and from (i, i + 1).'),
    ],
    logic: [
      ul([
        'Check: i = 0, j = n − 1; while i < j, compare and move inwards.',
        'Ignore punctuation and case: skip non-alphanumerics, compare lowercase.',
        'Expand(l, r): while l ≥ 0, r < n, s[l] == s[r]: l−−, r++. Length = r − l − 1.',
        'One deletion allowed: at the first mismatch, try skipping either side.',
      ]),
      warn('Building reversed strings', 'new StringBuilder(s).reverse().toString().equals(s) works but uses O(n) extra memory; two pointers use O(1).'),
    ],
    java: [
      java('Check and expand', String.raw`public class Main {
    static boolean isPal(String s) {
        for (int i = 0, j = s.length() - 1; i < j; i++, j--)
            if (s.charAt(i) != s.charAt(j)) return false;
        return true;
    }

    static int expand(String s, int l, int r) {
        while (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) { l--; r++; }
        return r - l - 1;
    }

    public static void main(String[] args) {
        System.out.println(isPal("racecar") + " " + isPal("abca"));
        String s = "forgeeksskeegfor";
        int best = 0, start = 0;
        for (int i = 0; i < s.length(); i++) {
            int len = Math.max(expand(s, i, i), expand(s, i, i + 1));
            if (len > best) { best = len; start = i - (len - 1) / 2; }
        }
        System.out.println(s.substring(start, start + best));
    }
}`, 'true false\ngeeksskeeg'),
    ],
    dryrun: [
      trace(['l', 'r', 's[l] = s[r]?'], [['2', '3', 'b = b ✓'], ['1', '4', 'a = a ✓'], ['0', '5', 'x ≠ y ✗ stop']], 'expand("xabbay", 2, 3) → length 4'),
      q(output('pa-dry-1', 'What does this print?', 'String s = "noon";\nint l = 1, r = 2;\nwhile (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) { l--; r++; }\nSystem.out.println(r - l - 1);', '4', 'Expands to the whole word.', 'strings')),
    ],
    complexity: [p('Check: O(n) time, O(1) space. Longest palindromic substring by expansion: O(n²) time, O(1) space. (Manacher’s algorithm does it in O(n), rarely needed.)')],
    practise: [
      q(choice('pa-p-1', 'How many centres does a string of length n have?', ['n', 'n + 1', '2n − 1', 'n²'], 2, 'n characters plus n − 1 gaps.', 'strings')),
      q(choice('pa-p-2', 'Is "A man, a plan, a canal: Panama" a palindrome after ignoring case and punctuation?', ['Yes', 'No'], 0, 'amanaplanacanalpanama reads the same both ways.', 'strings')),
    ],
  },
  mistakes: [
    'Expanding only odd centres and missing "abba".',
    'Comparing without lowercasing when case shouldn’t matter.',
    'Off-by-one in the start index after expanding.',
  ],
  interview: [{ q: 'Longest palindromic substring in better than O(n²)?', a: 'Manacher’s algorithm reuses mirror information to get O(n); in interviews the O(n²) centre expansion is usually enough.' }],
  problems: [
    problem({
      id: 'pa-clean', title: 'Valid palindrome', difficulty: 'easy', concepts: ['two-pointers', 'strings'],
      statement: 'Return true if s is a palindrome after keeping only letters and digits and ignoring case.',
      constraints: ['1 ≤ |s| ≤ 2 · 10⁵'],
      sig: { name: 'isPalindrome', params: [['s', 'String']], returns: 'boolean' },
      tests: [
        { args: ['A man, a plan, a canal: Panama'], expect: true, sample: true }, { args: ['race a car'], expect: false }, { args: [' '], expect: true, note: 'nothing left is a palindrome' },
        { args: ['0P'], expect: false }, { args: ['ab_a'], expect: true },
      ],
      hints: ['Two pointers from both ends.', 'Skip characters that aren’t letters or digits.', 'Compare Character.toLowerCase of both.'],
      approaches: [{ title: 'Skipping two pointers', idea: 'Move past junk, compare lowercased.', code: String.raw`class Solution {
    public boolean isPalindrome(String s) {
        int i = 0, j = s.length() - 1;
        while (i < j) {
            if (!Character.isLetterOrDigit(s.charAt(i))) { i++; continue; }
            if (!Character.isLetterOrDigit(s.charAt(j))) { j--; continue; }
            if (Character.toLowerCase(s.charAt(i)) != Character.toLowerCase(s.charAt(j))) return false;
            i++; j--;
        }
        return true;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
    problem({
      id: 'pa-longest', title: 'Longest palindromic substring', difficulty: 'medium', concepts: ['strings'],
      statement: 'Return the longest palindromic substring of s. If several have the maximum length, return the one that starts first.',
      constraints: ['1 ≤ |s| ≤ 1000'],
      sig: { name: 'longest', params: [['s', 'String']], returns: 'String' },
      tests: [
        { args: ['babad'], expect: 'bab', sample: true }, { args: ['cbbd'], expect: 'bb' }, { args: ['a'], expect: 'a' },
        { args: ['forgeeksskeegfor'], expect: 'geeksskeeg' }, { args: ['abc'], expect: 'a', note: 'every single char ties; take the first' },
      ],
      hints: ['Every palindrome has a centre.', 'Expand from (i, i) and (i, i + 1).', 'Update only on strictly longer, so the earliest wins ties.'],
      approaches: [{ title: 'Expand around centres', idea: 'Try all 2n − 1 centres.', code: String.raw`class Solution {
    public String longest(String s) {
        int best = 0, start = 0;
        for (int i = 0; i < s.length(); i++) {
            int len = Math.max(expand(s, i, i), expand(s, i, i + 1));
            if (len > best) { best = len; start = i - (len - 1) / 2; }
        }
        return s.substring(start, start + best);
    }

    private int expand(String s, int l, int r) {
        while (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) { l--; r++; }
        return r - l - 1;
    }
}`, time: 'O(n²)', space: 'O(1)' }],
      expected: { time: 'O(n²)', space: 'O(1)' },
    }),
    problem({
      id: 'pa-one-delete', title: 'Palindrome after one deletion', difficulty: 'medium', concepts: ['two-pointers', 'strings'],
      statement: 'Return true if s can become a palindrome by deleting at most one character.',
      constraints: ['1 ≤ |s| ≤ 10⁵', 'lowercase letters'],
      sig: { name: 'validPalindrome', params: [['s', 'String']], returns: 'boolean' },
      tests: [
        { args: ['aba'], expect: true, sample: true }, { args: ['abca'], expect: true, sample: true }, { args: ['abc'], expect: false },
        { args: ['deeee'], expect: true }, { args: ['ebcbbececabbacecbbcbe'], expect: true },
      ],
      hints: ['Two pointers until the first mismatch.', 'Then one of s[i] or s[j] must go.', 'Check whether s[i+1..j] or s[i..j−1] is a palindrome.'],
      approaches: [{ title: 'Skip one side on mismatch', idea: 'At most one branch, each O(n).', code: String.raw`class Solution {
    public boolean validPalindrome(String s) {
        int i = 0, j = s.length() - 1;
        while (i < j) {
            if (s.charAt(i) != s.charAt(j)) return pal(s, i + 1, j) || pal(s, i, j - 1);
            i++; j--;
        }
        return true;
    }

    private boolean pal(String s, int i, int j) {
        while (i < j) if (s.charAt(i++) != s.charAt(j--)) return false;
        return true;
    }
}`, time: 'O(n)', space: 'O(1)' }],
      expected: { time: 'O(n)', space: 'O(1)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('pa-a-1', 'Two-pointer palindrome check uses extra space…', ['O(n)', 'O(1)', 'O(log n)', 'O(n²)'], 1, 'Just two indices.', 'two-pointers'),
      choice('pa-a-2', 'Why expand from (i, i + 1) as well as (i, i)?', ['Speed', 'Even-length palindromes centre on a gap', 'To skip spaces', 'It’s not needed'], 1, '"abba" has no middle character.', 'strings'),
      output('pa-a-3', 'What does this print?', 'String s = "level";\nboolean ok = true;\nfor (int i = 0, j = s.length() - 1; i < j; i++, j--) if (s.charAt(i) != s.charAt(j)) ok = false;\nSystem.out.println(ok);', 'true', 'l-l, e-e match; v is the centre.', 'strings'),
      choice('pa-a-4', 'Longest palindromic substring by expansion runs in…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(n³)'], 2, 'n centres, up to n steps each.', 'strings'),
    ],
    problems: ['pa-longest'],
  },
  takeaways: [
    'Two pointers check in O(n), O(1) space.',
    'Expand from 2n − 1 centres for the longest palindrome.',
    'One deletion: branch once at the first mismatch.',
  ],
  sources: [{ title: 'Gusfield, Algorithms on Strings, Trees and Sequences (1997), §9.2' }],
}

export const substrings: Topic = {
  id: 'substrings',
  title: 'Substrings and subsequences',
  summary: 'Contiguous substrings versus order-keeping subsequences: counting them, checking them, and comparing them.',
  tagline: 'Contiguous or just in order?',
  hook: { big: 'n(n+1)/2 vs 2ⁿ', small: 'substrings versus subsequences of a string of length n.' },
  terms: [
    { term: 'Substring', def: 'A contiguous piece: "ell" in "hello".' },
    { term: 'Subsequence', def: 'Characters in order, gaps allowed: "hlo" in "hello".' },
    { term: 'Prefix / suffix', def: 'A substring that starts at the beginning / ends at the end.' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['string-basics'],
  objectives: [
    'Tell substrings from subsequences and count them',
    'Check “is s a subsequence of t?” in O(|t|)',
    'Find the longest common prefix',
  ],
  concepts: ['strings', 'two-pointers'],
  steps: {
    understand: [
      table(['', 'Substring', 'Subsequence'], [
        ['Contiguous?', 'yes', 'no, but order kept'],
        ['How many in length n', 'n(n + 1)/2 non-empty', '2ⁿ − 1 non-empty'],
        ['Example in "abc"', 'a, b, c, ab, bc, abc', 'also ac'],
        ['Typical tools', 'two loops, sliding window, hashing', 'two pointers, DP'],
      ]),
      key('Subsequence check', 'Walk t once with a pointer into s. Each time t’s character equals s[i], advance i. If i reaches |s|, s is a subsequence. Greedy matching is always safe.'),
    ],
    logic: [
      ul([
        'Generate all substrings: for i, for j > i: s.substring(i, j). O(n²) of them, O(n³) characters.',
        'Longest common prefix: compare column by column until a mismatch or a word ends.',
        'Longest common subsequence of two strings needs DP (later module).',
      ]),
      warn('Don’t generate subsequences blindly', '2ⁿ explodes beyond n ≈ 20. Most subsequence questions have a two-pointer or DP answer.'),
    ],
    java: [
      java('Substrings, subsequence check, common prefix', String.raw`public class Main {
    static boolean isSubseq(String s, String t) {
        int i = 0;
        for (int j = 0; j < t.length() && i < s.length(); j++)
            if (s.charAt(i) == t.charAt(j)) i++;
        return i == s.length();
    }

    public static void main(String[] args) {
        String s = "abc";
        StringBuilder all = new StringBuilder();
        for (int i = 0; i < s.length(); i++)
            for (int j = i + 1; j <= s.length(); j++) all.append(s, i, j).append(' ');
        System.out.println(all.toString().trim());
        System.out.println(isSubseq("ace", "abcde") + " " + isSubseq("aec", "abcde"));
        String[] w = {"flower", "flow", "flight"};
        String pre = w[0];
        for (String x : w) while (!x.startsWith(pre)) pre = pre.substring(0, pre.length() - 1);
        System.out.println(pre);
    }
}`, 'a ab abc b bc c\ntrue false\nfl'),
    ],
    dryrun: [
      trace(['t[j]', 's[i] wanted', 'match?', 'i after'], [['a', 'a', 'yes', '1'], ['b', 'c', 'no', '1'], ['c', 'c', 'yes', '2'], ['d', 'e', 'no', '2'], ['e', 'e', 'yes', '3 = |s| ✓']], 'is "ace" a subsequence of "abcde"?'),
      q(choice('ss-dry-1', 'Is "ac" a substring of "abc"?', ['Yes', 'No, but it is a subsequence', 'Neither', 'Both'], 1, 'a and c aren’t adjacent in "abc".', 'strings')),
    ],
    complexity: [p('Subsequence check: O(|t|). Longest common prefix of m words: O(total characters). Listing all substrings: O(n²) substrings.')],
    practise: [
      q(choice('ss-p-1', 'How many non-empty substrings does "abcd" have?', ['4', '10', '15', '16'], 1, '4 · 5 / 2 = 10.', 'strings')),
      q(choice('ss-p-2', 'How many non-empty subsequences does "abcd" have?', ['10', '15', '16', '24'], 1, '2⁴ − 1 = 15.', 'strings')),
    ],
  },
  mistakes: [
    'Mixing up substring and subsequence in the problem statement.',
    'Generating all subsequences for n = 10⁵.',
    'substring(i, j) excludes j: off-by-one.',
  ],
  interview: [{ q: 'Many queries “is sᵢ a subsequence of t”?', a: 'Precompute, for each position in t and each letter, the next index of that letter; then each query is O(|sᵢ|).' }],
  problems: [
    problem({
      id: 'ss-is-subseq', title: 'Is subsequence', difficulty: 'easy', concepts: ['two-pointers', 'strings'],
      statement: 'Return true if s is a subsequence of t.',
      constraints: ['0 ≤ |s| ≤ 100', '0 ≤ |t| ≤ 10⁴'],
      sig: { name: 'isSubsequence', params: [['s', 'String'], ['t', 'String']], returns: 'boolean' },
      tests: [
        { args: ['abc', 'ahbgdc'], expect: true, sample: true }, { args: ['axc', 'ahbgdc'], expect: false }, { args: ['', 'abc'], expect: true, note: 'empty is a subsequence of anything' },
        { args: ['a', ''], expect: false }, { args: ['aaa', 'aa'], expect: false },
      ],
      hints: ['One pointer into s, one into t.', 'Advance s’s pointer only on a match.', 'Success if s’s pointer reaches the end.'],
      approaches: [{ title: 'Greedy two pointers', idea: 'Match each char of s as early as possible.', code: String.raw`class Solution {
    public boolean isSubsequence(String s, String t) {
        int i = 0;
        for (int j = 0; j < t.length() && i < s.length(); j++)
            if (s.charAt(i) == t.charAt(j)) i++;
        return i == s.length();
    }
}`, time: 'O(|t|)', space: 'O(1)' }],
      expected: { time: 'O(|t|)', space: 'O(1)' },
    }),
    problem({
      id: 'ss-lcp', title: 'Longest common prefix', difficulty: 'easy', concepts: ['strings'],
      statement: 'Return the longest string that is a prefix of every word, or "" if none.',
      constraints: ['1 ≤ words.length ≤ 200', '0 ≤ |word| ≤ 200'],
      sig: { name: 'commonPrefix', params: [['words', 'String[]']], returns: 'String' },
      tests: [
        { args: [['flower', 'flow', 'flight']], expect: 'fl', sample: true }, { args: [['dog', 'racecar', 'car']], expect: '' }, { args: [['alone']], expect: 'alone' },
        { args: [['', 'a']], expect: '' }, { args: [['ab', 'abc', 'abcd']], expect: 'ab' },
      ],
      hints: ['Compare column by column.', 'Stop at the first column where a word ends or differs.', 'The prefix is words[0].substring(0, column).'],
      approaches: [{ title: 'Vertical scan', idea: 'Check position k in every word.', code: String.raw`class Solution {
    public String commonPrefix(String[] words) {
        String first = words[0];
        for (int k = 0; k < first.length(); k++) {
            char c = first.charAt(k);
            for (String w : words) if (k >= w.length() || w.charAt(k) != c) return first.substring(0, k);
        }
        return first;
    }
}`, time: 'O(total chars)', space: 'O(1)' }],
      expected: { time: 'O(S)', space: 'O(1)' },
    }),
    problem({
      id: 'ss-count-distinct', title: 'Distinct substrings (small)', difficulty: 'medium', concepts: ['strings', 'hashing'],
      statement: 'Return how many distinct non-empty substrings s has.',
      constraints: ['1 ≤ |s| ≤ 200'],
      sig: { name: 'distinctSubstrings', params: [['s', 'String']], returns: 'int' },
      tests: [
        { args: ['abc'], expect: 6, sample: true }, { args: ['aaa'], expect: 3, sample: true }, { args: ['a'], expect: 1 },
        { args: ['abab'], expect: 7 }, { args: ['abcd'], expect: 10 },
      ],
      hints: ['n is small: listing all substrings is fine.', 'Two loops over start and end.', 'Put each substring in a HashSet; return its size.'],
      approaches: [{ title: 'Set of all substrings', idea: 'O(n²) substrings, each hashed.', code: String.raw`import java.util.*;

class Solution {
    public int distinctSubstrings(String s) {
        Set<String> set = new HashSet<>();
        for (int i = 0; i < s.length(); i++)
            for (int j = i + 1; j <= s.length(); j++) set.add(s.substring(i, j));
        return set.size();
    }
}`, time: 'O(n³)', space: 'O(n³)' }],
      expected: { time: 'O(n³)', space: 'O(n³)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('ss-a-1', '"hlo" in "hello" is…', ['a substring', 'a subsequence', 'both', 'neither'], 1, 'In order, not contiguous.', 'strings'),
      choice('ss-a-2', 'Subsequence check of s in t costs…', ['O(|s| · |t|)', 'O(|t|)', 'O(2^|s|)', 'O(|s|²)'], 1, 'One pass over t.', 'two-pointers'),
      output('ss-a-3', 'What does this print?', 'System.out.println("hello".substring(1, 3));', 'el', 'Index 1 up to, not including, 3.', 'strings'),
      choice('ss-a-4', 'Number of non-empty substrings of a length-n string:', ['n', 'n²', 'n(n + 1)/2', '2ⁿ'], 2, 'Choose a start and an end.', 'strings'),
    ],
    problems: ['ss-is-subseq'],
  },
  takeaways: [
    'Substring = contiguous; subsequence = in order.',
    'n(n + 1)/2 substrings, 2ⁿ − 1 subsequences.',
    'Greedy two pointers check subsequences in O(|t|).',
  ],
  sources: [{ title: 'Gusfield, Algorithms on Strings, Trees and Sequences (1997), Ch. 1' }],
}

export const STRINGS = [stringBasics, frequency, palindromes, substrings]
