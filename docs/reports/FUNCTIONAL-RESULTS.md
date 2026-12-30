# Mr Bugsy 0.21.1 · 30 project comparisons

Each row compares isolated JavaScript and TypeScript functions with examples from the project’s own tests. We enumerated each pinned source archive and indexed supported files. We did not boot the applications, run native suites or measure security coverage. Unlinked tests are outside the denominator. Zero linked examples provide no evidence.

The first holdout was measured before and after tuning. The second was frozen after those changes. The final column of results includes a later change to how test-defined mock helpers are handled. An isolated output difference requires native reproduction.

## Development projects

| Project | Files | Linked | 0.21.0 | First candidate | 0.21.1 | Gained | Lost | Changed prior outcome | Different | Unknown |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [Unleash/unleash](https://github.com/Unleash/unleash/tree/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08) | 7026 | 781 | 595 | 595 | 601 | 6 | 0 | 0 | 3 | 180 |
| [opensearch-project/OpenSearch-Dashboards](https://github.com/opensearch-project/OpenSearch-Dashboards/tree/c0579dae6fbeff0dc151a26f0e28d316f010ee8b) | 12651 | 3464 | 2903 | 2936 | 2941 | 38 | 0 | 0 | 12 | 523 |
| [dagster-io/dagster](https://github.com/dagster-io/dagster/tree/c3dc062102f203f52053d742a557c301b6adcb9c) | 1961 | 402 | 368 | 368 | 370 | 2 | 0 | 0 | 0 | 32 |
| [freeCodeCamp/freeCodeCamp](https://github.com/freeCodeCamp/freeCodeCamp/tree/06265f1bdbce5a67dc718ed81c36df06151351af) | 1239 | 300 | 282 | 282 | 282 | 0 | 0 | 0 | 0 | 18 |
| [saleor/saleor-dashboard](https://github.com/saleor/saleor-dashboard/tree/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4) | 5151 | 1039 | 877 | 933 | 934 | 57 | 0 | 0 | 5 | 105 |
| [instructure/canvas-lms](https://github.com/instructure/canvas-lms/tree/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c) | 10405 | 1570 | 1123 | 1141 | 1160 | 37 | 0 | 0 | 4 | 410 |
| [apache/druid](https://github.com/apache/druid/tree/115b4f08e28e41ec894de0579ab467751e6d71cf) | 649 | 200 | 168 | 168 | 168 | 0 | 0 | 0 | 0 | 32 |
| [gitpod-io/gitpod](https://github.com/gitpod-io/gitpod/tree/8e500df4443667d0d26b175c3056c5308d03c0cd) | 1310 | 41 | 41 | 41 | 41 | 0 | 0 | 0 | 0 | 0 |
| [discourse/discourse](https://github.com/discourse/discourse/tree/1ef3a178325303bb6ffe8fe6f73c206e10929af2) | 4151 | 496 | 306 | 310 | 316 | 10 | 0 | 0 | 6 | 180 |
| [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/tree/d185efada5b2e0a075d442d6e8c22ca609d0109c) | 3639 | 521 | 420 | 422 | 422 | 2 | 0 | 0 | 1 | 99 |
| Total | 48182 | 8814 | 7083 | 7196 | 7235 | 152 | 0 | 0 | 31 | 1579 |

## First holdout

| Project | Files | Linked | 0.21.0 | First candidate | 0.21.1 | Gained | Lost | Changed prior outcome | Different | Unknown |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [refinedev/refine](https://github.com/refinedev/refine/tree/2352eb5b6539e2f39ad9aef652279ad1dcf2c467) | 7169 | 341 | 296 | 296 | 319 | 23 | 0 | 0 | 0 | 22 |
| [openreplay/openreplay](https://github.com/openreplay/openreplay/tree/db06ee5e5293b43b9f56c3071aa45b1fb6a2f3a6) | 2160 | 132 | 119 | 119 | 122 | 3 | 0 | 0 | 0 | 10 |
| [keystonejs/keystone](https://github.com/keystonejs/keystone/tree/72a585a2590c966450f2f3e74cbdbf4d013d8afd) | 1122 | 37 | 37 | 37 | 37 | 0 | 0 | 0 | 0 | 0 |
| [docusealco/docuseal](https://github.com/docusealco/docuseal/tree/9147d81883d646429e0f069a3d31e0cda8a376c5) | 94 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [stirling-tools/stirling-pdf](https://github.com/stirling-tools/stirling-pdf/tree/cb1274f4d695757bcf6731028892b96ac2b9271b) | 5176 | 1054 | 951 | 951 | 953 | 2 | 0 | 0 | 7 | 101 |
| [louislam/uptime-kuma](https://github.com/louislam/uptime-kuma/tree/40e3957cdcfda5ae4e32750d8f723bfa664123d3) | 541 | 25 | 7 | 7 | 7 | 0 | 0 | 0 | 0 | 18 |
| [ether/etherpad-lite](https://github.com/ether/etherpad-lite/tree/0073ba5987e1d5cbf8076058ec226f0e798ab0bb) | 688 | 185 | 161 | 161 | 162 | 1 | 0 | 0 | 0 | 23 |
| [gitbutlerapp/gitbutler](https://github.com/gitbutlerapp/gitbutler/tree/a409761525e209efeae5ca8f92589cd6300ec49e) | 890 | 16 | 16 | 16 | 16 | 0 | 0 | 0 | 0 | 0 |
| [requarks/wiki](https://github.com/requarks/wiki/tree/70207488017e2ddbcf62ed2c564a7496e793fb3c) | 549 | 17 | 17 | 17 | 17 | 0 | 0 | 0 | 4 | 0 |
| [plausible/analytics](https://github.com/plausible/analytics/tree/5fbe5520760acdf55271966f6a91176897879fdc) | 310 | 69 | 61 | 61 | 68 | 7 | 0 | 0 | 0 | 1 |
| Total | 18699 | 1876 | 1665 | 1665 | 1701 | 36 | 0 | 0 | 11 | 175 |

## Second holdout

| Project | Files | Linked | 0.21.0 | First candidate | 0.21.1 | Gained | Lost | Changed prior outcome | Different | Unknown |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [standardnotes/app](https://github.com/standardnotes/app/tree/9cd8ddcf6aca08cca504310ad3b3aa144dc93079) | 2483 | 109 | 107 | 107 | 107 | 0 | 0 | 0 | 11 | 2 |
| [owncloud/web](https://github.com/owncloud/web/tree/b16a34fdf5569d2fd63b1ff3c575c1a4ee569ad3) | 1231 | 68 | 60 | 60 | 60 | 0 | 0 | 0 | 4 | 8 |
| [misskey-dev/misskey](https://github.com/misskey-dev/misskey/tree/ebc8d123535acb073a13b62fa26cb55b646097a6) | 2110 | 106 | 86 | 86 | 86 | 0 | 0 | 0 | 0 | 20 |
| [hedgedoc/hedgedoc](https://github.com/hedgedoc/hedgedoc/tree/7b938256239d3da4d26c54364c680c27ee85fe11) | 1419 | 141 | 125 | 125 | 125 | 0 | 0 | 0 | 0 | 16 |
| [marktext/marktext](https://github.com/marktext/marktext/tree/b35418715b83cc1f83b66014a1d12c52886966fb) | 1516 | 345 | 262 | 263 | 263 | 1 | 0 | 0 | 0 | 82 |
| [beekeeper-studio/beekeeper-studio](https://github.com/beekeeper-studio/beekeeper-studio/tree/6ceb247157e8e0dc67a8175cb5f9d979b9b10a6d) | 1158 | 314 | 253 | 256 | 256 | 3 | 0 | 0 | 0 | 58 |
| [BookStackApp/BookStack](https://github.com/BookStackApp/BookStack/tree/173fd868bc41f676d291984c444b8acca4537c36) | 386 | 33 | 32 | 32 | 32 | 0 | 0 | 0 | 0 | 1 |
| [spacedriveapp/spacedrive](https://github.com/spacedriveapp/spacedrive/tree/bf14e1c4a9209406c3bcb2a4888cbdaa3ca84d72) | 511 | 38 | 38 | 38 | 38 | 0 | 0 | 0 | 0 | 0 |
| [carbon-app/carbon](https://github.com/carbon-app/carbon/tree/3e9efcc506bdccb6d3834f66f30f8e883f80e49d) | 100 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [openblocks-dev/openblocks](https://github.com/openblocks-dev/openblocks/tree/6be3679dd8404a9a59f239f591244de3c03217c3) | 1106 | 236 | 207 | 207 | 207 | 0 | 0 | 0 | 1 | 29 |
| Total | 12020 | 1390 | 1170 | 1174 | 1174 | 4 | 0 | 0 | 16 | 216 |

## Reproduce

Run `node scripts/compare42.mjs`, `node scripts/compare42.mjs --tuned` and `node scripts/release44.mjs` to recount the saved runs. For a new run use a separate empty BUGSY_FULL directory for each group, set BUGSY_UNSEEN to 42 or 43 for the holdouts, and leave it unset for the first group. Run `python scripts/full41.py` then `node scripts/run41.mjs` with Node 24 and dependencies from the lockfile. Timings and runtime setup can affect results.
