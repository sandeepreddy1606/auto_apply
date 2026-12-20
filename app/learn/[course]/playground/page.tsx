'use client'

/**
 * The course playground: write any program in the course's language and run
 * it. Java runs in the browser (or on full Java where it's available, for
 * Scanner input and the like); Python runs in the browser on Pyodide.
 */
import { use, useEffect, useState } from 'react'

import { JavaBlock, PythonBlock } from '@/components/learn/Blocks'
import { useActiveTime } from '@/components/learn/useLearn'
import { ChevronLeft } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { useOutline } from '@/components/learn/useCourse'

const START = String.raw`import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[] nums = {5, 3, 9, 1, 7};
        Arrays.sort(nums);
        System.out.println("Sorted: " + Arrays.toString(nums));

        Map<String, Integer> count = new HashMap<>();
        for (String w : "the quick brown fox jumps over the lazy dog the end".split(" ")) {
            count.merge(w, 1, (a, b) -> a + b);
        }
        System.out.println("\"the\" appears " + count.get("the") + " times");
    }
}
`

const START_PY = `from collections import Counter

nums = [5, 3, 9, 1, 7]
print("Sorted:", sorted(nums))

count = Counter("the quick brown fox jumps over the lazy dog the end".split())
print('"the" appears', count["the"], "times")
`

export default function Playground({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = use(params)
  const outline = useOutline(slug)
  const course = outline.data
  const navigate = useNavigate()
  useActiveTime(slug)
  // "Open in playground" from a topic hands its program over for this one visit.
  const [handed, setHanded] = useState<string | null>(null)
  useEffect(() => {
    try {
      const code = window.sessionStorage.getItem('learn:playground')
      if (code) {
        window.sessionStorage.removeItem('learn:playground')
        setHanded(code)
      }
    } catch {}
  }, [])
  useEffect(() => {
    if (course?.lang === 'design') navigate(`/learn/${slug}`)
  }, [course?.lang, slug, navigate])
  // Which playground depends on the course's language: wait for it.
  if (!course && !outline.error && !outline.missing) return <div className="lg wide" aria-busy="true" />
  if (course?.lang === 'python') {
    return (
      <div className="lg wide">
        <header className="lg-head">
          <button className="lh-back" onClick={() => navigate(`/learn/${slug}`)} aria-label="Back to the course"><ChevronLeft /></button>
          <div>
            <h1>Python playground</h1>
            <p>Write any Python and run it. <kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs. It runs in your browser; the first run loads Python (about 10 MB, then cached).</p>
          </div>
        </header>
        <PythonBlock key={handed ? 'handed' : 'start'} code={handed ?? START_PY} title="main.py" minHeight={420} />
        <section className="lg-notes">
          <h2>What runs here</h2>
          <ul>
            <li><b>Real Python 3</b> (CPython compiled to WebAssembly), with the standard library: collections, heapq, itertools, functools, math and more. Nothing is sent anywhere.</li>
            <li><b>input()</b> reads from the Input box, one line per call.</li>
          </ul>
        </section>
      </div>
    )
  }
  return (
    <div className="lg wide">
      <header className="lg-head">
        <button className="lh-back" onClick={() => navigate(`/learn/${slug}`)} aria-label="Back to the course"><ChevronLeft /></button>
        <div>
          <h1>Java playground</h1>
          <p>Write any Java and run it. <kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs. Code runs in your browser; programs that read input with Scanner run on full Java{course ? '' : ''}.</p>
        </div>
      </header>
      <JavaBlock key={handed ? 'handed' : 'start'} code={handed ?? START} title="Main.java" minHeight={420} />
      <section className="lg-notes">
        <h2>What runs where</h2>
        <ul>
          <li><b>In your browser:</b> nearly all the Java this course uses (classes, generics, lambdas, records, the Collections Framework). Nothing is sent anywhere.</li>
          <li><b>Full Java:</b> needed for Scanner input, printf with decimals, and catching runtime errors like ArrayIndexOutOfBoundsException. It’s used automatically when your code needs it and it’s available.</li>
        </ul>
      </section>
    </div>
  )
}
