# Does the retry policy actually recover?

We replayed a synthetic dependency inside six previously sampled projects. The selection was based on an exported asynchronous function accepting an operation and catching failures. These are development examples, not a blind holdout. No network requests, production data or upstream installations were needed for the replay.

| Project and source | Immediate success | One transient failure | Persistent failure | Retry control | Original controls completed out of 60 |
| --- | --- | --- | --- | --- | --- |
| [mattermost/mattermost](https://github.com/mattermost/mattermost/blob/909513e958230e26a2f5652025b686dbfca6e036/webapp/channels/src/utils/chunk_load.ts#L31) | 1 | 2 | 2 | different | 1 → 2 |
| [midday-ai/midday](https://github.com/midday-ai/midday/blob/51587319f26a0ffaa9dfccab1920373cb65689b7/packages/documents/src/utils/retry.ts#L5) | 1 | 2 | 3 | consistent | 1 → 2 |
| [posthog/posthog](https://github.com/posthog/posthog/blob/91bf421c3992a75773e7b2a5194978f76b57fa22/nodejs/src/common/utils/retries.ts#L70) | 1 | 2 | 3 | consistent | 1 → 2 |
| [outline/outline](https://github.com/outline/outline/blob/4cfd20ef180b1c80301667266802e3ccaf9c0264/server/storage/database.ts#L201) | unknown | unknown | unknown | incomplete | 1 → 1 |
| [formbricks/formbricks](https://github.com/formbricks/formbricks/blob/5f7615d6dd86d19152bd7e440c60ae26d4e84578/packages/database/src/errors.ts#L120) | 1 | unknown | unknown | incomplete | 1 → 1 |
| [dubinc/dub](https://github.com/dubinc/dub/blob/d491d094ff6d0285916338ce9df27a21690df4e8/apps/web/lib/api/utils/with-prisma-retry.ts#L23) | 1 | unknown | unknown | incomplete | 1 → 1 |

The three columns give observed calls to the synthetic operation. The existing integration-timeouts control expects 1, 2 and 3. Its input requests zero, one or nine consecutive failures before success. Only three comparable results from the same declaration complete a control. A target that rejects this type of failure, has unmet dependencies or never settles can remain incomplete. The timer simulates callback ordering, not actual latency, browser scheduling or successful delivery.

## Customer impact

Mattermost’s chunk loader returns a successful receipt after one transient failure. A persistent failure stops after two attempts. The implementation explicitly retries once. That differs from the three-attempt reference, and may be intentional. Check the recovery action users see after a failed download before changing the limit.

Midday’s retry helper returns the receipt on the second call after a transient timeout. Persistent failures stop after three attempts. In a disposable copy we lowered the default from two retries to one. Two examples were unchanged, one regressed. Restoring the original default recovered the same example. This is a controlled change to a published helper. It is not a claim about a shipped issue.

[Source-level attempts](../../benchmarks/async-retry.json) · [Revision comparison](../../benchmarks/retry-change.json)

## Reproduce

From the checkout, install the locked dependencies with Node 24. Use the pinned samples described in APPLICATION-REPORT.md, SCENARIO-REPORT.md and DEPENDENCY-REPORT.md. Run node scripts/retry-cohort.mjs and node scripts/retry-proof.mjs, then node scripts/retry-report.mjs. The cohort checks file contents against stored input digests. Synthetic receipts provide no assurance about real services.
