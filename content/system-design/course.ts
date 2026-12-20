/**
 * System Design: the building blocks first (networking, data, caching,
 * messaging, reliability), then classic case studies with one repeatable
 * framework. A design course: no code runs; every topic ends with a design
 * exercise the learner checks against a checklist. Topic ids match the lessons
 * of the old reading-only course (lib/courses/system-design.ts), so old links
 * redirect straight to the same lesson.
 */
import type { LearnCourse } from '@/lib/learn/types'

import { BASICS } from './topics/basics'
import { CASES } from './topics/cases'
import { SYSTEMS } from './topics/systems'

export const SYSTEM_DESIGN: LearnCourse = {
  slug: 'system-design',
  lang: 'design',
  title: 'System Design',
  short: 'System design',
  description: 'System design interviews are open-ended on purpose. Learn the building blocks first (networking, data, caching, messaging, reliability), then put them together in eight classic case studies using one repeatable framework. Every topic ends with a design you sketch and check.',
  level: 'For engineers with 1+ years of experience',
  parts: [
    {
      id: 'building-blocks', title: 'Building blocks', short: 'Building blocks',
      summary: 'The framework and estimation, then networking, scaling, data, caching, messaging and reliability.',
      modules: [
        { id: 'start', title: 'Start here', goal: 'What interviewers look for, a framework for any question, and fast estimation.', topics: BASICS.start },
        { id: 'foundations', title: 'Foundations', goal: 'How a request travels, and how to add machines when one is not enough.', topics: BASICS.foundations },
        { id: 'data', title: 'Data', goal: 'Pick a store, keep copies, split it up, and know what consistency you are getting.', topics: BASICS.data },
        { id: 'caching-async', title: 'Caching and messaging', goal: 'Serve hot data from memory, and take slow work off the request path.', topics: SYSTEMS.cachingAsync },
        { id: 'reliability', title: 'Reliability', goal: 'Protect the system from overload and from its own failures, and see what is happening.', topics: SYSTEMS.reliability },
      ],
    },
    {
      id: 'case-studies', title: 'Case studies', short: 'Case studies',
      summary: 'The framework end to end on the classic questions, then how to perform on the day.',
      modules: [
        { id: 'cases-1', title: 'Case studies: core services', goal: 'Apply the framework end to end on the most common interview questions.', topics: CASES.core },
        { id: 'cases-2', title: 'Case studies: social and real-time', goal: 'Fan-out, long-lived connections, and low-latency reads at scale.', topics: CASES.social },
        { id: 'cases-3', title: 'Case studies: location and media', goal: 'Geospatial lookups and large-file pipelines.', topics: CASES.media },
        { id: 'playbook', title: 'Interview playbook', goal: 'Turn knowledge into a calm, structured performance.', topics: CASES.playbook },
      ],
    },
  ],
}
