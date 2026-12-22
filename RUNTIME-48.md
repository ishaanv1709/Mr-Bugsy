# Mr Bugsy 0.22.2 · Previously unseen projects revisited

These projects informed the changes in this release. This is a development cohort. Only executed project assertions in isolated JS/TS helpers count. Generated checks and static observations are excluded. A different result still needs native reproduction.

| Pinned project | Before | Now | Eligible | Added | Lost | Changed | Different now | Unknown |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wekan/wekan](https://github.com/wekan/wekan/tree/50060735a631403ada4963457001c5760495def4) | 1440 | 1440 | 1568 | 0 | 0 | 0 | 0 | 128 |
| [evidence-dev/evidence](https://github.com/evidence-dev/evidence/tree/ce622f3466ba9ea436f5e3686f89e7c062998e3c) | 1243 | 1561 | 1667 | 318 | 0 | 0 | 2 | 106 |
| [opencollective/opencollective-frontend](https://github.com/opencollective/opencollective-frontend/tree/25ba0c9cf469236da7a360f08ad95536717dcdcc) | 326 | 326 | 365 | 0 | 0 | 0 | 0 | 39 |
| [chartbrew/chartbrew](https://github.com/chartbrew/chartbrew/tree/c950701f640da018972026859f3136cc8de23b8b) | 276 | 276 | 564 | 0 | 0 | 0 | 3 | 288 |
| [shlinkio/shlink-web-client](https://github.com/shlinkio/shlink-web-client/tree/f3aa3c761997b62f97451fda8234b51ff956dbc8) | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| [decaporg/decap-cms](https://github.com/decaporg/decap-cms/tree/0951b4e1a4b22d4387baedc84611a377efcfceee) | 137 | 137 | 170 | 0 | 0 | 0 | 1 | 33 |
| [apache/answer](https://github.com/apache/answer/tree/dc6589fbe1517b69c7624faa92dfa13555aaee41) | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| [webstudio-is/webstudio](https://github.com/webstudio-is/webstudio/tree/1826be0193e96225e8c36cfcd3cba1d556573118) | 1030 | 1389 | 2307 | 359 | 0 | 0 | 2 | 918 |
| [keplergl/kepler.gl](https://github.com/keplergl/kepler.gl/tree/6d8e2177c3265226e21c3f6f193d4334c4a97ac8) | 352 | 352 | 389 | 0 | 0 | 0 | 3 | 37 |
| [formio/formio.js](https://github.com/formio/formio.js/tree/90732a2192f3cd909574b4bf5292a1bbaa3a0717) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Total | 4806 | 5483 | 7032 | 677 | 0 | 0 | 11 | 1549 |

Evidence includes two imported JSON translation files from the same revision in addition to the original 1,346 files. All comparison IDs must be identical in both runs. A project with zero eligible examples has no demonstrated coverage.

To recompute, download paired-0.22.2.json.gz from the GitHub release into the repository root and run `node scripts/results48.mjs`. To include imported dictionaries for Evidence, set BUGSY_FULL to the normalized holdout47 index folder and run `python scripts/assets48.py 1` before replaying the augmented index in assets48.
