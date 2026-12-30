import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>JSON.parse(readFileSync('benchmarks/automatic-19-'+name+'.json')).rows
const frozen=read('frozen'),rows=read('results')
const sum=fn=>rows.reduce((a,r)=>a+fn(r.after),0)
const lines=[
'# Automatic binding on 14 pinned repositories',
'',
'The first six projects repeat the original cohort. The next eight were held out until the first run of bcb3bce. Both runs use identical per-project file hashes. The final results include changes informed by the first run. The sample mixes applications and libraries.',
'',
'## What ran',
'',
'The 60-control column counts candidate models in 0.18.0 and this revision. Neither model ran against a deployed application. Project connections are additional static checks of imports, scripts, labels and job prerequisites. A project with 100 imports does not gain 100 behavioral controls. Calls are comparisons in isolated QuickJS contexts. Fields are reconstructed in offline Chromium without app code. Unknown calls have no verdict.',
'',
'| Source | Files / eligible | Fixed catalog before / after | Static resolved / unknown | Calls compared / different / unknown | Fields checked / unknown |',
'|---|---:|---:|---:|---:|---:|',
...rows.map((r,i)=>{
 if(frozen[i].digest!==r.digest)throw Error('Sample drift')
 const {projectChecks:p,replay:q,forms:f}=r.after
 return '| ['+r.project+'](https://github.com/'+r.project+'/tree/'+r.revision+') | '+r.files+' / '+r.eligible+' | '+r.before.catalog.matched+' / '+r.after.catalog.matched+' | '+p.matched+' / '+p.unresolved+' | '+q.compared+' / '+q.different+' / '+q.unknown+' | '+f.checked+' / '+f.unknown+' |'
}),
'',
sum(x=>x.projectChecks.matched)+' resolved static checks, '+sum(x=>x.projectChecks.different)+' difference, '+sum(x=>x.projectChecks.unresolved)+' unresolved. '+sum(x=>x.replay.compared)+' isolated comparisons across '+sum(x=>Number(x.replay.compared>0))+' repositories, '+sum(x=>x.replay.different)+' differences and '+sum(x=>x.replay.unknown)+' unknown. '+sum(x=>x.forms.checked)+' offline field checks, '+sum(x=>x.forms.conflicts)+' conflicting length limits. '+sum(x=>x.forms.unknown)+' fields unavailable.',
'',
'0.18.0 already linked '+rows.reduce((a,r)=>a+r.before.links,0)+' candidate assertions and supported trusted local execution. The new isolated replay and project connection engines were absent. The [first run](../../benchmarks/automatic-19-frozen.json) and [tuned results](../../benchmarks/automatic-19-results.json) preserve source model counts separately. Static checks reached '+frozen.filter(r=>r.after.projectChecks.matched).length+' projects on the first run and '+sum(x=>Number(x.projectChecks.matched>0))+' after tuning.',
'',
'## What to fix first',
'',
'1. [Commerce cart line totals](https://github.com/vercel/commerce/blob/'+rows[0].revision+'/components/cart/cart-context.tsx#L35) produced these raw strings in the extracted function. Store amounts as integer minor units, then check formatted totals at the cart and checkout. No displayed price or charge was observed.',
...rows[0].mismatches.filter(m=>m.origin==='decimal example').map(m=>'   * '+JSON.stringify(m.args)+' returned '+m.observed+' instead of '+m.expected+'.'),
'2. [Commerce test command](https://github.com/vercel/commerce/blob/'+rows[0].revision+'/package.json#L3-L10) ends in a formatting check. Add the two line-total assertions to a behavior suite and ensure the test command fails when the calculation regresses. Other CI checks may exist.',
'',
'## Email compatibility',
'',
'Generated synthetic syntax checks compare extracted predicates with native email input expectations. A difference can reflect intentional product policy. Confirm the audience policy, align form and server feedback and add these cases to regression tests. No email was sent.',
...rows.flatMap(r=>r.mismatches.filter(m=>m.origin==='email compatibility').map(m=>'* '+r.project+' '+m.site+' '+m.args[0]+' returned '+m.observed+' (browser syntax reference '+m.expected+').')),
'',
'## Reproduce from the repository root',
'',
'Use Node 24, Git, Python 3 and local Chromium. The benchmark downloads bounded text snapshots. It does not install upstream packages. The old matcher uses the current dependency installation. Details stay under .migration-runs/automatic19 in the numbered report files.',
'',
'~~~sh',
'npm ci --ignore-scripts',
'python scripts/sample-projects.py',
'node -e "require(\'fs\').mkdirSync(\'.migration-runs/v18\',{recursive:true})"',
'git archive 5b4bf7b3c654c0e590652e2834dee69ca440cb96 -o .migration-runs/v18.tar src core.js package.json',
'tar -xf .migration-runs/v18.tar -C .migration-runs/v18',
'node scripts/verify-email.mjs',
'node scripts/compare-projects.mjs',
'node scripts/project-report.mjs',
'~~~',
'']
writeFileSync('docs/reports/AUTOMATIC.md',lines.join('\n'))
