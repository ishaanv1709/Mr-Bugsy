# Mr Bugsy executable coverage

14 of 14 pinned samples returned a comparison through the MCP server. 594 comparisons before and 630 now. 614 agreed, 16 disagreed, 320 were unavailable. A difference is a reason to review the expectation and implementation.

Only returned results from isolated project code count here. Static checks, modeled behavior and reconstructed browser fields contribute zero. The original 60-control suite is separate. Two projects have a candidate for that suite. The Commerce line calculation ran three price vectors without proving price origin. The Remix job dependency model contributes zero executions.

| Project | Compared before | Compared now | Differences | Unknown | Executed behavior |
|---|---:|---:|---:|---:|---|
| [vercel/commerce](https://github.com/vercel/commerce/tree/f7521d57d29f0eb3d23c1399cf9bb299d61fcd21) | 4 | 6 | 2 | 0 | decimal example (default), price-integrity arithmetic (default) |
| [vercel/nextjs-subscription-payments](https://github.com/vercel/nextjs-subscription-payments/tree/bdd0813206e47e6b218d42f15a7976c8a0d3c3eb) | 6 | 6 | 2 | 0 | email compatibility (default) |
| [vercel/platforms](https://github.com/vercel/platforms/tree/ec12e65709c8263dd3462c4d33261851b8a3157d) | 0 | 4 | 1 | 0 | icon-input (isValidIcon) |
| [sindresorhus/pretty-ms](https://github.com/sindresorhus/pretty-ms/tree/a0410bb189906b25000fc118ce06ba84c07971c6) | 395 | 395 | 0 | 0 | assertion (default), documentation (default) |
| [sindresorhus/pretty-bytes](https://github.com/sindresorhus/pretty-bytes/tree/a35ed21bb4169c0bf40942ffa2987a06b8cd2854) | 116 | 116 | 0 | 94 | assertion (default), documentation (default) |
| [you-dont-need/You-Dont-Need-Lodash-Underscore](https://github.com/you-dont-need/You-Dont-Need-Lodash-Underscore/tree/c1e3335b09dd16513873e7bee7dd43063bd64b28) | 0 | 3 | 0 | 0 | assignment-target (getAssignmentLeftHandSide) |
| [vercel/nextjs-postgres-auth-starter](https://github.com/vercel/nextjs-postgres-auth-starter/tree/fde8ecf1da9337223081f70cf88b420060039d6e) | 0 | 2 | 0 | 0 | form-prop-forwarding (Form) |
| [nextjs/saas-starter](https://github.com/nextjs/saas-starter/tree/6e33e58b1e553a41fe22e6b941a7229a002de361) | 0 | 6 | 3 | 0 | relative-time-copy (getRelativeTime) |
| [supabase-community/nextjs-openai-doc-search](https://github.com/supabase-community/nextjs-openai-doc-search/tree/50d6bb71706b50a83c2a52dc4a7d3e426ac34adf) | 0 | 5 | 3 | 0 | metadata-literals (getObjectFromExpression) |
| [calcom/cal.diy](https://github.com/calcom/cal.diy/tree/ae027bb70e694e2d2c44569f398d6cbcee0389b1) | 0 | 5 | 3 | 0 | string-property-guard (hasStringProp) |
| [remix-run/indie-stack](https://github.com/remix-run/indie-stack/tree/56abb93bf81f635b574d9ca23eed05602699458a) | 11 | 11 | 2 | 0 | assertion (validateEmail), email compatibility (default) |
| [sindresorhus/slugify](https://github.com/sindresorhus/slugify/tree/99b35c2b0d6ccfad2b96ba9ce6997c6365b9a4b7) | 0 | 5 | 0 | 226 | numeric-suffix (removeCounterSuffix) |
| [lukeed/clsx](https://github.com/lukeed/clsx/tree/925494cf31bcd97d3337aacd34e659e80cae7fe2) | 62 | 62 | 0 | 0 | assertion (default) |
| [ai/nanoid](https://github.com/ai/nanoid/tree/194748e3074ecf4252bde95afabf28141b83aade) | 0 | 4 | 0 | 0 | custom-alphabet-length (customAlphabet) |

## What changed

The runner recognizes declaration shapes, extracts function bodies and calls them with generated examples in isolated QuickJS contexts. JSX checks execute the component with a minimal element factory. Time checks supply a fixed clock. The identifier factory uses a single-character alphabet to test output length. Locale and unresolved third-party imports stay unknown. All fourteen projects informed development. This is a regression benchmark on selected functions, with no guarantee of generalization, customer impact or production safety. Cal.com covers only 250 of 6,667 eligible files and the exercised helper belongs to a data fixture.

## Disagreements

### vercel/commerce

* [components/cart/cart-context.tsx:35](https://github.com/vercel/commerce/blob/f7521d57d29f0eb3d23c1399cf9bb299d61fcd21/components/cart/cart-context.tsx#L35) · [3,"0.10"] returned "0.30000000000000004" with expected "0.3"
* [components/cart/cart-context.tsx:35](https://github.com/vercel/commerce/blob/f7521d57d29f0eb3d23c1399cf9bb299d61fcd21/components/cart/cart-context.tsx#L35) · [3,"0.29"] returned "0.8699999999999999" with expected "0.87"

Use integer minor units and verify actual displayed and stored totals.

### vercel/nextjs-subscription-payments

* [utils/auth-helpers/server.ts:9](https://github.com/vercel/nextjs-subscription-payments/blob/bdd0813206e47e6b218d42f15a7976c8a0d3c3eb/utils/auth-helpers/server.ts#L9) · ["sam+orders@example.com"] returned false with expected true
* [utils/auth-helpers/server.ts:9](https://github.com/vercel/nextjs-subscription-payments/blob/bdd0813206e47e6b218d42f15a7976c8a0d3c3eb/utils/auth-helpers/server.ts#L9) · ["sam@example.technology"] returned false with expected true

Align browser and server syntax expectations with the intended account policy.

### vercel/platforms

* [lib/subdomains.ts:3](https://github.com/vercel/platforms/blob/ec12e65709c8263dd3462c4d33261851b8a3157d/lib/subdomains.ts#L3) · ["text"] returned true with expected false

Confirm whether plain text is allowed in the emoji field. If emoji is required, align its validation and help text.

### nextjs/saas-starter

* [app/(dashboard)/dashboard/activity/page.tsx:30](https://github.com/nextjs/saas-starter/blob/6e33e58b1e553a41fe22e6b941a7229a002de361/app/(dashboard)/dashboard/activity/page.tsx#L30) · [60] returned "1 minutes ago" with expected "1 minute ago"
* [app/(dashboard)/dashboard/activity/page.tsx:30](https://github.com/nextjs/saas-starter/blob/6e33e58b1e553a41fe22e6b941a7229a002de361/app/(dashboard)/dashboard/activity/page.tsx#L30) · [3600] returned "1 hours ago" with expected "1 hour ago"
* [app/(dashboard)/dashboard/activity/page.tsx:30](https://github.com/nextjs/saas-starter/blob/6e33e58b1e553a41fe22e6b941a7229a002de361/app/(dashboard)/dashboard/activity/page.tsx#L30) · [86400] returned "1 days ago" with expected "1 day ago"

Use singular units for one minute, hour and day. Confirm the copy at each boundary.

### supabase-community/nextjs-openai-doc-search

* [lib/generate-embeddings.ts:29](https://github.com/supabase-community/nextjs-openai-doc-search/blob/50d6bb71706b50a83c2a52dc4a7d3e426ac34adf/lib/generate-embeddings.ts#L29) · [{"type":"ObjectExpression","properties":[{"type":"Property","key":{"type":"Identifier","name":"sample"},"value":{"type":"Literal","value":0}}]}] returned {} with expected {"sample":0}
* [lib/generate-embeddings.ts:29](https://github.com/supabase-community/nextjs-openai-doc-search/blob/50d6bb71706b50a83c2a52dc4a7d3e426ac34adf/lib/generate-embeddings.ts#L29) · [{"type":"ObjectExpression","properties":[{"type":"Property","key":{"type":"Identifier","name":"sample"},"value":{"type":"Literal","value":""}}]}] returned {} with expected {"sample":""}
* [lib/generate-embeddings.ts:29](https://github.com/supabase-community/nextjs-openai-doc-search/blob/50d6bb71706b50a83c2a52dc4a7d3e426ac34adf/lib/generate-embeddings.ts#L29) · [{"type":"ObjectExpression","properties":[{"type":"Property","key":{"type":"Identifier","name":"sample"},"value":{"type":"Literal","value":false}}]}] returned {} with expected {"sample":false}

Preserve explicit zero, false and empty strings when extracting metadata. Check the node type before reading the value.

### calcom/cal.diy

* [.snaplet/transform.ts:9](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/.snaplet/transform.ts#L9) · [{"title":17},"title"] returned true with expected false
* [.snaplet/transform.ts:9](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/.snaplet/transform.ts#L9) · [{"title":null},"title"] returned true with expected false
* [.snaplet/transform.ts:9](https://github.com/calcom/cal.diy/blob/ae027bb70e694e2d2c44569f398d6cbcee0389b1/.snaplet/transform.ts#L9) · [{"title":false},"title"] returned true with expected false

Check that the selected value is a string before returning true from the type predicate.

### remix-run/indie-stack

* [app/utils.ts:74](https://github.com/remix-run/indie-stack/blob/56abb93bf81f635b574d9ca23eed05602699458a/app/utils.ts#L74) · ["sam@"] returned true with expected false
* [app/utils.ts:74](https://github.com/remix-run/indie-stack/blob/56abb93bf81f635b574d9ca23eed05602699458a/app/utils.ts#L74) · ["sam@@example.com"] returned true with expected false

Align browser and server syntax expectations with the intended account policy.

## Reproduce

Use the repository root with Node 24, Python 3 and dependencies installed via npm ci --ignore-scripts. Run python scripts/sample-projects.py, then node scripts/runtime-cohort.mjs and node scripts/runtime-report.mjs. The previous comparison uses the archived 0.19.0-preview.1 results. The runner checks snapshot hashes, starts the MCP over stdio, and requires at least one measured example per project. Each run saves detailed reports under .migration-runs. The [JSON evidence](../../benchmarks/runtime-cohort.json) includes individual case identifiers and source locations.
