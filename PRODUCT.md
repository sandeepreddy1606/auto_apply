# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Job seekers (primary).** People looking for their next role who want one place for the whole hunt: finding jobs on the career pages they care about, a resume fitted to each job, applying, tracking, interview practice and the skills courses behind it. The product is India-first (Hindi name, rupee pricing, Razorpay planned) but nothing restricts it to India.
- **Companies and HR teams.** They contact Kadamly to run interviews and hiring work with it (see Capabilities). Confirmed 2026-12-20.

## Product Purpose

Kadamly is an all-in-one career platform: every lesson, application and interview is one step closer to the offer. It exists so a job seeker doesn't juggle job boards, resume editors, trackers, mock-interview sites and course platforms. Success is the offer.

## Positioning

- Jobs come from the companies' own career pages (Greenhouse, Lever, Ashby, Workday, Workable, SmartRecruiters and more, plus Amazon, Google and Microsoft search), not from a reposted board.
- Every opening gets a match score from your roles, skills, experience and locations.
- A LaTeX resume is tailored to each job.
- Applications are filled in a real browser from your profile, and **nothing is submitted until you approve it**.
- Interview practice is with an AI interviewer that speaks, asks follow-ups and debriefs you answer by answer.
- The courses make you do the work: mastery comes only from evidence (code that passes tests, a passed quiz), never from reading.

## Operating Context

- Job seeker flow: sign up → welcome (upload or paste a resume; roles, locations and companies are suggested) → Jobs (ranked) → tailor resume → assisted apply in a browser → Applications tracker (started → applied → screening → interview → offer).
- Interviews: rounds for coding, behavioral, resume deep-dive, role knowledge and HR screening; device check, live captions, a code editor that runs Python and JavaScript, hints, a debrief with a transcript.
- Courses: "Data Structures and Algorithms with Java" (interactive: Read, Watch it run, Write it, Test it, Quiz; Java runs in the browser), "Interview Patterns (Python)", "System Design".
- Runs as a hosted multi-user website (AUTO_APPLY_MULTI_USER=1) or as a local single-user install.

## Capabilities and Constraints

- Plans (confirmed 2026-12-20, shown from the start):
  - **Free, ₹0:** jobs from 5 companies you choose; 3 tailored resumes a month; 1 AI mock interview a month; the first module of every course.
  - **Kadamly Pro, ₹399/month:** unlimited companies and jobs; unlimited tailored resumes; assisted applying and tracking; 20 AI mock interviews a month; all courses.
  - **Companies:** talk to us; no listed price.
- Payments (Razorpay, plus a merchant of record abroad) are **not built yet**, and the plan limits are **not enforced in the app yet**.
- Companies can contact Kadamly about: AI screening interviews for their candidates (with debriefs); hiring from Kadamly users; campus and team training (courses and mock interviews in bulk); custom interview rounds for their own role, stack and questions. These are offered through a conversation; none is a self-serve product yet.
- Company enquiries come in through a contact form on the landing page. They are saved and listed for the owner in the app, and emailed when SMTP is configured.
- The AI provider is never named to customers (white-label).
- Only one course (DSA with Java) is interactive, and in it only the Binary search topic is written so far (1 of 134); the other topics are listed as being written.
- No CAPTCHA bypassing; logins and CAPTCHAs hand back to the person.

## Brand Commitments

- Name **Kadamly** (say "ka-DUM-lee"; "kadam" is Hindi for step). Wordmark in lower case: "kadamly". Tagline: "Step by step to the offer."
- Logo: a staircase with a dot at the top, in a rounded tile (components/BrandMark.tsx; files in the brand pack).
- Voice: plain, calm, specific. No hype, no emoji, no confetti; it celebrates with words and numbers.

## Evidence on Hand

- Real product screens can be captured from the running app.
- **None of these exist, and none may be invented:** testimonials, customer or user counts, company logos as customers, placement or offer statistics, press mentions, ratings.

## Product Principles

1. You stay in control: nothing is sent or submitted without your approval.
2. Say only what's true: numbers come from the product, never from marketing.
3. One place, one path: from the first lesson to the offer, without switching tools.
4. Learning is proven by doing, not by reading.
5. Respect the person's time and money: a free start, clear prices, no tricks.
