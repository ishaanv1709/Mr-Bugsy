# Mr Bugsy | From a premature success message to 25 passing checks

An invoice app tells a freelancer “Invoice sent” before the mail provider confirms delivery. A coding agent repairs the app and adds a team invitation flow. That feature creates three more questions. Can an expired invite still be used? Does removing a teammate revoke access? Do permissions follow a document after it changes hands?

| Local synthetic stage | Observed outcome | Release decision |
| --- | --- | --- |
| [Original app](results/before.json) | 6/22 passed, [premature success](results/before-pending.png) | Release blocked |
| [Agent patch](results/agent.json) | 22 original passes, 3 new unknowns, [queued](results/agent-pending.png) | Verification required |
| [Collaboration controls](results/team.json) | 25/25 passed, zero missing results or regressions | [Supplied checks passed](results/team-report.md) |

## What the three extra tests actually do

- **Invitation expiry** checks acceptance immediately before, exactly at and after expiry. Only the intended member can accept, once.
- **Membership and roles** removes an editor, checks loss of access and creation privileges, then rejoins as a reader and checks that previous grants stay revoked.
- **Document ownership** moves an invoice to another editor. The old owner and a previously authorized reader lose access. Only the new owner can restore the reader's grant.

Read the [implementation](team/workspace.mjs), [assertions](team/controls.mjs), [expanded suite](results/expanded.mjs) and [comparison](results/comparison.json). The initial agent could see the original test cases. The replay uses that saved patch and adds the collaboration module to a disposable copy. It calls the MCP server over stdio. It retains the original delivery assertion after the source warning disappears and appends the three newly generated rule checks. Each test result must match the reviewed revision.

## Run the complete sequence

From the repository root with Node 20+ and Chrome or Edge available, install with `npm ci --ignore-scripts`. If needed, install Chromium with `npx playwright install chromium`. Review the included synthetic fixture and run

```sh
npm run demo:team
```

The command runs browser journeys offline and writes fresh reports, JSON, the generated suite and screenshots under replay/evidence-*. It never edits a customer project. The v0.8.0 packaged proof remains a separate 22-check example. [See automated runs](https://github.com/ishaanv1709/Mr-Bugsy/actions/workflows/team-replay.yml).

This is an in-memory model with simulated identities, an injected clock, mocked services and a browser-local invitation. No real email, third-party service or production authorization system participates. A pass applies to the covered fixture behaviors. It does not establish real-world detection accuracy, production readiness or customer outcomes.
