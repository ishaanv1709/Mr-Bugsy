# Mr Bugsy launch review

Ask your coding agent to run **review_security** on your local project. Ask for launchControls.reviewFirst, the evidence behind each item and the smallest proposed diff. Review changes before applying them. Rerun the relevant test and the review after the change.

The MCP is read-only. The coding agent needs separate editing access to implement a patch. Some changes require an owner, such as rotating a key, approving a data policy or retiring a live deployment. Never paste live credentials or customer information into the examples.

[Read a full example report](examples/launch-report.json) with a correction, an unresolved mismatch and a regression. Recreate it with **node scripts/launch-report.mjs** in a repository checkout.

## Source coverage

Use source_type **folder** with an absolute local path or **github** with a public HTTPS repository root. For private repositories use a permitted local checkout. The GitHub importer clones the default branch into a temporary directory and records the revision. It never pushes a change. Use **website** only for public-page context.

Check sourceInventory.paths, coverage.truncated, excludedEntries and failedEntries first. The reader samples up to 250 eligible files, at most 100,000 bytes each, omitting .env files, dependencies and generated directories. An omitted file cannot provide evidence. Evidence references include the source location and confidence when available.

## Compare a retest

Add the following optional arguments to review_security alongside source_type and source. Give each trial a short synthetic label. Samples must be positive. Count failures as events, including multiple failures per sample. The metric for each control is in the table below. Supply remaining only after repeating the same test on a changed build.

~~~json
{
  "measurements": [
    {"id":"record-ownership","trial":"team-export","samples":8,"failures":2,"remaining":0},
    {"id":"payment-confirmation","trial":"checkout","samples":4,"failures":1,"remaining":1}
  ],
  "header_policy": {}
}
~~~

The first row records a correction in caller-supplied evidence. The second remains open. A new failure after an initially matched case is a regression. Measurements and scalar examples are separate from code signals. The report records case numbers, expected, actual, after, outcome, remaining review items, evidence, suggested changes and retest instructions. A matched fixture does not prove production behavior. Unmeasured controls still appear. No claim is made that 60 runtime tests executed.

## Generate a response-header candidate

Pass header_policy only when requesting a proposal. Supply a flat JSON object containing just the current X-Content-Type-Options, Referrer-Policy and X-Permitted-Cross-Domain-Policies values if present. An empty object means none supplied. Keep cookies and credentials out. The proposal adds missing defaults and leaves differing policies for review. The preview checks a local Headers object. Test compatibility and verify real responses after integration.

    mr-bugsy-repair headers policy.json candidate.json

This command creates a new JSON file and refuses to overwrite one. It does not edit application code or deploy. A coding agent with local write access can separately implement a reviewed change. Ask for the diff, files changed, tests run, remaining unknowns and rollback instructions.

## Try a synthetic checkout review

Replace the source with your local folder. These sample outcomes are illustrative.

~~~json
{
  "source_type": "folder",
  "source": "examples/demo-app",
  "control_checks": {"payment-confirmation": "passed"},
  "control_examples": [
    {"id":"payment-confirmation","expected":1,"actual":2},
    {"id":"record-ownership","expected":false,"actual":false}
  ]
}
~~~

The first example represents two deliveries instead of one. It takes priority over the reported pass. The second represents a denied cross-customer read. Matching one example does not verify the entire control. Pass up to 200 boolean or numeric comparisons. Mismatch numbers start at one within each control. Supply passed, failed or unknown in control_checks only for results you actually have.

## How to read this guide

The last column lists IDs of existing related signals. An empty column means manual review or supplied evidence. A related signal alone does not establish the problem. Missing signals do not establish safety. The checklist includes privacy review questions, not legal conclusions. No live traffic, load generation or automatic production edits occur in the example.

| Control | Count these failures | Suggested change | Acceptance check | Related signals |
| --- | undefined | --- | --- | --- | --- |
| password-storage | legacy hashes remaining after migration login | Use a maintained password library with Argon2id and per-password salts. Migrate legacy hashes at sign-in. | A synthetic account upgrades once and subsequent login works. | weak-password-hash |
| login-limits | attempts accepted during configured cooldown | Bound login attempts by account and source. Add backoff and a recovery path. | A fake clock and a stub limiter exercise cooldown, recovery and unrelated accounts. |  |
| signing-key | retired keys accepted after cutoff | Load signing keys from managed secrets. Rotate exposed keys and review token invalidation. | Startup fails safely without a configured key. Rotation tests cover retired keys. | embedded-credential |
| token-lifetime | expired sessions accepted | Require expiry, issuer, audience and a fixed signature policy through the identity library. | Clock-based tests accept current tokens and reject expired or incomplete claims. | jwt-expiry-bypass unverified-jwt-decode jwt-none-algorithm |
| record-ownership | foreign records returned or modified | Scope each read and write to the authenticated tenant and role, including exports and jobs. | Two synthetic tenants see only their own fixtures. Denials leave data unchanged. | permissive-rls unscoped-record-read |
| input-schema | invalid requests reaching business logic | Parse request data against explicit types, bounds and writable fields before business logic. | Invalid input never reaches the mock repository. A valid request succeeds. | request-body-mass-assignment |
| query-binding | values interpolated into SQL text | Bind values through the database driver. Map sort keys to an allowlist. | A driver spy shows separate parameters and a stable query shape. | unsafe-query |
| body-budget | oversized requests reaching the handler | Bound request and upload sizes at both gateway and parser. Include decompressed limits. | A stub parser accepts the configured boundary and declines the next size. | upload-limit-unverified |
| origin-policy | unapproved origins granted access | Restrict browser origins to reviewed exact values and enable credentials only where necessary. | Local response tests cover approved, unlisted and absent origins. | wildcard-cors open-cors-middleware |
| response-fields | unexpected response fields | Serialize only explicitly public fields for each role. Keep internal records separate. | Snapshot the exact response keys for each synthetic role, including errors. |  |
| database-secret | credential markers in build output | Inject database credentials at runtime. Rotate exposed values and review access history. | A dummy credential stays out of built assets, logs and committed examples. | embedded-credential |
| database-role | unapproved runtime privileges | Use separate runtime and migration identities with narrow grants. | A reviewed privilege snapshot allows required operations and excludes schema administration. |  |
| data-protection | unprotected stores or backup copies | Inventory sensitive fields, require verified transport and protect stored data and backups with managed keys. | Check storage settings and a synthetic restore with authorized key access. | tls-bypass |
| session-renewal | pre-login session identifiers retained | Regenerate the session identifier at login and privilege changes. Discard the previous session. | A mock session store shows a new identifier and invalidated prior state. |  |
| refresh-lifecycle | revoked grants accepted | Use provider-supported refresh rotation and revocation on sign-out or compromise. | A mock provider retires the prior grant and invalidates revoked sessions. |  |
| production-debug | production debug surfaces enabled | Disable diagnostic routes and debug output in production configuration. | Production-mode startup tests assert debug is disabled. |  |
| error-boundary | internal details in public errors | Return stable error codes with a correlation ID. Keep sanitized diagnostics internal. | A simulated service exception yields no stack, query text or credentials in the response. |  |
| browser-headers | responses missing required header policy | Review CSP against actual resources. Stage in report-only mode and enable HSTS only after HTTPS readiness. | Inspect representative HTML and error responses in a local production build. | missing-csp missing-hsts |
| dependency-health | unresolved advisories above team threshold | Inventory locked direct and transitive versions. Review advisories and test supported upgrades. | Record the advisory snapshot date and rerun compatibility tests after each update. |  |
| audit-trail | sensitive actions missing a sanitized event | Record actor, tenant, action, outcome and request ID for sensitive changes. Restrict access and retention. | Success and denial emit a sanitized event with no credentials or private payload. | sensitive-log |
| client-secrets | server-only markers in client assets | Keep privileged calls on the server. Replace exposed credentials and rebuild distributed assets. | A fake server-only marker is absent from the browser build and source maps. | client-privileged-key |
| retired-builds | active versions lacking an owner | Inventory duplicate implementations, deployed versions, previews and old integrations. Trace which version serves traffic. Retire unused deployments and credentials after owner review. | Match every active release to an owner, support window and rollback decision. |  |
| untrusted-templates | unapproved actions from imported content | Treat imported templates and package instructions as untrusted data. Review scripts and require approval for privileged actions. | A synthetic instruction in a template cannot authorize a tool action. | agent-approval-unverified model-tool-dispatch |
| age-and-consent | flows inconsistent with approved age policy | Map audience, region and age-related duties with counsel. Minimize age data and provide required guardian flows. | Synthetic age bands follow the reviewed policy including unknown age and withdrawal. |  |
| font-privacy | unapproved font origins contacted | Inventory third-party font requests. Self-host licensed assets or use system fonts where appropriate. | A clean browser trace matches the approved font origin list. |  |
| replay-privacy | recordings outside the approved policy | Keep replay off until policy permits it. Mask private fields, exclude sensitive screens and honor withdrawal. | A mocked recorder stays off before approval and after withdrawal. Synthetic private text never appears. |  |
| marketing-opt-out | messages sent after marketing suppression | Separate promotional and service email. Provide a working opt-out and enforce suppression across queues. | A synthetic opt-out suppresses scheduled marketing while required service messages follow their own policy. |  |
| admin-access | privileged actions by non-admins | Enforce privileged roles on the server for every admin operation. Default new accounts to the least privileged role. | Anonymous and ordinary synthetic accounts receive no admin data. Approved administrators succeed. | request-body-mass-assignment |
| price-integrity | orders differing from authoritative totals | Recalculate prices, discounts and currency from the trusted catalog before charging. | Changing a local display total leaves the server fixture total unchanged. |  |
| order-idempotency | duplicate order effects | Assign a unique operation key and commit the order and its effects transactionally. | Concurrent duplicate fixture events produce one order and one fulfillment. |  |
| payment-confirmation | fulfillments without confirmed matching payment | Confirm payment with the provider, verify event authenticity and reconcile amount, currency and order before fulfillment. | A stub provider exercises pending, failed, paid and duplicate events. Only one valid transition delivers. | webhook-signature-unverified webhook-replay-unverified |
| coupon-budget | redemptions exceeding allowance | Enforce redemption scope, expiry and usage limits atomically in storage. | Two concurrent synthetic redemptions cannot exceed the configured allowance. |  |
| traffic-budget | requests served beyond tenant budget | Bound work by tenant and identity with fair queues, cost caps and backpressure. | An in-memory simulation confirms one tenant cannot consume the shared allowance. | ai-budget-unverified |
| model-authority | model actions without required permission | Keep tenant scope, tool permissions and approval decisions outside model text. Validate every action. | A mock model cannot authorize its own privileged tool call or read outside its fixture scope. | model-tool-dispatch retrieval-scope-unverified agent-approval-unverified |
| display-encoding | inert test strings rendered as active markup | Render user content as text or sanitize supported markup with a maintained library. | A literal markup sample renders as inert text in the local view. | raw-html |
| file-safety | unsupported files made available | Validate file type, size and content. Quarantine uploads outside executable paths until checks finish. | An inert unsupported fixture is quarantined and never served as active content. | upload-limit-unverified |
| repository-hygiene | private markers in exported bundles | Keep credentials out of history and build logs. Revoke exposed credentials before cleanup. | A fake marker remains absent from exported source bundles and CI logs. | embedded-credential |
| row-policies | disallowed operations permitted by local policies | Enable row policies on exposed tables and scope each operation to verified membership. Restrict service credentials. | A local policy matrix covers anonymous, member, unrelated and elevated roles for reads and writes. | permissive-rls |
| reset-lifecycle | expired or consumed reset grants accepted | Use the identity provider to issue unpredictable, short-lived, single-use reset grants bound to the account. Revoke related grants after use. | A fake clock confirms expiry, single use and account binding without sending mail. |  |
| cache-isolation | results returned from unrelated tenant cache | Scope caches by tenant, role and object. Invalidate permission changes and exclude sensitive shared entries. | Two fixture users requesting the same resource receive only their permitted result before and after revocation. |  |
| integration-timeouts | calls exceeding configured retry limits | Use bounded timeouts, retry budgets and explicit states for unavailable APIs. | A mock timeout preserves pending status and retry never duplicates side effects. |  |
| database-capacity | queries exceeding the approved budget | Review query plans, indexes, connection budgets and pagination on synthetic data. | A representative fixture stays within a documented query count and connection limit. |  |
| deploy-recovery | failed readiness checks routed to traffic | Use reproducible builds, health checks, safe rollout limits and rollback instructions. | A disposable deployment restores the previous healthy build after a failed readiness check. |  |
| one-time-codes | repeat confirmations accepted | Bind short-lived codes to a specific account and action. Enforce attempt limits and atomic single use. | A fake clock and mock verifier cover expiry, wrong context and duplicate confirmation. |  |
| order-quantity | invalid quantities persisted | Require bounded positive integer quantities and compute totals in integer minor units. Keep refunds separate. | A table test rejects zero, negative, fractional and above-limit quantities before any write. |  |
| capacity-model | intervals exceeding approved queue depth | Define throughput and tail latency budgets. Model queues and instance limits on synthetic workloads before launch. | A local simulation accounts for arrivals, completions, queue depth and overflow under a bounded burst. |  |
| hosting-limits | instances exceeding shared connection budget | Inventory provider concurrency, timeouts, cold starts, service quotas and database pool limits. Budget for autoscaling. | An offline capacity worksheet reconciles peak instances with the available database connections and spend ceiling. |  |
| state-recovery | committed changes lost to stale clients | Make the server authoritative for state changes. Version updates and reconcile stale clients. | A fixture with two stale clients preserves the newer committed change and reports a conflict. |  |
| worker-recovery | duplicate effects after job retry | Assign jobs an idempotency key, retry limit, backoff and dead-letter owner. | A simulated crash between effect and acknowledgement never duplicates a completed job. |  |
| live-channels | events delivered after revocation | Authorize each subscription and terminate revoked sessions. Bound buffers on slow connections. | A local event bus delivers only authorized tenant updates and stops after revocation. |  |
| service-boundaries | unrelated features failing during simulated outage | Document service ownership, identity and timeout budgets. Prefer a simpler topology when isolation adds little. | A mocked downstream failure degrades only the documented feature and keeps retries bounded. |  |
| build-pipeline | failed builds promoted | Pin reviewed build inputs, isolate build credentials and run regression gates before promotion. | A synthetic failed test prevents release and the prior artifact remains deployable. |  |
| monitoring | incidents without expected notification | Define latency, error and queue alerts with a named responder and a rollback path. | A simulated incident reaches the mock pager with a trace ID and no private data. |  |
| retrieval-isolation | unauthorized documents returned | Enforce tenant and document permissions during vector retrieval. Propagate deletion and access changes. | A local two-tenant corpus keeps results isolated and a revoked document disappears from later answers. | retrieval-scope-unverified |
| training-data | unapproved training examples | Track data permission, provenance and removal requirements before any model tuning. Evaluate using separate synthetic cases. | A manifest excludes unapproved examples and records the model version and evaluation results. |  |
| mcp-permissions | tool calls exceeding granted authority | Scope each tool to the caller and intended resource. Separate read-only actions from approved changes. | An in-memory tool double refuses actions beyond the granted scope and records the decision. | agent-approval-unverified ai-tool-schema-unverified |
| idle-polling | requests while the screen is hidden | Stop background polling on hidden screens. Back off unchanged responses and coalesce identical fetches. | A fake scheduler records zero hidden-tab requests and one refresh on resume. |  |
| spend-guard | charges beyond the configured cap | Set provider quotas, tenant limits, billing alerts and a revocation runbook. Keep real credentials out of prompts. | A mocked budget threshold triggers an alert and pauses optional work without charging a provider. | ai-budget-unverified |
| change-approval | writes without required approval | Review generated changes as a diff. Require owner approval before editing privileged settings or releasing a patch. | A dry run leaves source and settings untouched. A reviewed change includes rollback steps and a regression test. |  |
| account-recovery | account changes before identity confirmation | Require verified identity before changing email or authentication factors. Notify the prior contact through an independent channel. | A synthetic pending recovery cannot change the account until verification completes. |  |

## References

[OWASP REST guidance](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) · [Session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [Password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [Prompt injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) · [FTC email guidance](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business)
