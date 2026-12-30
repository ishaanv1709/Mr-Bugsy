# Mr Bugsy verification guide

## Start here

Ask your coding agent to review a local folder with review_saas_product. Supply the audience, desired outcome and business rules. Read nextActions, release.manifest and investigation.graph together. Reported checks are classified as passed, failed or unknown. Exclusions and uninspected areas are listed separately. A signal in source is a reason to check behavior. It cannot certify an application's private controls.

Run the packaged mr-bugsy-proof command for the complete three-stage synthetic example. The MCP equivalent is prove_fixture_improvement with approved_local_fixture set to true. The final fixture keeps the original delivery check even when the source warning disappears. The CLI saves receipts and raw output in a new mr-bugsy-evidence-* folder. The MCP returns structured results and screenshots and discards the temporary files.

| Origin | Meaning |
| --- | --- |
| Caller declaration | Results submitted to decide_release and record_release. A matching revision is necessary. These tools cannot authenticate external claims. |
| Local runner | The bundled demo observes process exit status, output, time, Node version and input digests. The CLI retains the output. The inner release report still labels the test records it received as caller-supplied. |
| External CI | Inspect the separate public [CI run](https://github.com/ishaanv1709/Mr-Bugsy/actions/workflows/team-replay.yml). No external attestation is inferred from local files. |
| Model | simulate_recovery runs policy scenarios. It does not execute your persistence layer. |

The receipt validator requires matching input digests, test records and output. Regenerate the inputs from independently reviewed files. Hashes identify changes, and cannot establish trust in a modified runner or authenticate who performed a run. The dependency digest covers the declared manifest and bundled build lock. Runtime transitive dependencies can differ. Raw logs are local. The public synthetic examples contain invented data.

## Source and history

Named JavaScript and TypeScript imports, declarations and route callbacks form a bounded call graph. A resolved declaration establishes a syntax link. Access checks, storage and asynchronous roles are inferred by name. Runtime effects, dynamic dispatch and database policies remain unknown. Unsupported files and analysis limits are reported. Up to 180 JS/TS files can be parsed. An exported operation can propose a new candidate even without a catalog rule. A candidate alone does not block release. Supply an approved rule under business_rules for an explicit requirement. Compare snapshot obligations, dependencies, routes and tests across revisions.

generate_regression_tests returns suggested handler bindings for common JS application stacks when recognized. Review each proposed diff. The assistant can call exported handlers through a common wrapper after local review. Map synthetic arguments, expected values and dependency doubles yourself. Framework-shaped fixture tests cover Express, Next.js and Supabase. They do not start a server or provision a database. Never run untrusted imports with secrets or network access.

Use record_release only when local persistence is desired. Inspect release_history before calling forget_release_history with source and confirm_latest_id. The latter deletes saved snapshots through the confirmed release in that project. It leaves project files and CLI evidence folders intact.

## Extra experiments

- Run npm run demo:restart on Node 22.13+ or 24. A SQLite queue and separate mock provider ledger survive a worker interruption after provider commit. Retry reconciles the pending record and a second retry leaves one effect. The exercise also verifies the removed role stays revoked. This is one controlled workflow.
- Run node --test replay/team/amounts.test.mjs for invoice-level cent rounding, discounts and cumulative payment limits. Six arithmetic mutations must be rejected. These are supplementary tests. They do not inflate the 25-check count.
- [Live sample](https://saas-audit-mcp-demo.vercel.app/api/replay) runs real synthetic handlers for invoice isolation, pending status and three team rules. The response identifies the recorded three-stage browser counts separately. Run the packaged command to repeat all browser checks.
- [Alternative evidence if the site is unavailable](https://github.com/ishaanv1709/Mr-Bugsy/tree/main/replay/results).

## Import an existing Jest report from a source checkout

Capture the reviewed revision before running your own trusted tests. Use a mapping file such as the following with the actual 64-character revision and an exact Jest fullName for each obligation.

    {"revision":"<revision>","tests":[{"id":"delivery","name":"invoice waits","critical":true}]}

Run `node scripts/import-tests.mjs jest.json mapping.json` on your local JSON report. Inspect the resulting tests array and provide it to decide_release for the same folder and brief. This source-only utility does not run the project. It preserves caller provenance and maps ambiguous results to unknown. No case name, stack trace or raw assertion text goes into the output records.
