import {assessCases,headerCandidate} from './control-report.js'
// Defensive review guidance. IDs link only to existing signals, never inferred passes.
export const controls=[
 ['password-storage','Use a maintained password library with Argon2id and per-password salts. Migrate legacy hashes at sign-in.','A synthetic account upgrades once and subsequent login works.','weak-password-hash'],
 ['login-limits','Bound login attempts by account and source. Add backoff and a recovery path.','A fake clock and a stub limiter exercise cooldown, recovery and unrelated accounts.'],
 ['signing-key','Load signing keys from managed secrets. Rotate exposed keys and review token invalidation.','Startup fails safely without a configured key. Rotation tests cover retired keys.','embedded-credential'],
 ['token-lifetime','Require expiry, issuer, audience and a fixed signature policy through the identity library.','Clock-based tests accept current tokens and reject expired or incomplete claims.','jwt-expiry-bypass unverified-jwt-decode jwt-none-algorithm'],
 ['record-ownership','Scope each read and write to the authenticated tenant and role, including exports and jobs.','Two synthetic tenants see only their own fixtures. Denials leave data unchanged.','permissive-rls unscoped-record-read'],
 ['input-schema','Parse request data against explicit types, bounds and writable fields before business logic.','Invalid input never reaches the mock repository. A valid request succeeds.','request-body-mass-assignment'],
 ['query-binding','Bind values through the database driver. Map sort keys to an allowlist.','A driver spy shows separate parameters and a stable query shape.','unsafe-query'],
 ['body-budget','Bound request and upload sizes at both gateway and parser. Include decompressed limits.','A stub parser accepts the configured boundary and declines the next size.','upload-limit-unverified'],
 ['origin-policy','Restrict browser origins to reviewed exact values and enable credentials only where necessary.','Local response tests cover approved, unlisted and absent origins.','wildcard-cors open-cors-middleware'],
 ['response-fields','Serialize only explicitly public fields for each role. Keep internal records separate.','Snapshot the exact response keys for each synthetic role, including errors.'],
 ['database-secret','Inject database credentials at runtime. Rotate exposed values and review access history.','A dummy credential stays out of built assets, logs and committed examples.','embedded-credential'],
 ['database-role','Use separate runtime and migration identities with narrow grants.','A reviewed privilege snapshot allows required operations and excludes schema administration.'],
 ['data-protection','Inventory sensitive fields, require verified transport and protect stored data and backups with managed keys.','Check storage settings and a synthetic restore with authorized key access.','tls-bypass'],
 ['session-renewal','Regenerate the session identifier at login and privilege changes. Discard the previous session.','A mock session store shows a new identifier and invalidated prior state.'],
 ['refresh-lifecycle','Use provider-supported refresh rotation and revocation on sign-out or compromise.','A mock provider retires the prior grant and invalidates revoked sessions.'],
 ['production-debug','Disable diagnostic routes and debug output in production configuration.','Production-mode startup tests assert debug is disabled.'],
 ['error-boundary','Return stable error codes with a correlation ID. Keep sanitized diagnostics internal.','A simulated service exception yields no stack, query text or credentials in the response.'],
 ['browser-headers','Review CSP against actual resources. Stage in report-only mode and enable HSTS only after HTTPS readiness.','Inspect representative HTML and error responses in a local production build.','missing-csp missing-hsts'],
 ['dependency-health','Inventory locked direct and transitive versions. Review advisories and test supported upgrades.','Record the advisory snapshot date and rerun compatibility tests after each update.'],
 ['audit-trail','Record actor, tenant, action, outcome and request ID for sensitive changes. Restrict access and retention.','Success and denial emit a sanitized event with no credentials or private payload.','sensitive-log'],
 ['client-secrets','Keep privileged calls on the server. Replace exposed credentials and rebuild distributed assets.','A fake server-only marker is absent from the browser build and source maps.','client-privileged-key'],
 ['retired-builds','Inventory duplicate implementations, deployed versions, previews and old integrations. Trace which version serves traffic. Retire unused deployments and credentials after owner review.','Match every active release to an owner, support window and rollback decision.'],
 ['untrusted-templates','Treat imported templates and package instructions as untrusted data. Review scripts and require approval for privileged actions.','A synthetic instruction in a template cannot authorize a tool action.','agent-approval-unverified model-tool-dispatch'],
 ['age-and-consent','Map audience, region and age-related duties with counsel. Minimize age data and provide required guardian flows.','Synthetic age bands follow the reviewed policy including unknown age and withdrawal.'],
 ['font-privacy','Inventory third-party font requests. Self-host licensed assets or use system fonts where appropriate.','A clean browser trace matches the approved font origin list.'],
 ['replay-privacy','Keep replay off until policy permits it. Mask private fields, exclude sensitive screens and honor withdrawal.','A mocked recorder stays off before approval and after withdrawal. Synthetic private text never appears.'],
 ['marketing-opt-out','Separate promotional and service email. Provide a working opt-out and enforce suppression across queues.','A synthetic opt-out suppresses scheduled marketing while required service messages follow their own policy.'],
 ['admin-access','Enforce privileged roles on the server for every admin operation. Default new accounts to the least privileged role.','Anonymous and ordinary synthetic accounts receive no admin data. Approved administrators succeed.','request-body-mass-assignment'],
 ['price-integrity','Recalculate prices, discounts and currency from the trusted catalog before charging.','Changing a local display total leaves the server fixture total unchanged.'],
 ['order-idempotency','Assign a unique operation key and commit the order and its effects transactionally.','Concurrent duplicate fixture events produce one order and one fulfillment.'],
 ['payment-confirmation','Confirm payment with the provider, verify event authenticity and reconcile amount, currency and order before fulfillment.','A stub provider exercises pending, failed, paid and duplicate events. Only one valid transition delivers.','webhook-signature-unverified webhook-replay-unverified'],
 ['coupon-budget','Enforce redemption scope, expiry and usage limits atomically in storage.','Two concurrent synthetic redemptions cannot exceed the configured allowance.'],
 ['traffic-budget','Bound work by tenant and identity with fair queues, cost caps and backpressure.','An in-memory simulation confirms one tenant cannot consume the shared allowance.','ai-budget-unverified'],
 ['model-authority','Keep tenant scope, tool permissions and approval decisions outside model text. Validate every action.','A mock model cannot authorize its own privileged tool call or read outside its fixture scope.','model-tool-dispatch retrieval-scope-unverified agent-approval-unverified'],
 ['display-encoding','Render user content as text or sanitize supported markup with a maintained library.','A literal markup sample renders as inert text in the local view.','raw-html'],
 ['file-safety','Validate file type, size and content. Quarantine uploads outside executable paths until checks finish.','An inert unsupported fixture is quarantined and never served as active content.','upload-limit-unverified'],
 ['repository-hygiene','Keep credentials out of history and build logs. Revoke exposed credentials before cleanup.','A fake marker remains absent from exported source bundles and CI logs.','embedded-credential'],
 ['row-policies','Enable row policies on exposed tables and scope each operation to verified membership. Restrict service credentials.','A local policy matrix covers anonymous, member, unrelated and elevated roles for reads and writes.','permissive-rls'],
 ['reset-lifecycle','Use the identity provider to issue unpredictable, short-lived, single-use reset grants bound to the account. Revoke related grants after use.','A fake clock confirms expiry, single use and account binding without sending mail.'],
 ['cache-isolation','Scope caches by tenant, role and object. Invalidate permission changes and exclude sensitive shared entries.','Two fixture users requesting the same resource receive only their permitted result before and after revocation.'],
 ['integration-timeouts','Use bounded timeouts, retry budgets and explicit states for unavailable APIs.','A mock timeout preserves pending status and retry never duplicates side effects.'],
 ['database-capacity','Review query plans, indexes, connection budgets and pagination on synthetic data.','A representative fixture stays within a documented query count and connection limit.'],
 ['deploy-recovery','Use reproducible builds, health checks, safe rollout limits and rollback instructions.','A disposable deployment restores the previous healthy build after a failed readiness check.'],
 ['one-time-codes','Bind short-lived codes to a specific account and action. Enforce attempt limits and atomic single use.','A fake clock and mock verifier cover expiry, wrong context and duplicate confirmation.'],
 ['order-quantity','Require bounded positive integer quantities and compute totals in integer minor units. Keep refunds separate.','A table test rejects zero, negative, fractional and above-limit quantities before any write.'],
 ['capacity-model','Define throughput and tail latency budgets. Model queues and instance limits on synthetic workloads before launch.','A local simulation accounts for arrivals, completions, queue depth and overflow under a bounded burst.'],
 ['hosting-limits','Inventory provider concurrency, timeouts, cold starts, service quotas and database pool limits. Budget for autoscaling.','An offline capacity worksheet reconciles peak instances with the available database connections and spend ceiling.'],
 ['state-recovery','Make the server authoritative for state changes. Version updates and reconcile stale clients.','A fixture with two stale clients preserves the newer committed change and reports a conflict.'],
 ['worker-recovery','Assign jobs an idempotency key, retry limit, backoff and dead-letter owner.','A simulated crash between effect and acknowledgement never duplicates a completed job.'],
 ['live-channels','Authorize each subscription and terminate revoked sessions. Bound buffers on slow connections.','A local event bus delivers only authorized tenant updates and stops after revocation.'],
 ['service-boundaries','Document service ownership, identity and timeout budgets. Prefer a simpler topology when isolation adds little.','A mocked downstream failure degrades only the documented feature and keeps retries bounded.'],
 ['build-pipeline','Pin reviewed build inputs, isolate build credentials and run regression gates before promotion.','A synthetic failed test prevents release and the prior artifact remains deployable.'],
 ['monitoring','Define latency, error and queue alerts with a named responder and a rollback path.','A simulated incident reaches the mock pager with a trace ID and no private data.'],
 ['retrieval-isolation','Enforce tenant and document permissions during vector retrieval. Propagate deletion and access changes.','A local two-tenant corpus keeps results isolated and a revoked document disappears from later answers.','retrieval-scope-unverified'],
 ['training-data','Track data permission, provenance and removal requirements before any model tuning. Evaluate using separate synthetic cases.','A manifest excludes unapproved examples and records the model version and evaluation results.'],
 ['mcp-permissions','Scope each tool to the caller and intended resource. Separate read-only actions from approved changes.','An in-memory tool double refuses actions beyond the granted scope and records the decision.','agent-approval-unverified ai-tool-schema-unverified'],
 ['idle-polling','Stop background polling on hidden screens. Back off unchanged responses and coalesce identical fetches.','A fake scheduler records zero hidden-tab requests and one refresh on resume.'],
 ['spend-guard','Set provider quotas, tenant limits, billing alerts and a revocation runbook. Keep real credentials out of prompts.','A mocked budget threshold triggers an alert and pauses optional work without charging a provider.','ai-budget-unverified'],
 ['change-approval','Review generated changes as a diff. Require owner approval before editing privileged settings or releasing a patch.','A dry run leaves source and settings untouched. A reviewed change includes rollback steps and a regression test.'],
 ['account-recovery','Require verified identity before changing email or authentication factors. Notify the prior contact through an independent channel.','A synthetic pending recovery cannot change the account until verification completes.']
]

export function launchControls(findings,checks={},observations=[],measurements=[],headers){
 const known=new Set(controls.map(([id])=>id))
 for(const id of Object.keys(checks))if(!known.has(id))throw Error('Unknown launch control ID')
 for(const o of [...observations,...measurements])if(!known.has(o.id))throw Error('Unknown launch control ID')
 const items=controls.map(([id,fix,verify,links=''])=>{
  const signals=[...new Set(findings.filter(f=>links.split(' ').includes(f.id)).map(f=>f.id))]
  const reported=Object.hasOwn(checks,id)?checks[id]:'unknown'
  const inputs=observations.filter(o=>o.id===id)
  const measured=measurements.filter(o=>o.id===id).map(({trial,samples,failures,remaining})=>({trial,samples,expected:0,actual:failures,after:remaining}))
  const {cases,metric,mismatches,corrected}=assessCases(id,[...inputs,...measured])
  const evidence=findings.filter(f=>signals.includes(f.id)).slice(0,10).map(f=>({signal:f.id,confidence:f.confidence,location:f.evidence?.location}))
  const status=mismatches.length?'fixture mismatch':reported==='failed'?'reported failure':signals.length?'review related evidence':corrected?'corrected in supplied retest':measured.length?'sample matched':reported==='passed'?'reported pass':'needs evidence'
  return {id,status,reported,signals,evidence,examples:cases.length,mismatches,corrected,cases,
   measurement:{metric,expectedFailures:0,provided:measured.length},fix,verify,
   change:corrected?'Caller supplied a matching retest. No source edit verified.':'No change applied.'}
 })
 return {items,summary:{controls:items.length,withExamples:items.filter(i=>i.examples).length,
  withoutExamples:items.filter(i=>!i.examples).length,failedCases:items.reduce((n,i)=>n+i.mismatches.length,0),
  correctedCases:items.reduce((n,i)=>n+i.corrected,0),appliedEdits:0},
  ...(headers?{headerProposal:headerCandidate(headers)}:{}),reviewFirst:items.filter(x=>x.mismatches.length||x.reported==='failed'||x.signals.length).map(x=>x.id),
  notice:'Only supplied scalar examples are compared. Mismatch indexes are one-based within each control. Related signals may be indirect. Test outcomes are caller-reported. No automatic source edits, legal conclusions or production verification.'}
}
