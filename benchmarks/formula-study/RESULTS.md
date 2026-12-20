# Four workflows tied on the 45-formula study

Each of twelve fresh sessions submitted all three catalogs before the deadline. Every agent passed every hidden case, preserved all prior successes and restored 39 previously failing calculations out of 45. There were no timeouts, exclusions or retries. No coding advantage was measured here.

| Agent workflow | Round 1 | Round 2 | Round 3 | Hidden outputs correct | Lost starter cases |
| --- | ---: | ---: | ---: | ---: | ---: |
| Plain Node | 45 | 45 | 45 | 16,200/16,200 | 0 |
| With fast-check 4.3.0 | 45 | 45 | 45 | 16,200/16,200 | 0 |
| With Vitest 4.0.18 | 45 | 45 | 45 | 16,200/16,200 | 0 |
| With Mr Bugsy | 45 | 45 | 45 | 16,200/16,200 | 0 |

There are 5,400 distinct hidden cases per workflow repeated across three runs. Multiple agents reported alternative rounding rules that fit the supplied examples. Passing every test does not establish correctness on arbitrary inputs. The result includes each agent's own scripts. The shipped two-pass search was refined after this trial, using the visible examples, and differs from the frozen version.

[Scoring rules](PROTOCOL.md) were registered at 8aeabf9. The judge and search were frozen at 91af775. The original exporter accidentally copied only three of the four waves. The fourth wave was included in bfce804 before any hidden scores were collected. No submissions were rewritten. The published sources include the frozen [manifest](manifest.json), [submissions](submissions), [timing](submissions/timing.json) and [results](results.json). From a trusted checkout use `node benchmarks/formula-study/compare.mjs` to reproduce the scores with Node 24. Replaying saved solutions is distinct from reproducing live model responses.

Timing was enforced from scheduled local dispatch timestamps using a filesystem watcher polling about every 300 milliseconds. Allow a few seconds of dispatch skew. Each session had ample remaining time when it submitted. Access restrictions were instructions, not a security boundary. Use of assigned tools was reported by the coding agents.
