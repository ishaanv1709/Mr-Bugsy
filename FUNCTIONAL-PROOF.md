# Italian number grouping in Appsmith

Mr Bugsy preview.8 reproduced an inconsistency between the [pinned implementation](https://github.com/appsmithorg/appsmith/blob/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693/app/client/src/widgets/InputWidget/component/utilities.ts#L106) and [its test](https://github.com/appsmithorg/appsmith/blob/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693/app/client/src/widgets/InputWidget/component/utilities.test.ts#L77). Node 24.14.1 with ICU 78.2 uses no thousands separator for 1000.1 in Italian. The helper consequently returns its comma fallback. The test expects a period. That can make the grouping symbol indistinguishable from the decimal symbol. No deployed customer impact was measured.

## Reproduce

With dependencies installed, run `node scripts/locale-proof.mjs --download`. This downloads only the pinned helper and test, verifies their SHA-256 digests, and runs isolated calls. No Appsmith installation is needed. For an offline run set APPSMITH_FOLDER to the checkout with original line endings and omit --download. Locale data varies with runtime. The demo reports the installed Node and ICU versions and checks against native number formatting.

## Proposed change

Use 10000.1 as the grouping probe. This exposes the group token on this runtime. All edits were in memory.

| Input | English | Italian | Compared assertions agreeing | Unknown |
|---|---|---|---:|---:|
| Original | Pass | Different | 5/6 | 4 |
| Larger probe | Pass | Pass | 6/6 | 4 |
| Original restored | Pass | Different | 5/6 | 4 |

## Runtime verification

Only the three affected samples were replayed through MCP. These are follow-up tests on known code. No new blind cohort was used. The original 60-control result has not been remeasured across all 20.

| Project | Completed before | Completed after | Unknown after | Differences after |
|---|---:|---:|---:|---:|
| Langfuse | 62 | 67 | 24 | 0 |
| Appsmith | 197 | 197 | 65 | 1 |
| tldraw | 142 | 144 | 46 | 0 |

Langfuse now gets numeric source tokens in JSON revivers and uses a pinned lossless-json 4.3.0 library in isolation. Appsmith's drag calculation passes the non-strict equality check with its undefined field. For tldraw, segmentation and the explicit fallback both ran. One earlier case ID was replaced when the missing feature was included in its identity. Read benchmarks/functional-proof29.json for exact sites, digests, outcomes and dropped IDs. These results cover individual functions. The full applications were not installed or launched.
