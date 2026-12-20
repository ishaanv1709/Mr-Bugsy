# First submission migration trial

One fresh coding agent per arm, same inherited model, eight minutes each for the same three processors combined. Single exploratory run, no inference about population performance. Each agent receives TASK.md and its assigned quick start, public files, and identical access to the approved implementation via oracle(domain,input). Agents can write any local Node helpers. The oracle is governed by instructions, not an isolation boundary.

1. Plain Node and built-ins.
2. Node plus fast-check 4.3.0 for generated examples.
3. Node plus Vitest 4.0.18 for executable examples.
4. Node plus Mr Bugsy reconcile for differential repair.

Require actual tool use in each assisted arm. Freeze tool, private judge manifest and public inputs before launching agents. No private feedback until all submissions committed. Clock starts at agent dispatch, enforce by file modification times, replacing any late file with starter. Review for solution rules before scoring, disqualify invalid files to starter. Report any interruptions and rerun only infrastructure failures with a fresh agent. No videos, live services or outside data.

Primary metric is total exact scenario passes on the independent judge. Report per-domain win/tie/loss against every other arm, newly passing and newly failing cases vs starter, and fully passing domains. A win requires strictly more total passes than every comparison arm and no extra regressions versus any arm. Equal totals are ties. No credit for finding a defect without correcting it. No claims about untested tools, security, or other domains.
