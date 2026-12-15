# Repairing Operational Ontologies for Malaysian Procurement RAG

**Research manuscript and pilot report.** Evidence is limited to the explicitly described corpus, answer distribution and comparator implementations. No universal or statistical superiority claim is made.

## Abstract

Public procurement records represent a tender across notices, award tables and amendments. Similar-looking labels can refer to different events, and an answer can cite a real source while returning the wrong date. We test a compact, reviewable ontology repair that uses evidence-backed counterexamples to split a generic date field into procurement event roles. In a 50-question bilingual pilot from four held-out tender IDs, the repaired method returned the expected value and evidence (or the expected abstention) in 50 cases. It tied a hand-typed reference, exceeded scoped lexical BM25 and source-first lexical retrieval (44 of 50 each), and exceeded a deliberately flattened schema (28 of 50). This curated reproducibility result is not a blinded estimate of performance on general Malaysian enterprise QA.

## Research question

Does a schema repair inferred from witnessed failures improve supported answers over heterogeneous records, without reducing correct abstentions or breaking already correct behavior? The first experiment isolates whether distinguishing date roles helps when the same tender has a document-sale close date, advertised bid close date, project start and planned completion. It does not yet establish general automatic business ontology induction.

## Data and method

The [corpus](../data/corpus.json) stores selected public facts, not complete documents. Provenance joins a tender's normalized identifier to a specific official source and field. The main development case is [KKR tender JKR/CKUB/23568/2026](https://www.kkr.gov.my/ms/node/157946) plus the [JKR award register](https://tender.jkr.gov.my/kenyataan/tender/berjaya?sort=-tarikhmulaprojek). The notice's document-sale deadline differs from the advertised submission deadline; the award register contains a separate project start and award amount. Held-out IDs cover a different road project ([JKR/CKUB/23641/2026](https://www.kkr.gov.my/ms/node/157954)), a JKR notice-only case, an award table case and a Johor addendum PDF. The user cannot infer final payment from award price or the effective deadline from an addendum flag.

The prototype resolves an exact identifier or a validated alias and then classifies a bounded question into an intent. The flat ontology maps date-like fields to one key. Six development pairs for one tender produce collisions: the same flat key would have to return two distinct cited values. A small library of candidate schema edits supplies a reusable event-role split when such a collision is witnessed. Human review is represented by a separate, committed schema artifact; the public Worker cannot promote a proposal. Conflicting exact values or lack of suitable proof cause abstention. All answer modes use the same hand-normalized corpus; the pilot does not measure document parsing quality.

## Comparators and results

`npm run bench` evaluates the frozen [gold set](../data/gold.json); `npm run bench -- --write` regenerates [row-level predictions](../evaluation/results.json). There are 38 answerable and 12 unverified cases. A case is correct only if status and normalized value match and the necessary evidence ID is cited when answerable. Each underlying test intent has one Malay and one English phrasing. Reported counts are descriptive, not independent trials.

| Executable method | Correct / 50 | Correct cited answers / 38 | Correct abstentions / 12 | Answers returned |
| --- | ---: | ---: | ---: | ---: |
| lexical | 44 | 36 | 8 | 42 |
| hierarchical | 44 | 36 | 8 | 42 |
| static | 28 | 16 | 12 | 38 |
| repaired | 50 | 38 | 12 | 38 |
| typed-reference | 50 | 38 | 12 | 38 |

Lexical BM25 ranks evidence rows within an identified tender. The source-first baseline ranks sources by aggregate lexical scores before selecting within a source. Neither is a published product implementation. The static ablation deliberately collapses event roles; it measures the impact of that modeling choice, not general graph quality. The hand-typed reference models all date roles directly and shares the same classifier. The repaired model ties that reference. Against either text baseline, it recovers two exact cited answers and avoids four unsupported returns; counts are from this one seed corpus. Against a strong manual model, this pilot demonstrates parity in answers, not reduced human effort; effort was not timed.

## Related work and comparisons not yet run

- [Lewis et al., Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks, NeurIPS 2020](https://proceedings.neurips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html) uses external dense document retrieval and a generator. [BEIR, Thakur et al., 2021](https://arxiv.org/abs/2104.08663) establishes BM25 as a meaningful baseline and compares dense/lexical families. For this prototype, use exact IDs plus scoped lexical retrieval first; evaluate dense and hybrid against raw multilingual sources later. No dense or hybrid numbers are reported here.
- [Microsoft GraphRAG, Edge et al.](https://arxiv.org/abs/2404.16130) builds graph communities and summaries for global corpus questions. [HippoRAG, Gutiérrez et al., NeurIPS 2024](https://arxiv.org/abs/2405.14831) uses knowledge graphs with Personalized PageRank for multi-hop retrieval. Test them on genuine cross-agency, multi-hop questions with matched inputs and token budgets. Our flat schema ablation is neither system.
- [PageIndex, VectifyAI](https://github.com/vectifyai/PageIndex) is reasoning-based, vectorless document-tree retrieval. [RAPTOR, Sarthi et al., ICLR 2024](https://arxiv.org/abs/2401.18059) builds a recursive summary hierarchy. A two-step source-first lexical comparator is neither PageIndex nor RAPTOR. The official PageIndex engine should be tested on actual long PDFs rather than benchmarked with an oracle document or hand-curated snippets.
- [LedgerRAG](https://www.mdpi.com/2079-9292/15/7/1376) already tracks claims, source authority and time; freshness and unseen amendments are an extension rather than an established result here. [Palantir AI FDE](https://www.palantir.com/docs/foundry/ai-fde/modes-and-capabilities) can create or edit ontology objects, links and actions. [OntoExtend](https://journals.sagepub.com/doi/10.3233/SSW260011) uses requirements and retrieval for ontology extension. [CQ4OE](https://arxiv.org/abs/2609.26029) benchmarks ontology generation from competency questions. This study tests a narrower trigger: observable collisions in source-backed business questions.
- [ALCE, Gao et al., EMNLP 2023](https://aclanthology.org/2023.emnlp-main.398/) motivates scoring citation correctness/completeness separately from raw answer quality. Here, exact provenance IDs and abstentions are scored deterministically instead of using an LLM judge.

## Limitations and next experiment

The snapshot is small, and original PDFs or workbooks are not ingested by the app. Some cases share publishers and phrasing. The gold set comes from the same authored facts as the retrieval corpus, lexical vocabulary overlaps the authored question templates, and the implementation was inspected on this pilot (including fixing an ambiguity between “advertised submission deadline” and “was advertised”). Therefore treat it as a smoke benchmark, not a pristine hold-out. It does not measure ontology authoring effort, native spreadsheet/PPTX parsing, temporal access control, scalability, or cross-agency generalization. Not verified means missing support in this snapshot, not that a contract or amendment does not exist.

Next freeze code and build an independently annotated corpus using untouched notices/awards/amendments, including KKM, MBSP and another JKR family. Hold out publisher/template families and their paraphrases, and evaluate with public URLs and exact page/field anchors. Match coverage and cost, use a common answerer to compare retrieval, separate machine-generated from natural perturbations, and report paired intervals clustered by tender family. Run actual hybrid/GraphRAG/PageIndex implementations only with the common corpus and a documented scope. Measure author time and regression failures. Preregister a practical improvement threshold before opening the final split. Only then make a bounded “best for this workload” claim if the result holds.
