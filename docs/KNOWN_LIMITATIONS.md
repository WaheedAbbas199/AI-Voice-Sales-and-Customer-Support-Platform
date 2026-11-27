# Known limitations (read before relying on this)

**Telephony and voice**
1. No call in this build has reached a phone network. Everything is simulated or mock-tested.
2. Urdu speech recognition and Urdu text-to-speech quality are unmeasured. Test with your own speakers.
3. Turn-based only. No barge-in on a live audio stream; "interrupted" is a flag the console sets for the next line.
4. Browser microphone and voices depend on the browser and OS (Chrome/Edge recommended).

**AI behaviour**
5. The default engine is rule-based. It is reliable for prices, stock, opt-out, handoff and policy lookup, and limited for free conversation. Unrecognised questions get an honest "I don't have verified information" and an inquiry, not an invented answer.
6. The AI evaluation reports 100% on a small hand-written set whose failures were fixed during development. Treat it as a regression guard, not a production accuracy figure. Ollama/Qwen3 was not run here.
7. Retrieval uses hashed n-gram vectors and BM25. It handles small policy sets well; large or paraphrase-heavy corpora need a real embedding model and pgvector.
8. Lead classification is a transparent point score (interest, buying intent, email, timeline, budget), not a trained model.

**Platform**
9. Provider settings saved in the UI are stored per organization, but the running server reads active providers from environment variables.
10. Access tokens live in localStorage; moving to httpOnly cookies is recommended before public launch.
11. Rate limiting and live events are in-process (single instance).
12. Campaign dispatch is explicit (button or `SCHEDULER_ENABLED=true`), with simulated customers; there is no distributed job queue.
13. SQLite is the tested database. PostgreSQL support is by configuration and migrations that run on SQLite, and has not been run against a PostgreSQL server here.
14. Opt-out phrases are matched by keyword lists in English, Urdu script and Roman Urdu; unusual phrasings may be missed, so keep a human review of calls.
15. Compliance features support lawful calling but are not legal advice. Check consent, caller ID, recording and calling-hour rules where you operate.
