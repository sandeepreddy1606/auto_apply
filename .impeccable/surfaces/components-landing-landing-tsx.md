---
version: 1
slug: "components-landing-landing-tsx"
primary_target: "components/landing/Landing.tsx"
related_targets: ["app/landing.css"]
---

# Landing page (/ when signed out)

Mode: Persuade. Audiences: job seekers (primary) and companies/HR (secondary, contact form). Action: start free (sign-up), with the chosen role carried into onboarding; companies send the enquiry form. Proof: the product's own mechanisms shown at work with labelled example data; prices Free ₹0 and Pro ₹399/month; no testimonials, counts, logos or placement stats.

## Direction contract

THESIS: The page is the first interview question. Kadamly asks the visitor which role they want, and the answer lays out the whole path to it (jobs, resume, applying, interview, course) on the same screen. Refuses the category default of a headline over a product screenshot and a row of feature cards.

OWN-WORLD: The Kadamly app world unchanged: #f5f5f7 ground, #1d1d1f ink, #6e6e73 grey, indigo #4f46e5 for the one action and the chosen answer, charcoal #1c1c1f panels where the product shows itself, green #4e7a3a/#8fae6a for scores and done. Inter with -0.045em display tracking, JetBrains Mono only for resume diffs and code. Pill buttons, answer chips, live-caption line, the staircase mark. No glow, no emoji, no eyebrow labels.

STORY: The visitor is asked a question they can answer, sees their own path appear, believes it is one place from first lesson to offer and that they stay in control, sees the price, starts free with their role. A company sees its own section and sends the form.

FIRST VIEWPORT: Nav (kadamly mark, Jobs/Interviews/Courses/Pricing/For companies anchors, Sign in). Left 600px: caption line "Your interviewer · question 1", 64px question "Which role are you going after next?", one-line lead, six role chips (one selected), primary pill "Start free with <role>" plus "Free plan · Pro ₹399 a month". Right: charcoal panel rebuilt for the selected role: three example openings with scores, resume diff, the interview question, the course topic.

FORM: The interviewer greets you, position 7 of 7 on my ordered list (the dealt lead). seed:206705ffcf5487b3. Signature interaction: choosing a chip retypes the panel as captions (the role's openings, diff and question cross-fade in) and rewrites the button. Motion grammar: caption-style type-in, once per answer.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
