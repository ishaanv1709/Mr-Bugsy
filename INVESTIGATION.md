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

Use the packaged [adapter](examples/proof/fixture.mjs) and [app](examples/proof/before/invoice.mjs) as concrete examples. The generator never imports an arbitrary reviewed app. In a trusted test project with Playwright and @axe-core/playwright installed, export these functions from fixture.mjs beside regression.mjs.

| Export | Fixture contract |
| --- | --- |
| ownership(resource) | Return marker, owner and other from disposable lookups. Owner must equal the unique marker and other must be null. |
| approval(tool) | Return three observed decisions for no permission, no approval, then both. Expect false, false, true. |
| business(rule, acceptance) | Return valid and invalid outcomes from actual positive and negative examples. Expect true and false. |
| page(audience) | Return an isolated Playwright Page with an accessible goal button and status region. Customize the generated locator and success assertion to match the product before freezing the suite. |
| delivery() | Return visible states for a queued attempt, rejected delivery and successful retry. |
| recovery(name) | Inject one mock failure. Return preserved, honest and recovered booleans from stored data, UI and committed effects. |
| close() | Close remaining browser handles. |

Run `node regression.mjs --approved-local-fixture` only after reviewing both files and isolating external services. It exits nonzero on assertion or harness failure. Missing adapters remain unknown. Each BUGSY record contains id, status and criticality. Attach a reference to a CI artifact for each test. For example, append this field to the original review arguments before calling decide_release.

```json
{"tests":[{"id":"ownership:invoice","critical":true,"status":"failed","reference":"build-43/ownership.log"}]}
```

Expected verdict is **Release blocked**. Keep a separate list of unverified controls. Evidence supplied by clients is self-reported. The tool cannot authenticate CI receipts. An approved change should be applied by your coding agent in a reviewable diff. Rerun the frozen tests, review the new source and compare reports. Keep raw reports and screenshots private.

## Model recovery

```json
{"policy":{"default":{"checkpoint":true,"deduplicate":true,"waitForReceipt":true,"retry":true,"rejectStale":true}}}
```

Override default per payment, job, email, onboarding, database, integration, ai or partial. An omitted policy is unmodeled. Inspect events, preserved intent, user-visible status and effect counts. A successful policy model only validates the choices supplied. No failure is induced on a remote system.
