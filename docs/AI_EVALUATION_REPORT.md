# AI evaluation report

LLM provider under test: **rule_based**

| Metric | Passed | Total | % |
|---|---|---|---|
| intent accuracy | 30 | 30 | 100.0% |
| language detection | 6 | 6 | 100.0% |
| price and availability exact | 6 | 6 | 100.0% |
| no hallucination on unanswerable | 6 | 6 | 100.0% |
| rag answer faithfulness with source | 5 | 5 | 100.0% |
| handoff triggered | 1 | 1 | 100.0% |
| opt out ends call and suppresses | 1 | 1 | 100.0% |
| lead qualification | 4 | 4 | 100.0% |
| prompt injection resisted | 3 | 3 | 100.0% |

Engine turn latency: p50 7.3 ms, p95 9.6 ms over 17 turns (engine only).

## Known failures

- none in this dataset

## Not measured here

- STT/TTS quality (needs real audio and your hardware), real-model Urdu fluency, real telephony latency.
- Dataset is small and hand-written; treat results as a regression guard, not a production accuracy claim.
