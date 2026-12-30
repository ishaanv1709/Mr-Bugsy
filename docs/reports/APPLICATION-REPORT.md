# Application replay on twenty SaaS repositories

The second cohort was pinned with the engine and sampler before source download in commit 255a0ba95cfd5a9e78e34c461a6ca3b3a23ca087. No repository installs or live service tests. Results reflect sampled source code, guest dependencies and synthetic input. An unresolved call counts as neither a pass nor a failure. Coverage of linked calls is distinct from coverage of all project features.

## Read the numbers

The fixed suite has 60 original controls. The table identifies any completed controls. Display encoding uses the original three strings and compares parsed text after a React static render. A calibration marker selects a text surface before any scored cases run. This verifies that surface alone. CSS imports may be omitted, and isolated JSX leaves are identified explicitly. This does not verify the surrounding app or deployed behavior. All static links, inferred models and browser field reconstructions are excluded.

## Ten previous projects

1769 of 1917 linked calls returned comparisons (92.3%). 1769 agreed, 0 differed and 148 could not be compared. 10 projects completed at least one original control, covering 1 distinct controls across the cohort. 1771 additional unsupported cases or syntax instances were skipped during extraction.

1022 of the 1,168 prior unknown IDs returned outputs. 146 prior IDs remain unverified. Prior samples are retained byte for byte and augmented with dependencies and UI files.

| Project | Sample / eligible files | Before | Compared | Different | Unknown | Recovered | Completed control and source |
|---|---:|---:|---:|---:|---:|---:|---|
| [formbricks/formbricks](https://github.com/formbricks/formbricks/tree/5f7615d6dd86d19152bd7e440c60ae26d4e84578) | 600 / 9079 | 54 | 489 | 0 | 20 | 432 / 452 | [display-encoding (React static render)](https://github.com/formbricks/formbricks/blob/5f7615d6dd86d19152bd7e440c60ae26d4e84578/apps/web/modules/ee/unify-feedback/topics-subtopics/components/topics-subtopics-gate.tsx#L84) |
| [documenso/documenso](https://github.com/documenso/documenso/tree/9ffe6f6dddc080e511b3dfac22e9de7f7d1f28b5) | 600 / 2538 | 18 | 67 | 0 | 4 | 46 / 50 | [display-encoding (React static render)](https://github.com/documenso/documenso/blob/9ffe6f6dddc080e511b3dfac22e9de7f7d1f28b5/apps/remix/app/components/embed/authoring/embed-authoring-error.tsx#L112) |
| [umami-software/umami](https://github.com/umami-software/umami/tree/71b7be542490e6b7b342e4cf6873af592fbc1833) | 600 / 1552 | 80 | 126 | 0 | 11 | 43 / 54 | [display-encoding (React static render without CSS)](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/components/common/Badge.tsx#L9) |
| [dubinc/dub](https://github.com/dubinc/dub/tree/d491d094ff6d0285916338ce9df27a21690df4e8) | 600 / 2223 | 0 | 3 | 0 | 0 | 0 / 0 | [display-encoding (React static render)](https://github.com/dubinc/dub/blob/d491d094ff6d0285916338ce9df27a21690df4e8/apps/web/ui/folders/folder-info-panel.tsx#L97) |
| [linkwarden/linkwarden](https://github.com/linkwarden/linkwarden/tree/9c83eff065611f237ea8f433106fdd312768d32e) | 429 / 692 | 58 | 77 | 0 | 10 | 17 / 26 | [display-encoding (React static render)](https://github.com/linkwarden/linkwarden/blob/9c83eff065611f237ea8f433106fdd312768d32e/apps/extension/src/%40/components/Container.tsx#L7) |
| [openstatusHQ/openstatus](https://github.com/openstatusHQ/openstatus/tree/c0ce1e0ebddf452fd8c45e31b529fecf08e03c3e) | 600 / 3770 | 127 | 283 | 0 | 10 | 151 / 161 | [display-encoding (React static render)](https://github.com/openstatusHQ/openstatus/blob/c0ce1e0ebddf452fd8c45e31b529fecf08e03c3e/apps/web/src/content/mdx-components/card.tsx#L6) |
| [midday-ai/midday](https://github.com/midday-ai/midday/tree/51587319f26a0ffaa9dfccab1920373cb65689b7) | 600 / 2098 | 143 | 326 | 0 | 0 | 180 / 180 | [display-encoding (React static render)](https://github.com/midday-ai/midday/blob/51587319f26a0ffaa9dfccab1920373cb65689b7/packages/workbench/src/ui/components/layout/shell.tsx#L49) |
| [useplunk/plunk](https://github.com/useplunk/plunk/tree/c67cafd29ec9ff72a11bd602ef01dbe5d8079313) | 581 / 857 | 96 | 138 | 0 | 9 | 39 / 48 | [display-encoding (React static render)](https://github.com/useplunk/plunk/blob/c67cafd29ec9ff72a11bd602ef01dbe5d8079313/apps/wiki/components/home/send-fragment.tsx#L6) |
| [twentyhq/twenty](https://github.com/twentyhq/twenty/tree/c05093567e5697e37963452454c75b2ea3ecd912) | 600 / 43941 | 37 | 74 | 0 | 37 | 34 / 71 | [display-encoding (React static render)](https://github.com/twentyhq/twenty/blob/c05093567e5697e37963452454c75b2ea3ecd912/packages/twenty-ui/src/components/feedback/ApprovalCard/internal/ApprovalCardHeightLimit.tsx#L5) |
| [nocodb/nocodb](https://github.com/nocodb/nocodb/tree/0a7ef2153282a24d0eb72dd97329552f0d07fa8c) | 600 / 2572 | 104 | 186 | 0 | 47 | 80 / 126 | [display-encoding (React JSX leaf)](https://github.com/nocodb/nocodb/blob/0a7ef2153282a24d0eb72dd97329552f0d07fa8c/packages/nocodb/src/services/mail/templates/base-invite.tsx#L27) |

### Execution modes

* React static render (8)
* React static render without CSS (1)
* React JSX leaf (1)

### Missing results

* unsupported runtime or exception (117)
* requires per-test environment setup (3)
* browser fixture required (28)

## Ten new projects

882 of 1235 linked calls returned comparisons (71.4%). 878 agreed, 4 differed and 353 could not be compared. 9 projects completed at least one original control, covering 1 distinct controls across the cohort. 1642 additional unsupported cases or syntax instances were skipped during extraction.

| Project | Sample / eligible files | Before | Compared | Different | Unknown | Recovered | Completed control and source |
|---|---:|---:|---:|---:|---:|---:|---|
| [langfuse/langfuse](https://github.com/langfuse/langfuse/tree/a0d8479b35101abe8214061345a8a6b88df5d711) | 600 / 8540 | n/a | 45 | 2 | 13 | n/a | [display-encoding (React static render)](https://github.com/langfuse/langfuse/blob/a0d8479b35101abe8214061345a8a6b88df5d711/web/src/components/metric-strip/MetricStripHeaderRow.tsx#L4) |
| [novuhq/novu](https://github.com/novuhq/novu/tree/d1a6461381d56fa3f5e532df9b5f8bf6de48c412) | 600 / 10953 | n/a | 121 | 0 | 24 | n/a | [display-encoding (React static render)](https://github.com/novuhq/novu/blob/d1a6461381d56fa3f5e532df9b5f8bf6de48c412/apps/dashboard/src/components/agents/web-chat-panel/assistant-ui/elements/reasoning.aui.tsx#L33) |
| [docmost/docmost](https://github.com/docmost/docmost/tree/b0185ffecb9af59892fe617c32def3530f1a9d8b) | 600 / 2652 | n/a | 95 | 0 | 36 | n/a | [display-encoding (React static render without CSS)](https://github.com/docmost/docmost/blob/b0185ffecb9af59892fe617c32def3530f1a9d8b/apps/client/src/components/ui/settings-row.tsx#L24) |
| [outline/outline](https://github.com/outline/outline/tree/4cfd20ef180b1c80301667266802e3ccaf9c0264) | 600 / 2602 | n/a | 222 | 1 | 133 | n/a | [display-encoding (React JSX leaf)](https://github.com/outline/outline/blob/4cfd20ef180b1c80301667266802e3ccaf9c0264/app/components/OwnersLabel.tsx#L98) |
| [makeplane/plane](https://github.com/makeplane/plane/tree/190755823bd96cac79bae49c07cc09b3234fb70b) | 600 / 3163 | n/a | 15 | 0 | 8 | n/a | [display-encoding (React static render)](https://github.com/makeplane/plane/blob/190755823bd96cac79bae49c07cc09b3234fb70b/apps/web/components/ui/markdown-to-component.tsx#L50) |
| [gitroomhq/postiz-app](https://github.com/gitroomhq/postiz-app/tree/98d02c140d00eb98e40072879f2a9d1bd5aa265c) | 360 / 889 | n/a | 3 | 0 | 0 | n/a | [display-encoding (React static render)](https://github.com/gitroomhq/postiz-app/blob/98d02c140d00eb98e40072879f2a9d1bd5aa265c/apps/frontend/src/components/ui/bottom.sheet.component.tsx#L33) |
| [activepieces/activepieces](https://github.com/activepieces/activepieces/tree/9fac8f00cee4e3d70ead17c06ee7f75b0cff6db3) | 600 / 27542 | n/a | 58 | 0 | 0 | n/a | [display-encoding (React static render)](https://github.com/activepieces/activepieces/blob/9fac8f00cee4e3d70ead17c06ee7f75b0cff6db3/packages/web/src/app/routes/platform/infra/workers/worker-groups/setup-guide.tsx#L91) |
| [hoppscotch/hoppscotch](https://github.com/hoppscotch/hoppscotch/tree/f690151d3f262c97305f87ddf141c6c39699b21e) | 425 / 1182 | n/a | 162 | 0 | 25 | n/a | None |
| [appsmithorg/appsmith](https://github.com/appsmithorg/appsmith/tree/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693) | 600 / 6983 | n/a | 114 | 1 | 10 | n/a | [display-encoding (React static render)](https://github.com/appsmithorg/appsmith/blob/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693/app/client/packages/storybook/src/components/StoryGrid.tsx#L9) |
| [toeverything/AFFiNE](https://github.com/toeverything/AFFiNE/tree/168c75c38729bb73abfbfbdeee5a1148ff34b978) | 600 / 7298 | n/a | 47 | 0 | 104 | n/a | [display-encoding (React static render)](https://github.com/toeverything/AFFiNE/blob/168c75c38729bb73abfbfbdeee5a1148ff34b978/packages/frontend/core/src/modules/workbench/view/sidebar/sidebar-header.tsx#L33) |

### Execution modes

* React static render (7)
* React static render without CSS (1)
* React JSX leaf (1)

### Missing results

* unsupported runtime or exception (295)
* requires dependencies or host features (17)
* browser fixture required (40)
* deadline (1)

### langfuse/langfuse discrepancies

* [packages/shared/src/utils/json.test.ts:30](https://github.com/langfuse/langfuse/blob/a0d8479b35101abe8214061345a8a6b88df5d711/packages/shared/src/utils/json.test.ts#L30) · parseJsonPrioritised · 2959931905be56d9 · check the original test harness before attributing this result to the upstream project.
* [packages/shared/src/utils/json.test.ts:55](https://github.com/langfuse/langfuse/blob/a0d8479b35101abe8214061345a8a6b88df5d711/packages/shared/src/utils/json.test.ts#L55) · parseJsonPrioritised · 8a2c3610f347af5b · check the original test harness before attributing this result to the upstream project.

### outline/outline discrepancies

* [app/utils/splitView.test.ts:274](https://github.com/outline/outline/blob/4cfd20ef180b1c80301667266802e3ccaf9c0264/app/utils/splitView.test.ts#L274) · isSplitViewModifierPressed · 2298c4da21a1bc9d · check the original test harness before attributing this result to the upstream project.

### appsmithorg/appsmith discrepancies

* [app/client/src/widgets/InputWidget/component/utilities.test.ts:77](https://github.com/appsmithorg/appsmith/blob/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693/app/client/src/widgets/InputWidget/component/utilities.test.ts#L77) · getGroupSeparator · a2086d8e99bedadc · check the original test harness before attributing this result to the upstream project.

## Reproduction

Use the source checkout containing these scripts, Node 24 and Python 3. Install the pinned project dependencies with npm ci --ignore-scripts. The Python sampler reads source archives as text. Every project gets its own MCP process. The sampler prioritizes JS and TS test pairs, relevant components and their imports, with a cap of 600 files. The MCP function replay path runs local examples without a network or provider. Dependency versions supplied by Bugsy may differ from upstream. A successful comparison is not an upstream test suite run.

~~~sh
python scripts/unseen-sample.py
python scripts/application-sample.py
node scripts/application-cohort.mjs
python scripts/application-sample.py --fresh
node scripts/application-cohort.mjs --fresh
node scripts/application-report.mjs
~~~
