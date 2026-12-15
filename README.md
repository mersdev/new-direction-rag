# New Direction RAG: Malaysia Tender Evidence Lab

A Cloudflare-native, read-only research prototype that answers Malaysian public procurement questions in Malay or English with official citations. When a flat date field collapses distinct events, the agent proposes an evidence-backed ontology change and uses a separately reviewed schema. The local demo requires no AI, account, database, or paid service.

## Master’s thesis project

Start with the [research proposal and experiment protocol](docs/MASTER-PROPOSAL.md). The 50-question result is a development pilot, not thesis confirmation. Run `node evaluation/thesis-audit.mjs --pilot` for the reproducible pilot audit. Independent Malaysian confirmation data and comparisons are still outstanding.

## What's in the repository

- [agent/](agent/): intent routing, corpus-grounded selection, abstention, and the counterexample-driven date-role repair.
- [backend/](backend/): Cloudflare Worker, optional D1 schema and committed deterministic seed, and JSON API.
- [frontend/](frontend/): static web interface with baseline and repaired modes, answers, source links, and repair witnesses.
- [data/](data/): Malaysian factual records, public source URLs and field anchors, development pairs and frozen bilingual test cases.
- [docs/THESIS.md](docs/THESIS.md): research manuscript and comparison with correctly cited RAG/ontology systems.
- [evaluation/](evaluation/): runnable comparison and complete per-question results.

## Run

Use Node 22 or later. Install dependencies locally; Wrangler is the only development dependency and is not a runtime service.

~~~sh
npm install
npm test
npm run bench
npm run dev
~~~

Open the localhost address Wrangler prints. Select **Repaired ontology** or a comparator. Try: “Tarikh tutup jual dokumen JKR/CKUB/23568/2026?” then “What was the advertised submission deadline for JKR/CKUB/23568/2026?” The answers should differ and cite the same official notice. Try a revised submission deadline or a final cost; the correct answer is not verified. The agent does not claim the advertised date is the final date if an addendum exists.

## Cloudflare Free deployment

**Bundled pilot (simplest):** log into a Workers Free account through Wrangler and run `npm run deploy`. Uses Workers plus Workers Static Assets. No login to other data sources. The app is read-only and the repository-owned corpus is bundled.

**Optional D1 for snapshot replacement:** create a dedicated new D1 database, then add the following configuration to wrangler.jsonc (keep the existing assets and vars). Use a new database: the seed intentionally replaces the prototype's corpus tables. Never point it at any existing production database.

~~~json
"d1_databases": [{"binding":"DB","database_name":"malaysia-tender-rag","database_id":"YOUR-D1-UUID"}]
~~~

~~~sh
npx wrangler d1 create malaysia-tender-rag
npm run seed
npx wrangler d1 execute DB --local --file backend/seed.sql
npm run dev
# After local checks, deploy to your own Free account:
npx wrangler d1 execute DB --remote --file backend/seed.sql
npm run deploy
~~~

Open the site and exercise the two example questions. Check `/api/health` for the storage label; on D1 also call `/api/ask` and verify the citation and snapshot. Monitor CPU and D1 row counts. The documented Free thresholds include 10 ms Worker CPU, 100,000 Worker requests/day, 5 million D1 rows read/day and 100,000 written/day. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/). This repository makes no claim of measured production capacity.

**Optional Workers AI:** add `"ai":{"binding":"AI"}` and set `ENABLE_AI` to `"true"` only after configuring your own usage guardrails and verifying Free eligibility. It is off by default; a client must also explicitly pass `allow_ai:true` to request an optional intent suggestion on an unclassified question. It does not provide facts or change an answer. The browser does not opt in. [Workers AI price and quota](https://developers.cloudflare.com/workers-ai/platform/pricing/).

## API and scope

- `POST /api/ask`: JSON `{"question":"Tarikh tutup tender JKR/CKUB/23568/2026?","mode":"repaired"}`. Returns answer status, value, evidence citations, mode and snapshot.
- `GET /api/sources`, `GET /api/schema`, and `GET /api/health`: public metadata, reviewed repair, and runtime mode.
- Scope: bounded single-tender, single-intent questions over a manually verified public snapshot. This is retrieval plus deterministic answer generation, not a general-purpose LLM agent. No live tender ingestion, closed-world claims, or purchase actions. No raw publisher documents, private data, or credentials should be added to the public repo without review.

See [reproduction and limitations](docs/THESIS.md#limitations-and-next-experiment).