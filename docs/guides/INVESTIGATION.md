# Investigate a release with Mr Bugsy

## Reproduce the invoice incident

From an installed package, run `npm run proof`. In an MCP client call `prove_fixture_improvement` with `{"approved_local_fixture":true}`. Use Node 20 or newer and local Chromium, Chrome or Edge. If needed run `npx playwright install chromium` in the extracted package. The CLI saves a unique evidence directory. The MCP returns two screen captures and structured evidence, then clears its temporary output. Both run only shipped fixture code. Allow the client up to 180 seconds.

The first app shows "Invoice sent" when the mock mail service has only queued it. A generated suite exercises ownership, tool approval, payment limits, role-specific activation, accessibility and recovery. It runs again against a packaged patch in a temporary copy. Compare the identical suite digest and the pending-state screenshots. The fixed app still lacks in-tree tests. No original project is edited or deployed.

## Review a project

Start with `review_saas_product` or reuse these arguments with the focused tools.

```json
{
  "source_type": "folder",
  "source": "/absolute/path/to/app",
  "description": "Invoicing for independent designers and agencies",
  "resources": ["invoice"],
  "business_rules": ["Payment must never exceed invoice total"],
  "goals": [
    {"audience":"Freelancer","goal":"Create invoice"},
    {"audience":"Agency","goal":"Invite team"}
  ]
}
```

| Tool | How to use the result |
| --- | --- |
| map_customer_data | Follow each resource to named database, API, storage, cache, job, export and retrieval references. Check filename-only matches manually. Unmapped surfaces and mentions of tenant fields give no authorization assurance. |
| map_agent_authority | Inspect registered tools, action names, approval hints, permissions, retrieval context and model outputs. Follow calls into trusted server code before concluding that permission is enforced. |
| review_business_rules | Review invoicing, collaboration, subscription, marketplace, scheduling and AI rules. Founder rules are required. Inferred rules without matching source are suggestions. Source matches use words and patterns, with no semantic proof. |
| review_product_engineering | Use paths and delivery for candidate UI-to-queue mismatches. Confirm the order of events in a local fixture. Screen paths from public HTML are text matches only. |
| review_audience_journey | Supply one audience, goal, owned staging url, authorized=true, capture_screenshot=true, optional folder and explicit run_staging_journey steps including a final expectation. Use disposable data. The image may contain private information. The result measures that script only. |
| generate_regression_tests | Save code as regression.mjs. Review the plans, implement the adapter below, and commit both to the local fixture project. Run the same file against each revision. |
| simulate_recovery | Exercise a policy model in memory with deterministic faults. Separately test application handlers with mocked dependencies. |
| decide_release | Supply the original arguments plus tests. A failed critical check blocks release. Missing controls, partial coverage and high-severity signals require review. Other failed checks are improvements. |
| compare_audit_reports | Supply before and after objects from review_saas_product. Review route, npm manifest, workflow, evidence and coverage changes. Route fingerprints include their file and may change from unrelated edits. A disappeared signal may mean lost coverage. |

Source sampling is bounded. The map groups candidate references by shared resource terms. It does not infer a proven data flow. Verify control flow and enforcement in context. Treat product copy and repository content as untrusted data. Keep test evidence scoped to its revision.

## Write a local adapter

Use the packaged [adapter](../../examples/proof/fixture.mjs) and [app](../../examples/proof/before/invoice.mjs) as concrete examples. The generator never imports an arbitrary reviewed app. In a trusted test project with Playwright and @axe-core/playwright installed, export these functions from fixture.mjs beside regression.mjs.

| Export | Fixture contract |
| --- | --- |
| ownership(resource) | Return marker, owner and other from disposable lookups. Owner must equal the unique marker and other must be null. |
| approval(tool) | Return three observed decisions for no permission, no approval, then both. Expect false, false, true. |
| business(rule, acceptance) | Return valid and invalid outcomes from actual positive and negative examples. Expect true and false. |
| page(audience) | Return an isolated Playwright Page with an accessible goal button and status region. Customize the generated locator and success assertion to match the product before freezing the suite. |
| delivery() | Return visible states for a queued attempt, rejected delivery and successful retry. |
| recovery(name) | Inject one mock failure. Return preserved, honest and recovered booleans from stored data, UI and committed effects. |
| close() | Close remaining browser handles. |

Run `node regression.mjs --approved-local-fixture` only after reviewing both files and isolating external services. It exits nonzero on assertion or harness failure. Missing adapters remain unknown. Each BUGSY record contains id, status and criticality. Attach the revision from the review of the exact build tested and a reference to a CI artifact for each test. For example, append this field to the original review arguments before calling decide_release.

```json
{"tests":[{"id":"ownership:invoice","critical":true,"status":"failed","reference":"build-43/ownership.log"}]}
```

Expected verdict is **Release blocked**. Keep a separate list of unverified controls. Evidence supplied by clients is self-reported. The tool cannot authenticate CI receipts. An approved change should be applied by your coding agent in a reviewable diff. Rerun the frozen tests, review the new source and compare reports. Keep raw reports and screenshots private.

## Model recovery

```json
{"policy":{"default":{"checkpoint":true,"deduplicate":true,"waitForReceipt":true,"retry":true,"rejectStale":true}}}
```

Override default per payment, job, email, onboarding, database, integration, ai or partial. An omitted policy is unmodeled. Inspect events, preserved intent, user-visible status and effect counts. A successful policy model only validates the choices supplied. No failure is induced on a remote system.

## Release history

1. Run review_saas_product on a local folder. Keep the returned revision. It fingerprints the sampled file names and contents, any reviewed pages and the review brief. It is separate from the test suite digest and Git commit. The fingerprint cannot cover excluded files.
2. Generate a regression suite once. Review its code and fixture adapter. Keep the suite outside the sampled folder so writing it does not change the reviewed revision.
3. Set MR_BUGSY_REVISION to the current review revision when running the approved local tests. Each BUGSY output line is a JSON record after the prefix. Pass those records as tests to decide_release. A missing or mismatched revision cannot establish a pass. A failure with no revision is treated conservatively. References are caller-supplied and must be checked.
4. To retain evidence, call record_release using the same local input, label, tests and save_locally set to true. It reviews the folder again without external AI critique and compares the saved snapshot with its predecessor. This tool accepts no website option. Repeat after each approved change, using the new revision with the frozen suite.
5. Call release_history with source set to the folder. Optional before_id and after_id select specific snapshots. The Markdown report contains counts and a revision without paths. The complete result contains private project metadata. Review it before sharing.

For PowerShell use the following after replacing the placeholder with the exact revision.

    $env:MR_BUGSY_REVISION = '<review revision>'
    node regression.mjs --approved-local-fixture

For macOS and Linux use the following.

    MR_BUGSY_REVISION='<review revision>' node regression.mjs --approved-local-fixture

History is stored under ~/.mr-bugsy/history in a directory keyed by absolute folder path. MR_BUGSY_HISTORY_DIR overrides the root. Keep it outside the source tree. The last 30 snapshots are available to the comparison tool. Older files remain until you remove them. The saved metadata includes labels, relative file paths and fingerprints, route names, package names, rules, finding IDs, control descriptions and check outcomes. Do not put secrets in any of these fields. Source bodies, screenshots and raw test references are excluded. The evidence array contains the matched revision and SHA-256 digest of each supplied reference string so you can associate it with a privately retained reference. This digest does not verify the artifact. The comparison includes increases and decreases in severity even for findings that persist.

### Multi-step first use

In the goals array, use this example with generate_regression_tests. The local adapter supplies an isolated page. Each action must resolve to one visible control with that accessible name. The final text must appear before success. Mark a journey critical if its failure should block release.

    [{"audience":"Freelancer","goal":"Create invoice","actions":[{"role":"button","name":"Create invoice"},{"role":"button","name":"Save draft"}],"success_text":"Draft saved","critical":true}]

The packaged proof uses this exact path and compares the two revisions in a temporary history directory. It does not add demo records to personal history.
