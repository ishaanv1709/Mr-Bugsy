# Rewind

Ask your agent to **use Mr Bugsy Rewind on this Git project, find the smallest example that changed, show when it changed and ask which result to keep.** Add the customer complaint if you have one. The complaint ranks relevant changes using shared words. It does not establish a cause.

[Replay the shipping example](https://saas-audit-mcp-demo.vercel.app/demo/#rewind) · [Selected upstream fixes](../../benchmarks/public-replay.json) · [Separate compatibility sample](../../benchmarks/compatibility17.json)

## One request

Use review_saas_product with rewind true. Local projects and public GitHub repositories are supported. The default window covers five first-parent commits. Local reviews also compare the sampled working copy. The source model reads Git objects without moving HEAD. A missing file, unrecognized expression or changed signature leaves a gap.

    mr-bugsy-review --demo --rewind
    mr-bugsy-review . --rewind --complaint "checkout shipping changed" --depth 6
    mr-bugsy-review https://github.com/owner/project --rewind

The folder printed by the CLI contains report.md, report.json and candidate checks for changed examples. Each check defaults to the earlier result. Confirm that result or adjust the expected field before using the check. To verify the current source after a fix, run

    mr-bugsy-review . --check path/to/candidate-file.json

For the demo download, run mr-bugsy-review --demo --check shipping-rule.json to compare your chosen rule with the final synthetic revision.

Exit code 0 means the modeled result matches, 1 means it differs and 2 means it was unresolved. Report files can include project-specific paths and labels. Keep them private until reviewed. A check can be rerun in CI. Rewind never commits a candidate or decides business policy on its own.

## What it can establish

Rewind compares supported exported numeric JavaScript and TypeScript rules, literal JSX form requirements, recognized links, line totals and retry calculations. It looks near numeric literals and across bounded samples. The first reported difference is the smallest sampled witness under the search order. It can show a temporary regression even if the final revision looks like the first one. An adjacent transition indicates when the model changed. A real customer incident still needs separate evidence. The browser example displays a generated report and lets you choose the expected shipping fee.

Limits include 2 to 12 commits, 400 eligible files and 4 MB per historical revision, 100 numeric functions per frame and one to three input parameters. Working-copy reviews use the standard file sampler. Skipped files and unsupported logic limit conclusions. Rewind does not evaluate arbitrary code, database operations, libraries, network calls or full application state. Renames and ambiguous identities can lose continuity.

## Three different sources of evidence

1. The 60-category catalog reports candidate bindings. Partial invoice reads leave writes untested. Decimal line totals inferred from TSX only model multiplication. They do not prove price authority. The unchanged two-file invoice demo moves from zero matches to one partial match. The CLI demo compares four disposable reads with a separate scoped sample. Two incorrect results become zero. No original file is changed.
2. Project examples test source-derived expectations like a regional link destination or a bounded delay. These are separate from catalog results. A missing route may instead indicate a rewrite or incomplete sample. A decimal discrepancy does not establish an incorrect charge.
3. Existing project assertions may provide literal calls through relative ESM imports. They are linked without executing the target. A supported literal subset includes Node assert, AVA, Jest-style assertions and a narrow table form. Unsupported expressions are skipped. Test setup, mocks and other framework behavior are not replayed. On Node 24+, use mr-bugsy-review ./trusted-fixture --trusted-examples only after reviewing all local code and imports. This mode runs project modules in a separate permission-limited Node process. It is not a security sandbox. Never use it on unfamiliar downloaded code. Confirm failed calls in the real test suite.

## Public evidence

We selected three previously published corrections and checked the preceding and corrected revisions. The model was developed with knowledge of the fixes. This measures reproducibility, not blind recall. No deployed services were tested. The checkout files were parsed as data.

| Public correction | Original example | Corrected model |
| --- | --- | --- |
| [Medusa storefront](https://github.com/medusajs/nextjs-starter-medusa/commit/88ae4803764b4a25cdacf4298091b0843d130f50) | Empty cart leads to /usstore | /us/store |
| [p-retry timer cap](https://github.com/sindresorhus/p-retry/commit/4100a6db08976cfdeea52eacb881277805249881) | 429496729600 ms and NaN on two boundary examples | 2147483647 ms and 0 |
| [p-retry fractional limit](https://github.com/sindresorhus/p-retry/commit/127e14ef77ddb49c32615cbfd45d5584bdcdaae0) | A positive half-millisecond cap became zero | 1 ms |

Run node scripts/public-replay.mjs --fetch from an installed repository checkout to fetch the six pinned revisions and compare the four selected examples with the recorded results. Run node --test test/rewind.test.js test/project-examples.test.js for the generated Git history, working-copy guard, MCP call and controlled execution tests. The public sample is small and selected. Five of six additional projects had no matches in the 60-category library. The compatibility JSON reports this separately from the 577 candidate project assertions linked across two libraries. Those calls were not executed.

## Launch checklist

Keep third-party validation, general binding coverage, subjective user feedback and the launch video open. Passing the fixture tests does not establish those outcomes.
