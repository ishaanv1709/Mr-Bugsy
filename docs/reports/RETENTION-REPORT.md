# Did passing tests hide a change?

In a disposable copy of [Appwrite Console](https://github.com/appwrite/console/tree/843f17e6e0ebe1f6c6ef01efa1ec96ae9bb2f85c), the demo shifts weekday closing time from 17:00 to 16:00 UTC and changes the two affected test expectations. The same 15 current examples now pass. Comparing the parent reveals that two earlier expectations regressed. Restoring the files removes those differences. This is a controlled demonstration. It is not a claim about an upstream defect.

| Earlier example | Parent | Changed behavior |
|---|---|---|
| Wednesday 16:00:00 UTC | true | false |
| Friday 16:00:00 UTC | true | false |

From the installed checkout with Node 24 and Git, run `npm run demo:expectations`. It verifies two pinned source files, runs a temporary local repo through stdio MCP and the CLI, and writes current.md, checked.md, cli.md and restored.md in the printed directory. [Machine-readable results](../../benchmarks/expectations-demo.json).

## Did the original ten projects keep their results?

These are repeat measurements on previously seen inputs. The original run used 255a0ba. The second run used the extracted preview.5 package on the same pinned source files. The historical-expectations feature and platform-setting follow-up came afterward. New comparisons may reflect more linked examples. Unknowns and static evidence are excluded from comparisons.

| Project | Compared | Old result IDs retained | Old unknown IDs resolved | Differences | Unknown | Original controls out of 60 |
| --- | --- | --- | --- | --- | --- | --- |
| [langfuse/langfuse](https://github.com/langfuse/langfuse/tree/a0d8479b35101abe8214061345a8a6b88df5d711) | 45 → 60 | 45 / 45 | 0 | 2 → 2 | 13 → 29 | 1 → 1 |
| [novuhq/novu](https://github.com/novuhq/novu/tree/d1a6461381d56fa3f5e532df9b5f8bf6de48c412) | 121 → 179 | 121 / 121 | 0 | 0 → 0 | 24 → 40 | 1 → 1 |
| [docmost/docmost](https://github.com/docmost/docmost/tree/b0185ffecb9af59892fe617c32def3530f1a9d8b) | 95 → 153 | 95 / 95 | 0 | 0 → 0 | 36 → 51 | 1 → 1 |
| [outline/outline](https://github.com/outline/outline/tree/4cfd20ef180b1c80301667266802e3ccaf9c0264) | 222 → 295 | 221 / 222 | 0 | 1 → 0 | 133 → 195 | 1 → 1 |
| [makeplane/plane](https://github.com/makeplane/plane/tree/190755823bd96cac79bae49c07cc09b3234fb70b) | 15 → 17 | 15 / 15 | 0 | 0 → 0 | 8 → 8 | 1 → 1 |
| [gitroomhq/postiz-app](https://github.com/gitroomhq/postiz-app/tree/98d02c140d00eb98e40072879f2a9d1bd5aa265c) | 3 → 3 | 3 / 3 | 0 | 0 → 0 | 0 → 0 | 1 → 1 |
| [activepieces/activepieces](https://github.com/activepieces/activepieces/tree/9fac8f00cee4e3d70ead17c06ee7f75b0cff6db3) | 58 → 65 | 58 / 58 | 0 | 0 → 0 | 0 → 0 | 1 → 1 |
| [hoppscotch/hoppscotch](https://github.com/hoppscotch/hoppscotch/tree/f690151d3f262c97305f87ddf141c6c39699b21e) | 162 → 222 | 162 / 162 | 0 | 0 → 0 | 25 → 40 | 0 → 0 |
| [appsmithorg/appsmith](https://github.com/appsmithorg/appsmith/tree/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693) | 114 → 195 | 114 / 114 | 0 | 1 → 1 | 10 → 65 | 1 → 1 |
| [toeverything/AFFiNE](https://github.com/toeverything/AFFiNE/tree/168c75c38729bb73abfbfbdeee5a1148ff34b978) | 47 → 64 | 47 / 47 | 0 | 0 → 0 | 104 → 121 | 1 → 1 |

881 of the 882 prior comparison IDs returned. The one missing result previously disagreed in Outline’s split-view test. The test needs a click and timer setup, so that example is now unknown. No existing unknown was resolved on its original ID in this run. [Identity ledger](../../benchmarks/retention-ledger.json).

## Separate platform follow-up

Using the same 600 Outline files, comparison count moved from 295 to 317. 295 of 295 existing comparison IDs returned. 22 returned comparisons included a getter supplied by a test and a boolean assigned in its setup. These cover 18 previously unresolved example identities before distinguishing platform settings. The new IDs include the settings. The full follow-up has 177 unresolved examples. [Raw follow-up](../../benchmarks/retention-settings.json).

These are selected test assertions, not full suite execution. A changed expectation can be intentional. Review it before changing code. Incomplete imports, fixture setup or a renamed assertion can leave gaps.

To reproduce the original replay, regenerate .migration-runs/fresh21 with python scripts/application-sample.py --fresh, point BUGSY_ENTRY to the extracted preview.5 mcp.js and run node scripts/retention-cohort.mjs. Unset BUGSY_ENTRY, then run node scripts/retention-cohort.mjs --settings, npm run demo:expectations and node scripts/retention-report.mjs.
