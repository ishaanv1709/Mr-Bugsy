# Generated checks and project tests

Follow-up after tuning on all three groups. [See the earlier blind results](BEHAVIOR-RESULTS.md).

The MCP calls supported JavaScript and TypeScript helpers in isolation. It proposes inputs for ordinary behaviors such as numeric bounds and list membership. A proposed rule can be wrong. Agreement is not evidence of product readiness, and a disagreement needs human review. These checks never increase the counts of project-authored comparisons. No application servers were started.

The first two groups were available during development. The third group was frozen separately. Zeroes are included. Each paired run requires exact agreement with the previous project-authored outcome IDs and statuses before writing a result.

## Development group A

| Project | Indexed files | Authored comparisons | Generated calls completed | Proposed rule disagrees | Generated unknowns |
|---|---:|---:|---:|---:|---:|
| [refinedev/refine](https://github.com/refinedev/refine/tree/2352eb5b6539e2f39ad9aef652279ad1dcf2c467) | 7169 | 319 | 11 | 0 | 0 |
| [openreplay/openreplay](https://github.com/openreplay/openreplay/tree/db06ee5e5293b43b9f56c3071aa45b1fb6a2f3a6) | 2160 | 122 | 3 | 0 | 0 |
| [keystonejs/keystone](https://github.com/keystonejs/keystone/tree/72a585a2590c966450f2f3e74cbdbf4d013d8afd) | 1122 | 37 | 0 | 0 | 0 |
| [docusealco/docuseal](https://github.com/docusealco/docuseal/tree/9147d81883d646429e0f069a3d31e0cda8a376c5) | 94 | 0 | 11 | 0 | 0 |
| [stirling-tools/stirling-pdf](https://github.com/stirling-tools/stirling-pdf/tree/cb1274f4d695757bcf6731028892b96ac2b9271b) | 5176 | 953 | 41 | 3 | 6 |
| [louislam/uptime-kuma](https://github.com/louislam/uptime-kuma/tree/40e3957cdcfda5ae4e32750d8f723bfa664123d3) | 541 | 7 | 16 | 0 | 0 |
| [ether/etherpad-lite](https://github.com/ether/etherpad-lite/tree/0073ba5987e1d5cbf8076058ec226f0e798ab0bb) | 688 | 162 | 8 | 0 | 0 |
| [gitbutlerapp/gitbutler](https://github.com/gitbutlerapp/gitbutler/tree/a409761525e209efeae5ca8f92589cd6300ec49e) | 890 | 16 | 11 | 0 | 0 |
| [requarks/wiki](https://github.com/requarks/wiki/tree/70207488017e2ddbcf62ed2c564a7496e793fb3c) | 549 | 17 | 10 | 0 | 0 |
| [plausible/analytics](https://github.com/plausible/analytics/tree/5fbe5520760acdf55271966f6a91176897879fdc) | 310 | 68 | 3 | 0 | 0 |
| Total | 18699 | 1701 | 114 | 3 | 6 |

## Development group B

| Project | Indexed files | Authored comparisons | Generated calls completed | Proposed rule disagrees | Generated unknowns |
|---|---:|---:|---:|---:|---:|
| [standardnotes/app](https://github.com/standardnotes/app/tree/9cd8ddcf6aca08cca504310ad3b3aa144dc93079) | 2483 | 107 | 18 | 0 | 0 |
| [owncloud/web](https://github.com/owncloud/web/tree/b16a34fdf5569d2fd63b1ff3c575c1a4ee569ad3) | 1231 | 60 | 0 | 0 | 0 |
| [misskey-dev/misskey](https://github.com/misskey-dev/misskey/tree/ebc8d123535acb073a13b62fa26cb55b646097a6) | 2110 | 86 | 15 | 0 | 0 |
| [hedgedoc/hedgedoc](https://github.com/hedgedoc/hedgedoc/tree/7b938256239d3da4d26c54364c680c27ee85fe11) | 1419 | 125 | 0 | 0 | 0 |
| [marktext/marktext](https://github.com/marktext/marktext/tree/b35418715b83cc1f83b66014a1d12c52886966fb) | 1516 | 263 | 13 | 0 | 0 |
| [beekeeper-studio/beekeeper-studio](https://github.com/beekeeper-studio/beekeeper-studio/tree/6ceb247157e8e0dc67a8175cb5f9d979b9b10a6d) | 1158 | 256 | 2 | 0 | 0 |
| [BookStackApp/BookStack](https://github.com/BookStackApp/BookStack/tree/173fd868bc41f676d291984c444b8acca4537c36) | 386 | 32 | 0 | 0 | 0 |
| [spacedriveapp/spacedrive](https://github.com/spacedriveapp/spacedrive/tree/bf14e1c4a9209406c3bcb2a4888cbdaa3ca84d72) | 511 | 38 | 0 | 0 | 0 |
| [carbon-app/carbon](https://github.com/carbon-app/carbon/tree/3e9efcc506bdccb6d3834f66f30f8e883f80e49d) | 100 | 0 | 7 | 0 | 0 |
| [openblocks-dev/openblocks](https://github.com/openblocks-dev/openblocks/tree/6be3679dd8404a9a59f239f591244de3c03217c3) | 1106 | 207 | 13 | 0 | 0 |
| Total | 12020 | 1174 | 68 | 0 | 0 |

## Third group after tuning

| Project | Indexed files | Authored comparisons | Generated calls completed | Proposed rule disagrees | Generated unknowns |
|---|---:|---:|---:|---:|---:|
| [drawdb-io/drawdb](https://github.com/drawdb-io/drawdb/tree/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef) | 265 | 0 | 16 | 0 | 0 |
| [heyform/heyform](https://github.com/heyform/heyform/tree/cfc578f688f03807833d6703e284c2238d9d47b5) | 1096 | 210 | 28 | 0 | 24 |
| [plankanban/planka](https://github.com/plankanban/planka/tree/b899c99ab4eba3c504ea020f2d1f5ec3673b275d) | 1233 | 3 | 0 | 0 | 0 |
| [mattermost/focalboard](https://github.com/mattermost/focalboard/tree/a84bbb65e32edf972856b329417096ac413518e9) | 571 | 1 | 0 | 0 | 0 |
| [TypeCellOS/BlockNote](https://github.com/TypeCellOS/BlockNote/tree/f70cbc1d92f91a53bac1712683e00aacc646e4c0) | 2389 | 146 | 5 | 0 | 0 |
| [ueberdosis/tiptap](https://github.com/ueberdosis/tiptap/tree/31e6bf12141aeab8624138ed8f8568961a2fa452) | 1644 | 297 | 16 | 0 | 0 |
| [firefly-iii/firefly-iii](https://github.com/firefly-iii/firefly-iii/tree/0c0fd18ba9ebe6d32bff54971aa283d72324df7e) | 243 | 0 | 3 | 0 | 0 |
| [freeCodeCamp/chapter](https://github.com/freeCodeCamp/chapter/tree/5d74f386c6c943004a2503101aa559dbe8d636d0) | 324 | 10 | 3 | 0 | 0 |
| [appflowy-io/appflowy-web](https://github.com/appflowy-io/appflowy-web/tree/8bea7994a80c53933377e1098723bbd2be6f6cdf) | 4836 | 820 | 37 | 0 | 1 |
| [logseq/logseq](https://github.com/logseq/logseq/tree/d3d52af0a66401c6bd8eff32d77e4fe42738f8ed) | 138 | 35 | 3 | 0 | 0 |
| Total | 12739 | 1522 | 111 | 0 | 25 |

## Inputs and observed results

### refinedev/refine

- [isArray](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/definitions/helpers/flatten-object-keys/index.ts#L2) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isArray](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/definitions/helpers/flatten-object-keys/index.ts#L2) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isArray](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/definitions/helpers/flatten-object-keys/index.ts#L2) · Check the runtime value type · input `[["x"]]` · expected `true` · observed `true`
- [isArray](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/definitions/helpers/flatten-object-keys/index.ts#L2) · Check the runtime value type · input `[[{"id":1}]]` · expected `true` · observed `true`
- [isArray](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/definitions/helpers/flatten-object-keys/index.ts#L2) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isArray](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/definitions/helpers/flatten-object-keys/index.ts#L2) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isArray](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/definitions/helpers/flatten-object-keys/index.ts#L2) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isArray](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/core/src/definitions/helpers/flatten-object-keys/index.ts#L2) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [capitalize](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/kbar/src/definitions/capitalize/index.ts#L2) · A second formatting pass should leave the first result unchanged · input `["two words"]` · expected `true` · observed `true`
- [capitalize](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/kbar/src/definitions/capitalize/index.ts#L2) · A second formatting pass should leave the first result unchanged · input `["  one   two "]` · expected `true` · observed `true`
- [capitalize](https://github.com/refinedev/refine/blob/2352eb5b6539e2f39ad9aef652279ad1dcf2c467/packages/kbar/src/definitions/capitalize/index.ts#L2) · A second formatting pass should leave the first result unchanged · input `["First-Second"]` · expected `true` · observed `true`

### openreplay/openreplay

- [capitalize](https://github.com/openreplay/openreplay/blob/db06ee5e5293b43b9f56c3071aa45b1fb6a2f3a6/frontend/app/utils/index.ts#L96) · A second formatting pass should leave the first result unchanged · input `["two words"]` · expected `true` · observed `true`
- [capitalize](https://github.com/openreplay/openreplay/blob/db06ee5e5293b43b9f56c3071aa45b1fb6a2f3a6/frontend/app/utils/index.ts#L96) · A second formatting pass should leave the first result unchanged · input `["  one   two "]` · expected `true` · observed `true`
- [capitalize](https://github.com/openreplay/openreplay/blob/db06ee5e5293b43b9f56c3071aa45b1fb6a2f3a6/frontend/app/utils/index.ts#L96) · A second formatting pass should leave the first result unchanged · input `["First-Second"]` · expected `true` · observed `true`

### docusealco/docuseal

- [isEmpty](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/elements/field_condition.js#L116) · An empty string has no content · input `[""]` · expected `true` · observed `true`
- [isEmpty](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/elements/field_condition.js#L116) · Text has content · input `["example"]` · expected `false` · observed `false`
- [isEmpty](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/elements/field_condition.js#L116) · An empty list has no items · input `[[]]` · expected `true` · observed `true`
- [isEmpty](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/elements/field_condition.js#L116) · A list with an item has content · input `[[1]]` · expected `false` · observed `false`
- [contains](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/elements/field_condition.js#L138) · List membership · input `[["pear","fig"],"pear"]` · expected `true` · observed `true`
- [contains](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/elements/field_condition.js#L138) · List membership · input `[["pear","fig"],"lime"]` · expected `false` · observed `false`
- [contains](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/elements/field_condition.js#L138) · Substring membership · input `["pear","ear"]` · expected `true` · observed `true`
- [contains](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/elements/field_condition.js#L138) · Substring membership · input `["pear","lime"]` · expected `false` · observed `false`
- [uniq](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/submission_form/calculator.js#L209) · Keep the first occurrence of each item · input `[[]]` · expected `[]` · observed `[]`
- [uniq](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/submission_form/calculator.js#L209) · Keep the first occurrence of each item · input `[[1,1,2]]` · expected `[1,2]` · observed `[1,2]`
- [uniq](https://github.com/docusealco/docuseal/blob/9147d81883d646429e0f069a3d31e0cda8a376c5/app/javascript/submission_form/calculator.js#L209) · Keep the first occurrence of each item · input `[[3,2,3,1]]` · expected `[3,2,1]` · observed `[3,2,1]`

### stirling-tools/stirling-pdf · Same input, different behavior

median with input [[1,3,5,7]]. For even lists, should each caller use the lower middle, upper middle, or average?

- [bidiLineEdit.ts line 385](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/commands/bidiLineEdit.ts#L385) returned 3
- [tableHelpers.ts line 253](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/commands/tableHelpers.ts#L253) returned 5
- [median.ts line 2](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/median.ts#L2) returned 4
- [tableStyle.ts line 41](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/tableStyle.ts#L41) returned 5

Confirm the intended result for each caller and save this input as a regression case.

### stirling-tools/stirling-pdf

- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/components/easterEgg/brickGame/brickGameGeometry.ts#L126) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/components/easterEgg/brickGame/brickGameGeometry.ts#L126) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/components/easterEgg/brickGame/brickGameGeometry.ts#L126) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/components/easterEgg/brickGame/brickGameGeometry.ts#L126) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/components/easterEgg/brickGame/brickGameGeometry.ts#L126) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`
- [slugify](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/docs/headings.ts#L15) · A second formatting pass should leave the first result unchanged · input `["two words"]` · expected `true` · observed `true`
- [slugify](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/docs/headings.ts#L15) · A second formatting pass should leave the first result unchanged · input `["  one   two "]` · expected `true` · observed `true`
- [slugify](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/docs/headings.ts#L15) · A second formatting pass should leave the first result unchanged · input `["First-Second"]` · expected `true` · observed `true`
- [isNumber](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/annotate/rememberedAnnotationStyle.ts#L70) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isNumber](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/annotate/rememberedAnnotationStyle.ts#L70) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isNumber](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/annotate/rememberedAnnotationStyle.ts#L70) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isNumber](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/annotate/rememberedAnnotationStyle.ts#L70) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isNumber](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/annotate/rememberedAnnotationStyle.ts#L70) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isNumber](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/annotate/rememberedAnnotationStyle.ts#L70) · Check the runtime value type · input `[3]` · expected `true` · observed `true`
- [isNumber](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/annotate/rememberedAnnotationStyle.ts#L70) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isNumber](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/annotate/rememberedAnnotationStyle.ts#L70) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/commands/bidiLineEdit.ts#L385) · Numeric median · input `[[1]]` · expected `1` · observed `1`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/commands/bidiLineEdit.ts#L385) · Numeric median · input `[[3,1,8]]` · expected `3` · observed `3`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/commands/bidiLineEdit.ts#L385) · Numeric median · input `[[1,3,5,7]]` · expected `4` · observed `3`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/commands/tableHelpers.ts#L253) · Numeric median · input `[[1]]` · expected `1` · observed `1`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/commands/tableHelpers.ts#L253) · Numeric median · input `[[3,1,8]]` · expected `3` · observed `3`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/commands/tableHelpers.ts#L253) · Numeric median · input `[[1,3,5,7]]` · expected `4` · observed `5`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/components/PageRulers.tsx#L480) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/components/PageRulers.tsx#L480) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/components/PageRulers.tsx#L480) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/components/PageRulers.tsx#L480) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/components/PageRulers.tsx#L480) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`
- [isEmpty](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/pdfdoc/xmpPacket.ts#L108) · An empty string has no content · input `[""]` · expected `true` · observed `unknown`
- [isEmpty](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/pdfdoc/xmpPacket.ts#L108) · Text has content · input `["example"]` · expected `false` · observed `unknown`
- [isEmpty](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/pdfdoc/xmpPacket.ts#L108) · An empty list has no items · input `[[]]` · expected `true` · observed `unknown`
- [isEmpty](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/pdfdoc/xmpPacket.ts#L108) · A list with an item has content · input `[[1]]` · expected `false` · observed `unknown`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/median.ts#L2) · Numeric median · input `[[1]]` · expected `1` · observed `1`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/median.ts#L2) · Numeric median · input `[[3,1,8]]` · expected `3` · observed `3`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/median.ts#L2) · Numeric median · input `[[1,3,5,7]]` · expected `4` · observed `4`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/tableStyle.ts#L41) · Numeric median · input `[[1]]` · expected `1` · observed `1`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/tableStyle.ts#L41) · Numeric median · input `[[3,1,8]]` · expected `3` · observed `3`
- [median](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/tableStyle.ts#L41) · Numeric median · input `[[1,3,5,7]]` · expected `4` · observed `5`
- [isBlank](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/wordGrouping.ts#L128) · An empty string has no content · input `[""]` · expected `true` · observed `unknown`
- [isBlank](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/tools/pdfTextEditor/util/wordGrouping.ts#L128) · Text has content · input `["example"]` · expected `false` · observed `unknown`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/utils/genericUtils.ts#L12) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/utils/genericUtils.ts#L12) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/utils/genericUtils.ts#L12) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/utils/genericUtils.ts#L12) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/utils/genericUtils.ts#L12) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`
- [slugify](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/utils/slug.ts#L7) · A second formatting pass should leave the first result unchanged · input `["two words"]` · expected `true` · observed `true`
- [slugify](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/utils/slug.ts#L7) · A second formatting pass should leave the first result unchanged · input `["  one   two "]` · expected `true` · observed `true`
- [slugify](https://github.com/stirling-tools/stirling-pdf/blob/cb1274f4d695757bcf6731028892b96ac2b9271b/frontend/src/editor/core/utils/slug.ts#L7) · A second formatting pass should leave the first result unchanged · input `["First-Second"]` · expected `true` · observed `true`

### louislam/uptime-kuma

- [isArray](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L15) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isArray](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L15) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isArray](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L15) · Check the runtime value type · input `[["x"]]` · expected `true` · observed `true`
- [isArray](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L15) · Check the runtime value type · input `[[{"id":1}]]` · expected `true` · observed `true`
- [isArray](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L15) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isArray](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L15) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isArray](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L15) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isArray](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L15) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [isString](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L19) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isString](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L19) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isString](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L19) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isString](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L19) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isString](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L19) · Check the runtime value type · input `["text"]` · expected `true` · observed `true`
- [isString](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L19) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isString](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L19) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isString](https://github.com/louislam/uptime-kuma/blob/40e3957cdcfda5ae4e32750d8f723bfa664123d3/server/modules/prometheus-api-metrics/utils.js#L19) · Check the runtime value type · input `[null]` · expected `false` · observed `false`

### ether/etherpad-lite

- [isPlainObject](https://github.com/ether/etherpad-lite/blob/0073ba5987e1d5cbf8076058ec226f0e798ab0bb/src/node/updater/state.ts#L5) · Check the runtime value type · input `[{}]` · expected `true` · observed `true`
- [isPlainObject](https://github.com/ether/etherpad-lite/blob/0073ba5987e1d5cbf8076058ec226f0e798ab0bb/src/node/updater/state.ts#L5) · Check the runtime value type · input `[{"label":"x"}]` · expected `true` · observed `true`
- [isPlainObject](https://github.com/ether/etherpad-lite/blob/0073ba5987e1d5cbf8076058ec226f0e798ab0bb/src/node/updater/state.ts#L5) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/ether/etherpad-lite/blob/0073ba5987e1d5cbf8076058ec226f0e798ab0bb/src/node/updater/state.ts#L5) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/ether/etherpad-lite/blob/0073ba5987e1d5cbf8076058ec226f0e798ab0bb/src/node/updater/state.ts#L5) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/ether/etherpad-lite/blob/0073ba5987e1d5cbf8076058ec226f0e798ab0bb/src/node/updater/state.ts#L5) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/ether/etherpad-lite/blob/0073ba5987e1d5cbf8076058ec226f0e798ab0bb/src/node/updater/state.ts#L5) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/ether/etherpad-lite/blob/0073ba5987e1d5cbf8076058ec226f0e798ab0bb/src/node/updater/state.ts#L5) · Check the runtime value type · input `[null]` · expected `false` · observed `false`

### gitbutlerapp/gitbutler

- [chunk](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/apps/desktop/src/lib/utils/array.ts#L1) · Keep the final partial group · input `[[1,2,3],2]` · expected `[[1,2],[3]]` · observed `[[1,2],[3]]`
- [chunk](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/apps/desktop/src/lib/utils/array.ts#L1) · Group an empty list · input `[[],2]` · expected `[]` · observed `[]`
- [unique](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/apps/desktop/src/lib/utils/array.ts#L7) · Keep the first occurrence of each item · input `[[]]` · expected `[]` · observed `[]`
- [unique](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/apps/desktop/src/lib/utils/array.ts#L7) · Keep the first occurrence of each item · input `[[1,1,2]]` · expected `[1,2]` · observed `[1,2]`
- [unique](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/apps/desktop/src/lib/utils/array.ts#L7) · Keep the first occurrence of each item · input `[[3,2,3,1]]` · expected `[3,2,1]` · observed `[3,2,1]`
- [deduplicate](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/packages/shared/src/lib/utils/array.ts#L1) · Keep the first occurrence of each item · input `[[]]` · expected `[]` · observed `[]`
- [deduplicate](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/packages/shared/src/lib/utils/array.ts#L1) · Keep the first occurrence of each item · input `[[1,1,2]]` · expected `[1,2]` · observed `[1,2]`
- [deduplicate](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/packages/shared/src/lib/utils/array.ts#L1) · Keep the first occurrence of each item · input `[[3,2,3,1]]` · expected `[3,2,1]` · observed `[3,2,1]`
- [slugify](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/packages/ui-svelte/src/lib/utils/string.ts#L39) · A second formatting pass should leave the first result unchanged · input `["two words"]` · expected `true` · observed `true`
- [slugify](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/packages/ui-svelte/src/lib/utils/string.ts#L39) · A second formatting pass should leave the first result unchanged · input `["  one   two "]` · expected `true` · observed `true`
- [slugify](https://github.com/gitbutlerapp/gitbutler/blob/a409761525e209efeae5ca8f92589cd6300ec49e/packages/ui-svelte/src/lib/utils/string.ts#L39) · A second formatting pass should leave the first result unchanged · input `["First-Second"]` · expected `true` · observed `true`

### requarks/wiki

- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/composables/previewScrollSync.js#L18) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/composables/previewScrollSync.js#L18) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/composables/previewScrollSync.js#L18) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/composables/previewScrollSync.js#L18) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/composables/previewScrollSync.js#L18) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/tools/color.js#L49) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/tools/color.js#L49) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/tools/color.js#L49) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/tools/color.js#L49) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/requarks/wiki/blob/70207488017e2ddbcf62ed2c564a7496e793fb3c/frontend/src/tools/color.js#L49) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`

### plausible/analytics

- [capitalize](https://github.com/plausible/analytics/blob/5fbe5520760acdf55271966f6a91176897879fdc/assets/js/dashboard/util/filter-text.ts#L49) · A second formatting pass should leave the first result unchanged · input `["two words"]` · expected `true` · observed `true`
- [capitalize](https://github.com/plausible/analytics/blob/5fbe5520760acdf55271966f6a91176897879fdc/assets/js/dashboard/util/filter-text.ts#L49) · A second formatting pass should leave the first result unchanged · input `["  one   two "]` · expected `true` · observed `true`
- [capitalize](https://github.com/plausible/analytics/blob/5fbe5520760acdf55271966f6a91176897879fdc/assets/js/dashboard/util/filter-text.ts#L49) · A second formatting pass should leave the first result unchanged · input `["First-Second"]` · expected `true` · observed `true`

### standardnotes/app

- [isBoolean](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/desktop/app/javascripts/Main/Utils/Utils.ts#L11) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isBoolean](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/desktop/app/javascripts/Main/Utils/Utils.ts#L11) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isBoolean](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/desktop/app/javascripts/Main/Utils/Utils.ts#L11) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isBoolean](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/desktop/app/javascripts/Main/Utils/Utils.ts#L11) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isBoolean](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/desktop/app/javascripts/Main/Utils/Utils.ts#L11) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isBoolean](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/desktop/app/javascripts/Main/Utils/Utils.ts#L11) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isBoolean](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/desktop/app/javascripts/Main/Utils/Utils.ts#L11) · Check the runtime value type · input `[false]` · expected `true` · observed `true`
- [isBoolean](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/desktop/app/javascripts/Main/Utils/Utils.ts#L11) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [isEmpty](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L98) · An empty string has no content · input `[""]` · expected `true` · observed `true`
- [isEmpty](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L98) · Text has content · input `["example"]` · expected `false` · observed `false`
- [isString](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L105) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isString](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L105) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isString](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L105) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isString](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L105) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isString](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L105) · Check the runtime value type · input `["text"]` · expected `true` · observed `true`
- [isString](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L105) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isString](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L105) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isString](https://github.com/standardnotes/app/blob/9cd8ddcf6aca08cca504310ad3b3aa144dc93079/packages/utils/src/Domain/Utils/Utils.ts#L105) · Check the runtime value type · input `[null]` · expected `false` · observed `false`

### misskey-dev/misskey

- [median](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages-private/diagnostics-shared/src/stats.ts#L6) · Numeric median · input `[[1]]` · expected `1` · observed `1`
- [median](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages-private/diagnostics-shared/src/stats.ts#L6) · Numeric median · input `[[3,1,8]]` · expected `3` · observed `3`
- [median](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages-private/diagnostics-shared/src/stats.ts#L6) · Numeric median · input `[[1,3,5,7]]` · expected `4` · observed `4`
- [unique](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/backend/src/misc/prelude/array.ts#L56) · Keep the first occurrence of each item · input `[[]]` · expected `[]` · observed `[]`
- [unique](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/backend/src/misc/prelude/array.ts#L56) · Keep the first occurrence of each item · input `[[1,1,2]]` · expected `[1,2]` · observed `[1,2]`
- [unique](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/backend/src/misc/prelude/array.ts#L56) · Keep the first occurrence of each item · input `[[3,2,3,1]]` · expected `[3,2,1]` · observed `[3,2,1]`
- [sum](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/backend/src/misc/prelude/array.ts#L60) · Numeric sum · input `[[1]]` · expected `1` · observed `1`
- [sum](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/backend/src/misc/prelude/array.ts#L60) · Numeric sum · input `[[3,1,8]]` · expected `12` · observed `12`
- [sum](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/backend/src/misc/prelude/array.ts#L60) · Numeric sum · input `[[1,3,5,7]]` · expected `16` · observed `16`
- [unique](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/frontend/src/utility/array.ts#L57) · Keep the first occurrence of each item · input `[[]]` · expected `[]` · observed `[]`
- [unique](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/frontend/src/utility/array.ts#L57) · Keep the first occurrence of each item · input `[[1,1,2]]` · expected `[1,2]` · observed `[1,2]`
- [unique](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/frontend/src/utility/array.ts#L57) · Keep the first occurrence of each item · input `[[3,2,3,1]]` · expected `[3,2,1]` · observed `[3,2,1]`
- [sum](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/frontend/src/utility/array.ts#L72) · Numeric sum · input `[[1]]` · expected `1` · observed `1`
- [sum](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/frontend/src/utility/array.ts#L72) · Numeric sum · input `[[3,1,8]]` · expected `12` · observed `12`
- [sum](https://github.com/misskey-dev/misskey/blob/ebc8d123535acb073a13b62fa26cb55b646097a6/packages/frontend/src/utility/array.ts#L72) · Numeric sum · input `[[1,3,5,7]]` · expected `16` · observed `16`

### marktext/marktext

- [clamp](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/diagram/sequence/sequence-diagram-snap.js#L1116) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/diagram/sequence/sequence-diagram-snap.js#L1116) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/diagram/sequence/sequence-diagram-snap.js#L1116) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/diagram/sequence/sequence-diagram-snap.js#L1116) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/diagram/sequence/sequence-diagram-snap.js#L1116) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`
- [isOdd](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/index.ts#L43) · Integer parity · input `[0]` · expected `false` · observed `false`
- [isOdd](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/index.ts#L43) · Integer parity · input `[1]` · expected `true` · observed `true`
- [isOdd](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/index.ts#L43) · Integer parity · input `[2]` · expected `false` · observed `false`
- [isOdd](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/index.ts#L43) · Integer parity · input `[-3]` · expected `true` · observed `true`
- [isEven](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/index.ts#L45) · Integer parity · input `[0]` · expected `true` · observed `true`
- [isEven](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/index.ts#L45) · Integer parity · input `[1]` · expected `false` · observed `false`
- [isEven](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/index.ts#L45) · Integer parity · input `[2]` · expected `true` · observed `true`
- [isEven](https://github.com/marktext/marktext/blob/b35418715b83cc1f83b66014a1d12c52886966fb/packages/muya/src/utils/index.ts#L45) · Integer parity · input `[-3]` · expected `false` · observed `false`

### beekeeper-studio/beekeeper-studio

- [isEmpty](https://github.com/beekeeper-studio/beekeeper-studio/blob/6ceb247157e8e0dc67a8175cb5f9d979b9b10a6d/apps/studio/build/win/sign.js#L4) · An empty string has no content · input `[""]` · expected `true` · observed `true`
- [isEmpty](https://github.com/beekeeper-studio/beekeeper-studio/blob/6ceb247157e8e0dc67a8175cb5f9d979b9b10a6d/apps/studio/build/win/sign.js#L4) · Text has content · input `["example"]` · expected `false` · observed `false`

### carbon-app/carbon

- [clamp](https://github.com/carbon-app/carbon/blob/3e9efcc506bdccb6d3834f66f30f8e883f80e49d/components/WidthHandler.js#L6) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/carbon-app/carbon/blob/3e9efcc506bdccb6d3834f66f30f8e883f80e49d/components/WidthHandler.js#L6) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/carbon-app/carbon/blob/3e9efcc506bdccb6d3834f66f30f8e883f80e49d/components/WidthHandler.js#L6) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/carbon-app/carbon/blob/3e9efcc506bdccb6d3834f66f30f8e883f80e49d/components/WidthHandler.js#L6) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/carbon-app/carbon/blob/3e9efcc506bdccb6d3834f66f30f8e883f80e49d/components/WidthHandler.js#L6) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`
- [toggle](https://github.com/carbon-app/carbon/blob/3e9efcc506bdccb6d3834f66f30f8e883f80e49d/lib/util.js#L45) · Flip the requested boolean field · input `["selected",{"selected":true}]` · expected `false` · observed `false`
- [toggle](https://github.com/carbon-app/carbon/blob/3e9efcc506bdccb6d3834f66f30f8e883f80e49d/lib/util.js#L45) · Flip the requested boolean field · input `["selected",{"selected":false}]` · expected `true` · observed `true`

### openblocks-dev/openblocks

- [isString](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks-comps/src/comps/chartComp/reactEcharts/core.tsx#L8) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isString](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks-comps/src/comps/chartComp/reactEcharts/core.tsx#L8) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isString](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks-comps/src/comps/chartComp/reactEcharts/core.tsx#L8) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isString](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks-comps/src/comps/chartComp/reactEcharts/core.tsx#L8) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isString](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks-comps/src/comps/chartComp/reactEcharts/core.tsx#L8) · Check the runtime value type · input `["text"]` · expected `true` · observed `true`
- [isString](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks-comps/src/comps/chartComp/reactEcharts/core.tsx#L8) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isString](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks-comps/src/comps/chartComp/reactEcharts/core.tsx#L8) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isString](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks-comps/src/comps/chartComp/reactEcharts/core.tsx#L8) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [clamp](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks/src/layout/calculateUtils.tsx#L194) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks/src/layout/calculateUtils.tsx#L194) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks/src/layout/calculateUtils.tsx#L194) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks/src/layout/calculateUtils.tsx#L194) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/openblocks-dev/openblocks/blob/6be3679dd8404a9a59f239f591244de3c03217c3/client/packages/openblocks/src/layout/calculateUtils.tsx#L194) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`

### drawdb-io/drawdb

- [isArrayOfObjects](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L1) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isArrayOfObjects](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L1) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isArrayOfObjects](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L1) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isArrayOfObjects](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L1) · Check the runtime value type · input `[[{"id":1}]]` · expected `true` · observed `true`
- [isArrayOfObjects](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L1) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isArrayOfObjects](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L1) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isArrayOfObjects](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L1) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isArrayOfObjects](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L1) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [isEmptyObject](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L5) · Check the runtime value type · input `[{}]` · expected `true` · observed `true`
- [isEmptyObject](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L5) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isEmptyObject](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L5) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isEmptyObject](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L5) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isEmptyObject](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L5) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isEmptyObject](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L5) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isEmptyObject](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L5) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isEmptyObject](https://github.com/drawdb-io/drawdb/blob/a72a92dfa6bf6d0a732d05a3d70eeb83fb19b7ef/src/utils/diff.js#L5) · Check the runtime value type · input `[null]` · expected `false` · observed `false`

### heyform/heyform

- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/answer-utils/src/translation.ts#L167) · Check the runtime value type · input `[{}]` · expected `true` · observed `true`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/answer-utils/src/translation.ts#L167) · Check the runtime value type · input `[{"label":"x"}]` · expected `true` · observed `true`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/answer-utils/src/translation.ts#L167) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/answer-utils/src/translation.ts#L167) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/answer-utils/src/translation.ts#L167) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/answer-utils/src/translation.ts#L167) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/answer-utils/src/translation.ts#L167) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/answer-utils/src/translation.ts#L167) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [isBlank](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/apps/validate-config.ts#L8) · An empty string has no content · input `[""]` · expected `true` · observed `true`
- [isBlank](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/apps/validate-config.ts#L8) · Text has content · input `["example"]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/utils/translation.ts#L73) · Check the runtime value type · input `[{}]` · expected `true` · observed `true`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/utils/translation.ts#L73) · Check the runtime value type · input `[{"label":"x"}]` · expected `true` · observed `true`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/utils/translation.ts#L73) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/utils/translation.ts#L73) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/utils/translation.ts#L73) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/utils/translation.ts#L73) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/utils/translation.ts#L73) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/server/src/utils/translation.ts#L73) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [isBoolean](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L16) · Check the runtime value type · input `[{}]` · expected `false` · observed `unknown`
- [isBoolean](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L16) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `unknown`
- [isBoolean](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L16) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `unknown`
- [isBoolean](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L16) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `unknown`
- [isBoolean](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L16) · Check the runtime value type · input `["text"]` · expected `false` · observed `unknown`
- [isBoolean](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L16) · Check the runtime value type · input `[3]` · expected `false` · observed `unknown`
- [isBoolean](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L16) · Check the runtime value type · input `[false]` · expected `true` · observed `unknown`
- [isBoolean](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L16) · Check the runtime value type · input `[null]` · expected `false` · observed `unknown`
- [isString](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L20) · Check the runtime value type · input `[{}]` · expected `false` · observed `unknown`
- [isString](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L20) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `unknown`
- [isString](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L20) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `unknown`
- [isString](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L20) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `unknown`
- [isString](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L20) · Check the runtime value type · input `["text"]` · expected `true` · observed `unknown`
- [isString](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L20) · Check the runtime value type · input `[3]` · expected `false` · observed `unknown`
- [isString](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L20) · Check the runtime value type · input `[false]` · expected `false` · observed `unknown`
- [isString](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L20) · Check the runtime value type · input `[null]` · expected `false` · observed `unknown`
- [isNumber](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L24) · Check the runtime value type · input `[{}]` · expected `false` · observed `unknown`
- [isNumber](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L24) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `unknown`
- [isNumber](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L24) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `unknown`
- [isNumber](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L24) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `unknown`
- [isNumber](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L24) · Check the runtime value type · input `["text"]` · expected `false` · observed `unknown`
- [isNumber](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L24) · Check the runtime value type · input `[3]` · expected `true` · observed `unknown`
- [isNumber](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L24) · Check the runtime value type · input `[false]` · expected `false` · observed `unknown`
- [isNumber](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/utils/src/helper.ts#L24) · Check the runtime value type · input `[null]` · expected `false` · observed `unknown`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Builder/Translations/utils.ts#L41) · Check the runtime value type · input `[{}]` · expected `true` · observed `true`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Builder/Translations/utils.ts#L41) · Check the runtime value type · input `[{"label":"x"}]` · expected `true` · observed `true`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Builder/Translations/utils.ts#L41) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Builder/Translations/utils.ts#L41) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Builder/Translations/utils.ts#L41) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Builder/Translations/utils.ts#L41) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Builder/Translations/utils.ts#L41) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isPlainObject](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Builder/Translations/utils.ts#L41) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [isBlank](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Integrations/IntegrationSettingsItem.tsx#L11) · An empty string has no content · input `[""]` · expected `true` · observed `true`
- [isBlank](https://github.com/heyform/heyform/blob/cfc578f688f03807833d6703e284c2238d9d47b5/packages/webapp/src/pages/form/Integrations/IntegrationSettingsItem.tsx#L11) · Text has content · input `["example"]` · expected `false` · observed `false`

### plankanban/planka

- Additional authored assertion · client/src/utils/filter-card-labels.test.js:12 · consistent
- Additional authored assertion · client/src/utils/filter-card-labels.test.js:22 · consistent
- Additional authored assertion · client/src/utils/filter-card-labels.test.js:32 · consistent

### TypeCellOS/BlockNote

- [clamp](https://github.com/TypeCellOS/BlockNote/blob/f70cbc1d92f91a53bac1712683e00aacc646e4c0/packages/core/src/extensions/SideMenu/sideMenuHover.ts#L18) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/TypeCellOS/BlockNote/blob/f70cbc1d92f91a53bac1712683e00aacc646e4c0/packages/core/src/extensions/SideMenu/sideMenuHover.ts#L18) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/TypeCellOS/BlockNote/blob/f70cbc1d92f91a53bac1712683e00aacc646e4c0/packages/core/src/extensions/SideMenu/sideMenuHover.ts#L18) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/TypeCellOS/BlockNote/blob/f70cbc1d92f91a53bac1712683e00aacc646e4c0/packages/core/src/extensions/SideMenu/sideMenuHover.ts#L18) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/TypeCellOS/BlockNote/blob/f70cbc1d92f91a53bac1712683e00aacc646e4c0/packages/core/src/extensions/SideMenu/sideMenuHover.ts#L18) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`

### ueberdosis/tiptap

- [isNumber](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isNumber.ts#L1) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isNumber](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isNumber.ts#L1) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isNumber](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isNumber.ts#L1) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isNumber](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isNumber.ts#L1) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isNumber](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isNumber.ts#L1) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isNumber](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isNumber.ts#L1) · Check the runtime value type · input `[3]` · expected `true` · observed `true`
- [isNumber](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isNumber.ts#L1) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isNumber](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isNumber.ts#L1) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [isString](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isString.ts#L1) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isString](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isString.ts#L1) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isString](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isString.ts#L1) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isString](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isString.ts#L1) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isString](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isString.ts#L1) · Check the runtime value type · input `["text"]` · expected `true` · observed `true`
- [isString](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isString.ts#L1) · Check the runtime value type · input `[3]` · expected `false` · observed `false`
- [isString](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isString.ts#L1) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isString](https://github.com/ueberdosis/tiptap/blob/31e6bf12141aeab8624138ed8f8568961a2fa452/packages/core/src/utilities/isString.ts#L1) · Check the runtime value type · input `[null]` · expected `false` · observed `false`

### firefly-iii/firefly-iii

- [serialize](https://github.com/firefly-iii/firefly-iii/blob/0c0fd18ba9ebe6d32bff54971aa283d72324df7e/resources/assets/v3/js/util/serialize.js#L1) · Keep every key and value after query-string decoding · input `[{"title":"hello world"}]` · expected `true` · observed `true`
- [serialize](https://github.com/firefly-iii/firefly-iii/blob/0c0fd18ba9ebe6d32bff54971aa283d72324df7e/resources/assets/v3/js/util/serialize.js#L1) · Keep every key and value after query-string decoding · input `[{"title":"blue & green","page":"2"}]` · expected `true` · observed `true`
- [serialize](https://github.com/firefly-iii/firefly-iii/blob/0c0fd18ba9ebe6d32bff54971aa283d72324df7e/resources/assets/v3/js/util/serialize.js#L1) · Keep every key and value after query-string decoding · input `[{}]` · expected `true` · observed `true`

### freeCodeCamp/chapter

- [capitalize](https://github.com/freeCodeCamp/chapter/blob/5d74f386c6c943004a2503101aa559dbe8d636d0/client/src/util/capitalize.ts#L1) · A second formatting pass should leave the first result unchanged · input `["two words"]` · expected `true` · observed `true`
- [capitalize](https://github.com/freeCodeCamp/chapter/blob/5d74f386c6c943004a2503101aa559dbe8d636d0/client/src/util/capitalize.ts#L1) · A second formatting pass should leave the first result unchanged · input `["  one   two "]` · expected `true` · observed `true`
- [capitalize](https://github.com/freeCodeCamp/chapter/blob/5d74f386c6c943004a2503101aa559dbe8d636d0/client/src/util/capitalize.ts#L1) · A second formatting pass should leave the first result unchanged · input `["First-Second"]` · expected `true` · observed `true`

### appflowy-io/appflowy-web

- [unique](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/playwright/bdd/steps/published-document-template-dependencies.steps.ts#L915) · Keep the first occurrence of each item · input `[[]]` · expected `[]` · observed `[]`
- [unique](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/playwright/bdd/steps/published-document-template-dependencies.steps.ts#L915) · Keep the first occurrence of each item · input `[[1,1,2]]` · expected `[1,2]` · observed `[1,2]`
- [unique](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/playwright/bdd/steps/published-document-template-dependencies.steps.ts#L915) · Keep the first occurrence of each item · input `[[3,2,3,1]]` · expected `[3,2,1]` · observed `[3,2,1]`
- [isNumber](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/scripts/dashboard-parity/compare-visual-parity.mjs#L209) · Check the runtime value type · input `[{}]` · expected `false` · observed `false`
- [isNumber](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/scripts/dashboard-parity/compare-visual-parity.mjs#L209) · Check the runtime value type · input `[{"label":"x"}]` · expected `false` · observed `false`
- [isNumber](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/scripts/dashboard-parity/compare-visual-parity.mjs#L209) · Check the runtime value type · input `[["x"]]` · expected `false` · observed `false`
- [isNumber](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/scripts/dashboard-parity/compare-visual-parity.mjs#L209) · Check the runtime value type · input `[[{"id":1}]]` · expected `false` · observed `false`
- [isNumber](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/scripts/dashboard-parity/compare-visual-parity.mjs#L209) · Check the runtime value type · input `["text"]` · expected `false` · observed `false`
- [isNumber](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/scripts/dashboard-parity/compare-visual-parity.mjs#L209) · Check the runtime value type · input `[3]` · expected `true` · observed `true`
- [isNumber](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/scripts/dashboard-parity/compare-visual-parity.mjs#L209) · Check the runtime value type · input `[false]` · expected `false` · observed `false`
- [isNumber](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/scripts/dashboard-parity/compare-visual-parity.mjs#L209) · Check the runtime value type · input `[null]` · expected `false` · observed `false`
- [median](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/board-group-calculation.ts#L200) · Numeric median · input `[[1]]` · expected `1` · observed `1`
- [median](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/board-group-calculation.ts#L200) · Numeric median · input `[[1,3,8]]` · expected `3` · observed `3`
- [median](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/board-group-calculation.ts#L200) · Numeric median · input `[[1,3,5,7]]` · expected `4` · observed `4`
- [median](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/chart-config/aggregate.ts#L178) · Numeric median · input `[[1]]` · expected `1` · observed `1`
- [median](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/chart-config/aggregate.ts#L178) · Numeric median · input `[[3,1,8]]` · expected `3` · observed `3`
- [median](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/chart-config/aggregate.ts#L178) · Numeric median · input `[[1,3,5,7]]` · expected `4` · observed `4`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/chart-scale.ts#L42) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/chart-scale.ts#L42) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/chart-scale.ts#L42) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/chart-scale.ts#L42) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/chart-scale.ts#L42) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`
- [uniq](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/dispatch/relation.ts#L69) · Keep the first occurrence of each item · input `[[]]` · expected `[]` · observed `[]`
- [uniq](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/dispatch/relation.ts#L69) · Keep the first occurrence of each item · input `[[1,1,2]]` · expected `[1,2]` · observed `[1,2]`
- [uniq](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/dispatch/relation.ts#L69) · Keep the first occurrence of each item · input `[[3,2,3,1]]` · expected `[3,2,1]` · observed `[3,2,1]`
- [uniq](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/relation/cell.ts#L7) · Keep the first occurrence of each item · input `[[]]` · expected `[]` · observed `[]`
- [uniq](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/relation/cell.ts#L7) · Keep the first occurrence of each item · input `[[1,1,2]]` · expected `[1,2]` · observed `[1,2]`
- [uniq](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/application/database-yjs/relation/cell.ts#L7) · Keep the first occurrence of each item · input `[[3,2,3,1]]` · expected `[3,2,1]` · observed `[3,2,1]`
- [slugify](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/as-template/utils.ts#L3) · A second formatting pass should leave the first result unchanged · input `["two words"]` · expected `true` · observed `true`
- [slugify](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/as-template/utils.ts#L3) · A second formatting pass should leave the first result unchanged · input `["  one   two "]` · expected `true` · observed `true`
- [slugify](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/as-template/utils.ts#L3) · A second formatting pass should leave the first result unchanged · input `["First-Second"]` · expected `true` · observed `true`
- [isEmpty](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/form/FormBody.tsx#L785) · An empty string has no content · input `[""]` · expected `true` · observed `true`
- [isEmpty](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/form/FormBody.tsx#L785) · Text has content · input `["example"]` · expected `false` · observed `unknown`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/presentation/mindmap-popover.ts#L5) · Limit a number to the inclusive range · input `[-1,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/presentation/mindmap-popover.ts#L5) · Limit a number to the inclusive range · input `[0,0,5]` · expected `0` · observed `0`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/presentation/mindmap-popover.ts#L5) · Limit a number to the inclusive range · input `[3,0,5]` · expected `3` · observed `3`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/presentation/mindmap-popover.ts#L5) · Limit a number to the inclusive range · input `[5,0,5]` · expected `5` · observed `5`
- [clamp](https://github.com/appflowy-io/appflowy-web/blob/8bea7994a80c53933377e1098723bbd2be6f6cdf/src/components/presentation/mindmap-popover.ts#L5) · Limit a number to the inclusive range · input `[6,0,5]` · expected `5` · observed `5`

### logseq/logseq

- [unique](https://github.com/logseq/logseq/blob/d3d52af0a66401c6bd8eff32d77e4fe42738f8ed/.agents/skills/logseq-dependency-upgrade/scripts/audit_logseq_dependencies.mjs#L352) · Keep the first occurrence of each item · input `[[]]` · expected `[]` · observed `[]`
- [unique](https://github.com/logseq/logseq/blob/d3d52af0a66401c6bd8eff32d77e4fe42738f8ed/.agents/skills/logseq-dependency-upgrade/scripts/audit_logseq_dependencies.mjs#L352) · Keep the first occurrence of each item · input `[[1,1,2]]` · expected `[1,2]` · observed `[1,2]`
- [unique](https://github.com/logseq/logseq/blob/d3d52af0a66401c6bd8eff32d77e4fe42738f8ed/.agents/skills/logseq-dependency-upgrade/scripts/audit_logseq_dependencies.mjs#L352) · Keep the first occurrence of each item · input `[[3,2,3,1]]` · expected `[3,2,1]` · observed `[3,2,1]`

Run `node scripts/behavior-report45.mjs --followup` to recount the stored results. For fresh runs, set BUGSY_UNSEEN to 42, 43 or 45 and BUGSY_FULL to a separate empty directory per group. Run `python scripts/full41.py`, then `node scripts/behavior45.mjs`. For group 45 run `node scripts/behavior45.mjs --published` first with BUGSY_PACKAGE set to the installed v0.21.1 package directory. Set BUGSY_FOLLOWUP to 1. Clear BUGSY_PACKAGE before measuring the current checkout.
