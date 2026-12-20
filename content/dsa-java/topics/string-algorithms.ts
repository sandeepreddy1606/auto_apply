import type { Topic } from '@/lib/learn/types'

import { choice, java, key, output, p, problem, q, table, trace, ul, warn } from '../kit'

export const kmp: Topic = {
  id: 'kmp',
  title: 'KMP',
  summary: 'Knuth–Morris–Pratt finds a pattern in O(n + m). The prefix function tells you how far you can fall back after a mismatch, so the text pointer never moves backwards.',
  tagline: 'Never re-read the text',
  hook: { big: 'O(n + m)', small: 'instead of O(n · m) for the naive search on inputs like "aaaa…ab".' },
  terms: [
    { term: 'Prefix function (lps)', def: 'lps[i] = length of the longest proper prefix of p[0..i] that is also a suffix of it.' },
    { term: 'Border', def: 'A string that is both a proper prefix and a suffix.' },
  ],
  minutes: 35,
  difficulty: 'hard',
  prerequisites: ['substrings', 'analysing-loops'],
  objectives: [
    'Compute the prefix function',
    'Search with KMP in linear time',
    'Use lps for periodicity questions',
  ],
  concepts: ['strings', 'kmp'],
  steps: {
    understand: [
      p('The naive search restarts one position later after a mismatch, re-reading characters it has already matched. KMP keeps k, the length of the current match. On a mismatch it falls back to lps[k − 1]: the longest prefix of the pattern that still matches the text just read. The text index only moves forward.'),
      table(['i', '0', '1', '2', '3', '4', '5', '6'], [['p[i]', 'a', 'b', 'a', 'b', 'a', 'c', 'a'], ['lps[i]', '0', '0', '1', '2', '3', '0', '1']]),
      key('Why linear', 'k rises by at most 1 per character and every fallback lowers it, so total fallbacks ≤ total rises ≤ n.'),
    ],
    logic: [
      ul([
        'lps: for i ≥ 1, while k > 0 and p[i] ≠ p[k], k = lps[k − 1]; if equal, k++; lps[i] = k.',
        'Search: the same loop over the text; when k == m, record i − m + 1 and set k = lps[k − 1].',
        'Period: the smallest period of p is m − lps[m − 1].',
      ]),
      warn('Fall back, not to zero', 'Resetting k to 0 on a mismatch misses overlapping matches. Fall back through lps.'),
    ],
    java: [
      java('Prefix function and search', String.raw`import java.util.*;

public class Main {
    static int[] lps(String p) {
        int[] f = new int[p.length()];
        for (int i = 1, k = 0; i < p.length(); i++) {
            while (k > 0 && p.charAt(i) != p.charAt(k)) k = f[k - 1];
            if (p.charAt(i) == p.charAt(k)) k++;
            f[i] = k;
        }
        return f;
    }

    static List<Integer> search(String t, String p) {
        int[] f = lps(p);
        List<Integer> out = new ArrayList<>();
        for (int i = 0, k = 0; i < t.length(); i++) {
            while (k > 0 && t.charAt(i) != p.charAt(k)) k = f[k - 1];
            if (t.charAt(i) == p.charAt(k)) k++;
            if (k == p.length()) { out.add(i - k + 1); k = f[k - 1]; }
        }
        return out;
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(lps("ababaca")));
        System.out.println(search("abababa", "aba"));
    }
}`, '[0, 0, 1, 2, 3, 0, 1]\n[0, 2, 4]'),
    ],
    dryrun: [
      trace(['i', 'p[i]', 'k before', 'Action', 'lps[i]'], [['1', 'b', '0', 'b ≠ a', '0'], ['2', 'a', '0', 'match', '1'], ['3', 'b', '1', 'match', '2'], ['4', 'a', '2', 'match', '3'], ['5', 'c', '3', 'fall back 3 → 1 → 0, no match', '0'], ['6', 'a', '0', 'match', '1']], 'lps of "ababaca"'),
      q(choice('km-dry-1', 'After matching "aba" in "abababa", why is the next match at index 2 found?', ['k falls back to lps[2] = 1, keeping the shared "a"', 'The search restarts at 0', 'Luck', 'k resets to 0'], 0, 'Overlapping matches survive the fallback.', 'kmp')),
    ],
    complexity: [p('Prefix function O(m), search O(n): O(n + m) time, O(m) space.')],
    practise: [
      q(output('km-p-1', 'What does this print?', 'String p = "aabaaab";\nint[] f = new int[p.length()];\nfor (int i = 1, k = 0; i < p.length(); i++) {\n    while (k > 0 && p.charAt(i) != p.charAt(k)) k = f[k - 1];\n    if (p.charAt(i) == p.charAt(k)) k++;\n    f[i] = k;\n}\nSystem.out.println(java.util.Arrays.toString(f));', '[0, 1, 0, 1, 2, 2, 3]', 'At index 5, k falls back from 2 to 1, then matches again to reach 2.', 'kmp')),
      q(choice('km-p-2', 'The smallest period of "abcabcabc" (lps[8] = 6) is…', ['3', '6', '9', '2'], 0, 'm − lps[m − 1] = 9 − 6.', 'kmp')),
    ],
  },
  mistakes: [
    'Resetting k to 0 instead of falling back.',
    'Forgetting k = lps[k − 1] after a full match (missing overlaps).',
    'Starting the lps loop at i = 0 (lps[0] is always 0).',
  ],
  interview: [{ q: 'Shortest palindrome by adding characters in front?', a: 'Compute lps of s + "#" + reverse(s). The last value is the longest palindromic prefix; prepend the reverse of the rest.' }],
  problems: [
    problem({
      id: 'km-index-of', title: 'First occurrence', difficulty: 'medium', concepts: ['kmp'],
      statement: 'Return the index of the first occurrence of needle in haystack, or −1. Aim for O(n + m).',
      constraints: ['1 ≤ |haystack|, |needle| ≤ 10⁴'],
      sig: { name: 'strStr', params: [['haystack', 'String'], ['needle', 'String']], returns: 'int' },
      tests: [
        { args: ['sadbutsad', 'sad'], expect: 0, sample: true }, { args: ['leetcode', 'leeto'], expect: -1 }, { args: ['a', 'a'], expect: 0 },
        { args: ['aaaaab', 'aab'], expect: 3, note: 'naive search re-reads a lot here' }, { args: ['abc', 'c'], expect: 2 },
      ],
      hints: ['Build the prefix function of the needle.', 'Scan the haystack keeping k, the matched length.', 'When k reaches m, return i − m + 1.'],
      approaches: [{ title: 'KMP', idea: 'Fall back with lps; never move i backwards.', code: String.raw`class Solution {
    public int strStr(String t, String p) {
        int m = p.length();
        int[] f = new int[m];
        for (int i = 1, k = 0; i < m; i++) {
            while (k > 0 && p.charAt(i) != p.charAt(k)) k = f[k - 1];
            if (p.charAt(i) == p.charAt(k)) k++;
            f[i] = k;
        }
        for (int i = 0, k = 0; i < t.length(); i++) {
            while (k > 0 && t.charAt(i) != p.charAt(k)) k = f[k - 1];
            if (t.charAt(i) == p.charAt(k)) k++;
            if (k == m) return i - m + 1;
        }
        return -1;
    }
}`, time: 'O(n + m)', space: 'O(m)' }],
      expected: { time: 'O(n + m)', space: 'O(m)' },
    }),
    problem({
      id: 'km-repeated', title: 'Repeated substring pattern', difficulty: 'medium', concepts: ['kmp'],
      statement: 'Return true if s is some substring repeated two or more times.',
      constraints: ['1 ≤ |s| ≤ 10⁴'],
      sig: { name: 'repeatedSubstringPattern', params: [['s', 'String']], returns: 'boolean' },
      tests: [
        { args: ['abab'], expect: true, sample: true }, { args: ['aba'], expect: false }, { args: ['abcabcabcabc'], expect: true },
        { args: ['a'], expect: false, note: 'needs at least two copies' }, { args: ['aaaa'], expect: true },
      ],
      hints: ['Compute lps of s.', 'The smallest period is n − lps[n − 1].', 'True if lps[n − 1] > 0 and the period divides n.'],
      approaches: [{ title: 'Period from lps', idea: 'A full border reveals the repeating unit.', code: String.raw`class Solution {
    public boolean repeatedSubstringPattern(String s) {
        int n = s.length();
        int[] f = new int[n];
        for (int i = 1, k = 0; i < n; i++) {
            while (k > 0 && s.charAt(i) != s.charAt(k)) k = f[k - 1];
            if (s.charAt(i) == s.charAt(k)) k++;
            f[i] = k;
        }
        int border = f[n - 1];
        return border > 0 && n % (n - border) == 0;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('km-a-1', 'KMP search runs in…', ['O(n · m)', 'O(n + m)', 'O(n log m)', 'O(m²)'], 1, 'Linear in text plus pattern.', 'kmp'),
      choice('km-a-2', 'lps[i] is the length of the longest proper prefix of p[0..i] that is also…', ['a palindrome', 'a suffix of p[0..i]', 'unique', 'sorted'], 1, 'A border of the prefix.', 'kmp'),
      choice('km-a-3', 'lps of "aaaa" is…', ['[0, 0, 0, 0]', '[0, 1, 2, 3]', '[1, 2, 3, 4]', '[0, 1, 1, 1]'], 1, 'Each prefix has a border one shorter.', 'kmp'),
      choice('km-a-4', 'In KMP the text index…', ['moves back on mismatch', 'never moves back', 'jumps by m', 'restarts at 0'], 1, 'Only k falls back.', 'kmp'),
    ],
    problems: ['km-index-of'],
  },
  takeaways: [
    'lps = longest border of each prefix.',
    'Mismatch: k = lps[k − 1]; the text never rewinds.',
    'Period = m − lps[m − 1].',
  ],
  sources: [{ title: 'Knuth, Morris & Pratt, “Fast pattern matching in strings” (1977)' }],
}

export const zAlgorithm: Topic = {
  id: 'z-algorithm',
  title: 'Z-algorithm',
  summary: 'z[i] is the length of the longest substring starting at i that matches a prefix of the string. A window [l, r) of the rightmost match makes it O(n).',
  tagline: 'How much of the start repeats here?',
  hook: { big: 'p + "$" + t', small: 'one Z-array finds every occurrence of p in t.' },
  terms: [
    { term: 'z[i]', def: 'Length of the longest common prefix of s and s[i..].' },
    { term: 'Z-box', def: 'The window [l, r) of the match reaching furthest right so far.' },
  ],
  minutes: 30,
  difficulty: 'hard',
  prerequisites: ['kmp'],
  objectives: [
    'Compute the Z-array in O(n)',
    'Search with the p + separator + t trick',
    'Use z values for prefix-repeat questions',
  ],
  concepts: ['strings', 'z-algorithm'],
  steps: {
    understand: [
      p('Inside the Z-box, s[l..r) equals s[0..r − l), so z[i] is at least min(r − i, z[i − l]): reuse what you already know, then extend by direct comparison. Every comparison that succeeds pushes r right, and r never decreases, so the total work is O(n).'),
      table(['i', '0', '1', '2', '3', '4', '5', '6'], [['s[i]', 'a', 'a', 'b', 'x', 'a', 'a', 'b'], ['z[i]', '–', '1', '0', '0', '3', '1', '0']]),
      key('Searching', 'Build s = p + "$" + t with a separator not in either string. Positions with z[i] = |p| are matches at i − |p| − 1 in t.'),
    ],
    logic: [
      ul([
        'If i < r: z[i] = min(r − i, z[i − l]).',
        'Extend while s[z[i]] == s[i + z[i]].',
        'If i + z[i] > r: l = i, r = i + z[i].',
        'z[0] is undefined (or n by convention).',
      ]),
      warn('Separator', 'Without a separator, a match could run from the pattern into the text and give z values larger than |p|.'),
    ],
    java: [
      java('Z-array and search', String.raw`import java.util.*;

public class Main {
    static int[] z(String s) {
        int n = s.length();
        int[] z = new int[n];
        for (int i = 1, l = 0, r = 0; i < n; i++) {
            if (i < r) z[i] = Math.min(r - i, z[i - l]);
            while (i + z[i] < n && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;
            if (i + z[i] > r) { l = i; r = i + z[i]; }
        }
        return z;
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(z("aabxaab")));
        String p = "ab", t = "abcabab";
        int[] zz = z(p + "$" + t);
        List<Integer> hits = new ArrayList<>();
        for (int i = p.length() + 1; i < zz.length; i++) if (zz[i] == p.length()) hits.add(i - p.length() - 1);
        System.out.println(hits);
    }
}`, '[0, 1, 0, 0, 3, 1, 0]\n[0, 3, 5]'),
    ],
    dryrun: [
      trace(['i', 'Inside box?', 'Start from', 'Extend', 'z[i]', 'Box [l, r)'], [['1', 'no', '0', 'a = a, then b ≠ a', '1', '[1, 2)'], ['2', 'no', '0', 'b ≠ a', '0', '[1, 2)'], ['3', 'no', '0', 'x ≠ a', '0', '[1, 2)'], ['4', 'no', '0', 'a a b match, then end', '3', '[4, 7)'], ['5', 'yes', 'min(2, z[1]) = 1', 'b ≠ a', '1', '[4, 7)'], ['6', 'yes', 'min(1, z[2]) = 0', 'b ≠ a', '0', '[4, 7)']], 'z of "aabxaab"'),
      q(choice('za-dry-1', 'At i = 5, why start from z[1] = 1 instead of 0?', ['s[4..7) copies s[0..3), so position 5 mirrors position 1', 'Random', 'z[1] is always 1', 'To save memory'], 0, 'The Z-box lets you reuse earlier work.', 'z-algorithm')),
    ],
    complexity: [p('O(n) time and space for a string of length n; search is O(|p| + |t|).')],
    practise: [
      q(output('za-p-1', 'What does this print?', 'String s = "aaaaa";\nint n = s.length();\nint[] z = new int[n];\nfor (int i = 1, l = 0, r = 0; i < n; i++) {\n    if (i < r) z[i] = Math.min(r - i, z[i - l]);\n    while (i + z[i] < n && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;\n    if (i + z[i] > r) { l = i; r = i + z[i]; }\n}\nSystem.out.println(java.util.Arrays.toString(z));', '[0, 4, 3, 2, 1]', 'Each suffix of a run of a’s matches the prefix to its end.', 'z-algorithm')),
      q(choice('za-p-2', 'KMP and the Z-algorithm both search in…', ['O(n log n)', 'O(n + m)', 'O(n · m)', 'O(1)'], 1, 'Linear; they’re interchangeable for exact matching.', 'z-algorithm')),
    ],
  },
  mistakes: [
    'No separator between pattern and text.',
    'Mixing inclusive and exclusive r.',
    'Recomputing from zero inside the Z-box.',
  ],
  interview: [{ q: 'KMP or Z?', a: 'Both are linear. Z is often easier to write correctly; KMP works in a streaming way (one character at a time) without building p + $ + t.' }],
  problems: [
    problem({
      id: 'za-occurrences', title: 'All occurrences', difficulty: 'medium', concepts: ['z-algorithm'],
      statement: 'Return every index where pattern starts in text (overlaps allowed), in increasing order. Both use lowercase letters only.',
      constraints: ['1 ≤ |text|, |pattern| ≤ 10⁵'],
      sig: { name: 'findAll', params: [['text', 'String'], ['pattern', 'String']], returns: 'List<Integer>' },
      tests: [
        { args: ['abcabab', 'ab'], expect: [0, 3, 5], sample: true }, { args: ['aaaa', 'aa'], expect: [0, 1, 2], note: 'overlapping' }, { args: ['abc', 'd'], expect: [] },
        { args: ['a', 'a'], expect: [0] }, { args: ['abab', 'abab'], expect: [0] },
      ],
      hints: ['Concatenate pattern + "$" + text.', 'Compute the Z-array.', 'z[i] == |pattern| means a match at i − |pattern| − 1.'],
      approaches: [{ title: 'Z on p$t', idea: 'One linear pass.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> findAll(String text, String pattern) {
        String s = pattern + "$" + text;
        int n = s.length(), m = pattern.length();
        int[] z = new int[n];
        List<Integer> out = new ArrayList<>();
        for (int i = 1, l = 0, r = 0; i < n; i++) {
            if (i < r) z[i] = Math.min(r - i, z[i - l]);
            while (i + z[i] < n && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;
            if (i + z[i] > r) { l = i; r = i + z[i]; }
            if (i > m && z[i] == m) out.add(i - m - 1);
        }
        return out;
    }
}`, time: 'O(n + m)', space: 'O(n + m)' }],
      expected: { time: 'O(n + m)', space: 'O(n + m)' },
    }),
    problem({
      id: 'za-score', title: 'Sum of prefix scores', difficulty: 'hard', concepts: ['z-algorithm'],
      statement: 'For every suffix of s, take the length of its longest common prefix with s. Return the sum over all suffixes (the whole string counts |s|).',
      constraints: ['1 ≤ |s| ≤ 10⁵'],
      sig: { name: 'sumScores', params: [['s', 'String']], returns: 'long' },
      tests: [
        { args: ['babab'], expect: 9, sample: true }, { args: ['azbazbzaz'], expect: 14 }, { args: ['a'], expect: 1 },
        { args: ['aaa'], expect: 6 }, { args: ['ab'], expect: 2 },
      ],
      hints: ['That common prefix length is exactly z[i].', 'Add n for the whole string.', 'Use long: the sum can reach n² / 2.'],
      approaches: [{ title: 'Sum of the Z-array', idea: 'z[i] is the score of suffix i.', code: String.raw`class Solution {
    public long sumScores(String s) {
        int n = s.length();
        int[] z = new int[n];
        long total = n;
        for (int i = 1, l = 0, r = 0; i < n; i++) {
            if (i < r) z[i] = Math.min(r - i, z[i - l]);
            while (i + z[i] < n && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;
            if (i + z[i] > r) { l = i; r = i + z[i]; }
            total += z[i];
        }
        return total;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('za-a-1', 'z[i] measures…', ['how often s[i] appears', 'the longest prefix of s starting at i', 'the palindrome at i', 'the period'], 1, 'Common prefix of s and s[i..].', 'z-algorithm'),
      choice('za-a-2', 'The Z-algorithm runs in…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(√n)'], 0, 'r only moves right.', 'z-algorithm'),
      choice('za-a-3', 'Why put "$" between pattern and text?', ['Style', 'So no match crosses from the pattern into the text', 'Java requires it', 'To mark the end'], 1, 'z values stay ≤ |pattern|.', 'z-algorithm'),
      choice('za-a-4', 'For s = "abab", z[2] is…', ['0', '1', '2', '4'], 2, '"ab" matches the prefix.', 'z-algorithm'),
    ],
    problems: ['za-occurrences'],
  },
  takeaways: [
    'z[i] = longest prefix match starting at i.',
    'Reuse the Z-box, then extend: O(n).',
    'Search via pattern + separator + text.',
  ],
  sources: [{ title: 'Gusfield, Algorithms on Strings, Trees and Sequences (1997), §1.3' }],
}

export const rabinKarp: Topic = {
  id: 'rabin-karp',
  title: 'Rabin–Karp',
  summary: 'Hash every window of length m with a rolling polynomial hash updated in O(1). Compare strings only when hashes match.',
  tagline: 'Compare fingerprints, not strings',
  hook: { big: 'O(1)', small: 'to slide the hash one character along.' },
  terms: [
    { term: 'Polynomial hash', def: 'h(s) = s₀·Bᵐ⁻¹ + s₁·Bᵐ⁻² + … + sₘ₋₁ (mod M).' },
    { term: 'Collision', def: 'Different strings with the same hash: rare, but always verify.' },
  ],
  minutes: 30,
  difficulty: 'hard',
  prerequisites: ['kmp', 'hash-tables'],
  objectives: [
    'Compute and roll a polynomial hash',
    'Search for a pattern with verification',
    'Use rolling hashes for duplicate-substring problems',
  ],
  concepts: ['strings', 'hashing'],
  steps: {
    understand: [
      p('Remove the leftmost character’s contribution (its code × Bᵐ⁻¹), multiply by B, add the new character: the next window’s hash in O(1). Equal hashes almost always mean equal strings; check with a direct comparison to be sure.'),
      key('Where it shines', 'Many patterns of the same length, or “find a repeated substring of length L” for many L (binary search + rolling hash). For one pattern, KMP is simpler and worst-case linear.'),
    ],
    logic: [
      ul([
        'Use long arithmetic mod a large prime (1 000 000 007) with a base like 131.',
        'Precompute pow = Bᵐ⁻¹ mod M.',
        'Roll: h = (h − t[i]·pow mod M + M) mod M; h = (h·B + t[i + m]) mod M.',
        'Verify on hash match (or use two different moduli).',
      ]),
      warn('Negative mod', 'Subtraction can go negative; add M before taking % M.'),
    ],
    java: [
      java('Rolling-hash search', String.raw`import java.util.*;

public class Main {
    static List<Integer> rk(String t, String p) {
        long B = 131, M = 1_000_000_007L;
        int m = p.length(), n = t.length();
        List<Integer> out = new ArrayList<>();
        if (m > n) return out;
        long hp = 0, ht = 0, pow = 1;
        for (int i = 0; i < m; i++) {
            hp = (hp * B + p.charAt(i)) % M;
            ht = (ht * B + t.charAt(i)) % M;
            if (i > 0) pow = pow * B % M;
        }
        for (int i = 0; ; i++) {
            if (hp == ht && t.startsWith(p, i)) out.add(i);
            if (i + m >= n) break;
            ht = (ht - t.charAt(i) * pow % M + M) % M;
            ht = (ht * B + t.charAt(i + m)) % M;
        }
        return out;
    }

    public static void main(String[] args) {
        System.out.println(rk("abracadabra", "abra"));
        System.out.println(rk("aaaaa", "aaa"));
    }
}`, '[0, 7]\n[0, 1, 2]'),
    ],
    dryrun: [
      trace(['Window', 'Operation'], [['"abra" (0)', 'hash computed directly; equals the pattern’s → verify → match'], ['"brac" (1)', 'remove a·B³, ×B, add c'], ['…', 'one O(1) update per step'], ['"abra" (7)', 'hash matches → verify → match']]),
      q(choice('rk-dry-1', 'Why verify with startsWith when hashes match?', ['Hash collisions are possible', 'To find more matches', 'It’s faster', 'Java needs it'], 0, 'Equal hashes don’t guarantee equal strings.', 'hashing')),
    ],
    complexity: [p('O(n + m) expected time; O(n · m) worst case if every window collides (practically never with a good modulus). O(1) extra space.')],
    practise: [
      q(output('rk-p-1', 'What does this print? (hash with B = 10, no modulus)', 'String t = "31415";\nint m = 3;\nlong h = 0, pow = 100;\nfor (int i = 0; i < m; i++) h = h * 10 + (t.charAt(i) - \'0\');\nSystem.out.print(h + " ");\nh = (h - (t.charAt(0) - \'0\') * pow) * 10 + (t.charAt(3) - \'0\');\nSystem.out.println(h);', '314 141', 'Drop the 3, shift, append 1.', 'hashing')),
      q(choice('rk-p-2', 'Two different moduli (double hashing) are used to…', ['speed up', 'make collisions far less likely', 'handle Unicode', 'avoid long'], 1, 'Both hashes must collide at once.', 'hashing')),
    ],
  },
  mistakes: [
    'Not verifying on a hash match.',
    'Negative values after subtraction.',
    'int overflow: multiply in long before taking mod.',
  ],
  interview: [{ q: 'Longest duplicate substring?', a: 'Binary search on the length L; for each L, roll a hash over all windows and check a HashSet for repeats (verifying on collisions). O(n log n) expected.' }],
  problems: [
    problem({
      id: 'rk-find', title: 'Find all matches', difficulty: 'medium', concepts: ['hashing'],
      statement: 'Return every index where pattern occurs in text (overlaps allowed), in increasing order.',
      constraints: ['1 ≤ |text|, |pattern| ≤ 10⁵'],
      sig: { name: 'search', params: [['text', 'String'], ['pattern', 'String']], returns: 'List<Integer>' },
      tests: [
        { args: ['abracadabra', 'abra'], expect: [0, 7], sample: true }, { args: ['aaaaa', 'aaa'], expect: [0, 1, 2] }, { args: ['abc', 'abcd'], expect: [], note: 'pattern longer than text' },
        { args: ['xyz', 'z'], expect: [2] }, { args: ['abab', 'ba'], expect: [1] },
      ],
      hints: ['Hash the pattern and the first window.', 'Roll the window hash in O(1).', 'Verify each hash match.'],
      approaches: [{ title: 'Rolling hash + verify', idea: 'Fingerprints first, strings second.', code: String.raw`import java.util.*;

class Solution {
    public List<Integer> search(String t, String p) {
        long B = 131, M = 1_000_000_007L;
        int m = p.length(), n = t.length();
        List<Integer> out = new ArrayList<>();
        if (m > n) return out;
        long hp = 0, ht = 0, pow = 1;
        for (int i = 0; i < m; i++) {
            hp = (hp * B + p.charAt(i)) % M;
            ht = (ht * B + t.charAt(i)) % M;
            if (i > 0) pow = pow * B % M;
        }
        for (int i = 0; ; i++) {
            if (hp == ht && t.startsWith(p, i)) out.add(i);
            if (i + m >= n) break;
            ht = (ht - t.charAt(i) * pow % M + M) % M;
            ht = (ht * B + t.charAt(i + m)) % M;
        }
        return out;
    }
}`, time: 'O(n + m) expected', space: 'O(1)' }],
      expected: { time: 'O(n + m)', space: 'O(1)' },
    }),
    problem({
      id: 'rk-dna', title: 'Repeated DNA sequences', difficulty: 'medium', concepts: ['hashing'],
      statement: 's uses only A, C, G, T. Return every 10-letter sequence that occurs more than once, in any order.',
      constraints: ['1 ≤ |s| ≤ 10⁵'],
      sig: { name: 'findRepeated', params: [['s', 'String']], returns: 'List<String>' },
      compare: 'unordered',
      tests: [
        { args: ['AAAAACCCCCAAAAACCCCCCAAAAAGGGTTT'], expect: ['AAAAACCCCC', 'CCCCCAAAAA'], sample: true }, { args: ['AAAAAAAAAAAAA'], expect: ['AAAAAAAAAA'] },
        { args: ['ACGT'], expect: [], note: 'shorter than 10' }, { args: ['AAAAAAAAAA'], expect: [], note: 'only one window' }, { args: ['ACGTACGTACGTAC'], expect: ['ACGTACGTAC'] },
      ],
      hints: ['Each letter fits in 2 bits; a 10-letter window fits in 20 bits.', 'Roll: code = ((code << 2) | letter) & ((1 << 20) − 1).', 'Track seen codes and codes already reported.'],
      approaches: [{ title: '2-bit rolling code', idea: 'A perfect hash: no collisions.', code: String.raw`import java.util.*;

class Solution {
    public List<String> findRepeated(String s) {
        List<String> out = new ArrayList<>();
        if (s.length() < 10) return out;
        int[] v = new int[128];
        v['C'] = 1; v['G'] = 2; v['T'] = 3;
        Set<Integer> seen = new HashSet<>(), added = new HashSet<>();
        int code = 0, mask = (1 << 20) - 1;
        for (int i = 0; i < s.length(); i++) {
            code = ((code << 2) | v[s.charAt(i)]) & mask;
            if (i >= 9 && !seen.add(code) && added.add(code)) out.add(s.substring(i - 9, i + 1));
        }
        return out;
    }
}`, time: 'O(n)', space: 'O(n)' }],
      expected: { time: 'O(n)', space: 'O(n)' },
    }),
  ],
  assessment: {
    quiz: [
      choice('rk-a-1', 'Rolling a window hash one step costs…', ['O(m)', 'O(1)', 'O(log m)', 'O(n)'], 1, 'Remove one term, shift, add one term.', 'hashing'),
      choice('rk-a-2', 'Rabin–Karp’s worst case (many collisions) is…', ['O(n + m)', 'O(n · m)', 'O(n log n)', 'O(m²)'], 1, 'Every window would need a full comparison.', 'hashing'),
      choice('rk-a-3', 'Why add M before taking % M after subtracting?', ['Speed', 'Java’s % can return a negative value', 'To change the hash', 'No reason'], 1, '(−3) % 7 is −3 in Java.', 'hashing'),
      choice('rk-a-4', 'Rabin–Karp beats KMP mainly when…', ['there’s one short pattern', 'you check many same-length patterns or substrings', 'the text is tiny', 'never'], 1, 'Hash sets of windows answer many queries at once.', 'hashing'),
    ],
    problems: ['rk-find'],
  },
  takeaways: [
    'Polynomial hash, rolled in O(1).',
    'Always verify on a hash match.',
    'Best for many patterns or substring-set questions.',
  ],
  sources: [{ title: 'Karp & Rabin, “Efficient randomized pattern-matching algorithms” (1987)' }],
}

export const STRING_ALGORITHMS = [kmp, zAlgorithm, rabinKarp]
