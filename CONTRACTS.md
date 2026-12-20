# Executable control tests · Node 24+

Run the included synthetic service in a fresh working directory.

    mr-bugsy-repair contracts demo

This copies the bundled fixture, obtains a plan for that copy, adds a missing nosniff header rule and runs 190 cases twice. Inspect the printed directory. The original example remains unchanged. [Example report](examples/contracts-report.json) · [Inputs and expectations](src/security/scenarios.js) · [Example adapter](examples/contracts/bugsy.adapter.mjs).

## Connect a real application

Use a reviewed, disposable local checkout and synthetic records. Keep the runner outside the checkout. Never use this opt-in runner on untrusted code. It executes JavaScript including imports. Node permissions limit file operations and child processes but do not provide network isolation or a security sandbox. Use an isolated offline test environment. The MCP itself never executes repository code.

1. Run **mr-bugsy-repair contracts vectors**. Check each assumption against your application. Example assumptions include a 60-second cooldown, a 1024-byte parser budget, and three integration attempts. These are demo policies. A different valid business rule can produce a mismatch.
2. Create **bugsy.adapter.mjs** in the checkout root. Export handlers keyed by control ID. Each receives one synthetic input and returns observed fields. Call your own service or unit under test, using a fresh fixture per case. Return only synthetic values. Do not copy the sample service as an implementation of your product.
3. Run **mr-bugsy-repair contracts ./checkout --trusted-local**. Read report.json and keep bugsy-observations.json for comparison. An incomplete suite exits nonzero. Missing handlers are untested, thrown handlers are errors and missing fields fail their assertions.
4. After a reviewed code change run **mr-bugsy-repair contracts ./checkout --trusted-local --compare ./previous/bugsy-observations.json**. Use the same application, suite and fixture meanings. The runner checks the scenario fingerprint but cannot authenticate the provenance of a supplied baseline.
5. For the read-only MCP, place reviewed bugsy-observations.json at the project root or include it in the public repository. Request review_security and inspect contractTests. This independently recomputes comparisons against pinned expectations, not the original execution. Do not commit private artifacts. Public GitHub imports never receive edits. To change a repository work in its reviewed local checkout.

For example, if your pricing module exposes a pure function, adapt its calling convention.

~~~js
import {calculateTotal} from './src/pricing.mjs'
export const handlers = {
  async 'price-integrity'({quantity,catalogCents,displayCents}){
    const totalCents=await calculateTotal({
      cart:{quantity,displayCents}, catalog:{unitPrice:catalogCents}
    })
    return {totalCents}
  }
}
~~~

## Review and apply a supported change

    mr-bugsy-repair contracts ./checkout --trusted-local --plan
    mr-bugsy-repair contracts ./checkout --trusted-local --apply DIGEST

Only use the digest after reviewing the path, proposed change and adapter including its dependencies. It identifies this exact checkout path, config, adapter entry file and suite. It is a stale-plan guard, not an authorization system or a digest of transitive imports. No agent should approve its own change. The only write supported outside the demo adds a global X-Content-Type-Options rule in an existing plain vercel.json without headers or routes. Existing overrides require manual review. The rewrite normalizes JSON formatting. Confirm MIME types before rollout.

The runner requires a reproduced header mismatch, saves the original configuration in the report folder, then starts a fresh worker. It restores the config if the header checks still fail, another passing case regresses or the retest fails to execute. It refuses to overwrite an intervening edit. Inspect rejected.json and report.json after rollback. Preserve backups privately. No deployment, account action, secret rotation or Git push is performed. Verify actual responses separately.

## Interpret results

Each control includes its inputs, expected output, observed fields, differing keys, changes and follow-up steps. Unexpected text is withheld. A passing case means the supplied adapter returned the required fields. It does not establish complete access control, privacy compliance, production capacity or absence of vulnerabilities. The sample uses in-memory models and configuration checks, not a browser, payment provider or production database.
