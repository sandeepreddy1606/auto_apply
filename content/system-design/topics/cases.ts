import type { Topic } from '@/lib/learn/types'

import { choice, ddia, design, key, multi, ol, order, p, PRIMER, q, table, TIH, tip, trace, ul } from '../kit'

// ---------------------------------------------------------------- core services

export const urlShortener: Topic = {
  id: 'url-shortener',
  title: 'Design a URL shortener',
  summary: 'The classic warm-up: ID generation, a read-heavy cache, and redirects.',
  tagline: 'Short code in, long URL out, fast',
  hook: { big: '62⁷', small: '≈ 3.5 trillion codes from 7 base62 characters. Plenty for years.' },
  terms: [
    { term: 'base62', def: 'Digits 0–9, a–z, A–Z: 62 symbols per character.' },
    { term: '301 vs 302', def: '301 is permanent (browsers cache it); 302 is temporary (every click reaches you).' },
  ],
  minutes: 45,
  difficulty: 'medium',
  prerequisites: ['caching', 'databases'],
  objectives: [
    'Size a read-heavy service and design its API',
    'Compare ways of generating short codes',
    'Keep redirects fast and analytics off the hot path',
  ],
  concepts: ['case-study', 'id-generation', 'caching'],
  steps: {
    understand: [
      ul(['Create a short code for a long URL; optional custom alias and expiry', 'Redirect short → long quickly (under ~50 ms)', 'Very read-heavy: about 100 reads per write', 'Scale: 100M new links a month, 10B redirects a month'], 'Requirements'),
      table(['Method', 'Path', 'Body / result'], [['POST', '/v1/urls', '{ long_url, alias?, expires_at? } → { code }'], ['GET', '/{code}', '301/302 redirect to long_url']], 'API'),
    ],
    logic: [
      ol([
        'Load balancer → stateless app servers.',
        'Key-value store: code → (long_url, owner, expires_at). DynamoDB or Cassandra; PostgreSQL also works at this scale.',
        'Redis cache in front for hot codes (cache-aside). Most traffic goes to a small set of links.',
        'Redirect with 302 if you need click analytics (every click reaches you), 301 if you want browsers to cache it.',
        'Click events go to a queue and an analytics store, off the redirect path.',
      ], 'High-level design'),
    ],
    java: [
      table(['Approach', 'Pros', 'Cons'], [
        ['Hash the URL (MD5) and take 7 chars', 'Same URL gives the same code', 'Collisions need checking and retrying'],
        ['Counter + base62', 'No collisions, short codes', 'One counter is a bottleneck and is guessable'],
        ['Pre-allocated ID ranges per server', 'No coordination per request', 'Unused IDs are lost when a server dies (fine)'],
        ['Snowflake-style IDs', 'Distributed, roughly time-ordered', 'Longer codes'],
      ], 'Deep dive: generating codes'),
      key('A good default', 'Each app server takes a range of 1,000 IDs from a counter service (or a database sequence), encodes each in base62, and asks for a new range when it runs out. No per-request coordination, no collisions.'),
    ],
    dryrun: [
      trace(['Step', 'Component', 'Detail'], [
        ['GET /aZ3k9Qx', 'Load balancer', 'Picks an app server'],
        ['Look up code', 'Redis', 'Hit (hot link): long URL returned'],
        ['On a miss', 'Key-value store', 'Read, then fill the cache'],
        ['Respond', 'App server', '302 Location: long URL'],
        ['Record the click', 'Queue → analytics', 'Async; the redirect does not wait'],
      ], 'One redirect'),
      q(choice('us-dry-1', 'You need per-click analytics. Which redirect status?', ['301', '302', '404', '200'], 1, 'Browsers cache 301s and stop asking you; 302 sends every click through your servers.', 'case-study')),
    ],
    complexity: [
      ul(['Writes: 100M ÷ (30 × 10⁵ s) ≈ 40 per second', 'Reads: ≈ 4k per second average, 10k+ at peak', 'Storage: 100M × 12 months × 5 years × ~500 bytes ≈ 3 TB', 'Codes: base62 with 7 characters gives 62⁷ ≈ 3.5 trillion, plenty'], 'Estimates'),
      p('Conclusion: writes are tiny, reads are the load. A cache with a high hit rate does most of the work, and the store can be modest.'),
    ],
    practise: [
      q(choice('us-p-1', 'Why move click analytics onto a queue?', ['To make redirects slower', 'So the redirect does not wait on analytics writes', 'Queues are cheaper than databases', 'To dedupe clicks'], 1, 'The hot path stays fast; analytics catches up asynchronously.', 'case-study')),
      q(choice('us-p-2', 'A single global counter for IDs is a problem because…', ['it collides', 'it is a bottleneck and makes codes guessable', 'base62 cannot encode it', 'it uses too much storage'], 1, 'Every write would hit one place, and sequential codes can be enumerated.', 'id-generation')),
    ],
  },
  mistakes: [
    'Skipping the read/write ratio, so caching is never motivated.',
    'Hashing URLs without handling collisions.',
    'Writing analytics synchronously on the redirect path.',
    'Ignoring abuse: malicious URLs and spam creation.',
  ],
  interview: [
    { q: 'How do you generate codes without collisions at scale?', a: 'Pre-allocated ID ranges per server, encoded in base62: no coordination per request, unique by construction.' },
    { q: 'How do you handle expiry?', a: 'Store expires_at, check it on read (return 404 or 410), and delete expired rows in a background job.' },
  ],
  problems: [],
  design: design(
    'Design it yourself in 35 minutes, out loud or on paper, then compare with the checklist. Extend it: how would you add per-link click analytics by country and day?',
    [
      'Clarified read/write ratio, scale, custom aliases and expiry',
      'Estimated QPS and storage, and concluded the system is read-heavy',
      'Defined POST and GET endpoints and the redirect status code with a reason',
      'Chose a code-generation scheme and explained collisions or coordination',
      'Put a cache in front of the store and named the hit-rate assumption',
      'Moved analytics off the hot path with a queue',
      'Covered expiry cleanup, abuse (rate limits, malicious URLs) and failure of the cache',
    ],
    ['Analytics by country and day: aggregate click events from the queue into counters keyed by (code, day, country).'],
  ),
  assessment: {
    quiz: [
      choice('us-a-1', '7 base62 characters give about how many codes?', ['3.5 million', '3.5 billion', '3.5 trillion', '62 million'], 2, '62⁷ ≈ 3.5 × 10¹².', 'id-generation'),
      choice('us-a-2', 'The main load on a URL shortener is…', ['writes', 'redirect reads', 'analytics queries', 'deletes'], 1, 'About 100 reads per write.', 'case-study'),
      choice('us-a-3', 'Custom aliases need…', ['nothing special', 'a uniqueness check on the alias', 'a separate database', 'base64'], 1, 'Two users cannot claim the same alias.', 'case-study'),
      choice('us-a-4', 'If the cache cluster fails, the risk is…', ['lost links', 'every read hits the store, which may overload', 'wrong redirects', 'nothing'], 1, 'The store must survive (or be protected from) the full read load.', 'caching'),
    ],
    problems: [],
  },
  takeaways: [
    'Read-heavy: cache the hot codes; the store can be simple.',
    'ID ranges per server + base62 avoid collisions and coordination.',
    '302 for analytics; analytics goes through a queue.',
  ],
  sources: [PRIMER, TIH],
}

export const rateLimiter: Topic = {
  id: 'rate-limiter',
  title: 'Design a distributed rate limiter',
  summary: 'A shared service that many gateways consult in about a millisecond.',
  tagline: 'One limit, many gateways',
  hook: { big: '1–2 ms', small: 'is the whole latency budget for checking a limit on every request.' },
  terms: [
    { term: 'Fail open', def: 'If the limiter is down, allow requests.' },
    { term: 'Fail closed', def: 'If the limiter is down, refuse requests.' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['rate-limiting'],
  objectives: [
    'Design a rate limiter shared by many gateways',
    'Keep counters atomic and fast',
    'Choose between exact and approximate limiting and between failing open and closed',
  ],
  concepts: ['case-study', 'rate-limiting'],
  steps: {
    understand: [
      ul(['Limit requests per user / API key / IP with configurable rules', 'Adds under ~1–2 ms of latency', 'Works across many gateway instances', 'If the limiter fails, the API keeps working (fail open)'], 'Requirements'),
    ],
    logic: [
      ol([
        'Rules (for example "free tier: 100 requests a minute") are stored in a config service and cached in each gateway.',
        'On each request, the gateway runs a token-bucket check in Redis, keyed by rule and client: a Lua script reads tokens and last refill time, refills, spends one, and writes back atomically.',
        'Allowed → forward. Denied → 429 with Retry-After and X-RateLimit-Remaining headers.',
        'Shard Redis by key; replicate for failover.',
      ], 'High-level design'),
    ],
    java: [
      key('Trade-offs to raise', 'Atomic Redis scripts are exact but add a network hop. A local in-memory bucket per gateway, synced periodically, is faster but approximate. Failing open protects availability; failing closed protects the backend. Pick based on what you are protecting.'),
      table(['Option', 'Latency', 'Accuracy', 'Store load'], [['Redis check per request', '+~1 ms', 'Exact', 'One op per request'], ['Local bucket, synced every 100 ms', '~0', 'Approximate', 'Low'], ['Local only', '~0', 'Limit × number of gateways', 'None']]),
    ],
    dryrun: [
      trace(['Step', 'Where', 'Detail'], [
        ['Request with key K', 'Gateway', 'Finds rule "free: 10/s" in its cached config'],
        ['Check', 'Redis shard for K', 'Script: refill tokens, spend one, return remaining'],
        ['Allowed', 'Gateway', 'Forward; add X-RateLimit-Remaining'],
        ['Denied', 'Gateway', '429 + Retry-After'],
        ['Redis unreachable', 'Gateway', 'Fail open (allow) and alert'],
      ], 'One limited request'),
      q(choice('dl-dry-1', 'Each of 50 gateways enforces "10 per second" locally with no sharing. A client spread across gateways can send up to…', ['10/s', '50/s', '500/s', '0'], 2, 'Each gateway allows 10: 50 × 10 = 500.', 'rate-limiting')),
    ],
    complexity: [
      p('Memory: 10M users × 2 limits × ~50 bytes ≈ 1 GB of counters, spread across a few Redis shards. Throughput: every API request is one Redis operation, so 200k requests per second needs a few shards (about 100k ops each).'),
    ],
    practise: [
      q(choice('dl-p-1', 'Per-second and per-day limits on the same key are best handled as…', ['one counter', 'two separate buckets or counters checked together', 'only the daily one', 'client-side'], 1, 'Each limit has its own window; a request must pass both.', 'rate-limiting')),
      q(choice('dl-p-2', 'For a payments API protecting a fragile bank connection, if the limiter fails you should…', ['fail open', 'fail closed', 'ignore it', 'double the limit'], 1, 'Here protecting the backend matters more than availability.', 'rate-limiting')),
    ],
  },
  mistakes: [
    'Non-atomic read-modify-write across gateways.',
    'Local-only limits that multiply by the number of gateways.',
    'No decision on failing open or closed.',
    'Forgetting rule configuration and per-tier limits.',
  ],
  interview: [
    { q: 'How do you keep it fast?', a: 'One atomic Redis round trip (~1 ms) per request, rules cached in the gateway; or local approximate buckets synced periodically if even that is too slow.' },
    { q: 'What about hot keys?', a: 'A single very busy key lands on one shard: give it a local pre-check or split its bucket across sub-keys.' },
  ],
  problems: [],
  design: design(
    'Design a rate limiter for a public API with 50 gateway servers and 10M users. Support per-second and per-day limits on the same key.',
    [
      'Chose an algorithm (token bucket or sliding window counter) and explained why',
      'Made the counter update atomic across gateways',
      'Handled multiple limits per key and rule configuration',
      'Defined the client response (429, headers)',
      'Decided between failing open and failing closed',
      'Considered hot keys and Redis memory per key',
    ],
  ),
  assessment: {
    quiz: [
      choice('dl-a-1', 'Why run the token-bucket update as a Lua script in Redis?', ['It is faster to write', 'The read, refill, spend and write happen atomically', 'Lua is required', 'To persist to disk'], 1, 'Atomicity prevents races between gateways.', 'rate-limiting'),
      choice('dl-a-2', 'Rules like "free tier: 100 per minute" should live…', ['hard-coded in every gateway', 'in a config service, cached by gateways', 'in the client', 'in Redis only, read every request'], 1, 'Changeable without deploys, cheap to read.', 'case-study'),
      choice('dl-a-3', 'Local per-gateway buckets synced periodically are…', ['exact', 'faster but approximate', 'slower and exact', 'impossible'], 1, 'They avoid a network hop at the cost of precision.', 'rate-limiting'),
      choice('dl-a-4', 'The response header that tells clients when to try again is…', ['Location', 'Retry-After', 'ETag', 'Cache-Control'], 1, 'Retry-After gives the wait in seconds or a date.', 'rate-limiting'),
    ],
    problems: [],
  },
  takeaways: [
    'Atomic shared counters (Redis + script), rules cached in gateways.',
    'Exact vs approximate is a latency trade-off.',
    'Decide fail-open vs fail-closed by what you protect.',
  ],
  sources: [{ title: 'Google SRE book: Handling Overload', url: 'https://sre.google/sre-book/handling-overload/' }, PRIMER],
}

export const notifications: Topic = {
  id: 'notifications',
  title: 'Design a notification system',
  summary: 'Fan out push, SMS and email reliably, with preferences and retries.',
  tagline: 'Right message, right channel, once',
  hook: { big: '1', small: 'queue per channel, so a slow SMS provider never delays a push notification.' },
  terms: [
    { term: 'APNs / FCM', def: 'Apple’s and Google’s push notification services.' },
    { term: 'Quiet hours', def: 'Times a user does not want to be notified.' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['queues-streams'],
  objectives: [
    'Design a multi-channel notification pipeline',
    'Respect preferences, quiet hours and per-user throttles',
    'Deliver at least once without duplicate sends',
  ],
  concepts: ['case-study', 'queues'],
  steps: {
    understand: [
      ul(['Send push, SMS and email triggered by other services', 'Respect user preferences and quiet hours', 'At-least-once delivery without spamming duplicates', 'Scale: 10M notifications a day, bursts during campaigns'], 'Requirements'),
    ],
    logic: [
      ol([
        'Notification service API: { user_id, type, template, data, idempotency_key }.',
        'It checks preferences and rate limits, renders the template, and writes a record (status: queued).',
        'One queue per channel (push, SMS, email), so a slow SMS provider cannot delay push.',
        'Channel workers call providers (APNs, FCM, an SMS gateway, an email service) with retries and backoff; failures go to a dead-letter queue.',
        'Provider callbacks update the record (delivered, opened, bounced).',
      ], 'High-level design'),
    ],
    java: [
      tip('No duplicates, no floods', 'Deduplicate with the idempotency key before enqueueing, so a retrying caller does not send twice. Throttle per user so one bug cannot send someone 500 texts.'),
      table(['Traffic', 'Priority', 'Channel'], [['OTP / login code', 'Urgent', 'SMS, seconds matter'], ['Order on its way', 'High', 'Push, SMS fallback'], ['Weekly digest', 'Low', 'Email, can wait hours']], 'Priorities'),
    ],
    dryrun: [
      trace(['Step', 'Component', 'Detail'], [
        ['Order service calls notify', 'Notification API', 'idempotency_key = order-881-shipped'],
        ['Seen before?', 'Dedupe store', 'No: continue'],
        ['Preferences + quiet hours', 'Preference service', 'Push allowed now'],
        ['Enqueue', 'Push queue', 'Record status = queued'],
        ['Send', 'Push worker → FCM', 'Retry with backoff on errors'],
        ['Callback', 'Provider → API', 'Status = delivered'],
      ], 'One notification'),
      q(choice('nt-dry-1', 'The order service times out and retries the same notify call. What prevents a second push?', ['Nothing', 'The idempotency key is checked before enqueueing', 'The push provider dedupes', 'Quiet hours'], 1, 'Dedupe at the entrance, keyed by the caller’s idempotency key.', 'queues')),
    ],
    complexity: [
      p('10M a day is about 100 per second on average; a campaign can send 1M in minutes (thousands per second). Queues absorb the burst; workers scale with queue depth; provider rate limits cap the send rate per channel.'),
    ],
    practise: [
      q(choice('nt-p-1', 'Why one queue per channel?', ['Fewer queues to run', 'A slow or failing provider cannot hold up the others', 'Ordering', 'Cost'], 1, 'Isolation: SMS delays do not delay push or email.', 'queues')),
      q(multi('nt-p-2', 'Which checks happen before a notification is queued?', ['User preferences and opt-outs', 'Quiet hours', 'Per-user throttling', 'Template rendering'], [0, 1, 2, 3], 'All four happen up front, so workers only send.', 'case-study')),
    ],
  },
  mistakes: [
    'One shared queue for every channel and priority.',
    'No deduplication, so retries send twice.',
    'Ignoring preferences, opt-outs and quiet hours.',
    'No per-user throttle against bugs.',
  ],
  interview: [
    { q: 'How do you guarantee delivery?', a: 'At-least-once with retries and a dead-letter queue, provider callbacks for status, and dedupe so retries do not spam.' },
    { q: 'How do you keep urgent messages fast during a campaign?', a: 'Separate priority queues and workers; bulk traffic cannot starve urgent traffic.' },
  ],
  problems: [],
  design: design(
    'Design notifications for a food delivery app: order updates (urgent, push then SMS fallback) and weekly promotions (email, low priority).',
    [
      'Separated urgent and bulk traffic (priority queues)',
      'Per-channel queues and workers with retries and a dead-letter queue',
      'Preferences, opt-outs and quiet hours checked before sending',
      'Idempotency and per-user throttling',
      'Fallback from push to SMS when push is not delivered in time',
      'Tracked delivery status and metrics per provider',
    ],
  ),
  assessment: {
    quiz: [
      choice('nt-a-1', 'An OTP code and a weekly digest should…', ['share one queue', 'go through separate priority paths', 'both be emails', 'both be delayed'], 1, 'Urgent messages must not wait behind bulk ones.', 'case-study'),
      choice('nt-a-2', 'Provider callbacks are used to…', ['send the message', 'update delivery status (delivered, bounced)', 'render templates', 'check preferences'], 1, 'They close the loop on what actually happened.', 'case-study'),
      choice('nt-a-3', 'Per-user throttling protects against…', ['slow providers', 'a bug sending one user hundreds of messages', 'duplicate keys', 'quiet hours'], 1, 'A cap per user limits the damage of any bug.', 'case-study'),
      choice('nt-a-4', 'Messages that fail repeatedly should go to…', ['the same queue forever', 'a dead-letter queue', '/dev/null', 'the user’s inbox'], 1, 'Inspect and replay later, without blocking others.', 'queues'),
    ],
    problems: [],
  },
  takeaways: [
    'Check preferences and dedupe at the entrance; queue per channel and priority.',
    'Retries with backoff, dead-letter queue, provider callbacks.',
    'Throttle per user; fall back across channels for urgent messages.',
  ],
  sources: [PRIMER, TIH],
}

// ---------------------------------------------------------------- social and real-time

export const newsFeed: Topic = {
  id: 'news-feed',
  title: 'Design a news feed',
  summary: 'Fan-out on write vs on read, and what to do about celebrities.',
  tagline: 'Push for most, pull for celebrities',
  hook: { big: 'Millions', small: 'of followers on one account make fan-out on write explode. The hybrid answer handles them.' },
  terms: [
    { term: 'Fan-out on write', def: 'When someone posts, copy the post id into every follower’s feed.' },
    { term: 'Fan-out on read', def: 'When someone opens the feed, fetch and merge posts from everyone they follow.' },
    { term: 'Hydration', def: 'Turning a list of post ids into full posts from a cache or store.' },
  ],
  minutes: 50,
  difficulty: 'hard',
  prerequisites: ['caching', 'queues-streams', 'replication-sharding'],
  objectives: [
    'Compare fan-out on write and on read',
    'Handle celebrity accounts with a hybrid',
    'Design feed storage, hydration, ranking and pagination',
  ],
  concepts: ['case-study', 'fan-out'],
  steps: {
    understand: [
      ul(['Users follow others and see a feed of their posts, newest or ranked first', 'Feed loads in under ~200 ms', 'Scale: 300M daily users, 10 feed loads each a day; average 200 followers, some with millions'], 'Requirements'),
      table(['', 'Fan-out on write (push)', 'Fan-out on read (pull)'], [
        ['How', 'On post, append post id to every follower’s feed cache', 'On load, fetch recent posts from everyone you follow and merge'],
        ['Reads', 'Very fast: one cache read', 'Slow: many reads and a merge'],
        ['Writes', 'Expensive for accounts with millions of followers', 'Cheap'],
      ]),
    ],
    logic: [
      key('The hybrid answer', 'Push for normal users; for celebrity accounts, skip the fan-out and pull their recent posts at read time, then merge. Interviewers almost always ask about this.'),
      ol([
        'Post service writes the post (sharded by post id) and media to object storage behind a CDN.',
        'It publishes "post created" to a stream; fan-out workers read the follower list and push the post id to each follower’s feed list in Redis (capped at ~500 ids).',
        'Feed service reads the id list, hydrates posts from a post cache, merges celebrity posts, ranks, and paginates with a cursor.',
        'Social graph (follows) stored in a sharded store keyed by user.',
      ], 'High-level design'),
    ],
    java: [
      table(['Stage', 'What it does', 'Budget'], [['Candidates', 'Feed ids from cache + recent celebrity posts', '~20 ms'], ['Hydrate', 'Batch-fetch posts and authors from caches', '~30 ms'], ['Rank', 'Score by recency, affinity, engagement', '~50 ms'], ['Return', 'First page + cursor', '–']], 'Ranked feed within 200 ms'),
      tip('Deletes and unfollows', 'Feed lists hold ids, so a deleted post is filtered out at hydration. On unfollow, filter at read time, and clean the list lazily.'),
    ],
    dryrun: [
      trace(['Event', 'Normal author (200 followers)', 'Celebrity (10M followers)'], [
        ['Posts', 'Fan-out: 200 list appends', 'No fan-out'],
        ['Follower opens feed', 'Read own list', 'Read own list + pull the celebrity’s recent posts'],
        ['Merge, rank', 'Done', 'Merged in the feed service'],
      ], 'The hybrid in action'),
      q(choice('nf-dry-1', 'An account with 50M followers posts. With pure fan-out on write…', ['one write', '50M feed-list writes for one post', 'nothing changes', 'reads slow down'], 1, 'That is why celebrities are pulled at read time.', 'fan-out')),
    ],
    complexity: [
      p('Feed reads: 300M × 10 ÷ 10⁵ ≈ 30k per second (peak ~100k), served from Redis feed lists. Feed cache: 300M users × 500 ids × 8 bytes ≈ 1.2 TB across a Redis cluster. Fan-out writes: posts per second × average followers.'),
    ],
    practise: [
      q(choice('nf-p-1', 'Why store post ids, not whole posts, in each feed list?', ['Ids are prettier', 'Small lists, and edits or deletes apply everywhere at hydration', 'Redis cannot store text', 'Ranking needs ids'], 1, 'Copies of whole posts would be huge and go stale.', 'fan-out')),
      q(choice('nf-p-2', 'Which pagination suits an infinite feed?', ['Page numbers', 'A cursor (last seen id or score)', 'Offsets', 'None'], 1, 'Cursors stay stable as new posts arrive.', 'case-study')),
    ],
  },
  mistakes: [
    'Pure fan-out on write with celebrity accounts.',
    'Storing full posts in every feed list.',
    'Ranking with heavy models on the read path, past the latency budget.',
    'Offset pagination on a live feed.',
  ],
  interview: [
    { q: 'Push or pull?', a: 'Hybrid: push for most authors, pull for accounts above a follower threshold, merged at read time.' },
    { q: 'How do you rank within 200 ms?', a: 'Cheap candidate generation from the feed cache, batch hydration from caches, then a lightweight scoring model; heavy features precomputed offline.' },
  ],
  problems: [],
  design: design(
    'Design the home feed for a photo-sharing app with 500M users. The product team wants ranked (not purely chronological) feeds.',
    [
      'Estimated feed reads per second and post writes per second',
      'Chose push, pull or hybrid and handled celebrity accounts',
      'Feed cache structure and its size limit per user',
      'Post hydration and caching; media through a CDN',
      'Ranking step: candidate generation then scoring, within the latency budget',
      'Cursor pagination, plus deleted or edited posts and unfollows',
    ],
  ),
  assessment: {
    quiz: [
      choice('nf-a-1', 'Fan-out on read is cheap for…', ['readers', 'writers', 'both', 'neither'], 1, 'Posting costs nothing extra; reading does the merging.', 'fan-out'),
      choice('nf-a-2', 'The hybrid feed treats celebrities by…', ['fanning out faster', 'pulling their posts at read time', 'banning them', 'sharding by celebrity'], 1, 'It avoids millions of writes per post.', 'fan-out'),
      choice('nf-a-3', 'Feed lists are usually capped at a few hundred ids because…', ['Redis limits', 'users rarely scroll further and memory is finite', 'ranking needs it', 'ids expire'], 1, 'Older items can be rebuilt on demand.', 'case-study'),
      choice('nf-a-4', 'Turning ids into full posts is called…', ['fan-out', 'hydration', 'sharding', 'ranking'], 1, 'Hydration batch-fetches posts from a cache.', 'case-study'),
    ],
    problems: [],
  },
  takeaways: [
    'Hybrid fan-out: push for most, pull for celebrities.',
    'Feed lists of ids in Redis; hydrate from a post cache.',
    'Rank within budget; paginate with cursors.',
  ],
  sources: [PRIMER, ddia('Ch. 1 (the Twitter home-timeline example)')],
}

export const chat: Topic = {
  id: 'chat',
  title: 'Design a chat service',
  summary: 'Persistent connections, message ordering, delivery receipts and presence.',
  tagline: 'Real-time, ordered, never lost',
  hook: { big: '5B', small: 'messages a day at 100M users × 50 each: about 50k per second.' },
  terms: [
    { term: 'Gateway', def: 'A server holding clients’ WebSocket connections.' },
    { term: 'Sequence number', def: 'A per-conversation counter assigned by the server to order messages.' },
    { term: 'Presence', def: 'Whether a user is online now.' },
  ],
  minutes: 50,
  difficulty: 'hard',
  prerequisites: ['networking-apis', 'replication-sharding'],
  objectives: [
    'Route messages over WebSockets to the right gateway',
    'Order messages and make sends idempotent',
    'Handle offline delivery, multi-device sync and presence',
  ],
  concepts: ['case-study', 'real-time'],
  steps: {
    understand: [
      ul(['One-to-one and group chats (up to ~500 members)', 'Real-time delivery when online; stored and delivered later when offline', 'Sent, delivered and read receipts; online presence', 'Scale: 100M daily users, 50 messages each a day'], 'Requirements'),
    ],
    logic: [
      ol([
        'Clients hold a WebSocket to a gateway server. A session store in Redis maps user → gateway.',
        'Sending: gateway → chat service, which assigns a per-conversation sequence number, writes the message to a store keyed by (conversation_id, seq), then routes it to recipients’ gateways.',
        'Offline recipients get a push notification; on reconnect, the client asks for messages after its last seen seq.',
        'Message store: a wide-column database (Cassandra-style) partitioned by conversation_id, good for heavy appends and "latest N" reads.',
        'Groups: fan out to members’ gateways; for large groups, fan out through a queue.',
      ], 'High-level design'),
    ],
    java: [
      key('Ordering and duplicates', 'Order by a server-assigned sequence per conversation, not by client clocks. Clients attach a client message id, so a retried send is stored once.'),
      p('Presence: gateways send heartbeats; mark users offline after a missed timeout. Publish presence changes only to contacts who are online, and batch them. Presence is the most expensive part of chat at scale.'),
    ],
    dryrun: [
      trace(['Step', 'Component', 'Detail'], [
        ['Asha sends "hi" (client id c-77)', 'Gateway 3', 'Over her WebSocket'],
        ['Assign seq 1042', 'Chat service', 'Dedupe on c-77 first'],
        ['Store', 'Message store', 'Key (conv 9, seq 1042)'],
        ['Find Ravi', 'Session store', 'Ravi → gateway 8'],
        ['Deliver', 'Gateway 8', 'Ravi’s phone gets it; acks "delivered"'],
        ['Ravi’s laptop reconnects', 'Chat service', '"Messages after seq 1037" → syncs'],
      ], 'One message'),
      q(choice('ch-dry-1', 'Why not order messages by the sender’s phone clock?', ['Phones have no clocks', 'Clocks differ and drift, so order would be wrong across devices', 'It is slower', 'Privacy'], 1, 'A server-assigned per-conversation sequence is the single source of order.', 'real-time')),
    ],
    complexity: [
      p('Messages: 100M × 50 = 5B a day ≈ 50k per second (peak ~150k). Storage: 5B × ~200 bytes ≈ 1 TB a day. Connections: tens of millions concurrent, at ~50k–100k per gateway that is hundreds of gateways.'),
    ],
    practise: [
      q(choice('ch-p-1', 'How does a device that was offline catch up?', ['It cannot', 'It asks for messages after its last seen sequence number', 'The server resends everything', 'Via email'], 1, 'The cursor makes sync exact and cheap.', 'real-time')),
      q(choice('ch-p-2', 'Which partition key fits the message store?', ['message_id', 'conversation_id', 'sender_id', 'timestamp'], 1, 'Loading a conversation then reads one partition, in order.', 'case-study')),
    ],
  },
  mistakes: [
    'Ordering by client timestamps.',
    'No client message id, so retries duplicate messages.',
    'Broadcasting every presence change to every contact.',
    'Forgetting multi-device sync.',
  ],
  interview: [
    { q: 'How do you route a message to the recipient?', a: 'A session store maps user → gateway; the chat service looks it up and forwards; if offline, store and send a push.' },
    { q: 'How do read receipts work?', a: 'The client sends "read up to seq N" for a conversation; store the latest per user and forward it to the other members.' },
  ],
  problems: [],
  design: design(
    'Design a chat app with one-to-one and group chats, read receipts, and message history synced across a phone and a laptop.',
    [
      'Chose WebSockets and explained routing to the right gateway',
      'Message ordering per conversation and idempotent sends',
      'Storage schema and partition key for history',
      'Offline delivery and multi-device sync with a last-seen cursor',
      'Group fan-out strategy and limits',
      'Presence design and its cost; end-to-end encryption as a mention',
    ],
  ),
  assessment: {
    quiz: [
      choice('ch-a-1', 'The session store maps…', ['messages to users', 'users to the gateway holding their connection', 'groups to members', 'devices to keys'], 1, 'It is how the chat service finds where to deliver.', 'real-time'),
      choice('ch-a-2', 'Why is presence expensive at scale?', ['It needs big disks', 'Every status change could fan out to many contacts', 'It requires SQL', 'It cannot be cached'], 1, 'Batch and send only to online contacts.', 'real-time'),
      choice('ch-a-3', 'A retried send is stored once thanks to…', ['TCP', 'a client message id the server dedupes on', 'Redis TTL', 'read receipts'], 1, 'Idempotent sends need a client-generated id.', 'case-study'),
      choice('ch-a-4', 'A wide-column store suits chat history because…', ['it supports joins', 'it handles heavy appends and "latest N per key" reads', 'it is relational', 'it is in memory'], 1, 'Partition by conversation, cluster by sequence.', 'case-study'),
    ],
    problems: [],
  },
  takeaways: [
    'WebSockets to gateways; a session store routes messages.',
    'Server sequence per conversation; client ids make sends idempotent.',
    'Sync by last-seen cursor; presence is the costly part.',
  ],
  sources: [PRIMER, TIH],
}

export const typeahead: Topic = {
  id: 'typeahead',
  title: 'Design search autocomplete',
  summary: 'Top suggestions for a prefix in under ~100 ms, updated from query logs.',
  tagline: 'Precompute, then just look it up',
  hook: { big: 'O(prefix)', small: 'per lookup when every trie node already stores its top suggestions.' },
  terms: [
    { term: 'Trie', def: 'A tree keyed by characters; each path from the root spells a prefix.' },
    { term: 'Top-k', def: 'The k most popular completions, stored at each node.' },
    { term: 'Debounce', def: 'Wait until typing pauses briefly before sending a request.' },
  ],
  minutes: 40,
  difficulty: 'medium',
  prerequisites: ['caching'],
  objectives: [
    'Separate the offline build from online serving',
    'Serve top-k suggestions from a trie with precomputed results',
    'Scale, refresh and filter suggestions',
  ],
  concepts: ['case-study', 'tries'],
  steps: {
    understand: [
      ul(['Return the top 5–10 completions for each keystroke', 'Ranked by popularity, refreshed hourly or daily', 'p99 under ~100 ms; huge read volume'], 'Requirements'),
    ],
    logic: [
      ol([
        'Offline: aggregate query logs (a batch job) into counts per query, then build a trie where each node stores its top-k completions, precomputed.',
        'Serve: suggestion servers keep the trie in memory; a lookup walks the prefix and returns the stored top-k, which is O(prefix length).',
        'Shard by prefix ranges if it does not fit on one machine; replicate for read volume.',
        'Clients debounce keystrokes and cache recent prefixes; a CDN can cache very common prefixes.',
        'Swap in a newly built trie periodically, without downtime.',
      ], 'High-level design'),
    ],
    java: [
      tip('Extensions to mention', 'Mention filtering (offensive terms), personalisation (blend in the user’s own history), and fast updates for trending queries through a separate small real-time layer.'),
      table(['Prefix typed', 'Node holds (top 3)'], [['"i"', 'iphone, ipad, instagram'], ['"ip"', 'iphone, ipad, ip address'], ['"iph"', 'iphone, iphone case, iphone 15']], 'Precomputed top-k per node'),
    ],
    dryrun: [
      trace(['Keystroke', 'Client', 'Server'], [
        ['"i"', 'Debounce 100 ms…', '–'],
        ['"ip"', 'Typing paused: request "ip"', 'Walk i → p, return stored top-k'],
        ['"iph"', 'Request "iph"', 'Walk one more node'],
        ['Backspace to "ip"', 'Served from client cache', '–'],
      ], 'One search box session'),
      q(choice('ta-dry-1', 'Why store top-k at every node instead of searching the subtree on each request?', ['It saves memory', 'Lookups become O(prefix length) instead of scanning many completions', 'Tries require it', 'For personalisation'], 1, 'Precomputing moves the work offline.', 'tries')),
    ],
    complexity: [
      p('20k requests per second at peak is modest for in-memory lookups, but replicate anyway for availability. Memory: 10M distinct queries × ~20 characters, plus top-10 lists per node, is in the tens of GB: shard by prefix range or keep only queries above a popularity threshold.'),
    ],
    practise: [
      q(choice('ta-p-1', 'How do trending queries show up before the next daily rebuild?', ['They cannot', 'A small real-time layer of recent counts is merged in', 'Rebuild every second', 'Users add them'], 1, 'A fast side layer complements the batch trie.', 'case-study')),
      q(choice('ta-p-2', 'Client debouncing mainly…', ['improves ranking', 'cuts requests by skipping intermediate keystrokes', 'adds security', 'personalises'], 1, 'Fewer requests for the same user intent.', 'case-study')),
    ],
  },
  mistakes: [
    'Computing top-k at request time.',
    'Rebuilding the serving trie in place, causing downtime.',
    'No debounce or client cache.',
    'No filtering of offensive suggestions.',
  ],
  interview: [
    { q: 'How do you update suggestions?', a: 'Batch-aggregate logs and rebuild the trie periodically, swap it in atomically, and merge a small real-time layer for trends.' },
    { q: 'What if the trie does not fit in memory?', a: 'Shard by prefix range (with care for skewed prefixes), and prune rare queries.' },
  ],
  problems: [],
  design: design(
    'Design autocomplete for an e-commerce search box serving 20k requests per second at peak.',
    [
      'Separated the offline build from online serving',
      'Trie with precomputed top-k per node, and its memory estimate',
      'Sharding and replication plan',
      'Client debounce and caching',
      'Refresh cadence and how trending queries appear sooner',
      'Filtering and personalisation as extensions',
    ],
  ),
  assessment: {
    quiz: [
      choice('ta-a-1', 'A lookup in a trie with stored top-k costs…', ['O(number of queries)', 'O(prefix length)', 'O(log n)', 'O(k²)'], 1, 'Walk the prefix, read the stored list.', 'tries'),
      choice('ta-a-2', 'The trie is built from…', ['the product catalogue only', 'aggregated query logs', 'user profiles', 'random words'], 1, 'Popularity comes from what people actually search.', 'case-study'),
      choice('ta-a-3', 'A new trie goes live by…', ['editing the old one in place', 'building it offline and swapping it in atomically', 'restarting all servers at once', 'copying row by row'], 1, 'No downtime and no half-built state.', 'case-study'),
      choice('ta-a-4', 'Which prefixes might a CDN cache?', ['None', 'Very common short prefixes', 'Personalised ones', 'Every prefix'], 1, 'Popular, non-personalised results are shared by everyone.', 'caching'),
    ],
    problems: [],
  },
  takeaways: [
    'Build offline from logs; serve from memory.',
    'Top-k per trie node: O(prefix) lookups.',
    'Debounce, cache, swap atomically, merge trends.',
  ],
  sources: [PRIMER, TIH],
}

// ---------------------------------------------------------------- location and media

export const rideMatching: Topic = {
  id: 'ride-matching',
  title: 'Design ride matching (nearby drivers)',
  summary: 'Frequent location updates, geospatial indexing, and matching without double-booking.',
  tagline: 'Where is everyone, right now?',
  hook: { big: '250k', small: 'location updates a second from 1M drivers reporting every 4 seconds.' },
  terms: [
    { term: 'Geohash', def: 'Encodes latitude/longitude as a string; nearby places share a prefix.' },
    { term: 'Quadtree', def: 'Splits dense areas into smaller cells; adapts to density.' },
    { term: 'Conditional update', def: 'Change a value only if it still has the expected old value.' },
  ],
  minutes: 45,
  difficulty: 'hard',
  prerequisites: ['caching', 'consistency'],
  objectives: [
    'Store high-frequency, short-lived location data in memory',
    'Find nearby drivers with a geospatial index',
    'Assign one driver to one ride atomically',
  ],
  concepts: ['case-study', 'geospatial'],
  steps: {
    understand: [
      ul(['Drivers send their location every ~4 seconds', 'Riders see nearby drivers and request a ride; one driver gets one ride', 'Scale: 1M active drivers → ~250k location updates per second'], 'Requirements'),
      table(['Geo index', 'How it works'], [
        ['Geohash', 'Encodes lat/long into a string; nearby places share a prefix. Search a cell and its 8 neighbours.'],
        ['Quadtree', 'Splits dense areas into smaller cells; adapts to density'],
        ['H3 / S2 cells', 'Hierarchical cell systems used in production; even cell sizes'],
      ]),
    ],
    logic: [
      ol([
        'Location updates go to a location service that keeps only the latest position per driver in memory (Redis with geo commands, or sharded by cell). They are too frequent and too short-lived for a regular database.',
        'Rider request → matching service finds available drivers in nearby cells, ranks them by ETA, and offers the ride to one driver at a time.',
        'Lock the driver (a conditional update: set status to busy only if it is available) so two riders cannot get the same driver.',
        'Trip state lives in a durable database; location history goes to a stream for analytics.',
      ], 'High-level design'),
    ],
    java: [
      key('Hot ephemeral vs durable', 'Driver positions are overwritten every few seconds and are worthless a minute later: keep them in memory. Trips involve money and disputes: keep them in a durable database. Mixing the two is the classic mistake.'),
      table(['Data', 'Rate', 'Store'], [['Driver location', '250k writes/s, latest only', 'In-memory geo index, sharded by region'], ['Driver status', 'On change', 'In memory + conditional updates'], ['Trips', 'Tens per second', 'Durable SQL database'], ['Location history', '250k/s append', 'Stream → analytics storage']]),
    ],
    dryrun: [
      trace(['Step', 'Component', 'Detail'], [
        ['Rider requests a ride', 'Matching service', 'Rider in cell X'],
        ['Find drivers', 'Location service', 'Cell X + 8 neighbours → 12 available'],
        ['Rank by ETA', 'Matching service', 'Driver D7 is 3 minutes away'],
        ['Lock D7', 'Status store', 'SET busy IF available → success'],
        ['Offer, 15 s timeout', 'D7’s app', 'Declined → unlock, try the next driver'],
        ['Accepted', 'Trip DB', 'Trip created (durable)'],
      ], 'One match'),
      q(choice('rm-dry-1', 'Two riders’ requests pick driver D7 at the same moment. What prevents a double booking?', ['Luck', 'A conditional update that sets busy only if the status is still available', 'A longer timeout', 'Sorting by ETA'], 1, 'Only one conditional update can succeed.', 'geospatial')),
    ],
    complexity: [
      p('1M drivers ÷ 4 s = 250k updates per second: far beyond a disk database, fine for a sharded in-memory store (a few nodes at ~100k ops each). Each update is tiny (~50 bytes), so memory is 1M × ~100 bytes ≈ 100 MB for current positions.'),
    ],
    practise: [
      q(choice('rm-p-1', 'Why search a geohash cell and its 8 neighbours?', ['To be thorough', 'A nearby driver may sit just across a cell boundary', 'Geohash requires it', 'For ranking'], 1, 'Cells are squares; distance does not respect their edges.', 'geospatial')),
      q(choice('rm-p-2', 'An airport has 2,000 waiting drivers in one cell. A good fix?', ['Ignore it', 'Use smaller cells (quadtree) or a queue for that zone', 'Ban drivers', 'Bigger cells'], 1, 'Adapt cell size to density, or model it as a queue.', 'geospatial')),
    ],
  },
  mistakes: [
    'Writing every location update to a disk database.',
    'Searching only the rider’s own cell.',
    'No atomic lock on the driver.',
    'Keeping trips and positions in the same store.',
  ],
  interview: [
    { q: 'How do you find nearby drivers fast?', a: 'An in-memory geospatial index (geohash, quadtree or H3) sharded by region; query the rider’s cell and neighbours, filter by status, rank by ETA.' },
    { q: 'What if a driver does not respond?', a: 'Offer with a timeout; on timeout or decline, release the lock and offer the next driver.' },
  ],
  problems: [],
  design: design(
    'Design the "find a nearby driver" part of a ride-hailing app for a city with 50k drivers online at peak.',
    [
      'Estimated location update rate and chose in-memory storage for it',
      'Chose a geospatial index and explained neighbour-cell search',
      'Matching flow with timeouts when a driver does not accept',
      'Prevented double assignment with an atomic state change',
      'Separated hot ephemeral data from durable trip records',
      'Handled sharding by region and a dense area like an airport',
    ],
  ),
  assessment: {
    quiz: [
      choice('rm-a-1', 'Nearby places in geohash share…', ['a suffix', 'a prefix', 'nothing', 'the same hash'], 1, 'Longer shared prefixes mean closer cells.', 'geospatial'),
      choice('rm-a-2', 'Current driver positions belong in…', ['a durable SQL table', 'an in-memory store', 'object storage', 'a search index'], 1, 'Very frequent, short-lived data.', 'geospatial'),
      choice('rm-a-3', 'A quadtree’s advantage is…', ['fixed cell size', 'smaller cells where it is dense', 'no memory use', 'global ordering'], 1, 'It adapts to density.', 'geospatial'),
      choice('rm-a-4', 'Trips are stored durably because…', ['they change every second', 'they involve money and disputes', 'drivers need them offline', 'geohash needs them'], 1, 'Losing a trip record is not acceptable.', 'case-study'),
    ],
    problems: [],
  },
  takeaways: [
    'Locations in memory, trips in a durable database.',
    'Geo index + neighbour cells; adapt to density.',
    'Atomic conditional update to lock a driver.',
  ],
  sources: [{ title: 'H3: a hexagonal hierarchical geospatial index', url: 'https://h3geo.org/' }, PRIMER],
}

export const video: Topic = {
  id: 'video',
  title: 'Design video upload and streaming',
  summary: 'Resumable uploads, a transcoding pipeline, and adaptive streaming over a CDN.',
  tagline: 'Never stream through your servers',
  hook: { big: '0', small: 'bytes of video should pass through your application servers, on upload or on playback.' },
  terms: [
    { term: 'Pre-signed URL', def: 'A time-limited URL that lets a client upload to or download from object storage directly.' },
    { term: 'Transcoding', def: 'Re-encoding a video into several resolutions and bitrates.' },
    { term: 'HLS / DASH', def: 'Streaming formats: short segments plus a manifest listing the renditions.' },
    { term: 'Adaptive bitrate', def: 'The player switches quality as bandwidth changes.' },
  ],
  minutes: 45,
  difficulty: 'hard',
  prerequisites: ['queues-streams', 'caching'],
  objectives: [
    'Design direct, resumable uploads to object storage',
    'Build an asynchronous transcoding pipeline',
    'Stream with adaptive bitrate from a CDN',
  ],
  concepts: ['case-study', 'media'],
  steps: {
    understand: [
      ul(['Creators upload large videos (GBs); viewers watch on any device and network', 'Playback starts within ~2 seconds and adapts to bandwidth', 'Very read-heavy; bandwidth is the main cost'], 'Requirements'),
    ],
    logic: [
      ol([
        'Upload: the client asks for pre-signed URLs and uploads chunks directly to object storage (resumable, no app servers in the data path).',
        'On completion, a job goes on a queue. A transcoding pipeline splits the video into segments and encodes each at several resolutions and bitrates in parallel.',
        'Output: HLS or DASH segments plus a manifest listing the renditions, stored in object storage.',
        'Playback: the player downloads the manifest and fetches segments from a CDN, switching bitrate as bandwidth changes (adaptive bitrate).',
        'Metadata (title, owner, status, view counts) in a database; view counts aggregated asynchronously.',
      ], 'High-level design'),
    ],
    java: [
      key('The key insight', 'Never stream video through your application servers. Uploads go straight to storage, and playback comes from the CDN. Your servers only issue URLs and manage metadata.'),
      table(['Rendition', 'Resolution', 'Approx. bitrate'], [['Low', '360p', '~0.7 Mbps'], ['Medium', '720p', '~3 Mbps'], ['High', '1080p', '~6 Mbps']], 'A typical bitrate ladder (illustrative)'),
    ],
    dryrun: [
      trace(['Step', 'Component', 'Detail'], [
        ['Creator starts upload', 'API', 'Returns pre-signed URLs for 100 MB chunks'],
        ['Chunks upload', 'Object storage', 'A failed chunk is retried alone'],
        ['Upload complete', 'Queue', 'Transcode job enqueued; status = processing'],
        ['Transcode', 'Workers', 'Segments encoded at 3 bitrates in parallel'],
        ['Publish', 'Object storage + DB', 'Manifest written; status = ready'],
        ['Viewer presses play', 'CDN', 'Manifest, then segments; bitrate adapts'],
      ], 'From upload to playback'),
      q(choice('vd-dry-1', 'A 4 GB upload fails at 90% on a train. With chunked, resumable upload…', ['it restarts from zero', 'only the failed chunks are re-sent', 'the video is lost', 'the server retries'], 1, 'Chunks make large uploads survivable on bad networks.', 'media')),
    ],
    complexity: [
      p('Egress dominates: 100k concurrent viewers at 3 Mbps is 300 Gbps, which only a CDN can deliver. Storage: each minute of video exists in several renditions, so stored size is a few times the original.'),
    ],
    practise: [
      q(choice('vd-p-1', 'Why split a video into segments before transcoding?', ['Smaller files are prettier', 'Segments can be encoded in parallel and streamed independently', 'CDNs require it', 'To save storage'], 1, 'Parallel work makes processing fast; segments enable adaptive streaming.', 'media')),
      q(choice('vd-p-2', 'Private course videos should be served with…', ['public URLs', 'signed, expiring URLs (or signed cookies) from the CDN', 'app-server streaming', 'email attachments'], 1, 'Signed URLs keep CDN delivery while enforcing access.', 'media')),
    ],
  },
  mistakes: [
    'Uploading or streaming video through app servers.',
    'Single-request uploads of multi-GB files.',
    'Synchronous transcoding in the upload request.',
    'One bitrate for every network.',
  ],
  interview: [
    { q: 'How does adaptive bitrate work?', a: 'The manifest lists renditions; the player measures throughput and picks the segment quality for the next few seconds, switching up or down.' },
    { q: 'How do creators know processing is done?', a: 'Status in the metadata database, updated by the pipeline; notify on ready.' },
  ],
  problems: [],
  design: design(
    'Design a video platform where creators upload lectures (up to 4 GB) and students stream them, including on slow mobile networks.',
    [
      'Direct, resumable, chunked upload to object storage',
      'Asynchronous transcoding pipeline with a queue and parallel workers',
      'Adaptive bitrate streaming with a manifest and segments',
      'CDN for delivery and an estimate of egress bandwidth',
      'Metadata and processing status visible to the creator',
      'Access control for private videos (signed URLs)',
    ],
  ),
  assessment: {
    quiz: [
      choice('vd-a-1', 'Pre-signed URLs let clients…', ['skip authentication forever', 'upload or download directly from object storage for a limited time', 'stream through the app server', 'transcode video'], 1, 'Your servers stay out of the data path.', 'media'),
      choice('vd-a-2', 'An HLS manifest lists…', ['users', 'available renditions and their segments', 'view counts', 'thumbnails only'], 1, 'The player chooses among the listed renditions.', 'media'),
      choice('vd-a-3', 'The main cost of a video platform is usually…', ['CPU on app servers', 'bandwidth (egress)', 'database size', 'DNS'], 1, 'Serving bytes to viewers dominates.', 'media'),
      choice('vd-a-4', 'Transcoding runs…', ['inside the upload request', 'asynchronously from a queue', 'on the client', 'on the CDN'], 1, 'It takes minutes; the creator sees "processing".', 'media'),
    ],
    problems: [],
  },
  takeaways: [
    'Upload direct to storage in resumable chunks.',
    'Queue-driven parallel transcoding into a bitrate ladder.',
    'Adaptive streaming from a CDN; servers only manage metadata and URLs.',
  ],
  sources: [{ title: 'RFC 8216: HTTP Live Streaming', url: 'https://www.rfc-editor.org/rfc/rfc8216' }, PRIMER],
}

// ---------------------------------------------------------------- playbook

export const playbook: Topic = {
  id: 'playbook',
  title: 'Before and during the interview',
  summary: 'A checklist to rehearse with, and the phrases that show seniority.',
  tagline: 'Knowledge, delivered calmly',
  hook: { big: '3', small: 'timed mock designs out loud in the week before, at least.' },
  terms: [
    { term: 'Mock interview', def: 'A timed practice run with someone playing the interviewer.' },
    { term: 'Trade-off statement', def: '"I chose X over Y because Z; the cost is W."' },
  ],
  minutes: 25,
  difficulty: 'easy',
  prerequisites: ['framework', 'url-shortener'],
  objectives: [
    'Rehearse with timed mock designs',
    'Use phrases that show judgement',
    'Recover calmly when stuck',
  ],
  concepts: ['framework'],
  steps: {
    understand: [
      ul([
        'Do at least three timed mock designs out loud, ideally with someone playing the interviewer',
        'Redo two case studies from memory, then compare with the checklists',
        'Practise drawing quickly in whatever tool the interview uses',
        'Prepare two stories about systems you built: scale, a hard trade-off, an outage you handled',
      ], 'In the week before'),
    ],
    logic: [
      ul([
        '"Before I design, can I confirm the scale and which features matter most?"',
        '"This is read-heavy at about 100 to 1, so I want a cache in front of the database."',
        '"I would start simple with one PostgreSQL primary and replicas, and shard by user_id when writes pass a few thousand a second."',
        '"The trade-off here is freshness: followers may see a post a few seconds late, which is fine for a feed."',
        '"If this service goes down, the effect is X, so I would add Y."',
      ], 'Phrases that show judgement'),
    ],
    java: [
      tip('If you get stuck', 'Go back to the requirements and the numbers. Ask which part the interviewer would like to go deeper on. Silence is worse than thinking out loud.'),
      table(['Moment', 'What to do'], [['Blank on where to start', 'Requirements: ask three questions'], ['Unsure between two options', 'Name both, pick one, state the cost'], ['Interviewer pushes back', 'Treat it as a hint: "Good point, then I would…"'], ['Running out of time', 'Summarise the design and the next deep dive you would do']]),
    ],
    dryrun: [
      trace(['Minute', 'You', 'Interviewer'], [
        ['0', '"Can I confirm the main features and scale?"', 'Gives numbers'],
        ['8', '"So about 50k reads per second: a cache matters."', 'Nods'],
        ['25', '"Here is one request end to end. Where should I go deeper?"', '"Fan-out."'],
        ['44', '"To summarise… next I would look at failure of the cache."', 'Time'],
      ], 'A calm interview, compressed'),
      q(order('pb-dry-1', 'Order these moments of a strong interview.', ['Confirm features and scale', 'Estimate and draw conclusions', 'Walk a request through the design', 'Ask where to go deeper', 'Summarise and name next steps'], 'Clarify, size, design, deep dive, summarise.', 'framework')),
    ],
    complexity: [
      p('Rehearsal is the multiplier: three timed mocks expose the steps you rush or skip. Review each against the checklist of the case study, note one thing to change, and do the next mock with that change.'),
    ],
    practise: [
      q(choice('pb-p-1', 'The interviewer questions your database choice. Best response?', ['Defend it at all costs', 'Treat it as a hint, reconsider out loud, and adjust if their point holds', 'Change the topic', 'Stay silent'], 1, 'Pushback is usually a hint; showing you can update your design scores well.', 'framework')),
      q(multi('pb-p-2', 'Which show judgement?', ['"Use Kafka."', '"Reads are 100:1, so I want a cache."', '"The cost of this choice is a few seconds of staleness."', '"I would design for a billion users to be safe."'], [1, 2], 'Numbers-driven choices and named trade-offs show judgement.', 'framework')),
    ],
  },
  mistakes: [
    'Only reading about design, never rehearsing out loud.',
    'Going silent when stuck.',
    'Treating pushback as an attack instead of a hint.',
    'Running out of time without a summary.',
  ],
  interview: [
    { q: 'Tell me about a system you built.', a: 'Scale, your role, one hard trade-off and why you chose it, and an outage or failure and what you changed after.' },
    { q: 'What would you do with more time?', a: 'Name the next deep dive (a failure mode, a hot spot, observability) and what you would add.' },
  ],
  problems: [],
  design: design(
    'Run a full 45-minute timed mock on a question this course has not covered (for example "design a web crawler" or "design a pastebin"), out loud, with a friend as interviewer if you can. Afterwards, grade yourself against the checklist.',
    [
      'Asked clarifying questions and wrote down requirements and scale',
      'Estimated the load and drew a conclusion from each number',
      'Defined the API and data model before drawing boxes',
      'Walked one request end to end through the design',
      'Did at least one deep dive and named its trade-offs',
      'Covered what happens when a component fails',
      'Finished on time with a summary and next steps',
    ],
  ),
  assessment: {
    quiz: [
      choice('pb-a-1', 'The best preparation in the final week is…', ['reading more blog posts', 'timed mock designs out loud', 'memorising one design', 'learning a new database'], 1, 'Rehearsal reveals gaps that reading hides.', 'framework'),
      choice('pb-a-2', 'When stuck, you should…', ['stay quiet until you know', 'return to requirements and numbers and ask where to go deeper', 'change the question', 'end early'], 1, 'Structure gets you moving again.', 'framework'),
      choice('pb-a-3', 'A good trade-off statement includes…', ['only the choice', 'the choice, the alternative, the reason and the cost', 'technology names', 'a diagram'], 1, 'That is what judgement sounds like.', 'framework'),
      choice('pb-a-4', 'Stories about past systems should cover…', ['only successes', 'scale, a hard trade-off, and a failure you handled', 'team names', 'tools used'], 1, 'They show real-world judgement.', 'framework'),
    ],
    problems: [],
  },
  takeaways: [
    'Rehearse: three timed mocks out loud.',
    'Speak in numbers and trade-offs.',
    'When stuck, go back to requirements and ask where to go deeper.',
  ],
  sources: [TIH, PRIMER],
}

export const CASES = {
  core: [urlShortener, rateLimiter, notifications],
  social: [newsFeed, chat, typeahead],
  media: [rideMatching, video],
  playbook: [playbook],
}
