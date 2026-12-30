# What changed when Bugsy could load the missing dependencies?

A previous review recorded 116 unknowns across PostHog and Rocket.Chat. The first recheck used the exact same files and assertions. The next added only direct source imports from the same revisions. The third compared the prior packaged MCP and the frozen candidate on two separate pinned samples. The follow-up was performed after seeing those results and adds standard browser text encoding support. It is separate from the blind comparison. Each result requires a return from the guest runtime. Static links and unknowns earn no credit.

| Stage | Project | Compared | Differences | Unknown | Recovered IDs | Prior results lost | Completed controls out of 60 |
|---|---|---|---|---|---|---|---|
| Runtime only | [posthog/posthog](https://github.com/posthog/posthog/tree/91bf421c3992a75773e7b2a5194978f76b57fa22) | 85 → 103 | 0 → 0 | 89 → 71 | 18 | 0 | 1 → 1 |
| Runtime only | [RocketChat/Rocket.Chat](https://github.com/RocketChat/Rocket.Chat/tree/b76e2724904a79212955158c6dbc66b3e6ee2754) | 131 → 139 | 3 → 0 | 27 → 19 | 8 | 0 | 1 → 1 |
| Runtime plus imports | [posthog/posthog](https://github.com/posthog/posthog/tree/91bf421c3992a75773e7b2a5194978f76b57fa22) | 85 → 158 | 0 → 0 | 89 → 26 | 65 | 0 | 1 → 1 |
| Runtime plus imports | [RocketChat/Rocket.Chat](https://github.com/RocketChat/Rocket.Chat/tree/b76e2724904a79212955158c6dbc66b3e6ee2754) | 131 → 139 | 3 → 0 | 27 → 19 | 8 | 0 | 1 → 1 |
| Held out | [mattermost/mattermost](https://github.com/mattermost/mattermost/tree/909513e958230e26a2f5652025b686dbfca6e036) | 362 → 364 | 1 → 1 | 44 → 42 | 2 | 0 | 1 → 1 |
| Held out | [grafana/grafana](https://github.com/grafana/grafana/tree/7eebc8724258823de6726fc8b64567ebb24e7a68) | 52 → 52 | 1 → 1 | 70 → 70 | 0 | 0 | 1 → 1 |
| Follow-up | [mattermost/mattermost](https://github.com/mattermost/mattermost/tree/909513e958230e26a2f5652025b686dbfca6e036) | 364 → 364 | 1 → 1 | 42 → 42 | 0 | 0 | 1 → 1 |
| Follow-up | [grafana/grafana](https://github.com/grafana/grafana/tree/7eebc8724258823de6726fc8b64567ebb24e7a68) | 52 → 68 | 1 → 1 | 70 → 54 | 16 | 0 | 1 → 1 |

## What the evidence means

73 of the original 116 unresolved examples produced results. 0 previously returned cases were lost. 2 new unknowns appeared when more code was included. [Full identity ledger](../../benchmarks/dependency25-delta.json).

- Three Rocket.Chat time-zone assertions initially disagreed because the guest lacked the time-zone list. It now asks the host for the supported names through the bounded data bridge. The same unmodified assertions agree. No upstream defect is implied.
- Forty-four PostHog assertions depended on a rollout tolerance exported by a 288 KB source module. The original sampler excluded it. Bugsy reads larger imported sources within a 24 MB total budget, then compiles the declarations the caller uses. The tolerance comes from the project.
- Query parsing and recurrence calculations run with pinned library versions. An upstream application may use a different version, environment or test harness. Comparisons describe these samples only.
- Completed original controls and product example counts measure different things. The catalog column has a denominator of 60 per repository. No deployed behavior is established.

## Reproduction

Engine and held-out pins were frozen at 237c138. Use Node 24 with locked dependencies, Git and Python 3. Existing pinned inputs can be rebuilt with python scripts/scenario-sample.py --fresh. Run node scripts/dependency-cohort.mjs, python scripts/dependency-sample.py and node scripts/dependency-cohort.mjs --extended for the two rechecks. For the holdout run python scripts/check25-sample.py --fresh. Point BUGSY_ENTRY at the extracted preview.3 mcp.js and run node scripts/check25-cohort.mjs --fresh. Unset BUGSY_ENTRY, rerun that command on the frozen engine, then run node scripts/check25-cohort.mjs --fresh --browser-text with the final engine and node scripts/dependency-report.mjs. Timing limits may leave different unknowns under load.
