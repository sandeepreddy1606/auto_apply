import type { Topic } from '@/lib/learn/types'

import { choice, ddia, design, key, multi, p, PRIMER, q, SRE, table, tip, trace, ul, warn } from '../kit'

// ---------------------------------------------------------------- caching and messaging

export const caching: Topic = {
  id: 'caching',
  title: 'Caching and CDNs',
  summary: 'Where to cache, how to keep it fresh, and how caches fail.',
  tagline: 'Serve hot data from memory',
  hook: { big: '~100k', small: 'operations a second from one cache node, about ten times what a database serves.' },
  terms: [
    { term: 'Cache-aside', def: 'The app reads the cache; on a miss it reads the database and fills the cache.' },
    { term: 'TTL', def: 'Time to live: how long an entry stays before it expires.' },
    { term: 'Stampede', def: 'A hot key expires and thousands of requests hit the database at once.' },
    { term: 'CDN', def: 'Servers at the edge, near users, that cache static files.' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['databases'],
  objectives: [
    'Choose cache-aside, write-through or write-back',
    'Keep cached data fresh and avoid stampedes and hot keys',
    'Use a CDN for static content with versioned file names',
  ],
  concepts: ['caching', 'cdn'],
  steps: {
    understand: [
      table(['Strategy', 'How it works', 'Trade-off'], [
        ['Cache-aside', 'App reads the cache; on a miss, reads the DB and fills the cache', 'The default; the first read is slow, and data can be stale until TTL'],
        ['Write-through', 'Writes go to the cache and the DB together', 'Fresh reads, slower writes'],
        ['Write-back', 'Writes go to the cache; flushed to the DB later', 'Fast writes; data loss if the cache dies'],
      ]),
      p('A CDN caches static files (images, video, scripts) at edge locations near users. It cuts latency and takes most bandwidth off your servers. Version file names (app.3f9a.js) so you never need to purge.'),
    ],
    logic: [
      ul([
        'Stale data: set TTLs, and delete the key on write (delete rather than update avoids races)',
        'Stampede: a popular key expires and thousands of requests hit the DB. Use a lock or a single flight per key, or refresh early.',
        'Hot key: one key gets too much traffic for one node. Replicate it or add a small in-process cache.',
        'Eviction: LRU is the usual default; size the cache for the working set, not all data.',
      ], 'Failure modes to mention'),
      warn('Update vs delete on write', 'If two writers update the cache in a different order than they updated the database, the cache keeps the older value. Deleting the key lets the next read load the truth.'),
    ],
    java: [
      table(['Layer', 'What it caches', 'Freshness'], [
        ['Browser', 'Static files, some API responses', 'Cache-Control headers'],
        ['CDN', 'Images, scripts, video segments', 'Versioned names; long TTL'],
        ['App (in-process)', 'Tiny, very hot config or keys', 'Seconds'],
        ['Distributed cache (Redis)', 'Query results, sessions, rendered fragments', 'TTL + delete on write'],
        ['Database buffer', 'Pages of the tables', 'Managed by the database'],
      ], 'Caches from the user inward'),
      key('Name the hit rate', 'Say your assumption: "80% of reads hit the cache, so the database sees 10k of 50k reads per second." It turns a vague cache into a sized one.'),
    ],
    dryrun: [
      trace(['Step', 'Cache', 'Database'], [
        ['GET product 42', 'miss', 'read row, return'],
        ['Fill cache (TTL 10 min)', 'set p:42', '–'],
        ['GET product 42 ×1000', 'hit ×1000', 'idle'],
        ['Price updated', 'delete p:42', 'write row'],
        ['GET product 42', 'miss, refill with new price', 'one read'],
      ], 'Cache-aside with delete on write'),
      q(choice('ca-dry-1', 'A hot key expires and 5,000 requests miss at once. The fix is…', ['a shorter TTL', 'a lock or single flight so one request refills while others wait', 'more database replicas only', 'disable the cache'], 1, 'Only one request should rebuild a hot key.', 'caching')),
    ],
    complexity: [
      table(['Reads/s', 'Hit rate', 'DB reads/s'], [['50k', '0%', '50k'], ['50k', '80%', '10k'], ['50k', '95%', '2.5k']], 'What a hit rate buys'),
      p('Size the cache for the working set: if 20% of 100M products get 90% of the views, cache those 20M × 2 KB ≈ 40 GB, not all 200 GB.'),
    ],
    practise: [
      q(choice('ca-p-1', 'Which strategy risks losing writes if the cache node dies?', ['Cache-aside', 'Write-through', 'Write-back', 'Read-through'], 2, 'Write-back holds writes in the cache before they reach the database.', 'caching')),
      q(choice('ca-p-2', 'Why version static file names (app.3f9a.js)?', ['Smaller files', 'A new version gets a new URL, so CDNs and browsers never serve a stale one and no purge is needed', 'Security', 'SEO'], 1, 'Old and new files can live side by side with long TTLs.', 'cdn')),
    ],
  },
  mistakes: [
    'Caching without a TTL or invalidation plan.',
    'Updating the cache on write instead of deleting the key.',
    'No protection against stampedes on hot keys.',
    'Serving large static files from app servers instead of a CDN.',
  ],
  interview: [
    { q: 'How do you keep the cache consistent with the database?', a: 'TTLs as a safety net, delete the key on every write, and accept brief staleness where the product allows it; never cache what must be exact (balances) without care.' },
    { q: 'What happens when the cache goes down?', a: 'Every read hits the database. Protect it with rate limits and a warm-up, and run the cache replicated.' },
  ],
  problems: [],
  design: design(
    'A product page is read 50k times per second; prices change a few times a day, stock counts change every few seconds, and images rarely change. Add caching.',
    [
      'CDN for images with versioned URLs',
      'Cache-aside for product details with a TTL and delete on write',
      'Stock treated differently (short TTL, or not cached, or shown approximately)',
      'Stated a hit-rate assumption and the resulting database load',
      'Stampede protection for the most popular products',
      'What happens if the cache cluster fails',
    ],
  ),
  assessment: {
    quiz: [
      choice('ca-a-1', 'The default caching strategy is…', ['write-back', 'cache-aside', 'no caching', 'write-around only'], 1, 'Simple and safe: the database stays the source of truth.', 'caching'),
      choice('ca-a-2', 'LRU eviction removes…', ['the newest entry', 'the least recently used entry', 'the biggest entry', 'a random entry'], 1, 'It keeps what was used recently.', 'caching'),
      choice('ca-a-3', 'A single key gets more traffic than one cache node can handle. Fix?', ['Delete it', 'Replicate it or add a small in-process cache', 'Shorter TTL', 'Write-back'], 1, 'Spread the hot key’s reads over more copies.', 'caching'),
      choice('ca-a-4', 'A CDN mainly reduces…', ['database writes', 'latency and bandwidth for static content', 'storage cost', 'CPU on the database'], 1, 'Edge servers near users serve the bytes.', 'cdn'),
    ],
    problems: [],
  },
  takeaways: [
    'Cache-aside, TTL, delete on write.',
    'Watch for stampedes, hot keys and staleness.',
    'Static files go through a CDN with versioned names.',
  ],
  sources: [PRIMER, { title: 'MDN: HTTP caching', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching' }],
}

export const queuesStreams: Topic = {
  id: 'queues-streams',
  title: 'Queues, streams and async work',
  summary: 'Decouple producers from consumers, absorb spikes, and retry safely.',
  tagline: 'Answer now, do the slow part later',
  hook: { big: '2×', small: 'a message can arrive twice. Design every consumer so that is harmless.' },
  terms: [
    { term: 'Message queue', def: 'Holds tasks until a worker takes one; the message is removed once handled.' },
    { term: 'Log / stream', def: 'An ordered, retained sequence of events that many consumers read at their own offset.' },
    { term: 'Dead-letter queue', def: 'Where messages go after failing too many times.' },
    { term: 'Idempotent consumer', def: 'Processing the same message twice has the same effect as once.' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['scaling-lb'],
  objectives: [
    'Move slow or failure-prone work off the request path',
    'Choose a message queue or a log/stream',
    'Make consumers idempotent and handle poison messages',
  ],
  concepts: ['queues', 'streams'],
  steps: {
    understand: [
      p('Put slow or failure-prone work (sending email, resizing video, fan-out) on a queue and return to the user immediately. Workers process at their own pace, and a burst of traffic becomes a longer queue instead of an outage.'),
      table(['', 'Message queue', 'Log / stream'], [
        ['Examples', 'SQS, RabbitMQ', 'Kafka, Kinesis, Pulsar'],
        ['A message is', 'removed once a worker handles it', 'kept for days; many consumers read at their own offset'],
        ['Ordering', 'usually none', 'ordered within a partition'],
        ['Best for', 'job queues, tasks', 'event pipelines, analytics, replay, fan-out to many systems'],
      ]),
    ],
    logic: [
      key('Delivery semantics', 'Assume at-least-once delivery: a message can arrive twice. Make consumers idempotent (dedupe by message id, or use upserts) so "exactly once" is achieved in effect. Send messages that keep failing to a dead-letter queue instead of retrying forever.'),
      ul([
        'Partition a stream by the key whose order matters (order_id), so its events stay in order',
        'Scale consumers up to the number of partitions',
        'Watch queue depth and consumer lag: they are the health signals',
        'Retries use backoff, so a failing dependency is not hammered',
      ], 'Working rules'),
    ],
    java: [
      table(['Step', 'Synchronous (in the request)', 'Asynchronous (queued)'], [
        ['Save the order', '✓', ''],
        ['Charge the card', '✓ (the user waits for the result)', ''],
        ['Send confirmation email', '', '✓'],
        ['Update recommendations', '', '✓'],
        ['Notify the warehouse', '', '✓'],
      ], 'Checkout: what the user waits for'),
      tip('One event, many consumers', 'Publish "order placed" once to a stream; email, warehouse and analytics each read it at their own pace. Adding a fourth consumer needs no change to checkout.'),
    ],
    dryrun: [
      trace(['Event', 'Queue depth', 'Workers', 'User sees'], [
        ['Normal: 100 jobs/s in, 100 out', '~0', '10', 'Instant response'],
        ['Spike: 1,000 jobs/s for a minute', 'grows to ~54k', '10', 'Instant response; emails a few minutes late'],
        ['Autoscale to 50 workers', 'drains', '50', 'Back to normal'],
        ['One message crashes the worker 5×', 'moved to dead-letter queue', '50', 'Others unaffected'],
      ], 'A queue absorbing a spike'),
      q(choice('qs-dry-1', 'A payment message is delivered twice. What keeps the customer from being charged twice?', ['Exactly-once delivery from the queue', 'An idempotent consumer that dedupes by message or payment id', 'A faster worker', 'A bigger queue'], 1, 'Delivery is at-least-once in practice; the consumer must make duplicates harmless.', 'queues')),
    ],
    complexity: [
      p('Queue depth tells you how far behind you are: depth ÷ (consume rate − produce rate) is the time to drain. 60k messages with workers 500 per second faster than producers drain in 2 minutes.'),
      table(['Need', 'Pick'], [['Jobs done once by any worker', 'Message queue'], ['Several systems react to the same event', 'Log / stream'], ['Replay last week’s events into a new service', 'Log / stream (retention)'], ['Per-key ordering', 'Stream partitioned by that key']]),
    ],
    practise: [
      q(choice('qs-p-1', 'Analytics, search indexing and email all need every "order placed" event. Best fit?', ['One message queue shared by all', 'A log/stream each consumer reads at its own offset', 'Three synchronous calls', 'A cron job'], 1, 'A stream retains events and lets each consumer read independently.', 'streams')),
      q(multi('qs-p-2', 'Which should usually go on a queue rather than block the request?', ['Sending a welcome email', 'Checking the password at login', 'Transcoding an uploaded video', 'Returning search results'], [0, 2], 'Slow side effects are queued; the user needs the login check and the results now.', 'queues')),
    ],
  },
  mistakes: [
    'Assuming exactly-once delivery.',
    'Retrying poison messages forever with no dead-letter queue.',
    'Expecting global ordering from a partitioned stream.',
    'Queuing work whose result the user needs immediately.',
  ],
  interview: [
    { q: 'Queue or stream?', a: 'Queue for jobs one worker should do once; stream when several consumers need the same events, ordering per key matters, or you want replay.' },
    { q: 'How do you get exactly-once?', a: 'You get at-least-once delivery plus idempotent processing: dedupe by message id or use upserts.' },
  ],
  problems: [],
  design: design(
    'After checkout, an online store must send a confirmation email, reserve stock in the warehouse system, update recommendations, and record analytics. The warehouse system is slow and sometimes down for minutes. Design the asynchronous part.',
    [
      'Decided what stays synchronous (saving the order, payment) and what is queued',
      'Published one event consumed by several services (a stream or fan-out)',
      'Made consumers idempotent (dedupe key or upsert)',
      'Retries with backoff and a dead-letter queue for the warehouse',
      'Kept per-order ordering where it matters (partition by order id)',
      'Monitored queue depth or consumer lag with an alert',
    ],
  ),
  assessment: {
    quiz: [
      choice('qs-a-1', 'The main benefit of putting slow work on a queue is…', ['it runs faster', 'the user gets an answer immediately and spikes become a longer queue, not an outage', 'it is cheaper to store', 'it guarantees ordering'], 1, 'Decoupling absorbs bursts and protects the request path.', 'queues'),
      choice('qs-a-2', 'A Kafka-style stream keeps order…', ['globally', 'within a partition', 'never', 'only for small messages'], 1, 'Order is per partition; partition by the key whose order matters.', 'streams'),
      choice('qs-a-3', 'A dead-letter queue holds…', ['delivered messages', 'messages that failed too many times', 'priority messages', 'deleted messages'], 1, 'It stops one bad message from blocking or looping forever.', 'queues'),
      choice('qs-a-4', 'The number of parallel consumers of a stream is capped by…', ['CPU count', 'the number of partitions', 'message size', 'retention time'], 1, 'Each partition is read by one consumer in a group.', 'streams'),
    ],
    problems: [],
  },
  takeaways: [
    'Queue slow side effects; return to the user immediately.',
    'Queues for jobs, streams for events many systems read.',
    'At-least-once delivery: make consumers idempotent; dead-letter the poison.',
  ],
  sources: [ddia('Ch. 11 (stream processing)'), PRIMER],
}

// ---------------------------------------------------------------- reliability

export const rateLimiting: Topic = {
  id: 'rate-limiting',
  title: 'Rate limiting algorithms',
  summary: 'Token bucket, sliding window and friends, and where to put them.',
  tagline: 'Say no early, and politely',
  hook: { big: '429', small: 'Too Many Requests, with a Retry-After header: the polite way to say "slow down".' },
  terms: [
    { term: 'Token bucket', def: 'Tokens refill at rate r up to capacity b; each request spends one.' },
    { term: 'Sliding window', def: 'Count requests in the last N seconds, not per calendar minute.' },
    { term: 'API gateway', def: 'The front door that authenticates, rate-limits and routes requests.' },
  ],
  minutes: 30,
  difficulty: 'medium',
  prerequisites: ['caching'],
  objectives: [
    'Compare token bucket, leaky bucket, fixed and sliding windows',
    'Place a rate limiter and keep counters correct across many gateways',
    'Respond to limited clients properly',
  ],
  concepts: ['rate-limiting'],
  steps: {
    understand: [
      table(['Algorithm', 'How it works', 'Notes'], [
        ['Token bucket', 'Tokens refill at rate r up to capacity b; each request spends one', 'Allows short bursts; the most common choice'],
        ['Leaky bucket', 'Requests drain from a queue at a fixed rate', 'Smooth output, no bursts'],
        ['Fixed window counter', 'Count per calendar minute', 'Simple; allows 2× bursts at window edges'],
        ['Sliding window log', 'Store a timestamp per request', 'Exact, but memory-heavy'],
        ['Sliding window counter', 'Weighted mix of this and the previous window', 'A good approximation with little memory'],
      ]),
    ],
    logic: [
      p('Limit at the API gateway, keyed by user, API key or IP. With many gateway instances, keep counters in Redis and update them atomically (INCR with expiry, or a Lua script). Return 429 with a Retry-After header.'),
      warn('Read-then-write races', 'Two gateways read "99 of 100 used" at the same moment and both allow a request: 101. The check and the increment must be one atomic operation.'),
    ],
    java: [
      table(['Endpoint', 'Key', 'Limit', 'Why'], [
        ['POST /login', 'IP and username', '5 per minute', 'Slows password guessing'],
        ['Public API', 'API key', '100/s burst, 10k/day', 'Fair use per customer tier'],
        ['POST /signup', 'IP', '10 per hour', 'Stops bulk account creation'],
        ['Internal service calls', 'Calling service', 'Concurrency limit', 'Protects a shared dependency'],
      ], 'Different limits for different jobs'),
      key('Fail open or closed?', 'If the limiter’s store is down, failing open keeps the API available; failing closed protects the backend. Decide per endpoint and say why.'),
    ],
    dryrun: [
      trace(['Time (s)', 'Tokens before', 'Request?', 'Tokens after'], [
        ['0', '5 (full, b = 5)', '3 requests', '2'],
        ['1', '2 + 1 refill = 3', '4 requests', '0, the 4th is refused (429)'],
        ['3', '0 + 2 refills = 2', '1 request', '1'],
      ], 'Token bucket, r = 1 token/s, b = 5'),
      q(choice('rl-dry-1', 'Fixed window of 100 per minute. A client sends 100 at 0:59 and 100 at 1:00. What happens?', ['50 are refused', 'All 200 pass: twice the limit in two seconds', 'All are refused', 'The window slides'], 1, 'The edge burst is the known weakness of fixed windows.', 'rate-limiting')),
    ],
    complexity: [
      table(['Algorithm', 'Memory per key', 'Accuracy'], [['Token bucket', '2 numbers (tokens, last refill)', 'Exact for its model'], ['Fixed window', '1 counter', 'Edge bursts'], ['Sliding log', '1 timestamp per request', 'Exact'], ['Sliding counter', '2 counters', 'Close approximation']]),
      p('10M users × ~50 bytes per key is about 500 MB of counters: one Redis node holds it, and keys expire when idle.'),
    ],
    practise: [
      q(choice('rl-p-1', 'You want to allow short bursts but cap the average rate. Pick…', ['Leaky bucket', 'Token bucket', 'Fixed window', 'No limiter'], 1, 'The bucket capacity is the burst; the refill rate is the average.', 'rate-limiting')),
      q(choice('rl-p-2', 'The right response to a limited client is…', ['500 Internal Server Error', '429 Too Many Requests with Retry-After', 'Silently drop it', '200 with an empty body'], 1, 'Clients can back off correctly when told how long to wait.', 'rate-limiting')),
    ],
  },
  mistakes: [
    'Non-atomic check-then-increment across gateways.',
    'Fixed windows where edge bursts matter.',
    'Returning 500 instead of 429 with Retry-After.',
    'One global limit for every endpoint.',
  ],
  interview: [
    { q: 'Where does the rate limiter live?', a: 'At the gateway, before any expensive work, with shared counters in Redis updated atomically; per-service limits protect internal dependencies.' },
    { q: 'Token bucket vs sliding window?', a: 'Token bucket allows controlled bursts with two numbers per key; a sliding window counter gives a smooth per-window limit with little memory.' },
  ],
  problems: [],
  design: design(
    'Add rate limiting to a public API (free tier: 10 requests a second and 1,000 a day; paid tier: 100 a second) and to the login endpoint. The API runs on 30 gateway servers.',
    [
      'Chose an algorithm per limit (token bucket for per-second, a counter for per-day)',
      'Keyed limits by API key, and login by IP plus username',
      'Shared counters with atomic updates across the 30 gateways',
      'Returned 429 with Retry-After and remaining-quota headers',
      'Stored tier rules in config, cached at the gateways',
      'Decided fail-open vs fail-closed for each endpoint',
    ],
  ),
  assessment: {
    quiz: [
      choice('rl-a-1', 'Which algorithm allows bursts at window edges up to 2× the limit?', ['Token bucket', 'Sliding log', 'Fixed window counter', 'Leaky bucket'], 2, 'Two full windows can meet at the boundary.', 'rate-limiting'),
      choice('rl-a-2', 'Why use a Lua script or INCR in Redis?', ['Speed only', 'To make check-and-update atomic across gateways', 'To save memory', 'For persistence'], 1, 'Atomicity prevents races that exceed the limit.', 'rate-limiting'),
      choice('rl-a-3', 'Leaky bucket produces…', ['bursty output', 'a smooth, fixed output rate', 'no limit', 'random output'], 1, 'Requests drain at a constant rate.', 'rate-limiting'),
      choice('rl-a-4', 'The most memory-hungry option is…', ['token bucket', 'fixed window', 'sliding window log', 'sliding window counter'], 2, 'It stores a timestamp for every request.', 'rate-limiting'),
    ],
    problems: [],
  },
  takeaways: [
    'Token bucket is the usual choice: bursts plus an average rate.',
    'Atomic counters in a shared store across gateways.',
    '429 with Retry-After; decide fail-open or fail-closed.',
  ],
  sources: [{ title: 'Google SRE book: Handling Overload', url: 'https://sre.google/sre-book/handling-overload/' }, PRIMER],
}

export const resilience: Topic = {
  id: 'resilience',
  title: 'Failures, retries and observability',
  summary: 'Everything fails. Design so failures stay small and visible.',
  tagline: 'Fail small, fail visibly',
  hook: { big: '53 min', small: 'of downtime a year is all 99.99% allows. 99.9% allows about 8.8 hours.' },
  terms: [
    { term: 'Circuit breaker', def: 'After repeated failures, fail fast for a while instead of piling on.' },
    { term: 'Bulkhead', def: 'Separate resource pools per dependency, so one slow one cannot exhaust all.' },
    { term: 'Jitter', def: 'Randomness added to retry delays so clients do not retry in lockstep.' },
    { term: 'p99 latency', def: 'The latency 99% of requests beat; the slowest 1% are above it.' },
  ],
  minutes: 35,
  difficulty: 'medium',
  prerequisites: ['queues-streams'],
  objectives: [
    'Apply timeouts, retries with backoff, circuit breakers and bulkheads',
    'Degrade gracefully when a non-critical dependency fails',
    'Use metrics, logs and traces, and set availability targets',
  ],
  concepts: ['resilience', 'observability'],
  steps: {
    understand: [
      ul([
        'Timeouts on every network call; a call without a timeout can hang a whole thread pool',
        'Retries with exponential backoff and jitter, and only for idempotent operations',
        'Circuit breaker: after repeated failures, fail fast for a while instead of piling on a struggling service',
        'Bulkheads: separate pools per dependency, so one slow dependency cannot exhaust everything',
        'Graceful degradation: show cached or partial results when a non-critical service is down',
        'Redundancy across availability zones; backups that you have actually tested restoring',
      ], 'Resilience patterns'),
    ],
    logic: [
      table(['Signal', 'Answers'], [
        ['Metrics', 'Is it healthy? Rate, errors and latency (p50, p99) per endpoint'],
        ['Logs', 'What happened in this request? Structured, with a request id'],
        ['Traces', 'Where did the time go across services?'],
      ]),
      p('Availability targets: 99.9% allows about 8.8 hours of downtime a year; 99.99% allows about 53 minutes. Each extra nine costs a lot more, so ask what the product actually needs.'),
    ],
    java: [
      table(['Dependency', 'If it is slow or down', 'Pattern'], [
        ['Payments', 'Checkout cannot finish: show a clear error, let the user retry', 'Timeout, idempotent retry, circuit breaker'],
        ['Inventory', 'Accept the order as "pending", confirm later', 'Queue + retry'],
        ['Recommendations', 'Hide the "you may also like" box', 'Graceful degradation, bulkhead'],
        ['Reviews', 'Show cached reviews', 'Serve stale from cache'],
      ], 'A product page and checkout under failure'),
      warn('Retry storms', 'If every layer retries 3 times, one failure at the bottom of 3 layers becomes 27 calls. Retry at one layer, with backoff and jitter, and give up quickly.'),
    ],
    dryrun: [
      trace(['Calls', 'Breaker state', 'What happens'], [
        ['1–5 fail', 'closed → open', 'Threshold reached'],
        ['next 30 s', 'open', 'Calls fail instantly; the service gets room to recover'],
        ['after 30 s', 'half-open', 'One trial call allowed'],
        ['trial succeeds', 'closed', 'Normal traffic resumes'],
      ], 'A circuit breaker'),
      q(choice('re-dry-2', 'Why add jitter to exponential backoff?', ['To retry faster', 'So thousands of clients do not retry at the same instant', 'To log better', 'It is required by HTTP'], 1, 'Synchronised retries create new spikes; randomness spreads them.', 'resilience')),
    ],
    complexity: [
      table(['Target', 'Downtime a year', 'Downtime a month'], [['99%', '≈ 3.65 days', '≈ 7.3 h'], ['99.9%', '≈ 8.8 h', '≈ 44 min'], ['99.99%', '≈ 53 min', '≈ 4.4 min'], ['99.999%', '≈ 5 min', '≈ 26 s']]),
      p('Dependencies multiply: a service that needs three dependencies, each 99.9% available, is at best about 99.7% available unless it can degrade without them.'),
    ],
    practise: [
      q(choice('re-p-1', 'Recommendations are down. The product page should…', ['return 500', 'render without the recommendations box', 'wait until they return', 'retry forever'], 1, 'Non-critical features degrade; the page still works.', 'resilience')),
      q(choice('re-p-2', 'Which signal answers "where did the 2 seconds go across five services"?', ['Metrics', 'Logs', 'Traces', 'Backups'], 2, 'A distributed trace shows the time spent in each hop.', 'observability')),
    ],
  },
  mistakes: [
    'Network calls without timeouts.',
    'Retrying non-idempotent operations, or retrying at every layer.',
    'Backups that have never been restored.',
    'Watching averages instead of p99 latency.',
  ],
  interview: [
    { q: 'What happens when this service dies?', a: 'Name the effect on users, then the mitigation: redundancy across zones, a circuit breaker for callers, and a degraded mode.' },
    { q: 'How do you know the system is healthy?', a: 'Rate, errors and p99 latency per endpoint on dashboards with alerts; structured logs with request ids; traces across services.' },
  ],
  problems: [],
  design: design(
    'A checkout service calls payments, inventory, a fraud check and recommendations. Payments sometimes take 10 seconds; recommendations fail several times a week. Make checkout resilient and observable.',
    [
      'Timeouts on every call, with values chosen per dependency',
      'Retries only for idempotent calls, with backoff and jitter, at one layer',
      'Circuit breakers on flaky dependencies',
      'Bulkheads so slow payments cannot exhaust threads for other work',
      'Graceful degradation for recommendations (and a decision for fraud checks)',
      'Metrics (rate, errors, p99), structured logs with request ids, and traces',
      'An availability target and what it allows',
    ],
  ),
  assessment: {
    quiz: [
      choice('re-a-1', 'A circuit breaker in the open state…', ['passes all calls', 'fails calls immediately for a while', 'retries harder', 'logs only'], 1, 'It gives a struggling service room to recover.', 'resilience'),
      choice('re-a-2', '99.9% availability allows about how much downtime a year?', ['53 minutes', '8.8 hours', '3.65 days', '5 minutes'], 1, '0.1% of 8,760 hours ≈ 8.8 hours.', 'resilience'),
      choice('re-a-3', 'Retries are safe only for…', ['POST requests', 'idempotent operations', 'slow services', 'reads from caches'], 1, 'Repeating a non-idempotent call can duplicate its effect.', 'resilience'),
      choice('re-a-4', 'Bulkheads protect against…', ['data loss', 'one slow dependency exhausting shared resources', 'bad deploys', 'DNS failures'], 1, 'Separate pools contain the damage.', 'resilience'),
    ],
    problems: [],
  },
  takeaways: [
    'Timeouts everywhere; retry idempotent calls with backoff and jitter.',
    'Circuit breakers, bulkheads and graceful degradation keep failures small.',
    'Metrics, logs and traces; pick the nines the product needs.',
  ],
  sources: [SRE, { title: 'Google SRE book: Addressing Cascading Failures', url: 'https://sre.google/sre-book/addressing-cascading-failures/' }],
}

export const SYSTEMS = { cachingAsync: [caching, queuesStreams], reliability: [rateLimiting, resilience] }
