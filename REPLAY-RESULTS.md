# Mr Bugsy 0.20.1

Mr Bugsy 0.20.1 completed 1440 of 1,595 examples (90.3%). Version 0.20.0 completed 1,271 (79.7%). The new runtime measured 169 more examples and retained every earlier result. 0 outputs differ from expectations. 155 remain unknown.

Same ten public samples, up to 600 files per project. Each was replayed through the MCP folder tool. These isolated comparisons do not start the full apps or measure the 60 security controls.

| Project | 0.20.0 | 0.20.1 | Added | Agreed | Different | Unknown |
|---|---:|---:|---:|---:|---:|---:|
| [Unleash/unleash](https://github.com/Unleash/unleash/tree/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08) | 195 | 201 | 6 | 201 | 0 | 4 |
| [opensearch-project/OpenSearch-Dashboards](https://github.com/opensearch-project/OpenSearch-Dashboards/tree/c0579dae6fbeff0dc151a26f0e28d316f010ee8b) | 84 | 97 | 13 | 97 | 0 | 33 |
| [dagster-io/dagster](https://github.com/dagster-io/dagster/tree/c3dc062102f203f52053d742a557c301b6adcb9c) | 181 | 251 | 70 | 251 | 0 | 19 |
| [freeCodeCamp/freeCodeCamp](https://github.com/freeCodeCamp/freeCodeCamp/tree/06265f1bdbce5a67dc718ed81c36df06151351af) | 149 | 154 | 5 | 154 | 0 | 11 |
| [saleor/saleor-dashboard](https://github.com/saleor/saleor-dashboard/tree/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4) | 133 | 137 | 4 | 137 | 0 | 7 |
| [instructure/canvas-lms](https://github.com/instructure/canvas-lms/tree/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c) | 179 | 210 | 31 | 210 | 0 | 53 |
| [apache/druid](https://github.com/apache/druid/tree/115b4f08e28e41ec894de0579ab467751e6d71cf) | 102 | 116 | 14 | 116 | 0 | 4 |
| [gitpod-io/gitpod](https://github.com/gitpod-io/gitpod/tree/8e500df4443667d0d26b175c3056c5308d03c0cd) | 40 | 41 | 1 | 41 | 0 | 0 |
| [discourse/discourse](https://github.com/discourse/discourse/tree/1ef3a178325303bb6ffe8fe6f73c206e10929af2) | 7 | 7 | 0 | 7 | 0 | 0 |
| [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/tree/d185efada5b2e0a075d442d6e8c22ca609d0109c) | 201 | 226 | 25 | 226 | 0 | 24 |
| **Total** | 1271 | 1440 | 169 | 1440 | 0 | 155 |

## What changed

Generated parsers share a runtime inside each isolated example. The runner can load more pinned packages, follow destructured and CommonJS exports, use explicit per-test settings and decode textarea values with parse5. It never counts a missing import as a passing example. The original 17 discrepancies remain resolved under the recorded test conditions.

## Remaining blockers

- 24 · browser fixture required
- 19 · Missing import @osd/antlr-grammar
- 14 · Missing import @canvas/i18n
- 10 · unsupported runtime or exception
- 8 · Missing import @instructure/html-escape
- 7 · Missing import ./generated/SelectionAutoCompleteParser
- 7 · Missing import @instructure/canvas-theme
- 6 · Missing import @osd/i18n
- 6 · Missing import @canvas/convert-case
- 4 · Missing import ./utils/normalization
- 4 · Missing import bson
- 4 · Missing import util/util
- 4 · Missing import @wordpress/deprecated
- 3 · Missing import ../
- 3 · Missing import ./css/Button.module.css
- 3 · parser budget
- 3 · Missing import @wordpress/url
- 2 · Missing import crypto
- 2 · deadline
- 2 · Missing import ../../selection/generated/SelectionAutoCompleteParser
- 2 · Missing import @dashboard/products/urls
- 2 · Missing import @dashboard/graphql
- 2 · requires dependencies or host features
- 2 · Missing import ../../../../../../../i18n/postcode-validation-rules.json
- 2 · Missing import @wordpress/date
- 2 · Missing import @wordpress/data
- 1 · Missing import ./spec/index.js
- 1 · Missing import constants/operators
- 1 · Missing import ../common
- 1 · Missing import @dashboard/collections/urls
- 1 · Missing import @dashboard/categories/urls
- 1 · Missing import graphql
- 1 · Missing module
- 1 · Missing import @wordpress/rich-text

## Verify

[Explore individual assertions](https://saas-audit-mcp-demo.vercel.app/demo/#examples) or [download the comparison](https://saas-audit-mcp-demo.vercel.app/examples.json). Run node scripts/report40.mjs on the checkout to verify the receipts. For a new execution use Node 24, install dependencies, set BUGSY_SAMPLES to a new directory, then run python scripts/final28-sample.py --holdout37 and node scripts/transport40.mjs. The MCP replay checks each sample digest before execution. This run resumed after the first six verified projects when two Druid calls hit a deadline. The only engine change after the checkpoint added the SQL parser to the parser budget. The replay verified that the first six samples do not reference that dependency. Timing limits can change how many parser examples complete on a busy machine. A timeout is counted as unknown.
