<p align="center"><img src="assets/banner.png" alt="Mr Bugsy. Review your SaaS before you ship." width="100%"></p>

## Connect once

**Local · 26 tools.** With Node.js 24 and npm, run this once and choose Codex, Claude Code or both. The installer stores the verified package under your home folder and checks a bundled example. Claude user setup requires its CLI. The Claude desktop project option writes a machine-specific .mcp.json in the current folder.

    npx -y https://mr-bugsy.vercel.app/mr-bugsy-setup-0.29.0.tgz

Choose 3 for both Codex and Claude Code. Reopen the app, open your project and ask in chat.

[Tool lists and prompts](https://mr-bugsy.vercel.app/docs/)

Open a fresh agent session in your project and paste this request.

> Mr Bugsy, review the open project for customer readiness. The registered MCP server ID is saas-audit-mcp. If tools are deferred, search the complete tool inventory for review_saas_product and saas_audit_mcp (including mcp__saas_audit_mcp__review_saas_product). Check both hyphen and underscore spellings before reporting a missing tool. First call the Mr Bugsy MCP tool review_saas_product with workflow "release", source_type "folder" and the absolute open project path. Do this before any manual source review. If the tool is unavailable or its receipt is missing, say the Bugsy review is incomplete. Do not substitute a manual review.
>
> Follow the tool routes in the receipt. Call every tool marked "call next" using the same release arguments. Verify its revision matches. Treat missing or failed calls as incomplete. Do not repeat completed stages. Use the returned receipts to say which checks ran and what was skipped. Distinguish Mr Bugsy findings from your own observations. Prioritize customer impact, product journeys, reliability, business rules and existing privacy evidence. For each issue give the evidence, smallest fix and retest. State one release recommendation. Ask before running project code, using external services or making changes. After approved changes repeat the same review and compare results.

[Compare 50 projects in 0.22.1](RUNTIME-47.md). Whole-project replay now follows renamed exports and retains lookup table initialization. Generated checks remain separate.

## Find the first customer problem

Ask the agent to “Review this project with Mr Bugsy. Show one customer problem first, where you saw it, a small fix and how to check it. Keep open questions separate.”

The product review returns `firstPriority`. It considers broken destinations before missing copy and gives more weight to a blocked recovery step than to a missing cue. This ordering is a heuristic. The review infers common named groups from phrases like “for freelancers and agencies.” Supply unusual audience names in the brief or as explicit audiences. A mention alone is not an entry point. An observed link, a matching route in source and a successfully loaded destination are different evidence levels.

The review compares sampled interface text and markup, including empty screens, errors, next steps, billing periods, plan limits, terms before signup, help and separate exit paths. A source component may never render. The source view examines the homepage and up to 79 additional views within a 1.5 million character budget. Verify customer outcomes with an approved browser journey.

<details>
<summary>Optional evidence from your team</summary>


The same folder review reads root-level `bugsy-evidence.json` when present. The focused reliability tool also accepts a GitHub source containing it. The agent can prepare this from your existing redacted CI and operations records. Never supply credentials, customer records, personal names or raw logs. Omit missing observations. Use opaque labels for IDs. This format does not contact your provider, authenticate the file, or prove that its build is deployed.

An example of the format follows. Replace sample values with actual measurements. Use the actual ISO timestamp in UTC. Future or older-than-30-day documents stay unverified.

```json
{
  "version": 1,
  "build": "candidate-42",
  "recordedAt": "2026-01-03T11:30:00Z",
  "observations": {
    "retry": {"attemptsMs":[0,100,300],"maxAttempts":3,"initialDelayMs":100,"factor":2,"maxDelayMs":500},
    "alert": {"event":"test1","deliveredEvent":"test1","raisedAt":"2026-01-03T10:02:00Z","receivedAt":"2026-01-03T10:02:30Z","targetSeconds":60},
    "restore": {"backup":"b42","restoreSource":"b42","manifest":"m1","restoredManifest":"m1","started":"2026-01-03T10:10:00Z","completed":"2026-01-03T10:12:00Z","targetSeconds":300,"records":50,"restored":50},
    "rollback": {"previous":"stable","failed":"candidate-42","active":"stable","smokePassed":true,"dataMatches":true},
    "staging": {"environment":"preview","expectedBuild":"candidate-42","observedBuild":"candidate-42","status":200},
    "domain": {"expectedHost":"app.example.org","servedHost":"app.example.org","protocol":"https","validUntil":"2026-03-01T00:00:00Z","trustedConnection":true},
    "uptime": {"samples":1000,"successful":999,"p95Ms":250,"minimumPercent":99,"targetMs":400},
    "cache": {"change":"owner changed","previousRevision":1,"committedRevision":2,"displayedRevision":2,"committedAt":"2026-01-03T11:00:00Z","refreshedAt":"2026-01-03T11:01:00Z"},
    "edits": {"base":2,"secondBase":2,"firstSaved":true,"secondResult":"merged","retainedFirst":true,"retainedSecond":true},
    "incident": {"rotation":"primary","assigned":"member1","acknowledgedBy":"member1","escalation":"backup"}
  }
}
```

A consistent receipt means its recorded values agree. A mismatch gives a reason and an acceptance step. A missing or non-comparable receipt is unverified. Retry times are cumulative milliseconds with a minimum interval policy. A test link is an assertion candidate only. The review looks at up to 250 sampled JS/TS test files of up to 150,000 characters for matching test names and assertions. It does not run them.

For a declared tool inventory, a root `bugsy-tools.json` may contain an array such as `[{"tool":"publish","actions":["send"],"resource":"draft","scope":"workspace","maxRecords":1}]`. These declarations are context, never an authorization source. A trusted host using `gateTools` can independently pass its own vetted `declarations` option for explicit approval. The host must enforce the actual resource scope and limits.

</details>

### What happens when you ask for a release review

Ask your agent, “Review this project with Mr Bugsy. Show the first customer problem to fix, what you observed, and what you still need to verify. After the fix, check the same outcomes again.”

The usual review looks at product pages, source signals and available records. It can flag a broken section link directly. A missing confirmation cue is a prompt to check the interaction. For an approved browser journey, use Tab, Shift+Tab, Escape and focus assertions to check whether keyboard users can reach a control and return to it after closing a dialog.

For operational questions, the review automatically reads the same root `bugsy-evidence.json`. [Examples of the accepted records](examples/readiness-outcomes.mjs) include plan switches, time zones, refunds, job retries, seat reservations and recovery times. Supply redacted observations from the build under review. The example data is synthetic and should never be used to substantiate a real release.

Each observation key accepts one record or an array of up to 200. Keep the full file within 96,000 characters. A single mismatch is enough to flag the group. Missing or invalid evidence cannot pass. For example, two attempts to send one message should produce one delivery. The generated retest checks for missing groups, fewer records and new mismatches. Add a unique, stable `caseId` to every record in a group to catch replacements even when the count is unchanged. Without IDs the retest can compare counts only.

The local release review also reads existing Playwright, Jest and Vitest JSON results named `playwright-report.json`, `jest-results.json` or `vitest-results.json`. It also recognizes `test-results/results.json` and `playwright-report/report.json`. It distinguishes failed, skipped, flaky and expected failures. Retests compare the case inventory, so renaming a test or changing the report path requires a fresh baseline. Reports must be less than 30 days old, within 8 MiB per file, 100 reports and 50,000 cases per review. The review does not run these tests or verify which commit produced the file.

The review does not install monitoring, collect private service logs or certify a deployment. Where the measurements are missing, the report identifies the fields needed to check the outcome.

For example, ask “Which customer steps have untranslated labels? Did a screenshot change? Show me the evidence and check the same cases after the fix.” Local release reviews connect literal calls in common journey files to missing catalog entries, including regional English references. A fallback can keep the step usable. A Playwright JSON report with a failed expected, actual and diff image comparison flags a changed visual baseline. Confirm the intended design before replacing published images.

The rendered review measures how close customer evidence is to purchase buttons on desktop and mobile. It also checks long tables for repeated single-row actions without selection controls. Both are design prompts. The reliability review checks fixed machine paths and service destinations. With nine or more equally spaced retained-memory samples, it compares three window medians to reduce false alarms from one spike. A finite measurement cannot prove a leak continues indefinitely.

### Run existing project tests

Ask your agent to “Run Mr Bugsy native tests on this folder. Show the first working customer behavior, the test file, the application modules it loaded and anything blocked.” Approve Docker setup and project execution when ready.

A public GitHub repository URL also works as a source. The first run downloads dependencies to build a Linux amd64 Docker image. The offline test container gets a filtered source copy and no writable project mount. It tries up to six functional test files using Node test, Vitest, pytest, PHPUnit and selected Mocha CoffeeScript tests. A file earns credit only on clean runner exit with passing cases and evidence of a loaded project module. Mocked dependencies, an isolated configuration and unsupported services limit what the result establishes. Never treat a partial run as release clearance. [Inspect the benchmark and limitations](NATIVE-64.md).

### No tests yet?

Ask “Use Mr Bugsy to observe this folder in whole mode, then repeat after my edit and show the first input whose result changed.” Approve isolated replay once ready. The agent can reuse `samples.outcomes` as `sample_baseline`. No adapter or baseline file is required.

Bugsy tries generated inputs on bounded JS/TS helpers twice in fresh isolated contexts. It reports repeatable input contrasts, changed outcomes and missing observations. Text stays private. Generated examples, including plural form range checks, are separate from existing project assertions. Review changes with the owner before editing. Unsupported dependencies, dynamic UI state and incomplete inputs may leave gaps. [See real project results](OBSERVE-63.md).



### Can Mr Bugsy replay Cypress tests?

Whole-project replay can follow simple Chai equality assertions on imported helpers in Cypress files. It supports selected constants and empty function fixtures. These are isolated helper comparisons. Browser commands and full page journeys require their own runner. Supported logging calls evaluate their arguments without printing project data.

### Why does a label or a path look different?

Whole-project replay uses Node locale data for supported display names. It recognizes explicit Node test environments and selected test-defined platform and directory values. The report explains which isolated conditions contributed evidence. The runner leaves direct browser reads and missing platform inputs unresolved.

### Can I replay tests that use aliases and saved preferences?

Whole-project replay reads supported literal Vite and Vitest source aliases without executing configuration scripts. It can reproduce simple same-module state changes, including selected saved preferences, in an isolated in-memory store. Browser storage is never read. Dynamic config and complex fixtures may still require the original test runner.

### Where did my tests go?

Whole-project comparison follows workspace packages through declared TypeScript output and source directories. It skips explicit disabled suites and inverted tests such as `test.failing`. The structured report lists their source ranges under `disabled`. If a previously completed test becomes unavailable, compare with the previous outcomes to see the missing ID. No executable coverage is awarded for a skipped block.

### What if my project has no matching tests?

The report counts candidate test files, parse errors, disabled blocks and excluded examples. It suggests one next step even when no assertions link. A generated question or a lost comparison takes priority.

Whole-project replay can generate questions about interface direction, CSS classes, exported spreadsheet cells and list ordering. For example, does a list of IDs 10 and 2 keep its order after conversion to a keyed object and back? These are suggested behaviors to confirm. Only the project’s own assertions count toward authored coverage.

The runner also recognizes standalone Node assertion files and selected Vue view-model fixtures. It replays the callbacks in isolation and compares the resulting rows separately from the return value.

### What should I check first?

Whole-project replay now points to one test and its helper, groups related differences and explains how to check the result in your own test environment. It can follow imported JSON translations up to 256 KiB each and run supported Svelte stores, spreadsheet formats, schemas, CSV and syntax helpers. When a workspace declares a conflicting version, that import stays unavailable. Isolated dependencies use the versions bundled with Mr Bugsy.

### When two helpers disagree

Ask your agent to run a whole-project review on a trusted folder or GitHub repository. Ask for one input where two helpers produce different results, the source lines, and the decision you need to make. On the next run, reuse **hypotheses.outcomes** as **behavior_baseline** and **outcomes** as **functional_baseline**. No adapter is required.

The MCP generates examples for a limited set of ordinary helpers, including numeric bounds, membership, query formatting and list operations. It runs extracted logic in an isolated guest. Generated checks use a five-second discovery budget and up to 100 cases. Their proposed rules are assumptions. They never count toward authored coverage. Check the caller's intended behavior before editing.

[See the first measurement](BEHAVIOR-RESULTS.md) and [the follow-up with exact inputs and source links](BEHAVIOR-FOLLOWUP.md).

[Compare the previous release across 30 pinned projects](FUNCTIONAL-RESULTS.md), including two groups of ten fresh projects. The report separates blind measurements from later tuning. A zero-example project has no demonstrated coverage.

Run `node scripts/report41.mjs` from the repository to verify the 0.22.1 comparison receipts. Use the [interactive report](https://mr-bugsy.vercel.app/demo/#examples) to filter by repository, newly measured examples or remaining blockers. Each row links to the pinned test.

### Review the entire JavaScript and TypeScript tree

Ask your coding agent to **run Mr Bugsy with replay_examples set to whole on this folder, report the first different output and show what could not run**. A public GitHub URL works too. The full mode reads supported source files and project manifests, uses isolated batches of 200 examples and requires no adapter. Large projects can take several minutes. It skips dependencies under node_modules, declarations, binary files, unsupported languages and individual files over 16 MiB. The source budget is 768 MiB. It does not boot the app or run its complete native test suite.

### Did a passing test quietly disappear?

Ask your agent to run `review_saas_product` on your folder or GitHub repository with `replay_examples: "project"`. Save the returned `outcomes` for the same project. After the next edit, send them back as `functional_baseline`. Mr Bugsy separates newly different outputs, lost comparisons, recoveries and newly measured examples. Replacing a passing example with another one can leave the total unchanged while still losing coverage.

This opt-in mode runs selected project assertions in isolated contexts. It skips generated checks, full application boot, browser and security reviews. An ID change can mean that an input, expected value, setup or source path changed. Verify the original test before deciding what to ship. Use the standard review for other lenses.

### Can it follow a payment calculation across packages?

Run `npm run demo:currency` on Node 24. Replay 16 pinned currency examples, change the multiplier in memory, then restore it. [See the workspace evidence](WORKSPACE-PROOF.md).

### What did the test mock hide?

Run `npm run demo:locale` from the installed checkout on Node 24. Mr Bugsy compares a pinned Appsmith formatter mock with real number formatting. The mock agrees on all eight calls. Two native outputs differ on ICU 78.2. [See both outputs, the proposed fix and the remaining rounding decision](FUNCTIONAL-PROOF.md).

### Did the agent change the test to make it pass?

Run `npm run demo:expectations` with Git and Node 24 from the installed checkout. Bugsy verifies two pinned Appwrite files, changes a support schedule and its tests in a disposable copy, then replays the earlier expectations. All 15 current examples pass. Two weekday checks still show a change. See the [reproduction and ten-project retention audit](RETENTION-REPORT.md).

For your own Git folder, use `node bin/review.mjs . --compare-parent` or ask your agent to compare this folder with its parent and replay missing expectations. The MCP takes `compare_parent: true` with approved function replay. A confirmed difference from an earlier passing assertion triggers a review hold. Intentionally changed behavior needs a human decision. Unsupported examples stay unverified.

### Will a retry actually recover?

Run `npm run demo:retry` from the installed project checkout with Git and Node 24. It downloads one pinned Midday source file if absent, verifies its digest, changes the retry limit in a temporary Git repository and checks the restoration. You get two Markdown reports in the printed folder.

With approved function replay, Bugsy can run an exported async retry wrapper with a synthetic operation. It counts actual calls on immediate success, one failure, and persistent failure. A virtual timer advances waits without contacting the provider. Run `node bin/review.mjs . --compare-parent` to compare a policy change. The [six-project evidence](RETRY-REPORT.md) separates incomplete bindings and policy differences from confirmed regressions.

### Why did a test stay unknown?

An isolated example may depend on project constants, libraries, browser state or data prepared by a test fixture. The runner can include up to 80 more direct imports beyond its regular 600-file sample. A referenced module can be up to 384 KB within the 24 MB total. Missing inputs remain unverified. See [same-input results and separate dependency expansion](DEPENDENCY-REPORT.md).

### Which customers would see the change?

A support widget can return the right answer at noon and the wrong answer an hour before closing. Run `node bin/review.mjs . --compare-parent` from a local Git checkout with its tests. For supported synchronous examples, Bugsy replays the clock set by the test and reports the UTC weekday and time of each changed result. It also checks selected return fields, list lengths and contents. The [controlled regression](SCENARIO-REPORT.md) shows the change, its reversal and the matched source revisions.

### Did the example run with the right settings?

Bugsy can replay literal configuration calls from the same test before running its assertion. It uses a fresh module for each example. If an isolated mismatch depends on a detected mock or asynchronous setup, the report shows which fixture to restore and keeps it out of defect counts. See the [paired results and limitations](CONTEXT-REPORT.md). This checks a subset of local examples. It does not run the full project test harness.

### Did the change actually fix the customer example?

Ask your agent to **review this local Git folder, compare current examples with the parent revision, and show the most important changed result, the evidence and a retest.** Approve isolated replay when you want code to run. In this preview, use `review_saas_product` with `source_type: "folder"`, the absolute folder in `source`, `replay_examples: "functions"` and `compare_parent: true`. The CLI equivalent is `node bin/review.mjs . --compare-parent`.

Bugsy reads HEAD^ and the working folder. Current assertions run against both. Only shared assertions in changed source files with a result on each side can show a recovery or regression. Missing setup, inputs outside the sample, and unsupported dependencies can leave gaps. No checkout or edits required. See the [Midday reproduction](REVISION-REPORT.md) and [20-project sample](APPLICATION-REPORT.md).

An explicitly authorized staging journey also records which same-origin responses failed and where an expected message appeared. If a write failed, verify the receipt before treating the message as proof. The journey can change staging data. Use disposable data. The recorder adds no requests. It excludes paths, bodies and cookies from its own report. Review ordinary journey URLs and screenshots separately before sharing.

<p align="center">Review customer access, reliability and onboarding inside Codex or Claude Code.</p>



<p align="center">Free · MIT · Node 20+ · <a href="https://github.com/ishaanv1709/Mr-Bugsy/releases/tag/v0.22.1">v0.22.1</a></p>

<p align="center"><a href="#quick-install">Install</a> · <a href="https://mr-bugsy.vercel.app/docs/">Docs</a> · <a href="https://mr-bugsy.vercel.app/demo/">Live demo</a> · <a href="examples/sample-report.json">Sample report</a> · <a href="BENCHMARK.md">Benchmarks</a></p>

## Mr Bugsy

[Original control execution and ten unseen SaaS projects](CATALOG-REPORT.md). Isolated output comparisons are separate from completed catalog controls. A missing browser API can affect both agreement and disagreement.

[Executable benchmark on 14 repositories](RUNTIME.md) · Run `node bin/review.mjs . --functions` or use `review_saas_product` with `replay_examples: "functions"` after approval for isolated calls only. All counts exclude static links and models.

Review a local project with `node bin/review.mjs . --replay-examples` or replace the dot with a GitHub URL. In MCP, ask “Review this project and replay supported examples offline. Show me the first mismatch and the evidence.” Approve replay before enabling `replay_examples`. The report separates fixed catalog models, static project checks, isolated calls and offline native fields. [See the 14-project benchmark and limitations](AUTOMATIC.md).

Mr Bugsy runs locally as an MCP server. The package and client identifier remain <code>saas-audit-mcp</code> so existing connections keep working.

The [competitive evidence](COMPETITIVE.md) records where specialist QA and security products go deeper. The [defensive security research](SECURITY_RESEARCH.md) and [product/FDE research](PRODUCT_FDE_RESEARCH.md) explain the review questions and their sources. The [100-launch benchmark manifest](benchmarks/product-hunt-100-manifest.json) fixes the final public test sample before results are collected.

The [controlled fixture benchmark](BENCHMARK.md), [changelog](CHANGELOG.md), and [security policy](SECURITY.md) document what has and has not been verified.

Mr Bugsy is a local MCP server that acts as an FDE, product engineer, and defensive security reviewer for an AI-built SaaS. It accepts a local folder, public GitHub repository, or hosted website plus a product brief. It returns prioritized evidence, separate professional reviews, implementation plans, and explicit test status for each user workflow.

Requires Node 20+. Run `npm install` in this folder. Git is required for GitHub imports. Chrome or Edge is required for browser journeys; set `MCP_BROWSER_PATH` if it is not in a standard location.

[Try the first-use study](TRIAL.md) and report a useful finding or setup problem.

## Start with one request

> Review this project for launch. Show me the biggest customer issue first, the proof, the smallest fix and how to verify it. Cover security, reliability and product experience. Ask before executing code or making changes.

[Run the browser proof](https://mr-bugsy.vercel.app/demo/#proof) or [get a plain-language local report](FOUNDER.md). Node 20+ for read-only reviews. Node 24+ for contract execution.

## Specialist workflows

> Use Mr Bugsy to review this folder. Show what blocks release, which checks are missing and the first fix to verify. Stay local and leave my files unchanged.

**Scope** · A passing fixture demonstrates only the supplied checks. Production readiness, uninspected code and real customer outcomes remain unverified. Model simulation, runner execution and caller declarations have different origins. See [evidence and limitations](VERIFICATION.md).

## Try a repair with rollback

Node 24+. Runs 190 synthetic cases across 60 controls on a fresh sample service, edits the copied configuration and reruns the same cases. [Connect a trusted local app or import recorded observations from GitHub](CONTRACTS.md). Bindings are generated automatically for supported functions and fixtures. Unmatched cases stay untested. Try a read-only plan with **mr-bugsy-repair contracts ./checkout**.

## What should I fix first?

Run **review_security** and ask for **launchControls.reviewFirst**. [60 controls with fixes and acceptance checks](LAUNCH-CONTROLS.md) cover tenant isolation, payment integrity, identity, AI permissions, privacy and scaling. Compare supplied synthetic outcomes with expectations. A code signal, a caller report and an example mismatch carry different evidence. Local folders and public GitHub repositories include a sampled file inventory. Compare named before-and-after measurements and generate a response-header candidate. The MCP remains read-only.

## What if two repairs pass every test?

Mr Bugsy can find an input where they disagree. In this [interactive replay](https://mr-bugsy.vercel.app/demo/#question), choose how many credits 35 requests should cost. See which rounding rule fits the answer. Ask your agent to use `prepare_repair` with a formulas array to try your own examples. [See the data format](REPAIR.md).

Try the [live shipping solver](https://mr-bugsy.vercel.app/demo/#shipping). Four configurations fit 160 quotes but disagree on a 100-gram shipment. Supply one price to refit the contract in your browser. The local showcase checks three shipping contracts against 300 separate quotes.

## Can you recover a billing system from invoices alone?

Node 24+. This offline showcase estimates 54 metered rates from 1,620 synthetic invoices, then checks the candidate against 1,112 separate invoices. It also checks four calculations on a separate validation set, repairs a rounding mistake and recovers eligibility rules from examples. Original files stay unchanged.

In a separate first-submission migration trial, the agent using Mr Bugsy passed 216/216 cases. Plain Node passed 202. Fast-check and Vitest also passed 216. All workflows tied on policy and invoice restoration. [Inspect every trial](https://github.com/ishaanv1709/Mr-Bugsy/blob/main/REPAIR-TRIALS.md) or [use your own synthetic fixtures](REPAIR.md).

## Catch regressions the original tests missed

On a frozen synthetic benchmark, three unaided agent suites caught **91/120** regression runs. Adding Mr Bugsy's checks to the same suites caught **114/120**. No neutral refactor triggered an alert. First-pass coding correctness tied. [Inspect the exact trials](benchmarks/blind-repair/README.md) or reproduce the follow-up on Node 24+.

## Make the repair prove itself

Ask your coding agent to use **prepare_repair** with the business requirements. Review its suggested scenarios. Supply short sequences of events with expected outcomes to get a standalone Node regression suite. The [repair kit](REPAIR.md) exercises timing, retries, order, intermediate states and rejected operations. The optional local measurement command checks whether tests notice small changes to the implementation. [Compare the unaided and assisted trials](benchmarks/blind-repair/README.md).

## The full 25-check demo

[Inspect the screenshots, test results and source](replay/README.md). The first repair passed 22 checks and introduced an invitation flow. Mr Bugsy added three more questions about expiry, revoked membership and ownership transfers. The expanded fixture passed all 25 checks. Run `npm run demo:team` in the installed source checkout with Chrome, Edge or Chromium.

## Watch the same tests fail and pass

An invoice reads "sent" while its email is still queued.

> Use Mr Bugsy to compare the original and repaired synthetic fixture. Ask before running the demo.

For your own app, pass **business_rules** and audience **goals** to **review_saas_product**. Inspect **review_business_rules**, save the suite from **generate_regression_tests** and submit the results to **decide_release**. See the [investigation guide](INVESTIGATION.md) for examples and the adapter contract.

## Compare a release across sessions

Ask your agent to review the same folder and brief before and after an approved change. Tests must carry the revision returned by the review. Ask it to save each run with **record_release** only if you want local history. Then ask **release_history** what improved, which checks regressed, and where evidence disappeared. A deleted file or stale test result cannot by itself close a finding. See the [release workflow](INVESTIGATION.md#release-history) for storage details and the test command.

## Would the customer see success too soon?

[Rehearse eight failures](https://mr-bugsy.vercel.app/demo/#rehearse), compare disposable invoice reads and choose a missing example. [Use the MCP to compare receipts, obligations and customer journeys](REHEARSAL.md).

## What changed for customers?

Ask Mr Bugsy to rewind a Git project and show the first example that changed. [Try the replay](https://mr-bugsy.vercel.app/demo/#rewind) or [inspect evidence and limitations](REWIND.md).

## Try the offline demo

After installing dependencies, run `npm run demo`. This starts the real MCP server, calls its tools on two bundled versions of a sample SaaS, and prints the before-and-after result. It needs no API key, staging account, or browser. The initial fixture has an invoice lookup without tenant scope and a homepage that omits agencies; the fixed fixture adds tenant scoping and an agency path. The output still shows remaining findings. This is source-review evidence, not a claim that a live cross-customer request was tested.

Run `npm run demo:live` to add bounded HTTPS customer-isolation and role-matrix checks against the public [disposable demo fixture](https://mr-bugsy.vercel.app/demo/). It uses invented records and the published `demo-owner` and `demo-other` test tokens: one route denies the second account, and one intentionally returns the same fixture record to both. With Chrome or Edge available, it also inspects the public Home, Docs, and Demo pages for navigation, mobile, and labeling issues, then clicks safe tabs on the homepage. These specific GET checks are authorized for visitors by the demo page. Use your own authorized staging accounts for any real product.

## Evidence and limitations

[Check installation runs](https://github.com/ishaanv1709/Mr-Bugsy/actions/workflows/install.yml) for the released package on Windows, macOS and Linux with Node 20 and 24. Each automated run checks both download sources, tool discovery, the bundled demo and 162 labeled signals. Human first-use trials are tracked separately.

The second blind set matched 21 of 32 labels before fixes. See [first-run evidence](benchmarks/holdout-first-run.json) and [current results](benchmarks/holdout-results.json).

See the [sample report](examples/sample-report.json), [blind baseline](benchmarks/independent-baseline.json) and [regression results](benchmarks/independent-results.json). Run npm run benchmark:independent to repeat the labeled checks. The independent labels came from AI reviewers using synthetic examples. They measure specific classifications only. Windows with Node 24 and Edge was tested locally. Other operating systems and client versions need independent validation.

## Guided review

Ask your agent to run **review_saas_product** with resources such as invoices, audiences such as agencies, and a concrete journey such as create invoice. The returned launchPlan gives each resource owner and non-owner expectations, a first-session script per audience, operations checks and prioritized defensive actions. Coverage reports sampling limits and unreadable entries. Use compare_audit_reports after a change and review moved locations manually.

Ask the coding agent to call `review_saas_product` on a local folder, or use its `launch_audit` prompt. The MCP runs locally. Public website and GitHub inputs cause network requests to those sites; `review_dependency_risk` sends package names and versions to npm; optional `SAAS_AUDIT_AI=1` with `OPENAI_API_KEY` sends extracted review evidence to OpenAI. Authorized staging tools send requests and supplied credentials to the named staging origin. Do not submit production secrets as product descriptions or test markers.

## What the review actually does

- Folder and GitHub: reads up to 250 text files, 100 KB each; checks risky source patterns and finds evidence of tests, monitoring, rate limits, and major routes. It does not run the target code.
- Website: renders up to 8 same-origin public pages in a headless browser using GET requests, with a static HTML fallback; checks navigation and response status, messaging, calls to action, basic security headers, and discoverability of key flows. It does not log in or submit forms.
- Product brief: compares stated audiences and journeys with the discovered public and source signals. AI critique is optional.
- Stress readiness: reviews resilience signals such as tests, queues, retries, and rate limits. It is an architectural review, not a high-volume load test.

Every report distinguishes an observed issue from missing evidence and a hypothesis. The tool does not claim a system is secure or that a user flow passed unless it actually tested it.

Run `npm test` to check the MCP handshake, focused reviews, tenant logic, and browser fixture.

## Local MCP tools

| Tool | Purpose |
| --- | --- |
| `review_saas_product` | Combined launch review, audiences, journeys, evidence, and fix plan |
| `review_security` | Separate defensive source and public-page review with OWASP coverage map |
| `review_fde` | Separate architecture, operations, failure-mode, and delivery review |
| `review_product_engineering` | Separate messaging, audience, funnel, onboarding, and workflow review |
| `check_tenant_isolation` | Authorized two-customer staging boundary cases |
| `run_staging_journey` | Explicit browser steps on an authorized staging app |
| `inspect_public_experience` | GET-only browser inspection of public navigation, mobile overflow, and accessible control names |
| `explore_public_interactions` | Bounded safe clicks through public menus, tabs, disclosures, pricing toggles, and previews, with before/after evidence and fix suggestions |
| `inspect_public_security` | Passive browser checks for response headers, cookie flags, HTTP form/resource destinations, and redacted credential-shaped client literals |
| `audit_public_launch` | One public URL through combined, FDE, product, security, browser, interaction, and passive security lenses |
| `review_dependency_risk` | Current npm advisory evidence for a local package lockfile |
| `check_access_matrix` | Authorized GET checks across test roles and routes with explicit allow/deny expectations |
| `probe_staging_resilience` | Bounded GET latency and error probe |
| prepare_repair | Turn requirements into suggested traces and executable regression checks |
| map_customer_data | Trace seven kinds of resource references and identify missing evidence |
| map_agent_authority | Inspect tool permissions, approvals and model output transitions |
| review_business_rules | Connect domain and founder invariants to implementation evidence |
| review_audience_journey | Run a staged audience goal with optional screenshot and candidate source files |
| generate_regression_tests | Generate a portable fixture contract with Node, Playwright and axe |
| simulate_recovery | Model eight service faults entirely in memory |
| decide_release | Separate blockers, required verification and improvements |
| forget_release_history | Delete project snapshots by confirming the latest release ID |
| record_release | Save a local revision and check outcomes after explicit approval |
| release_history | Compare saved revisions and export a summary without file paths |
| prove_fixture_improvement | Run a frozen suite on two disposable app revisions inside your client |
| `compare_audit_reports` | Introduced, resolved, and persistent finding IDs |

The `launch_audit` MCP prompt guides the complete three-lens workflow. The security review maps all 40 categories in the OWASP Web 2025, API 2023, LLM 2026, and Agentic 2026 Top 10 lists and the 17 ASVS 5.0 chapters. **A mapped category is not a verified control or a compliance certificate.** Findings identify observed patterns, hypotheses, and missing evidence; source and public-page review cannot prove absence of vulnerabilities. No exploit attempts, brute force, fuzzing, or red team activity are run. See the official [OWASP Web](https://top10.owasp.org/2025/0x00_2025-Introduction/), [API](https://api-security.owasp.org/editions/2023/en/0x11-t10/), [LLM](https://genai.owasp.org/top-10-for-llm-applications-2026/), [Agentic](https://genai.owasp.org/top-10-for-agentic-applications-2026/), and [ASVS](https://asvs.owasp.org/downloads/) references.

The focused security review flags source paths for tenant and record access, JWT expiry and algorithm settings, CSRF exceptions, session storage, filesystem paths, server fetch destinations, model tool authority, output sinks, payment webhook replay, and upload limits. Each signal includes a possible path, preconditions, blue-team action, safe verification plan, and reference. Its passive AI boundary review identifies nearby source signals for untrusted text entering system instructions, model or user input reaching a tool without a nearby authority check, and model output reaching HTML or execution sinks. It returns exact source locations, questions to trace, and explicit uncertainty. It does not send jailbreak prompts or claim that a model can be bypassed. A hosted website without source or an authorized AI session cannot establish these internal boundaries. These are bounded pattern signals or missing evidence; each needs contextual verification.

The FDE review now includes synthetic business-flow monitoring, transactional email, failed jobs, silent integration failures, provider degradation, backward-compatible schema rollout, restore drills, post-deploy smoke checks, reconciliation, usage metering, and support diagnostics. The product review now surfaces first-value instrumentation, useful empty states, setup recovery, plan limits, cancellation/export, and feedback paths. Both return acceptance checks and keep unobserved behavior marked as unverified.

`inspect_public_experience` renders up to eight same-origin public pages with GET-only requests. It reports failed navigation, CTA links, mobile horizontal overflow at 390 px, missing names on controls and inputs, browser exceptions, and axe-core WCAG rule matches with target selectors. It can return a mobile screenshot. Automated rules cover only part of accessibility; the tool does not submit forms or certify WCAG conformance:

```json
{"url":"https://your-public-site.example","max_pages":6,"capture_screenshot":true}
```

`explore_public_interactions` attempts up to 12 safe controls across desktop and mobile public pages by default. It uses stable target markers and checks actionability before clicking. It records URL, visible text, dialog and accessibility state before and after each click. A no-effect result becomes a finding only when independently reproduced in a fresh browser session. Unactionable controls and click timeouts are skips, not product defects. Account, payment, mutation, form, and external workflows are explicitly skipped. Optionally attach a local folder or public GitHub repo to get likely source-file hints for each finding:

```json
{
  "url":"https://your-public-site.example",
  "max_pages":3,
  "max_actions":12,
  "source_type":"folder",
  "source":"/absolute/path/to/your-app"
}
```

This public explorer does not prove signup, checkout, or first value. Use `run_staging_journey` with disposable accounts for those flows. A reproduced absence of visible feedback proves the observation, not the intended product behavior.

`inspect_public_security` runs a passive GET-only browser check. It confirms response-header configuration across two document responses, checks rendered HTTP form and resource destinations, inventories browser cookie flags, and looks for credential-shaped literals in first-party scripts. Literals are redacted and SHA-256 hashed in the report. It does **not** test whether a key works or whether an account boundary is vulnerable:

```json
{"url":"https://your-public-site.example","max_pages":2,"confirm":true}
```

`audit_public_launch` combines the public, product, FDE, and security lenses in one call and separates confirmed public observations from candidates and private unknowns. Its source-free product sample is one raw HTML response; missing copy or calls to action may be added by JavaScript and remain candidates until rendered-browser review:

```json
{"url":"https://your-public-site.example","description":"A scheduling SaaS for clinics and patients","audiences":["clinics","patients"],"max_pages":2,"max_actions":6}
```

For a local Node.js project, `review_dependency_risk` calls `npm audit` on `package-lock.json`. This sends dependency names and versions to the npm registry; use it only when that network disclosure is acceptable. It does not run project scripts or change the lockfile. The tool returns advisory links, affected ranges, fix availability, and the lockfile hash. Registry failures return **not verified**, never a clean result. A clean result covers known npm advisories at scan time only. Other ecosystems remain unverified.

`check_access_matrix` checks up to five disposable staging roles across twelve GET-only routes. Give each route an expected `allow` or `deny` for each named actor; for allowed reads, include a unique, non-secret marker so a 200 response alone is not treated as proof. Credentials and response bodies are never returned:

```json
{
  "base_url":"https://staging.example.com",
  "authorized":true,
  "actors":[
    {"name":"owner","bearer":"OWNER_TEST_TOKEN"},
    {"name":"viewer","bearer":"VIEWER_TEST_TOKEN"},
    {"name":"anonymous"}
  ],
  "cases":[{"name":"invoice detail","path":"/api/invoices/disposable-id","expect":{
    "owner":{"access":"allow","marker":"unique-disposable-invoice"},
    "viewer":{"access":"deny"},
    "anonymous":{"access":"deny"}
  }}]
}
```

For a reproducible demo, run `npm run demo` or review `examples/demo-app` with audiences `freelancers` and `agencies`, then compare it with `examples/fixed-app`. The first landing page intentionally speaks only to freelancers, and its invoice lookup lacks an explicit customer scope. A generated example is in `examples/sample-report.json`; rerun `node examples/generate-report.mjs` to refresh it. These are fixtures, not claims about a real app.

`probe_staging_resilience` is a separate opt-in MCP tool. Pass a public staging `url` and `authorized: true` to run up to 30 GET requests with at most 3 concurrent workers. It reports errors and response-time percentiles. It is a bounded probe, not a capacity benchmark.

`compare_audit_reports` accepts `before` and `after` reports from `review_saas_product` and returns introduced, resolved, and persistent findings. It does not store reports. A finding disappearing can also mean scan coverage changed, so confirm the fix.

## Run a real staging user journey

`run_staging_journey` uses a headless browser. Give it a public HTTPS staging URL, `authorized: true`, and up to 20 explicit steps:

```json
{
  "url": "https://staging.example.com",
  "authorized": true,
  "steps": [
    {"type": "click", "selector": "a[href='/signup']"},
    {"type": "fill", "selector": "input[name='email']", "value": "test@example.com"},
    {"type": "expect_visible", "selector": "button[type='submit']"}
  ]
}
```

Supported steps: `goto`, `click`, `fill`, `expect_visible`, `expect_text`, and `expect_url`. The result contains each step's pass/fail status, timing, current URL, and the first failure. Set `capture_screenshot: true` to return the final or failed page as MCP image content for visual critique. Field values are not returned in text; a screenshot may show what was entered. Use disposable staging accounts; clicking a submit button can change staging data.

Journeys remain on the starting origin. Hosted OAuth and other cross-origin authentication flows are outside the current browser runner; use a staging test session or same-origin auth flow and mark external steps unverified.

## Can one customer read another customer's data?

Use `check_tenant_isolation` with a test resource owned by customer A and bearer tokens for two separate staging test accounts:

```json
{
  "resource_url": "https://staging.example.com/api/invoices/test-invoice-id",
  "owner_token": "TOKEN_FOR_CUSTOMER_A",
  "other_token": "TOKEN_FOR_CUSTOMER_B",
  "expected_marker": "unique-test-invoice-label",
  "authorized": true
}
```

Mr Bugsy makes two HTTPS GET requests. It reports each status, whether successful response bodies match, and a cautious verdict. `expected_marker` should be a unique, non-secret string known to appear in customer A's response; if it also appears for B, the result identifies an observed cross-tenant read. Tokens, marker, and bodies are never included in the result. The endpoint must be a test resource you are authorized to inspect. A single check cannot prove that all tenant boundaries hold.

For cookie based sessions, pass `owner_cookie` and `other_cookie` in place of the two token fields. The result never includes the cookies.

For broader coverage, use `base_url` and `cases` instead of `resource_url`. Each case has `name`, `surface` (`detail`, `list`, `search`, `export`, `file`, `ai_retrieval`, or `write`), `path`, optional `expected_marker`, and optional `method`. Provide a unique non-secret marker for each customer-owned read. A write case must set `allow_mutation: true` and use a disposable record; its `body` is sent as JSON. At most 12 same-origin HTTPS cases run, sequentially, with two account requests each. The result reports each tested surface and marks omitted surfaces `not verified`. A successful case is evidence about that route and fixture only.

```json
{
  "base_url": "https://staging.example.com",
  "owner_token": "ACCOUNT_A_TEST_TOKEN",
  "other_token": "ACCOUNT_B_TEST_TOKEN",
  "authorized": true,
  "cases": [
    {"name":"invoice detail","surface":"detail","path":"/api/invoices/test-id","expected_marker":"unique-test-invoice-label"},
    {"name":"invoice export","surface":"export","path":"/api/invoices/test-id/export","expected_marker":"unique-test-invoice-label"},
    {"name":"invoice update","surface":"write","path":"/api/invoices/test-id","method":"PATCH","body":{"note":"isolation test"},"allow_mutation":true}
  ]
}
```

## Scope and privacy

Mr Bugsy reads only the folder or public pages you point it at. It does not run source code. GitHub imports use a temporary shallow clone, which is deleted after the review. With `OPENAI_API_KEY`, the optional critique sends the brief, findings, and extracted evidence to the OpenAI API; raw files and staging tokens are excluded. Without the key, the review works locally. Reports are returned to your MCP client and are not saved by Mr Bugsy.
