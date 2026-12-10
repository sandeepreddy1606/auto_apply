'use client'

/**
 * The Java playground: write any Java program and run it, in the browser (or
 * on full Java where it's available, for Scanner input and the like).
 */
import { use, useEffect, useState } from 'react'

import { JavaBlock } from '@/components/learn/Blocks'
import { useActiveTime } from '@/components/learn/useLearn'
import { ChevronLeft } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { findLearnCourse } from '@/lib/learn'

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

export default function Playground({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = use(params)
  const course = findLearnCourse(slug)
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
