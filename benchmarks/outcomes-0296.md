# Mr Bugsy 0.29.6 review evidence

Three prior misses were used for development. Ten additional repositories were selected separately from the previous benchmark list. The first run used a frozen detector before inspecting the ten projects' source. The final pass filters noise seen in that run. It is a recheck of the same revisions, not a second blind trial.

Counts are observations, including hypotheses and grouped catalog differences. They are not counts of confirmed customer defects. The ten new projects went from 108 to 109 on the frozen pass and 92 after filtering. Zero means no matching observation.

| Pinned source | Files analyzed | Backend rules checked | 0.29.5 | Frozen | Final |
|---|---:|---|---:|---:|---:|
| [pocketbase/pocketbase](https://github.com/pocketbase/pocketbase/tree/7f2773ec234b62d0b80ca47c508397cb3d0da3ea) | 667 | go 252 | 0 | 1 | 1 |
| [illacloud/illa-builder](https://github.com/illacloud/illa-builder/tree/a468660903e2a17b1778ba97dd17a375181a72e0) | 2521 | none | 0 | 1 | 1 |
| [actualbudget/actual-server](https://github.com/actualbudget/actual-server/tree/7bd499c5be758c47958e351fa62faf91e0bc2b80) | 148 | none | 0 | 2 | 2 |
| [sissbruecker/linkding](https://github.com/sissbruecker/linkding/tree/33a9c58f57225a81d820ebd47bae653264fcbc59) | 339 | py 92 | 0 | 0 | 0 |
| [miniflux/v2](https://github.com/miniflux/v2/tree/95c80627c8223e526bdfac4b00aea5a86f2342d4) | 636 | go 353, py 1 | 3 | 3 | 0 |
| [karakeep-app/karakeep](https://github.com/karakeep-app/karakeep/tree/6af5adc90de95ee0456117eaf98009b8943cd140) | 2385 | none | 10 | 10 | 3 |
| [netbox-community/netbox](https://github.com/netbox-community/netbox/tree/d0ccb7fe26ce1ce9397ea8c2a02857287a751dd1) | 2119 | py 790 | 8 | 8 | 1 |
| [shlinkio/shlink](https://github.com/shlinkio/shlink/tree/010f4595f4eaaab8a0fa387edb812eea989b00da) | 743 | php 399 | 3 | 3 | 3 |
| [solidtime-io/solidtime](https://github.com/solidtime-io/solidtime/tree/b4ee40a3c727c8a2da05e9f06ead62c4ac3aeeba) | 1502 | php 480 | 0 | 0 | 0 |
| [go-shiori/shiori](https://github.com/go-shiori/shiori/tree/cc3fcc0d9c45a8620bad475c08a0aebc0831296c) | 375 | go 93 | 2 | 2 | 2 |
| [matomo-org/matomo](https://github.com/matomo-org/matomo/tree/d9520763eb1431ce9c62cf65edefba97747db925) | 9302 | php 2628 | 69 | 70 | 70 |
| [InvoiceShelf/InvoiceShelf](https://github.com/InvoiceShelf/InvoiceShelf/tree/59a418750d0869542a9ddc09d04d095de53a8257) | 2084 | php 995 | 13 | 13 | 13 |
| [jitsi/jitsi-meet](https://github.com/jitsi/jitsi-meet/tree/73e50274373c842a530db6bb2edb1f05d760b19e) | 2807 | none | 0 | 0 | 0 |

## What ran

Each local checkout used the release workflow over MCP stdio with the same source digest as the preceding version. All 26 routes were accounted for, four core receipts completed per review and 9 recommended follow-up calls completed. Generated tests are not executions. File counts exclude ignored directories and unsupported or oversized files. The release reader reported no truncated snapshots. Backend checks additionally exclude test and generated paths and skip large files. [Per-repository counts, locations, retests and replay outputs](outcomes-0296.json).

## Pinned function executions

Run `node scripts/outcome-replay.mjs <parent-of-three-clones>` with this repository's dependencies installed. The three sibling checkouts must be called pocketbase, illa-builder and actual-server and contain the commits above. Only the named code ranges are extracted. The fixture uses a controlled clipboard, timers, translation hooks and synthetic account data. Before and after refer to temporary in-memory edits. No upstream project was modified.

* [PocketBase](https://github.com/pocketbase/pocketbase/blob/7f2773ec234b62d0b80ca47c508397cb3d0da3ea/ui/src/base/copyButton.js#L31). With a rejected write the indicator read “Copied” immediately and after settlement. Waiting for an explicit success outcome left it blank after rejection and showed “Copied” after fulfillment.
* [ILLA Builder](https://github.com/illacloud/illa-builder/blob/a468660903e2a17b1778ba97dd17a375181a72e0/apps/builder/src/utils/eventHandlerHelper/utils/commonUtils.ts#L89). Both true and false returns produced “copied” before the clipboard attempt. Checking the return moved success after the attempt and suppressed it on false.
* [Actual Server balance](https://github.com/actualbudget/actual-server/blob/7bd499c5be758c47958e351fa62faf91e0bc2b80/src/app-simplefin/app-simplefin.js#L174). The same two-decimal amount supplied as 12.30 and 12.3 returned 1230 and 123. Padding the fraction for the USD example produced 1230 twice. This verifies format sensitivity. No evidence here establishes the live provider sends both forms.
* [Actual Server date](https://github.com/actualbudget/actual-server/blob/7bd499c5be758c47958e351fa62faf91e0bc2b80/src/app-simplefin/app-simplefin.js#L201). The serialized transaction had a date but no valueDate. Assigning the populated date yielded 2025-02-19. Confirm the intended business meaning before adopting that edit.
* [Matomo](https://github.com/matomo-org/matomo/blob/d9520763eb1431ce9c62cf65edefba97747db925/plugins/Goals/Recommendations/HomepageAnalyzer.php#L1694). PHP 8.3 ran the original discoveryScore method with weight zero. /a/0/b, /a/1/b and /a/b scored 3, 1 and 3. Filtering only empty strings produced 1, 1 and 3. Confirm whether zero should count as a path segment. Copy [the PHP replay](../scripts/outcome-php.mjs) to a scratch directory with @php-wasm/node and @php-wasm/universal both at 3.1.54. Run it with Node and the path of the pinned Matomo clone as its only argument.
* [NetBox](https://github.com/netbox-community/netbox/blob/d0ccb7fe26ce1ce9397ea8c2a02857287a751dd1/netbox/templates/dcim/device/inc/interface_table_controls.html#L5). Chromium rendered only lines 5 to 7 from the template. The accessibility snapshot exposed an unnamed button. Adding an aria-label produced a button named “Filter interfaces”. Full-page scripts could change that result.

## Data and path checks

* [Shiori](https://github.com/go-shiori/shiori/blob/cc3fcc0d9c45a8620bad475c08a0aebc0831296c/webapp/src/locales/it.json#L30). Parsing the Italian JSON returned “Titolo” for bookmarks.title and discarded “Segnalibri”.
* [InvoiceShelf](https://github.com/InvoiceShelf/InvoiceShelf/blob/59a418750d0869542a9ddc09d04d095de53a8257/resources/scripts/features/admin/components/settings/AdminAnnouncementModal.vue#L211). The settings modal references announcements.fields.title. A lookup returned “Title” in English and undefined in Korean. A language fallback could still render the text.
* [Karakeep](https://github.com/karakeep-app/karakeep/blob/6af5adc90de95ee0456117eaf98009b8943cd140/apps/mobile/lib/i18n/locales/en.json). Five English mobile keys, including sidebar.show and sidebar.hide, were absent in Arabic. No claim of a blank screen. The localhost reference in a seed tool is not a confirmed deployment issue.
* [Shlink](https://github.com/shlinkio/shlink/blob/010f4595f4eaaab8a0fa387edb812eea989b00da/README.md#L99). The linked CONTRIBUTING.md at the root and UPGRADE.md under docs/changelog-archive were absent on disk at this revision.

The remaining observations were not individually reproduced. Python and Go rules had regression fixtures but no new matches in these ten projects. The review did not run entire third-party apps, live provider operations or production traffic.
