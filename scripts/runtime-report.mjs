import {readFileSync,writeFileSync} from 'node:fs'
const {totals:t,rows}=JSON.parse(readFileSync('benchmarks/runtime-cohort.json'))
const link=(r,path)=>'https://github.com/'+r.project+'/blob/'+r.revision+'/'+path.split('/').map(encodeURIComponent).join('/').replace(/:(\d+)$/,'#L$1').replace(/%3A(\d+)$/,'#L$1')
const lines=[
'# Mr Bugsy executable coverage',
'',
t.executed+' of '+t.projects+' pinned samples returned a comparison through the MCP server. '+t.previous+' comparisons before and '+t.compared+' now. '+t.consistent+' agreed, '+t.different+' disagreed, '+t.unknown+' were unavailable. A difference is a reason to review the expectation and implementation.',
'',
'Only returned results from isolated project code count here. Static checks, modeled behavior and reconstructed browser fields contribute zero. The original 60-control suite is separate. Two projects have a candidate for that suite. The Commerce line calculation ran three price vectors without proving price origin. The Remix job dependency model contributes zero executions.',
'',
'| Project | Compared before | Compared now | Differences | Unknown | Executed behavior |',
'|---|---:|---:|---:|---:|---|',
...rows.map(r=>'| ['+r.project+'](https://github.com/'+r.project+'/tree/'+r.revision+') | '+[r.previous,r.summary.compared,r.summary.different,r.summary.unknown,[...new Set(r.contracts.filter(c=>c.executed).map(c=>c.family+' ('+c.symbol+')'))].join(', ')].join(' | ')+' |'),
'',
'## What changed',
'',
'The runner recognizes declaration shapes, extracts function bodies and calls them with generated examples in isolated QuickJS contexts. JSX checks execute the component with a minimal element factory. Time checks supply a fixed clock. The identifier factory uses a single-character alphabet to test output length. Locale and unresolved third-party imports stay unknown. All fourteen projects informed development. This is a regression benchmark on selected functions, with no guarantee of generalization, customer impact or production safety. Cal.com covers only 250 of 6,667 eligible files and the exercised helper belongs to a data fixture.',
'',
'## Disagreements',
'',
...rows.filter(r=>r.differences.length).flatMap(r=>['### '+r.project,'',...r.differences.map(c=>'* ['+c.site+']('+link(r,c.site)+') · '+JSON.stringify(c.args)+' returned '+JSON.stringify(c.observed)+' with expected '+JSON.stringify(c.expected)), '',r.differences[0].fix??(r.differences[0].origin==='email compatibility'?'Align browser and server syntax expectations with the intended account policy.':'Use integer minor units and verify actual displayed and stored totals.'),'']),
'## Reproduce',
'',
'Use the repository root with Node 24, Python 3 and dependencies installed via npm ci --ignore-scripts. Run python scripts/sample-projects.py, then node scripts/runtime-cohort.mjs and node scripts/runtime-report.mjs. The previous comparison uses the archived 0.19.0-preview.1 results. The runner checks snapshot hashes, starts the MCP over stdio, and requires at least one measured example per project. Each run saves detailed reports under .migration-runs. The [JSON evidence](../../benchmarks/runtime-cohort.json) includes individual case identifiers and source locations.',
'']
writeFileSync('docs/reports/RUNTIME.md',lines.join('\n'))
