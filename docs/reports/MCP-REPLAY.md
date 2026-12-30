# Mr Bugsy • MCP folder replay

Preview.13 reproduced all 1595 recorded case outcomes on the same ten samples used in the preview.12 blind comparison. This follow-up exercised folder loading, tool discovery, review_saas_product over stdio, and comparison with the preview.10 outcomes. It is a transport verification on the frozen inputs. See [the original blind comparison](FUNCTIONAL-AUDIT.md) for project revisions and sampling limits.

| Project | Preview.10 | Preview.13 | Different | Unknown | Newly measured | Agent verdict |
|---|---:|---:|---:|---:|---:|---|
| Unleash/unleash | 149 | 149 | 2 | 56 | 0 | Reproduce differences |
| opensearch-project/OpenSearch-Dashboards | 66 | 66 | 0 | 64 | 0 | Partial evidence |
| dagster-io/dagster | 181 | 181 | 1 | 89 | 0 | Reproduce differences |
| freeCodeCamp/freeCodeCamp | 149 | 149 | 0 | 16 | 0 | Partial evidence |
| saleor/saleor-dashboard | 133 | 133 | 12 | 11 | 0 | Reproduce differences |
| instructure/canvas-lms | 148 | 166 | 2 | 97 | 18 | Reproduce differences |
| apache/druid | 98 | 98 | 0 | 22 | 0 | Partial evidence |
| gitpod-io/gitpod | 40 | 40 | 0 | 1 | 0 | Partial evidence |
| discourse/discourse | 7 | 7 | 0 | 0 | 0 | Sampled expectations matched |
| woocommerce/woocommerce | 201 | 201 | 0 | 49 | 0 | Partial evidence |

All earlier measured calls retained their outcomes. Canvas added 18 agreements. The other nine projects tied. Testing individual helpers cannot establish the behavior of a running service. The unsupported examples and output differences remain unresolved. No result from this mode counts toward the 60-control catalog.

## Try it with your coding agent

Ask the agent to run review_saas_product with source_type folder, the absolute project path as source and replay_examples set to project. Retain structuredContent.outcomes for the same project. After editing, repeat the call with those outcomes as functional_baseline. Request the regressions, lost examples and the first source location to check.

The comparison distinguishes lost coverage from a changed output. Removing or rewriting a test can change the case ID. A lost ID can also mean the project sample changed. The caller supplies the baseline. The MCP does not store prior results itself.

## Reproduction

Run node scripts/verify38.mjs to verify all receipts. To rerun the MCP calls, prepare BUGSY_SAMPLES with python scripts/final28-sample.py --holdout37 and point BUGSY_PACKAGE to the extracted preview.13 folder with installed dependencies. Run node scripts/transport38.mjs. The process creates temporary folders under the system temp directory. Run node scripts/git-transport38.mjs for a local Git fixture that maps a test GitHub URL to a disposable repository using only the file protocol. This fixture does not contact GitHub.
