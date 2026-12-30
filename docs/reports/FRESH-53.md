# Mr Bugsy 0.22.4 · Ten additional projects

Both packages processed identical JS/TS indexes. The ten additional projects were selected after the candidate package was frozen. The group includes four Nextcloud projects and two from La Suite. These are not ten independent ecosystems. Only isolated comparisons with project assertions count. Generated examples, disabled tests, and static observations do not count. No production or security conclusions follow.

Recovered means an earlier unknown ID now completed. New completed means a newly linked ID ran. Lost and Changed track previously completed IDs. Excluded counts old IDs removed inside disabled or inverted test blocks. Other removals are separate. Still unknown follows the original unknown IDs. Unknown now includes newly linked cases. Zero completed gives no demonstrated coverage.

| Project | Before | Now | Old unknown | Recovered | New completed | Lost | Changed | Excluded | Other removals | Still unknown | Unknown now | Different now |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [nextcloud/deck](https://github.com/nextcloud/deck/tree/3c7e8bbfe61b425d5831282ffbb33419822af2a4) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/calendar](https://github.com/nextcloud/calendar/tree/3c050b48d70f15053ee7f160a3077a03286917af) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/forms](https://github.com/nextcloud/forms/tree/d801d07e64015c05299bf8dbec8b95090656c47e) | 2 | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/tasks](https://github.com/nextcloud/tasks/tree/50506eb9bfadca87c998841b2b27f36c2188dfdb) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [suitenumerique/docs](https://github.com/suitenumerique/docs/tree/2f11e887679c330d09a327f9655ec64197459b01) | 36 | 36 | 40 | 0 | 0 | 0 | 0 | 0 | 0 | 40 | 40 | 0 |
| [suitenumerique/meet](https://github.com/suitenumerique/meet/tree/de47ed7a8aee6d0312fe6be09d3fbf14f6efc6a3) | 12 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [chaskiq/chaskiq](https://github.com/chaskiq/chaskiq/tree/46dfdd11c63c6849ecde16a0dcc54d388e2613a3) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [onlook-dev/onlook](https://github.com/onlook-dev/onlook/tree/64a14a29b87a1afe29571e5589747c9345be6db9) | 1558 | 1603 | 328 | 0 | 45 | 0 | 0 | 0 | 0 | 328 | 334 | 9 |
| [codex-team/editor.js](https://github.com/codex-team/editor.js/tree/e5df66e10b680cb3b96eda0cf0277b4213e02573) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [recharts/recharts](https://github.com/recharts/recharts/tree/455f9731697af6f5e51b987ca89b4fe975c2b3cb) | 448 | 448 | 160 | 0 | 0 | 0 | 0 | 0 | 0 | 160 | 160 | 0 |
| Total | 2060 | 2105 | 530 | 0 | 45 | 0 | 0 | 0 | 0 | 530 | 536 | 9 |

Download additional-0.22.4.json.gz into the repository root and run `node scripts/workspace52.mjs --fresh`. For a fresh run use BUGSY_UNSEEN=53 and BUGSY_FULL pointing to bugsy-unseen53 under BUGSY_PARENT. Run `python scripts/full41.py`, then `node scripts/run41.mjs` with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.3 and 0.22.4 and BUGSY_RUN baseline53 and candidate53 respectively. Then run `node scripts/workspace52.mjs --fresh --capture`.
