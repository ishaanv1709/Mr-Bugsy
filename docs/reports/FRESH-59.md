# Mr Bugsy 0.22.7 / Ten additional projects

Both packages processed identical JS/TS indexes. Ten additional projects were selected after packaging. These include a reference app and projects with different test frameworks. Results apply to this group only. Only isolated comparisons with project assertions count. Generated examples, disabled tests, and static observations do not count. No production or security conclusions follow.

Completed comparisons in 7 of 10 projects. 3 have zero executable evidence. Newly linked tests can increase both completed and unknown counts.

Recovered means an earlier unknown ID now completed. New completed means a newly linked ID ran. Lost and Changed track previously completed IDs. Excluded counts old IDs removed inside disabled or inverted test blocks. Other removals are separate. Still unknown follows the original unknown IDs. Unknown now includes newly linked cases. Zero completed gives no demonstrated coverage.

| Project | Before | Now | Old unknown | Recovered | New completed | Lost | Changed | Excluded | Other removals | Still unknown | Unknown now | Different now |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [nextcloud/news](https://github.com/nextcloud/news/tree/fb7d836326d5fcad23254b8738f46c4572e638f8) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [suitenumerique/messages](https://github.com/suitenumerique/messages/tree/1635d7b1547058667c9fe9852f0fd7ff7fd0a8ff) | 110 | 110 | 19 | 0 | 0 | 0 | 0 | 0 | 0 | 19 | 19 | 0 |
| [usememos/memos](https://github.com/usememos/memos/tree/54cd4cbc8d91bee99e6b380dc3268e72c32f18ed) | 191 | 191 | 91 | 0 | 0 | 0 | 7 | 0 | 0 | 91 | 91 | 1 |
| [khoj-ai/khoj](https://github.com/khoj-ai/khoj/tree/df727c9994dabfe12139b5bbcb55bf05280306e9) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| [openfoodfacts/openfoodfacts-explorer](https://github.com/openfoodfacts/openfoodfacts-explorer/tree/c4a38442ebc750ffbdbffeda4e80f035c8f4e711) | 119 | 119 | 23 | 0 | 0 | 0 | 10 | 0 | 0 | 23 | 23 | 0 |
| [johannesjo/super-productivity](https://github.com/johannesjo/super-productivity/tree/35b62e34dd45a8dfd5f5ef1e33c95d423989934c) | 1738 | 1738 | 327 | 0 | 0 | 0 | 0 | 0 | 0 | 327 | 327 | 9 |
| [getredash/redash](https://github.com/getredash/redash/tree/4b6a2fad4c304960cc3a3c97d38184a86f6335fc) | 1 | 1 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 10 | 0 |
| [frappe/raven](https://github.com/frappe/raven/tree/169ea2223c3cf595b5c4a2663121af996a6b1fdf) | 254 | 254 | 47 | 0 | 0 | 0 | 0 | 0 | 0 | 47 | 47 | 1 |
| [nextcloud/spreed](https://github.com/nextcloud/spreed/tree/1371bb611575508ea199595ddb89bc17bf68141a) | 61 | 61 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 4 | 0 |
| [cypress-io/cypress-realworld-app](https://github.com/cypress-io/cypress-realworld-app/tree/0729f68ac220f7cda4ad09c5693dba11d7c532c6) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Total | 2474 | 2474 | 521 | 0 | 0 | 0 | 17 | 0 | 0 | 521 | 521 | 11 |

Download additional-0.22.7.json.gz and run `node scripts/context58.mjs --fresh`. To regenerate use BUGSY_UNSEEN=59, BUGSY_FULL pointing to bugsy-unseen59 under BUGSY_PARENT and run `python scripts/full41.py`. Run `node scripts/run41.mjs` twice with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.6 and 0.22.7 and BUGSY_RUN baseline59 and candidate59 respectively. Finish with `node scripts/context58.mjs --fresh --capture`.

## usememos/memos changed outcomes

- [web/tests/i18n-locale-search.test.ts:25](https://github.com/usememos/memos/blob/54cd4cbc8d91bee99e6b380dc3268e72c32f18ed/web/tests/i18n-locale-search.test.ts#L25) different to consistent
- [web/tests/i18n-locale-search.test.ts:26](https://github.com/usememos/memos/blob/54cd4cbc8d91bee99e6b380dc3268e72c32f18ed/web/tests/i18n-locale-search.test.ts#L26) different to consistent
- [web/tests/i18n-locale-search.test.ts:31](https://github.com/usememos/memos/blob/54cd4cbc8d91bee99e6b380dc3268e72c32f18ed/web/tests/i18n-locale-search.test.ts#L31) different to consistent
- [web/tests/i18n-locale-search.test.ts:32](https://github.com/usememos/memos/blob/54cd4cbc8d91bee99e6b380dc3268e72c32f18ed/web/tests/i18n-locale-search.test.ts#L32) different to consistent
- [web/tests/i18n-locale-search.test.ts:33](https://github.com/usememos/memos/blob/54cd4cbc8d91bee99e6b380dc3268e72c32f18ed/web/tests/i18n-locale-search.test.ts#L33) different to consistent
- [web/tests/i18n-locale-search.test.ts:39](https://github.com/usememos/memos/blob/54cd4cbc8d91bee99e6b380dc3268e72c32f18ed/web/tests/i18n-locale-search.test.ts#L39) different to consistent
- [web/tests/i18n-locale-search.test.ts:55](https://github.com/usememos/memos/blob/54cd4cbc8d91bee99e6b380dc3268e72c32f18ed/web/tests/i18n-locale-search.test.ts#L55) different to consistent

## openfoodfacts/openfoodfacts-explorer changed outcomes

- [src/lib/languages.test.ts:41](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L41) different to consistent
- [src/lib/languages.test.ts:42](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L42) different to consistent
- [src/lib/languages.test.ts:43](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L43) different to consistent
- [src/lib/languages.test.ts:47](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L47) different to consistent
- [src/lib/languages.test.ts:62](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L62) different to consistent
- [src/lib/languages.test.ts:63](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L63) different to consistent
- [src/lib/languages.test.ts:64](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L64) different to consistent
- [src/lib/languages.test.ts:65](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L65) different to consistent
- [src/lib/languages.test.ts:66](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L66) different to consistent
- [src/lib/languages.test.ts:67](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts#L67) different to consistent

## Test conditions

The original language-label tests mock Intl.DisplayNames. Replay uses Node locale data. These matching outputs do not establish equivalence with the original test harness.

[Original test fixture](https://github.com/openfoodfacts/openfoodfacts-explorer/blob/c4a38442ebc750ffbdbffeda4e80f035c8f4e711/src/lib/languages.test.ts)
