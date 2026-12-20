import type { Topic } from '@/lib/learn/types'

import { choice, ddia, design, key, LATENCY, multi, ol, order, p, PRIMER, q, table, TIH, tip, trace, ul, warn } from '../kit'

// ---------------------------------------------------------------- start here

export const framework: Topic = {
  id: 'framework',
  title: 'The interview framework',
  summary: 'Six steps that fit any design question into 45 minutes.',
  tagline: 'Requirements before boxes',
  hook: { big: '6', small: 'steps, the same for every question: requirements, estimates, API, data model, high-level design, deep dives.' },
  terms: [
    { term: 'Functional requirements', def: 'What the system does: the 3–5 core features.' },
    { term: 'Non-functional requirements', def: 'How well it does it: scale, latency, availability, consistency.' },
    { term: 'Deep dive', def: 'The 15 minutes spent on the hardest part of this particular system.' },
  ],
  minutes: 25,
  difficulty: 'beginner',
  prerequisites: [],
  objectives: [
    'Run a 45-minute design interview with a clear structure',
    'Separate functional from non-functional requirements and name what is out of scope',
    'Know what interviewers mark down',
  ],
  concepts: ['framework'],
  steps: {
    understand: [
      p('There is no single right answer. Interviewers score how you get to an answer: whether you clarify before you design, whether your numbers drive your choices, and whether you can name the trade-offs. A fixed structure keeps you from rambling or skipping steps.'),
      table(['Step', 'Time', 'What you do'], [
        ['1. Requirements', '5 min', 'Functional: the 3–5 core features. Non-functional: scale, latency, availability vs consistency. Say what is out of scope.'],
        ['2. Estimates', '5 min', 'Users → requests per second, storage per year, bandwidth. Only what will change a decision.'],
        ['3. API', '5 min', 'The main endpoints or events, with inputs and outputs.'],
        ['4. Data model', '5 min', 'Main entities, their keys, and the database type.'],
        ['5. High-level design', '10 min', 'Boxes and arrows: clients, load balancer, services, stores, caches, queues. Walk through one request end to end.'],
        ['6. Deep dives', '15 min', 'The hardest part of this system: scaling the hot path, failure handling, consistency. Let the interviewer steer.'],
      ], 'A 45-minute interview'),
    ],
    logic: [
      key('Drive, but check in', 'Lead the conversation, and pause at the end of each step: "Does this cover what you had in mind, or should I focus somewhere else?" Interviewers often want a particular deep dive and will tell you.'),
      ul([
        'Drawing boxes before agreeing on requirements',
        'Naming technologies ("use Kafka") without saying what problem they solve',
        'Designing for a billion users when the requirements said ten thousand',
        'Ignoring failure: what happens when this box dies?',
        'Never mentioning a trade-off. Every choice has a cost; say it.',
      ], 'What gets marked down'),
    ],
    java: [
      p('Here is what the first five minutes sound like for "Design a pastebin" (users paste text and share a link).'),
      table(['You ask', 'Why it matters'], [
        ['"Is it anonymous, or do users sign in?"', 'Decides whether you need accounts and ownership'],
        ['"How big can a paste be?"', '1 KB vs 10 MB changes the storage choice (database vs object storage)'],
        ['"Do pastes expire?"', 'Expiry means a cleanup job and a TTL in the data model'],
        ['"How many new pastes a day, and how often is each read?"', 'Gives the read/write ratio, which drives caching'],
        ['"Is analytics (view counts) in scope?"', 'Saying "out of scope" keeps the design small'],
      ], 'Clarifying questions with a reason each'),
      tip('Write the requirements down', 'Keep a short list in the corner of the whiteboard: features, scale numbers, and "out of scope". Point back at it when you make a choice: "reads are 100× writes, so…"'),
    ],
    dryrun: [
      trace(['Minute', 'Step', 'On the board'], [
        ['0–5', 'Requirements', 'Create paste, read by link, expiry; 1M new a day; 10:1 reads'],
        ['5–10', 'Estimates', '≈ 12 writes/s, 120 reads/s; 1M × 10 KB = 10 GB a day'],
        ['10–15', 'API', 'POST /pastes → { id }, GET /pastes/{id}'],
        ['15–20', 'Data model', 'paste(id, content or blob key, created, expires)'],
        ['20–30', 'High-level', 'LB → app servers → metadata DB + object storage + cache'],
        ['30–45', 'Deep dives', 'ID generation, expiry cleanup, hot pastes'],
      ], 'The framework on "Design a pastebin"'),
      q(order('fw-dry-1', 'Put the six steps in order.', ['Requirements', 'Estimates', 'API', 'Data model', 'High-level design', 'Deep dives'], 'Clarify and size first; the boxes come after you know what you are building and how big it is.', 'framework')),
    ],
    complexity: [
      table(['Budget', 'Minutes', 'Share'], [['Requirements + estimates', '10', '22%'], ['API + data model', '10', '22%'], ['High-level design', '10', '22%'], ['Deep dives', '15', '33%']], 'Where 45 minutes go'),
      p('If you are past minute 25 and still on requirements, say so and move on. Running out of time before any deep dive is the most common way to lose a strong interview.'),
    ],
    practise: [
      q(choice('fw-p-1', 'Which is a non-functional requirement?', ['Users can upload photos', 'Feeds load in under 200 ms at p99', 'Users can follow each other', 'Posts can be deleted'], 1, 'Latency describes how well the system works, not what it does.', 'framework')),
      q(multi('fw-p-2', 'Which get marked down?', ['Saying "use Kafka" without the problem it solves', 'Asking about scale before drawing', 'Ignoring what happens when a server dies', 'Naming a trade-off for each choice'], [0, 2], 'Unjustified technology and ignored failure are classic markdowns; asking about scale and naming trade-offs score well.', 'framework')),
    ],
  },
  mistakes: [
    'Drawing boxes before agreeing on requirements.',
    'Spending 20 minutes on requirements and never reaching a deep dive.',
    'Naming technologies without the problem they solve.',
    'Never checking in with the interviewer.',
  ],
  interview: [
    { q: 'Where should I start?', a: 'With questions: the core features, the scale, and what matters more, availability or consistency. Write them down, say what is out of scope, then estimate.' },
    { q: 'How do I pick a deep dive?', a: 'Pick the part that is hardest for this system (the hot path, the biggest fan-out, the consistency-critical write), offer it, and let the interviewer redirect.' },
  ],
  problems: [],
  design: design(
    'Run the full framework on "Design a pastebin" (users paste text, get a short link, others read it; pastes may expire) in 45 minutes. Time each step, write the requirements in a corner, and finish with one deep dive.',
    [
      'Asked about size limits, expiry, sign-in and the read/write ratio before designing',
      'Wrote functional and non-functional requirements and named something out of scope',
      'Estimated writes and reads per second and storage per year',
      'Defined create and read endpoints with inputs and outputs',
      'Chose where paste content lives (database vs object storage) with a reason',
      'Walked one request end to end through the high-level design',
      'Did a deep dive (ID generation, expiry cleanup or hot pastes) and named a trade-off',
    ],
    ['Large pastes belong in object storage; the database keeps metadata.', 'Expiry needs a TTL field and a background cleanup (or lazy delete on read).', 'Reads dominate: a cache in front of the store helps most.'],
  ),
  assessment: {
    quiz: [
      choice('fw-a-1', 'What do interviewers score most?', ['Using the newest technology', 'How you get to an answer: clarifying, using numbers, naming trade-offs', 'Drawing many boxes', 'Matching a known answer exactly'], 1, 'There is no single right design; the process is what is scored.', 'framework'),
      choice('fw-a-2', 'About how long should the deep dives get in a 45-minute interview?', ['5 minutes', '15 minutes', '30 minutes', 'None'], 1, 'Deep dives are where seniority shows: give them about a third of the time.', 'framework'),
      choice('fw-a-3', 'The requirements say 10,000 users. You should…', ['design for a billion anyway', 'design for the stated scale and say how you would grow', 'ignore scale', 'ask for more users'], 1, 'Over-engineering is marked down; show the growth path instead.', 'framework'),
      choice('fw-a-4', 'Why pause and check in at the end of each step?', ['To rest', 'The interviewer may want a specific focus and will tell you', 'It is required', 'To get the answer'], 1, 'Interviewers often have a deep dive in mind; checking in finds it early.', 'framework'),
    ],
    problems: [],
  },
  takeaways: [
    'Requirements → estimates → API → data model → high-level → deep dives.',
    'Lead, but check in after each step.',
    'Every choice has a cost: say it.',
  ],
  sources: [TIH, PRIMER],
}

export const estimation: Topic = {
  id: 'estimation',
  title: 'Back-of-the-envelope estimation',
  summary: 'Round numbers that tell you whether you need one server or a thousand.',
  tagline: 'Round hard, conclude something',
  hook: { big: '10⁵', small: 'seconds in a day, near enough. 1 million requests a day is about 12 a second.' },
  terms: [
    { term: 'QPS', def: 'Queries (requests) per second.' },
    { term: 'Peak factor', def: 'How much busier the busiest hour is than the average: usually 2–3×.' },
    { term: 'Read/write ratio', def: 'Reads per write; a high ratio points at caching and replicas.' },
  ],
  minutes: 30,
  difficulty: 'beginner',
  prerequisites: ['framework'],
  objectives: [
    'Turn daily users into requests per second, storage and bandwidth',
    'Know the latency and throughput numbers worth memorising',
    'Draw a design conclusion from each estimate',
  ],
  concepts: ['estimation'],
  steps: {
    understand: [
      table(['Quantity', 'Value'], [
        ['Seconds in a day', '≈ 86,400, round to 10⁵'],
        ['1 million requests a day', '≈ 12 per second on average'],
        ['Peak traffic', '2–3× the average (say so)'],
        ['Memory read', '~100 ns'],
        ['SSD random read', '~100 µs'],
        ['Round trip within a data centre', '~0.5 ms'],
        ['Round trip across continents', '~150 ms'],
        ['One server, simple web requests', '1k–10k per second'],
        ['One SQL database, simple queries', 'a few thousand writes and ~10k reads per second'],
        ['One cache node (Redis)', '~100k operations per second'],
      ], 'Numbers to memorise'),
    ],
    logic: [
      ol([
        'Daily actions = daily active users × actions per user.',
        'Average per second = daily actions ÷ 10⁵. Multiply by 2–3 for the peak.',
        'Storage = items per day × size per item × days kept.',
        'Bandwidth = requests per second × response size.',
        'Compare each number with what one machine can do, and conclude: "one database is enough", or "this needs a CDN".',
      ], 'The recipe'),
      tip('Round aggressively', 'Round aggressively and say so ("call it 10⁵ seconds a day"). The goal is the order of magnitude and the conclusion it leads to, not precision.'),
    ],
    java: [
      ol([
        '100M daily active users, each uploads 0.1 photos and views 50 a day.',
        'Writes: 10M a day ÷ 10⁵ s ≈ 100 uploads per second (peak ~300).',
        'Reads: 5B a day ÷ 10⁵ s ≈ 50k views per second. Reads outnumber writes 500:1, so caching and a CDN matter most.',
        'Storage: 10M × 2 MB = 20 TB a day, about 7 PB a year. Photos go to object storage, not a database.',
        'Bandwidth out: 50k/s × 200 KB (thumbnails) ≈ 10 GB/s, which only a CDN can serve.',
      ], 'Worked example: a photo-sharing app'),
      key('Every number earns a sentence', 'Do not stop at "50k reads per second". Finish it: "…which is more than a database should serve, so a cache and a CDN take most of it."'),
    ],
    dryrun: [
      trace(['Estimate', 'Arithmetic', 'Conclusion'], [
        ['Uploads/s', '10M ÷ 10⁵ = 100 (peak 300)', 'One primary database can take the writes'],
        ['Views/s', '5B ÷ 10⁵ = 50k', 'Read-heavy: cache, replicas, CDN'],
        ['Storage/day', '10M × 2 MB = 20 TB', 'Object storage, not a database'],
        ['Egress', '50k × 200 KB = 10 GB/s', 'Only a CDN can serve this'],
      ], 'From numbers to decisions'),
      q(choice('es-dry-1', '20 million requests a day is about how many per second on average?', ['20', '200', '2,000', '20,000'], 1, '2 × 10⁷ ÷ 10⁵ = 200.', 'estimation')),
    ],
    complexity: [
      table(['Unit', 'Size'], [['1 KB', '10³ bytes: a tweet with metadata'], ['1 MB', '10⁶: a photo thumbnail is ~200 KB, a phone photo 2–4 MB'], ['1 GB', '10⁹: about a minute of HD video at high quality'], ['1 TB', '10¹²'], ['1 PB', '10¹⁵']], 'Sizes worth knowing'),
      p('Availability is a number too: 99.9% allows about 8.8 hours of downtime a year, 99.99% about 53 minutes. Each extra nine costs far more than the last.'),
    ],
    practise: [
      q(choice('es-p-1', '1M new items a day, 1 KB each, kept 5 years. Storage is about…', ['2 GB', '200 GB', '2 TB', '2 PB'], 2, '10⁶ × 10³ B = 1 GB a day; × 365 × 5 ≈ 1.8 TB, call it 2 TB.', 'estimation')),
      q(choice('es-p-2', 'Your estimate says 80k reads per second. The best conclusion is…', ['one SQL database is fine', 'add a cache (and replicas) in front of the database', 'use a bigger server', 'nothing, estimates do not matter'], 1, 'A database serves around 10k simple reads per second; a cache node about 100k.', 'estimation')),
    ],
  },
  mistakes: [
    'Computing to three significant figures instead of rounding.',
    'Giving numbers without a conclusion.',
    'Forgetting the peak factor.',
    'Storing large media in a database because the estimate was skipped.',
  ],
  interview: [
    { q: 'How precise should estimates be?', a: 'Order of magnitude. Round to powers of ten, say you are rounding, and spend the time on what the number implies.' },
    { q: 'Which estimates matter?', a: 'Only those that change a decision: QPS (how many servers, whether to cache), storage (which store), bandwidth (whether a CDN is needed).' },
  ],
  problems: [],
  design: design(
    'Estimate the load for a short-video app: 50M daily users, each watches 30 videos a day; 1 in 50 users uploads one 20 MB video a day; videos are kept forever. Work out uploads and views per second (average and peak), storage per day and per year, and egress bandwidth, and say what each number means for the design.',
    [
      'Converted daily users into uploads and views per day',
      'Divided by ~10⁵ seconds and applied a 2–3× peak factor',
      'Computed storage per day and per year with units',
      'Estimated egress bandwidth from views per second × video size or bitrate',
      'Stated the read/write ratio and what it implies (caching, CDN)',
      'Concluded where videos live (object storage) and how they are delivered (CDN)',
    ],
    ['Uploads: 50M ÷ 50 = 1M a day ≈ 10 per second.', 'Views: 1.5B a day ≈ 15k per second.', 'Storage: 1M × 20 MB = 20 TB a day.'],
  ),
  assessment: {
    quiz: [
      choice('es-a-1', 'About how many seconds are in a day, rounded for estimates?', ['10³', '10⁴', '10⁵', '10⁶'], 2, '86,400 rounds to 10⁵.', 'estimation'),
      choice('es-a-2', 'Which is fastest?', ['SSD random read', 'Memory read', 'Cross-continent round trip', 'Data-centre round trip'], 1, 'Memory ~100 ns, SSD ~100 µs, DC round trip ~0.5 ms, cross-continent ~150 ms.', 'estimation'),
      choice('es-a-3', '500 reads per write suggests…', ['a write-optimised database', 'caching and a CDN', 'sharding by write time', 'no changes'], 1, 'Read-heavy systems win most from caching.', 'estimation'),
      choice('es-a-4', 'Peak traffic is usually estimated as…', ['the average', '2–3× the average', '100× the average', 'half the average'], 1, 'State the factor you assume; 2–3× is the usual default.', 'estimation'),
    ],
    problems: [],
  },
  takeaways: [
    '1M a day ≈ 12 a second; round to 10⁵ seconds.',
    'Memorise a handful of latency and throughput numbers.',
    'Every estimate ends with a design conclusion.',
  ],
  sources: [LATENCY, PRIMER],
}

// ---------------------------------------------------------------- foundations

export const networkingApis: Topic = {
  id: 'networking-apis',
  title: 'Networking and API styles',
  summary: 'DNS, HTTP, and when to choose REST, gRPC, WebSockets or polling.',
  tagline: 'How a request travels',
  hook: { big: '~150 ms', small: 'for one round trip across continents. Reusing connections and choosing the right protocol matter.' },
  terms: [
    { term: 'DNS', def: 'Resolves a name (api.example.com) to an IP address; cached at many layers.' },
    { term: 'Idempotent', def: 'Doing it twice has the same effect as once: safe to retry.' },
    { term: 'Cursor pagination', def: 'Ask for items after a given id instead of skipping N rows.' },
  ],
  minutes: 35,
  difficulty: 'easy',
  prerequisites: ['framework'],
  objectives: [
    'Trace a request from DNS to an application server',
    'Choose between REST, GraphQL, gRPC, WebSockets, SSE and long polling',
    'Design APIs with cursors, idempotency keys, versions and rate limits',
  ],
  concepts: ['networking', 'api-design'],
  steps: {
    understand: [
      p('A request goes: DNS resolves the name to an IP (cached at many layers), a TCP and TLS connection opens (one or more round trips, so connections are reused), and an HTTP request goes to a load balancer, which forwards it to an application server.'),
      table(['Style', 'Good for', 'Trade-off'], [
        ['REST over HTTP/JSON', 'Public APIs, CRUD, caching by URL', 'Chatty for complex reads; loose contracts'],
        ['GraphQL', 'Clients that need flexible, nested reads', 'Harder to cache; expensive queries need limits'],
        ['gRPC (HTTP/2 + protobuf)', 'Service-to-service calls, streaming', 'Not browser-native; binary payloads are harder to debug'],
        ['WebSockets', 'Two-way real-time: chat, games, live editing', 'Long-lived connections must be balanced and kept alive'],
        ['Server-sent events', 'One-way server push: feeds, notifications', 'Server to client only'],
        ['Long polling', 'Simple real-time where sockets are not available', 'More overhead per message'],
      ]),
    ],
    logic: [
      ul([
        'Nouns for resources, HTTP verbs for actions: POST /urls, GET /urls/{code}',
        'Cursor pagination (?after=id) for feeds, not offsets',
        'Idempotency keys on writes that clients may retry (payments, orders)',
        'Version the API (/v1/) and rate-limit per key',
      ], 'API design habits interviewers like'),
      warn('Offsets drift', 'OFFSET 10000 makes the database read and throw away 10,000 rows, and items shift when new ones arrive, so users see duplicates. A cursor ("after id 8812") is stable and uses an index.'),
    ],
    java: [
      table(['Endpoint', 'Purpose', 'Notes'], [
        ['POST /v1/orders', 'Place an order', 'Header Idempotency-Key: a retried request returns the first result'],
        ['GET /v1/orders?after={id}&limit=20', 'Order history', 'Cursor pagination, newest first'],
        ['GET /v1/orders/{id}', 'One order', 'Cacheable by URL'],
        ['WebSocket /v1/live', 'Courier location updates', 'Server pushes; client reconnects with its last event id'],
      ], 'A food-delivery API'),
      key('Pick the protocol from the direction of traffic', 'Client asks, server answers: REST. Server pushes now and then: SSE. Both sides talk constantly: WebSockets. Services calling services at volume: gRPC.'),
    ],
    dryrun: [
      trace(['Step', 'What happens', 'Typical cost'], [
        ['DNS lookup', 'Name → IP (often cached)', '0–50 ms'],
        ['TCP + TLS handshake', 'New connection, keys agreed', '1–2 round trips'],
        ['HTTP request', 'Reaches the load balancer', '½ round trip'],
        ['LB → app server', 'Inside the data centre', '~0.5 ms'],
        ['App work + DB query', 'The actual request', 'ms to tens of ms'],
        ['Response', 'Back to the client', '½ round trip'],
      ], 'One HTTPS request, first time'),
      q(choice('na-dry-1', 'Why do clients reuse connections (keep-alive, HTTP/2)?', ['To save DNS lookups only', 'To skip the TCP and TLS handshake round trips on every request', 'Servers require it', 'For security'], 1, 'Each new connection costs one or more round trips before any data flows.', 'networking')),
    ],
    complexity: [
      table(['Choice', 'Per-message overhead', 'Connections held'], [['REST polling every 5 s', 'Full HTTP request each time', 'Short-lived'], ['Long polling', 'One request per message', 'One waiting per client'], ['SSE / WebSocket', 'A small frame', 'One long-lived per client']], 'Real-time options compared'),
      p('A million connected clients on WebSockets means a million open connections: plan for gateway servers that each hold tens of thousands, and a way to find which gateway a user is on.'),
    ],
    practise: [
      q(choice('na-p-1', 'A stock-ticker page needs prices pushed from the server; the client never sends data. Best fit?', ['gRPC', 'Server-sent events', 'REST polling every 100 ms', 'GraphQL'], 1, 'One-way server push over plain HTTP is exactly what SSE is for.', 'api-design')),
      q(choice('na-p-2', 'A mobile client may retry "pay" after a timeout. What prevents double charges?', ['A longer timeout', 'An idempotency key stored with the first result', 'GET instead of POST', 'Rate limiting'], 1, 'The server recognises the key and returns the first outcome instead of charging again.', 'api-design')),
    ],
  },
  mistakes: [
    'Offset pagination on large, changing feeds.',
    'Retrying non-idempotent writes without an idempotency key.',
    'WebSockets for traffic that only flows one way.',
    'Forgetting API versioning and rate limits.',
  ],
  interview: [
    { q: 'REST or gRPC?', a: 'REST for public and browser-facing APIs (cacheable, easy to debug); gRPC between internal services where typed contracts, streaming and compact payloads matter.' },
    { q: 'How do you make a write safe to retry?', a: 'Require an idempotency key; store it with the result in the same transaction; on a repeat, return the stored result.' },
  ],
  problems: [],
  design: design(
    'Design the API for a ride-booking app: request a ride, cancel it, see the driver approaching live, rate the trip, and list past trips. Choose the protocol for each part and justify it.',
    [
      'Resource-style endpoints with HTTP verbs and inputs/outputs for each',
      'Idempotency key on ride requests (clients retry on bad networks)',
      'A push channel (WebSocket or SSE) for live driver location, with reconnect behaviour',
      'Cursor pagination for trip history',
      'Versioned paths and per-user rate limits',
      'Error responses: what the client sees for "no drivers" or "already cancelled"',
    ],
  ),
  assessment: {
    quiz: [
      choice('na-a-1', 'Which style is hardest to cache by URL?', ['REST', 'GraphQL', 'Static files', 'SSE'], 1, 'GraphQL sends varied queries to one endpoint, usually as POST.', 'api-design'),
      choice('na-a-2', 'Chat with typing indicators in both directions fits…', ['SSE', 'WebSockets', 'REST', 'Batch jobs'], 1, 'Constant two-way traffic is the WebSocket case.', 'networking'),
      choice('na-a-3', 'Cursor pagination beats offsets because…', ['it is shorter to write', 'it is stable when new items arrive and uses an index', 'it supports sorting', 'browsers prefer it'], 1, 'Offsets scan and discard rows and drift as data changes.', 'api-design'),
      choice('na-a-4', 'What does DNS do?', ['Encrypts traffic', 'Turns a hostname into an IP address', 'Balances load across servers', 'Caches web pages'], 1, 'Name resolution, cached at the client, OS and resolvers.', 'networking'),
    ],
    problems: [],
  },
  takeaways: [
    'DNS → TCP/TLS → LB → app server: reuse connections.',
    'Pick the protocol from the direction and rate of traffic.',
    'Cursors, idempotency keys, versions and rate limits.',
  ],
  sources: [{ title: 'MDN: An overview of HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview' }, PRIMER],
}

export const scalingLb: Topic = {
  id: 'scaling-lb',
  title: 'Scaling out and load balancing',
  summary: 'Stateless servers behind a load balancer: the first move in nearly every design.',
  tagline: 'More machines, any of which can answer',
  hook: { big: '0', small: 'state on the app servers is what lets you add the next one in a minute.' },
  terms: [
    { term: 'Vertical scaling', def: 'A bigger machine: simple, but it has a ceiling and is a single point of failure.' },
    { term: 'Horizontal scaling', def: 'More machines behind a load balancer.' },
    { term: 'Stateless server', def: 'Keeps no session data locally, so any server can handle any request.' },
  ],
  minutes: 35,
  difficulty: 'easy',
  prerequisites: ['networking-apis'],
  objectives: [
    'Explain why horizontal scaling needs stateless servers',
    'Choose a layer 4 or layer 7 load balancer and a balancing strategy',
    'Remove the load balancer as a single point of failure',
  ],
  concepts: ['scaling', 'load-balancing'],
  steps: {
    understand: [
      p('Vertical scaling (a bigger machine) is simple but has a ceiling and a single point of failure. Horizontal scaling (more machines) has no ceiling, but only if servers are stateless: session data lives in a shared store (Redis, a database) or a signed token, so any server can handle any request.'),
      table(['Load balancer choice', 'Notes'], [
        ['Layer 4 (TCP)', 'Fast, routes by IP and port, cannot see URLs or headers'],
        ['Layer 7 (HTTP)', 'Routes by path, header or cookie; terminates TLS; can retry'],
        ['Round robin / least connections', 'Defaults for similar servers; least connections suits uneven request lengths'],
        ['Consistent hashing', 'Sends the same key to the same server (sticky caches, chat sessions)'],
      ]),
    ],
    logic: [
      warn('No single point of failure', 'The load balancer itself must not be a single point of failure: run an active-passive pair or use a managed one, and do health checks so dead servers stop getting traffic.'),
      p('Autoscaling adds servers when CPU or queue depth rises. Make startup fast and keep servers stateless so new ones are useful immediately.'),
    ],
    java: [
      table(['Before', 'After'], [
        ['Sessions in server memory', 'Sessions in Redis, or a signed token (JWT) the client sends'],
        ['Uploaded files on local disk', 'Files in object storage'],
        ['Scheduled jobs on "server 1"', 'A job runner or queue with one consumer per job'],
        ['Config in local files', 'Config service or environment, same on every server'],
      ], 'Making a server stateless'),
      key('The test', 'Kill any one app server at random. If a user notices more than one failed request, something is still stateful.'),
    ],
    dryrun: [
      trace(['Event', 'Load balancer', 'Result'], [
        ['Request 1 from Asha', 'Round robin → server A', 'Session read from Redis'],
        ['Request 2 from Asha', '→ server B', 'Same session from Redis: works'],
        ['Server B dies', 'Health check fails, B removed', 'Traffic goes to A and C'],
        ['CPU > 70% for 5 min', 'Autoscaler adds server D', 'D serves at once: no local state needed'],
      ], 'Stateless servers behind a balancer'),
      q(choice('sl-dry-1', 'Sessions were kept in server memory, and the server handling Asha dies. What happens?', ['Nothing', 'Asha is logged out or loses her cart', 'The LB copies the memory', 'Requests queue until it returns'], 1, 'In-memory state dies with the server; that is why it belongs in a shared store.', 'scaling')),
    ],
    complexity: [
      p('Capacity planning is division: peak QPS ÷ what one server handles, plus headroom for a server or a zone failing. 30k peak requests per second at 2k per server is 15 servers; run 20 across zones so losing one zone still leaves enough.'),
      table(['Peak QPS', 'Per server', 'Needed', 'Run (with headroom)'], [['3k', '2k', '2', '3–4 across 2 zones'], ['30k', '2k', '15', '~20 across 3 zones']]),
    ],
    practise: [
      q(choice('sl-p-1', 'You need to route /api/* and /images/* to different server pools. Which balancer?', ['Layer 4', 'Layer 7', 'DNS round robin', 'None'], 1, 'Only layer 7 sees the URL path.', 'load-balancing')),
      q(choice('sl-p-2', 'Requests vary from 5 ms to 5 s. Which strategy spreads load better?', ['Round robin', 'Least connections', 'Random', 'Alphabetical'], 1, 'Least connections avoids piling new requests onto a server busy with slow ones.', 'load-balancing')),
    ],
  },
  mistakes: [
    'Keeping sessions or files on app servers.',
    'A single load balancer with no failover.',
    'No health checks, so dead servers keep receiving traffic.',
    'Sizing for average traffic with no headroom for a zone failure.',
  ],
  interview: [
    { q: 'Vertical or horizontal?', a: 'Start vertical while it is cheap and simple; go horizontal for availability and beyond one machine’s ceiling, which requires stateless servers.' },
    { q: 'When do you need sticky routing?', a: 'When a server holds useful per-key state, like a cache shard or a WebSocket session. Use consistent hashing so adding servers moves few keys.' },
  ],
  problems: [],
  design: design(
    'A web app runs on one server with sessions in memory and uploads on local disk. Traffic is growing to 20k requests per second at peak. Plan the move to many servers behind a load balancer.',
    [
      'Moved sessions to a shared store or signed tokens',
      'Moved uploads to object storage',
      'Chose the load balancer type (layer 7 for path routing and TLS) and a strategy',
      'Made the load balancer redundant and added health checks',
      'Sized the fleet from peak QPS with headroom across zones',
      'Added autoscaling on a clear signal (CPU or queue depth)',
    ],
  ),
  assessment: {
    quiz: [
      choice('sl-a-1', 'Horizontal scaling requires that app servers are…', ['large', 'stateless', 'in one zone', 'running the same OS'], 1, 'Any server must be able to handle any request.', 'scaling'),
      choice('sl-a-2', 'A layer 4 load balancer can route by…', ['URL path', 'cookie', 'IP and port', 'HTTP header'], 2, 'Layer 4 sees TCP only.', 'load-balancing'),
      choice('sl-a-3', 'How do you avoid the load balancer being a single point of failure?', ['Bigger hardware', 'An active-passive pair or a managed balancer', 'More app servers', 'DNS caching'], 1, 'Redundancy at every layer, including the balancer.', 'load-balancing'),
      choice('sl-a-4', 'Consistent hashing in a balancer is useful when…', ['all servers are identical and stateless', 'the same key should reach the same server', 'you want random routing', 'you need TLS'], 1, 'It keeps keys sticky while moving few of them when servers change.', 'load-balancing'),
    ],
    problems: [],
  },
  takeaways: [
    'Stateless servers behind a redundant load balancer.',
    'Layer 7 for paths, headers and TLS; least connections for uneven requests.',
    'Size from peak with headroom for a zone failure.',
  ],
  sources: [PRIMER, TIH],
}

// ---------------------------------------------------------------- data

export const databases: Topic = {
  id: 'databases',
  title: 'SQL, NoSQL and indexes',
  summary: 'Choose a database by access pattern, not by fashion.',
  tagline: 'Start with PostgreSQL, earn the rest',
  hook: { big: 'O(log n)', small: 'lookups instead of O(n) scans: what an index buys, paid for on every write.' },
  terms: [
    { term: 'Index', def: 'A sorted copy of some columns (a B-tree) pointing to rows.' },
    { term: 'Composite index', def: 'An index on (a, b): serves queries on a, or a and b, but not b alone.' },
    { term: 'Access pattern', def: 'How the data is read and written: by key, by range, joined, searched.' },
  ],
  minutes: 40,
  difficulty: 'easy',
  prerequisites: ['estimation'],
  objectives: [
    'Match a database type to an access pattern',
    'Explain what an index costs and which columns to index',
    'Justify a database choice with requirements and numbers',
  ],
  concepts: ['databases', 'indexes'],
  steps: {
    understand: [
      table(['Type', 'Examples', 'Choose it when'], [
        ['Relational (SQL)', 'PostgreSQL, MySQL', 'Relationships, joins, transactions, strong consistency. The default.'],
        ['Key-value', 'Redis, DynamoDB', 'Lookups by key at very high scale; sessions, counters, caches'],
        ['Wide-column', 'Cassandra, HBase', 'Huge write volume, time-ordered data per key (messages, events)'],
        ['Document', 'MongoDB', 'Self-contained records with flexible shape, read whole'],
        ['Search index', 'Elasticsearch, OpenSearch', 'Full-text search, filters, ranking'],
        ['Object storage', 'S3, GCS', 'Files, images, video, backups: large immutable blobs'],
      ]),
    ],
    logic: [
      p('An index is a sorted copy of some columns (a B-tree) pointing to rows. It turns O(n) scans into O(log n) lookups, but every write must update every index. Index the columns you filter and sort by; a composite index (a, b) serves queries on a, or a and b, but not b alone.'),
      key('Justify with numbers', 'Saying "I would start with PostgreSQL because we need transactions for X, and it handles our estimated 2k writes per second" scores better than picking NoSQL for scale you have not shown you need.'),
    ],
    java: [
      table(['Data', 'Access pattern', 'Store'], [
        ['Users, orders, payments', 'Joins, transactions', 'PostgreSQL'],
        ['Shopping carts, sessions', 'By key, short-lived, very hot', 'Redis or DynamoDB'],
        ['Product search', 'Full text, filters, ranking', 'Search index fed from the database'],
        ['Product images', 'Large blobs, read often', 'Object storage behind a CDN'],
        ['Click events', 'Append-heavy, time-ordered', 'Wide-column store or a log/stream'],
      ], 'One e-commerce site, several stores'),
      tip('Polyglot, but not by default', 'Each extra store is another thing to run, back up and keep in sync. Add one only when an access pattern clearly needs it.'),
    ],
    dryrun: [
      trace(['Query', 'Index on (user_id, created_at)?', 'Why'], [
        ['WHERE user_id = 7', 'Used', 'Leading column'],
        ['WHERE user_id = 7 ORDER BY created_at DESC LIMIT 20', 'Used, no sort needed', 'Both columns in order'],
        ['WHERE created_at > yesterday', 'Not used', 'Second column alone'],
      ], 'Which queries a composite index serves'),
      q(choice('db-dry-1', 'Index on (country, city). Which query cannot use it well?', ['WHERE country = "IN"', 'WHERE country = "IN" AND city = "Pune"', 'WHERE city = "Pune"', 'WHERE country = "IN" ORDER BY city'], 2, 'A composite index is sorted by its first column; the second alone is scattered.', 'indexes')),
    ],
    complexity: [
      table(['Operation', 'No index', 'B-tree index'], [['Find by key', 'O(n) scan', 'O(log n)'], ['Range query', 'O(n)', 'O(log n + k)'], ['Insert', 'O(1) append', 'O(log n) per index']]),
      p('Every index slows writes and uses space. A table with 8 indexes does 9 writes per insert. Index for the queries you actually run.'),
    ],
    practise: [
      q(choice('db-p-1', 'User profile photos (2–4 MB each) should be stored…', ['in a BLOB column', 'in object storage, with the URL or key in the database', 'in Redis', 'in the search index'], 1, 'Large immutable blobs belong in object storage; the database keeps metadata.', 'databases')),
      q(choice('db-p-2', 'Bank transfers between accounts need…', ['eventual consistency', 'transactions in a relational database', 'a search index', 'a document store without transactions'], 1, 'Moving money must be atomic: both sides change or neither does.', 'databases')),
    ],
  },
  mistakes: [
    'Choosing NoSQL "for scale" without numbers showing the need.',
    'Storing images or video in the database.',
    'Indexing every column, slowing every write.',
    'Expecting an index on (a, b) to serve queries on b alone.',
  ],
  interview: [
    { q: 'SQL or NoSQL?', a: 'Decide by access pattern: joins and transactions → SQL; huge key lookups or time-ordered appends → key-value or wide-column. Start with SQL unless the numbers say otherwise.' },
    { q: 'Why is this query slow?', a: 'Check whether an index matches its filter and sort, in the right column order; otherwise it scans the table.' },
  ],
  problems: [],
  design: design(
    'Choose the data stores for a food-delivery app: restaurants and menus, orders and payments, live courier locations, dish search with filters, dish photos, and an order-event history for analytics. Give each a store and the reason.',
    [
      'Orders and payments in a relational database, with transactions named as the reason',
      'Live courier locations in an in-memory or key-value store (frequent, short-lived)',
      'Search through a search index kept in sync from the main database',
      'Photos in object storage behind a CDN',
      'Event history in an append-friendly store or stream',
      'Indexes named for the main queries (orders by user, newest first)',
      'Said what each extra store costs to run and keep in sync',
    ],
  ),
  assessment: {
    quiz: [
      choice('db-a-1', 'Full-text search with typo tolerance and ranking calls for…', ['a B-tree index', 'a search index like Elasticsearch', 'a key-value store', 'object storage'], 1, 'Search engines build inverted indexes for text and ranking.', 'databases'),
      choice('db-a-2', 'What does each index cost?', ['Nothing', 'Extra work on every write and extra storage', 'Slower reads', 'Loss of transactions'], 1, 'Every insert and update must maintain every index.', 'indexes'),
      choice('db-a-3', 'Time-ordered messages per conversation at huge write volume fit…', ['a wide-column store partitioned by conversation', 'a single SQL table without indexes', 'object storage', 'a search index'], 0, 'Wide-column stores are built for heavy appends and "latest N by key" reads.', 'databases'),
      choice('db-a-4', 'The default choice when nothing forces otherwise is…', ['a document store', 'a relational database', 'a graph database', 'Redis'], 1, 'Relational databases give transactions, joins and flexibility; earn the alternatives.', 'databases'),
    ],
    problems: [],
  },
  takeaways: [
    'Pick the store by access pattern; relational is the default.',
    'Indexes make reads O(log n) and every write slower.',
    'Blobs go to object storage; search goes to a search index.',
  ],
  sources: [ddia('Ch. 2–3 (data models, storage and retrieval)'), PRIMER],
}

export const replicationSharding: Topic = {
  id: 'replication-sharding',
  title: 'Replication and sharding',
  summary: 'Copies for availability and read scale; partitions for write scale and size.',
  tagline: 'Copy it, then split it',
  hook: { big: '1/n', small: 'of the keys move when you add a node with consistent hashing, instead of nearly all of them.' },
  terms: [
    { term: 'Replication', def: 'Keeping copies of the same data on several machines.' },
    { term: 'Sharding', def: 'Splitting data across machines by a key, so each holds a part.' },
    { term: 'Replication lag', def: 'How far a follower is behind the leader.' },
    { term: 'Hot key', def: 'One key that gets far more traffic than the rest.' },
  ],
  minutes: 45,
  difficulty: 'medium',
  prerequisites: ['databases'],
  objectives: [
    'Compare leader-follower, multi-leader and leaderless replication',
    'Choose between range and hash sharding and pick a shard key',
    'Explain how consistent hashing limits data movement',
  ],
  concepts: ['replication', 'sharding'],
  steps: {
    understand: [
      table(['Setup', 'How it works', 'Watch out for'], [
        ['Leader-follower', 'All writes go to the leader; followers copy and serve reads', 'Replication lag: you may not read your own write from a follower'],
        ['Multi-leader', 'Several regions accept writes', 'Write conflicts need a resolution rule'],
        ['Leaderless (quorum)', 'Write to W nodes, read from R; if W + R > N, reads overlap the latest write', 'Tuning N, W and R trades latency for consistency'],
      ], 'Replication'),
      p('Sharding splits data across machines by a key. Range sharding (A–M, N–Z) keeps range scans fast but creates hot spots. Hash sharding spreads load evenly but loses range queries. Consistent hashing places nodes on a ring, so adding a node moves only about 1/n of the keys.'),
    ],
    logic: [
      ul([
        'High cardinality and an even spread (user_id, not country)',
        'Most queries should hit a single shard: shard messages by conversation_id, not by message_id',
        'Plan for hot keys (a celebrity account): split them further, or cache them',
        'Cross-shard joins and transactions are expensive, so design to avoid them',
      ], 'Choosing a shard key'),
      warn('Plain hash mod n', 'shard = hash(key) mod n moves almost every key when n changes from 10 to 11. Consistent hashing (or many virtual shards mapped to machines) avoids the mass reshuffle.'),
    ],
    java: [
      table(['Stage', 'Setup', 'Why'], [
        ['Day 1', 'One PostgreSQL primary', 'Simple; enough for thousands of writes per second'],
        ['Reads grow', 'Add read replicas', 'Followers serve reads; writes still go to the primary'],
        ['Writes or size grow', 'Shard by user_id into many logical shards', 'Each shard takes a fraction of the writes'],
        ['More machines', 'Move logical shards between machines', 'No re-hashing of individual rows'],
      ], 'A typical growth path'),
      key('Read your own writes', 'After a user edits their profile, read it from the leader (or wait until the follower has caught up) for a short time, so they never see the old version.'),
    ],
    dryrun: [
      trace(['N', 'W', 'R', 'W + R > N?', 'Behaviour'], [
        ['3', '2', '2', 'yes', 'Reads see the latest write'],
        ['3', '1', '1', 'no', 'Fast, but reads can be stale'],
        ['3', '3', '1', 'yes', 'Fast reads; a write fails if any node is down'],
      ], 'Quorum settings'),
      q(choice('rs-dry-1', 'N = 5 replicas. Which (W, R) guarantees reads overlap the latest write?', ['(2, 2)', '(3, 3)', '(1, 4)', '(2, 3)'], 1, 'Need W + R > N: 3 + 3 = 6 > 5. The others sum to 5 or less.', 'replication')),
    ],
    complexity: [
      p('Shard count comes from the numbers: if one database handles about 5k writes per second and the peak is 40k, you need at least 8 shards; start with many more logical shards (say 256) mapped onto 8 machines so you can grow by moving shards, not rows.'),
      table(['Sharding', 'Load spread', 'Range queries', 'Adding a node'], [['Range', 'Hot spots', 'Fast', 'Split a range'], ['Hash mod n', 'Even', 'Lost', 'Moves most keys'], ['Consistent hashing', 'Even (with virtual nodes)', 'Lost', 'Moves ~1/n of keys']]),
    ],
    practise: [
      q(choice('rs-p-1', 'A chat app shards messages. Which key keeps "load this conversation" on one shard?', ['message_id', 'conversation_id', 'timestamp', 'sender country'], 1, 'All messages of a conversation share the key, so one shard answers.', 'sharding')),
      q(choice('rs-p-2', 'A user updates their bio and immediately sees the old one. Likely cause?', ['A cache miss', 'Reading from a lagging follower', 'A bad index', 'Sharding by user_id'], 1, 'Replication lag: the write reached the leader, the read went to a follower.', 'replication')),
    ],
  },
  mistakes: [
    'Sharding before replicas and caching have been tried.',
    'A low-cardinality shard key (country, status).',
    'hash mod n with a changing n.',
    'Ignoring replication lag for read-your-writes.',
  ],
  interview: [
    { q: 'When would you shard?', a: 'When writes or data size exceed what one primary can handle, after adding replicas for reads and caching. Say the number that triggers it.' },
    { q: 'How do you handle a celebrity hot key?', a: 'Cache it heavily, replicate its reads, or split it into sub-keys (key#1…key#k) and merge on read.' },
  ],
  problems: [],
  design: design(
    'A chat app’s messages table grows by 1 billion rows a month, with 30k writes per second at peak, and users mostly load the latest 50 messages of one conversation. Plan replication and sharding.',
    [
      'Showed with numbers why one primary is not enough',
      'Chose conversation_id as the shard key and explained single-shard reads',
      'Used many logical shards mapped to machines (or consistent hashing) to grow smoothly',
      'Added replicas per shard for failover and reads',
      'Handled replication lag for a sender reading their own message',
      'Addressed very large group conversations as hot keys',
    ],
  ),
  assessment: {
    quiz: [
      choice('rs-a-1', 'Leader-follower replication mainly helps with…', ['write scale', 'read scale and availability', 'range queries', 'schema changes'], 1, 'Followers serve reads and can take over if the leader fails.', 'replication'),
      choice('rs-a-2', 'Range sharding by username’s first letter risks…', ['lost range queries', 'hot spots on popular ranges', 'too many shards', 'replication lag'], 1, 'Data and traffic are not evenly spread across letters.', 'sharding'),
      choice('rs-a-3', 'Consistent hashing helps because adding a node…', ['moves no keys', 'moves only about 1/n of the keys', 'doubles capacity', 'removes hot keys'], 1, 'Only the keys in the new node’s arc of the ring move.', 'sharding'),
      choice('rs-a-4', 'Multi-leader replication across regions needs…', ['nothing extra', 'a rule for resolving conflicting writes', 'a single global lock', 'read replicas only'], 1, 'Two regions can change the same record at once.', 'replication'),
    ],
    problems: [],
  },
  takeaways: [
    'Replicas for reads and failover; shards for writes and size.',
    'Shard key: high cardinality, single-shard queries, a plan for hot keys.',
    'Consistent hashing or logical shards avoid mass reshuffles.',
  ],
  sources: [ddia('Ch. 5–6 (replication, partitioning)'), { title: 'DeCandia et al., Dynamo: Amazon’s Highly Available Key-value Store (SOSP 2007)', note: 'Quorums and consistent hashing in production' }],
}

export const consistency: Topic = {
  id: 'consistency',
  title: 'CAP, consistency and transactions',
  summary: 'What "consistent" means, and when giving some of it up is fine.',
  tagline: 'Correct, or available: choose per feature',
  hook: { big: 'C or A', small: 'during a network partition you get one of them. Pick per feature, not per system.' },
  terms: [
    { term: 'CAP', def: 'During a partition, choose consistency (fail or wait) or availability (answer, maybe stale).' },
    { term: 'PACELC', def: 'Else (no partition), choose between latency and consistency.' },
    { term: 'Saga', def: 'A chain of local transactions with compensating steps if a later one fails.' },
    { term: 'Outbox', def: 'Write the event to the same database as the change, then publish it.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['replication-sharding'],
  objectives: [
    'Explain CAP and PACELC in plain words',
    'Choose strong or eventual consistency per feature',
    'Keep data consistent across services with sagas and the outbox pattern',
  ],
  concepts: ['consistency', 'transactions'],
  steps: {
    understand: [
      p('CAP: during a network partition, a system must choose between consistency (every read sees the latest write, or fails) and availability (every request gets an answer, possibly stale). PACELC adds that, even without a partition, you trade latency for consistency.'),
      table(['Need', 'Pick', 'Examples'], [
        ['Correctness over uptime', 'Strong consistency (CP)', 'Payments, inventory, bookings, usernames'],
        ['Uptime over freshness', 'Eventual consistency (AP)', 'Likes, view counts, feeds, recommendations'],
        ['Users see their own changes', 'Read-your-writes', 'Profile edits, posting a comment'],
      ]),
    ],
    logic: [
      p('Transactions give ACID guarantees inside one database. Across services, use the saga pattern (a series of local transactions with compensating steps on failure) or the outbox pattern (write the event to the same database as the change, then publish it), rather than two-phase commit.'),
      warn('The dual-write bug', 'Writing to the database and then publishing to a queue as two separate steps loses events when the process dies in between. The outbox pattern makes the event part of the same transaction.'),
    ],
    java: [
      table(['Step', 'Service', 'If a later step fails'], [
        ['1. Create order (pending)', 'Orders', 'Cancel the order'],
        ['2. Reserve stock', 'Inventory', 'Release the stock'],
        ['3. Charge card', 'Payments', 'Refund'],
        ['4. Confirm order', 'Orders', '–'],
      ], 'A checkout saga with compensations'),
      key('Choose per feature', 'One product mixes both: the seat booking is strongly consistent (never sell a seat twice), while the "people viewing this event" counter is eventually consistent. Say which is which.'),
    ],
    dryrun: [
      trace(['Time', 'Region A', 'Region B (partitioned)', 'CP choice', 'AP choice'], [
        ['t0', 'seat 12 free', 'seat 12 free', '–', '–'],
        ['t1', 'Asha books seat 12', 'cannot see A', 'B refuses bookings', 'B accepts'],
        ['t2', '', 'Ravi books seat 12', 'Ravi gets an error', 'Double booking to fix later'],
      ], 'A partition during seat booking'),
      q(choice('co-dry-1', 'For seat booking during a partition, the right choice is…', ['AP: accept both bookings', 'CP: refuse or wait rather than double-book', 'Neither', 'Random'], 1, 'A double-sold seat is worse than a brief error.', 'consistency')),
    ],
    complexity: [
      table(['Consistency', 'Latency', 'Availability in a partition'], [['Strong (single leader, sync)', 'Higher: waits for the leader or a quorum', 'Lower'], ['Read-your-writes', 'Medium', 'Medium'], ['Eventual', 'Lowest: any replica answers', 'Highest']]),
      p('Cross-region strong consistency costs at least one cross-region round trip (~100 ms or more) per write. That is why global systems keep strongly consistent data in a home region where they can.'),
    ],
    practise: [
      q(choice('co-p-1', 'Which feature can be eventually consistent?', ['Account balance', 'Unique usernames', 'Like counts on a post', 'Inventory of the last item'], 2, 'A like count a few seconds stale harms nobody.', 'consistency')),
      q(choice('co-p-2', 'Order saved, then the "order placed" event must reach the email service reliably. Use…', ['two separate writes', 'the outbox pattern', 'a longer timeout', 'eventual consistency only'], 1, 'The event is written in the same transaction and published afterwards.', 'transactions')),
    ],
  },
  mistakes: [
    'Choosing one consistency level for the whole system.',
    'Two-phase commit across many services.',
    'Dual writes to a database and a queue.',
    'Treating CAP as a choice you make when there is no partition.',
  ],
  interview: [
    { q: 'Is your system CP or AP?', a: 'Per feature: bookings and payments are CP; counters and feeds are AP with read-your-writes for the author.' },
    { q: 'How do you keep two services consistent?', a: 'A saga of local transactions with compensations, and the outbox pattern so events are never lost.' },
  ],
  problems: [],
  design: design(
    'Decide the consistency model for each feature of a concert-ticket site: seat selection and payment, the "seats left" counter on the event page, user reviews, and the confirmation email. Then design checkout across the orders, payments and email services.',
    [
      'Seat booking strongly consistent, with a reason (never sell a seat twice)',
      'Seats-left counter and reviews eventually consistent',
      'Read-your-writes for a user’s own review',
      'Checkout as a saga with a compensation for each step',
      'Outbox (or equivalent) so the confirmation event is not lost',
      'Seat holds that expire if payment does not finish',
    ],
  ),
  assessment: {
    quiz: [
      choice('co-a-1', 'CAP says that during a partition you must choose between…', ['speed and cost', 'consistency and availability', 'SQL and NoSQL', 'reads and writes'], 1, 'Without a partition there is no CAP choice; PACELC covers that case.', 'consistency'),
      choice('co-a-2', 'A saga undoes completed steps with…', ['rollbacks across databases', 'compensating actions', 'locks', 'retries forever'], 1, 'Each step has a compensating action, like a refund.', 'transactions'),
      choice('co-a-3', 'PACELC adds that without a partition you trade…', ['cost for speed', 'latency for consistency', 'availability for safety', 'nothing'], 1, 'Waiting for more replicas is slower but more consistent.', 'consistency'),
      choice('co-a-4', 'Unique usernames need…', ['eventual consistency', 'strong consistency on the username', 'a cache', 'sharding by country'], 1, 'Two people must never get the same name.', 'consistency'),
    ],
    problems: [],
  },
  takeaways: [
    'CAP: in a partition, consistency or availability. Choose per feature.',
    'Money, stock, bookings: strong. Counters, feeds: eventual.',
    'Across services: sagas and the outbox pattern.',
  ],
  sources: [ddia('Ch. 7 and 9 (transactions, consistency and consensus)'), PRIMER],
}

export const BASICS = { start: [framework, estimation], foundations: [networkingApis, scalingLb], data: [databases, replicationSharding, consistency] }
