import type { Project } from '../types/skillenv';
import { DATA_AI_IMAGE, FULLSTACK_IMAGE } from './projectsPart1';

export const PROJECTS_PART_2: Project[] = [
  {
    slug: 'enterprise-rag-document-engine',
    title: 'Enterprise RAG Document Search Engine',
    shortTitle: 'RAG Document Search Engine',
    domain: 'Data/AI',
    difficulty: 'Advanced',
    duration: '5 Weeks',
    priceInr: 99,
    enrolledCount: 2510,
    techStack: ['Python', 'FastAPI', 'PostgreSQL', 'React'],
    summary:
      'Build a grounded retrieval-augmented search platform using pgvector hybrid search, semantic chunking, citation verification, and an interactive source-highlight viewer.',
    problemStatement:
      'Teams store critical specs and policies across thousands of PDFs and markdown docs where keyword search misses context and ungrounded answers hallucinate. You will engineer a production retrieval pipeline with hybrid dense + BM25 scoring, verifiable page-level citations, and a repeatable Recall@5 evaluation harness.',
    skillsGained: [
      'Recursive structure-aware document chunking with overlap',
      'Hybrid vector (pgvector HNSW) + full-text Reciprocal Rank Fusion',
      'Citation grounding and source-span attribution contracts',
      'Asynchronous ingestion workers in FastAPI with progress status',
      'Evaluation harness measuring Recall@5 and answer faithfulness',
    ],
    expectedRepoTree: `rag-engine/
├── README.md
├── docker-compose.yml
├── db/vector_schema.sql
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── main.py
│       ├── ingestion/chunker.py
│       ├── search/hybrid_ranker.py
│       └── eval/benchmark.py
└── frontend/
    └── src/components/CitationDrawer.tsx`,
    coverImage: DATA_AI_IMAGE,
    coverAlt: 'Minimalist obsidian vector lattice with restrained electric lime crystalline nodes',
    imageVariant: 'standard',
    modules: [
      {
        id: 'rag-m1',
        number: 1,
        title: 'Document Ingestion & Semantic Chunking',
        description: 'Transform raw PDFs and Markdown into clean, metadata-rich vector chunks.',
        isFreePreview: true,
        lessons: [
          {
            id: 'rag-m1-l1',
            title: 'Structure-Aware Chunking with Heading Breadcrumbs',
            durationMinutes: 15,
            summary: 'Preserve section hierarchy inside every chunk so retrieved snippets never lose context.',
            sections: [
              {
                heading: 'Why Fixed Character Slicing Fails',
                paragraphs: [
                  'Splitting a policy manual blindly every 500 characters severs table headers from values and cuts error codes in half. Split recursively on headings, then paragraphs, then sentences—and prepend the document title + section heading to each chunk before embedding.',
                ],
                codeBlock: {
                  language: 'python',
                  filename: 'chunker.py',
                  code: `def build_chunks(sections: list[Section], max_tokens: int = 380, overlap: int = 50):
    chunks = []
    for sec in sections:
        prefix = f"{sec.doc_title} > {sec.heading}\\n"
        words = sec.body.split()
        step = max(1, max_tokens - overlap)
        for i in range(0, len(words), step):
            window = " ".join(words[i : i + max_tokens])
            chunks.append({
                "content": prefix + window,
                "page": sec.page,
                "heading": sec.heading,
                "token_estimate": len(window.split()),
            })
    return chunks`,
                },
                diagram: {
                  caption: 'Hybrid retrieval and citation pipeline over pgvector',
                  ascii: `PDF / Markdown ──▶ Chunker ──▶ Embeddings ──▶ PostgreSQL (pgvector + tsvector)
                                                        │
User Query ──▶ Query Rewrite ──▶ Dense + BM25 ──▶ RRF Ranker ──▶ Cited Answer`,
                },
              },
            ],
          },
          {
            id: 'rag-m1-l2',
            title: 'Configuring pgvector HNSW Indexes',
            durationMinutes: 12,
            summary: 'Enable sub-30ms cosine similarity queries inside standard PostgreSQL.',
            sections: [
              {
                heading: 'Single Database Simplicity',
                paragraphs: [
                  'Running pgvector alongside your relational metadata eliminates dual-write drift between a standalone vector DB and your permissions tables.',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'vector_schema.sql',
                  code: `CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE doc_chunks (
  id         UUID PRIMARY KEY,
  doc_id     UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  heading    TEXT NOT NULL,
  page_num   INT NOT NULL,
  content    TEXT NOT NULL,
  tsv        TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', content)) STORED,
  embedding  VECTOR(768) NOT NULL
);

CREATE INDEX idx_chunks_hnsw ON doc_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_chunks_tsv  ON doc_chunks USING gin (tsv);`,
                },
              },
            ],
          },
        ],
      },
      {
        id: 'rag-m2',
        number: 2,
        title: 'Hybrid Search & Reciprocal Rank Fusion',
        description: 'Combine exact keyword precision with dense semantic recall.',
        isFreePreview: false,
        lessons: [
          {
            id: 'rag-m2-l1',
            title: 'Implementing RRF in a Single SQL Query',
            durationMinutes: 16,
            summary: 'Fuse vector distance ranks and PostgreSQL ts_rank_cd without manual weight tuning.',
            sections: [
              {
                heading: 'Why RRF Beats Raw Score Averaging',
                paragraphs: [
                  'Cosine similarity (0–1) and BM25 rank scores operate on incompatible scales. Reciprocal Rank Fusion computes 1 / (60 + rank) across both lists so exact acronyms like "ERR-4092" and semantic paraphrases surface cleanly together.',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'hybrid_rrf.sql',
                  code: `WITH semantic AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY embedding <=> :q_vec) AS r_sem
  FROM doc_chunks
  LIMIT 40
),
lexical AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY ts_rank_cd(tsv, plainto_tsquery('english', :q_text)) DESC) AS r_lex
  FROM doc_chunks
  WHERE tsv @@ plainto_tsquery('english', :q_text)
  LIMIT 40
)
SELECT c.id, c.heading, c.page_num, c.content,
       COALESCE(1.0 / (60 + s.r_sem), 0) + COALESCE(1.0 / (60 + l.r_lex), 0) AS rrf_score
FROM doc_chunks c
LEFT JOIN semantic s ON c.id = s.id
LEFT JOIN lexical  l ON c.id = l.id
WHERE s.id IS NOT NULL OR l.id IS NOT NULL
ORDER BY rrf_score DESC
LIMIT 6;`,
                },
              },
            ],
          },
          {
            id: 'rag-m2-l2',
            title: 'Citation Mapping & Abstention Rules',
            durationMinutes: 14,
            summary: 'Return structured inline references and refuse politely when retrieval confidence is low.',
            sections: [
              {
                heading: 'Grounding Guarantees',
                paragraphs: [
                  'Enforce a minimum cosine similarity threshold (e.g., 0.58) before composing answers. Return exact chunk IDs, page numbers, and quoted spans so the frontend renders verifiable citations instead of fabricated claims.',
                ],
                codeBlock: {
                  language: 'python',
                  filename: 'hybrid_ranker.py',
                  code: `MIN_CONFIDENCE = 0.58

def filter_grounded_hits(hits: list[dict]) -> list[dict]:
    grounded = [h for h in hits if h["cosine_similarity"] >= MIN_CONFIDENCE]
    if not grounded:
        return []
    return grounded[:5]`,
                },
              },
            ],
          },
        ],
      },
      {
        id: 'rag-m3',
        number: 3,
        title: 'Evaluation Harness & Source Viewer UI',
        description: 'Benchmark Recall@5 on a golden Q&A set and build a crisp citation side drawer.',
        isFreePreview: false,
        lessons: [
          {
            id: 'rag-m3-l1',
            title: 'Automating Retrieval Benchmarks',
            durationMinutes: 15,
            summary: 'Compare chunk size experiments quantitatively before merging prompt changes.',
            sections: [
              {
                heading: 'Measuring Recall@5 & MRR',
                paragraphs: [
                  'Curate 25 question-to-chunk pairs spanning exact error codes, multi-hop procedures, and out-of-scope queries. Run benchmark.py after every chunking tweak and record the score table inside README.md.',
                ],
                codeBlock: {
                  language: 'python',
                  filename: 'benchmark.py',
                  code: `def recall_at_k(golden_pairs: list[tuple[str, str]], retrieve_fn, k: int = 5) -> float:
    hits = 0
    for query, expected_chunk_id in golden_pairs:
        top_ids = [item["id"] for item in retrieve_fn(query, k=k)]
        if expected_chunk_id in top_ids:
            hits += 1
    return round(hits / max(1, len(golden_pairs)), 4)`,
                },
              },
            ],
          },
          {
            id: 'rag-m3-l2',
            title: 'Side-by-Side Citation Highlighting in React',
            durationMinutes: 13,
            summary: 'Let users verify every claim in one click against the original document excerpt.',
            sections: [
              {
                heading: 'Designing High-Trust Answers',
                paragraphs: [
                  'Render clickable bracket citations ([1], [2]) that open the matching passage, page number, and similarity value inside a sleek obsidian side drawer.',
                ],
                bullets: [
                  'Include docker-compose.yml running pgvector/pgvector:pg16.',
                  'Add at least 3 sample Markdown manuals in /samples so reviewers can test immediately.',
                  'Document your Recall@5 benchmark before vs after adding hybrid RRF search.',
                ],
              },
            ],
          },
        ],
      },
    ],
    milestones: [
      {
        id: 'rag-ms1',
        title: 'Structure-Aware Ingestion & pgvector Schema',
        description: 'Ingest PDF/Markdown uploads, extract headings, and store embeddings + tsvector.',
        expectedArtifacts: ['chunker.py', 'vector_schema.sql'],
      },
      {
        id: 'rag-ms2',
        title: 'Hybrid RRF Retrieval Endpoint',
        description: 'Merge dense HNSW similarity and keyword ranking cleanly via FastAPI.',
        expectedArtifacts: ['hybrid_ranker.py', 'main.py'],
      },
      {
        id: 'rag-ms3',
        title: 'Interactive Citation Drawer Frontend',
        description: 'Display grounded answers with clickable page citations highlighting source passages.',
        expectedArtifacts: ['CitationDrawer.tsx', 'SearchView.tsx'],
      },
      {
        id: 'rag-ms4',
        title: 'Golden Set Benchmark Report',
        description: 'Run automated Recall@5 evaluation and document results in README.md.',
        expectedArtifacts: ['benchmark.py', 'README.md'],
      },
    ],
  },
  {
    slug: 'order-payment-ledger',
    title: 'High-Throughput Order & Payment Ledger',
    shortTitle: 'Order & Payment Ledger',
    domain: 'Full-Stack',
    difficulty: 'Intermediate',
    duration: '4 Weeks',
    priceInr: 99,
    enrolledCount: 1940,
    techStack: ['Java', 'Spring Boot', 'React', 'PostgreSQL'],
    summary:
      'Engineer a double-entry financial ledger supporting atomic order settlement, idempotent payment webhooks, reconciliation tables, and an audited React finance console.',
    problemStatement:
      'Updating a mutable balance column directly creates race conditions and impossible audit trails. You will implement an immutable double-entry ledger where every rupee moved produces balanced debit and credit entries guaranteed by database constraints, HMAC-verified webhooks, and reconciliation sweeps.',
    skillsGained: [
      'Double-entry accounting schema with immutable journal entries',
      'Serializable & optimistic concurrency guards against double spend',
      'Idempotent webhook reconciliation & refund reversal flows',
      'Transactional outbox pattern for reliable order notifications',
      'Tabular reconciliation dashboard with audit drilldowns',
    ],
    expectedRepoTree: `payment-ledger/
├── README.md
├── docker-compose.yml
├── db/ledger_schema.sql
├── backend/
│   └── src/main/java/dev/skillenv/ledger/
│       ├── service/PostingService.java
│       ├── service/ReconciliationService.java
│       └── webhook/PaymentWebhookController.java
└── frontend/
    └── src/pages/LedgerConsole.tsx`,
    coverImage: FULLSTACK_IMAGE,
    coverAlt: 'Layered dark architectural planes depicting transactional API and ledger persistence',
    imageVariant: 'zoom',
    modules: [
      {
        id: 'opl-m1',
        number: 1,
        title: 'Double-Entry Ledger Principles',
        description: 'Move from fragile balance columns to auditable immutable journal postings.',
        isFreePreview: true,
        lessons: [
          {
            id: 'opl-m1-l1',
            title: 'Zero-Sum Journal Entries & Minor Units',
            durationMinutes: 14,
            summary: 'Store all currency strictly in paise (BIGINT) and enforce SUM(debits) == SUM(credits).',
            sections: [
              {
                heading: 'Never Use Floating Point for Money',
                paragraphs: [
                  'IEEE-754 floats introduce rounding errors like 0.1 + 0.2 = 0.30000000000000004. Store every INR amount in integer paise (₹99.00 = 9900) and record every movement as an immutable pair of ledger lines that sum to zero.',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'ledger_schema.sql',
                  code: `CREATE TABLE ledger_transactions (
  id              UUID PRIMARY KEY,
  idempotency_key VARCHAR(128) UNIQUE NOT NULL,
  reference_type  VARCHAR(32) NOT NULL, -- ORDER, REFUND, PAYOUT
  reference_id    VARCHAR(64) NOT NULL,
  posted_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ledger_entries (
  id              UUID PRIMARY KEY,
  transaction_id  UUID NOT NULL REFERENCES ledger_transactions(id),
  account_id      UUID NOT NULL,
  direction       VARCHAR(6) NOT NULL CHECK (direction IN ('DEBIT', 'CREDIT')),
  amount_paise    BIGINT NOT NULL CHECK (amount_paise > 0)
);`,
                },
                callout: {
                  label: 'Audit Rule',
                  body: 'Corrections never DELETE or UPDATE past entries. Always append a compensating reversal transaction referencing the original transaction ID.',
                },
              },
            ],
          },
          {
            id: 'opl-m1-l2',
            title: 'Preventing Double-Spend Under Concurrency',
            durationMinutes: 13,
            summary: 'Order account row locks consistently to prevent deadlocks during parallel transfers.',
            sections: [
              {
                heading: 'Canonical Lock Ordering',
                paragraphs: [
                  'When transferring between Account A and Account B concurrently in opposite directions, sorting account UUIDs lexicographically before issuing SELECT ... FOR UPDATE guarantees zero deadlocks.',
                ],
                codeBlock: {
                  language: 'java',
                  filename: 'PostingService.java',
                  code: `List<UUID> sortedIds = Stream.of(debitAccount, creditAccount)
    .sorted()
    .toList();
accountRepository.lockAllByIdInOrder(sortedIds);

long sumDebits = lines.stream().filter(l -> l.isDebit()).mapToLong(Line::amountPaise).sum();
long sumCredits = lines.stream().filter(l -> l.isCredit()).mapToLong(Line::amountPaise).sum();
if (sumDebits != sumCredits) {
  throw new UnbalancedTransactionException("Ledger transaction must balance to zero");
}`,
                },
              },
            ],
          },
        ],
      },
      {
        id: 'opl-m2',
        number: 2,
        title: 'Idempotent Webhooks & Outbox Pattern',
        description: 'Handle duplicate gateway retries safely and emit downstream events atomically.',
        isFreePreview: false,
        lessons: [
          {
            id: 'opl-m2-l1',
            title: 'HMAC Signature Verification & Replay Safety',
            durationMinutes: 15,
            summary: 'Authenticate payment gateway callbacks using constant-time HMAC checks.',
            sections: [
              {
                heading: 'Defending Webhook Endpoints',
                paragraphs: [
                  'Compare the computed HMAC-SHA256 digest with MessageDigest.isEqual to eliminate timing side-channels, then insert event_id into processed_webhooks inside the same transaction as the ledger posting.',
                ],
                codeBlock: {
                  language: 'java',
                  filename: 'HmacVerifier.java',
                  code: `public boolean verify(byte[] rawBody, String signatureHex, String secret) {
  Mac mac = Mac.getInstance("HmacSHA256");
  mac.init(new SecretKeySpec(secret.getBytes(UTF_8), "HmacSHA256"));
  byte[] expected = HexFormat.of().formatHex(mac.doFinal(rawBody)).getBytes(UTF_8);
  return MessageDigest.isEqual(expected, signatureHex.getBytes(UTF_8));
}`,
                },
              },
            ],
          },
          {
            id: 'opl-m2-l2',
            title: 'Reconciliation Sweeps & Partial Refunds',
            durationMinutes: 14,
            summary: 'Detect discrepancies between gateway settlement CSVs and internal ledger balances.',
            sections: [
              {
                heading: 'Nightly Balance Proofs',
                paragraphs: [
                  'Expose POST /api/v1/reconciliation/run to compare external settlement rows against posted ledger credits and emit a clear list of matched, missing, and amount-mismatch transactions.',
                ],
                bullets: [
                  'Never mutate an existing order charge on partial refund—append a REFUND transaction.',
                  'Check that cumulative refunded paise never exceeds the original captured payment.',
                  'Log reconciliation exceptions cleanly for finance review.',
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'opl-m3',
        number: 3,
        title: 'Finance Operations Console in React',
        description: 'Render dense tabular ledgers, filterable audit timelines, and safe refund dialogs.',
        isFreePreview: false,
        lessons: [
          {
            id: 'opl-m3-l1',
            title: 'Tabular Alignment & Entry Drilldowns',
            durationMinutes: 12,
            summary: 'Pair monospace tabular numerals with clean debit/credit columns.',
            sections: [
              {
                heading: 'High-Trust Financial Readability',
                paragraphs: [
                  'Right-align every currency column using font-variant-numeric: tabular-nums, format minor units explicitly as ₹99.00, and let operators click any order row to inspect the paired debit and credit journal lines.',
                ],
              },
            ],
          },
          {
            id: 'opl-m3-l2',
            title: 'Stress Testing Balance Invariants',
            durationMinutes: 11,
            summary: 'Hammer the posting API concurrently and assert global net sum equals exactly 0.',
            sections: [
              {
                heading: 'Global Zero-Sum Invariant Query',
                paragraphs: [
                  'Launch 50 concurrent transfer and refund requests in JUnit; finish by executing the audit proof SQL asserting net variance equals exactly 0 paise.',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'audit_proof.sql',
                  code: `SELECT
  COALESCE(SUM(CASE WHEN direction = 'DEBIT'  THEN amount_paise ELSE 0 END), 0) -
  COALESCE(SUM(CASE WHEN direction = 'CREDIT' THEN amount_paise ELSE 0 END), 0)
  AS net_imbalance_paise
FROM ledger_entries; -- Must always return 0`,
                },
              },
            ],
          },
        ],
      },
    ],
    milestones: [
      {
        id: 'opl-ms1',
        title: 'Immutable Double-Entry Schema',
        description: 'Create integer-paise journal tables with zero-sum posting validation service.',
        expectedArtifacts: ['ledger_schema.sql', 'PostingService.java'],
      },
      {
        id: 'opl-ms2',
        title: 'HMAC-Verified Idempotent Webhooks',
        description: 'Accept simulated gateway webhooks safely with duplicate protection.',
        expectedArtifacts: ['PaymentWebhookController.java'],
      },
      {
        id: 'opl-ms3',
        title: 'Reversal Refunds & Reconciliation API',
        description: 'Support full/partial refund reversals and balance-proof audit summaries.',
        expectedArtifacts: ['ReconciliationService.java'],
      },
      {
        id: 'opl-ms4',
        title: 'React Ledger Console & Invariant Tests',
        description: 'Display aligned journal rows with drilldowns plus concurrent balance test suite.',
        expectedArtifacts: ['LedgerConsole.tsx', 'LedgerInvariantTest.java'],
      },
    ],
  },
  {
    slug: 'automated-resume-screener',
    title: 'Automated Resume Screener & Skill Matcher',
    shortTitle: 'Resume Screener & Matcher',
    domain: 'Data/AI',
    difficulty: 'Beginner',
    duration: '3 Weeks',
    priceInr: 99,
    enrolledCount: 3680,
    techStack: ['Python', 'React', 'PostgreSQL'],
    summary:
      'Build a structured resume parsing and transparent job-skill matching tool that extracts experience entities, compares role rubrics, and displays explainable gap reports.',
    problemStatement:
      'Opaque black-box resume ranking frustrates both candidates and hiring engineers. You will build a clean, beginner-friendly NLP pipeline that extracts verified skills, highlights concrete gaps against any job description, and stores historical screening runs in PostgreSQL.',
    skillsGained: [
      'PDF text extraction & section boundary normalization in Python',
      'Taxonomy-backed skill extraction with alias resolution (JS -> JavaScript)',
      'Explainable weighted rubric scoring without black-box opacity',
      'REST API integration between Python FastAPI and React',
      'Accessible comparison tables and printable candidate feedback cards',
    ],
    expectedRepoTree: `resume-matcher/
├── README.md
├── samples/
│   ├── backend_resume.txt
│   └── frontend_resume.txt
├── backend/
│   ├── main.py
│   ├── parser.py
│   ├── matcher.py
│   ├── schema.sql
│   └── taxonomy.json
└── frontend/
    └── src/components/MatchBreakdown.tsx`,
    coverImage: DATA_AI_IMAGE,
    coverAlt: 'Minimalist geometric data node matrix illuminated with restrained electric lime highlights',
    imageVariant: 'offset',
    modules: [
      {
        id: 'ars-m1',
        number: 1,
        title: 'Resume Text Parsing & Skill Normalization',
        description: 'Clean noisy PDF layouts and normalize synonyms into a canonical skill taxonomy.',
        isFreePreview: true,
        lessons: [
          {
            id: 'ars-m1-l1',
            title: 'Canonicalizing Tech Skill Aliases',
            durationMinutes: 12,
            summary: 'Match ReactJS, React.js, and React 19 cleanly against one unified skill entity.',
            sections: [
              {
                heading: 'Why Raw Substring Matching Fails',
                paragraphs: [
                  'Searching blindly for "Java" falsely matches "JavaScript", and "Go" matches ordinary English verbs. Use word-boundary regex compiled from a curated alias map to keep extraction crisp and deterministic.',
                ],
                codeBlock: {
                  language: 'python',
                  filename: 'matcher.py',
                  code: `import re

SKILL_ALIASES = {
    "JavaScript": ["javascript", "js", "es6", "ecmascript"],
    "React": ["react", "reactjs", "react.js"],
    "PostgreSQL": ["postgresql", "postgres", "psql"],
    "Spring Boot": ["spring boot", "springboot"],
}

def extract_skills(text: str) -> set[str]:
    lowered = text.lower()
    matched = set()
    for canonical, aliases in SKILL_ALIASES.items():
        if any(re.search(rf"(?<![a-z0-9]){re.escape(a)}(?![a-z0-9])", lowered) for a in aliases):
            matched.add(canonical)
    return matched`,
                },
              },
            ],
          },
          {
            id: 'ars-m1-l2',
            title: 'Extracting Experience Sections Safely',
            durationMinutes: 11,
            summary: 'Parse education, projects, and work history headings cleanly across common layouts.',
            sections: [
              {
                heading: 'Handling Multi-Column Noise',
                paragraphs: [
                  'Normalize whitespace, preserve line breaks around bullet markers, and expose structured JSON sections so the reviewer UI can link every detected skill back to its original sentence.',
                ],
                codeBlock: {
                  language: 'python',
                  filename: 'parser.py',
                  code: `import re

SECTION_HEADERS = ("skills", "experience", "projects", "education")

def split_sections(raw_text: str) -> dict[str, str]:
    sections: dict[str, str] = {"general": ""}
    current = "general"
    for line in raw_text.splitlines():
        cleaned = line.strip()
        key = re.sub(r"[^a-z]", "", cleaned.lower())
        if key in SECTION_HEADERS:
            current = key
            sections.setdefault(current, "")
            continue
        sections[current] = (sections[current] + "\\n" + cleaned).strip()
    return sections`,
                },
              },
            ],
          },
        ],
      },
      {
        id: 'ars-m2',
        number: 2,
        title: 'Explainable Rubric Matching Engine',
        description: 'Score required vs preferred skills transparently with actionable feedback.',
        isFreePreview: false,
        lessons: [
          {
            id: 'ars-m2-l1',
            title: 'Weighted Required vs Preferred Skill Matrix',
            durationMinutes: 13,
            summary: 'Compute clear coverage ratios separating core requirements from nice-to-haves.',
            sections: [
              {
                heading: 'Transparent Breakdown Formula',
                paragraphs: [
                  'Weight required role skills at 75% and preferred skills at 25%. Return explicit lists for matched skills, missing required skills, and bonus strengths so reviewers understand every point.',
                ],
                codeBlock: {
                  language: 'python',
                  filename: 'rubric.py',
                  code: `def score_candidate(found: set[str], required: set[str], preferred: set[str]) -> dict:
    req_hit = sorted(found & required)
    req_miss = sorted(required - found)
    pref_hit = sorted(found & preferred)
    req_ratio = len(req_hit) / max(1, len(required))
    pref_ratio = len(pref_hit) / max(1, len(preferred))
    score = round((req_ratio * 0.75 + pref_ratio * 0.25) * 100, 1)
    return {
        "score_percent": score,
        "matched_required": req_hit,
        "missing_required": req_miss,
        "matched_preferred": pref_hit,
    }`,
                },
              },
            ],
          },
          {
            id: 'ars-m2-l2',
            title: 'Persisting Screening Runs in PostgreSQL',
            durationMinutes: 12,
            summary: 'Save role templates and historical comparison runs for side-by-side review.',
            sections: [
              {
                heading: 'Clean Relational Design',
                paragraphs: [
                  'Model job_roles and screening_runs tables with JSONB skill breakdown snapshots so hiring teams can compare candidate revisions over time.',
                ],
                codeBlock: {
                  language: 'sql',
                  filename: 'schema.sql',
                  code: `CREATE TABLE job_roles (
  id              UUID PRIMARY KEY,
  title           TEXT NOT NULL,
  required_skills TEXT[] NOT NULL,
  preferred_skills TEXT[] NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE screening_runs (
  id             UUID PRIMARY KEY,
  role_id        UUID NOT NULL REFERENCES job_roles(id) ON DELETE CASCADE,
  candidate_name TEXT NOT NULL,
  score_percent  NUMERIC(5,2) NOT NULL,
  breakdown      JSONB NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`,
                },
              },
            ],
          },
        ],
      },
      {
        id: 'ars-m3',
        number: 3,
        title: 'Interactive Match UI & Gap Report',
        description: 'Build a clean upload/paste workflow with instant visual coverage breakdowns.',
        isFreePreview: false,
        lessons: [
          {
            id: 'ars-m3-l1',
            title: 'Building the Side-by-Side Diff View',
            durationMinutes: 12,
            summary: 'Highlight exact matched and missing terms clearly for rapid human review.',
            sections: [
              {
                heading: 'Readable Feedback Without Visual Clutter',
                paragraphs: [
                  'Present required skill coverage first, followed by concrete recommendations naming the missing tools or project evidence to strengthen. Always pair green/amber cues with explicit text labels.',
                ],
              },
            ],
          },
          {
            id: 'ars-m3-l2',
            title: 'Testing Edge Cases & Packaging',
            durationMinutes: 10,
            summary: 'Test against 5 sample resumes covering frontend, backend, and data roles.',
            sections: [
              {
                heading: 'README & Sample Inputs',
                paragraphs: [
                  'Include anonymized sample resumes in /samples so anyone cloning your repo can verify matching quality in under one minute.',
                ],
                bullets: [
                  'Verify "Java" never falsely triggers on "JavaScript".',
                  'Ensure empty preferred_skills avoids division-by-zero errors.',
                  'Include curl or Swagger UI test examples inside README.md.',
                ],
              },
            ],
          },
        ],
      },
    ],
    milestones: [
      {
        id: 'ars-ms1',
        title: 'PDF/Text Parser & Alias Taxonomy',
        description: 'Extract normalized text and map tech synonyms accurately without false positives.',
        expectedArtifacts: ['parser.py', 'taxonomy.json'],
      },
      {
        id: 'ars-ms2',
        title: 'Transparent Weighted Matching API',
        description: 'Return matched, missing required, and preferred skills over a clean REST endpoint.',
        expectedArtifacts: ['matcher.py', 'main.py'],
      },
      {
        id: 'ars-ms3',
        title: 'PostgreSQL History Storage',
        description: 'Persist job templates and past screening evaluations reliably.',
        expectedArtifacts: ['schema.sql', 'repository.py'],
      },
      {
        id: 'ars-ms4',
        title: 'React Comparison View & Sample Dataset',
        description: 'Build clean gap report interface with 5 sample resumes documented in README.',
        expectedArtifacts: ['MatchBreakdown.tsx', 'README.md'],
      },
    ],
  },
];
