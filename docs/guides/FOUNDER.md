# Review a release in one request

Ask Codex or Claude Code after installing Mr Bugsy.

> Review this project for launch. Show me the biggest customer issue first, its evidence, the smallest change and how to verify it. Include security, reliability and product findings. Ask before executing code or editing files.

Use the normal MCP server or append --simple to the server command to expose only review_saas_product. The full server keeps the specialist tools. The combined tool returns a readable report and structured details under founder. It uses the same release assessment as decide_release. It does not execute code from the reviewed project.

## No setup

[Try the browser proof](https://saas-audit-mcp-demo.vercel.app/demo/#proof). Approve a change in the in-memory example, retest and download every observed case. No repository or Node installation required. The browser executes the prepared fixture with its precomputed binding plan. A configuration simulation cannot verify actual deployed browser responses.

## One local command

    mr-bugsy-review --demo
    mr-bugsy-review ./project --brief "Invoicing" --audiences freelancers,agencies
    mr-bugsy-review https://github.com/owner/repo --brief "Team invoicing"
    mr-bugsy-review ./project --previous ./bugsy-release-XXXXXX/report.json

Node 20+ for review, Git for public GitHub import, Node 24+ only for local contract execution. Private repository owners can use a local checkout. Store reports outside the reviewed tree. The CLI writes local report.md and report.json with restrictive permissions. No telemetry is enabled. Avoid sharing sensitive project paths or descriptions.

The first screen should explain who is affected, the reason for concern and the next acceptance check. Every review separates customer access, service reliability and product experience. Coverage counts refer to proposed connections. Unmatched controls need evidence. Source inspection cannot certify a release. A hypothesis requires a retest. Reports are project-specific and may contain sensitive findings.

Compare the same project and brief. Only keys and sampled revisions are used for the issue history. Disappearing evidence alone cannot close a finding. For independent behavior comparisons, use the [contract runner](../../CONTRACTS.md). Compare the same cases before and after an approved change. Review the changed file and retain the rollback backup.

## Find the business decision that changes a repair

Ask prepare_repair for alternatives. Use integer quantities, integer minor currency units and a reviewed range. Example for a usage allowance.

    {"brief":"Which units are billable?","alternatives":{"rules":[{"id":"starter","free":3},{"id":"standard","free":4}],"min":0,"max":100,"examples":[{"input":1,"expected":0}]}}

The smallest distinguishing input here is four units. The two plans predict one and zero billable units. Get the owner’s answer, append it to examples and repeat. Other applications include capped refunds, volume fees, subscription credits and threshold eligibility. Each rule computes base plus rounded billable quantity times price divided by unit, capped at cap. Different units and thresholds require separate comparisons. Only the supplied candidate family is searched. If none fit, investigate conflicting examples. If several fit, the chosen question minimizes the largest surviving group. A single candidate does not establish the real policy outside this range.

## Evidence still needed

All online proof cases are synthetic. No independent founder installation or first-value study is claimed. The dated binding and demo measurements apply to their specific samples only. Do not extrapolate to unrelated apps. Video and external founder trials are deferred.
