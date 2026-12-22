# Mr Bugsy 0.20.0

The same 1,595 linked examples were replayed through the MCP on ten frozen source samples. 1271 completed, up from 1,190. 81 previously unknown examples ran. All 17 earlier differences agreed after restoring test context. 0 differences remain and 324 examples still lack a result.

Follow-up on previously seen inputs, up to 600 files each. These are isolated function comparisons. They do not count toward the 60-control catalog or establish full application behavior. No upstream application was modified.

## What changed

Unleash used mocked timezone offsets. Dagster used elapsed time. Saleor grouped calendar dates with fake clocks. Canvas expected numeric locale sorting. Mr Bugsy now replays those inputs in isolation. Fixed dates use a synthetic UTC calendar. Idle time advances at the function boundary without replaying DOM events. The earlier differences were insufficient evidence of product defects.

| Project | Earlier | Now | Differences cleared | Newly measured | Unknown | Different |
|---|---:|---:|---:|---:|---:|---:|
| Unleash/unleash | 149 | 195 | 2 | 46 | 10 | 0 |
| opensearch-project/OpenSearch-Dashboards | 66 | 84 | 0 | 18 | 46 | 0 |
| dagster-io/dagster | 181 | 181 | 1 | 0 | 89 | 0 |
| freeCodeCamp/freeCodeCamp | 149 | 149 | 0 | 0 | 16 | 0 |
| saleor/saleor-dashboard | 133 | 133 | 12 | 0 | 11 | 0 |
| instructure/canvas-lms | 166 | 179 | 2 | 13 | 84 | 0 |
| apache/druid | 98 | 102 | 0 | 4 | 18 | 0 |
| gitpod-io/gitpod | 40 | 40 | 0 | 0 | 1 | 0 |
| discourse/discourse | 7 | 7 | 0 | 0 | 0 | 0 |
| woocommerce/woocommerce | 201 | 201 | 0 | 0 | 49 | 0 |



## Verify

Run node scripts/report39.mjs to check the receipts and rebuild the report. For a fresh execution use the pinned sample instructions in FUNCTIONAL-AUDIT.md and run node scripts/transport39.mjs with BUGSY_SAMPLES set. Use Node 24. The public demo links every example to its source assertion.
