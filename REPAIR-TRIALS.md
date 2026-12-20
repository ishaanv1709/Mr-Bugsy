# Could agents repair more on their first submission?

## Reproduce every saved result

From a trusted repository checkout with Node 24 and dependencies installed (npm ci --ignore-scripts), run `node scripts/replay-repairs.mjs`. It checks all saved scores against the submitted code, including the two workbook conditions. These comparisons are separate experiments with different tasks. Read them individually.

## Time to a correct first submission

**Timing criterion met. Accuracy tied.** Each agent submitted exactly once. Every workflow repaired 64/64 damaged contracts, preserved 8/8 controls and got 11,520/11,520 unseen quotes right. The starting settings matched 1,299 quotes. No losses. All submitted within the 240 second limit. In these two fresh synthetic shipping migrations the agents using Mr Bugsy finished 60–69% sooner than each other workflow (rounded).

| Workflow | East seconds | West seconds | East time saved by Bugsy | West time saved by Bugsy |
| --- | ---: | ---: | ---: | ---: |
| Plain Node | 45.562 | 37.017 | 28.527 | 23.009 |
| fast-check | 46.460 | 44.945 | 29.425 | 30.937 |
| Vitest | 43.274 | 41.377 | 26.239 | 27.369 |
| Mr Bugsy | 17.035 | 14.008 | — | — |

The [protocol](benchmarks/dispatch-study/PROTOCOL.md) at a51ac27 set a 20% threshold against each workflow in both batches before data creation. Frozen inputs and runner at 4e3f3c7. [Submissions and timestamps](benchmarks/dispatch-study/submissions) locked at 9c71ae4 before [scoring](benchmarks/dispatch-study/results.json). The runner starts immediately before releasing instructions and records receipt by polling at 25 ms. Times include tool and inference latency. Replays recompute correctness and margins from saved submissions and clock records. They cannot reproduce elapsed time itself.

One fresh session per cell. No estimate of statistical significance. The specialist tool already knows the pricing model. Testing libraries serve different purposes. This speed result does not demonstrate better accuracy, general coding speed or superiority over commercial products.

## Shipping migration

**Accuracy tie.** The starter matched 1,279 of 11,584 unseen quotes. Eight independent agent sessions covered two synthetic catalogs and four workflows. All saved entries were valid. Each workflow restored all 36 broken parcel contracts and 32 broken freight contracts, preserved four controls per catalog and lost zero previously correct quotes.

| Workflow | Parcel exact | Freight exact | Parcel save (s) | Freight save (s) |
| --- | ---: | ---: | ---: | ---: |
| Node | 6400/6400 | 5184/5184 | 77 | 84 |
| fast-check | 6400/6400 | 5184/5184 | 57 | 57 |
| Vitest | 6400/6400 | 5184/5184 | 78 | 72 |
| Mr Bugsy | 6400/6400 | 5184/5184 | 29 | 23 |

Save times describe the last file modification relative to scheduled dispatch, rounded up. Agents could continue verification afterward. One run per cell, variable scheduling and tool overhead. Timing was not a winning criterion. No speed or accuracy superiority inferred.

The [protocol](benchmarks/carrier-study/PROTOCOL.md) and solver were frozen at 2479318, independent inputs and scorer at 0cef182 and submissions at 4b582f5. [Scores](benchmarks/carrier-study/results.json) and [clock records](benchmarks/carrier-study/submissions/timing.json). On the separate development pilot only 44 of 50 contracts matched all fresh samples. Clean historical prices, known equations and rich boundary examples simplify the task. Results do not extend to arbitrary rate sheets or noisy data.

## Workbook migration

Each agent workflow repaired 352 broken calculations and preserved 48 correct ones over 32,000 unseen cases with no regressions. Replacing labels produced the same tie on the same data. These are first submitted agent solutions, including their own scripts. [All results, timing and limitations](benchmarks/workbook-study/RESULTS.md).

## Formula migration

Twelve sessions, three per arm, each repaired 39 calculations and preserved six across 5,400 unseen examples. That is a four-way tie repeated three times. The agents could write their own helpers. [All session details](benchmarks/formula-study/RESULTS.md).

## Original 0.11.0 comparisons

**One lead against plain Node on migrations. No outright win against the assisted workflows.** These are first-submission scores after agents could test their own solutions. This is a small exploratory comparison on synthetic tasks, with one fresh coding agent per workflow per row. Exact output earns one point. A missed case earns zero.

| Independent judge | Starter | Plain Node | fast-check | Vitest | Mr Bugsy |
| --- | ---: | ---: | ---: | ---: | ---: |
| Migration, 216 cases | 49 | 202 | 216 | 216 | 216 |
| Policy, 1,000 calls per catalog, 7,009 cases | 2,272 | 7,009 | 7,009 | 7,009 | 7,009 |
| Same policy judge, 400 calls per catalog | 2,272 | 7,009 | 7,009 | 7,009 | 7,009 |
| Invoice recovery, 1,112 cases | 181 | 1,112 | 1,112 | 1,112 | 1,112 |

Every agent preserved all originally passing cases. All used their assigned tools, could write arbitrary offline Node helpers, and received no private score feedback before submission. Tool use is agent-reported. The comparisons measure the entire workflow including custom scripts. The two named testing libraries are general JS tools, with no built-in requirement to generate repairs. No commercial coding assistant, human or hosted SaaS competitor was measured. Each agent inherited the same model. The plain arm had built-ins only. Assisted arms added fast-check 4.3.0, Vitest 4.0.18 or the corresponding local repair engine. The tools were installed before offline work. Directory separation was by instruction. Dispatch times were recorded to approximate local seconds, enforced on final file timestamps. All submissions were early. No case was removed or weighted.

## What happened

- Migration used black-box access to the approved behavior. All agents passed 72/72 on both ledger and warehouse. On subscriptions, plain Node passed 58/72, every assisted agent 72/72. The plain solution treated zero coupon limit as no discount. The approved fixture used zero for an uncapped discount. The 14 extra passes reflect one rule. Mr Bugsy produced proposals and residual examples. Its agent also wrote logic and tests.
- Every arm gained 4,737 policy cases at both budgets, including all shipping, benefits and rebates cases. The second run used a new planner and fresh agents on the same catalogs. We chose the tighter cap after seeing agent-reported usage. Under that cap, Mr Bugsy used 904 distinct examples across three catalogs. Plain Node used 681, fast-check 557 and Vitest 628. Mr Bugsy lost on call efficiency. See [recorded usage](benchmarks/policy-study/submissions/limited/timing.json).
- Without an oracle, every invoice agent gained 931 clean cases. The frozen Mr Bugsy estimator alone matched only 42/1,620 historical rows. Its agent supplemented the tool with custom robust fitting. The shipped estimator incorporates a near-start search followed by unrestricted refinement, informed by the trial scripts. It matches 1,494/1,620 historical rows and 1,112/1,112 clean replay rows. This is a post-trial replay on a known fixture. Differences in the history remain unexplained by the model.

The preregistered test requires more exact matches than every comparison workflow without additional regressions. No row clears that bar. No pooling, speed claims or general ranking. Earlier [regression detection results](benchmarks/blind-repair/README.md) measure a separate outcome.

## Reproduce from a trusted repository checkout with Node 24

    node benchmarks/migration-study/compare.mjs
    node benchmarks/policy-study/compare.mjs
    node benchmarks/invoice-study/compare.mjs

These commands rescore submitted artifacts. They do not regenerate agent decisions. The migration scorer executes the included synthetic modules. Review code before running. The formerly hidden inputs are now public, so future replays are no longer blind.

| Trial | Protocol | Freeze | Sealed submissions |
| --- | --- | --- | --- |
| [Migration](benchmarks/migration-study/results.json) | [8 minutes](benchmarks/migration-study/PROTOCOL.md) | 02f18f9 | ad1424e |
| [Policy](benchmarks/policy-study/results.json) | [5 minutes](benchmarks/policy-study/PROTOCOL.md) and [follow-up](benchmarks/policy-study/LIMITED.md) | 40e0294 and c7ae3b7 | c7ae3b7 and d18a193 |
| [Invoices](benchmarks/invoice-study/results.json) | [5 minutes](benchmarks/invoice-study/PROTOCOL.md) | 3bc9648 | 0701e9b |

The product developer chose the families and broad shapes, including the invoicing equation. Separate critic agents authored the cases, reference configurations and judges. The engines saw public interfaces. Fixtures, submissions and judges are versioned in the repository. No production billing or customer data was used.
