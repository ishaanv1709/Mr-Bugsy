# Workbook trials

**Tie on both workbooks, with and without names.** Every workflow repaired all 352 previously failing formulas and preserved the other 48 in each condition. Neither preregistered comparison produced a lead.

| Workflow | Named finance | Named operations | Alias finance | Alias operations |
| --- | ---: | ---: | ---: | ---: |
| Starter | 24/200 | 24/200 | 24/200 | 24/200 |
| Plain Node | 200/200 | 200/200 | 200/200 | 200/200 |
| With fast-check | 200/200 | 200/200 | 200/200 | 200/200 |
| With Vitest | 200/200 | 200/200 | 200/200 | 200/200 |
| With Mr Bugsy | 200/200 | 200/200 | 200/200 | 200/200 |

Each cell counts formulas passing 80 unseen outputs each. Finance started at 4,811/16,000 exact outputs, operations at 3,921/16,000. Every submitted cell reached 16,000 with no loss of starter cases. Each workflow also passed the 9,600 public examples per condition. The same cases were used twice. The alias condition only changed row order and labels. It is a stress test, not independent replication. Repeated structures allowed agents to infer rules and normalize groups. Matching all examples cannot settle every possible threshold.

## How to audit

Run from a trusted checkout with Node 24 after `npm ci --ignore-scripts`. The masked replay also reconstructs each mapping and verifies the raw-to-restored submissions.

    node benchmarks/workbook-study/compare.mjs
    node benchmarks/workbook-study/compare.mjs --masked
    node scripts/replay-repairs.mjs

The scorer checks the original manifest, counts only fresh cases for the primary metric and reports public accuracy separately. [Named scores](results.json) and [alias scores](masked-results.json) include gained and lost cases and the verdict against each comparator. See [saved named files](submissions), [raw and restored alias files](masked-submissions) and [label conversion](mask.mjs). The original inputs and formerly private cases are now public. Replaying these answers is distinct from a new blind study.

The [protocol](PROTOCOL.md) was committed in e27a2eb, the search in e894118 and the judge in 116b451. [Label substitution](MASKED.md) was registered after seeing early reports of visible-example agreement and before private scoring. Its deterministic mappings and input hashes were frozen at c4645ab. Named entries were sealed in db18148 and alias entries in 7de93c1. Both were scored only after all submissions were sealed.

Each of the 16 fresh sessions ran on Windows with Node 24, the same inherited model, four minutes across two files, no network or oracle, and independent folders by instruction. At most two coding agents ran concurrently. The watcher recorded file modification times against approximate scheduled dispatch times. All entries were saved early. There were no exclusions or retries. The judge validates grammar and metadata. A separate review flagged no new branching or disproportionate growth. This is a heuristic check against hardcoding.

Every agent reported using the assigned tools. Each could write custom scripts. The named operations agent using Mr Bugsy began editing its second file before the tool finished reading the batch. Its tool report is not a valid standalone baseline. Only final first-submission formulas were scored. The results apply to agents with tools and their own scripts. They say nothing about a standalone solver's accuracy, human outcomes, speed, or commercial coding products.
