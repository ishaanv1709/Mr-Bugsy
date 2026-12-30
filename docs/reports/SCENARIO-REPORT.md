# When did the change affect customers?

## A controlled regression on an existing support-hours feature

We changed [the upstream source](https://github.com/appwrite/console/blob/843f17e6e0ebe1f6c6ef01efa1ec96ae9bb2f85c/src/routes/(console)/wizard/support/store.ts) only in a disposable copy. We moved closing time from 17:00 to 16:00 UTC. Two weekday examples that should show online now showed offline. Both recovered when we restored the original source. Thirteen other distinct examples stayed the same. The upstream project did not ship our injected change.

| Project test | Actual mocked clock | Original | Earlier close | Restored |
| --- | --- | --- | --- | --- |
| [Line 37](https://github.com/appwrite/console/blob/843f17e6e0ebe1f6c6ef01efa1ec96ae9bb2f85c/src/routes/(console)/wizard/support/store.test.ts#L37) | Wednesday 16:00:00 UTC | Online | Offline | Online |
| [Line 113](https://github.com/appwrite/console/blob/843f17e6e0ebe1f6c6ef01efa1ec96ae9bb2f85c/src/routes/(console)/wizard/support/store.test.ts#L113) | Friday 16:00:00 UTC | Online | Offline | Online |

The runner uses the time set in code. The helper sets minutes and seconds to zero even for descriptions that say 16:59. The 17 assertions contain 15 distinct clock and expectation cases. Bugsy previously reduced them to two because the public function takes no arguments. [Before and after evidence](../../benchmarks/support-hours.json).

## Same-input comparisons

NocoBase and Appwrite informed development. PostHog and Rocket.Chat were pinned in 2582b37 with the replay engine before source sampling. The display of clock values was added after the frozen comparison. Counts are isolated function and component examples. They exclude static matches and inferred models.

| Sample | Compared | Agreements | Differences | Unknown | Prior IDs retained | Original controls out of 60 |
| --- | --- | --- | --- | --- | --- | --- |
| [nocobase/nocobase](https://github.com/nocobase/nocobase/tree/5f049cc0d804054988cd7aaeaee95379a56b3eba) | 18 → 30 | 18 → 30 | 0 → 0 | 13 → 19 | 18 / 18 | 1 → 1 |
| [appwrite/console](https://github.com/appwrite/console/tree/843f17e6e0ebe1f6c6ef01efa1ec96ae9bb2f85c) | 5 → 33 | 4 → 33 | 1 → 0 | 1 → 4 | 3 / 5 | 0 → 0 |
| [posthog/posthog](https://github.com/posthog/posthog/tree/91bf421c3992a75773e7b2a5194978f76b57fa22) | 68 → 85 | 68 → 85 | 0 → 0 | 8 → 89 | 68 / 68 | 1 → 1 |
| [RocketChat/Rocket.Chat](https://github.com/RocketChat/Rocket.Chat/tree/b76e2724904a79212955158c6dbc66b3e6ee2754) | 102 → 131 | 102 → 128 | 0 → 3 | 26 → 27 | 102 / 102 | 1 → 1 |

## Interpreting the fresh results

All 170 earlier comparison IDs returned. Of the 46 additional results, 43 agreed and three disagreed on Rocket.Chat time-zone name expectations. Verify those with the upstream runtime before filing an issue. PostHog had 75 unresolved runtime calls or exceptions and 14 missing dependency or host capabilities. Rocket.Chat had 23 unresolved runtime calls or exceptions and four calls needing browser fixtures. Unknowns are excluded from returned comparisons.

The previous Appwrite clock IDs omit the clock setting and are superseded. See [added, missing and changed IDs](../../benchmarks/scenario24-delta.json). More discovered examples can also mean more unknowns. A returned comparison is not an original catalog control. A disagreement can result from missing test context. No live apps or external user data were involved.

## Reproduce

Use Node 24, Git, Python 3 and the locked dependencies. The sample scripts read pinned archives. To reproduce the clock experiment use python scripts/context-sample.py --fresh and node scripts/support-hours.mjs. For the fresh pair use python scripts/scenario-sample.py --fresh. Set BUGSY_ENTRY to the absolute mcp.js of preview.2 and run node scripts/scenario-cohort.mjs --fresh. Unset it and run the same command in the frozen checkout. Omit --fresh to regenerate the earlier project results. Run node scripts/scenario-report.mjs for the paired report.
