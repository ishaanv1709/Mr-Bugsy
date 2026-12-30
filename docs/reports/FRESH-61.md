# Mr Bugsy 0.22.8 / Ten additional projects

Both packages processed identical JS/TS indexes. Ten additional projects were selected after initial packaging. The final rerun includes two corrections prompted by development projects, identifier matching and Jasmine clocks. The group includes multiple languages and test frameworks. Results apply to this group only. Only isolated comparisons with project assertions count. Generated examples, disabled tests, and static observations do not count. No production or security conclusions follow.

Completed comparisons in 7 of 10 projects. 3 have zero executable evidence. Newly linked tests can increase both completed and unknown counts.

Recovered means an earlier unknown ID now completed. New completed means a newly linked ID ran. Lost and Changed track previously completed IDs. Excluded counts old IDs removed inside disabled or inverted test blocks. Other removals are separate. Still unknown follows the original unknown IDs. Unknown now includes newly linked cases. Zero completed gives no demonstrated coverage.

| Project | Before | Now | Old unknown | Recovered | New completed | Lost | Changed | Excluded | Other removals | Still unknown | Unknown now | Different now |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [automatisch/automatisch](https://github.com/automatisch/automatisch/tree/41f3c56a163103cae761bb44f03638cb84e859ee) | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [getsentry/spotlight](https://github.com/getsentry/spotlight/tree/5942c688ce681fb966090020d35228ab5f72c324) | 24 | 24 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 3 | 0 |
| [taigaio/taiga-front](https://github.com/taigaio/taiga-front/tree/da8afa50b2a59c3aaec78854c0ae8145a16e6cd8) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [photoprism/photoprism](https://github.com/photoprism/photoprism/tree/206bbce1ba595416ef00dd6f77d4db3d5b1c9612) | 25 | 25 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 14 | 14 | 0 |
| [siyuan-note/siyuan](https://github.com/siyuan-note/siyuan/tree/b490d02338e40b2e3b48f92120b0db8f63d99c82) | 1278 | 1279 | 33 | 1 | 0 | 0 | 0 | 0 | 0 | 32 | 32 | 4 |
| [bluesky-social/social-app](https://github.com/bluesky-social/social-app/tree/e7fde459877f5c3c8406e9872682076a9f609279) | 320 | 320 | 48 | 0 | 0 | 0 | 0 | 0 | 0 | 48 | 48 | 1 |
| [zammad/zammad](https://github.com/zammad/zammad/tree/8ae20139786827880e03828351e6b1f1a40f83e8) | 111 | 111 | 47 | 0 | 0 | 0 | 0 | 0 | 0 | 47 | 47 | 0 |
| [pixelfed/pixelfed](https://github.com/pixelfed/pixelfed/tree/8cd05c5a756b85c8c60737194f41d7e26e015a7a) | 147 | 147 | 26 | 0 | 0 | 0 | 0 | 0 | 0 | 26 | 26 | 0 |
| [kanboard/kanboard](https://github.com/kanboard/kanboard/tree/1c102fffdf78de1bba8d5947c0d65d35baa0acf3) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [penpot/penpot](https://github.com/penpot/penpot/tree/b20d4130b1bfa93525568c3063ea284b36bceb7f) | 18 | 18 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 9 | 9 | 0 |
| Total | 1923 | 1924 | 182 | 1 | 0 | 0 | 0 | 0 | 0 | 181 | 181 | 5 |

Download additional-0.22.8.json.gz and run `node scripts/helpers60.mjs --fresh`. To regenerate use BUGSY_UNSEEN=61, BUGSY_FULL pointing to bugsy-unseen61 under BUGSY_PARENT and run `python scripts/full41.py`. Run `node scripts/run41.mjs` twice with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.7 and 0.22.8 and BUGSY_RUN baseline61 and candidate60b respectively. Finish with `node scripts/helpers60.mjs --fresh --capture`.
