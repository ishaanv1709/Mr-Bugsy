# Following currency calculations through a workspace

Run `npm run demo:currency` from an installed checkout on Node 24. It fetches 14 public files pinned by revision and SHA-256. The example uses [Medusa's currency tests](https://github.com/medusajs/medusa/blob/4ec5649cb30818b38e4d5b0edc9704cb56a1230e/packages/modules/payment/src/providers/payment-medusa/utils/__tests__/get-smallest-unit.ts). No account, payment provider, adapter or project install is required.

With just the helper and test, all 16 examples lack required dependencies. With the workspace files and pinned bignumber.js 11.1.5, all 16 agree. A deliberate in-memory change multiplies the conversion factor by ten. All 16 examples then disagree. Restoring the source returns all 16 to agreement. This demonstrates a caught simulated regression. We did not find a defect in the upstream code.

## Pinned follow-up

The three revisions first used in VALIDATION31.md were reused for development. These are follow-up measurements. The original comparison was blind. Only completed, isolated outputs with the same case ID count as recovered.

| Sample | Previously completed | Same files | With additional workspace sources | Final unknown |
|---|---:|---:|---:|---:|
| Element Web | 43 | 43 | 43 | 17 |
| Trigger.dev | 178 | 189 | 189 | 2 |
| Medusa | 47 | 48 | 64 | 22 |
| Total | 268 | 280 | 296 | 41 |

The first run supplied each project’s original 600 files through the MCP. The second Medusa run added 314 source and metadata files from its framework and utilities packages to the folder. The MCP selected 653 of the 914 files itself. No original completed ID dropped. The 16-example demo uses a pinned subset for speed. Its results are already counted in the table.

Trigger.dev passed configuration explicitly. Reading the implicit environment is blocked when test setup would be required. Workspace binding follows supported named imports and star re-exports via package manifests. Dependency sampling is bounded. Missing files, ambiguous exports, unsupported package conditions, setup effects, and application boot can change the result. These figures describe product functions, not completed categories in the original 60-control catalog.

## Reproduce the larger comparison

Use python scripts/final28-sample.py --validation for the original samples. Run python scripts/validation32-sources.py to populate the extra source cache. Set BUGSY_PACKAGE to the extracted preview.10 package directory and run node scripts/validation32.mjs. Results are stored in benchmarks/validation32-results.json. Each temporary review folder contains pinned public sources. The script requires a checkout of the benchmark scripts and the local MCP SDK.
