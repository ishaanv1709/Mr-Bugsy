# Try SaaS Audit MCP on a project you own

Start a timer. Record the operating system, Node version and client. Stop at the first blocker if you need help. Negative results are useful.

1. Download the [release](https://github.com/ishaanv1709/saas-audit-mcp/releases/tag/v0.7.1), extract it and open a terminal inside package.
2. Run npm install --ignore-scripts and npm run doctor. Record elapsed time. You should see tool discovery and an invoice review.
3. Run npm run demo. Find which audience the page missed and which data access question needs further evidence.
4. Register one client using node bin/connect.mjs codex or node bin/connect.mjs claude. Restart the client.
5. Ask the agent to review a local project you own with review_saas_product. Name your audiences, a customer record type and the first meaningful task. Keep the review local and skip staging. Check the evidence yourself before accepting a suggestion.
6. Record time to first useful finding. If you change anything, repeat the same review with the same inputs. Confirm the outcome separately.

[Report your result](https://github.com/ishaanv1709/saas-audit-mcp/issues/new?template=trial.yml). Public responses should contain only non-sensitive summaries. Never paste customer data or raw reports.

## Evaluation

Count one first attempt per consenting human. Separate sample runs from real projects. Report failures, unaided completion within five minutes, accepted findings, false positives, implemented changes and repeat use. Exclude automated trials. The initial target is five independent founders with four reaching a useful result in five minutes.
