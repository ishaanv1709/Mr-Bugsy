# Paired functional replay

Published v0.21.0 compared with the local dependency candidate. Each pair uses the same source digest and example IDs. A difference is an observation in isolation, pending reproduction in the project. No application servers were started. No security coverage is measured here.

## Previous projects

| Project | Indexed | Linked | Before | Candidate | Gained | Lost | Different now | Unresolved |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Unleash/unleash](https://github.com/Unleash/unleash/tree/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08) | 7026 | 781 | 595 | 595 | 0 | 0 | 3 | 186 |
| [opensearch-project/OpenSearch-Dashboards](https://github.com/opensearch-project/OpenSearch-Dashboards/tree/c0579dae6fbeff0dc151a26f0e28d316f010ee8b) | 12651 | 3464 | 2903 | 2936 | 33 | 0 | 12 | 528 |
| [dagster-io/dagster](https://github.com/dagster-io/dagster/tree/c3dc062102f203f52053d742a557c301b6adcb9c) | 1961 | 402 | 368 | 368 | 0 | 0 | 0 | 34 |
| [freeCodeCamp/freeCodeCamp](https://github.com/freeCodeCamp/freeCodeCamp/tree/06265f1bdbce5a67dc718ed81c36df06151351af) | 1239 | 300 | 282 | 282 | 0 | 0 | 0 | 18 |
| [saleor/saleor-dashboard](https://github.com/saleor/saleor-dashboard/tree/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4) | 5151 | 1039 | 877 | 933 | 56 | 0 | 9 | 106 |
| [instructure/canvas-lms](https://github.com/instructure/canvas-lms/tree/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c) | 10405 | 1570 | 1123 | 1141 | 18 | 0 | 3 | 429 |
| [apache/druid](https://github.com/apache/druid/tree/115b4f08e28e41ec894de0579ab467751e6d71cf) | 649 | 200 | 168 | 168 | 0 | 0 | 0 | 32 |
| [gitpod-io/gitpod](https://github.com/gitpod-io/gitpod/tree/8e500df4443667d0d26b175c3056c5308d03c0cd) | 1310 | 41 | 41 | 41 | 0 | 0 | 0 | 0 |
| [discourse/discourse](https://github.com/discourse/discourse/tree/1ef3a178325303bb6ffe8fe6f73c206e10929af2) | 4151 | 496 | 306 | 310 | 4 | 0 | 6 | 186 |
| [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/tree/d185efada5b2e0a075d442d6e8c22ca609d0109c) | 3639 | 521 | 420 | 422 | 2 | 0 | 1 | 99 |
| Total | 48182 | 8814 | 7083 | 7196 | 113 | 0 | 34 | 1618 |

## First holdout before tuning

| Project | Indexed | Linked | Before | Candidate | Gained | Lost | Different now | Unresolved |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [refinedev/refine](https://github.com/refinedev/refine/tree/2352eb5b6539e2f39ad9aef652279ad1dcf2c467) | 7169 | 341 | 296 | 296 | 0 | 0 | 0 | 45 |
| [openreplay/openreplay](https://github.com/openreplay/openreplay/tree/db06ee5e5293b43b9f56c3071aa45b1fb6a2f3a6) | 2160 | 132 | 119 | 119 | 0 | 0 | 0 | 13 |
| [keystonejs/keystone](https://github.com/keystonejs/keystone/tree/72a585a2590c966450f2f3e74cbdbf4d013d8afd) | 1122 | 37 | 37 | 37 | 0 | 0 | 0 | 0 |
| [docusealco/docuseal](https://github.com/docusealco/docuseal/tree/9147d81883d646429e0f069a3d31e0cda8a376c5) | 94 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [stirling-tools/stirling-pdf](https://github.com/stirling-tools/stirling-pdf/tree/cb1274f4d695757bcf6731028892b96ac2b9271b) | 5176 | 1054 | 951 | 951 | 0 | 0 | 7 | 103 |
| [louislam/uptime-kuma](https://github.com/louislam/uptime-kuma/tree/40e3957cdcfda5ae4e32750d8f723bfa664123d3) | 541 | 25 | 7 | 7 | 0 | 0 | 0 | 18 |
| [ether/etherpad-lite](https://github.com/ether/etherpad-lite/tree/0073ba5987e1d5cbf8076058ec226f0e798ab0bb) | 688 | 185 | 161 | 161 | 0 | 0 | 0 | 24 |
| [gitbutlerapp/gitbutler](https://github.com/gitbutlerapp/gitbutler/tree/a409761525e209efeae5ca8f92589cd6300ec49e) | 890 | 16 | 16 | 16 | 0 | 0 | 0 | 0 |
| [requarks/wiki](https://github.com/requarks/wiki/tree/70207488017e2ddbcf62ed2c564a7496e793fb3c) | 549 | 17 | 17 | 17 | 0 | 0 | 4 | 0 |
| [plausible/analytics](https://github.com/plausible/analytics/tree/5fbe5520760acdf55271966f6a91176897879fdc) | 310 | 69 | 61 | 61 | 0 | 0 | 0 | 8 |
| Total | 18699 | 1876 | 1665 | 1665 | 0 | 0 | 11 | 211 |

Zero linked examples means no usable evidence. This includes projects with unsupported languages or no compatible assertions. The denominator excludes unlinked and unsupported tests. The guest uses pinned library versions that may differ from those in the original projects.

Run `node scripts/compare42.mjs` to recompute these counts from the saved paired results.
