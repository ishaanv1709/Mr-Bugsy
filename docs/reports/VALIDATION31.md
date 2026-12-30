# Three fresh projects • preview.8 to preview.9

Revisions frozen in 364271b before downloading their source. The same pairs were tested through local MCP stdio, alternating order. Each sample is capped at 600 test-oriented files. This measures isolated functional calls. No application installation, production traffic or full test suite was used.

| Repository | Completed | Unknown | Different | Exact IDs dropped | Original controls out of 60 |
|---|---:|---:|---:|---:|---:|
| [element-hq/element-web](https://github.com/element-hq/element-web/tree/9567598266166f1fcfc46670994e89a976a96e90) | 43 → 43 | 17 → 17 | 0 → 0 | 0 | 1 → 1 |
| [triggerdotdev/trigger.dev](https://github.com/triggerdotdev/trigger.dev/tree/33ff850594f22d5bb0303c45cc9a5be500c6e039) | 178 → 178 | 13 → 13 | 0 → 0 | 0 | 1 → 1 |
| [medusajs/medusa](https://github.com/medusajs/medusa/tree/4ec5649cb30818b38e4d5b0edc9704cb56a1230e) | 47 → 47 | 39 → 39 | 0 → 0 | 0 | 1 → 1 |

3/3 returned at least one result and matched or exceeded the baseline count. 0/3 increased. Additional mock observations do not count toward this total. Differences require native confirmation.

For reproduction, run python scripts/final28-sample.py --validation. Set BASELINE_ENTRY and CANDIDATE_ENTRY to the extracted preview.8 and preview.9 mcp.js paths. Run node scripts/final28.mjs --validation and node scripts/validation31-report.mjs. Use a fresh validation31 cache for a new run.

## element-hq/element-web

600 sampled files out of 3439 eligible. Completed original categories in preview.9 include display-encoding.


## triggerdotdev/trigger.dev

600 sampled files out of 7444 eligible. Completed original categories in preview.9 include display-encoding.


## medusajs/medusa

600 sampled files out of 13084 eligible. Completed original categories in preview.9 include display-encoding.
