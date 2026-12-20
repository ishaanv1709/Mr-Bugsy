# What did Mr Bugsy catch beyond unaided tests?

Across three unaided suites, adding the generated checks caught **23 additional regression runs**. Missed runs dropped from 29 to 6, a 79.3% reduction. This measures regression sensitivity on synthetic applications with a trusted baseline. Initial coding accuracy tied.

| Original suite | Alone | With guard | Extra detections | Neutral alerts |
| --- | ---: | ---: | ---: | ---: |
| A1 | 28/40 | 37/40 | 9 | 0/8 |
| A2 | 29/40 | 38/40 | 9 | 0/8 |
| A3 | 34/40 | 39/40 | 5 | 0/8 |
| Pooled | 91/120 | 114/120 | 23 | 0/24 |

The **same 40 distinct changes** were run three times. Detection rose from 75.8% to 95.0% (+19.2 percentage points). Together, the unaided suites detected 35 distinct changes. At least one augmented suite detected each of the 40, with six misses across individual runs. None rejected the correct reference or any of the eight neutral refactors. All original agent solutions passed their corresponding guards.

| Workflow | Alone | With guard |
| --- | ---: | ---: |
| Invoice allocation and refunds | 14/30 | 27/30 |
| Room scheduling | 25/30 | 29/30 |
| Inventory fulfillment | 28/30 | 29/30 |
| Metered usage | 24/30 | 29/30 |

All three unaided suites missed a scheduling change where resizing a reservation in the same room stopped waitlist promotion. Other misses included treating backdated invoices as due today and using submission time for late usage corrections. [Inspect every observed outcome](drift-results.json).

## How to replay

With Node 24+ and installed dependencies, run `node bin/repair.mjs demo` from the project root. A temporary directory is used for all generated implementation variants. No AI key or browser is needed. The CLI reconstructs each guard from the original tests, verifies the [frozen guard hashes](guards.json), checks the unmodified implementations and compares all outputs to the published results.

1. The [first protocol](PROTOCOL.md) was recorded in commit 7942e96. The independent judge designed [four event processors](public/README.md), 48 hidden scenarios and 12 seeded behavioral changes. Separate fresh agents received the same [assignment](TASK.md) with 12 minutes per agent. Three worked unaided. Three received the repair kit from 798a4e1, its documentation and its plan output for the public specification. Within-pair start order was B1/A1, A2/B2, A3/B3. The six [submissions](submissions) were frozen before judging. The [original artifacts](private.sha256) are now public.
2. [First comparison](results.json) reached the ceiling. Both arms passed 144/144 scenario runs, and both caught 36/36 seeded regressions. The [supplementary operator analysis](sensitivity.json) also tied at 152/153 assertion detections in each arm. One non-assertion error received no credit. Reproduce with `node benchmarks/blind-repair/compare.mjs` and `node benchmarks/blind-repair/sensitivity.mjs`.
3. The [second protocol](DRIFT.md) was recorded before measuring a different capability. A separate critic with access to only the public requirements and trusted reference created [40 semantic changes and eight neutral refactors](drift/manifest.json) with [witness inputs](drift/witnesses.json). The tool used only observed inputs of A1, A2 and A3 and the trusted reference. No agent rewrote the tests. The [generator](../../src/guard.js) and three guard digests were fixed at 2dc121f before inspecting the new changes. The 16,539 characterization cases vary identity, timing, order, missing steps, references and quantities. No hidden examples were supplied to the generator.
4. Each original suite ran unchanged, followed by its additional guard on the same module versions. Detection required an assertion failure. We counted no crashes or timeouts as detections. All three pairs improved, with no new false alarms. The predeclared threshold was ten percentage points and at least two improved pairs.

## Interpretation

This demonstrates the value of **adding characterization tests to a working release**. Both the extra tests and the trusted baseline matter. It does not demonstrate superior first-pass repairs or compare against an unaided agent explicitly tasked with generating an equivalent differential testing system. The samples are small, repeated and AI-authored. A trusted snapshot can preserve a preexisting defect, and an intentional product change can require a guard update. Review newly failing examples against business requirements.
