# Mr Bugsy 0.22.3 · Additional pinned projects

These ten projects were selected after the candidate was packaged. This mixed sample includes applications and libraries. No tuning was performed on the sample. Both packages used identical source indexes. Only comparisons against project-authored assertions contribute to Before and Now. Generated examples are separate and can repeat across different copies of a helper. A question is an observed difference from a proposed rule, not a confirmed product defect.

| Project | Before | Now | Gained | Lost | Changed | Unknown | Generated UI examples | Helper sites | Questions |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [leantime/leantime](https://github.com/leantime/leantime/tree/e999add417387a9aec079681008a8cf7d4694079) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [coollabsio/coolify](https://github.com/coollabsio/coolify/tree/a4b47a917ecbcfab0e0a620e594e9bbc85a606c6) | 60 | 86 | 26 | 0 | 0 | 0 | 0 | 0 | 0 |
| [slidevjs/slidev](https://github.com/slidevjs/slidev/tree/d6246eaf5087668cffa4756c9efa723a64fe4e96) | 222 | 222 | 0 | 0 | 0 | 99 | 0 | 0 | 0 |
| [revoltchat/frontend](https://github.com/revoltchat/frontend/tree/8f400ba501310da07490645d85a2e4bc6fede89a) | 29 | 29 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [openpanel-dev/openpanel](https://github.com/openpanel-dev/openpanel/tree/ffd8557b62db99d37bdca4b5b69532b293458559) | 276 | 276 | 0 | 0 | 0 | 155 | 4 | 1 | 0 |
| [marmelab/react-admin](https://github.com/marmelab/react-admin/tree/8ffe498fd915ed7064f5eb89d84f9bbc1c59752f) | 109 | 109 | 0 | 0 | 0 | 50 | 0 | 0 | 0 |
| [tinacms/tinacms](https://github.com/tinacms/tinacms/tree/66b3d4109244d87b3d422e7b237d3f9a7b7e2705) | 633 | 633 | 0 | 0 | 0 | 30 | 20 | 5 | 0 |
| [formkit/formkit](https://github.com/formkit/formkit/tree/922642ee49989216c281e5cc8442ce01dc5986a0) | 146 | 146 | 0 | 0 | 0 | 5 | 0 | 0 | 0 |
| [readmeio/rdme](https://github.com/readmeio/rdme/tree/81a44126de278ba43239464f3912caf4b1541168) | 51 | 51 | 0 | 0 | 0 | 21 | 0 | 0 | 0 |
| [openstreetmap/openstreetmap-website](https://github.com/openstreetmap/openstreetmap-website/tree/0f3f838dc66e3a91899a37b4905b2311d0a55c94) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Total | 1526 | 1552 | 26 | 0 | 0 | 360 | 24 | 6 | 0 |

## Recompute

Download fresh-0.22.3.json.gz into the repository root and run `node scripts/interface50.mjs --fresh`. To rerun the isolated comparisons, set BUGSY_UNSEEN to 51 and BUGSY_FULL to a new directory. Run `python scripts/full41.py`, then `node scripts/run41.mjs` once per package using BUGSY_PACKAGE for its installation directory, BUGSY_VERSION 0.22.2 then 0.22.3, BUGSY_RUN baseline51 then candidate51 and BUGSY_PRODUCT=1. Finally run `node scripts/interface50.mjs --fresh --capture`. No application servers or production checks are involved.
