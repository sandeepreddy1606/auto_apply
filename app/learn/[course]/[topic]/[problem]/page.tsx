'use client'

/**
 * A coding problem: the topic workspace opened at Test it, on this problem
 * (the list of the topic's problems, the statement, and a Java editor where
 * Run checks the samples and Submit checks every test).
 */
import { use } from 'react'

import TopicWorkspace from '@/components/learn/workspace/TopicWorkspace'

export default function ProblemPage({ params }: { params: Promise<{ course: string; topic: string; problem: string }> }) {
  const { course, topic, problem } = use(params)
  return <TopicWorkspace slug={course} topicId={topic} problemId={problem} />
}
