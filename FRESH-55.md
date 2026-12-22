# Mr Bugsy 0.22.5 / Ten additional projects

Both packages processed identical JS/TS indexes. These projects were selected after packaging. Five are Nextcloud, two La Suite and three Frappe. Shared tooling limits generalization. Only isolated comparisons with project assertions count. Generated examples, disabled tests, and static observations do not count. No production or security conclusions follow.

Recovered means an earlier unknown ID now completed. New completed means a newly linked ID ran. Lost and Changed track previously completed IDs. Excluded counts old IDs removed inside disabled or inverted test blocks. Other removals are separate. Still unknown follows the original unknown IDs. Unknown now includes newly linked cases. Zero completed gives no demonstrated coverage.

| Project | Before | Now | Old unknown | Recovered | New completed | Lost | Changed | Excluded | Other removals | Still unknown | Unknown now | Different now |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [nextcloud/mail](https://github.com/nextcloud/mail/tree/fb693873bf3cf74a3cd5e115c9a7fd7c4f6105c2) | 42 | 42 | 35 | 0 | 0 | 0 | 0 | 0 | 0 | 35 | 35 | 0 |
| [nextcloud/collectives](https://github.com/nextcloud/collectives/tree/3b7f1b7d5052caef726b43c6a3094e1bd8191e54) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/notes](https://github.com/nextcloud/notes/tree/0d561f476996b7c3c20f2bcca89353c044de6a06) | 13 | 13 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/tables](https://github.com/nextcloud/tables/tree/b8d129511927886dd806e1ef2e75c27e3350fb15) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/bookmarks](https://github.com/nextcloud/bookmarks/tree/896f1dfafd6486e8188e2db5b4a0dd0feeee2682) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [suitenumerique/drive](https://github.com/suitenumerique/drive/tree/a257e95b5172427927fe863d5d4b309e829235ce) | 18 | 18 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 0 |
| [suitenumerique/people](https://github.com/suitenumerique/people/tree/bf19e7d7812bad25b25e4f8e2eebf6e9a0e4fce5) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/crm](https://github.com/frappe/crm/tree/740da683aa6f73d21c4444d544fce776458ad2f7) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/lms](https://github.com/frappe/lms/tree/6de52bf6610c42f8bdfb051876f2e2ebb4197c6a) | 204 | 204 | 57 | 0 | 0 | 0 | 0 | 0 | 0 | 57 | 57 | 0 |
| [frappe/drive](https://github.com/frappe/drive/tree/5123b66a91edcb96e07927e7ff5e2f70a3e4b7db) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Total | 285 | 285 | 95 | 0 | 0 | 0 | 0 | 0 | 0 | 95 | 95 | 0 |

Download additional-0.22.5.json.gz from this release into the repository root and run `node scripts/helpers54.mjs --fresh`. To capture again use BUGSY_UNSEEN=55 and BUGSY_FULL pointing to bugsy-unseen55 under BUGSY_PARENT. Run `python scripts/full41.py`, then `node scripts/run41.mjs` with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.4 and 0.22.5 and BUGSY_RUN baseline55 and candidate55 respectively. Run `node scripts/helpers54.mjs --fresh --capture`.
