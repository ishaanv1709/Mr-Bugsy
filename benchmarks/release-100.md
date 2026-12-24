# Mr Bugsy 1.0.0 field checks

[Results and proof data](release-100.json) include pinned commits, sampled functions, coverage, control counts and observed differences. The first four projects previously returned no findings. The remaining ten were new to this evaluation. Only their first pass is held out. The final run includes changes made after inspection. We matched Git commits and source digests across all runs.

| Project at tested commit | Files | 0.29.6 | First pass | Final static | Browser probes | Function inputs | Blocked functions | Rule disagreements |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [sissbruecker/linkding](https://github.com/sissbruecker/linkding/tree/33a9c58f57225a81d820ebd47bae653264fcbc59) | 339 | 0 | 0 | 1 | 55 | 15 | 0 | 0 |
| [miniflux/v2](https://github.com/miniflux/v2/tree/95c80627c8223e526bdfac4b00aea5a86f2342d4) | 636 | 0 | 0 | 0 | 576 | 14 | 0 | 0 |
| [solidtime-io/solidtime](https://github.com/solidtime-io/solidtime/tree/b4ee40a3c727c8a2da05e9f06ead62c4ac3aeeba) | 1502 | 0 | 0 | 0 | 31 | 17 | 0 | 1 |
| [jitsi/jitsi-meet](https://github.com/jitsi/jitsi-meet/tree/73e50274373c842a530db6bb2edb1f05d760b19e) | 2807 | 0 | 0 | 0 | 193 | 27 | 0 | 0 |
| [kimai/kimai](https://github.com/kimai/kimai/tree/404369fcb5d32d06639fa7e3b90aff6017b510db) | 2293 | 0 | 0 | 0 | 69 | 18 | 1 | 0 |
| [jellyfin/jellyfin-web](https://github.com/jellyfin/jellyfin-web/tree/447b302d1ca15a2d3a0d1bfca7ac97eda37ddd02) | 1071 | 10 | 10 | 10 | 869 | 27 | 0 | 0 |
| [django-helpdesk/django-helpdesk](https://github.com/django-helpdesk/django-helpdesk/tree/0e84d46997e3c006d871efde7eed821444546ac9) | 340 | 3 | 3 | 3 | 160 | 18 | 1 | 0 |
| [django-wiki/django-wiki](https://github.com/django-wiki/django-wiki/tree/a5b10b19beac77270893fa878f0085567395f7a7) | 306 | 2 | 2 | 2 | 30 | 0 | 0 | 0 |
| [beancount/fava](https://github.com/beancount/fava/tree/cb9c00cc1b2dfc62cefffdcd18511d056afd8ab4) | 465 | 0 | 0 | 0 | 73 | 9 | 2 | 0 |
| [freescout-help-desk/freescout](https://github.com/freescout-help-desk/freescout/tree/30dddf7de90a037b56297c5190c243c8e58ef512) | 1125 | 66 | 66 | 66 | 572 | 27 | 0 | 0 |
| [readthedocs/readthedocs.org](https://github.com/readthedocs/readthedocs.org/tree/188b5f3aa6d7b7029d25b211c35ecec47324bd0d) | 1132 | 0 | 0 | 0 | 0 | 7 | 0 | 0 |
| [projectsend/projectsend](https://github.com/projectsend/projectsend/tree/9f42dfb8353b153a2af5fefbff28d00b369eacc4) | 1447 | 0 | 0 | 0 | 741 | 23 | 0 | 0 |
| [cloudreve/cloudreve](https://github.com/cloudreve/cloudreve/tree/4ed77c12b03fc4bba6b42cc06b941e35166aa2ad) | 516 | 0 | 0 | 0 | 0 | 9 | 0 | 0 |
| [OrangeHRM/orangehrm](https://github.com/OrangeHRM/orangehrm/tree/230e9cfbe33c45a81e0186d5077709171cea2c7e) | 3922 | 0 | 0 | 0 | 0 | 15 | 0 | 1 |

The three source counts are leads. They include repeated signals such as 66 FreeScout catalog entries. The first pass returned 81 leads, the same total as 0.29.6. The final pass added one for Linkding. Seven projects produced no lead even after function checks. A zero says nothing about uncovered workflows. The file column counts eligible source files, with exclusions recorded in the JSON.

Each folder went through the stdio MCP release workflow, four completed core receipts, immediate follow-ups where requested and an approved browser run. Function results come from a separate run of the same snapshots. Chromium ran 3,369 probes on 762 reconstructed controls in 11 projects without loading application scripts. Containers ran 226 inputs through 30 extracted functions in 13 projects. Four functions needed additional dependencies or framework context in Kimai, django-helpdesk and Fava. All 14 had some isolated execution. We did not deploy entire applications.

## What a customer could see

1. **Linkding.** An independent Codex read surfaced this first. The updated engine linked the [filtered count](https://github.com/sissbruecker/linkding/blob/33a9c58f57225a81d820ebd47bae653264fcbc59/bookmarks/views/contexts.py#L220) to the [empty state](https://github.com/sissbruecker/linkding/blob/33a9c58f57225a81d820ebd47bae653264fcbc59/bookmarks/templates/bookmarks/empty_bookmarks.html#L9). Rendering the Django template with an empty library and with one saved bookmark filtered out by search produced “You have no bookmarks yet” in both cases. A temporary change showed “No matching bookmarks. Clear search.” for the second case. Clearing search still showed the saved item. The JSON records corrected flag, saved count, query and text.
2. **OrangeHRM.** The isolated [installer conversion](https://github.com/OrangeHRM/orangehrm/blob/230e9cfbe33c45a81e0186d5077709171cea2c7e/installer/Util/SystemCheck.php#L619) disagreed with PHP on bare bytes. A second PHP run with the caller and 128/256 MiB fixture limits showed that 1048576 became 1073741824 and passed, while 1M failed. Both designate 1 MiB. After correcting the multiplier in memory, both failed and 128M and 256M were unchanged. Rows show input, PHP byte value, installer value and outcome code (2 fail, 3 intermediate, 4 OK), before and after.
3. **Solidtime.** `toCents` returned 100 and 101 for 1.005 and 1.015. Decimal half-up would return 101 and 102. We did not establish that a caller accepts those precisions or requires this rule. No billing defect is claimed.

The corrections only affected temporary test copies. No upstream project was changed.

## Repeat the method

Check out a linked commit in a fresh directory and run the full folder prompt from [Quick start](https://mr-bugsy.vercel.app/docs/). Keep the revision from `review_saas_product`. For an approved isolated run, repeat the folder release call with `behavior_run` set to `{"approved":true,"revision":"<returned revision>","functions":true}`. Review the proposed images before allowing image preparation. Compare the receipts and skipped items. Save only expectations you have confirmed. A changed revision needs fresh approval.

For a deterministic regression check run `node scripts/behavior-benchmark.mjs` after installing dependencies. Ten paired positive and corrected fixtures generated ten matches, no false alarms, ten cleared results and ten reappearances when reverted. Precision and recall apply only to those labeled fixtures. There is no independently labeled inventory of all bugs in the public repositories.
