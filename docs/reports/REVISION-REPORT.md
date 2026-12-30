# What changed for customers?

## A real import bug, replayed on both revisions

Midday’s [published fix](https://github.com/midday-ai/midday/commit/e0b6d22af1cd64f76097348c012aec194730cc95) added tests for four missing or blank amounts. Mr Bugsy used those current examples on both versions of the import utility. The old implementation could reject missing inputs with a TypeError or convert an empty amount to zero. The corrected function returns NaN, so downstream code can treat it as invalid. No transactions or customer records were involved.

| Input | Parent | Fixed | Test evidence |
| --- | --- | --- | --- |
| undefined | TypeError | NaN | [line 43](https://github.com/midday-ai/midday/blob/e0b6d22af1cd64f76097348c012aec194730cc95/packages/import/src/utils.test.ts#L43) |
| null | TypeError | NaN | [line 44](https://github.com/midday-ai/midday/blob/e0b6d22af1cd64f76097348c012aec194730cc95/packages/import/src/utils.test.ts#L44) |
| Empty string | 0 | NaN | [line 45](https://github.com/midday-ai/midday/blob/e0b6d22af1cd64f76097348c012aec194730cc95/packages/import/src/utils.test.ts#L45) |
| Spaces only | 0 | NaN | [line 46](https://github.com/midday-ai/midday/blob/e0b6d22af1cd64f76097348c012aec194730cc95/packages/import/src/utils.test.ts#L46) |

4 recovered · 0 regressed · 0 still different · 52 unchanged · 2 unverified. Selected retrospective on two source files, using the current test file on each revision. No claim of independent discovery, automatic repair or upstream suite execution. To reproduce from the source checkout run `node scripts/midday-pair.mjs` with Git, Node 24 and the locked dependencies installed.

## Three additional projects, identical inputs

The previous runtime was frozen locally at 255a0ba. The candidate runtime and three input pins were frozen at 656db30 before sampling. Each pair uses the same file digest. A returned result is one comparison, including any disagreement. Added includes newly linked cases. Lost means a previous result did not return on the second run. Wall-clock limits can change these numbers. This is one paired run, with no project-specific tuning.

| Project | Compared before → after | Added | Lost | Existing outcomes changed | Differences after | Unknown before → after | Original controls before → after, of 60 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [directus/directus](https://github.com/directus/directus/tree/a7420163e1ffb83d82946797fd870a9fff8e8f57) | 26 → 27 | 1 | 0 | 0 | 0 | 19 → 30 | 0 → 0 |
| [strapi/strapi](https://github.com/strapi/strapi/tree/15cf6daf166463b0b59692b249c02fde0bb02326) | 59 → 76 | 17 | 0 | 0 | 2 | 32 → 41 | 1 → 1 |
| [actualbudget/actual](https://github.com/actualbudget/actual/tree/079d936af60b3eb696c945b2979de41e2694444a) | 222 → 231 | 9 | 0 | 0 | 9 | 34 → 43 | 1 → 1 |

The [full paired record](../../benchmarks/paired22-comparison.json) lists lost and changed IDs. Run `python scripts/pair-sample.py --fresh` and `node scripts/paired-cohort.mjs --fresh` from the frozen checkout. For the first run set BUGSY_ENTRY to the absolute mcp.js of the baseline checkout. Unset it for the second. Run `node scripts/compare-paired.mjs` to verify pins and digests.

### How to interpret disagreements

Strapi’s schedule example at scheduleFilters.test.ts line 109 assumes a 25-hour day in Paris. Actual Budget’s examples include a mocked locale formatter, seeded database mappings and a number format set before the call. Isolated calls do not recreate all this setup. Recheck the complete upstream tests before changing an app. The candidate discovers more inputs, so unknown counts may rise. The preview includes a separate timing change tested on local fixtures after the comparison. No performance gain from that change is included in these figures.

## Three kinds of evidence from one customer journey

In the local browser test the Save action returned HTTP 503 while the page showed Saved. The error response also lacked the expected nosniff header. The repaired fixture returned 201, checked the receipt before announcing success and supplied the header. A separate 404 receipt lookup remained intentionally visible on both sides. In real journeys a failed write followed by any expected text is a correlation to inspect. Verify the stored record and the exact message before reporting a false success. Run `node --test test/flow-observations.test.js` with Chromium installed.

## Limits of the twenty-project run

See the [source-level report](APPLICATION-REPORT.md). Langfuse’s two JSON precision examples require source-preserving number handling. Outline’s modifier test depends on a prior click and timer setup. Appsmith’s thousands separator depends on the Italian locale. All four disagreements require upstream environment verification. The replay alone establishes no customer defect. A JSX render checks one surface. The local journey does not add a security control to any external project.
