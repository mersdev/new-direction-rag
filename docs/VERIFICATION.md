# Verification record

Tested the source from commit [0438aa2](https://github.com/mersdev/new-direction-rag/commit/0438aa2ffdfce419d1d04efb773e738ebce93386) with Node 24.24.0 and Cloudflare Wrangler 4.173.1.

- `npm test`: 10 tests passed. This covers collision witnesses, bilingual routing, abstention, conflicting values, published result parity, Worker handler responses and the adapter with a test D1 binding.
- `npm run bench`: reproduced all 50 pilot questions. The repaired ontology and hand-typed reference tied at 50/50; both lexical baselines scored 44/50 and the flattened-date ablation scored 28/50.
- SQLite seed loaded twice with 48 evidence rows and no foreign-key violations. Wrangler's local D1 accepted the seed (70 commands).
- Wrangler deploy dry run succeeded with three static assets, default non-AI configuration, and 6.60 KiB gzip Worker upload. No remote upload or deployment was performed.
- The full Wrangler local HTTP server could not start in the test environment: `uv_interface_addresses returned Unknown system error 1`. The Worker handler tests and local D1 seed check are independent; an end-to-end HTTP smoke test on Cloudflare or a local machine remains outstanding.

The numbers are for a small, curated regression pilot, not a head-to-head against production GraphRAG, PageIndex, or hybrid retrieval. See [the manuscript](THESIS.md) for comparators, provenance and limitations.
