# Replaying historical product fixes

The published 0.22.8 package reproduced at least one corrected example on seven of ten selected changes across five repositories. On 653 recorded examples, 59 went from different to consistent, 571 stayed consistent, eight differed both times and 15 could not be paired. No completed pair went from consistent to different.

The same later maintainer assertions ran against selected source files before and after the fix. A third run used original tests on the original source. None of the 59 recovered IDs linked in that third run. This demonstrates verification using later expectations. It cannot show that the tool would have discovered these issues in advance. Two related emoji changes account for 38 of the 59 examples. Examples repeated across commits are counted per change.

| Change | Recovered | Still different | Unverified |
|---|---:|---:|---:|
| [Technical symbol emoji](https://github.com/johannesjo/super-productivity/commit/dd8eaf712ef9a0baee32e62a34b748359af6f75f) | 19 | 0 | 0 |
| [Compound emoji](https://github.com/johannesjo/super-productivity/commit/3154dbbb8c55615652c6918abfa3b56bd18543b2) | 19 | 0 | 0 |
| [Mixed duration notation](https://github.com/johannesjo/super-productivity/commit/9ad1fd15c361f6eb53b00a46b03c00f1fd6771a6) | 6 | 0 | 0 |
| [Spelled-out durations](https://github.com/johannesjo/super-productivity/commit/f418c4be30aa38da50c43e3e0464a22e103458a8) | 11 | 0 | 0 |
| [Duplicate values in charts](https://github.com/recharts/recharts/commit/bcf1eb0110336a379f04d3c6bdb4c4f448287fca) | 1 | 4 | 0 |
| [Percentage formatting](https://github.com/recharts/recharts/commit/fc962394d89c23d3b54a537ff457a136231699a8) | 0 | 4 | 0 |
| [Month grid memo count](https://github.com/usememos/memos/commit/0ec3bec6e1349373149ac02be3560b96412d1e7e) | 2 | 0 | 10 |
| [Mobile text selection](https://github.com/siyuan-note/siyuan/commit/c42c0133d411a4d387c16dff459792e8eff57b69) | 0 | 0 | 0 |
| [Grouped owner columns](https://github.com/frappe/crm/commit/a1984afdcdd3d55aee9702fa6c8322a0b84497b2) | 1 | 0 | 5 |
| [Email composer tab](https://github.com/frappe/crm/commit/2fc2f617632d46bc78e87e7c9be41a979edeab08) | 0 | 0 | 0 |

## Reproduce

Use Node 24 in a checkout of v0.23.0. Run `npm ci --ignore-scripts`. Install the [0.22.8 release](https://saas-audit-mcp-demo.vercel.app/saas-audit-mcp-0.22.8.tgz) separately, set BUGSY_PACKAGE to its installed node_modules/saas-audit-mcp directory and run `node scripts/history62.mjs`. The verifier retrieves pinned source files, checks their hashes and compares every recorded row through the installed MCP. No application server starts.

[Explore the cases](https://saas-audit-mcp-demo.vercel.app/demo/#history) · [Recorded comparisons](../../public-demo/history62.json) · [Pinned inputs](../../benchmarks/history62-pins.json)
