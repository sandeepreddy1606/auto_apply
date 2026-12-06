/**
 * The tracers: each runs its algorithm step by step, recording what to draw.
 * The Java beside each one is checked against it on a real JDK
 * (tests/learn-viz.test.ts).
 */
import type { ArrayState, CallFrame, Mark, Tracer, VizStep } from './index'
import { javaOf, linesOf } from './index'

const fmt = (a: number[]) => `[${a.join(', ')}]`
const arrayMain = (method: string, call: string, values: number[], print = 'java.util.Arrays.toString(a)') =>
  `public class Main {\n${javaOf(method).split('\n').map((l) => `    ${l}`).join('\n')}\n\n    public static void main(String[] args) {\n        int[] a = {${values.join(', ')}};\n        ${call};\n        System.out.println(${print});\n    }\n}\n`

/** A small helper to record steps with counters. */
function recorder(java: string) {
  const L = linesOf(java)
  const steps: VizStep[] = []
  const counters: Record<string, number> = {}
  return {
    L,
    steps,
    counters,
    count(name: string) {
      counters[name] = (counters[name] ?? 0) + 1
    },
    push(state: ArrayState | VizStep['state'], line: string | number, text: string) {
      steps.push({ state: structuredClone(state), line: typeof line === 'number' ? line : (L[line] ?? 1), text, counters: { ...counters } })
    },
  }
}

const marks = (entries: [number, Mark][]): Record<number, Mark> => Object.fromEntries(entries)

// ---------- searching ----------

const BINARY_SEARCH = `
static int binarySearch(int[] a, int target) {
    int lo = 0, hi = a.length - 1;            //@init
    while (lo <= hi) {                         //@loop
        int mid = lo + (hi - lo) / 2;          //@mid
        if (a[mid] == target) return mid;      //@found
        if (a[mid] < target) lo = mid + 1;     //@right
        else hi = mid - 1;                     //@left
    }
    return -1;                                 //@none
}`

function binarySearch(array: number[], target: number) {
  const r = recorder(BINARY_SEARCH)
  const a = [...array]
  let lo = 0
  let hi = a.length - 1
  const outside = (l: number, h: number) => marks(a.map((_, i) => [i, 'out'] as [number, Mark]).filter(([i]) => i < l || i > h))
  r.push({ kind: 'array', values: a, range: [lo, hi], pointers: [{ name: 'lo', index: lo }, { name: 'hi', index: hi }] }, 'init', `Search for ${target}. Every index from 0 to ${hi} could hold it.`)
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    r.count('comparisons')
    const base = { kind: 'array' as const, values: a, range: [lo, hi] as [number, number], pointers: [{ name: 'lo', index: lo }, { name: 'mid', index: mid }, { name: 'hi', index: hi }] }
    r.push({ ...base, marks: { ...outside(lo, hi), [mid]: 'compare' } }, 'mid', `mid = ${lo} + (${hi} − ${lo}) / 2 = ${mid}. Compare a[${mid}] = ${a[mid]} with ${target}.`)
    if (a[mid] === target) {
      r.push({ ...base, marks: { ...outside(lo, hi), [mid]: 'found' } }, 'found', `a[${mid}] = ${target}: found it at index ${mid}.`)
      return { steps: r.steps, result: mid }
    }
    if (a[mid] < target) {
      lo = mid + 1
      r.push({ kind: 'array', values: a, range: [lo, hi], marks: outside(lo, hi), pointers: [{ name: 'lo', index: lo }, { name: 'hi', index: hi }] }, 'right', `${a[mid]} < ${target}, so the target can only be to the right. lo = ${lo}.`)
    } else {
      hi = mid - 1
      r.push({ kind: 'array', values: a, range: [lo, hi], marks: outside(lo, hi), pointers: [{ name: 'lo', index: lo }, { name: 'hi', index: Math.max(hi, -1) }] }, 'left', `${a[mid]} > ${target}, so the target can only be to the left. hi = ${hi}.`)
    }
  }
  r.push({ kind: 'array', values: a, marks: outside(lo, hi) }, 'none', `lo (${lo}) > hi (${hi}): no candidates left. ${target} isn’t in the array, return −1.`)
  return { steps: r.steps, result: -1 }
}

const LINEAR_SEARCH = `
static int linearSearch(int[] a, int target) {
    for (int i = 0; i < a.length; i++) {       //@loop
        if (a[i] == target) return i;          //@cmp
    }
    return -1;                                 //@none
}`

function linearSearch(array: number[], target: number) {
  const r = recorder(LINEAR_SEARCH)
  const a = [...array]
  for (let i = 0; i < a.length; i++) {
    r.count('comparisons')
    const done = marks(Array.from({ length: i }, (_, k) => [k, 'out'] as [number, Mark]))
    if (a[i] === target) {
      r.push({ kind: 'array', values: a, marks: { ...done, [i]: 'found' }, pointers: [{ name: 'i', index: i }] }, 'cmp', `a[${i}] = ${a[i]} equals ${target}: found at index ${i}.`)
      return { steps: r.steps, result: i }
    }
    r.push({ kind: 'array', values: a, marks: { ...done, [i]: 'compare' }, pointers: [{ name: 'i', index: i }] }, 'cmp', `a[${i}] = ${a[i]} isn’t ${target}. Move on.`)
  }
  r.push({ kind: 'array', values: a, marks: marks(a.map((_, k) => [k, 'out'])) }, 'none', `Checked all ${a.length} elements: ${target} isn’t there. Return −1.`)
  return { steps: r.steps, result: -1 }
}

// ---------- elementary sorts ----------

const BUBBLE = `
static void bubbleSort(int[] a) {
    int n = a.length;
    for (int i = 0; i < n - 1; i++) {                 //@outer
        boolean swapped = false;
        for (int j = 0; j < n - 1 - i; j++) {
            if (a[j] > a[j + 1]) {                     //@cmp
                int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;   //@swap
                swapped = true;
            }
        }
        if (!swapped) break;                           //@early
    }
}                                                      //@done`

function bubbleSort(array: number[]) {
  const r = recorder(BUBBLE)
  const a = [...array]
  const n = a.length
  const sorted = new Set<number>()
  const sm = () => marks([...sorted].map((k) => [k, 'sorted']))
  for (let i = 0; i < n - 1; i++) {
    r.push({ kind: 'array', values: a, marks: sm(), pointers: [{ name: 'i', index: i }] }, 'outer', `Pass ${i + 1}: bubble the largest remaining value to position ${n - 1 - i}.`)
    let swapped = false
    for (let j = 0; j < n - 1 - i; j++) {
      r.count('comparisons')
      r.push({ kind: 'array', values: a, marks: { ...sm(), [j]: 'compare', [j + 1]: 'compare' }, pointers: [{ name: 'j', index: j }] }, 'cmp', `Compare a[${j}] = ${a[j]} and a[${j + 1}] = ${a[j + 1]}.`)
      if (a[j] > a[j + 1]) {
        ;[a[j], a[j + 1]] = [a[j + 1], a[j]]
        swapped = true
        r.count('swaps')
        r.push({ kind: 'array', values: a, marks: { ...sm(), [j]: 'swap', [j + 1]: 'swap' }, pointers: [{ name: 'j', index: j }] }, 'swap', `${a[j + 1]} > ${a[j]}: swap them.`)
      }
    }
    sorted.add(n - 1 - i)
    if (!swapped) {
      for (let k = 0; k < n; k++) sorted.add(k)
      r.push({ kind: 'array', values: a, marks: sm() }, 'early', 'No swaps in this pass: the array is already sorted. Stop early.')
      return { steps: r.steps, result: a }
    }
  }
  for (let k = 0; k < n; k++) sorted.add(k)
  r.push({ kind: 'array', values: a, marks: sm() }, 'done', `Sorted: ${fmt(a)}.`)
  return { steps: r.steps, result: a }
}

const SELECTION = `
static void selectionSort(int[] a) {
    for (int i = 0; i < a.length - 1; i++) {         //@outer
        int min = i;                                    //@init
        for (int j = i + 1; j < a.length; j++) {
            if (a[j] < a[min]) {                        //@cmp
                min = j;                                //@newmin
            }
        }
        int t = a[i]; a[i] = a[min]; a[min] = t;       //@swap
    }
}                                                       //@done`

function selectionSort(array: number[]) {
  const r = recorder(SELECTION)
  const a = [...array]
  const sm = (upto: number) => marks(Array.from({ length: upto }, (_, k) => [k, 'sorted'] as [number, Mark]))
  for (let i = 0; i < a.length - 1; i++) {
    let min = i
    r.push({ kind: 'array', values: a, marks: { ...sm(i), [i]: 'min' }, pointers: [{ name: 'i', index: i }, { name: 'min', index: min }] }, 'init', `Find the smallest value in a[${i}..${a.length - 1}]. Start with min = ${i}.`)
    for (let j = i + 1; j < a.length; j++) {
      r.count('comparisons')
      r.push({ kind: 'array', values: a, marks: { ...sm(i), [min]: 'min', [j]: 'compare' }, pointers: [{ name: 'i', index: i }, { name: 'j', index: j }, { name: 'min', index: min }] }, 'cmp', `Is a[${j}] = ${a[j]} smaller than a[min] = ${a[min]}?`)
      if (a[j] < a[min]) {
        min = j
        r.push({ kind: 'array', values: a, marks: { ...sm(i), [min]: 'min' }, pointers: [{ name: 'i', index: i }, { name: 'min', index: min }] }, 'newmin', `Yes: min = ${j}.`)
      }
    }
    ;[a[i], a[min]] = [a[min], a[i]]
    r.count('swaps')
    r.push({ kind: 'array', values: a, marks: { ...sm(i), [i]: 'swap', [min]: 'swap' } }, 'swap', min === i ? `a[${i}] is already the smallest: it stays.` : `Swap the smallest (${a[i]}) into position ${i}.`)
  }
  r.push({ kind: 'array', values: a, marks: sm(a.length) }, 'done', `Sorted: ${fmt(a)}.`)
  return { steps: r.steps, result: a }
}

const INSERTION = `
static void insertionSort(int[] a) {
    for (int i = 1; i < a.length; i++) {             //@outer
        int key = a[i];                                 //@key
        int j = i - 1;
        while (j >= 0 && a[j] > key) {                  //@cmp
            a[j + 1] = a[j];                            //@shift
            j--;
        }
        a[j + 1] = key;                                 //@place
    }
}                                                       //@done`

function insertionSort(array: number[]) {
  const r = recorder(INSERTION)
  const a = [...array]
  const sm = (upto: number) => marks(Array.from({ length: upto }, (_, k) => [k, 'sorted'] as [number, Mark]))
  for (let i = 1; i < a.length; i++) {
    const key = a[i]
    r.push({ kind: 'array', values: a, marks: { ...sm(i), [i]: 'active' }, pointers: [{ name: 'i', index: i }] }, 'key', `a[0..${i - 1}] is sorted. Take key = ${key} and insert it into that part.`)
    let j = i - 1
    while (j >= 0) {
      r.count('comparisons')
      r.push({ kind: 'array', values: a, marks: { ...sm(i), [j]: 'compare' }, pointers: [{ name: 'j', index: j }] }, 'cmp', `Is a[${j}] = ${a[j]} greater than ${key}?`)
      if (!(a[j] > key)) break
      a[j + 1] = a[j]
      r.count('shifts')
      r.push({ kind: 'array', values: a, marks: { ...sm(i), [j + 1]: 'write' }, pointers: [{ name: 'j', index: j }] }, 'shift', `Yes: shift ${a[j]} one place right.`)
      j--
    }
    a[j + 1] = key
    r.push({ kind: 'array', values: a, marks: { ...sm(i + 1), [j + 1]: 'write' } }, 'place', `Put ${key} at index ${j + 1}. Now a[0..${i}] is sorted.`)
  }
  r.push({ kind: 'array', values: a, marks: sm(a.length) }, 'done', `Sorted: ${fmt(a)}.`)
  return { steps: r.steps, result: a }
}

// ---------- divide and conquer ----------

const MERGE = `
static void mergeSort(int[] a, int lo, int hi) {      // sorts a[lo..hi]
    if (lo >= hi) return;                               //@base
    int mid = lo + (hi - lo) / 2;                       //@split
    mergeSort(a, lo, mid);
    mergeSort(a, mid + 1, hi);
    merge(a, lo, mid, hi);                              //@merge
}

static void merge(int[] a, int lo, int mid, int hi) {
    int[] tmp = new int[hi - lo + 1];
    int i = lo, j = mid + 1, k = 0;
    while (i <= mid && j <= hi) {
        if (a[i] <= a[j]) tmp[k++] = a[i++];            //@take-left
        else tmp[k++] = a[j++];                          //@take-right
    }
    while (i <= mid) tmp[k++] = a[i++];                 //@rest-left
    while (j <= hi) tmp[k++] = a[j++];                  //@rest-right
    for (k = 0; k < tmp.length; k++) a[lo + k] = tmp[k];  //@copy
}`

function mergeSort(array: number[]) {
  const r = recorder(MERGE)
  const a = [...array]
  const view = (lo: number, hi: number, extra: Record<number, Mark> = {}, aux?: ArrayState['aux']): ArrayState => ({
    kind: 'array', values: a, range: [lo, hi], marks: { ...marks(a.map((_, k) => [k, 'out'] as [number, Mark]).filter(([k]) => k < lo || k > hi)), ...extra }, ...(aux ? { aux } : {}),
  })
  const sort = (lo: number, hi: number) => {
    if (lo >= hi) {
      r.push(view(lo, hi, lo === hi ? { [lo]: 'sorted' } : {}), 'base', lo === hi ? `a[${lo}..${hi}] has one element: already sorted.` : 'Empty range: nothing to do.')
      return
    }
    const mid = lo + Math.floor((hi - lo) / 2)
    r.push(view(lo, hi), 'split', `Split a[${lo}..${hi}] into a[${lo}..${mid}] and a[${mid + 1}..${hi}].`)
    sort(lo, mid)
    sort(mid + 1, hi)
    // merge
    const tmp: (number | null)[] = Array(hi - lo + 1).fill(null)
    let i = lo
    let j = mid + 1
    let k = 0
    r.push(view(lo, hi, {}, { label: 'tmp', values: tmp }), 'merge', `Merge the sorted halves a[${lo}..${mid}] and a[${mid + 1}..${hi}].`)
    while (i <= mid && j <= hi) {
      r.count('comparisons')
      if (a[i] <= a[j]) {
        tmp[k] = a[i]
        r.push(view(lo, hi, { [i]: 'compare', [j]: 'compare' }, { label: 'tmp', values: tmp, marks: { [k]: 'write' } }), 'take-left', `${a[i]} ≤ ${a[j]}: take ${a[i]} from the left half.`)
        k++
        i++
      } else {
        tmp[k] = a[j]
        r.push(view(lo, hi, { [i]: 'compare', [j]: 'compare' }, { label: 'tmp', values: tmp, marks: { [k]: 'write' } }), 'take-right', `${a[j]} < ${a[i]}: take ${a[j]} from the right half.`)
        k++
        j++
      }
    }
    while (i <= mid) {
      tmp[k] = a[i]
      r.push(view(lo, hi, { [i]: 'active' }, { label: 'tmp', values: tmp, marks: { [k]: 'write' } }), 'rest-left', `Right half used up: copy ${a[i]}.`)
      k++
      i++
    }
    while (j <= hi) {
      tmp[k] = a[j]
      r.push(view(lo, hi, { [j]: 'active' }, { label: 'tmp', values: tmp, marks: { [k]: 'write' } }), 'rest-right', `Left half used up: copy ${a[j]}.`)
      k++
      j++
    }
    for (let x = 0; x < tmp.length; x++) a[lo + x] = tmp[x] as number
    r.push(view(lo, hi, marks(Array.from({ length: hi - lo + 1 }, (_, x) => [lo + x, 'sorted'] as [number, Mark])), { label: 'tmp', values: tmp }), 'copy', `Copy back: a[${lo}..${hi}] = ${fmt(a.slice(lo, hi + 1))} is sorted.`)
  }
  if (a.length) sort(0, a.length - 1)
  r.push({ kind: 'array', values: a, marks: marks(a.map((_, k) => [k, 'sorted'])) }, 'merge', `Sorted: ${fmt(a)}.`)
  return { steps: r.steps, result: a }
}

const QUICK = `
static void quickSort(int[] a, int lo, int hi) {
    if (lo >= hi) return;                               //@base
    int p = partition(a, lo, hi);                       //@part
    quickSort(a, lo, p - 1);
    quickSort(a, p + 1, hi);
}

static int partition(int[] a, int lo, int hi) {
    int pivot = a[hi];                                  //@pivot
    int i = lo;                    // a[lo..i-1] < pivot
    for (int j = lo; j < hi; j++) {
        if (a[j] < pivot) {                             //@cmp
            int t = a[i]; a[i] = a[j]; a[j] = t;        //@swap
            i++;
        }
    }
    int t = a[i]; a[i] = a[hi]; a[hi] = t;              //@place
    return i;
}`

function quickSort(array: number[]) {
  const r = recorder(QUICK)
  const a = [...array]
  const fixed = new Set<number>()
  const fm = () => marks([...fixed].map((k) => [k, 'sorted']))
  const out = (lo: number, hi: number) => marks(a.map((_, k) => [k, 'out'] as [number, Mark]).filter(([k]) => (k < lo || k > hi) && !fixed.has(k)))
  const sort = (lo: number, hi: number) => {
    if (lo >= hi) {
      if (lo === hi) fixed.add(lo)
      r.push({ kind: 'array', values: a, range: [lo, Math.max(lo, hi)], marks: { ...out(lo, hi), ...fm() } }, 'base', lo === hi ? `a[${lo}] alone is in its final place.` : 'Empty range: nothing to sort.')
      return
    }
    const pivot = a[hi]
    r.push({ kind: 'array', values: a, range: [lo, hi], marks: { ...out(lo, hi), ...fm(), [hi]: 'pivot' } }, 'pivot', `Partition a[${lo}..${hi}] around the pivot a[${hi}] = ${pivot}.`)
    let i = lo
    for (let j = lo; j < hi; j++) {
      r.count('comparisons')
      r.push({ kind: 'array', values: a, range: [lo, hi], marks: { ...out(lo, hi), ...fm(), [hi]: 'pivot', [j]: 'compare' }, pointers: [{ name: 'i', index: i }, { name: 'j', index: j }] }, 'cmp', `Is a[${j}] = ${a[j]} < ${pivot}?`)
      if (a[j] < pivot) {
        ;[a[i], a[j]] = [a[j], a[i]]
        r.count('swaps')
        r.push({ kind: 'array', values: a, range: [lo, hi], marks: { ...out(lo, hi), ...fm(), [hi]: 'pivot', [i]: 'swap', [j]: 'swap' }, pointers: [{ name: 'i', index: i }, { name: 'j', index: j }] }, 'swap', `Yes: move it into the “smaller” part (swap a[${i}] and a[${j}]); i becomes ${i + 1}.`)
        i++
      }
    }
    ;[a[i], a[hi]] = [a[hi], a[i]]
    r.count('swaps')
    fixed.add(i)
    r.push({ kind: 'array', values: a, range: [lo, hi], marks: { ...out(lo, hi), ...fm(), [i]: 'sorted' }, pointers: [{ name: 'p', index: i }] }, 'place', `Put the pivot ${pivot} at index ${i}: everything left of it is smaller, everything right is not. It’s in its final place.`)
    sort(lo, i - 1)
    sort(i + 1, hi)
  }
  if (a.length) sort(0, a.length - 1)
  r.push({ kind: 'array', values: a, marks: marks(a.map((_, k) => [k, 'sorted'])) }, 'part', `Sorted: ${fmt(a)}.`)
  return { steps: r.steps, result: a }
}

// ---------- linear-time sorts ----------

const COUNTING = `
static int[] countingSort(int[] a, int max) {
    int[] count = new int[max + 1];
    for (int x : a) count[x]++;                        //@count
    int[] out = new int[a.length];
    int k = 0;
    for (int v = 0; v <= max; v++) {
        while (count[v]-- > 0) out[k++] = v;           //@write
    }
    return out;
}`

function countingSort(array: number[]) {
  const r = recorder(COUNTING)
  const a = [...array]
  const max = Math.max(0, ...a)
  const count = Array(max + 1).fill(0)
  a.forEach((x, i) => {
    count[x]++
    r.push({ kind: 'array', values: a, marks: { [i]: 'active' }, aux: { label: 'count', values: [...count], marks: { [x]: 'write' } } }, 'count', `Count ${x}: count[${x}] = ${count[x]}.`)
  })
  const out: number[] = []
  for (let v = 0; v <= max; v++) {
    while (count[v] > 0) {
      count[v]--
      out.push(v)
      r.count('writes')
      r.push({ kind: 'array', values: [...out, ...Array(a.length - out.length).fill(0)], marks: { ...marks(out.map((_, k) => [k, 'sorted'])), [out.length - 1]: 'write' }, aux: { label: 'count', values: [...count], marks: { [v]: 'active' } } }, 'write', `Write ${v} (count[${v}] is now ${count[v]}).`)
    }
  }
  return { steps: r.steps, result: out }
}

const RADIX = `
static void radixSort(int[] a) {
    int max = 0;
    for (int x : a) max = Math.max(max, x);
    for (int exp = 1; max / exp > 0; exp *= 10) {      //@digit
        countByDigit(a, exp);
    }
}

static void countByDigit(int[] a, int exp) {          // stable counting sort on one digit
    int[] out = new int[a.length];
    int[] count = new int[10];
    for (int x : a) count[(x / exp) % 10]++;           //@count
    for (int d = 1; d < 10; d++) count[d] += count[d - 1];   //@prefix
    for (int i = a.length - 1; i >= 0; i--) {          // right to left keeps it stable
        int d = (a[i] / exp) % 10;
        out[--count[d]] = a[i];                        //@place
    }
    System.arraycopy(out, 0, a, 0, a.length);          //@copy
}`

function radixSort(array: number[]) {
  const r = recorder(RADIX)
  const a = [...array]
  const max = Math.max(0, ...a)
  const place = (exp: number) => (exp === 1 ? 'ones' : exp === 10 ? 'tens' : exp === 100 ? 'hundreds' : `${exp}s`)
  for (let exp = 1; Math.floor(max / exp) > 0; exp *= 10) {
    r.push({ kind: 'array', values: a }, 'digit', `Sort by the ${place(exp)} digit (stable, so the order from earlier digits is kept).`)
    const count = Array(10).fill(0)
    for (const x of a) count[Math.floor(x / exp) % 10]++
    r.push({ kind: 'array', values: a, aux: { label: 'count by digit', values: [...count] } }, 'count', `Count how many numbers have each ${place(exp)} digit.`)
    for (let d = 1; d < 10; d++) count[d] += count[d - 1]
    r.push({ kind: 'array', values: a, aux: { label: 'ends at', values: [...count] } }, 'prefix', 'Running totals: where each digit’s group ends in the output.')
    const out: (number | null)[] = Array(a.length).fill(null)
    for (let i = a.length - 1; i >= 0; i--) {
      const d = Math.floor(a[i] / exp) % 10
      count[d]--
      out[count[d]] = a[i]
      r.count('writes')
      r.push({ kind: 'array', values: a, marks: { [i]: 'active' }, aux: { label: 'out', values: [...out], marks: { [count[d]]: 'write' } } }, 'place', `${a[i]} has ${place(exp)} digit ${d}: it goes to out[${count[d]}].`)
    }
    for (let i = 0; i < a.length; i++) a[i] = out[i] as number
    r.push({ kind: 'array', values: a }, 'copy', `After the ${place(exp)} digit: ${fmt(a)}.`)
  }
  r.push({ kind: 'array', values: a, marks: marks(a.map((_, k) => [k, 'sorted'])) }, 'digit', `Sorted: ${fmt(a)}.`)
  return { steps: r.steps, result: a }
}

// ---------- recursion ----------

const FACT = `
static long factorial(int n) {
    if (n <= 1) return 1;                              //@base
    return n * factorial(n - 1);                       //@call
}`

const FIB = `
static int fib(int n) {
    if (n < 2) return n;                               //@base
    return fib(n - 1) + fib(n - 2);                    //@call
}`

const FIB_MEMO = `
static long[] memo = new long[100];

static long fib(int n) {
    if (n < 2) return n;                               //@base
    if (memo[n] != 0) return memo[n];                  //@hit
    return memo[n] = fib(n - 1) + fib(n - 2);          //@call
}`

function callsTracer(java: string, n: number, kind: 'fact' | 'fib' | 'fib-memo') {
  const r = recorder(java)
  const frames: CallFrame[] = []
  const stack: number[] = []
  const memo: Record<string, string> = {}
  const name = kind === 'fact' ? 'factorial' : 'fib'
  const snap = () => ({ kind: 'calls' as const, frames: frames.map((f) => ({ ...f })), stack: [...stack], ...(kind === 'fib-memo' ? { memo: { ...memo } } : {}) })
  const call = (k: number, parent: number | null, depth: number): number => {
    const id = frames.length
    frames.push({ id, label: `${name}(${k})`, parent, state: 'active', depth })
    if (stack.length) frames[stack[stack.length - 1]].state = 'waiting'
    stack.push(id)
    r.count('calls')
    r.push(snap(), 'base', `Call ${name}(${k}). The stack is ${stack.length} deep.`)
    let res: number
    let retLine = 'call'
    if (kind === 'fact' ? k <= 1 : k < 2) {
      retLine = 'base'
      res = kind === 'fact' ? 1 : k
      r.push(snap(), 'base', `Base case: ${name}(${k}) returns ${res} without calling itself.`)
    } else if (kind === 'fib-memo' && memo[k] !== undefined) {
      res = Number(memo[k])
      retLine = 'hit'
      r.count('memo hits')
      r.push(snap(), 'hit', `fib(${k}) is already in the memo: ${res}. No more calls needed.`)
    } else if (kind === 'fact') {
      r.push(snap(), 'call', `${k} × factorial(${k - 1}): wait for factorial(${k - 1}).`)
      const sub = call(k - 1, id, depth + 1)
      res = k * sub
      r.push(snap(), 'call', `factorial(${k - 1}) gave ${sub}, so factorial(${k}) = ${k} × ${sub} = ${res}.`)
    } else {
      r.push(snap(), 'call', `fib(${k}) = fib(${k - 1}) + fib(${k - 2}). First fib(${k - 1}).`)
      const left = call(k - 1, id, depth + 1)
      r.push(snap(), 'call', `fib(${k - 1}) = ${left}. Now fib(${k - 2}).`)
      const right = call(k - 2, id, depth + 1)
      res = left + right
      if (kind === 'fib-memo') memo[k] = String(res)
      r.push(snap(), 'call', `fib(${k}) = ${left} + ${right} = ${res}${kind === 'fib-memo' ? ', saved in the memo' : ''}.`)
    }
    frames[id].state = 'done'
    frames[id].result = String(res)
    stack.pop()
    if (stack.length) frames[stack[stack.length - 1]].state = 'active'
    r.push(snap(), retLine, `${name}(${k}) returns ${res}${stack.length ? ` to ${frames[stack[stack.length - 1]].label}` : ''}.`)
    return res
  }
  const result = call(n, null, 0)
  return { steps: r.steps, result }
}

// ---------- the registry ----------

const SORT_LIMITS = { maxLength: 12, minValue: 0, maxValue: 99 }
const arrayTracer = (id: string, title: string, java: string, method: string, run: (a: number[]) => { steps: VizStep[]; result: number[] }, call: (len: number) => string, defaults: number[], limits = SORT_LIMITS): Tracer => ({
  id, title, java, input: 'array', defaults: { array: defaults }, limits,
  trace: ({ array }) => run(array ?? defaults).steps,
  check: ({ array }) => {
    const a = array ?? defaults
    return { main: arrayMain(java, call(a.length), a), expect: fmt(run(a).result) }
  },
})

export const TRACERS: Record<string, Tracer> = {
  'binary-search': {
    id: 'binary-search', title: 'Binary search', java: BINARY_SEARCH, input: 'array-target',
    defaults: { array: [3, 8, 12, 17, 23, 31, 40, 46, 52, 67, 74, 88], target: 46 },
    limits: { maxLength: 16, minValue: -99, maxValue: 999 },
    trace: ({ array, target }) => binarySearch([...(array ?? [])].sort((x, y) => x - y), target ?? 0).steps,
    check: ({ array, target }) => {
      const a = [...(array ?? [])].sort((x, y) => x - y)
      return { main: arrayMain(BINARY_SEARCH, `int r = binarySearch(a, ${target})`, a, 'r'), expect: String(binarySearch(a, target ?? 0).result) }
    },
  },
  'linear-search': {
    id: 'linear-search', title: 'Linear search', java: LINEAR_SEARCH, input: 'array-target',
    defaults: { array: [14, 3, 27, 8, 19, 5, 31], target: 19 },
    limits: { maxLength: 14, minValue: -99, maxValue: 999 },
    trace: ({ array, target }) => linearSearch(array ?? [], target ?? 0).steps,
    check: ({ array, target }) => ({ main: arrayMain(LINEAR_SEARCH, `int r = linearSearch(a, ${target})`, array ?? [], 'r'), expect: String(linearSearch(array ?? [], target ?? 0).result) }),
  },
  'bubble-sort': arrayTracer('bubble-sort', 'Bubble sort', BUBBLE, 'bubbleSort', bubbleSort, () => 'bubbleSort(a)', [29, 10, 14, 37, 13, 5, 22]),
  'selection-sort': arrayTracer('selection-sort', 'Selection sort', SELECTION, 'selectionSort', selectionSort, () => 'selectionSort(a)', [29, 10, 14, 37, 13, 5, 22]),
  'insertion-sort': arrayTracer('insertion-sort', 'Insertion sort', INSERTION, 'insertionSort', insertionSort, () => 'insertionSort(a)', [29, 10, 14, 37, 13, 5, 22]),
  'merge-sort': arrayTracer('merge-sort', 'Merge sort', MERGE, 'mergeSort', mergeSort, () => 'mergeSort(a, 0, a.length - 1)', [38, 27, 43, 3, 9, 82, 10]),
  'quick-sort': arrayTracer('quick-sort', 'Quick sort', QUICK, 'quickSort', quickSort, () => 'quickSort(a, 0, a.length - 1)', [35, 12, 48, 7, 29, 3, 41, 20]),
  'counting-sort': {
    ...arrayTracer('counting-sort', 'Counting sort', COUNTING, 'countingSort', countingSort, () => '', [4, 1, 3, 4, 0, 2, 1, 3], { maxLength: 12, minValue: 0, maxValue: 9 }),
    check: ({ array }) => {
      const a = array ?? [4, 1, 3, 4, 0, 2, 1, 3]
      return { main: arrayMain(COUNTING, `a = countingSort(a, ${Math.max(0, ...a)})`, a), expect: fmt(countingSort(a).result) }
    },
  },
  'radix-sort': arrayTracer('radix-sort', 'Radix sort (LSD)', RADIX, 'radixSort', radixSort, () => 'radixSort(a)', [170, 45, 75, 90, 802, 24, 2, 66], { maxLength: 10, minValue: 0, maxValue: 999 }),
  factorial: {
    id: 'factorial', title: 'Recursion: factorial', java: FACT, input: 'number', defaults: { n: 5 }, limits: { maxN: 10 },
    trace: ({ n }) => callsTracer(FACT, n ?? 5, 'fact').steps,
    check: ({ n }) => ({ main: `public class Main {\n${javaOf(FACT)}\n    public static void main(String[] a) { System.out.println(factorial(${n ?? 5})); }\n}\n`, expect: String(callsTracer(FACT, n ?? 5, 'fact').result) }),
  },
  fib: {
    id: 'fib', title: 'Recursion: Fibonacci', java: FIB, input: 'number', defaults: { n: 5 }, limits: { maxN: 7 },
    trace: ({ n }) => callsTracer(FIB, n ?? 5, 'fib').steps,
    check: ({ n }) => ({ main: `public class Main {\n${javaOf(FIB)}\n    public static void main(String[] a) { System.out.println(fib(${n ?? 5})); }\n}\n`, expect: String(callsTracer(FIB, n ?? 5, 'fib').result) }),
  },
  'fib-memo': {
    id: 'fib-memo', title: 'Memoised Fibonacci', java: FIB_MEMO, input: 'number', defaults: { n: 6 }, limits: { maxN: 15 },
    trace: ({ n }) => callsTracer(FIB_MEMO, n ?? 6, 'fib-memo').steps,
    check: ({ n }) => ({ main: `public class Main {\n${javaOf(FIB_MEMO)}\n    public static void main(String[] a) { System.out.println(fib(${n ?? 6})); }\n}\n`, expect: String(callsTracer(FIB_MEMO, n ?? 6, 'fib-memo').result) }),
  },
}
