# Mr Bugsy functional replay audit

## Final blind comparison • preview.10 to preview.12

Ten projects frozen in f430d82 before source retrieval. No project replacements or runtime changes. Each package received the same JS/TS sample, with evaluation order alternated. Only completed calls from existing project assertions count. Inputs and outcomes are tracked per project and case ID.

| Project | Files / eligible | Before | After | Agreed | Different | Unknown | Lost IDs | Changed outcomes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Unleash/unleash](https://github.com/Unleash/unleash/tree/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08) | 600/6940 | 149 | 149 | 147 | 2 | 56 | 0 | 0 |
| [opensearch-project/OpenSearch-Dashboards](https://github.com/opensearch-project/OpenSearch-Dashboards/tree/c0579dae6fbeff0dc151a26f0e28d316f010ee8b) | 600/12473 | 66 | 66 | 66 | 0 | 64 | 0 | 0 |
| [dagster-io/dagster](https://github.com/dagster-io/dagster/tree/c3dc062102f203f52053d742a557c301b6adcb9c) | 600/1942 | 181 | 181 | 180 | 1 | 89 | 0 | 0 |
| [freeCodeCamp/freeCodeCamp](https://github.com/freeCodeCamp/freeCodeCamp/tree/06265f1bdbce5a67dc718ed81c36df06151351af) | 600/1235 | 149 | 149 | 149 | 0 | 16 | 0 | 0 |
| [saleor/saleor-dashboard](https://github.com/saleor/saleor-dashboard/tree/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4) | 600/5141 | 133 | 133 | 121 | 12 | 11 | 0 | 0 |
| [instructure/canvas-lms](https://github.com/instructure/canvas-lms/tree/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c) | 600/10392 | 148 | 166 | 164 | 2 | 97 | 0 | 0 |
| [apache/druid](https://github.com/apache/druid/tree/115b4f08e28e41ec894de0579ab467751e6d71cf) | 483/647 | 98 | 98 | 98 | 0 | 22 | 0 | 0 |
| [gitpod-io/gitpod](https://github.com/gitpod-io/gitpod/tree/8e500df4443667d0d26b175c3056c5308d03c0cd) | 600/1302 | 40 | 40 | 40 | 0 | 1 | 0 | 0 |
| [discourse/discourse](https://github.com/discourse/discourse/tree/1ef3a178325303bb6ffe8fe6f73c206e10929af2) | 272/4140 | 7 | 7 | 7 | 0 | 0 | 0 | 0 |
| [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/tree/d185efada5b2e0a075d442d6e8c22ca609d0109c) | 600/3633 | 201 | 201 | 201 | 0 | 49 | 0 | 0 |
| Total | | 1172 | 1190 | 1173 | 17 | 405 | 0 | 0 |

10/10 returned at least one output, preserved all prior measured IDs and outcomes, and matched or increased coverage. 1/10 increased.

The added calls came from [Canvas grade entry tests](https://github.com/instructure/canvas-lms/blob/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c/ui/shared/grading/__tests__/GradeInputHelper.test.js#L35). They cover how excused and missing grades are recognized. All 18 matched. The count measures examples, not unique functions. A tie means retained coverage. It does not establish a competitive win.

## Independent transport check

With both package roots configured, run node scripts/canvas37.mjs. The script fetches two public files, checks their digests, and calls review_saas_product over local MCP stdio. Preview.10 ran zero examples on this pair. Preview.12 ran nine isExcused and nine isMissing examples. All 18 agreed and their IDs match the additions from the larger sample. These are the same cases and receive no extra credit.

## First blind comparison • preview.10 to preview.11

This earlier group was pinned in 3e512d5. Grist produced zero results. Chatwoot gained four net comparisons while losing seven earlier IDs. The volume increase alone hid this regression.

| Project | Files / eligible | Before | After | Agreed | Different | Unknown | Lost IDs | Changed outcomes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [home-assistant/frontend](https://github.com/home-assistant/frontend/tree/637428c64d9ba3b2f8d7a28cc50b2d6459e56919) | 600/3968 | 281 | 281 | 277 | 4 | 17 | 0 | 0 |
| [Automattic/wp-calypso](https://github.com/Automattic/wp-calypso/tree/e3d20a8bfde30016027a0a03b03b9230d110e5ab) | 600/19695 | 107 | 139 | 137 | 2 | 94 | 0 | 0 |
| [mastodon/mastodon](https://github.com/mastodon/mastodon/tree/bbe80fb4d2f63eebaefde9292e25fed608f307ed) | 600/912 | 26 | 26 | 26 | 0 | 22 | 0 | 0 |
| [chatwoot/chatwoot](https://github.com/chatwoot/chatwoot/tree/d372548ec7fdbe71ca9a31fa50513a2578a28e39) | 262/1330 | 463 | 467 | 467 | 0 | 214 | 7 | 0 |
| [apache/airflow](https://github.com/apache/airflow/tree/26ba9788179a4e321f0b7b7671bbe39358ebf8ca) | 488/1603 | 79 | 79 | 79 | 0 | 64 | 0 | 0 |
| [gristlabs/grist-core](https://github.com/gristlabs/grist-core/tree/5fecfbce4c4c482c768fa74c69facde2971fb6a7) | 257/1739 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [WordPress/gutenberg](https://github.com/WordPress/gutenberg/tree/eda2f2a72ce86b642b755b446a88b84b0c03b660) | 600/8597 | 315 | 315 | 314 | 1 | 261 | 0 | 0 |
| [TryGhost/Ghost](https://github.com/TryGhost/Ghost/tree/762d484bc43dd624758e440f8f1c6c97d7569b74) | 600/8240 | 222 | 222 | 222 | 0 | 53 | 0 | 0 |
| [go-gitea/gitea](https://github.com/go-gitea/gitea/tree/a93ab78452932f0f1ab48a3ed84b0754b86898f1) | 266/277 | 113 | 113 | 113 | 0 | 69 | 0 | 0 |
| [elastic/kibana](https://github.com/elastic/kibana/tree/6dbf48077dad18efc9a4f2fab104b385879322ff) | 600/120409 | 69 | 69 | 69 | 0 | 182 | 0 | 0 |
| Total | | 1675 | 1711 | 1704 | 7 | 976 | 7 | 0 |

8/10 returned at least one output, preserved all prior measured IDs and outcomes, and matched or increased coverage. 2/10 increased.

## Same inputs after correction • preview.10 to preview.12

Separate capacity for additional namespace calls protects the earlier named imports. Explicit TypeScript project references now help resolve sibling imports. This table uses the first baseline on the same ten projects after development.

| Project | Files / eligible | Before | After | Agreed | Different | Unknown | Lost IDs | Changed outcomes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [home-assistant/frontend](https://github.com/home-assistant/frontend/tree/637428c64d9ba3b2f8d7a28cc50b2d6459e56919) | 600/3968 | 281 | 281 | 277 | 4 | 17 | 0 | 0 |
| [Automattic/wp-calypso](https://github.com/Automattic/wp-calypso/tree/e3d20a8bfde30016027a0a03b03b9230d110e5ab) | 600/19695 | 107 | 139 | 137 | 2 | 94 | 0 | 0 |
| [mastodon/mastodon](https://github.com/mastodon/mastodon/tree/bbe80fb4d2f63eebaefde9292e25fed608f307ed) | 600/912 | 26 | 26 | 26 | 0 | 22 | 0 | 0 |
| [chatwoot/chatwoot](https://github.com/chatwoot/chatwoot/tree/d372548ec7fdbe71ca9a31fa50513a2578a28e39) | 262/1330 | 463 | 474 | 474 | 0 | 218 | 0 | 0 |
| [apache/airflow](https://github.com/apache/airflow/tree/26ba9788179a4e321f0b7b7671bbe39358ebf8ca) | 488/1603 | 79 | 79 | 79 | 0 | 64 | 0 | 0 |
| [gristlabs/grist-core](https://github.com/gristlabs/grist-core/tree/5fecfbce4c4c482c768fa74c69facde2971fb6a7) | 257/1739 | 0 | 28 | 28 | 0 | 33 | 0 | 0 |
| [WordPress/gutenberg](https://github.com/WordPress/gutenberg/tree/eda2f2a72ce86b642b755b446a88b84b0c03b660) | 600/8597 | 315 | 315 | 314 | 1 | 261 | 0 | 0 |
| [TryGhost/Ghost](https://github.com/TryGhost/Ghost/tree/762d484bc43dd624758e440f8f1c6c97d7569b74) | 600/8240 | 222 | 222 | 222 | 0 | 53 | 0 | 0 |
| [go-gitea/gitea](https://github.com/go-gitea/gitea/tree/a93ab78452932f0f1ab48a3ed84b0754b86898f1) | 266/277 | 113 | 113 | 113 | 0 | 69 | 0 | 0 |
| [elastic/kibana](https://github.com/elastic/kibana/tree/6dbf48077dad18efc9a4f2fab104b385879322ff) | 600/120409 | 69 | 69 | 69 | 0 | 182 | 0 | 0 |
| Total | | 1675 | 1746 | 1739 | 7 | 1013 | 0 | 0 |

10/10 returned at least one output, preserved all prior measured IDs and outcomes, and matched or increased coverage. 3/10 increased.

## Final blind disagreements

These calls need reproduction in their original test environment. Setup, unavailable dependencies and runtime differences may explain them. None are counted as confirmed application defects.

- Unleash/unleash · getBrowserTimezoneInHumanReadableUTCOffset · [frontend/src/component/changeRequest/ChangeRequestOverview/ChangeRequestReviewStatus/utils.test.ts:45](https://github.com/Unleash/unleash/blob/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08/frontend/src/component/changeRequest/ChangeRequestOverview/ChangeRequestReviewStatus/utils.test.ts#L45) · also differed before
- Unleash/unleash · getBrowserTimezoneInHumanReadableUTCOffset · [frontend/src/component/changeRequest/ChangeRequestOverview/ChangeRequestReviewStatus/utils.test.ts:51](https://github.com/Unleash/unleash/blob/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08/frontend/src/component/changeRequest/ChangeRequestOverview/ChangeRequestReviewStatus/utils.test.ts#L51) · also differed before
- dagster-io/dagster · isUserIdle · [js_modules/ui-core/src/util/__tests__/userActivity.test.ts:36](https://github.com/dagster-io/dagster/blob/c3dc062102f203f52053d742a557c301b6adcb9c/js_modules/ui-core/src/util/__tests__/userActivity.test.ts#L36) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:22](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L22) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:23](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L23) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:27](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L27) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:28](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L28) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:32](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L32) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:33](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L33) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:37](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L37) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:38](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L38) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:49](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L49) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:53](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L53) · also differed before
- saleor/saleor-dashboard · getDateGroupKey · [src/components/Timeline/groupEventsByDate.test.ts:54](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L54) · also differed before
- saleor/saleor-dashboard · groupEventsByDate · [src/components/Timeline/groupEventsByDate.test.ts:82](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/components/Timeline/groupEventsByDate.test.ts#L82) · also differed before
- instructure/canvas-lms · observedUserContextCodes · [ui/shared/planner/utilities/__tests__/apiUtils.test.js:1122](https://github.com/instructure/canvas-lms/blob/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c/ui/shared/planner/utilities/__tests__/apiUtils.test.js#L1122) · also differed before
- instructure/canvas-lms · getContextCodesFromState · [ui/shared/planner/utilities/__tests__/apiUtils.test.js:1181](https://github.com/instructure/canvas-lms/blob/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c/ui/shared/planner/utilities/__tests__/apiUtils.test.js#L1181) · also differed before

## Scope and reproduction

These measurements use the packaged function replay engine with a common installed dependency tree. Samples favor test pairs and include at most 600 files. No full applications were booted. The runner excludes generated checks, the original 60-control catalog and browser sessions. Unknown counts cover linked examples only. An agreement does not guarantee that the app is correct.

From the checkout with dependencies installed, set BUGSY_SAMPLES to a fresh temporary directory and BUGSY_PREVIOUS and BUGSY_CURRENT to the extracted preview.10 and preview.12 roots. Run python scripts/final28-sample.py --holdout37 and node scripts/holdout33.mjs --holdout37. Set VERIFY_37 to that sample directory for optional digest verification. Run node scripts/audit37.mjs to audit the compressed receipts. The two earlier runs use --holdout35 with preview.10 and preview.11, then --repair35 with preview.12 on the same cache.
