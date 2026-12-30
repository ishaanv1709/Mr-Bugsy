# Mr Bugsy 0.22.2 · Ten additional projects

These projects were selected after packaging the candidate. Both versions processed identical pinned source indexes, with no changes between runs. This measures only project-authored examples in isolated JavaScript and TypeScript helpers. It excludes generated examples and static checks. Verify differences in the native environment.

| Pinned project | Before | Now | Eligible | Added | Lost | Changed | Different now | Unknown |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [getlago/lago-front](https://github.com/getlago/lago-front/tree/fd003b7e986f758873a1f72ad27707ed89058099) | 681 | 681 | 768 | 0 | 0 | 0 | 1 | 87 |
| [kanbn/kan](https://github.com/kanbn/kan/tree/e6c23e74b20bda73ca37e6f4f9cb7df40f75bb00) | 33 | 33 | 44 | 0 | 0 | 0 | 1 | 11 |
| [giscus/giscus](https://github.com/giscus/giscus/tree/3d6430237108ca4ee3eb6a1a20595201c09c72d5) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [silverbulletmd/silverbullet](https://github.com/silverbulletmd/silverbullet/tree/005e079cd98f218f3c32fad41ce4f58a2d1668c5) | 1035 | 1084 | 1192 | 49 | 0 | 0 | 3 | 108 |
| [hackmdio/codimd](https://github.com/hackmdio/codimd/tree/b1188a5648a23d970b9ad58612376e6602431f6f) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [azimuttapp/azimutt](https://github.com/azimuttapp/azimutt/tree/3f79c2971a8a3be62ccf6003eb17a7ded7640897) | 478 | 478 | 737 | 0 | 0 | 0 | 0 | 259 |
| [frappe/helpdesk](https://github.com/frappe/helpdesk/tree/78aff543c417202239580b058826e0c1ace91afe) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [getodk/central-frontend](https://github.com/getodk/central-frontend/tree/792921613ec6000e2b350fd8ba85b7c7f9e31fe1) | 12 | 12 | 12 | 0 | 0 | 0 | 0 | 0 |
| [getmaxun/maxun](https://github.com/getmaxun/maxun/tree/ccadb6f243bd315cceb5d527ff2cc1ecb2b8e0c3) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [Peppermint-Lab/peppermint](https://github.com/Peppermint-Lab/peppermint/tree/ba6e2179f9409db76abeb9a3007a262160e24628) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Total | 2239 | 2288 | 2753 | 49 | 0 | 0 | 5 | 465 |

Projects with no eligible examples have no demonstrated coverage. A tie at zero is not a successful measurement.

Download fresh-0.22.2.json.gz into the repository root and run `node scripts/results48.mjs --fresh`. To rebuild the source indexes set BUGSY_UNSEEN to 49, BUGSY_FULL to an empty folder and run `python scripts/full41.py`. Use `node scripts/run41.mjs` with BUGSY_PACKAGE pointing to each installation, BUGSY_VERSION set to 0.22.1 then 0.22.2 and BUGSY_RUN set to baseline49 then candidate49.
