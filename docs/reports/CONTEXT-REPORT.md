# Do more examples run with their original settings?

The candidate engine, sampler and two new project revisions were pinned in f234803 before collecting those two samples. Each comparison uses the same input digest on both sides. The three earlier projects informed development. The earlier baseline for them predates the cold-start fix. Both new projects use the packaged 0.20.0-preview.1 baseline. No upstream installs or live services.

| Project | Compared | Agreements | Differences | Unknown | Old unknowns resolved | Old results now unknown | Completed original controls per 60 |
|---|---|---|---|---|---|---|---|
| [directus/directus](https://github.com/directus/directus/tree/a7420163e1ffb83d82946797fd870a9fff8e8f57) | 27 → 35 | 27 → 35 | 0 → 0 | 30 → 22 | 8 | 0 | 0 → 0 |
| [strapi/strapi](https://github.com/strapi/strapi/tree/15cf6daf166463b0b59692b249c02fde0bb02326) | 76 → 88 | 74 → 86 | 2 → 2 | 41 → 29 | 12 | 0 | 1 → 1 |
| [actualbudget/actual](https://github.com/actualbudget/actual/tree/079d936af60b3eb696c945b2979de41e2694444a) | 231 → 251 | 222 → 244 | 9 → 7 | 43 → 31 | 16 | 4 | 1 → 1 |
| [nocobase/nocobase](https://github.com/nocobase/nocobase/tree/5f049cc0d804054988cd7aaeaee95379a56b3eba) | 18 → 18 | 18 → 18 | 0 → 0 | 13 → 13 | 0 | 0 | 1 → 1 |
| [appwrite/console](https://github.com/appwrite/console/tree/843f17e6e0ebe1f6c6ef01efa1ec96ae9bb2f85c) | 5 → 5 | 4 → 4 | 1 → 1 | 1 → 1 | 0 | 0 | 0 → 0 |

## Reading the changes

The first three rows are development examples. The last two are held out. A comparison requires a returned result. Static links and reconstructed browser fields are excluded. A configuration call changes the input identity. The [case log](../../benchmarks/context23-delta.json) records these replacements by test location separately from exact-ID recoveries. Old results now unknown counts only identical IDs. A missing case is never a pass.

## Setup and evidence

### directus/directus

8 old unknowns returned a value. 0 prior comparison IDs did not return, including 0 now unknown. 0 outcomes changed on retained IDs. 0 results used local configuration. 0 mismatches were withheld because required test context was unavailable.


### strapi/strapi

12 old unknowns returned a value. 0 prior comparison IDs did not return, including 0 now unknown. 0 outcomes changed on retained IDs. 0 results used local configuration. 0 mismatches were withheld because required test context was unavailable.


### actualbudget/actual

16 old unknowns returned a value. 27 prior comparison IDs did not return, including 4 now unknown. 0 outcomes changed on retained IDs. 31 results used local configuration. 4 mismatches were withheld because required test context was unavailable.

- packages/loot-core/src/shared/util.test.ts:235 · setNumberFormat before currencyToAmount now agrees with the assertion. The application code was unchanged.
- packages/loot-core/src/shared/util.test.ts:236 · setNumberFormat before currencyToAmount now agrees with the assertion. The application code was unchanged.
- packages/loot-core/src/shared/util.test.ts:239 · setNumberFormat before currencyToAmount now agrees with the assertion. The application code was unchanged.

### nocobase/nocobase

0 old unknowns returned a value. 0 prior comparison IDs did not return, including 0 now unknown. 0 outcomes changed on retained IDs. 0 results used local configuration. 0 mismatches were withheld because required test context was unavailable.


### appwrite/console

0 old unknowns returned a value. 0 prior comparison IDs did not return, including 0 now unknown. 0 outcomes changed on retained IDs. 0 results used local configuration. 0 mismatches were withheld because required test context was unavailable.


## Separate verification after the frozen run

Five Actual Budget examples set a display preference through a separate workspace import. Previously the functions calculated their results under the default preference. After replaying setNumberFormat on the shared dependency, all five agreed with their own tests at lines 43, 65, 137, 138 and 140 in components/budget/util.test.ts. No app code was modified. This follow-up used the same source digest. It is excluded from the frozen table. Run node scripts/context-cohort.mjs --verify-settings to check it. See the [full follow-up record](../../benchmarks/context23-settings.json).

## Limits

Unreplayed test hooks, provider dependencies, platform settings and sampled-out inputs can still affect outcomes. A corrected replay is not an app repair. A disagreement should be checked in the full project before changing code. A completed display control covers the rendered example alone.

## Reproduce

Use Node 24 with the locked dependencies and Python 3. For the holdout, run python scripts/context-sample.py --fresh. Set BUGSY_ENTRY to the baseline package mcp.js, run node scripts/context-cohort.mjs --fresh, then unset BUGSY_ENTRY and rerun that command. For the development sample use the stored paired22 input or regenerate it with python scripts/pair-sample.py --fresh, then run node scripts/context-cohort.mjs. Finally run node scripts/context-report.mjs.
