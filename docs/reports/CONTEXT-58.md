# Mr Bugsy 0.22.7 · Test environment replay

Both packages processed identical JS/TS indexes. These thirty projects informed this release. Only isolated comparisons with project assertions count. Generated examples, disabled tests, and static observations do not count. No production or security conclusions follow.

Completed comparisons in 19 of 30 projects. 11 have zero executable evidence. Newly linked tests can increase both completed and unknown counts.

Recovered means an earlier unknown ID now completed. New completed means a newly linked ID ran. Lost and Changed track previously completed IDs. Excluded counts old IDs removed inside disabled or inverted test blocks. Other removals are separate. Still unknown follows the original unknown IDs. Unknown now includes newly linked cases. Zero completed gives no demonstrated coverage.

| Project | Before | Now | Old unknown | Recovered | New completed | Lost | Changed | Excluded | Other removals | Still unknown | Unknown now | Different now |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [nextcloud/deck](https://github.com/nextcloud/deck/tree/3c7e8bbfe61b425d5831282ffbb33419822af2a4) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/calendar](https://github.com/nextcloud/calendar/tree/3c050b48d70f15053ee7f160a3077a03286917af) | 137 | 137 | 102 | 0 | 0 | 0 | 0 | 0 | 0 | 102 | 102 | 0 |
| [nextcloud/forms](https://github.com/nextcloud/forms/tree/d801d07e64015c05299bf8dbec8b95090656c47e) | 2 | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/tasks](https://github.com/nextcloud/tasks/tree/50506eb9bfadca87c998841b2b27f36c2188dfdb) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [suitenumerique/docs](https://github.com/suitenumerique/docs/tree/2f11e887679c330d09a327f9655ec64197459b01) | 52 | 52 | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 24 | 24 | 0 |
| [suitenumerique/meet](https://github.com/suitenumerique/meet/tree/de47ed7a8aee6d0312fe6be09d3fbf14f6efc6a3) | 12 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [chaskiq/chaskiq](https://github.com/chaskiq/chaskiq/tree/46dfdd11c63c6849ecde16a0dcc54d388e2613a3) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [onlook-dev/onlook](https://github.com/onlook-dev/onlook/tree/64a14a29b87a1afe29571e5589747c9345be6db9) | 1602 | 1613 | 341 | 11 | 0 | 0 | 0 | 0 | 0 | 330 | 330 | 8 |
| [codex-team/editor.js](https://github.com/codex-team/editor.js/tree/e5df66e10b680cb3b96eda0cf0277b4213e02573) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [recharts/recharts](https://github.com/recharts/recharts/tree/455f9731697af6f5e51b987ca89b4fe975c2b3cb) | 523 | 523 | 85 | 0 | 0 | 0 | 0 | 0 | 0 | 85 | 85 | 0 |
| [nextcloud/mail](https://github.com/nextcloud/mail/tree/fb693873bf3cf74a3cd5e115c9a7fd7c4f6105c2) | 70 | 70 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 7 | 0 |
| [nextcloud/collectives](https://github.com/nextcloud/collectives/tree/3b7f1b7d5052caef726b43c6a3094e1bd8191e54) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/notes](https://github.com/nextcloud/notes/tree/0d561f476996b7c3c20f2bcca89353c044de6a06) | 13 | 13 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/tables](https://github.com/nextcloud/tables/tree/b8d129511927886dd806e1ef2e75c27e3350fb15) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/bookmarks](https://github.com/nextcloud/bookmarks/tree/896f1dfafd6486e8188e2db5b4a0dd0feeee2682) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [suitenumerique/drive](https://github.com/suitenumerique/drive/tree/a257e95b5172427927fe863d5d4b309e829235ce) | 18 | 18 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 0 |
| [suitenumerique/people](https://github.com/suitenumerique/people/tree/bf19e7d7812bad25b25e4f8e2eebf6e9a0e4fce5) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/crm](https://github.com/frappe/crm/tree/740da683aa6f73d21c4444d544fce776458ad2f7) | 542 | 542 | 222 | 0 | 0 | 0 | 0 | 0 | 0 | 222 | 222 | 0 |
| [frappe/lms](https://github.com/frappe/lms/tree/6de52bf6610c42f8bdfb051876f2e2ebb4197c6a) | 204 | 204 | 57 | 0 | 0 | 0 | 0 | 0 | 0 | 57 | 57 | 0 |
| [frappe/drive](https://github.com/frappe/drive/tree/5123b66a91edcb96e07927e7ff5e2f70a3e4b7db) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/contacts](https://github.com/nextcloud/contacts/tree/2721deeb0226a1e263424e5d029b239691f7046f) | 3 | 3 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/polls](https://github.com/nextcloud/polls/tree/470c09e1a196b972065e87dd7fb68ede42e814e3) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/maps](https://github.com/nextcloud/maps/tree/052a4c8403e9726e53d598daac125699bdbf18a0) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/text](https://github.com/nextcloud/text/tree/edede68b1021a5007f3b3f5f18f1bbc0cafdedf5) | 5 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/photos](https://github.com/nextcloud/photos/tree/f5dbf70ef95d7937a0c1575d5d7e15248db39906) | 59 | 59 | 12 | 0 | 0 | 0 | 3 | 0 | 0 | 12 | 12 | 0 |
| [frappe/builder](https://github.com/frappe/builder/tree/052346521a513ace147a6f71511408c403611702) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/insights](https://github.com/frappe/insights/tree/a5580d641be6c691548f8bc14e8e6cc04bcc244a) | 94 | 149 | 96 | 55 | 0 | 0 | 0 | 0 | 0 | 41 | 41 | 0 |
| [frappe/hrms](https://github.com/frappe/hrms/tree/d6a884eb24ab4e61c32ee6b7d97249943cf9c314) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/gameplan](https://github.com/frappe/gameplan/tree/c973637657dae4c7c0aeee19ba33b0e02f8254bf) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/wiki](https://github.com/frappe/wiki/tree/1c78bfb888ee846e832823f5d97b3e65c212bd7d) | 76 | 76 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 6 | 6 | 0 |
| Total | 3424 | 3490 | 961 | 66 | 0 | 0 | 3 | 0 | 0 | 895 | 895 | 8 |

Download context-0.22.7.json.gz from this release into the repository root and run `node scripts/context58.mjs`. To capture again use BUGSY_UNSEEN=53, 55 and 57 and BUGSY_FULL pointing to each matching bugsy-unseen directory under BUGSY_PARENT. Run `python scripts/full41.py`, then `node scripts/run41.mjs` with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.6 and 0.22.7 and BUGSY_RUN candidate56b (groups 53 and 55) or candidate57b (group 57) for the baseline and candidate58 for the new release. Run `node scripts/context58.mjs --capture`.

## nextcloud/photos changed outcomes

- [src/utils/placeCountry.spec.ts:30](https://github.com/nextcloud/photos/blob/f5dbf70ef95d7937a0c1575d5d7e15248db39906/src/utils/placeCountry.spec.ts#L30) different to consistent
- [src/utils/placeCountry.spec.ts:31](https://github.com/nextcloud/photos/blob/f5dbf70ef95d7937a0c1575d5d7e15248db39906/src/utils/placeCountry.spec.ts#L31) different to consistent
- [src/utils/placeCountry.spec.ts:35](https://github.com/nextcloud/photos/blob/f5dbf70ef95d7937a0c1575d5d7e15248db39906/src/utils/placeCountry.spec.ts#L35) different to consistent
