# Mr Bugsy • 20-project functional replay

Preview.7 returned outputs on 20/20 sampled projects. Across both groups, 2713 comparisons completed, 2709 agreed and 4 differed. Another 1148 remained unknown. Parser exclusions are separate (3072). Original coverage is limited to 18/1,200 project-control pairs across 17/20 projects. These are isolated functional results. They cannot establish release readiness or security.

## Earlier ten on identical inputs

| Project | Earlier | Preview.6 | Preview.7 | Different | Unknown | Original /60 |
|---|---:|---:|---:|---:|---:|---:|
| langfuse/langfuse | 45 | 60 | 62 | 2 | 29 | 1 |
| novuhq/novu | 121 | 179 | 180 | 0 | 43 | 1 |
| docmost/docmost | 95 | 153 | 153 | 0 | 52 | 1 |
| outline/outline | 222 | 295 | 317 | 0 | 177 | 1 |
| makeplane/plane | 15 | 17 | 17 | 0 | 8 | 1 |
| gitroomhq/postiz-app | 3 | 3 | 3 | 0 | 0 | 1 |
| activepieces/activepieces | 58 | 65 | 65 | 0 | 0 | 1 |
| hoppscotch/hoppscotch | 162 | 222 | 223 | 0 | 44 | 0 |
| appsmithorg/appsmith | 114 | 195 | 197 | 2 | 65 | 1 |
| toeverything/AFFiNE | 47 | 64 | 64 | 0 | 121 | 1 |

Completed comparisons went from 882 → 1253 → 1281. Unknowns went from 353 → 549 → 539. Against the earlier run, 9 improved, 1 tied and 0 declined. These are the saved fresh21 samples. The separate APPLICATION-REPORT.md records 1,022 of the original 1,168 unknown IDs recovered on augmented samples, with 146 still unresolved. Those IDs belong to a different group.

### Earlier group disagreements to reproduce

- langfuse/langfuse packages/shared/src/utils/json.test.ts:30 parseJsonPrioritised
- langfuse/langfuse packages/shared/src/utils/json.test.ts:55 parseJsonPrioritised
- appsmithorg/appsmith app/client/src/utils/WidgetPropsUtils.test.tsx:52 getDraggingSpacesFromBlocks
- appsmithorg/appsmith app/client/src/widgets/InputWidget/component/utilities.test.ts:77 getGroupSeparator

Two Langfuse examples require precise numeric source tokens. In a separate capability check, JSON.parse passed the source token for 1e500 to its reviver on Node 24.14.1 and omitted it on the QuickJS guest. Recheck in the native runtime before attributing a precision bug to Langfuse. The Appsmith cases cover drag coordinates and Italian number grouping. Both still need native project confirmation.

### Why calls remain unknown across both groups

- 1012 unsupported runtime or exception
- 97 browser fixture required
- 28 requires dependencies or host features
- 6 requires global fixture
- 3 requires per-test environment setup
- 1 requires asynchronous setup or a mock
- 1 Guest lacks Intl.Segmenter. This checks fallback behavior only.

A runtime exception alone cannot distinguish an unavailable dependency from application behavior. Verify these in the project's native test environment before assigning a defect.

## Accounting for the second group's apparent failures

The two Metabase mismatches were comparison errors. JSON serialization dropped undefined object properties and turned undefined array entries into null. Both now agree. The tldraw array example at line 244 reappears under a different ID with signed zero preserved. The family emoji case at string.test.ts line 18 remains unknown because the guest lacks Intl.Segmenter. Six Payload examples use global setup unavailable to the runner. All six are now unknown, including four that previously agreed. No previous unknown ID in this group was converted to a pass.

Run node scripts/retention-cohort.mjs --preview7 with BUGSY_ENTRY pointing at the extracted MCP and the earlier sample cache present. Generate both tables from saved evidence with node scripts/final28-both.mjs.

# Mr Bugsy • ten pinned projects

Read each sequence as baseline 255a0ba → frozen preview.6 → follow-up preview.7. The first comparison used ten unseen revisions. The last used those same inputs after investigating the misses. Only the first comparison is blind. The pre-registered volume gate was missed on the blind run. On retest it was met.

| Project | Sample / eligible files | Completed | Disagree | Unknown | Original controls / 60 | Baseline IDs lost on retest |
|---|---:|---:|---:|---:|---:|---:|
| n8n-io/n8n | 600/29826 | 123 → 157 → 159 | 0 → 0 → 0 | 38 → 61 → 61 | 0 → 0 → 0 | 0 |
| getsentry/sentry | 600/11205 | 104 → 138 → 138 | 0 → 0 → 0 | 68 → 98 → 98 | 1 → 1 → 1 | 0 |
| immich-app/immich | 252/1321 | 0 → 0 → 15 | 0 → 0 → 0 | 9 → 10 → 10 | 0 → 0 → 0 | 0 |
| laurent22/joplin | 600/3346 | 27 → 33 → 33 | 0 → 0 → 0 | 1 → 11 → 11 | 1 → 1 → 1 | 0 |
| excalidraw/excalidraw | 600/862 | 129 → 181 → 181 | 0 → 0 → 0 | 36 → 49 → 49 | 1 → 1 → 1 | 0 |
| tldraw/tldraw | 600/3438 | 86 → 142 → 142 | 2 → 1 → 0 | 32 → 46 → 47 | 1 → 2 → 2 | 2 |
| metabase/metabase | 600/13886 | 94 → 132 → 132 | 0 → 2 → 0 | 148 → 207 → 207 | 1 → 1 → 1 | 0 |
| Budibase/budibase | 600/3012 | 89 → 170 → 172 | 0 → 0 → 0 | 26 → 47 → 47 | 0 → 1 → 1 | 0 |
| ToolJet/ToolJet | 600/7964 | 263 → 322 → 324 | 0 → 0 → 0 | 10 → 34 → 34 | 1 → 1 → 1 | 0 |
| payloadcms/payload | 600/8729 | 97 → 140 → 136 | 2 → 2 → 0 | 24 → 39 → 45 | 1 → 1 → 1 | 6 |

## What ran

- compared  1012 → 1415 → 1432
- consistent  1008 → 1410 → 1432
- different  4 → 5 → 0
- unknown  392 → 602 → 609
- skipped  1888 → 1647 → 1623
- executedContracts  218 → 298 → 298
- Projects with at least one completed comparison  9 → 9 → 10
- Projects with a completed original control  7 → 8 → 8
- Completed project-control pairs out of 600  7 → 9 → 9
- Distinct original categories on retest  display-encoding, integration-timeouts

Compared means that the local MCP invoked an isolated call and obtained a comparable output. A project assertion, a function, a test file and an original control have different denominators. Unknown includes unresolved attempts. Skipped counts parser exclusions separately. The sampler prioritizes JS/TS tests and direct dependencies, up to 600 files per project. No full application boot, database, browser session or live service was verified. Samples can omit most of a monorepo.

## Continuity

- blind  1011 IDs retained, 0 changed outcome, 1 dropped, 404 added. Of earlier unknowns, 0 completed, 391 remained unknown and 1 were absent.
- followup  1408 IDs retained, 2 changed outcome, 7 dropped, 24 added. Of earlier unknowns, 0 completed, 602 remained unknown and 0 were absent.
- overall  1004 IDs retained, 0 changed outcome, 8 dropped, 428 added. Of earlier unknowns, 0 completed, 391 remained unknown and 1 were absent.

IDs are exact runner identities within each project. A changed setup can produce a new ID. See benchmarks/final28-delta.json for each list and benchmarks/final28-results.json and final28-followup.json for sites, reasons and outcomes.

## What changed for customers

Immich search examples now use the test's own record builders and indexed expected results. The runner refuses unsupported mutations and shared references in this path. Nested undefined values now survive result transport. Unsupported explicit global stubs are left unknown. A guest missing Intl.Segmenter may split a family emoji. Verify that behavior in the intended browser before changing application code.

Remaining disagreements are reproduction leads only.

None.

## Historical check

The separate Midday replay used the upstream import tests from e0b6d22af1cd64f76097348c012aec194730cc95 against that revision and its parent 1a9dfdc35dff5245fa50de7a034ccf4f241c7c08. Four invalid amount inputs changed from two exceptions and two zeroes to NaN. The other 54 stayed unchanged. This reproduces an upstream correction. No new customer defect is claimed. See benchmarks/midday-pair-preview7.json.

## Reproduction

Run python scripts/final28-sample.py --fresh. From the project with dependencies installed, set BASELINE_ENTRY to the absolute path of the baseline mcp.js and CANDIDATE_ENTRY to the extracted preview.6 mcp.js. Run node scripts/final28.mjs. Then set CANDIDATE_ENTRY to the extracted preview.7 mcp.js and run node scripts/final28.mjs --followup. Run node scripts/final28-report.mjs to verify the receipts. Use an empty .migration-runs/final28 directory for a fresh run. Existing receipts cache completed pairs. These runs shared the local dependency tree. Time limits can change the number of completed calls.
