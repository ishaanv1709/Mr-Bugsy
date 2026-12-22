# Mr Bugsy 0.22.6 · Alias and state replay

Both packages processed identical JS/TS indexes. These twenty projects informed this release. Only isolated comparisons with project assertions count. Generated examples, disabled tests, and static observations do not count. No production or security conclusions follow.

Completed comparisons in 14 of 20 projects. 6 have zero executable evidence. Newly linked tests can increase both completed and unknown counts.

Recovered means an earlier unknown ID now completed. New completed means a newly linked ID ran. Lost and Changed track previously completed IDs. Excluded counts old IDs removed inside disabled or inverted test blocks. Other removals are separate. Still unknown follows the original unknown IDs. Unknown now includes newly linked cases. Zero completed gives no demonstrated coverage.

| Project | Before | Now | Old unknown | Recovered | New completed | Lost | Changed | Excluded | Other removals | Still unknown | Unknown now | Different now |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [nextcloud/deck](https://github.com/nextcloud/deck/tree/3c7e8bbfe61b425d5831282ffbb33419822af2a4) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/calendar](https://github.com/nextcloud/calendar/tree/3c050b48d70f15053ee7f160a3077a03286917af) | 0 | 137 | 0 | 0 | 137 | 0 | 0 | 0 | 0 | 0 | 102 | 0 |
| [nextcloud/forms](https://github.com/nextcloud/forms/tree/d801d07e64015c05299bf8dbec8b95090656c47e) | 2 | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/tasks](https://github.com/nextcloud/tasks/tree/50506eb9bfadca87c998841b2b27f36c2188dfdb) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [suitenumerique/docs](https://github.com/suitenumerique/docs/tree/2f11e887679c330d09a327f9655ec64197459b01) | 52 | 52 | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 24 | 24 | 0 |
| [suitenumerique/meet](https://github.com/suitenumerique/meet/tree/de47ed7a8aee6d0312fe6be09d3fbf14f6efc6a3) | 12 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [chaskiq/chaskiq](https://github.com/chaskiq/chaskiq/tree/46dfdd11c63c6849ecde16a0dcc54d388e2613a3) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [onlook-dev/onlook](https://github.com/onlook-dev/onlook/tree/64a14a29b87a1afe29571e5589747c9345be6db9) | 1603 | 1602 | 334 | 0 | 0 | 1 | 0 | 0 | 7 | 327 | 341 | 8 |
| [codex-team/editor.js](https://github.com/codex-team/editor.js/tree/e5df66e10b680cb3b96eda0cf0277b4213e02573) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [recharts/recharts](https://github.com/recharts/recharts/tree/455f9731697af6f5e51b987ca89b4fe975c2b3cb) | 523 | 523 | 85 | 0 | 0 | 0 | 0 | 0 | 0 | 85 | 85 | 0 |
| [nextcloud/mail](https://github.com/nextcloud/mail/tree/fb693873bf3cf74a3cd5e115c9a7fd7c4f6105c2) | 42 | 70 | 35 | 28 | 0 | 0 | 0 | 0 | 0 | 7 | 7 | 0 |
| [nextcloud/collectives](https://github.com/nextcloud/collectives/tree/3b7f1b7d5052caef726b43c6a3094e1bd8191e54) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/notes](https://github.com/nextcloud/notes/tree/0d561f476996b7c3c20f2bcca89353c044de6a06) | 13 | 13 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/tables](https://github.com/nextcloud/tables/tree/b8d129511927886dd806e1ef2e75c27e3350fb15) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/bookmarks](https://github.com/nextcloud/bookmarks/tree/896f1dfafd6486e8188e2db5b4a0dd0feeee2682) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [suitenumerique/drive](https://github.com/suitenumerique/drive/tree/a257e95b5172427927fe863d5d4b309e829235ce) | 18 | 18 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 0 |
| [suitenumerique/people](https://github.com/suitenumerique/people/tree/bf19e7d7812bad25b25e4f8e2eebf6e9a0e4fce5) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/crm](https://github.com/frappe/crm/tree/740da683aa6f73d21c4444d544fce776458ad2f7) | 0 | 542 | 0 | 0 | 542 | 0 | 0 | 0 | 0 | 0 | 222 | 0 |
| [frappe/lms](https://github.com/frappe/lms/tree/6de52bf6610c42f8bdfb051876f2e2ebb4197c6a) | 204 | 204 | 57 | 0 | 0 | 0 | 0 | 0 | 0 | 57 | 57 | 0 |
| [frappe/drive](https://github.com/frappe/drive/tree/5123b66a91edcb96e07927e7ff5e2f70a3e4b7db) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Total | 2481 | 3187 | 540 | 28 | 679 | 1 | 0 | 0 | 7 | 505 | 843 | 8 |

Download aliases-0.22.6.json.gz from this release into the repository root and run `node scripts/aliases56.mjs`. To capture again use BUGSY_UNSEEN=53 then 55 and BUGSY_FULL pointing to the respective bugsy-unseen53 or bugsy-unseen55 under BUGSY_PARENT. Run `python scripts/full41.py`, then `node scripts/run41.mjs` with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.5 and 0.22.6 and BUGSY_RUN candidate54 (group 53) or candidate55 (group 55) for the baseline and candidate56b for the new release. Run `node scripts/aliases56.mjs --capture`.

## Earlier comparisons that no longer complete

- [onlook-dev/onlook apps/studio/src/main/env/platform.test.ts:45](https://github.com/onlook-dev/onlook/blob/64a14a29b87a1afe29571e5589747c9345be6db9/apps/studio/src/main/env/platform.test.ts#L45) was different. Current reason: requires prior state mutation.
