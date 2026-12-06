/**
 * A scripted stand-in for the AI, for end-to-end tests of the interview flow:
 * on when AUTO_APPLY_FAKE_AI=1, never otherwise. The interviewer opens,
 * asks a follow-up per answer and closes when told time is up; the debrief
 * is a valid, fixed one. Replies stream a few characters at a time, like the
 * real thing, so the room's streaming, captions and timing are exercised.
 */
const ON = process.env.AUTO_APPLY_FAKE_AI === '1'
if (ON) console.warn('[autoapply.ai] AUTO_APPLY_FAKE_AI=1: AI replies are scripted (tests only).')

export const fakeAi = (): boolean => ON

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The interviewer's next turn, from the prompt it would have been given. */
export async function* fakeInterviewTurn(prompt: string): AsyncGenerator<string, string> {
  const closing = /time is up/i.test(prompt)
  const opening = /Open the interview/i.test(prompt)
  const reply = closing
    ? '<say>That’s our time. Thank you for walking me through your thinking today. You’ll hear back about next steps soon.</say>\n<stage>wrap</stage>\n<done>true</done>'
    : opening
      ? '<say>Hi, I’m Arjun, thanks for joining. We’ll work through one problem and then you can ask me anything. Take a look at the problem on your screen.</say>\n<stage>problem</stage>\n<show>Given an array of integers and k, return the length of the longest subarray with at most k distinct values.</show>'
      : /a snapshot of it is attached/i.test(prompt)
        ? '<say>Thanks, I can see your screen. Walk me through what you are showing me.</say>\n<stage>approach</stage>'
        : '<say>Good. Walk me through how you would handle an empty array.</say>\n<stage>approach</stage>'
  await sleep(150)
  for (let i = 0; i < reply.length; i += 12) {
    yield reply.slice(i, i + 12)
    await sleep(15)
  }
  return reply
}

/** A fixed, valid debrief for any round's rubric. */
export function fakeDebrief(areas: string[]): unknown {
  return {
    verdict: 'lean-hire',
    summary: 'A clear approach, explained step by step; testing came late.',
    scores: areas.map((area, i) => ({ area, score: [3, 3, 2, 3, 3][i % 5], note: 'Based on what you said.' })),
    strengths: ['Explained the plan before coding'],
    improvements: ['Test edge cases without being asked'],
    ideal: 'A sliding window with a count of each value.',
    practise: [],
    moments: [{ question: 'Longest subarray with k distinct', rating: 'ok', note: 'Right idea; slow to test.', better: 'I would start with the empty array.' }],
  }
}
