'use client'

/**
 * One topic, in five stages (Read, Watch it run, Write it, Test it, Quiz):
 * see components/learn/workspace. Mastery comes from the quiz (graded on the
 * server) plus solved problems; a mastered topic comes back for review.
 */
import { use } from 'react'

import TopicWorkspace from '@/components/learn/workspace/TopicWorkspace'

export default function TopicPage({ params }: { params: Promise<{ course: string; topic: string }> }) {
  const { course, topic } = use(params)
  return <TopicWorkspace slug={course} topicId={topic} />
}
