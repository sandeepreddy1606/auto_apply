/**
 * System Design: from the building blocks to full interview case studies.
 * Every case study ends with an exercise: design it yourself, then compare
 * your answer with the checklist.
 */
import type { Course } from './types'

export const SYSTEM_DESIGN: Course = {
  slug: 'system-design',
  title: 'System Design',
  short: 'System design',
  tagline: 'Design systems that scale, and explain the trade-offs out loud.',
  description:
    'System design interviews are open-ended on purpose. They test whether you can turn a vague product idea into a working architecture, size it, and defend each choice. This course teaches the building blocks first (networking, data, caching, messaging, reliability), then puts them together in eight classic case studies using a single repeatable framework.',
  level: 'For engineers with 1+ years of experience',
  pace: '8 weeks at 5–6 hours a week',
  outcomes: [
    'Run a 45-minute design interview with a clear structure from start to finish',
    'Estimate traffic, storage and bandwidth on the back of an envelope',
    'Choose between SQL and NoSQL, caching strategies, and queues or streams, and justify each choice',
    'Design a URL shortener, rate limiter, news feed, chat service and more, with their deep dives',
  ],
  plan: [
    { week: 'Week 1', focus: 'Start here: the framework and estimation' },
    { week: 'Week 2', focus: 'Foundations: networking, APIs, load balancing' },
    { week: 'Week 3', focus: 'Data: databases, replication, sharding, consistency' },
    { week: 'Week 4', focus: 'Caching, CDNs, queues and streams' },
    { week: 'Week 5', focus: 'Reliability: rate limits, failures, observability' },
    { week: 'Week 6', focus: 'Case studies: URL shortener, rate limiter, notifications' },
    { week: 'Week 7', focus: 'Case studies: news feed, chat, typeahead' },
    { week: 'Week 8', focus: 'Case studies: ride matching, video; mock interviews' },
  ],
  resources: [
    { title: 'The System Design Primer', url: 'https://github.com/donnemartin/system-design-primer', note: 'The best free overview, with diagrams and Anki cards' },
    { title: 'Latency numbers every programmer should know', url: 'https://gist.github.com/jboner/2841832', note: 'The numbers behind every estimate' },
    { title: 'Tech Interview Handbook: system design', url: 'https://www.techinterviewhandbook.org/system-design/', note: 'Interview format and preparation tips' },
    { title: 'Designing Data-Intensive Applications', url: 'https://dataintensive.net/', note: 'The book to read once you have the basics (not free)' },
  ],
  modules: [
    // ------------------------------------------------------------------
    {
      id: 'start',
      title: 'Start here',
      goal: 'What interviewers look for, a framework for any question, and fast estimation.',
      lessons: [
        {
          id: 'framework',
          title: 'The interview framework',
          minutes: 25,
          summary: 'Six steps that fit any design question into 45 minutes.',
          blocks: [
            { t: 'p', text: 'There is no single right answer. Interviewers score how you get to an answer: whether you clarify before you design, whether your numbers drive your choices, and whether you can name the trade-offs. A fixed structure keeps you from rambling or skipping steps.' },
            {
              t: 'table',
              caption: 'A 45-minute interview',
              head: ['Step', 'Time', 'What you do'],
              rows: [
                ['1. Requirements', '5 min', 'Functional: the 3–5 core features. Non-functional: scale, latency, availability vs consistency. Say what is out of scope.'],
                ['2. Estimates', '5 min', 'Users → requests per second, storage per year, bandwidth. Only what will change a decision.'],
                ['3. API', '5 min', 'The main endpoints or events, with inputs and outputs.'],
                ['4. Data model', '5 min', 'Main entities, their keys, and the database type.'],
                ['5. High-level design', '10 min', 'Boxes and arrows: clients, load balancer, services, stores, caches, queues. Walk through one request end to end.'],
                ['6. Deep dives', '15 min', 'The hardest part of this system: scaling the hot path, failure handling, consistency. Let the interviewer steer.'],
              ],
            },
            { t: 'tip', tone: 'key', title: 'Drive, but check in', text: 'Lead the conversation, and pause at the end of each step: "Does this cover what you had in mind, or should I focus somewhere else?" Interviewers often want a particular deep dive and will tell you.' },
            {
              t: 'list',
              title: 'What gets marked down',
              items: [
                'Drawing boxes before agreeing on requirements',
                'Naming technologies ("use Kafka") without saying what problem they solve',
                'Designing for a billion users when the requirements said ten thousand',
                'Ignoring failure: what happens when this box dies?',
                'Never mentioning a trade-off. Every choice has a cost; say it.',
              ],
            },
          ],
        },
        {
          id: 'estimation',
          title: 'Back-of-the-envelope estimation',
          minutes: 30,
          summary: 'Round numbers that tell you whether you need one server or a thousand.',
          blocks: [
            {
              t: 'table',
              caption: 'Numbers to memorise',
              head: ['Quantity', 'Value'],
              rows: [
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
              ],
            },
            {
              t: 'list',
              ordered: true,
              title: 'Worked example: a photo-sharing app',
              items: [
                '100M daily active users, each uploads 0.1 photos and views 50 a day.',
                'Writes: 10M a day ÷ 10⁵ s ≈ 100 uploads per second (peak ~300).',
                'Reads: 5B a day ÷ 10⁵ s ≈ 50k views per second. Reads outnumber writes 500:1, so caching and a CDN matter most.',
                'Storage: 10M × 2 MB = 20 TB a day, about 7 PB a year. Photos go to object storage, not a database.',
                'Bandwidth out: 50k/s × 200 KB (thumbnails) ≈ 10 GB/s, which only a CDN can serve.',
              ],
            },
            { t: 'tip', tone: 'tip', text: 'Round aggressively and say so ("call it 10⁵ seconds a day"). The goal is the order of magnitude and the conclusion it leads to, not precision.' },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'foundations',
      title: 'Foundations',
      goal: 'How a request travels, and how to add machines when one is not enough.',
      lessons: [
        {
          id: 'networking-apis',
          title: 'Networking and API styles',
          minutes: 35,
          summary: 'DNS, HTTP, and when to choose REST, gRPC, WebSockets or polling.',
          blocks: [
            { t: 'p', text: 'A request goes: DNS resolves the name to an IP (cached at many layers), a TCP and TLS connection opens (one or more round trips, so connections are reused), and an HTTP request goes to a load balancer, which forwards it to an application server.' },
            {
              t: 'table',
              head: ['Style', 'Good for', 'Trade-off'],
              rows: [
                ['REST over HTTP/JSON', 'Public APIs, CRUD, caching by URL', 'Chatty for complex reads; loose contracts'],
                ['GraphQL', 'Clients that need flexible, nested reads', 'Harder to cache; expensive queries need limits'],
                ['gRPC (HTTP/2 + protobuf)', 'Service-to-service calls, streaming', 'Not browser-native; binary payloads are harder to debug'],
                ['WebSockets', 'Two-way real-time: chat, games, live editing', 'Long-lived connections must be balanced and kept alive'],
                ['Server-sent events', 'One-way server push: feeds, notifications', 'Server to client only'],
                ['Long polling', 'Simple real-time where sockets are not available', 'More overhead per message'],
              ],
            },
            { t: 'list', title: 'API design habits interviewers like', items: ['Nouns for resources, HTTP verbs for actions: POST /urls, GET /urls/{code}', 'Cursor pagination (?after=id) for feeds, not offsets', 'Idempotency keys on writes that clients may retry (payments, orders)', 'Version the API (/v1/) and rate-limit per key'] },
          ],
        },
        {
          id: 'scaling-lb',
          title: 'Scaling out and load balancing',
          minutes: 35,
          summary: 'Stateless servers behind a load balancer: the first move in nearly every design.',
          blocks: [
            { t: 'p', text: 'Vertical scaling (a bigger machine) is simple but has a ceiling and a single point of failure. Horizontal scaling (more machines) has no ceiling, but only if servers are stateless: session data lives in a shared store (Redis, a database) or a signed token, so any server can handle any request.' },
            {
              t: 'table',
              head: ['Load balancer choice', 'Notes'],
              rows: [
                ['Layer 4 (TCP)', 'Fast, routes by IP and port, cannot see URLs or headers'],
                ['Layer 7 (HTTP)', 'Routes by path, header or cookie; terminates TLS; can retry'],
                ['Round robin / least connections', 'Defaults for similar servers; least connections suits uneven request lengths'],
                ['Consistent hashing', 'Sends the same key to the same server (sticky caches, chat sessions)'],
              ],
            },
            { t: 'tip', tone: 'warn', text: 'The load balancer itself must not be a single point of failure: run an active-passive pair or use a managed one, and do health checks so dead servers stop getting traffic.' },
            { t: 'p', text: 'Autoscaling adds servers when CPU or queue depth rises. Make startup fast and keep servers stateless so new ones are useful immediately.' },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'data',
      title: 'Data',
      goal: 'Pick a store, keep copies, split it up, and know what consistency you are getting.',
      lessons: [
        {
          id: 'databases',
          title: 'SQL, NoSQL and indexes',
          minutes: 40,
          summary: 'Choose a database by access pattern, not by fashion.',
          blocks: [
            {
              t: 'table',
              head: ['Type', 'Examples', 'Choose it when'],
              rows: [
                ['Relational (SQL)', 'PostgreSQL, MySQL', 'Relationships, joins, transactions, strong consistency. The default.'],
                ['Key-value', 'Redis, DynamoDB', 'Lookups by key at very high scale; sessions, counters, caches'],
                ['Wide-column', 'Cassandra, HBase', 'Huge write volume, time-ordered data per key (messages, events)'],
                ['Document', 'MongoDB', 'Self-contained records with flexible shape, read whole'],
                ['Search index', 'Elasticsearch, OpenSearch', 'Full-text search, filters, ranking'],
                ['Object storage', 'S3, GCS', 'Files, images, video, backups: large immutable blobs'],
              ],
            },
            { t: 'p', text: 'An index is a sorted copy of some columns (a B-tree) pointing to rows. It turns O(n) scans into O(log n) lookups, but every write must update every index. Index the columns you filter and sort by; a composite index (a, b) serves queries on a, or a and b, but not b alone.' },
            { t: 'tip', tone: 'key', text: 'Saying "I would start with PostgreSQL because we need transactions for X, and it handles our estimated 2k writes per second" scores better than picking NoSQL for scale you have not shown you need.' },
          ],
        },
        {
          id: 'replication-sharding',
          title: 'Replication and sharding',
          minutes: 45,
          summary: 'Copies for availability and read scale; partitions for write scale and size.',
          blocks: [
            {
              t: 'table',
              caption: 'Replication',
              head: ['Setup', 'How it works', 'Watch out for'],
              rows: [
                ['Leader-follower', 'All writes go to the leader; followers copy and serve reads', 'Replication lag: you may not read your own write from a follower'],
                ['Multi-leader', 'Several regions accept writes', 'Write conflicts need a resolution rule'],
                ['Leaderless (quorum)', 'Write to W nodes, read from R; if W + R > N, reads overlap the latest write', 'Tuning N, W and R trades latency for consistency'],
              ],
            },
            { t: 'p', text: 'Sharding splits data across machines by a key. Range sharding (A–M, N–Z) keeps range scans fast but creates hot spots. Hash sharding spreads load evenly but loses range queries. Consistent hashing places nodes on a ring, so adding a node moves only about 1/n of the keys.' },
            {
              t: 'list',
              title: 'Choosing a shard key',
              items: [
                'High cardinality and an even spread (user_id, not country)',
                'Most queries should hit a single shard: shard messages by conversation_id, not by message_id',
                'Plan for hot keys (a celebrity account): split them further, or cache them',
                'Cross-shard joins and transactions are expensive, so design to avoid them',
              ],
            },
          ],
        },
        {
          id: 'consistency',
          title: 'CAP, consistency and transactions',
          minutes: 35,
          summary: 'What "consistent" means, and when giving some of it up is fine.',
          blocks: [
            { t: 'p', text: 'CAP: during a network partition, a system must choose between consistency (every read sees the latest write, or fails) and availability (every request gets an answer, possibly stale). PACELC adds that, even without a partition, you trade latency for consistency.' },
            {
              t: 'table',
              head: ['Need', 'Pick', 'Examples'],
              rows: [
                ['Correctness over uptime', 'Strong consistency (CP)', 'Payments, inventory, bookings, usernames'],
                ['Uptime over freshness', 'Eventual consistency (AP)', 'Likes, view counts, feeds, recommendations'],
                ['Users see their own changes', 'Read-your-writes', 'Profile edits, posting a comment'],
              ],
            },
            { t: 'p', text: 'Transactions give ACID guarantees inside one database. Across services, use the saga pattern (a series of local transactions with compensating steps on failure) or the outbox pattern (write the event to the same database as the change, then publish it), rather than two-phase commit.' },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'caching-async',
      title: 'Caching and messaging',
      goal: 'Serve hot data from memory, and take slow work off the request path.',
      lessons: [
        {
          id: 'caching',
          title: 'Caching and CDNs',
          minutes: 40,
          summary: 'Where to cache, how to keep it fresh, and how caches fail.',
          blocks: [
            {
              t: 'table',
              head: ['Strategy', 'How it works', 'Trade-off'],
              rows: [
                ['Cache-aside', 'App reads the cache; on a miss, reads the DB and fills the cache', 'The default; the first read is slow, and data can be stale until TTL'],
                ['Write-through', 'Writes go to the cache and the DB together', 'Fresh reads, slower writes'],
                ['Write-back', 'Writes go to the cache; flushed to the DB later', 'Fast writes; data loss if the cache dies'],
              ],
            },
            {
              t: 'list',
              title: 'Failure modes to mention',
              items: [
                'Stale data: set TTLs, and delete the key on write (delete rather than update avoids races)',
                'Stampede: a popular key expires and thousands of requests hit the DB. Use a lock or a single flight per key, or refresh early.',
                'Hot key: one key gets too much traffic for one node. Replicate it or add a small in-process cache.',
                'Eviction: LRU is the usual default; size the cache for the working set, not all data.',
              ],
            },
            { t: 'p', text: 'A CDN caches static files (images, video, scripts) at edge locations near users. It cuts latency and takes most bandwidth off your servers. Version file names (app.3f9a.js) so you never need to purge.' },
          ],
        },
        {
          id: 'queues-streams',
          title: 'Queues, streams and async work',
          minutes: 40,
          summary: 'Decouple producers from consumers, absorb spikes, and retry safely.',
          blocks: [
            { t: 'p', text: 'Put slow or failure-prone work (sending email, resizing video, fan-out) on a queue and return to the user immediately. Workers process at their own pace, and a burst of traffic becomes a longer queue instead of an outage.' },
            {
              t: 'table',
              head: ['', 'Message queue', 'Log / stream'],
              rows: [
                ['Examples', 'SQS, RabbitMQ', 'Kafka, Kinesis, Pulsar'],
                ['A message is', 'removed once a worker handles it', 'kept for days; many consumers read at their own offset'],
                ['Ordering', 'usually none', 'ordered within a partition'],
                ['Best for', 'job queues, tasks', 'event pipelines, analytics, replay, fan-out to many systems'],
              ],
            },
            { t: 'tip', tone: 'key', title: 'Delivery semantics', text: 'Assume at-least-once delivery: a message can arrive twice. Make consumers idempotent (dedupe by message id, or use upserts) so "exactly once" is achieved in effect. Send messages that keep failing to a dead-letter queue instead of retrying forever.' },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'reliability',
      title: 'Reliability',
      goal: 'Protect the system from overload and from its own failures, and see what is happening.',
      lessons: [
        {
          id: 'rate-limiting',
          title: 'Rate limiting algorithms',
          minutes: 30,
          summary: 'Token bucket, sliding window and friends, and where to put them.',
          blocks: [
            {
              t: 'table',
              head: ['Algorithm', 'How it works', 'Notes'],
              rows: [
                ['Token bucket', 'Tokens refill at rate r up to capacity b; each request spends one', 'Allows short bursts; the most common choice'],
                ['Leaky bucket', 'Requests drain from a queue at a fixed rate', 'Smooth output, no bursts'],
                ['Fixed window counter', 'Count per calendar minute', 'Simple; allows 2× bursts at window edges'],
                ['Sliding window log', 'Store a timestamp per request', 'Exact, but memory-heavy'],
                ['Sliding window counter', 'Weighted mix of this and the previous window', 'A good approximation with little memory'],
              ],
            },
            { t: 'p', text: 'Limit at the API gateway, keyed by user, API key or IP. With many gateway instances, keep counters in Redis and update them atomically (INCR with expiry, or a Lua script). Return 429 with a Retry-After header.' },
          ],
        },
        {
          id: 'resilience',
          title: 'Failures, retries and observability',
          minutes: 35,
          summary: 'Everything fails. Design so failures stay small and visible.',
          blocks: [
            {
              t: 'list',
              title: 'Resilience patterns',
              items: [
                'Timeouts on every network call; a call without a timeout can hang a whole thread pool',
                'Retries with exponential backoff and jitter, and only for idempotent operations',
                'Circuit breaker: after repeated failures, fail fast for a while instead of piling on a struggling service',
                'Bulkheads: separate pools per dependency, so one slow dependency cannot exhaust everything',
                'Graceful degradation: show cached or partial results when a non-critical service is down',
                'Redundancy across availability zones; backups that you have actually tested restoring',
              ],
            },
            {
              t: 'table',
              head: ['Signal', 'Answers'],
              rows: [
                ['Metrics', 'Is it healthy? Rate, errors and latency (p50, p99) per endpoint'],
                ['Logs', 'What happened in this request? Structured, with a request id'],
                ['Traces', 'Where did the time go across services?'],
              ],
            },
            { t: 'p', text: 'Availability targets: 99.9% allows about 8.8 hours of downtime a year; 99.99% allows about 53 minutes. Each extra nine costs a lot more, so ask what the product actually needs.' },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'cases-1',
      title: 'Case studies: core services',
      goal: 'Apply the framework end to end on the most common interview questions.',
      lessons: [
        {
          id: 'url-shortener',
          title: 'Design a URL shortener',
          minutes: 45,
          summary: 'The classic warm-up: ID generation, a read-heavy cache, and redirects.',
          blocks: [
            { t: 'list', title: 'Requirements', items: ['Create a short code for a long URL; optional custom alias and expiry', 'Redirect short → long quickly (under ~50 ms)', 'Very read-heavy: about 100 reads per write', 'Scale: 100M new links a month, 10B redirects a month'] },
            { t: 'list', title: 'Estimates', items: ['Writes: 100M ÷ (30 × 10⁵ s) ≈ 40 per second', 'Reads: ≈ 4k per second average, 10k+ at peak', 'Storage: 100M × 12 months × 5 years × ~500 bytes ≈ 3 TB', 'Codes: base62 with 7 characters gives 62⁷ ≈ 3.5 trillion, plenty'] },
            { t: 'code', lang: 'http', caption: 'API', code: `POST /v1/urls        { long_url, alias?, expires_at? }  -> { code }
GET  /{code}         -> 301/302 redirect to long_url` },
            {
              t: 'list',
              ordered: true,
              title: 'High-level design',
              items: [
                'Load balancer → stateless app servers.',
                'Key-value store: code → (long_url, owner, expires_at). DynamoDB or Cassandra; PostgreSQL also works at this scale.',
                'Redis cache in front for hot codes (cache-aside). Most traffic goes to a small set of links.',
                'Redirect with 302 if you need click analytics (every click reaches you), 301 if you want browsers to cache it.',
                'Click events go to a queue and an analytics store, off the redirect path.',
              ],
            },
            {
              t: 'table',
              caption: 'Deep dive: generating codes',
              head: ['Approach', 'Pros', 'Cons'],
              rows: [
                ['Hash the URL (MD5) and take 7 chars', 'Same URL gives the same code', 'Collisions need checking and retrying'],
                ['Counter + base62', 'No collisions, short codes', 'One counter is a bottleneck and is guessable'],
                ['Pre-allocated ID ranges per server', 'No coordination per request', 'Unused IDs are lost when a server dies (fine)'],
                ['Snowflake-style IDs', 'Distributed, roughly time-ordered', 'Longer codes'],
              ],
            },
          ],
          exercise: {
            prompt: 'Design it yourself in 35 minutes, out loud or on paper, then compare with the checklist. Extend it: how would you add per-link click analytics by country and day?',
            checklist: [
              'Clarified read/write ratio, scale, custom aliases and expiry',
              'Estimated QPS and storage, and concluded the system is read-heavy',
              'Defined POST and GET endpoints and the redirect status code with a reason',
              'Chose a code-generation scheme and explained collisions or coordination',
              'Put a cache in front of the store and named the hit-rate assumption',
              'Moved analytics off the hot path with a queue',
              'Covered expiry cleanup, abuse (rate limits, malicious URLs) and failure of the cache',
            ],
          },
        },
        {
          id: 'rate-limiter',
          title: 'Design a distributed rate limiter',
          minutes: 40,
          summary: 'A shared service that many gateways consult in about a millisecond.',
          blocks: [
            { t: 'list', title: 'Requirements', items: ['Limit requests per user / API key / IP with configurable rules', 'Adds under ~1–2 ms of latency', 'Works across many gateway instances', 'If the limiter fails, the API keeps working (fail open)'] },
            {
              t: 'list',
              ordered: true,
              title: 'High-level design',
              items: [
                'Rules (for example "free tier: 100 requests a minute") are stored in a config service and cached in each gateway.',
                'On each request, the gateway runs a token-bucket check in Redis, keyed by rule and client: a Lua script reads tokens and last refill time, refills, spends one, and writes back atomically.',
                'Allowed → forward. Denied → 429 with Retry-After and X-RateLimit-Remaining headers.',
                'Shard Redis by key; replicate for failover.',
              ],
            },
            { t: 'tip', tone: 'key', title: 'Trade-offs to raise', text: 'Atomic Redis scripts are exact but add a network hop. A local in-memory bucket per gateway, synced periodically, is faster but approximate. Failing open protects availability; failing closed protects the backend. Pick based on what you are protecting.' },
          ],
          exercise: {
            prompt: 'Design a rate limiter for a public API with 50 gateway servers and 10M users. Support per-second and per-day limits on the same key.',
            checklist: [
              'Chose an algorithm (token bucket or sliding window counter) and explained why',
              'Made the counter update atomic across gateways',
              'Handled multiple limits per key and rule configuration',
              'Defined the client response (429, headers)',
              'Decided between failing open and failing closed',
              'Considered hot keys and Redis memory per key',
            ],
          },
        },
        {
          id: 'notifications',
          title: 'Design a notification system',
          minutes: 40,
          summary: 'Fan out push, SMS and email reliably, with preferences and retries.',
          blocks: [
            { t: 'list', title: 'Requirements', items: ['Send push, SMS and email triggered by other services', 'Respect user preferences and quiet hours', 'At-least-once delivery without spamming duplicates', 'Scale: 10M notifications a day, bursts during campaigns'] },
            {
              t: 'list',
              ordered: true,
              title: 'High-level design',
              items: [
                'Notification service API: { user_id, type, template, data, idempotency_key }.',
                'It checks preferences and rate limits, renders the template, and writes a record (status: queued).',
                'One queue per channel (push, SMS, email), so a slow SMS provider cannot delay push.',
                'Channel workers call providers (APNs, FCM, an SMS gateway, an email service) with retries and backoff; failures go to a dead-letter queue.',
                'Provider callbacks update the record (delivered, opened, bounced).',
              ],
            },
            { t: 'tip', tone: 'tip', text: 'Deduplicate with the idempotency key before enqueueing, so a retrying caller does not send twice. Throttle per user so one bug cannot send someone 500 texts.' },
          ],
          exercise: {
            prompt: 'Design notifications for a food delivery app: order updates (urgent, push then SMS fallback) and weekly promotions (email, low priority).',
            checklist: [
              'Separated urgent and bulk traffic (priority queues)',
              'Per-channel queues and workers with retries and a dead-letter queue',
              'Preferences, opt-outs and quiet hours checked before sending',
              'Idempotency and per-user throttling',
              'Fallback from push to SMS when push is not delivered in time',
              'Tracked delivery status and metrics per provider',
            ],
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'cases-2',
      title: 'Case studies: social and real-time',
      goal: 'Fan-out, long-lived connections, and low-latency reads at scale.',
      lessons: [
        {
          id: 'news-feed',
          title: 'Design a news feed',
          minutes: 50,
          summary: 'Fan-out on write vs on read, and what to do about celebrities.',
          blocks: [
            { t: 'list', title: 'Requirements', items: ['Users follow others and see a feed of their posts, newest or ranked first', 'Feed loads in under ~200 ms', 'Scale: 300M daily users, 10 feed loads each a day; average 200 followers, some with millions'] },
            {
              t: 'table',
              head: ['', 'Fan-out on write (push)', 'Fan-out on read (pull)'],
              rows: [
                ['How', 'On post, append post id to every follower’s feed cache', 'On load, fetch recent posts from everyone you follow and merge'],
                ['Reads', 'Very fast: one cache read', 'Slow: many reads and a merge'],
                ['Writes', 'Expensive for accounts with millions of followers', 'Cheap'],
              ],
            },
            { t: 'tip', tone: 'key', title: 'The hybrid answer', text: 'Push for normal users; for celebrity accounts, skip the fan-out and pull their recent posts at read time, then merge. Interviewers almost always ask about this.' },
            {
              t: 'list',
              ordered: true,
              title: 'High-level design',
              items: [
                'Post service writes the post (sharded by post id) and media to object storage behind a CDN.',
                'It publishes "post created" to a stream; fan-out workers read the follower list and push the post id to each follower’s feed list in Redis (capped at ~500 ids).',
                'Feed service reads the id list, hydrates posts from a post cache, merges celebrity posts, ranks, and paginates with a cursor.',
                'Social graph (follows) stored in a sharded store keyed by user.',
              ],
            },
          ],
          exercise: {
            prompt: 'Design the home feed for a photo-sharing app with 500M users. The product team wants ranked (not purely chronological) feeds.',
            checklist: [
              'Estimated feed reads per second and post writes per second',
              'Chose push, pull or hybrid and handled celebrity accounts',
              'Feed cache structure and its size limit per user',
              'Post hydration and caching; media through a CDN',
              'Ranking step: candidate generation then scoring, within the latency budget',
              'Cursor pagination, plus deleted or edited posts and unfollows',
            ],
          },
        },
        {
          id: 'chat',
          title: 'Design a chat service',
          minutes: 50,
          summary: 'Persistent connections, message ordering, delivery receipts and presence.',
          blocks: [
            { t: 'list', title: 'Requirements', items: ['One-to-one and group chats (up to ~500 members)', 'Real-time delivery when online; stored and delivered later when offline', 'Sent, delivered and read receipts; online presence', 'Scale: 100M daily users, 50 messages each a day'] },
            {
              t: 'list',
              ordered: true,
              title: 'High-level design',
              items: [
                'Clients hold a WebSocket to a gateway server. A session store in Redis maps user → gateway.',
                'Sending: gateway → chat service, which assigns a per-conversation sequence number, writes the message to a store keyed by (conversation_id, seq), then routes it to recipients’ gateways.',
                'Offline recipients get a push notification; on reconnect, the client asks for messages after its last seen seq.',
                'Message store: a wide-column database (Cassandra-style) partitioned by conversation_id, good for heavy appends and "latest N" reads.',
                'Groups: fan out to members’ gateways; for large groups, fan out through a queue.',
              ],
            },
            { t: 'tip', tone: 'key', title: 'Ordering and duplicates', text: 'Order by a server-assigned sequence per conversation, not by client clocks. Clients attach a client message id, so a retried send is stored once.' },
            { t: 'p', text: 'Presence: gateways send heartbeats; mark users offline after a missed timeout. Publish presence changes only to contacts who are online, and batch them. Presence is the most expensive part of chat at scale.' },
          ],
          exercise: {
            prompt: 'Design a chat app with one-to-one and group chats, read receipts, and message history synced across a phone and a laptop.',
            checklist: [
              'Chose WebSockets and explained routing to the right gateway',
              'Message ordering per conversation and idempotent sends',
              'Storage schema and partition key for history',
              'Offline delivery and multi-device sync with a last-seen cursor',
              'Group fan-out strategy and limits',
              'Presence design and its cost; end-to-end encryption as a mention',
            ],
          },
        },
        {
          id: 'typeahead',
          title: 'Design search autocomplete',
          minutes: 40,
          summary: 'Top suggestions for a prefix in under ~100 ms, updated from query logs.',
          blocks: [
            { t: 'list', title: 'Requirements', items: ['Return the top 5–10 completions for each keystroke', 'Ranked by popularity, refreshed hourly or daily', 'p99 under ~100 ms; huge read volume'] },
            {
              t: 'list',
              ordered: true,
              title: 'High-level design',
              items: [
                'Offline: aggregate query logs (a batch job) into counts per query, then build a trie where each node stores its top-k completions, precomputed.',
                'Serve: suggestion servers keep the trie in memory; a lookup walks the prefix and returns the stored top-k, which is O(prefix length).',
                'Shard by prefix ranges if it does not fit on one machine; replicate for read volume.',
                'Clients debounce keystrokes and cache recent prefixes; a CDN can cache very common prefixes.',
                'Swap in a newly built trie periodically, without downtime.',
              ],
            },
            { t: 'tip', tone: 'tip', text: 'Mention filtering (offensive terms), personalisation (blend in the user’s own history), and fast updates for trending queries through a separate small real-time layer.' },
          ],
          exercise: {
            prompt: 'Design autocomplete for an e-commerce search box serving 20k requests per second at peak.',
            checklist: [
              'Separated the offline build from online serving',
              'Trie with precomputed top-k per node, and its memory estimate',
              'Sharding and replication plan',
              'Client debounce and caching',
              'Refresh cadence and how trending queries appear sooner',
              'Filtering and personalisation as extensions',
            ],
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'cases-3',
      title: 'Case studies: location and media',
      goal: 'Geospatial lookups and large-file pipelines.',
      lessons: [
        {
          id: 'ride-matching',
          title: 'Design ride matching (nearby drivers)',
          minutes: 45,
          summary: 'Frequent location updates, geospatial indexing, and matching without double-booking.',
          blocks: [
            { t: 'list', title: 'Requirements', items: ['Drivers send their location every ~4 seconds', 'Riders see nearby drivers and request a ride; one driver gets one ride', 'Scale: 1M active drivers → ~250k location updates per second'] },
            {
              t: 'table',
              head: ['Geo index', 'How it works'],
              rows: [
                ['Geohash', 'Encodes lat/long into a string; nearby places share a prefix. Search a cell and its 8 neighbours.'],
                ['Quadtree', 'Splits dense areas into smaller cells; adapts to density'],
                ['H3 / S2 cells', 'Hierarchical cell systems used in production; even cell sizes'],
              ],
            },
            {
              t: 'list',
              ordered: true,
              title: 'High-level design',
              items: [
                'Location updates go to a location service that keeps only the latest position per driver in memory (Redis with geo commands, or sharded by cell). They are too frequent and too short-lived for a regular database.',
                'Rider request → matching service finds available drivers in nearby cells, ranks them by ETA, and offers the ride to one driver at a time.',
                'Lock the driver (a conditional update: set status to busy only if it is available) so two riders cannot get the same driver.',
                'Trip state lives in a durable database; location history goes to a stream for analytics.',
              ],
            },
          ],
          exercise: {
            prompt: 'Design the "find a nearby driver" part of a ride-hailing app for a city with 50k drivers online at peak.',
            checklist: [
              'Estimated location update rate and chose in-memory storage for it',
              'Chose a geospatial index and explained neighbour-cell search',
              'Matching flow with timeouts when a driver does not accept',
              'Prevented double assignment with an atomic state change',
              'Separated hot ephemeral data from durable trip records',
              'Handled sharding by region and a dense area like an airport',
            ],
          },
        },
        {
          id: 'video',
          title: 'Design video upload and streaming',
          minutes: 45,
          summary: 'Resumable uploads, a transcoding pipeline, and adaptive streaming over a CDN.',
          blocks: [
            { t: 'list', title: 'Requirements', items: ['Creators upload large videos (GBs); viewers watch on any device and network', 'Playback starts within ~2 seconds and adapts to bandwidth', 'Very read-heavy; bandwidth is the main cost'] },
            {
              t: 'list',
              ordered: true,
              title: 'High-level design',
              items: [
                'Upload: the client asks for pre-signed URLs and uploads chunks directly to object storage (resumable, no app servers in the data path).',
                'On completion, a job goes on a queue. A transcoding pipeline splits the video into segments and encodes each at several resolutions and bitrates in parallel.',
                'Output: HLS or DASH segments plus a manifest listing the renditions, stored in object storage.',
                'Playback: the player downloads the manifest and fetches segments from a CDN, switching bitrate as bandwidth changes (adaptive bitrate).',
                'Metadata (title, owner, status, view counts) in a database; view counts aggregated asynchronously.',
              ],
            },
            { t: 'tip', tone: 'key', text: 'The key insight: never stream video through your application servers. Uploads go straight to storage, and playback comes from the CDN. Your servers only issue URLs and manage metadata.' },
          ],
          exercise: {
            prompt: 'Design a video platform where creators upload lectures (up to 4 GB) and students stream them, including on slow mobile networks.',
            checklist: [
              'Direct, resumable, chunked upload to object storage',
              'Asynchronous transcoding pipeline with a queue and parallel workers',
              'Adaptive bitrate streaming with a manifest and segments',
              'CDN for delivery and an estimate of egress bandwidth',
              'Metadata and processing status visible to the creator',
              'Access control for private videos (signed URLs)',
            ],
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'playbook',
      title: 'Interview playbook',
      goal: 'Turn knowledge into a calm, structured performance.',
      lessons: [
        {
          id: 'playbook',
          title: 'Before and during the interview',
          minutes: 25,
          summary: 'A checklist to rehearse with, and the phrases that show seniority.',
          blocks: [
            {
              t: 'list',
              title: 'In the week before',
              items: [
                'Do at least three timed mock designs out loud, ideally with someone playing the interviewer',
                'Redo two case studies from memory, then compare with the checklists',
                'Practise drawing quickly in whatever tool the interview uses',
                'Prepare two stories about systems you built: scale, a hard trade-off, an outage you handled',
              ],
            },
            {
              t: 'list',
              title: 'Phrases that show judgement',
              items: [
                '"Before I design, can I confirm the scale and which features matter most?"',
                '"This is read-heavy at about 100 to 1, so I want a cache in front of the database."',
                '"I would start simple with one PostgreSQL primary and replicas, and shard by user_id when writes pass a few thousand a second."',
                '"The trade-off here is freshness: followers may see a post a few seconds late, which is fine for a feed."',
                '"If this service goes down, the effect is X, so I would add Y."',
              ],
            },
            { t: 'tip', tone: 'tip', title: 'If you get stuck', text: 'Go back to the requirements and the numbers. Ask which part the interviewer would like to go deeper on. Silence is worse than thinking out loud.' },
          ],
        },
      ],
    },
  ],
}
