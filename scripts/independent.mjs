import fs from 'node:fs';
import {reviewFde} from '../src/fde.js';
import {reviewProduct} from '../src/product.js';
import {reviewSecurity} from '../src/security/review.js';
const load=name=>JSON.parse(fs.readFileSync('benchmarks/'+name+'.json','utf8').replace(/^\uFEFF/,''));
const blind=process.argv.includes('--holdout');
const cases=load(blind?'holdout-product':'independent');
cases.push(...load(blind?'holdout-security':'independent-security'));
if(cases.length!==(blind?32:46)||new Set(cases.map(c=>c.id)).size!==(blind?32:46))throw Error('Incomplete corpus');
const results=cases.map(c=>{
  if(typeof c.expected!=='boolean'||!['security','product','fde'].includes(c.lens)||!c.check)throw Error('Invalid label '+c.id);
  let observed;
  if(c.lens==='product'){
    const p=reviewProduct(c);
    // The corpus labels homepage audience coverage. A mention alone is not a navigation path.
    if(c.check==='audience'){
      const audience=p.audiencePaths.find(a=>a.audience===c.audiences[0]);
      if(!audience)throw Error('Missing audience evaluation for '+c.id);
      observed=audience.homepageNamed;
      if(audience.status!==c.expectedPath)throw Error(c.id+' unexpected path: '+audience.status);
    }else observed=p.checks.find(i=>i.id===c.check).status==='signal found';
  }else if(c.lens==='fde')observed=reviewFde(c).controls.find(i=>i.id===c.check).status==='implementation signal';
  else observed=reviewSecurity(c).findings.some(f=>f.id===c.check);
  const outcome=observed===c.expected?'matched':observed?'falsePositive':'missed';
  if(outcome!=='matched')console.log(c.id,c.check,outcome,c.files[0].content.slice(0,110));
  return {id:c.id,lens:c.lens,check:c.check,expected:c.expected,observed,outcome};
});
const summary={};
for(const r of results){
  const row=summary[r.lens]??={matched:0,missed:0,falsePositive:0};
  row[r.outcome]++;
}
console.log(summary);
fs.writeFileSync(blind?'benchmarks/holdout-results.json':'benchmarks/independent-results.json',JSON.stringify({summary,results},null,2)+'\n');

if(results.some(row=>row.outcome!=='matched'))process.exitCode=1;
