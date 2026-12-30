# Mr Bugsy 0.22.1 · Whole project replay

On the original 1,595 examples, completed comparisons went from 1,440 (90.3%) to 1520 (95.3%). 80 of the original 155 unknowns ran. 0 prior comparisons were lost and 0 changed outcome.

Across all ten pinned trees, Mr Bugsy indexed 48,182 supported source and configuration files. It completed 7346 of 8816 linked examples (83.3%). 31 outputs differed and 1470 remain unknown. Isolated function replay does not start the applications or measure the 60 security controls.

| Project | Indexed files | Original completed before | Original completed now | Original unresolved | All completed | All linked | Different | Unknown |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Unleash/unleash](https://github.com/Unleash/unleash/tree/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08) | 7026 | 201 | 202 | 3 | 603 | 783 | 3 | 180 |
| [opensearch-project/OpenSearch-Dashboards](https://github.com/opensearch-project/OpenSearch-Dashboards/tree/c0579dae6fbeff0dc151a26f0e28d316f010ee8b) | 12651 | 97 | 120 | 10 | 3034 | 3464 | 12 | 430 |
| [dagster-io/dagster](https://github.com/dagster-io/dagster/tree/c3dc062102f203f52053d742a557c301b6adcb9c) | 1961 | 251 | 267 | 3 | 376 | 402 | 0 | 26 |
| [freeCodeCamp/freeCodeCamp](https://github.com/freeCodeCamp/freeCodeCamp/tree/06265f1bdbce5a67dc718ed81c36df06151351af) | 1239 | 154 | 158 | 7 | 282 | 300 | 0 | 18 |
| [saleor/saleor-dashboard](https://github.com/saleor/saleor-dashboard/tree/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4) | 5151 | 137 | 143 | 1 | 934 | 1039 | 5 | 105 |
| [instructure/canvas-lms](https://github.com/instructure/canvas-lms/tree/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c) | 10405 | 210 | 233 | 30 | 1165 | 1570 | 4 | 405 |
| [apache/druid](https://github.com/apache/druid/tree/115b4f08e28e41ec894de0579ab467751e6d71cf) | 649 | 116 | 116 | 4 | 168 | 200 | 0 | 32 |
| [gitpod-io/gitpod](https://github.com/gitpod-io/gitpod/tree/8e500df4443667d0d26b175c3056c5308d03c0cd) | 1310 | 41 | 41 | 0 | 41 | 41 | 0 | 0 |
| [discourse/discourse](https://github.com/discourse/discourse/tree/1ef3a178325303bb6ffe8fe6f73c206e10929af2) | 4151 | 7 | 7 | 0 | 316 | 496 | 6 | 180 |
| [woocommerce/woocommerce](https://github.com/woocommerce/woocommerce/tree/d185efada5b2e0a075d442d6e8c22ca609d0109c) | 3639 | 226 | 233 | 17 | 427 | 521 | 1 | 94 |
| Total | 48182 | 1440 | 1520 | 75 | 7346 | 8816 | 31 | 1470 |

## Reading this report

The first comparison keeps the original IDs fixed. An absent ID counts as unresolved. The full index added 7221 distinct examples, of which 5826 completed. 0 original IDs were absent. Only completed calls count as execution. Unknown results never count as passes.

The input was the same ten public Git commits as the previous sample. The archive reader examined 148,708 files. It selected JavaScript and TypeScript source and project manifests, skipping dependency folders, declaration files, non-code assets and unsupported languages. 0 supported paths were unreadable or larger than 16 MiB. This measures supported linked expectations, not every test in those repositories. The replay excludes security probes, uses isolated guests, does not run repository install scripts and can omit setup, browser state and service dependencies. Timing and installed library versions can affect results.

## Outputs to reproduce in the original test harness

These are differences in isolated execution. None is a confirmed defect in the upstream product.

- Unleash/unleash · [valueFromInput at line 323](https://github.com/Unleash/unleash/blob/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08/frontend/src/component/common/SchemaForm/schemaFormValues.test.ts#L323)
- Unleash/unleash · [toDateTimeInputValue at line 332](https://github.com/Unleash/unleash/blob/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08/frontend/src/component/common/SchemaForm/schemaFormValues.test.ts#L332)
- Unleash/unleash · [matchPage at line 179](https://github.com/Unleash/unleash/blob/6ee7b437c3bcacbba465bd35ce2948b77ad4eb08/frontend/src/component/feedbackModule/CreateSurvey/triggerDraft.test.ts#L179)
- opensearch-project/OpenSearch-Dashboards · [abortStreamingQuery at line 24](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/explore/public/application/utils/streaming/streaming_abort_registry.test.ts#L24)
- opensearch-project/OpenSearch-Dashboards · [isStreamingQueryAbortable at line 64](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/explore/public/application/utils/streaming/streaming_abort_registry.test.ts#L64)
- opensearch-project/OpenSearch-Dashboards · [isCurrentStreamingRun at line 81](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/explore/public/application/utils/streaming/streaming_abort_registry.test.ts#L81)
- opensearch-project/OpenSearch-Dashboards · [abortAllStreamingQueries at line 92](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/explore/public/application/utils/streaming/streaming_abort_registry.test.ts#L92)
- opensearch-project/OpenSearch-Dashboards · [supersedeOtherStreamingQueries at line 119](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/explore/public/application/utils/streaming/streaming_abort_registry.test.ts#L119)
- opensearch-project/OpenSearch-Dashboards · [isStreamingQueryAbortable at line 124](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/explore/public/application/utils/streaming/streaming_abort_registry.test.ts#L124)
- opensearch-project/OpenSearch-Dashboards · [supersedeStreamingQuery at line 165](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/explore/public/application/utils/streaming/streaming_abort_registry.test.ts#L165)
- opensearch-project/OpenSearch-Dashboards · [formatListTime at line 47](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/explore/public/components/data_table/list_time_format.test.ts#L47)
- opensearch-project/OpenSearch-Dashboards · [formatListTime at line 48](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/explore/public/components/data_table/list_time_format.test.ts#L48)
- opensearch-project/OpenSearch-Dashboards · [readMigrationTourDismissed at line 243](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/workspace/public/components/workspace_initial/utils.test.ts#L243)
- opensearch-project/OpenSearch-Dashboards · [expandAliases at line 267](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/console/public/lib/mappings/__tests__/mapping.test.ts#L267)
- opensearch-project/OpenSearch-Dashboards · [getTypes at line 294](https://github.com/opensearch-project/OpenSearch-Dashboards/blob/c0579dae6fbeff0dc151a26f0e28d316f010ee8b/src/plugins/console/public/lib/mappings/__tests__/mapping.test.ts#L294)
- saleor/saleor-dashboard · [joinDateTime at line 39](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/utils/misc.test.ts#L39)
- saleor/saleor-dashboard · [joinDateTime at line 50](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/utils/misc.test.ts#L50)
- saleor/saleor-dashboard · [joinDateTime at line 70](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/utils/misc.test.ts#L70)
- saleor/saleor-dashboard · [splitDateTime at line 83](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/utils/misc.test.ts#L83)
- saleor/saleor-dashboard · [splitDateTime at line 102](https://github.com/saleor/saleor-dashboard/blob/ea202e9d9bac5e5e2b65e3a991f960c01be4a5f4/src/utils/misc.test.ts#L102)
- instructure/canvas-lms · [prepEmbedSrc at line 258](https://github.com/instructure/canvas-lms/blob/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c/packages/canvas-rce/src/common/__tests__/fileUrl.test.js#L258)
- instructure/canvas-lms · [scoreToGrade at line 113](https://github.com/instructure/canvas-lms/blob/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c/packages/grading-utils/src/__tests__/index.test.js#L113)
- instructure/canvas-lms · [isoDateFromInput at line 49](https://github.com/instructure/canvas-lms/blob/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c/ui/features/gradebook/util/__tests__/DateUtils.test.ts#L49)
- instructure/canvas-lms · [isoDateFromInput at line 71](https://github.com/instructure/canvas-lms/blob/1c9f0bb8013ed69c4f2efe11fd483025469b7e6c/ui/features/gradebook/util/__tests__/DateUtils.test.ts#L71)
- discourse/discourse · [getNextArgNumber at line 46](https://github.com/discourse/discourse/blob/1ef3a178325303bb6ffe8fe6f73c206e10929af2/frontend/discourse/tests/unit/lib/dev-tools/console-logger-test.js#L46)
- discourse/discourse · [getAbsoluteURL at line 26](https://github.com/discourse/discourse/blob/1ef3a178325303bb6ffe8fe6f73c206e10929af2/frontend/discourse/tests/unit/lib/get-url-test.js#L26)
- discourse/discourse · [getAbsoluteURL at line 31](https://github.com/discourse/discourse/blob/1ef3a178325303bb6ffe8fe6f73c206e10929af2/frontend/discourse/tests/unit/lib/get-url-test.js#L31)
- discourse/discourse · [getAbsoluteURL at line 35](https://github.com/discourse/discourse/blob/1ef3a178325303bb6ffe8fe6f73c206e10929af2/frontend/discourse/tests/unit/lib/get-url-test.js#L35)
- discourse/discourse · [formatUsername at line 673](https://github.com/discourse/discourse/blob/1ef3a178325303bb6ffe8fe6f73c206e10929af2/frontend/discourse/tests/unit/lib/utilities-test.js#L673)
- discourse/discourse · [normalizeChatSoundName at line 252](https://github.com/discourse/discourse/blob/1ef3a178325303bb6ffe8fe6f73c206e10929af2/plugins/chat/test/javascripts/unit/services/chat-audio-manager-test.js#L252)
- woocommerce/woocommerce · [restoreAllModifiedBlockSettings at line 78](https://github.com/woocommerce/woocommerce/blob/d185efada5b2e0a075d442d6e8c22ca609d0109c/packages/js/email-editor/src/config-tools/test/config-tools.spec.ts#L78)

## Unknowns by reason

- 469 · unsupported runtime or exception
- 251 · browser fixture required or runtime exception
- 100 · Missing import ./core
- 66 · requires dependencies or host features
- 62 · Missing import @reduxjs/toolkit
- 61 · Missing import ./spec/index.js
- 35 · Missing import pg-connection-string
- 31 · Missing import react-router
- 30 · Missing import @wordpress/i18n
- 26 · Missing import ./dynamodb.svg
- 20 · Missing import dompurify
- 19 · Missing import mathjs
- 18 · Missing import timezone
- 15 · Missing import discourse-markdown-it/features/bbcode-block
- 14 · Missing import @osd/ui-shared-deps/theme
- 13 · Missing import url
- 12 · Missing import crypto
- 12 · Missing import @instructure/ui-themes
- 10 · Missing import monaco-editor/esm/vs/editor/editor.api
- 10 · Missing import debug
- 9 · Missing import @wordpress/data
- 8 · Missing import @glideapps/glide-data-grid
- 8 · Missing import @instructure/ui-icons
- 8 · Missing import @woocommerce/types
- 7 · Missing import ./lang/en.json
- 7 · Missing import @instructure/canvas-theme
- 6 · Missing import tinycolor2
- 6 · Missing import discourse/lib/text
- 6 · Missing import discourse/lib/get-url
- 5 · Missing import ip-address
- 5 · Missing import react
- 5 · Missing import mime/lite
- 5 · Missing import discourse/lib/url
- 5 · Missing import @woocommerce/settings
- 4 · Missing import assets/icons/sdks/Logo-android.svg
- 4 · Missing import uuid
- 4 · requires asynchronous setup or a mock
- 4 · Missing import antlr4-c3
- 4 · Missing import util/util
- 4 · Missing import react-intl
- 4 · Missing import prop-types
- 4 · Missing import json-bigint-native
- 3 · Missing module
- 3 · Missing import mustache
- 3 · Missing import ../
- 3 · Missing import ./anthropic.svg
- 3 · Missing import rxjs
- 3 · Missing import lucene
- 3 · Missing import ./css/Button.module.css
- 3 · Missing import validator/lib/isURL
- 3 · Missing import redux-actions
- 3 · Missing import @tanstack/query-persist-client-core
- 3 · Missing import zod
- 3 · Missing import picomatch
- 3 · Missing import locutus/php/strings/number_format
- 2 · Missing import immer
- 2 · Missing import @saleor/app-sdk/app-bridge
- 2 · Missing import lodash/difference
- 2 · Missing import fuse.js
- 2 · Missing import i18n-js
- 2 · Missing import d3-array
- 2 · Missing import @ember/reactive/collections
- 2 · Missing import discourse/lib/utilities
- 2 · Missing import @wordpress/date
- 2 · Missing import ../../../../../../../i18n/postcode-validation-rules.json
- 2 · Missing import history
- 2 · Missing import @woocommerce/block-settings
- 2 · Missing import @woocommerce/base-utils
- 1 · Missing import ./microsoft_sql_server_light.svg
- 1 · Missing import ../../../../opensearch_dashboards_utils/common/
- 1 · Missing import react-redux
- 1 · Missing import fs
- 1 · Missing import graphql
- 1 · Missing import axios
- 1 · Missing import @wordpress/rich-text
- 1 · Missing import rememo
- 1 · unsupported test setup

## Reproduce

Use Node 24 and Python 3. Install dependencies from the lockfile. Run `node scripts/report41.mjs` to recompute the report from the published receipts. For a fresh run set BUGSY_FULL to an empty working directory, run `python scripts/full41.py`, then `node scripts/run41.mjs` and `node scripts/report41.mjs --capture`. The last command replaces the local evidence and report. Preserve the original for comparison. Each project runs through review_saas_product with replay_examples set to whole.

[Interactive results](https://saas-audit-mcp-demo.vercel.app/demo/#examples) · [Download all comparisons](https://saas-audit-mcp-demo.vercel.app/examples.json)
