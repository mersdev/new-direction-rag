# Counterexample-Guided Ontology Repair for Evidence-Grounded Question Answering on Malaysian Public Procurement

**Status:** MSc by Research proposal and pre-registration draft. This has not been submitted, approved, registered, or examined by a university. The existing [pilot manuscript](THESIS.md) and [verification record](VERIFICATION.md) document preliminary work, not final thesis results.

## Abstract

Malaysian procurement records are split across notices, result tables and amendments. Similar labels can refer to distinct events: the deadline to buy documents, the advertised submission deadline and the legally operative deadline after an amendment. This project will test whether a system can use pairs of independently verified questions that require different answers to identify a missing distinction in its operational ontology, select a small repair, and improve citation-grounded answers without increasing unsupported responses. The main experiment will compare a frozen repair policy with matched retrieval and ontology baselines on independently annotated Malaysian sources. The deployment artifact remains a read-only Cloudflare Worker.

## Research gap and questions

[OntoExtend](https://journals.sagepub.com/doi/10.3233/SSW260011) already extends ontologies based on competency questions. [CQ4OE](https://arxiv.org/abs/2609.26029) evaluates ontology generation against question-derived requirements. [GraphRAG](https://arxiv.org/abs/2404.16130) and [PageIndex](https://github.com/vectifyai/PageIndex) target retrieval and organization in different ways. The contribution here is narrower: use an observed **collision** (two source-backed cases are indistinguishable under the present model but have different correct answers) to select a reviewable schema edit, and test whether the edit transfers. Do not count a parser error, entity mismatch or missing document as proof of an ontology defect.

- **Primary question:** Does counterexample-guided repair improve exact, citation-supported answers and correct abstentions on unseen procurement families versus the best eligible automated comparator chosen on development data?
- **Secondary questions:** How does it compare with a hand-modeled operational ontology? Which collisions are fixed without breaking previously correct answers, and how much human review and schema growth does it require?
- **Falsification:** If the gains disappear on independently authored cases, are matched by a simple mapping fix, or require enough manual labeling to remove the practical benefit, report that result and narrow the claim.

## Corpus and annotations

Use dated snapshots of original public KKR/JKR notices/results, independently verified addenda where accessible, and separately identified transfer sources such as KKM and MBSP. Record the tender ID, publisher, document family/template, version, original locator, hash and rights. A tender-number match is not evidence of an amendment's contents. Record unavailable or ambiguous evidence explicitly. Do not bypass sign-in, publish private records, or redistribute source binaries without suitable permission.

Develop on the existing seed and additional authorized development families. Reserve source families and every language or formatting sibling for one split only. The current 50 items are **pilot only** and cannot enter confirmation. Ask two reviewers to label supported, insufficient and conflicting cases without seeing model output; adjudicate disagreements and log decisions. For the audit CLI's first supported metric, unresolved conflict is scored as “not publicly verified,” while its subtype can be reported in a separate annotation column. Match BM/English paraphrases by underlying intent. Do not use questions written from the final retrieval index labels as the only final test. Target at least 30 independent tender/document-family clusters for planning, then revise the target with a supervisor using pilot disagreement rates and available sources before any confirmation scoring.

## Method and comparison

1. Publish the ingest specification. Preserve business event type, source authority and date semantics. Freeze the same normalized evidence for all primary systems; independently score extraction and linkage on a raw-document subset.
2. Implement an edit library that can introduce scope, split an event type, or qualify a relationship. The current implementation covers one type split and serves as the baseline for engineering, not proof of a general ontology learner. Keep a trace of each proposed edit, verified witnesses, mapping evidence, rejection reason and regression results.
3. Compare lexical BM25, a genuinely implemented dense/hybrid baseline, a requirements-driven extension, the repaired method and a hand-modeled reference. Use an unchanged alternative without counterexamples, and a mapping-only repair with equal evidence and review effort. Fix the answerer, corpus, access scope and scoring rules across controlled tests. GraphRAG and PageIndex should only receive numerical comparisons if the actual systems were run fairly on a task they support. The existing source-first lexical implementation is not PageIndex.
4. Freeze the code revision, corpus and gold hashes, chosen comparator, exact scoring rules and practical margin before running independent confirmation. Primary endpoint: normalized correct answers with admissible citations, including correct abstentions on missing evidence. Report answerable accuracy, abstention, coverage, mixed-format errors, repairs that introduce regressions, review effort, cost and latency separately. Compare matched predictions using bootstrap resampling by source family; do not treat translations of one item as independent. Report mixed or negative findings and avoid an industry-wide superiority claim.

## Reproduction and audit

- Run `npm test` and `node evaluation/thesis-audit.mjs --pilot`. The pilot command labels output as non-confirmatory and reports no confidence interval.
- For future confirmation, put `corpus.json`, `gold.json` and `manifest.json` in an independently controlled directory. Use the pilot corpus/evaluation schema as a starting point; every confirmatory question also needs a `family` field. The first audit scores the current bounded intent set. Extend it for approved new resolution types before freezing.
- The manifest requires `track: "confirmatory"`, `known_pilot_used_for_confirmation: false`, `code_revision`, `corpus_sha256`, `gold_sha256`, `primary_baseline`, `development_families`, `confirmation_families`, and `minimum_families`. Run `node evaluation/thesis-audit.mjs --confirmatory /path/to/frozen-set`. The tool checks metadata, IDs, hashes and grouping; it cannot establish human independence or novelty. The currently executable baselines are narrower than the planned comparisons. Extend and freeze the runner before using newly implemented comparators in confirmation.
- Keep author contribution and AI-use logs, source decisions, reviewed labels and negative results. The applicant must be able to explain and reproduce the work. Discuss use of pre-enrollment work, AI disclosure, data/ethics review and IP with a supervisor before formal submission. Do not treat this public proposal as university approval.

## Milestones

1. **Proposal review:** Agree on the question, permissible pre-enrollment work, evaluation scope, rights and evidence access with a supervisor.
2. **Development:** Expand the Malaysian corpus, implement at least two additional meaningful repair types and stronger baselines, and run an annotation pilot.
3. **Freeze and confirmation:** Lock the protocol and environment; run the independent benchmark once and analyze uncertainty, failures and costs.
4. **Write and defend:** Report results against the original questions, archive reproducible materials, and adapt the manuscript to the university's requirements.
