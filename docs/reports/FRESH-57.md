# Mr Bugsy 0.22.6 / Ten additional projects

Both packages processed identical JS/TS indexes. Five Nextcloud and five Frappe projects were selected after initial packaging. The corrected release was rerun after a compatibility fix for the development set. Shared tooling limits generalization. Only isolated comparisons with project assertions count. Generated examples, disabled tests, and static observations do not count. No production or security conclusions follow.

Completed comparisons in 5 of 10 projects. 5 have zero executable evidence. Newly linked tests can increase both completed and unknown counts.

Recovered means an earlier unknown ID now completed. New completed means a newly linked ID ran. Lost and Changed track previously completed IDs. Excluded counts old IDs removed inside disabled or inverted test blocks. Other removals are separate. Still unknown follows the original unknown IDs. Unknown now includes newly linked cases. Zero completed gives no demonstrated coverage.

| Project | Before | Now | Old unknown | Recovered | New completed | Lost | Changed | Excluded | Other removals | Still unknown | Unknown now | Different now |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [nextcloud/contacts](https://github.com/nextcloud/contacts/tree/2721deeb0226a1e263424e5d029b239691f7046f) | 3 | 3 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/polls](https://github.com/nextcloud/polls/tree/470c09e1a196b972065e87dd7fb68ede42e814e3) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/maps](https://github.com/nextcloud/maps/tree/052a4c8403e9726e53d598daac125699bdbf18a0) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [nextcloud/text](https://github.com/nextcloud/text/tree/edede68b1021a5007f3b3f5f18f1bbc0cafdedf5) | 5 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 0 |
| [nextcloud/photos](https://github.com/nextcloud/photos/tree/f5dbf70ef95d7937a0c1575d5d7e15248db39906) | 59 | 59 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 12 | 3 |
| [frappe/builder](https://github.com/frappe/builder/tree/052346521a513ace147a6f71511408c403611702) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/insights](https://github.com/frappe/insights/tree/a5580d641be6c691548f8bc14e8e6cc04bcc244a) | 94 | 94 | 96 | 0 | 0 | 0 | 0 | 0 | 0 | 96 | 96 | 0 |
| [frappe/hrms](https://github.com/frappe/hrms/tree/d6a884eb24ab4e61c32ee6b7d97249943cf9c314) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/gameplan](https://github.com/frappe/gameplan/tree/c973637657dae4c7c0aeee19ba33b0e02f8254bf) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [frappe/wiki](https://github.com/frappe/wiki/tree/1c78bfb888ee846e832823f5d97b3e65c212bd7d) | 76 | 76 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 6 | 6 | 0 |
| Total | 237 | 237 | 118 | 0 | 0 | 0 | 0 | 0 | 0 | 118 | 118 | 3 |

Download additional-0.22.6.json.gz and run `node scripts/aliases56.mjs --fresh`. To regenerate use BUGSY_UNSEEN=57, BUGSY_FULL pointing to bugsy-unseen57 under BUGSY_PARENT and run `python scripts/full41.py`. Run `node scripts/run41.mjs` twice with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.5 and 0.22.6 and BUGSY_RUN baseline57 and candidate57b respectively. Finish with `node scripts/aliases56.mjs --fresh --capture`.

## Country labels

All three country-name expectations agree with the equivalent Intl.DisplayNames operation in Node. Check locale support in the isolated runner before editing the app.

[Source expectations](https://github.com/nextcloud/photos/blob/f5dbf70ef95d7937a0c1575d5d7e15248db39906/src/utils/placeCountry.spec.ts#L30) use France, Allemagne and Italy. This independent comparison checks the formatting operation only. It does not run the full application.
