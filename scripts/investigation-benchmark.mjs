import fs from 'node:fs';
import {investigate} from '../src/investigation.js';
const load=p=>JSON.parse(fs.readFileSync('benchmarks/'+p+'.json','utf8').replace(/^\uFEFF/,''));
const cases=load('investigation-blind');
if(cases.length!==24||new Set(cases.map(c=>c.id)).size!==24)throw Error('Invalid corpus');
const results=cases.map(c=>{
 const r=investigate(c);
 const keys=[...r.map.flatMap(m=>m.surfaces.map(s=>'surface:'+m.resource+':'+s.surface)),...r.agents.tools.map(t=>'authority:'+t.tool),...r.invariants.map(i=>'domain:'+i.domain),...(r.delivery.length?['delivery:premature']:[])];
 return {id:c.id,check:c.check,expected:c.expected,observed:keys.includes(c.check)};
});
const missed=results.filter(r=>r.expected!==r.observed);
console.log(results.length-missed.length,'of',results.length,missed);
fs.writeFileSync('benchmarks/investigation-results.json',JSON.stringify(results,null,2)+'\n');
if(missed.length)process.exitCode=1;
