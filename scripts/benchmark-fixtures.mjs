import { readFile, writeFile } from 'node:fs/promises';
import { reviewSecurity } from '../src/security/review.js';
import { reviewFde } from '../src/fde.js';
import { reviewProduct } from '../src/product.js';

const cases = [
  { id:'jwt-expiry-disabled', lens:'security', files:[{path:'api/auth.ts',content:'jwt.verify(token, key, { ignoreExpiration: true });'}], expected:['jwt-expiry-bypass'], absent:['jwt-none-algorithm'] },
  { id:'jwt-expiry-enforced', lens:'security', files:[{path:'api/auth.ts',content:'jwt.verify(token, key, { issuer: "https://issuer.example", audience: "app" });'}], expected:[], absent:['jwt-expiry-bypass','jwt-none-algorithm'] },
  { id:'model-network-destination', lens:'security', files:[{path:'api/agent.ts',content:'const target = response.url; await fetch(response.url);'}], expected:['ai-network-sink'], absent:['jwt-expiry-bypass'] },
  { id:'fd-silent-integration', lens:'fde', files:[{path:'api/webhook.ts',content:'await processEvent(event);'}], expected:['integration-silence:not verified'], absent:['integration-silence:implementation signal'] },
  { id:'fd-integration-heartbeat', lens:'fde', files:[{path:'api/webhook.ts',content:'if (lastSeen < cutoff) alertOwner();'}], expected:['integration-silence:implementation signal'], absent:['integration-silence:not verified'] },
  { id:'product-second-audience', lens:'product', files:[{path:'src/app/page.tsx',content:'<h1>Invoices for freelancers</h1><a href="/signup">Start free</a>'}], audiences:['freelancers','agencies'], expected:['agencies:path not found'], absent:['freelancers:path not found'] },
  { id:'product-both-audiences', lens:'product', files:[{path:'src/app/page.tsx',content:'<h1>Invoices for freelancers and agencies</h1><a href="/signup">Start free</a>'}], audiences:['freelancers','agencies'], expected:['agencies:visible path'], absent:['agencies:path not found'] }
];

const results = cases.map(item => {
  let observed=[];
  if (item.lens==='security') observed=reviewSecurity({files:item.files}).findings.map(f=>f.id);
  if (item.lens==='fde') observed=reviewFde({files:item.files}).controls.map(c=>`${c.id}:${c.status}`);
  if (item.lens==='product') observed=reviewProduct({files:item.files,audiences:item.audiences}).audiencePaths.map(a=>`${a.audience}:${a.status}`);
  const missed=item.expected.filter(value=>!observed.includes(value));
  const falseSignals=item.absent.filter(value=>observed.includes(value));
  return {id:item.id,lens:item.lens,expected:item.expected,absent:item.absent,observed:observed.filter(value=>item.expected.includes(value)||item.absent.includes(value)),missed,falseSignals,passed:!missed.length&&!falseSignals.length};
});
const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
const report={version,method:'Controlled source fixtures only; no live target or attack activity.',cases:results,summary:{cases:results.length,passed:results.filter(x=>x.passed).length,missed:results.reduce((n,x)=>n+x.missed.length,0),falseSignals:results.reduce((n,x)=>n+x.falseSignals.length,0),browserSkipped:'not measured by this fixture corpus'}};
await writeFile(new URL('../benchmarks/fixture-results-'+version+'.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
process.stdout.write(JSON.stringify(report.summary)+'\n');
if(results.some(x=>!x.passed))process.exitCode=1;
