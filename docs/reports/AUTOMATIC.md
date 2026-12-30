# Automatic binding on 14 pinned repositories

The first six projects repeat the original cohort. The next eight were held out until the first run of bcb3bce. Both runs use identical per-project file hashes. The final results include changes informed by the first run. The sample mixes applications and libraries.

## What ran

The 60-control column counts candidate models in 0.18.0 and this revision. Neither model ran against a deployed application. Project connections are additional static checks of imports, scripts, labels and job prerequisites. A project with 100 imports does not gain 100 behavioral controls. Calls are comparisons in isolated QuickJS contexts. Fields are reconstructed in offline Chromium without app code. Unknown calls have no verdict.

| Source | Files / eligible | Fixed catalog before / after | Static resolved / unknown | Calls compared / different / unknown | Fields checked / unknown |
|---|---:|---:|---:|---:|---:|
| [vercel/commerce](https://github.com/vercel/commerce/tree/f7521d57d29f0eb3d23c1399cf9bb299d61fcd21) | 74 / 74 | 1 / 1 | 121 / 5 | 4 / 2 / 0 | 2 / 0 |
| [vercel/nextjs-subscription-payments](https://github.com/vercel/nextjs-subscription-payments/tree/bdd0813206e47e6b218d42f15a7976c8a0d3c3eb) | 72 / 72 | 0 / 0 | 113 / 2 | 6 / 2 / 0 | 10 / 0 |
| [vercel/platforms](https://github.com/vercel/platforms/tree/ec12e65709c8263dd3462c4d33261851b8a3157d) | 28 / 28 | 0 / 0 | 32 / 0 | 0 / 0 / 0 | 0 / 0 |
| [sindresorhus/pretty-ms](https://github.com/sindresorhus/pretty-ms/tree/a0410bb189906b25000fc118ce06ba84c07971c6) | 8 / 8 | 0 / 0 | 5 / 0 | 395 / 0 / 0 | 0 / 0 |
| [sindresorhus/pretty-bytes](https://github.com/sindresorhus/pretty-bytes/tree/a35ed21bb4169c0bf40942ffa2987a06b8cd2854) | 8 / 8 | 0 / 0 | 5 / 0 | 116 / 0 / 94 | 0 / 0 |
| [you-dont-need/You-Dont-Need-Lodash-Underscore](https://github.com/you-dont-need/You-Dont-Need-Lodash-Underscore/tree/c1e3335b09dd16513873e7bee7dd43063bd64b28) | 14 / 14 | 0 / 0 | 8 / 2 | 0 / 0 / 0 | 0 / 0 |
| [vercel/nextjs-postgres-auth-starter](https://github.com/vercel/nextjs-postgres-auth-starter/tree/fde8ecf1da9337223081f70cf88b420060039d6e) | 20 / 20 | 0 / 0 | 13 / 0 | 0 / 0 / 0 | 2 / 0 |
| [nextjs/saas-starter](https://github.com/nextjs/saas-starter/tree/6e33e58b1e553a41fe22e6b941a7229a002de361) | 50 / 50 | 0 / 0 | 80 / 2 | 0 / 0 / 0 | 0 / 0 |
| [supabase-community/nextjs-openai-doc-search](https://github.com/supabase-community/nextjs-openai-doc-search/tree/50d6bb71706b50a83c2a52dc4a7d3e426ac34adf) | 29 / 29 | 0 / 0 | 12 / 0 | 0 / 0 / 0 | 0 / 0 |
| [calcom/cal.diy](https://github.com/calcom/cal.diy/tree/ae027bb70e694e2d2c44569f398d6cbcee0389b1) | 250 / 6667 | 0 / 0 | 80 / 0 | 0 / 0 / 0 | 0 / 0 |
| [remix-run/indie-stack](https://github.com/remix-run/indie-stack/tree/56abb93bf81f635b574d9ca23eed05602699458a) | 59 / 59 | 0 / 1 | 46 / 1 | 11 / 2 / 0 | 5 / 0 |
| [sindresorhus/slugify](https://github.com/sindresorhus/slugify/tree/99b35c2b0d6ccfad2b96ba9ce6997c6365b9a4b7) | 8 / 8 | 0 / 0 | 5 / 0 | 0 / 0 / 226 | 0 / 0 |
| [lukeed/clsx](https://github.com/lukeed/clsx/tree/925494cf31bcd97d3337aacd34e659e80cae7fe2) | 14 / 14 | 0 / 0 | 6 / 10 | 62 / 0 / 0 | 0 / 0 |
| [ai/nanoid](https://github.com/ai/nanoid/tree/194748e3074ecf4252bde95afabf28141b83aade) | 38 / 38 | 0 / 0 | 25 / 1 | 0 / 0 / 0 | 0 / 0 |

551 resolved static checks, 1 difference, 23 unresolved. 594 isolated comparisons across 6 repositories, 6 differences and 320 unknown. 19 offline field checks, 0 conflicting length limits. 0 fields unavailable.

0.18.0 already linked 784 candidate assertions and supported trusted local execution. The new isolated replay and project connection engines were absent. The [first run](../../benchmarks/automatic-19-frozen.json) and [tuned results](../../benchmarks/automatic-19-results.json) preserve source model counts separately. Static checks reached 13 projects on the first run and 14 after tuning.

## What to fix first

1. [Commerce cart line totals](https://github.com/vercel/commerce/blob/f7521d57d29f0eb3d23c1399cf9bb299d61fcd21/components/cart/cart-context.tsx#L35) produced these raw strings in the extracted function. Store amounts as integer minor units, then check formatted totals at the cart and checkout. No displayed price or charge was observed.
   * [3,"0.10"] returned 0.30000000000000004 instead of 0.3.
   * [3,"0.29"] returned 0.8699999999999999 instead of 0.87.
2. [Commerce test command](https://github.com/vercel/commerce/blob/f7521d57d29f0eb3d23c1399cf9bb299d61fcd21/package.json#L3-L10) ends in a formatting check. Add the two line-total assertions to a behavior suite and ensure the test command fails when the calculation regresses. Other CI checks may exist.

## Email compatibility

Generated synthetic syntax checks compare extracted predicates with native email input expectations. A difference can reflect intentional product policy. Confirm the audience policy, align form and server feedback and add these cases to regression tests. No email was sent.
* vercel/nextjs-subscription-payments utils/auth-helpers/server.ts:9 sam+orders@example.com returned false (browser syntax reference true).
* vercel/nextjs-subscription-payments utils/auth-helpers/server.ts:9 sam@example.technology returned false (browser syntax reference true).
* remix-run/indie-stack app/utils.ts:74 sam@ returned true (browser syntax reference false).
* remix-run/indie-stack app/utils.ts:74 sam@@example.com returned true (browser syntax reference false).

## Reproduce from the repository root

Use Node 24, Git, Python 3 and local Chromium. The benchmark downloads bounded text snapshots. It does not install upstream packages. The old matcher uses the current dependency installation. Details stay under .migration-runs/automatic19 in the numbered report files.

~~~sh
npm ci --ignore-scripts
python scripts/sample-projects.py
node -e "require('fs').mkdirSync('.migration-runs/v18',{recursive:true})"
git archive 5b4bf7b3c654c0e590652e2834dee69ca440cb96 -o .migration-runs/v18.tar src core.js package.json
tar -xf .migration-runs/v18.tar -C .migration-runs/v18
node scripts/verify-email.mjs
node scripts/compare-projects.mjs
node scripts/project-report.mjs
~~~
