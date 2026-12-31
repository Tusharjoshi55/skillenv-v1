import type { Project } from '../types/skillenv';

export const HERO_IMAGE = '/src/assets/images/skillenv_hero_architecture_1798716376441.jpg';
export const BACKEND_IMAGE = '/src/assets/images/domain_backend_systems_1798716374357.jpg';
export const FULLSTACK_IMAGE = '/src/assets/images/domain_fullstack_saas_1798716377120.jpg';
export const FRONTEND_IMAGE = '/src/assets/images/domain_frontend_canvas_1798716377100.jpg';
export const DATA_AI_IMAGE = '/src/assets/images/domain_data_ai_1798716375405.jpg';

export const PROJECTS_PART_1: Project[] = [
  {
    slug: 'distributed-task-scheduler',
    title: 'Distributed Task Scheduler & Rate Limiter',
    shortTitle: 'Task Scheduler & Rate Limiter',
    domain: 'Backend',
    difficulty: 'Intermediate',
    duration: '4 Weeks',
    priceInr: 99,
    enrolledCount: 2840,
    techStack: ['Java', 'Spring Boot', 'Redis', 'PostgreSQL'],
    summary:
      'Build a fault-tolerant job scheduling engine with PostgreSQL advisory locking, exponential backoff retries, dead-letter queues, and a sliding-window Redis rate limiter.',
    problemStatement:
      'Modern SaaS platforms execute millions of delayed webhooks, billing cycles, and email triggers every day. Naive cron jobs duplicate work across horizontally scaled nodes and collapse under traffic spikes. You will architect a production-grade scheduler that guarantees at-least-once delivery with strict per-tenant throttling, lease crash recovery, dead-letter replay endpoints, and concurrent integration tests.',
    skillsGained: [
      'Distributed lease locking with PostgreSQL SKIP LOCKED',
      'Sliding-window & token-bucket rate limiting in Redis Lua',
      'Exponential backoff with jitter and dead-letter recovery',
      'Idempotency key enforcement for webhook execution',
      'Structured Spring Boot observability & actuator metrics',
    ],
    expectedRepoTree: `task-scheduler/
├── README.md
├── docker-compose.yml
├── pom.xml
├── src/main/resources/
│   ├── application.yml
│   ├── db/migration/V1__create_jobs_table.sql
│   └── lua/sliding_window.lua
├── src/main/java/dev/skillenv/scheduler/
│   ├── SchedulerApplication.java
│   ├── config/RedisConfig.java
│   ├── controller/JobController.java
│   ├── model/ScheduledJob.java
│   ├── repository/JobRepository.java
│   ├── limiter/SlidingWindowLimiter.java
│   ├── worker/BackoffPolicy.java
│   ├── worker/LeaseReaperJob.java
│   └── worker/JobPollerService.java
└── src/test/java/dev/skillenv/scheduler/
    └── SchedulerConcurrencyTest.java`,
    coverImage: BACKEND_IMAGE,
    coverAlt: 'Stacked anodized matte black server modules representing distributed backend architecture',
    imageVariant: 'standard',
    modules: [
      {
        id: 'dts-m1',
        number: 1,
        title: 'System Architecture & Concurrency Model',
        description: 'Understand multi-node job leasing, failure domains, and why naive cron fails at scale.',
        isFreePreview: true,
        lessons: [
          {
            id: 'dts-m1-l1',
            title: 'Multi-Node Job Claiming Without Duplicates',
            durationMinutes: 14,
            summary: 'Use PostgreSQL row-level locking with FOR UPDATE SKIP LOCKED to let dozens of worker nodes pull jobs safely.',
            sections: [
              {
                heading: 'Why Naive Scheduled Polling Breaks',
                paragraphs: [
                  'When you deploy three replicas of a Spring Boot service using @Scheduled, all three instances wake up on the same millisecond and execute the same SELECT query. Without atomic row claiming, your customers receive duplicate invoices, double webhook deliveries, and corrupted billing counters.',
                  'PostgreSQL provides FOR UPDATE SKIP LOCKED, which lets each worker transaction lock the next unclaimed batch while immediately skipping rows already leased by peer instances—eliminating lock contention without introducing Kafka, RabbitMQ, or ZooKeeper.',
                ],
                diagram: {
                  caption: 'Multi-worker claiming topology using PostgreSQL SKIP LOCKED and Redis',
                  ascii: `┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  API Node   │────▶│  PostgreSQL │◀────│  Worker A   │
│  POST /jobs │     │  jobs table │     │ SKIP LOCKED │
└─────────────┘     └──────┬──────┘     └──────┬──────┘
                           │                   │
                    ┌──────▼──────┐     ┌──────▼──────┐
                    │  Worker B   │     │    Redis    │
                    │ SKIP LOCKED │────▶│ Rate Limiter│
                    └─────────────┘     └─────────────┘`,
                },
              },
              {
                heading: 'Atomic Claim Query in PostgreSQL',
                paragraphs: [
                  'Combine a Common Table Expression (CTE) with a lease timestamp so that if a worker crashes mid-execution, a reaper sweep can safely return expired leases back to PENDING.',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'claim_batch.sql',
                  code: `WITH next_jobs AS (
  SELECT id
  FROM scheduled_jobs
  WHERE status = 'PENDING'
    AND run_at <= NOW()
  ORDER BY run_at ASC
  LIMIT :batchSize
  FOR UPDATE SKIP LOCKED
)
UPDATE scheduled_jobs j
SET status = 'LEASED',
    locked_by = :workerId,
    lease_expires_at = NOW() + INTERVAL '60 seconds',
    attempt_count = attempt_count + 1
FROM next_jobs
WHERE j.id = next_jobs.id
RETURNING j.*;`,
                },
                callout: {
                  label: 'Design Trade-Off',
                  body: 'Keep lease duration at least 3× longer than your median handler execution time. For unpredictable tasks, emit a lightweight heartbeat update halfway through execution.',
                },
              },
            ],
          },
          {
            id: 'dts-m1-l2',
            title: 'Local Workspace Bootstrap & Schema Design',
            durationMinutes: 12,
            summary: 'Spin up PostgreSQL 16 and Redis 7 via Docker Compose and index the jobs table for sub-millisecond sweeps.',
            sections: [
              {
                heading: 'Composite Partial Indexing',
                paragraphs: [
                  'Over time, 98% of rows in scheduled_jobs are COMPLETED or DEAD_LETTER. A full B-tree index bloats rapidly. Restricting the index with WHERE status = \'PENDING\' keeps only active work in shared buffers.',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'V1__create_jobs_table.sql',
                  code: `CREATE TABLE scheduled_jobs (
  id               UUID PRIMARY KEY,
  tenant_id        VARCHAR(64) NOT NULL,
  job_type         VARCHAR(64) NOT NULL,
  idempotency_key  VARCHAR(128) UNIQUE NOT NULL,
  payload          JSONB NOT NULL,
  status           VARCHAR(16) NOT NULL DEFAULT 'PENDING'
                   CHECK (status IN ('PENDING','LEASED','COMPLETED','DEAD_LETTER')),
  attempt_count    INT NOT NULL DEFAULT 0,
  max_attempts     INT NOT NULL DEFAULT 5,
  last_error       TEXT,
  run_at           TIMESTAMPTZ NOT NULL,
  locked_by        VARCHAR(64),
  lease_expires_at TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pending_jobs_run_at
  ON scheduled_jobs (run_at ASC)
  WHERE status = 'PENDING';

CREATE INDEX idx_leased_expiry
  ON scheduled_jobs (lease_expires_at ASC)
  WHERE status = 'LEASED';`,
                },
              },
              {
                heading: 'Local Infrastructure via Docker Compose',
                paragraphs: [
                  'Boot isolated PostgreSQL 16 and Redis 7 instances with one command so your Spring Boot app and integration tests behave identically on every developer machine.',
                ],
                codeBlock: {
                  language: 'yaml',
                  filename: 'docker-compose.yml',
                  code: `services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: scheduler
      POSTGRES_USER: app
      POSTGRES_PASSWORD: secret
    ports: ["5432:5432"]
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]`,
                },
                bullets: [
                  'Install Java 21, Maven 3.9+, and Docker Desktop before downloading the starter kit.',
                  'Verify Redis connectivity with docker exec -it <redis> redis-cli ping expecting PONG.',
                  'Always enforce UNIQUE on idempotency_key so retried client POSTs never enqueue duplicates.',
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'dts-m2',
        number: 2,
        title: 'Atomic Rate Limiting with Redis Lua',
        description: 'Implement a race-condition-free sliding window counter to enforce per-tenant throughput limits.',
        isFreePreview: false,
        lessons: [
          {
            id: 'dts-m2-l1',
            title: 'Sliding Window Log vs Fixed Window',
            durationMinutes: 16,
            summary: 'Eliminate boundary burst spikes using sorted sets inside an atomic Redis Lua script.',
            sections: [
              {
                heading: 'Closing the Boundary Burst Loophole',
                paragraphs: [
                  'A fixed 1-minute counter allows a noisy tenant to fire 100 requests at 12:00:59 and another 100 at 12:01:01—doubling your intended limit in two seconds. By storing each request timestamp inside a Redis Sorted Set (ZSET), every check prunes timestamps older than windowMs and enforces a true rolling cap.',
                  'Executing ZREMRANGEBYSCORE, ZCARD, and ZADD inside a single Lua script guarantees strict atomicity across all worker nodes because Redis runs Lua scripts single-threaded without interleaving.',
                ],
                codeBlock: {
                  language: 'lua',
                  filename: 'sliding_window.lua',
                  code: `local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]

redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local current = redis.call('ZCARD', key)

if current < limit then
  redis.call('ZADD', key, now, member)
  redis.call('PEXPIRE', key, window)
  return {1, limit - current - 1}
end

return {0, 0}`,
                },
                callout: {
                  label: 'Memory Hygiene',
                  body: 'Always include PEXPIRE matching the window duration so inactive tenants never leave stale ZSET keys in Redis memory forever.',
                },
              },
            ],
          },
          {
            id: 'dts-m2-l2',
            title: 'Wiring the Limiter into Spring Boot Workers',
            durationMinutes: 15,
            summary: 'Defer throttled jobs with minimal DB churn using computed retry-after delays.',
            sections: [
              {
                heading: 'Graceful Re-Queueing Under Backpressure',
                paragraphs: [
                  'When a tenant exceeds their quota, never mark the job as failed or increment attempt_count toward the dead-letter limit. Instead, transition it back to PENDING with run_at pushed forward by 5–12 seconds plus jitter.',
                ],
                codeBlock: {
                  language: 'java',
                  filename: 'SlidingWindowLimiter.java',
                  code: `public RateLimitDecision checkQuota(String tenantId, int maxPerMinute) {
  String key = "rl:tenant:" + tenantId;
  long now = System.currentTimeMillis();
  String member = now + "-" + UUID.randomUUID();
  List<Long> result = redisTemplate.execute(
      slidingScript,
      List.of(key),
      String.valueOf(now),
      String.valueOf(60_000),
      String.valueOf(maxPerMinute),
      member
  );
  boolean allowed = result != null && result.get(0) == 1L;
  long remaining = result != null ? result.get(1) : 0L;
  return new RateLimitDecision(allowed, remaining);
}`,
                },
                bullets: [
                  'Return HTTP 429 with Retry-After header when enqueue APIs reject bursty synchronous callers.',
                  'Fail open or fail closed intentionally if Redis is unreachable—document your choice in README.md.',
                  'Expose Micrometer counter scheduler.jobs.throttled tagged by tenant_id.',
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'dts-m3',
        number: 3,
        title: 'Retries, Dead-Letter Queues & Verification',
        description: 'Harden execution against downstream outages and write multi-threaded concurrency tests.',
        isFreePreview: false,
        lessons: [
          {
            id: 'dts-m3-l1',
            title: 'Exponential Backoff, Lease Reaper & DLQ Replay',
            durationMinutes: 14,
            summary: 'Prevent thundering herds after downstream APIs recover and reclaim orphaned leases.',
            sections: [
              {
                heading: 'Computing Safe Next Retry Timestamps',
                paragraphs: [
                  'Pure exponential backoff (2s, 4s, 8s, 16s) still causes synchronized retry waves if hundreds of jobs failed during the same outage window. Full jitter multiplies the capped backoff by a uniform random factor between 0.5 and 1.0.',
                ],
                codeBlock: {
                  language: 'java',
                  filename: 'BackoffPolicy.java',
                  code: `public Instant nextRetryAt(int attempt) {
  long baseMs = 2_000L;
  long capMs = 5 * 60_000L;
  long exp = Math.min(capMs, baseMs * (1L << Math.min(attempt, 8)));
  long jittered = ThreadLocalRandom.current().nextLong(exp / 2, exp + 1);
  return Instant.now().plusMillis(jittered);
}`,
                },
              },
              {
                heading: 'Crash Recovery Lease Reaper',
                paragraphs: [
                  'If a container receives SIGKILL mid-job, the row stays stuck in LEASED indefinitely. Run a lightweight sweep every 30 seconds returning expired rows to PENDING (or DEAD_LETTER once attempt_count >= max_attempts).',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'reaper_sweep.sql',
                  code: `UPDATE scheduled_jobs
SET status = CASE
      WHEN attempt_count >= max_attempts THEN 'DEAD_LETTER'
      ELSE 'PENDING'
    END,
    locked_by = NULL,
    lease_expires_at = NULL
WHERE status = 'LEASED'
  AND lease_expires_at < NOW();`,
                },
              },
            ],
          },
          {
            id: 'dts-m3-l2',
            title: 'Concurrency Testing & REST Verification Checklist',
            durationMinutes: 12,
            summary: 'Prove zero duplicate executions with 8 parallel worker threads in integration tests.',
            sections: [
              {
                heading: 'Stress-Testing Duplicate Protection',
                paragraphs: [
                  'Seed 200 ready jobs into PostgreSQL and launch an ExecutorService with 8 worker threads calling claimBatch(10) simultaneously. Record every executed job ID in a ConcurrentHashMap and assert that every single job ran exactly once.',
                ],
                codeBlock: {
                  language: 'java',
                  filename: 'SchedulerConcurrencyTest.java',
                  code: `@Test
void concurrentWorkersNeverClaimSameJobTwice() throws Exception {
  int totalJobs = 200;
  seedPendingJobs(totalJobs);
  var claimedIds = ConcurrentHashMap.<UUID>newKeySet();
  var executor = Executors.newFixedThreadPool(8);
  var duplicates = new AtomicInteger(0);

  List<Future<?>> tasks = IntStream.range(0, 8)
      .mapToObj(i -> executor.submit(() -> {
        List<ScheduledJob> batch;
        while (!(batch = jobRepository.claimBatch("worker-" + i, 10)).isEmpty()) {
          batch.forEach(j -> {
            if (!claimedIds.add(j.id())) duplicates.incrementAndGet();
          });
        }
      })).toList();

  for (Future<?> f : tasks) f.get();
  assertEquals(0, duplicates.get());
  assertEquals(totalJobs, claimedIds.size());
}`,
                },
                bullets: [
                  'Expose POST /api/v1/jobs, GET /api/v1/jobs/{id}, and POST /api/v1/jobs/dead-letter/{id}/replay.',
                  'Include docker-compose.yml bringing up PostgreSQL and Redis cleanly.',
                  'Commit meaningful incremental history (at least 6 descriptive commits) before submitting.',
                ],
              },
            ],
          },
        ],
      },
    ],
    milestones: [
      {
        id: 'dts-ms1',
        title: 'PostgreSQL Schema & Idempotent Enqueue API',
        description: 'Implement migrations with partial index and POST /api/v1/jobs enforcing idempotency keys.',
        expectedArtifacts: ['V1__create_jobs_table.sql', 'JobController.java'],
      },
      {
        id: 'dts-ms2',
        title: 'SKIP LOCKED Worker Pool & Lease Reaper',
        description: 'Build concurrent poller service and background sweep releasing expired worker leases.',
        expectedArtifacts: ['JobPollerService.java', 'LeaseReaperJob.java'],
      },
      {
        id: 'dts-ms3',
        title: 'Atomic Redis Sliding-Window Limiter',
        description: 'Integrate Lua-backed quota checks returning HTTP 429 or deferring execution safely.',
        expectedArtifacts: ['sliding_window.lua', 'SlidingWindowLimiter.java'],
      },
      {
        id: 'dts-ms4',
        title: 'Backoff, Dead-Letter Replay & Concurrency Tests',
        description: 'Verify zero duplicate claims across concurrent threads and publish clear README setup steps.',
        expectedArtifacts: ['SchedulerConcurrencyTest.java', 'README.md'],
      },
    ],
  },
  {
    slug: 'multi-tenant-saas-analytics',
    title: 'Multi-Tenant SaaS Analytics Platform',
    shortTitle: 'Multi-Tenant SaaS Analytics',
    domain: 'Full-Stack',
    difficulty: 'Advanced',
    duration: '5 Weeks',
    priceInr: 99,
    enrolledCount: 2190,
    techStack: ['Next.js', 'React', 'Spring Boot', 'PostgreSQL'],
    summary:
      'Architect a strict tenant-isolated analytics workspace with RBAC, event ingestion pipelines, pre-aggregated rollups, and interactive funnel visualizations.',
    problemStatement:
      'B2B products require bulletproof isolation between customer workspaces alongside fast time-series dashboards. You will build both the Spring Boot tenant-aware API using PostgreSQL Row-Level Security (RLS) and the responsive React analytics UI powered by hourly rollup tables and URL-synced filters.',
    skillsGained: [
      'PostgreSQL Row-Level Security (RLS) for strict tenant isolation',
      'JWT claims propagation with workspace RBAC guards',
      'High-speed batch event ingestion & hourly rollup materialization',
      'Server-paginated filterable cohort & funnel API contracts',
      'Accessible dark-theme chart composition with tabular numerals',
    ],
    expectedRepoTree: `tenant-analytics/
├── README.md
├── docker-compose.yml
├── api/
│   ├── pom.xml
│   └── src/main/java/dev/skillenv/analytics/
│       ├── security/TenantContextFilter.java
│       ├── security/ApiKeyService.java
│       ├── controller/EventIngestController.java
│       ├── controller/FunnelQueryController.java
│       └── service/RollupService.java
├── web/
│   ├── package.json
│   └── src/
│       ├── app/dashboard/page.tsx
│       └── components/charts/FunnelChart.tsx
└── db/rls_policies.sql`,
    coverImage: FULLSTACK_IMAGE,
    coverAlt: 'Three floating obsidian architectural glass planes depicting client, API, and database layers',
    imageVariant: 'standard',
    modules: [
      {
        id: 'msa-m1',
        number: 1,
        title: 'Tenant Isolation & RBAC Foundations',
        description: 'Compare database-per-tenant, schema-per-tenant, and PostgreSQL Row-Level Security.',
        isFreePreview: true,
        lessons: [
          {
            id: 'msa-m1-l1',
            title: 'Enforcing Tenant Safety with PostgreSQL RLS',
            durationMinutes: 15,
            summary: 'Eliminate accidental cross-tenant data leaks at the database engine layer.',
            sections: [
              {
                heading: 'Defense in Depth Beyond WHERE Clauses',
                paragraphs: [
                  'Relying solely on developers remembering WHERE tenant_id = ? in every repository method eventually causes a catastrophic data leak. Row-Level Security binds every SQL transaction to a local app.tenant_id setting so even a forgotten predicate returns zero foreign rows.',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'rls_policies.sql',
                  code: `ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON analytics_events
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);`,
                },
                diagram: {
                  caption: 'Request-scoped tenant context propagation into PostgreSQL',
                  ascii: `HTTP Request (Bearer JWT)
        │
        ▼
┌─────────────────────┐
│ TenantContextFilter │  extracts tenant_id & role
└──────────┬──────────┘
           ▼
┌─────────────────────┐
│ SET LOCAL           │  bound to single DB txn
│ app.tenant_id = ... │
└──────────┬──────────┘
           ▼
┌─────────────────────┐
│  PostgreSQL RLS     │  blocks foreign rows automatically
└─────────────────────┘`,
                },
              },
            ],
          },
          {
            id: 'msa-m1-l2',
            title: 'Workspace Role Matrix & Invite Flow',
            durationMinutes: 13,
            summary: 'Design Owner, Analyst, and Viewer permissions cleanly without brittle if/else chains.',
            sections: [
              {
                heading: 'Declarative Permission Checks',
                paragraphs: [
                  'Map workspace roles to explicit capability enums (EVENTS_INGEST, FUNNELS_EDIT, MEMBERS_INVITE, BILLING_VIEW) so adding custom enterprise roles later requires zero controller rewrites.',
                ],
                codeBlock: {
                  language: 'java',
                  filename: 'WorkspaceRole.java',
                  code: `public enum WorkspaceRole {
  OWNER(Set.of("EVENTS_INGEST", "FUNNELS_EDIT", "MEMBERS_INVITE", "KEYS_ROTATE")),
  ANALYST(Set.of("FUNNELS_EDIT", "REPORTS_EXPORT")),
  VIEWER(Set.of("REPORTS_VIEW"));

  private final Set<String> capabilities;
  WorkspaceRole(Set<String> capabilities) { this.capabilities = capabilities; }
  public boolean allows(String cap) { return capabilities.contains(cap); }
}`,
                },
                bullets: [
                  'Owner: full membership, API key rotation, and retention controls.',
                  'Analyst: create saved cohorts, export CSV reports, manage dashboards.',
                  'Viewer: read-only access to published workspace boards.',
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'msa-m2',
        number: 2,
        title: 'Event Ingestion & Rollup Aggregations',
        description: 'Ingest bursts of product telemetry and materialize fast hourly summaries.',
        isFreePreview: false,
        lessons: [
          {
            id: 'msa-m2-l1',
            title: 'Batch Event API & Hashed Write-Key Auth',
            durationMinutes: 16,
            summary: 'Accept batched JSON payloads authenticated via SHA-256 hashed workspace keys.',
            sections: [
              {
                heading: 'Never Store Raw API Keys',
                paragraphs: [
                  'Generate a high-entropy write key with a readable prefix (sk_live_...), display it once at creation time, and persist only its SHA-256 hash alongside the prefix for constant-time indexed lookups.',
                ],
                codeBlock: {
                  language: 'java',
                  filename: 'EventIngestController.java',
                  code: `@PostMapping("/api/v1/events/batch")
public ResponseEntity<IngestSummary> ingestBatch(
    @RequestHeader("X-Write-Key") String rawKey,
    @Valid @RequestBody BatchEventRequest payload
) {
  UUID tenantId = apiKeyService.verifyAndResolveTenant(rawKey);
  int accepted = eventBatchService.insertBulk(tenantId, payload.events());
  return ResponseEntity.accepted().body(new IngestSummary(accepted));
}`,
                },
                callout: {
                  label: 'Throughput Tip',
                  body: 'Use JDBC batchUpdate with rewriteBatchedStatements enabled rather than JPA saveAll() when ingesting more than 500 events per second.',
                },
              },
            ],
          },
          {
            id: 'msa-m2-l2',
            title: 'Hourly Rollup Jobs for Sub-100ms Charts',
            durationMinutes: 15,
            summary: 'Replace expensive raw-table scans with pre-aggregated tenant_hourly_metrics rows.',
            sections: [
              {
                heading: 'Upserting Idempotent Metric Buckets',
                paragraphs: [
                  'Querying raw event rows across 90 days slows dashboards down to several seconds. Materialize hourly counts into tenant_hourly_metrics with ON CONFLICT DO UPDATE so late-arriving client events update accurately without duplicates.',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'hourly_rollup.sql',
                  code: `INSERT INTO tenant_hourly_metrics (tenant_id, bucket_hour, event_name, event_count)
SELECT tenant_id,
       date_trunc('hour', occurred_at) AS bucket_hour,
       event_name,
       COUNT(*) AS event_count
FROM analytics_events
WHERE occurred_at >= NOW() - INTERVAL '2 hours'
GROUP BY tenant_id, bucket_hour, event_name
ON CONFLICT (tenant_id, bucket_hour, event_name)
DO UPDATE SET event_count = EXCLUDED.event_count;`,
                },
              },
            ],
          },
        ],
      },
      {
        id: 'msa-m3',
        number: 3,
        title: 'Interactive Analytics Frontend & Isolation Tests',
        description: 'Build date-range filters, funnel drop-off bars, and cross-tenant security tests.',
        isFreePreview: false,
        lessons: [
          {
            id: 'msa-m3-l1',
            title: 'Composable Filter State & URL Sync',
            durationMinutes: 14,
            summary: 'Encode date window, segment, and active workspace directly into query params.',
            sections: [
              {
                heading: 'Shareable Dashboard Views',
                paragraphs: [
                  'When stakeholders paste a dashboard URL into Slack, the exact 30-day window and conversion segment should hydrate immediately without resetting filters.',
                ],
                codeBlock: {
                  language: 'typescript',
                  filename: 'useAnalyticsFilters.ts',
                  code: `export function readFilterParams(search: string) {
  const params = new URLSearchParams(search);
  return {
    range: params.get('range') || '30d',
    segment: params.get('segment') || 'all',
    funnel: params.get('funnel') || 'signup_to_paid',
  };
}`,
                },
              },
            ],
          },
          {
            id: 'msa-m3-l2',
            title: 'End-to-End Tenant Isolation Verification',
            durationMinutes: 12,
            summary: 'Write automated tests proving Tenant A tokens can never query Tenant B events.',
            sections: [
              {
                heading: 'Required Verification Evidence',
                paragraphs: [
                  'Seed two realistic workspaces (Acme Corp & Northwind) in your bootstrap script and execute an integration test asserting that querying with Tenant A’s JWT returns zero Tenant B rows—even when passing Tenant B’s event UUID directly.',
                ],
                bullets: [
                  'Include docker-compose.yml with PostgreSQL 16 and pre-loaded RLS migration.',
                  'Return CSV export stream from GET /api/v1/reports/export.csv.',
                  'Document seed workspace credentials inside README.md.',
                ],
              },
            ],
          },
        ],
      },
    ],
    milestones: [
      {
        id: 'msa-ms1',
        title: 'PostgreSQL RLS & Workspace RBAC Auth',
        description: 'Protect all tenant tables with Row-Level Security and JWT workspace scoping.',
        expectedArtifacts: ['rls_policies.sql', 'TenantContextFilter.java'],
      },
      {
        id: 'msa-ms2',
        title: 'Hashed API Keys & Batch Event Ingestion',
        description: 'Accept validated JSON event batches with SHA-256 key authentication.',
        expectedArtifacts: ['EventIngestController.java', 'ApiKeyService.java'],
      },
      {
        id: 'msa-ms3',
        title: 'Hourly Rollups & Funnel Query Endpoint',
        description: 'Pre-aggregate events into hourly buckets and expose step-conversion endpoints.',
        expectedArtifacts: ['RollupService.java', 'FunnelQueryController.java'],
      },
      {
        id: 'msa-ms4',
        title: 'Interactive Dashboard UI & Isolation Tests',
        description: 'Render filterable conversion views and ship cross-tenant integration tests.',
        expectedArtifacts: ['dashboard/page.tsx', 'TenantIsolationTest.java'],
      },
    ],
  },
  {
    slug: 'realtime-collaborative-code-canvas',
    title: 'Real-Time Collaborative Code Canvas',
    shortTitle: 'Collaborative Code Canvas',
    domain: 'Frontend',
    difficulty: 'Intermediate',
    duration: '3 Weeks',
    priceInr: 99,
    enrolledCount: 3120,
    techStack: ['React', 'TypeScript', 'Tailwind CSS'],
    summary:
      'Build a tactile dark-mode architecture board and live snippet workspace with crisp spatial panning, keyboard shortcuts, undo/redo stacks, and shareable state serialization.',
    problemStatement:
      'Design-engineering teams sketch system architectures and annotate code blocks together daily. You will craft a smooth 60fps infinite canvas in React and TypeScript with cursor-anchored zoom math, command-palette navigation, immutable undo/redo stacks, and orthogonal SVG connectors.',
    skillsGained: [
      'Hardware-accelerated pan/zoom camera math with pointer events',
      'Normalized graph state and immutable undo/redo command history',
      'Accessible keyboard-driven command palette & selection marquee',
      'Auto-routing SVG orthogonal connectors between canvas nodes',
      'Local-first snapshot persistence & JSON/PNG board export',
    ],
    expectedRepoTree: `code-canvas/
├── README.md
├── package.json
├── src/
│   ├── canvas/
│   │   ├── CanvasViewport.tsx
│   │   ├── CanvasNode.tsx
│   │   ├── ConnectorLayer.tsx
│   │   └── cameraMath.ts
│   ├── state/historyStore.ts
│   └── components/CommandPalette.tsx
└── tests/cameraMath.test.ts`,
    coverImage: FRONTEND_IMAGE,
    coverAlt: 'Minimalist dark modular grid planes intersected by a crisp electric lime axis line',
    imageVariant: 'standard',
    modules: [
      {
        id: 'rcc-m1',
        number: 1,
        title: 'Infinite Viewport & Camera Math',
        description: 'Translate screen pointer events accurately into world-space coordinates at any zoom.',
        isFreePreview: true,
        lessons: [
          {
            id: 'rcc-m1-l1',
            title: 'Screen-to-World Coordinate Projection',
            durationMinutes: 13,
            summary: 'Zoom cleanly toward the user cursor without drifting nodes off-screen.',
            sections: [
              {
                heading: 'Cursor-Anchored Zoom Formula',
                paragraphs: [
                  'Naive CSS scale() zooms toward the viewport center, disorienting the user. By computing the world coordinate beneath the cursor before zooming and solving for the new pan offset after zoom, the exact pixel under the pointer stays anchored.',
                ],
                codeBlock: {
                  language: 'typescript',
                  filename: 'cameraMath.ts',
                  code: `export interface Camera { x: number; y: number; zoom: number; }

export function screenToWorld(sx: number, sy: number, cam: Camera) {
  return {
    x: (sx - cam.x) / cam.zoom,
    y: (sy - cam.y) / cam.zoom,
  };
}

export function zoomAtPoint(cam: Camera, sx: number, sy: number, nextZoom: number): Camera {
  const clamped = Math.min(2.5, Math.max(0.35, nextZoom));
  const world = screenToWorld(sx, sy, cam);
  return {
    zoom: clamped,
    x: sx - world.x * clamped,
    y: sy - world.y * clamped,
  };
}`,
                },
              },
            ],
          },
          {
            id: 'rcc-m1-l2',
            title: 'Rendering 60fps Transformed Node Layers',
            durationMinutes: 11,
            summary: 'Use compositor-only translate3d transforms and isolate drag state from global tree renders.',
            sections: [
              {
                heading: 'Zero-Layout-Thrash Dragging',
                paragraphs: [
                  'Never mutate CSS top/left during pointermove. Apply transform: translate3d(x, y, 0) on node wrappers and batch selection updates via requestAnimationFrame to stay firmly below the 16.6ms frame budget.',
                ],
                bullets: [
                  'Use pointer capture (setPointerCapture) so fast drags never drop when the cursor leaves a node.',
                  'Set touch-action: none on the viewport container for smooth trackpad pinch and drag.',
                  'Memoize individual node cards so dragging Node A does not re-render 40 idle siblings.',
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'rcc-m2',
        number: 2,
        title: 'Immutable History & Orthogonal Edges',
        description: 'Implement Cmd+Z undo/redo stacks and clean SVG routing between nodes.',
        isFreePreview: false,
        lessons: [
          {
            id: 'rcc-m2-l1',
            title: 'Coalesced Undo/Redo Command Stack',
            durationMinutes: 15,
            summary: 'Group an entire node drag gesture into a single reversible history snapshot.',
            sections: [
              {
                heading: 'Separating Live Drag from Committed State',
                paragraphs: [
                  'Capture the starting coordinates on pointerdown, stream visual updates smoothly during pointermove, and push one atomic snapshot onto the undo stack on pointerup. Cap the stack at 50 entries so long editing sessions keep predictable memory usage.',
                ],
                codeBlock: {
                  language: 'typescript',
                  filename: 'historyStore.ts',
                  code: `export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function commit<T>(state: HistoryState<T>, next: T): HistoryState<T> {
  return {
    past: [...state.past.slice(-49), state.present],
    present: next,
    future: [],
  };
}

export function undo<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}`,
                },
              },
            ],
          },
          {
            id: 'rcc-m2-l2',
            title: 'Smart Cubic Bezier & Elbow Connectors',
            durationMinutes: 14,
            summary: 'Connect service nodes with directional arrowheads that track port movement cleanly.',
            sections: [
              {
                heading: 'Computing Smooth Tangent Paths',
                paragraphs: [
                  'Compute horizontal control offsets proportional to node distance (clamped at 40px minimum) so lines remain graceful even when the target node sits directly behind the source node.',
                ],
                codeBlock: {
                  language: 'typescript',
                  filename: 'connectorPath.ts',
                  code: `export function bezierConnectorPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(40, Math.abs(x2 - x1) * 0.45);
  return \`M \${x1} \${y1} C \${x1 + dx} \${y1}, \${x2 - dx} \${y2}, \${x2} \${y2}\`;
}`,
                },
              },
            ],
          },
        ],
      },
      {
        id: 'rcc-m3',
        number: 3,
        title: 'Command Palette, Code Nodes & Export',
        description: 'Add syntax-highlighted snippet cards, Cmd+K quick actions, and board JSON import/export.',
        isFreePreview: false,
        lessons: [
          {
            id: 'rcc-m3-l1',
            title: 'Keyboard-First Command Palette',
            durationMinutes: 12,
            summary: 'Bind Cmd+K to insert nodes, align selection, reset zoom, or duplicate boards.',
            sections: [
              {
                heading: 'Accessible Focus Management',
                paragraphs: [
                  'Listen for (metaKey || ctrlKey) && key === "k" globally, trap focus cleanly inside the dialog, support ArrowUp/ArrowDown selection, and restore focus to the canvas immediately on Escape.',
                ],
              },
            ],
          },
          {
            id: 'rcc-m3-l2',
            title: 'Versioned JSON Serialization & Unit Tests',
            durationMinutes: 10,
            summary: 'Persist boards cleanly and test camera math projection invariants.',
            sections: [
              {
                heading: 'Schema Migration Guardrails',
                paragraphs: [
                  'Include schemaVersion: 1 in every exported board JSON file so older shared boards migrate safely when new node types arrive.',
                ],
                codeBlock: {
                  language: 'typescript',
                  filename: 'cameraMath.test.ts',
                  code: `import { screenToWorld, zoomAtPoint } from '../src/canvas/cameraMath';

// Invariant: world point beneath cursor must remain identical after zooming
const cam = { x: 120, y: 80, zoom: 1 };
const before = screenToWorld(400, 300, cam);
const zoomed = zoomAtPoint(cam, 400, 300, 1.8);
const after = screenToWorld(400, 300, zoomed);
console.assert(Math.abs(before.x - after.x) < 0.001);
console.assert(Math.abs(before.y - after.y) < 0.001);`,
                },
              },
            ],
          },
        ],
      },
    ],
    milestones: [
      {
        id: 'rcc-ms1',
        title: 'Cursor-Anchored Pan/Zoom Canvas',
        description: 'Implement pointer panning, trackpad zooming, and dot-grid background scaling.',
        expectedArtifacts: ['cameraMath.ts', 'CanvasViewport.tsx'],
      },
      {
        id: 'rcc-ms2',
        title: 'Draggable Architecture & Code Nodes',
        description: 'Support creating, editing, multi-selecting, and deleting typed nodes with smooth transforms.',
        expectedArtifacts: ['CanvasNode.tsx', 'NodeInspector.tsx'],
      },
      {
        id: 'rcc-ms3',
        title: 'Undo/Redo Stack & SVG Connectors',
        description: 'Wire Cmd+Z / Cmd+Shift+Z history and directional port connectors between nodes.',
        expectedArtifacts: ['historyStore.ts', 'ConnectorLayer.tsx'],
      },
      {
        id: 'rcc-ms4',
        title: 'Command Palette & JSON Import/Export',
        description: 'Ship Cmd+K launcher, unit tests for camera math, and clean responsive README.',
        expectedArtifacts: ['CommandPalette.tsx', 'cameraMath.test.ts'],
      },
    ],
  },
];
