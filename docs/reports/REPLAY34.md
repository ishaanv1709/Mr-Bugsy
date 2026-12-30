# Same ten projects • preview.10 to preview.11

Follow-up after investigating the zero-result project. New CommonJS and namespace support found additional assertion calls in Zulip. These are isolated function comparisons. The upstream harness and state changes outside each selected call were omitted. The initial blind result remains in HOLDOUT33.md.

10/10 returned an output, met or exceeded the prior completed count and retained all previous IDs. 1 increased, 9 tied, 0 decreased. 0 prior IDs disappeared and 0 changed outcome.

| Project | Files / eligible | Before | After | Unknown | Different now | Lost IDs | Changed |
|---|---:|---:|---:|---:|---:|---:|---:|
| [apache/superset](https://github.com/apache/superset/tree/063ffb18c5c912d0a00b395f6bd734b98b1146b2) | 600/4936 | 187 | 187 | 107 → 107 | 2 | 0 | 0 |
| [supabase/supabase](https://github.com/supabase/supabase/tree/35a26f3d3341efbf568946a9e70f968d27d99580) | 600/9434 | 413 | 413 | 68 → 68 | 4 | 0 | 0 |
| [growthbook/growthbook](https://github.com/growthbook/growthbook/tree/fd4de07dc32187f56c9d3666bcc79815b4a919a7) | 600/5191 | 584 | 584 | 145 → 145 | 0 | 0 | 0 |
| [backstage/backstage](https://github.com/backstage/backstage/tree/12e573f871b952a5b9253eec43d8cca4e15264cd) | 600/8569 | 130 | 130 | 19 → 19 | 0 | 0 | 0 |
| [langgenius/dify](https://github.com/langgenius/dify/tree/f8e44e219cda75f5bae9d8b97e84dd48efac2f50) | 600/9152 | 114 | 114 | 34 → 34 | 0 | 0 | 0 |
| [zulip/zulip](https://github.com/zulip/zulip/tree/dcf516d90cc40abc3d1e252524a999853943d78a) | 516/696 | 0 | 132 | 0 → 262 | 20 | 0 | 0 |
| [open-webui/open-webui](https://github.com/open-webui/open-webui/tree/8f8ff29b4c6e869049ccc915b2d73ab5ff3f03d4) | 217/217 | 2 | 2 | 0 → 0 | 0 | 0 | 0 |
| [flowiseai/flowise](https://github.com/flowiseai/flowise/tree/9291856d1ea4a4ceea9f8fef8ce14f4f6c81e8eb) | 600/1873 | 247 | 247 | 193 → 193 | 0 | 0 | 0 |
| [datahub-project/datahub](https://github.com/datahub-project/datahub/tree/3191eaa23cda89b95a9c11efaf7171e5e31d24c3) | 403/4782 | 3 | 3 | 1 → 1 | 0 | 0 | 0 |
| [bitwarden/clients](https://github.com/bitwarden/clients/tree/b10107cf332fc78f2cd91126d124881a11d36848) | 600/8043 | 115 | 115 | 1 → 1 | 0 | 0 | 0 |

Completed comparisons went from 1795 to 1927. 1901 agreed with the sampled expectations. 26 disagreed. 830 linked examples remain unknown. Unlinked tests are outside this denominator.

## Disagreements to reproduce

These are isolated calls. Missing setup, runtime differences or a mismatch in the project itself can produce a disagreement. Reproduce in the project environment before changing production behavior.

- apache/superset · isFilterKeyPublishHeld · [superset-frontend/src/dashboard/util/sharedFilterStateHold.test.ts:35](https://github.com/apache/superset/blob/063ffb18c5c912d0a00b395f6bd734b98b1146b2/superset-frontend/src/dashboard/util/sharedFilterStateHold.test.ts#L35) · also differed previously
- apache/superset · isProtectedFilterKey · [superset-frontend/src/dashboard/util/sharedFilterStateHold.test.ts:36](https://github.com/apache/superset/blob/063ffb18c5c912d0a00b395f6bd734b98b1146b2/superset-frontend/src/dashboard/util/sharedFilterStateHold.test.ts#L36) · also differed previously
- supabase/supabase · formatBillingAddress · [apps/studio/components/interfaces/Organization/BillingSettings/Subscription/PlanUpdatePayment.utils.test.ts:48](https://github.com/supabase/supabase/blob/35a26f3d3341efbf568946a9e70f968d27d99580/apps/studio/components/interfaces/Organization/BillingSettings/Subscription/PlanUpdatePayment.utils.test.ts#L48) · also differed previously
- supabase/supabase · formatBillingAddress · [apps/studio/components/interfaces/Organization/BillingSettings/Subscription/PlanUpdatePayment.utils.test.ts:59](https://github.com/supabase/supabase/blob/35a26f3d3341efbf568946a9e70f968d27d99580/apps/studio/components/interfaces/Organization/BillingSettings/Subscription/PlanUpdatePayment.utils.test.ts#L59) · also differed previously
- supabase/supabase · formatBillingAddress · [apps/studio/components/interfaces/Organization/BillingSettings/Subscription/PlanUpdatePayment.utils.test.ts:72](https://github.com/supabase/supabase/blob/35a26f3d3341efbf568946a9e70f968d27d99580/apps/studio/components/interfaces/Organization/BillingSettings/Subscription/PlanUpdatePayment.utils.test.ts#L72) · also differed previously
- supabase/supabase · datePickerValueToLogTimeRange · [apps/studio/components/interfaces/QuerySources/LogTimeRange.utils.test.ts:50](https://github.com/supabase/supabase/blob/35a26f3d3341efbf568946a9e70f968d27d99580/apps/studio/components/interfaces/QuerySources/LogTimeRange.utils.test.ts#L50) · also differed previously
- zulip/zulip · is_browser_timezone_same_as · [web/tests/timerender.test.cjs:680](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/timerender.test.cjs#L680) · new disagreement
- zulip/zulip · stream_name · [web/tests/compose_actions.test.cjs:243](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_actions.test.cjs#L243) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:329](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L329) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:330](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L330) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:351](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L351) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:362](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L362) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:374](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L374) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:392](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L392) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:411](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L411) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:427](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L427) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:432](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L432) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:452](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L452) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:478](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L478) · new disagreement
- zulip/zulip · reverse_linkify_text · [web/tests/compose_ui.test.cjs:482](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/compose_ui.test.cjs#L482) · new disagreement
- zulip/zulip · pm_lookup_key · [web/tests/people.test.cjs:529](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/people.test.cjs#L529) · new disagreement
- zulip/zulip · pm_lookup_key · [web/tests/people.test.cjs:530](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/people.test.cjs#L530) · new disagreement
- zulip/zulip · reify_message_id_if_available · [web/tests/recent_view.test.cjs:1510](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/recent_view.test.cjs#L1510) · new disagreement
- zulip/zulip · get_count · [web/tests/starred_messages.test.cjs:27](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/starred_messages.test.cjs#L27) · new disagreement
- zulip/zulip · get_count · [web/tests/starred_messages.test.cjs:41](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/starred_messages.test.cjs#L41) · new disagreement
- zulip/zulip · searching · [web/tests/user_search.test.cjs:333](https://github.com/zulip/zulip/blob/dcf516d90cc40abc3d1e252524a999853943d78a/web/tests/user_search.test.cjs#L333) · new disagreement

## Unresolved examples

- 671 · unsupported runtime or exception
- 150 · browser fixture required
- 6 · requires dependencies or host features
- 3 · guest failure

## Scope and reproduction

Commit 461fb69 froze the ten revisions before collection. Each pair shared identical sampled files. The driver used the packaged code locally with a shared dependency tree, alternating order by project. It called the packaged replay engine directly. No full app or upstream test suite was installed. Browser journeys, catalog vectors, generated cases, and security checks were excluded. This is a functional regression study. Equal counts alone cannot establish broader usefulness.

Use a fresh temporary directory for BUGSY_SAMPLES. Set BUGSY_PREVIOUS and BUGSY_CURRENT to the extracted package roots for preview.9 and preview.10. Install dependencies. Run python scripts/final28-sample.py --holdout, node scripts/holdout33.mjs, then node scripts/holdout33-report.mjs. The driver caches completed comparisons in BUGSY_SAMPLES. The report script can check the committed receipts alone.

## Replaying the follow-up

Start with the original receipts and sample cache. Set BUGSY_CURRENT to the extracted preview.11 folder and use preview.9 for BUGSY_PREVIOUS. Run node scripts/holdout33.mjs --followup and node scripts/holdout33-report.mjs --followup. This reuses the preview.10 receipt for each identical input.

The twelve reverse_linkify_text disagreements share a test block that updates linkifier rules before checking the output. The runner did not apply that configuration. Verify the entire block in its native harness before drawing a conclusion.
