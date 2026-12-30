# Mr Bugsy 0.22.3 · Interface examples

This revisits the ten projects previously measured in 0.22.2. They informed this change. Both packages used identical source indexes. Only comparisons against project-authored assertions contribute to Before and Now. Generated examples are separate and can repeat across different copies of a helper. A question is an observed difference from a proposed rule, not a confirmed product defect.

| Project | Before | Now | Gained | Lost | Changed | Unknown | Generated UI examples | Helper sites | Questions |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [getlago/lago-front](https://github.com/getlago/lago-front/tree/fd003b7e986f758873a1f72ad27707ed89058099) | 681 | 681 | 0 | 0 | 0 | 87 | 0 | 0 | 0 |
| [kanbn/kan](https://github.com/kanbn/kan/tree/e6c23e74b20bda73ca37e6f4f9cb7df40f75bb00) | 33 | 33 | 0 | 0 | 0 | 11 | 0 | 0 | 0 |
| [giscus/giscus](https://github.com/giscus/giscus/tree/3d6430237108ca4ee3eb6a1a20595201c09c72d5) | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 1 | 0 |
| [silverbulletmd/silverbullet](https://github.com/silverbulletmd/silverbullet/tree/005e079cd98f218f3c32fad41ce4f58a2d1668c5) | 1084 | 1084 | 0 | 0 | 0 | 108 | 4 | 1 | 0 |
| [hackmdio/codimd](https://github.com/hackmdio/codimd/tree/b1188a5648a23d970b9ad58612376e6602431f6f) | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 1 | 1 |
| [azimuttapp/azimutt](https://github.com/azimuttapp/azimutt/tree/3f79c2971a8a3be62ccf6003eb17a7ded7640897) | 478 | 478 | 0 | 0 | 0 | 259 | 4 | 1 | 0 |
| [frappe/helpdesk](https://github.com/frappe/helpdesk/tree/78aff543c417202239580b058826e0c1ace91afe) | 0 | 25 | 25 | 0 | 0 | 0 | 0 | 0 | 0 |
| [getodk/central-frontend](https://github.com/getodk/central-frontend/tree/792921613ec6000e2b350fd8ba85b7c7f9e31fe1) | 12 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [getmaxun/maxun](https://github.com/getmaxun/maxun/tree/ccadb6f243bd315cceb5d527ff2cc1ecb2b8e0c3) | 0 | 0 | 0 | 0 | 0 | 0 | 6 | 1 | 0 |
| [Peppermint-Lab/peppermint](https://github.com/Peppermint-Lab/peppermint/tree/ba6e2179f9409db76abeb9a3007a262160e24628) | 0 | 0 | 0 | 0 | 0 | 0 | 52 | 13 | 0 |
| Total | 2288 | 2313 | 25 | 0 | 0 | 465 | 75 | 18 | 1 |

## List order

Indices refer to the original positions of the input records. A negative position means that a returned record did not match any original record. Verify caller expectations before changing sorting or storage.

| Project | Helper | Input IDs | Returned positions |
|---|---|---|---|
| hackmdio/codimd | parseHistoryToArray | [] | [] |
| hackmdio/codimd | parseHistoryToArray | ["a"] | [0] |
| hackmdio/codimd | parseHistoryToArray | ["b","a"] | [0,1] |
| hackmdio/codimd | parseHistoryToArray | ["10","2"] | [1,0] |

## Recompute

Download interface-0.22.3.json.gz into the repository root and run `node scripts/interface50.mjs`. To rerun the isolated comparisons, set BUGSY_UNSEEN to 49 and BUGSY_FULL to a new directory. Run `python scripts/full41.py`, then `node scripts/run41.mjs` once per package using BUGSY_PACKAGE for its installation directory, BUGSY_VERSION 0.22.2 then 0.22.3, BUGSY_RUN candidate49 then candidate50 and BUGSY_PRODUCT=1. Finally run `node scripts/interface50.mjs --capture`. No application servers or production checks are involved.
