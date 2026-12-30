# Execution report

## Interpretation

Zero confirmed upstream defects. The frozen run produced 717 raw comparisons. Twelve disagreements involve URL parsing in a QuickJS guest without the URL global. The remaining disagreement involves a clipboard test with a mocked document API that isolated replay omits. Excluding all 43 comparisons for these functions, including matching outputs, leaves 674 agreements. This is a conservative review of identified runner limitations, not proof that every remaining comparison is valid. The tables and JSON below retain unadjusted results.

The runner did not execute a complete original control on either cohort. There were 1,097 holdout cases with missing dependencies or host features and 71 with exceptions or unsupported runtime behavior. Dub had no comparable outputs. The sample contains 250 files per project. The existing reader excluded one .mts configuration in Linkwarden. After a memory failure in the shared process, the harness restarted MCP per repository, retaining the original engine and files.


## Ten held-out SaaS projects

The engine, pins and sampling protocol were committed at 9b6d7cdae4b1e1e734805ba76f6c2f16c84122f1 before source download. Each sample favors pairs of tests and implementation files. All results come from isolated function calls through the local MCP. Static links, reconstructed browser fields, models and missing outputs do not count. The 60-control runner requires one unambiguous function and comparable outputs for every original vector. No deployment, provider or live customer journey was tested.

9 of 10 projects returned a comparison. 717 completed, 704 agreed, 13 differed, 1168 unknown. 0 full original control executions.

| Revision | Sample / eligible | Original fully executed | Compared | Different | Unknown |
|---|---:|---:|---:|---:|---:|
| [formbricks/formbricks](https://github.com/formbricks/formbricks/tree/5f7615d6dd86d19152bd7e440c60ae26d4e84578) | 250 / 9079 | 0 | 54 | 0 | 452 |
| [documenso/documenso](https://github.com/documenso/documenso/tree/9ffe6f6dddc080e511b3dfac22e9de7f7d1f28b5) | 250 / 2538 | 0 | 18 | 3 | 50 |
| [umami-software/umami](https://github.com/umami-software/umami/tree/71b7be542490e6b7b342e4cf6873af592fbc1833) | 250 / 1552 | 0 | 80 | 7 | 54 |
| [dubinc/dub](https://github.com/dubinc/dub/tree/d491d094ff6d0285916338ce9df27a21690df4e8) | 250 / 2223 | 0 | 0 | 0 | 0 |
| [linkwarden/linkwarden](https://github.com/linkwarden/linkwarden/tree/9c83eff065611f237ea8f433106fdd312768d32e) | 249 / 692 | 0 | 58 | 1 | 26 |
| [openstatusHQ/openstatus](https://github.com/openstatusHQ/openstatus/tree/c0ce1e0ebddf452fd8c45e31b529fecf08e03c3e) | 250 / 3770 | 0 | 127 | 2 | 161 |
| [midday-ai/midday](https://github.com/midday-ai/midday/tree/51587319f26a0ffaa9dfccab1920373cb65689b7) | 250 / 2098 | 0 | 143 | 0 | 180 |
| [useplunk/plunk](https://github.com/useplunk/plunk/tree/c67cafd29ec9ff72a11bd602ef01dbe5d8079313) | 250 / 857 | 0 | 96 | 0 | 48 |
| [twentyhq/twenty](https://github.com/twentyhq/twenty/tree/c05093567e5697e37963452454c75b2ea3ecd912) | 250 / 43941 | 0 | 37 | 0 | 71 |
| [nocodb/nocodb](https://github.com/nocodb/nocodb/tree/0a7ef2153282a24d0eb72dd97329552f0d07fa8c) | 250 / 2572 | 0 | 104 | 0 | 126 |

## Previous cohort

14 of 14 projects returned a comparison. 950 completed, 934 agreed, 16 differed, 0 unknown. 0 full original control executions.

| Revision | Sample / eligible | Original fully executed | Compared | Different | Unknown |
|---|---:|---:|---:|---:|---:|
| [vercel/commerce](https://github.com/vercel/commerce/tree/f7521d57d29f0eb3d23c1399cf9bb299d61fcd21) | 74 / 74 | 0 | 6 | 2 | 0 |
| [vercel/nextjs-subscription-payments](https://github.com/vercel/nextjs-subscription-payments/tree/bdd0813206e47e6b218d42f15a7976c8a0d3c3eb) | 72 / 72 | 0 | 6 | 2 | 0 |
| [vercel/platforms](https://github.com/vercel/platforms/tree/ec12e65709c8263dd3462c4d33261851b8a3157d) | 28 / 28 | 0 | 4 | 1 | 0 |
| [sindresorhus/pretty-ms](https://github.com/sindresorhus/pretty-ms/tree/a0410bb189906b25000fc118ce06ba84c07971c6) | 8 / 8 | 0 | 395 | 0 | 0 |
| [sindresorhus/pretty-bytes](https://github.com/sindresorhus/pretty-bytes/tree/a35ed21bb4169c0bf40942ffa2987a06b8cd2854) | 8 / 8 | 0 | 210 | 0 | 0 |
| [you-dont-need/You-Dont-Need-Lodash-Underscore](https://github.com/you-dont-need/You-Dont-Need-Lodash-Underscore/tree/c1e3335b09dd16513873e7bee7dd43063bd64b28) | 14 / 14 | 0 | 3 | 0 | 0 |
| [vercel/nextjs-postgres-auth-starter](https://github.com/vercel/nextjs-postgres-auth-starter/tree/fde8ecf1da9337223081f70cf88b420060039d6e) | 20 / 20 | 0 | 2 | 0 | 0 |
| [nextjs/saas-starter](https://github.com/nextjs/saas-starter/tree/6e33e58b1e553a41fe22e6b941a7229a002de361) | 50 / 50 | 0 | 6 | 3 | 0 |
| [supabase-community/nextjs-openai-doc-search](https://github.com/supabase-community/nextjs-openai-doc-search/tree/50d6bb71706b50a83c2a52dc4a7d3e426ac34adf) | 29 / 29 | 0 | 5 | 3 | 0 |
| [calcom/cal.diy](https://github.com/calcom/cal.diy/tree/ae027bb70e694e2d2c44569f398d6cbcee0389b1) | 250 / 6667 | 0 | 5 | 3 | 0 |
| [remix-run/indie-stack](https://github.com/remix-run/indie-stack/tree/56abb93bf81f635b574d9ca23eed05602699458a) | 59 / 59 | 0 | 11 | 2 | 0 |
| [sindresorhus/slugify](https://github.com/sindresorhus/slugify/tree/99b35c2b0d6ccfad2b96ba9ce6997c6365b9a4b7) | 8 / 8 | 0 | 231 | 0 | 0 |
| [lukeed/clsx](https://github.com/lukeed/clsx/tree/925494cf31bcd97d3337aacd34e659e80cae7fe2) | 14 / 14 | 0 | 62 | 0 | 0 |
| [ai/nanoid](https://github.com/ai/nanoid/tree/194748e3074ecf4252bde95afabf28141b83aade) | 38 / 38 | 0 | 4 | 0 | 0 |

The 94 formatting and 226 slug examples were matched against the original unresolved case IDs. Node Intl supplies bounded locale operations. The guest loads pinned text dependencies, with one equivalent Unicode flag substitution for a locale normalization pattern. Additional unsupported test syntax is outside the linked-case counts.

## Holdout evidence

### formbricks/formbricks

isOnboardingPathname in apps/web/app/plain/lib/utils.ts (9), toDisplayFileName in apps/web/lib/utils/display-file-name.ts (3), truncateForXlsxCell in apps/web/lib/utils/xlsx-cell.ts (2), isRouteRateLimitedByEnvoy in apps/web/modules/core/rate-limit/envoy-rate-limit-coverage.ts (30), resolveAIDateRange in apps/web/modules/ee/analysis/charts/lib/ai-chart-date-range.ts (4), isResponseOverageBilledAboveLimit in apps/web/modules/ee/billing/lib/response-pricing-tiers.ts (2), getExtraResponses in apps/web/modules/ee/billing/lib/response-pricing-tiers.ts (4)

Unknown cases by reason {"requires dependencies or host features":448,"unsupported runtime or exception":4}


### documenso/documenso

isHttpUrl in packages/lib/utils/is-http-url.ts (13), renderCustomEmailTemplate in packages/lib/utils/render-custom-email-template.ts (5)

Unknown cases by reason {"requires dependencies or host features":49,"unsupported runtime or exception":1}

* [packages/lib/utils/is-http-url.test.ts:7](https://github.com/documenso/documenso/blob/9ffe6f6dddc080e511b3dfac22e9de7f7d1f28b5/packages/lib/utils/is-http-url.test.ts#L7) · 2251745fe1c6105d · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.
* [packages/lib/utils/is-http-url.test.ts:8](https://github.com/documenso/documenso/blob/9ffe6f6dddc080e511b3dfac22e9de7f7d1f28b5/packages/lib/utils/is-http-url.test.ts#L8) · d6d288732c7feb57 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.
* [packages/lib/utils/is-http-url.test.ts:9](https://github.com/documenso/documenso/blob/9ffe6f6dddc080e511b3dfac22e9de7f7d1f28b5/packages/lib/utils/is-http-url.test.ts#L9) · 4ac35dd5cbd6c267 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.

### umami-software/umami

getPropertyTableData in src/components/property-data/getPropertyTableData.ts (4), getOtherTotal in src/components/property-data/getPropertyTableData.ts (2), percentFilter in src/lib/filters.ts (2), paramFilter in src/lib/filters.ts (1), getRecorderConfig in src/lib/recorder.ts (13), getRecorderEnabled in src/lib/recorder.ts (5), hasReplayFullSnapshot in src/lib/replay.ts (3), hasReplayMeta in src/lib/replay.ts (1), getReplayViewport in src/lib/replay.ts (3), canReplayEvents in src/lib/replay.ts (2), getReplayPlayerEvents in src/lib/replay.ts (2), allowShareFilter in src/lib/share.ts (2)

Unknown cases by reason {"requires dependencies or host features":47,"unsupported runtime or exception":7}

* [src/lib/url.test.ts:75](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/lib/url.test.ts#L75) · 4da3b178efef72a2 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.
* [src/lib/url.test.ts:76](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/lib/url.test.ts#L76) · fbb5cdaa95e6b263 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.
* [src/lib/url.test.ts:90](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/lib/url.test.ts#L90) · dc3566cdd4ae5d72 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.
* [src/lib/url.test.ts:91](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/lib/url.test.ts#L91) · 60c8088fbbd67538 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.
* [src/lib/url.test.ts:92](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/lib/url.test.ts#L92) · b85c8094c915f7a3 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.
* [src/lib/url.test.ts:93](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/lib/url.test.ts#L93) · 7d26aa43e738d8ef · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.
* [src/lib/url.test.ts:136](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/lib/url.test.ts#L136) · d85e4d9a050fe24d · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.

### dubinc/dub

No comparable outputs.

Unknown cases by reason {}


### linkwarden/linkwarden

ssoEmailVerified in apps/web/lib/api/ssoEmailVerified.ts (8), fallbackCopyTextToClipboard in apps/web/lib/copyToClipboard.ts (1), isDangerousLinkUrl in packages/lib/isDangerousLinkUrl.ts (16), shortenText in packages/lib/shortenText.ts (13), verificationCodeFromInput in packages/lib/verificationCode.ts (20)

Unknown cases by reason {"requires dependencies or host features":26}

* [apps/web/lib/copyToClipboard.test.ts:64](https://github.com/linkwarden/linkwarden/blob/9c83eff065611f237ea8f433106fdd312768d32e/apps/web/lib/copyToClipboard.test.ts#L64) · 635dc8f8258f8f78 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.

### openstatusHQ/openstatus

escapeCell in apps/status-page/src/content/markdown/helpers.ts (1), escapeLinkLabel in apps/status-page/src/content/markdown/helpers.ts (1), formatMs in apps/status-page/src/content/markdown/helpers.ts (1), formatPercent in apps/status-page/src/content/markdown/helpers.ts (2), statusDotTone in apps/web/src/app/(landing)/play/mcp-health/utils.ts (6), stripSrOnly in apps/web/src/content/utils/search-match.ts (1), needleIndex in apps/web/src/content/utils/search-match.ts (4), getContentSnippet in apps/web/src/content/utils/search-match.ts (1), filterTerms in apps/web/src/content/utils/search-match.ts (2), withinEditDistance1 in apps/web/src/content/utils/search-match.ts (6), findCorrection in apps/web/src/content/utils/search-match.ts (2), formatDuration in packages/notifications/base/src/utils/duration.ts (12)

Unknown cases by reason {"requires dependencies or host features":137,"unsupported runtime or exception":24}

* [packages/status-fetcher/__tests__/utils.test.ts:7](https://github.com/openstatusHQ/openstatus/blob/c0ce1e0ebddf452fd8c45e31b529fecf08e03c3e/packages/status-fetcher/__tests__/utils.test.ts#L7) · c668ec21e03b8830 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.
* [packages/status-fetcher/__tests__/utils.test.ts:13](https://github.com/openstatusHQ/openstatus/blob/c0ce1e0ebddf452fd8c45e31b529fecf08e03c3e/packages/status-fetcher/__tests__/utils.test.ts#L13) · 03a07c7132f0bed9 · assertion · Reproduce the original assertion in its own test environment before drawing a conclusion.

### midday-ai/midday

extractConnectionToken in apps/api/src/bot/linking.ts (12), isExplicitConnectionAttempt in apps/api/src/bot/linking.ts (10), canReuseCachedThreadState in apps/api/src/bot/thread-state.ts (5), getType in packages/banking/src/utils/account.ts (7), shouldResetInboxToPendingAfterSuggestionFailure in packages/db/src/queries/inbox-matching.ts (4), calculateCurrencyScore in packages/db/src/utils/transaction-matching.ts (2), normalizeColumns in packages/import/src/csv-mapping-prompt.ts (1), selectPromptColumns in packages/import/src/csv-mapping-prompt.ts (1), getChangeDirection in packages/insights/src/metrics/calculator.ts (9), calculateLineItemTotal in packages/invoice/src/utils/calculate.ts (2), isZeroDecimalCurrency in packages/invoice/src/utils/currency.ts (7), isThreeDecimalCurrency in packages/invoice/src/utils/currency.ts (4)

Unknown cases by reason {"requires dependencies or host features":180}


### useplunk/plunk

bodyHasListManagementLink in apps/api/src/services/EmailHeaderService.ts (4), isAutomaticOpen in apps/api/src/services/SesEventService.ts (4), parseIntParam in apps/api/src/utils/intParam.ts (4), lastFour in packages/shared/src/api-keys.ts (1), formatDuration in packages/shared/src/delivery.ts (3), quoteTxt in packages/shared/src/dns-records.ts (2), detectCustomHtmlPatterns in packages/shared/src/email-html.ts (39), detectEditorCustomHtmlPatterns in packages/shared/src/email-html.ts (20), isMailboxSimulatorAddress in packages/shared/src/mailbox-simulator.ts (11), detectUnsubscribeSignal in packages/shared/src/unsubscribe.ts (2), default in apps/api/src/jobs/import-processor.ts (6)

Unknown cases by reason {"requires dependencies or host features":48}


### twentyhq/twenty

isNavigationUrlAttribute in packages/twenty-front-component-renderer/src/host/elements/utils/isNavigationUrlAttribute.ts (13), isAriaOrDataAttribute in packages/twenty-front-component-renderer/src/remote/elements/utils/isAriaOrDataAttribute.ts (13), isStandardTimelineActivityRendererUniversalIdentifier in packages/twenty-shared/src/timeline/StandardTimelineActivityRendererUniversalIdentifier.ts (1), formatUpgradeCommandName in packages/twenty-shared/src/utils/upgrade/formatUpgradeCommandName.ts (5), getAvatarInitial in packages/twenty-ui/src/utilities/utils/getAvatarInitial.ts (5)

Unknown cases by reason {"requires dependencies or host features":63,"unsupported runtime or exception":8}


### nocodb/nocodb

collectEmailAttachmentSources in packages/noco-integrations/core/src/utils/emailAttachments.ts (9), isLikelyHtml in packages/noco-integrations/core/src/utils/emailBody.ts (17), prepareEmailBody in packages/noco-integrations/core/src/utils/emailBody.ts (1), sanitizeInlineStyle in packages/noco-integrations/core/src/utils/emailBody.ts (4), applyNumberAbbreviation in packages/nocodb-sdk/src/lib/columnHelper/utils/abbreviation.ts (4), normalizeHexColour in packages/nocodb-sdk/src/lib/columnHelper/utils/colour.ts (5), normalizeHexColourWithAlpha in packages/nocodb-sdk/src/lib/columnHelper/utils/colour.ts (3), isValidHexColour in packages/nocodb-sdk/src/lib/columnHelper/utils/colour.ts (7), getUnpaddedDateFormat in packages/nocodb-sdk/src/lib/dateTimeHelper.ts (7), normalizeInterfaceSortDirection in packages/nocodb-sdk/src/lib/interface/index.ts (3), toJalaali in packages/nocodb-sdk/src/lib/jalali.ts (1), toGregorian in packages/nocodb-sdk/src/lib/jalali.ts (1)

Unknown cases by reason {"requires dependencies or host features":99,"unsupported runtime or exception":27}


## Reproduce

Use a checkout containing the frozen runner, Node 24, npm dependencies and Python 3. Run python scripts/sample-projects.py, python scripts/unseen-sample.py, node scripts/catalog-cohort.mjs, node scripts/catalog-cohort.mjs --unseen and node scripts/catalog-report.mjs. The execution files include every fixed-control status and all measured case IDs.
