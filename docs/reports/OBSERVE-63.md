# Mr Bugsy 0.23.0 | Behavior without test setup

After benchmarking, the report wording and display order changed to highlight a changed sample and distinguish generated observations from absent project assertions. The execution engine stayed frozen. The 15 earlier zero-assertion projects still have zero completed authored comparisons. Two of those projects get only plural form checks. The extra generated counts in the additional group vary with the time budget. The largest project accounts for 10,460 of 12,218 authored comparisons. wger supplied only four eligible files and yielded no execution.

Compare the published 0.22.8 and 0.23.0 packages on identical supported JS/TS indexes. The first 50 projects informed development. The additional ten were pinned after the package was built. Repository availability determined inclusion. This is a convenience sample. The stripped group reuses the ten additional projects after removing common test and fixture paths. It is a simulation, not ten more independent projects.

Authored counts isolated comparisons against existing expectations, including disagreements. Generated counts proposed rule checks, including plural form selection. Observations count input cases repeated in fresh contexts on helpers with at least two distinct outputs. They have no correctness oracle. A project with any of these is counted once in reach. A single helper or translation rule can produce many examples. Budgets can vary by machine. No production, whole-application or security assurance follows.

## prior

0.22.8 · 41/50 with any execution. 8168 authored comparisons across 35 projects, 22 disagreements, 1341 unresolved. 198 generated rule checks, 0 plural cases, 5 rule disagreements. 0 contrast observations across 0 projects. 0 unsupported sample calls.

0.23.0 · 50/50 with any execution. 8168 authored comparisons across 35 projects, 22 disagreements, 1341 unresolved. 1778 generated rule checks, 1580 plural cases, 5 rule disagreements. 1944 contrast observations across 48 projects. 3547 unsupported sample calls.

| Project | Authored old → new | Generated old → new | New observations | Budget reached |
|---|---:|---:|---:|---|
| [nextcloud/deck](https://github.com/nextcloud/deck/tree/3c7e8bbfe61b425d5831282ffbb33419822af2a4) | 0 → 0 | 0 → 100 | 6 | yes |
| [nextcloud/calendar](https://github.com/nextcloud/calendar/tree/3c050b48d70f15053ee7f160a3077a03286917af) | 140 → 140 | 0 → 100 | 35 | yes |
| [nextcloud/forms](https://github.com/nextcloud/forms/tree/d801d07e64015c05299bf8dbec8b95090656c47e) | 2 → 2 | 0 → 100 | 15 | yes |
| [nextcloud/tasks](https://github.com/nextcloud/tasks/tree/50506eb9bfadca87c998841b2b27f36c2188dfdb) | 4 → 4 | 0 → 100 | 25 | yes |
| [suitenumerique/docs](https://github.com/suitenumerique/docs/tree/2f11e887679c330d09a327f9655ec64197459b01) | 52 → 52 | 5 → 5 | 15 | no |
| [suitenumerique/meet](https://github.com/suitenumerique/meet/tree/de47ed7a8aee6d0312fe6be09d3fbf14f6efc6a3) | 12 → 12 | 6 → 6 | 31 | yes |
| [chaskiq/chaskiq](https://github.com/chaskiq/chaskiq/tree/46dfdd11c63c6849ecde16a0dcc54d388e2613a3) | 0 → 0 | 4 → 4 | 7 | no |
| [onlook-dev/onlook](https://github.com/onlook-dev/onlook/tree/64a14a29b87a1afe29571e5589747c9345be6db9) | 1618 → 1618 | 2 → 2 | 18 | yes |
| [codex-team/editor.js](https://github.com/codex-team/editor.js/tree/e5df66e10b680cb3b96eda0cf0277b4213e02573) | 7 → 7 | 3 → 3 | 17 | no |
| [recharts/recharts](https://github.com/recharts/recharts/tree/455f9731697af6f5e51b987ca89b4fe975c2b3cb) | 523 → 523 | 7 → 7 | 84 | yes |
| [nextcloud/mail](https://github.com/nextcloud/mail/tree/fb693873bf3cf74a3cd5e115c9a7fd7c4f6105c2) | 70 → 70 | 0 → 98 | 49 | yes |
| [nextcloud/collectives](https://github.com/nextcloud/collectives/tree/3b7f1b7d5052caef726b43c6a3094e1bd8191e54) | 7 → 7 | 0 → 100 | 15 | yes |
| [nextcloud/notes](https://github.com/nextcloud/notes/tree/0d561f476996b7c3c20f2bcca89353c044de6a06) | 13 → 13 | 0 → 100 | 4 | yes |
| [nextcloud/tables](https://github.com/nextcloud/tables/tree/b8d129511927886dd806e1ef2e75c27e3350fb15) | 9 → 9 | 0 → 100 | 8 | yes |
| [nextcloud/bookmarks](https://github.com/nextcloud/bookmarks/tree/896f1dfafd6486e8188e2db5b4a0dd0feeee2682) | 0 → 0 | 0 → 100 | 0 | yes |
| [suitenumerique/drive](https://github.com/suitenumerique/drive/tree/a257e95b5172427927fe863d5d4b309e829235ce) | 18 → 18 | 0 → 0 | 48 | no |
| [suitenumerique/people](https://github.com/suitenumerique/people/tree/bf19e7d7812bad25b25e4f8e2eebf6e9a0e4fce5) | 1 → 1 | 0 → 0 | 5 | no |
| [frappe/crm](https://github.com/frappe/crm/tree/740da683aa6f73d21c4444d544fce776458ad2f7) | 557 → 557 | 20 → 20 | 66 | yes |
| [frappe/lms](https://github.com/frappe/lms/tree/6de52bf6610c42f8bdfb051876f2e2ebb4197c6a) | 204 → 204 | 2 → 2 | 67 | yes |
| [frappe/drive](https://github.com/frappe/drive/tree/5123b66a91edcb96e07927e7ff5e2f70a3e4b7db) | 0 → 0 | 0 → 0 | 55 | no |
| [nextcloud/contacts](https://github.com/nextcloud/contacts/tree/2721deeb0226a1e263424e5d029b239691f7046f) | 3 → 3 | 10 → 100 | 10 | yes |
| [nextcloud/polls](https://github.com/nextcloud/polls/tree/470c09e1a196b972065e87dd7fb68ede42e814e3) | 0 → 0 | 0 → 100 | 8 | yes |
| [nextcloud/maps](https://github.com/nextcloud/maps/tree/052a4c8403e9726e53d598daac125699bdbf18a0) | 0 → 0 | 3 → 100 | 58 | yes |
| [nextcloud/text](https://github.com/nextcloud/text/tree/edede68b1021a5007f3b3f5f18f1bbc0cafdedf5) | 5 → 5 | 0 → 100 | 18 | yes |
| [nextcloud/photos](https://github.com/nextcloud/photos/tree/f5dbf70ef95d7937a0c1575d5d7e15248db39906) | 59 → 59 | 5 → 100 | 78 | yes |
| [frappe/builder](https://github.com/frappe/builder/tree/052346521a513ace147a6f71511408c403611702) | 0 → 0 | 3 → 3 | 45 | yes |
| [frappe/insights](https://github.com/frappe/insights/tree/a5580d641be6c691548f8bc14e8e6cc04bcc244a) | 149 → 149 | 0 → 0 | 69 | yes |
| [frappe/hrms](https://github.com/frappe/hrms/tree/d6a884eb24ab4e61c32ee6b7d97249943cf9c314) | 0 → 0 | 4 → 4 | 4 | no |
| [frappe/gameplan](https://github.com/frappe/gameplan/tree/c973637657dae4c7c0aeee19ba33b0e02f8254bf) | 0 → 0 | 0 → 0 | 106 | yes |
| [frappe/wiki](https://github.com/frappe/wiki/tree/1c78bfb888ee846e832823f5d97b3e65c212bd7d) | 76 → 76 | 3 → 3 | 10 | no |
| [nextcloud/news](https://github.com/nextcloud/news/tree/fb7d836326d5fcad23254b8738f46c4572e638f8) | 0 → 0 | 0 → 100 | 0 | yes |
| [suitenumerique/messages](https://github.com/suitenumerique/messages/tree/1635d7b1547058667c9fe9852f0fd7ff7fd0a8ff) | 110 → 110 | 6 → 6 | 125 | yes |
| [usememos/memos](https://github.com/usememos/memos/tree/54cd4cbc8d91bee99e6b380dc3268e72c32f18ed) | 251 → 251 | 10 → 10 | 56 | yes |
| [khoj-ai/khoj](https://github.com/khoj-ai/khoj/tree/df727c9994dabfe12139b5bbcb55bf05280306e9) | 0 → 0 | 4 → 4 | 47 | no |
| [openfoodfacts/openfoodfacts-explorer](https://github.com/openfoodfacts/openfoodfacts-explorer/tree/c4a38442ebc750ffbdbffeda4e80f035c8f4e711) | 123 → 123 | 5 → 5 | 42 | yes |
| [johannesjo/super-productivity](https://github.com/johannesjo/super-productivity/tree/35b62e34dd45a8dfd5f5ef1e33c95d423989934c) | 1915 → 1915 | 17 → 17 | 55 | yes |
| [getredash/redash](https://github.com/getredash/redash/tree/4b6a2fad4c304960cc3a3c97d38184a86f6335fc) | 1 → 1 | 0 → 0 | 38 | yes |
| [frappe/raven](https://github.com/frappe/raven/tree/169ea2223c3cf595b5c4a2663121af996a6b1fdf) | 254 → 254 | 2 → 2 | 70 | yes |
| [nextcloud/spreed](https://github.com/nextcloud/spreed/tree/1371bb611575508ea199595ddb89bc17bf68141a) | 61 → 61 | 0 → 100 | 42 | yes |
| [cypress-io/cypress-realworld-app](https://github.com/cypress-io/cypress-realworld-app/tree/0729f68ac220f7cda4ad09c5693dba11d7c532c6) | 0 → 0 | 0 → 0 | 10 | yes |
| [automatisch/automatisch](https://github.com/automatisch/automatisch/tree/41f3c56a163103cae761bb44f03638cb84e859ee) | 0 → 0 | 15 → 15 | 27 | no |
| [getsentry/spotlight](https://github.com/getsentry/spotlight/tree/5942c688ce681fb966090020d35228ab5f72c324) | 24 → 24 | 4 → 4 | 57 | yes |
| [taigaio/taiga-front](https://github.com/taigaio/taiga-front/tree/da8afa50b2a59c3aaec78854c0ae8145a16e6cd8) | 0 → 0 | 0 → 0 | 3 | no |
| [photoprism/photoprism](https://github.com/photoprism/photoprism/tree/206bbce1ba595416ef00dd6f77d4db3d5b1c9612) | 25 → 25 | 0 → 0 | 43 | no |
| [siyuan-note/siyuan](https://github.com/siyuan-note/siyuan/tree/b490d02338e40b2e3b48f92120b0db8f63d99c82) | 1279 → 1279 | 13 → 13 | 95 | yes |
| [bluesky-social/social-app](https://github.com/bluesky-social/social-app/tree/e7fde459877f5c3c8406e9872682076a9f609279) | 320 → 320 | 23 → 23 | 51 | yes |
| [zammad/zammad](https://github.com/zammad/zammad/tree/8ae20139786827880e03828351e6b1f1a40f83e8) | 111 → 111 | 12 → 12 | 73 | yes |
| [pixelfed/pixelfed](https://github.com/pixelfed/pixelfed/tree/8cd05c5a756b85c8c60737194f41d7e26e015a7a) | 147 → 147 | 10 → 10 | 71 | yes |
| [kanboard/kanboard](https://github.com/kanboard/kanboard/tree/1c102fffdf78de1bba8d5947c0d65d35baa0acf3) | 0 → 0 | 0 → 0 | 8 | no |
| [penpot/penpot](https://github.com/penpot/penpot/tree/b20d4130b1bfa93525568c3063ea284b36bceb7f) | 18 → 18 | 0 → 0 | 55 | yes |

## fresh

0.22.8 · 8/10 with any execution. 12218 authored comparisons across 5 projects, 26 disagreements, 2109 unresolved. 194 generated rule checks, 0 plural cases, 1 rule disagreements. 0 contrast observations across 0 projects. 0 unsupported sample calls.

0.23.0 · 9/10 with any execution. 12218 authored comparisons across 5 projects, 26 disagreements, 2109 unresolved. 210 generated rule checks, 0 plural cases, 1 rule disagreements. 360 contrast observations across 8 projects. 658 unsupported sample calls.

| Project | Authored old → new | Generated old → new | New observations | Budget reached |
|---|---:|---:|---:|---|
| [papra-hq/papra](https://github.com/papra-hq/papra/tree/8475d32791d0bc3bb5f45c8da9daf164d6ff3c0c) | 325 → 325 | 16 → 16 | 20 | no |
| [seerr-team/seerr](https://github.com/seerr-team/seerr/tree/324893f75b22a1d5821d4dc8e39b2de3d8bd5771) | 0 → 0 | 4 → 4 | 42 | no |
| [ghostfolio/ghostfolio](https://github.com/ghostfolio/ghostfolio/tree/f954fabc8d85db40106a23ed470c1c36c105ca11) | 26 → 26 | 3 → 3 | 23 | no |
| [getumbrel/umbrel](https://github.com/getumbrel/umbrel/tree/d6fc036223c499763b2e0b3963be49bedf3e7466) | 702 → 702 | 32 → 32 | 45 | yes |
| [knadh/listmonk](https://github.com/knadh/listmonk/tree/1c53af73702547ed11ece6f0fa71cc7aab85772d) | 0 → 0 | 0 → 0 | 41 | no |
| [wger-project/wger](https://github.com/wger-project/wger/tree/d4ce46b9e8ea22bddc4173e06c246b31abed52c3) | 0 → 0 | 0 → 0 | 0 | no |
| [glanceapp/glance](https://github.com/glanceapp/glance/tree/1cfc5e0e5d355ecf281eacc6bbdf556077383575) | 0 → 0 | 5 → 5 | 0 | no |
| [tutao/tutanota](https://github.com/tutao/tutanota/tree/c1d24b0847976561c74850327ae8de137b091e4d) | 0 → 0 | 21 → 21 | 55 | yes |
| [diegomura/react-pdf](https://github.com/diegomura/react-pdf/tree/c3e14050bef70893a349504a3f721f0b9f3201d5) | 705 → 705 | 54 → 54 | 69 | yes |
| [lobehub/lobehub](https://github.com/lobehub/lobehub/tree/22a38ff3dfc2b9b0e3d668e7eb893535cf451ac9) | 10460 → 10460 | 59 → 75 | 65 | yes |

## stripped

0.22.8 · 8/10 with any execution. 0 authored comparisons across 0 projects, 0 disagreements, 0 unresolved. 226 generated rule checks, 0 plural cases, 2 rule disagreements. 0 contrast observations across 0 projects. 0 unsupported sample calls.

0.23.0 · 9/10 with any execution. 0 authored comparisons across 0 projects, 0 disagreements, 0 unresolved. 213 generated rule checks, 0 plural cases, 2 rule disagreements. 364 contrast observations across 8 projects. 641 unsupported sample calls.

| Project | Authored old → new | Generated old → new | New observations | Budget reached |
|---|---:|---:|---:|---|
| [papra-hq/papra](https://github.com/papra-hq/papra/tree/8475d32791d0bc3bb5f45c8da9daf164d6ff3c0c) | 0 → 0 | 16 → 16 | 15 | no |
| [seerr-team/seerr](https://github.com/seerr-team/seerr/tree/324893f75b22a1d5821d4dc8e39b2de3d8bd5771) | 0 → 0 | 4 → 4 | 42 | no |
| [ghostfolio/ghostfolio](https://github.com/ghostfolio/ghostfolio/tree/f954fabc8d85db40106a23ed470c1c36c105ca11) | 0 → 0 | 3 → 3 | 23 | no |
| [getumbrel/umbrel](https://github.com/getumbrel/umbrel/tree/d6fc036223c499763b2e0b3963be49bedf3e7466) | 0 → 0 | 32 → 32 | 54 | yes |
| [knadh/listmonk](https://github.com/knadh/listmonk/tree/1c53af73702547ed11ece6f0fa71cc7aab85772d) | 0 → 0 | 0 → 0 | 41 | no |
| [wger-project/wger](https://github.com/wger-project/wger/tree/d4ce46b9e8ea22bddc4173e06c246b31abed52c3) | 0 → 0 | 0 → 0 | 0 | no |
| [glanceapp/glance](https://github.com/glanceapp/glance/tree/1cfc5e0e5d355ecf281eacc6bbdf556077383575) | 0 → 0 | 5 → 5 | 0 | no |
| [tutao/tutanota](https://github.com/tutao/tutanota/tree/c1d24b0847976561c74850327ae8de137b091e4d) | 0 → 0 | 21 → 21 | 55 | yes |
| [diegomura/react-pdf](https://github.com/diegomura/react-pdf/tree/c3e14050bef70893a349504a3f721f0b9f3201d5) | 0 → 0 | 54 → 54 | 69 | yes |
| [lobehub/lobehub](https://github.com/lobehub/lobehub/tree/22a38ff3dfc2b9b0e3d668e7eb893535cf451ac9) | 0 → 0 | 91 → 78 | 65 | yes |

## Reproduce

Check out v0.23.0 and run `npm ci --ignore-scripts` with Node 24. Install the two release archives separately. For each N in 53, 55, 57, 59, 61 and 63 set BUGSY_UNSEEN to N and BUGSY_FULL to a new folder named bugsy-unseenN inside BUGSY_PARENT. Run `python scripts/full41.py`. Set BUGSY_OUTPUT to an empty results directory. For each version set BUGSY_PACKAGE to its installed saas-audit-mcp directory and run `node scripts/observe63.mjs 53 55 57 59 61 63`. Run `node scripts/report63.mjs` once. Use fresh directories to avoid reusing cached runs. The index digest under each result refers to file content, while revision identifies the upstream commit.

[Explore all rows](https://saas-audit-mcp-demo.vercel.app/demo/#observe) · [Machine-readable results](../../public-demo/observe63.json)
