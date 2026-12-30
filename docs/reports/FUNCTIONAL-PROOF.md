# What a passing formatter mock can hide

Mr Bugsy replayed ten examples from a [pinned Appsmith test file](https://github.com/appsmithorg/appsmith/blob/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693/app/client/src/widgets/InputWidget/component/utilities.test.ts#L8). Eight use a mocked number formatter. All eight matched with the mock. Two disagreed with the real Node formatter. The two other examples matched without a formatter.

## Reproduce

From an installed checkout on Node 24, run `npm run demo:locale`. The demo fetches the helper and test from the pinned revision, verifies both SHA-256 digests and uses a separate isolated context for each call. To run offline, set APPSMITH_FOLDER to the pinned checkout with original line endings and run `node scripts/locale-proof.mjs`.

## What someone entering a number might see

| Example | Test formatter | Native formatter | What to do |
|---|---|---|---|
| [Two decimal places](https://github.com/appsmithorg/appsmith/blob/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693/app/client/src/widgets/InputWidget/component/utilities.test.ts#L38) | 1,234,560.981 | 1,234,560.98 | Decide whether the display should round to two places. The mock ignores the requested fraction limit. Keep a native assertion for this choice. |
| [Italian thousands separator](https://github.com/appsmithorg/appsmith/blob/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693/app/client/src/widgets/InputWidget/component/utilities.test.ts#L77) | Period | Comma | The helper falls back to a comma when no group appears. Use a five-digit probe and verify grouping separately from decimal punctuation. |

On Node 24.14.1 with ICU 78.2, the Italian formatter supplies no group token for 1000.1. It supplies a period for 10000.1. The [helper](https://github.com/appsmithorg/appsmith/blob/5af68d14a35ae259c2d94c8d8a6ac9e873a5f693/app/client/src/widgets/InputWidget/component/utilities.ts#L106) uses the smaller probe. Locale behavior may differ across runtimes.

| In-memory version | Native agreements | Mock agreements | Unknown native examples |
|---|---:|---:|---:|
| Original | 8/10 | 8/8 | 0 |
| Five-digit grouping probe | 9/10 | 8/8 | 0 |
| Original restored | 8/10 | 8/8 | 0 |

The second pass adds no coverage credit. The grouping proposal leaves the precision decision open. No upstream files, tests or user data were changed. The result concerns the display helper alone. No stored amount, charge or deployed user session was checked.

## What the MCP does automatically

With function replay enabled, Mr Bugsy detects supported top-level Jest and Vitest formatter spies. It replays a bounded arrow implementation in the isolated runtime. Read-only navigator language access gets a synthetic en-US locale. Other browser APIs still require fixtures. When the mock matches and the real formatter disagrees, the report includes the example location, mock location, and both display values for short numeric strings. Other text is withheld. Complex hooks, mock resets and missing dependencies can prevent a comparison. This is isolated function replay, not an execution of the full upstream suite.

The preview.9 receipts are in benchmarks/functional-proof30.json. Preview.8 results remain in benchmarks/functional-proof29.json. No unseen cohort was added for this follow-up.
