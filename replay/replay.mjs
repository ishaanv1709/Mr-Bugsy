import {observeFixture,fixtureInputs} from '../src/receipts.js';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {cp,writeFile} from 'node:fs/promises';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname,join } from 'node:path';
import { createInterface } from 'node:readline';

const here=dirname(fileURLToPath(import.meta.url));
const outputRoot=process.cwd();
process.chdir(here);
assert.ok(process.argv.includes('--approved-local-fixture'),'Review this synthetic patch before opting in.');
const digest=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
assert.equal(digest('invoice.mjs'),'09eb3ab8d28b42df3bfc32f3cf3626e14574ca35aefe0427c599d9c69c248060');
assert.equal(digest('regression.mjs'),'de9854abee57c179cf691d0aaa2ae6478ae871e3712c9306b181c2d688360ef7');
const work=mkdtempSync(join(here,'.run-'));
delete process.env.SAAS_AUDIT_AI;
const historyDir=mkdtempSync(join(tmpdir(),'bugsy-demo-history-'));
const child=spawn(process.execPath,[join(here,'..','mcp.js')],{env:{...process.env,MR_BUGSY_HISTORY_DIR:historyDir},stdio:['pipe','pipe','inherit'],windowsHide:true});
const pending=new Map();let nextId=0;
const lines=createInterface({input:child.stdout});
lines.on('line',line=>{try{const message=JSON.parse(line);const waiter=pending.get(message.id);if(waiter){pending.delete(message.id);waiter.resolve(message);}}catch{}});
child.on('exit',code=>{for(const waiter of pending.values())waiter.reject(new Error(`MCP exited with ${code}`));pending.clear();});
function request(method,params){return new Promise((resolve,reject)=>{const id=++nextId;const timer=setTimeout(()=>{pending.delete(id);reject(new Error(`${method} timed out`));},20000);pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value);},reject:error=>{clearTimeout(timer);reject(error);}});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');});}
async function call(name,args){const response=await request('tools/call',{name,arguments:args});if(response.error||response.result?.isError)throw new Error(JSON.stringify(response.error||response.result?.content));return response.result.structuredContent;}
try{
  await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'zero-credential-demo',version:'1.0'}});
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');

 const dir=work,receipts=mkdtempSync(join(outputRoot,'mr-bugsy-evidence-')),source=join(dir,'app');
 await cp('regression.mjs',join(dir,'regression.mjs'));
 await cp('../examples/proof/fixture.mjs',join(dir,'fixture.mjs'));
 let suite={filename:'regression.mjs'};
 let hash='de9854abee57';
  const brief={source,source_type:'folder',description:'Invoice automation with onboarding, database and integration events',business_rules:['Payment must never exceed invoice total'],goals:[{audience:'Freelancer',goal:'Create invoice',actions:[{role:'button',name:'Create invoice'},{role:'button',name:'Save draft'}],success_text:'Draft saved',critical:true},{audience:'Agency',goal:'Invite team'}]};

  async function run(revision,review){
  const {policy}=await import('./'+dir.slice(here.length+1)+'/app/invoice.mjs?'+revision);
  const recovery=await call('simulate_recovery',{policy:{default:policy}});
  console.log(revision,'model failures:',recovery.results.filter(r=>r.status==='model failed').map(r=>r.name).join(', ')||'none');
  const {log,exit,receipt,status}=await observeFixture(dir,suite.filename,review.revision,()=>fixtureInputs(dir,suite.filename,review.revision));
  await writeFile(join(receipts,revision+'-output.txt'),log);
  await writeFile(join(receipts,revision+'-receipt.json'),JSON.stringify(receipt,null,2));
  const tests=receipt.tests.map(t=>({...t,reference:suite.filename}));
  if(tests.some(t=>t.status==='unknown')||tests.length!==(revision==='team'?25:22)||!log.includes('Observed pending screen')||revision!=='before'&&exit!==0)throw Error('Browser, fixture or harness failure. Check Chromium installation. '+JSON.stringify(tests.filter(t=>t.status==='unknown'))+' '+log.slice(0,2200));
  console.log(log.match(/Observed pending screen[^\r\n]*/)[0]);
  console.log(revision,'suite '+hash,tests.filter(t=>t.status==='passed').length+'/'+tests.length,'fixture tests passed. Failed:',tests.filter(t=>t.status==='failed').map(t=>t.id).join(', ')||'none');
  const decision=await call('decide_release',{...brief,tests});
  assert.deepEqual(decision.unbound,[]);
  const saved=await call('record_release',{...brief,save_locally:true,label:revision,tests});
  assert.equal(saved.saved.revision,review.revision);
  await writeFile(join(receipts,revision+'-report.md'),saved.report);
  console.log(decision.verdict,'| Unverified:',decision.verify.join(', ')||'none in supplied scope');
  await cp(join(dir,'pending.png'),join(receipts,revision+'-pending.png'));
  await writeFile(join(receipts,revision+'.json'),JSON.stringify({tests,decision,recovery,receipt,status},null,2));
  return {tests,decision};
 }

 const compare={};
 for(const revision of ['before','agent','team']){
  await cp(join(here,'../examples/proof/before'),source,{recursive:true,force:true});
  if(revision!=='before')await cp(join(here,'invoice.mjs'),join(source,'invoice.mjs'));
  if(revision==='team'){
   await cp('team',source,{recursive:true});
   const accounting=await promisify(execFile)(process.execPath,['--test','amounts.test.mjs','workspace.test.mjs'],{cwd:source,windowsHide:true});
   await writeFile(join(receipts,'supplementary.txt'),accounting.stdout);
   const invoice=join(source,'invoice.mjs');
   const app=readFileSync(invoice,'utf8')
     .replace(/^export function paymentAccepted.*$/m, "export {paymentAccepted,total} from './amounts.mjs'")
     .replace(/^export function total.*$/m, "")
     .replace('const invitations=new Set();', '${workspace.toString()} const team=workspace("lead");')
     .replace('if(invitations.has(email))return;', 'const invite=team.invite("lead", email, "reader", 60000); if(!invite)return;')
     .replace('invitations.add(email);', '');
   assert.ok(app.includes('team.invite('));
   await writeFile(invoice, "import {workspace} from './workspace.mjs'\n"+app);
   await cp('../examples/proof/fixture.mjs',join(dir,'base.mjs'));
   await cp('adapter.mjs',join(dir,'fixture.mjs'));
   suite=await call('generate_regression_tests',brief);
   // Retain every original assertion, even when its source warning disappears.
   const frozen=readFileSync('regression.mjs','utf8');
   const line=/^const plans=(.*);$/m;
   const original=JSON.parse(frozen.match(line)[1]);
   const ids=new Set(original.map(p=>p.id));
   const additions=suite.plans.filter(p=>!ids.has(p.id));
   suite.plans=[...original,...additions];
   suite.code=frozen.replace(line,()=> 'const plans='+JSON.stringify(suite.plans)+';');
   console.log('Retained',original.length,'original checks. Added',additions.map(p=>p.id));
   assert.equal(suite.plans.length,25);
   suite.filename='expanded.mjs';
   await writeFile(join(dir,suite.filename),suite.code);
   await writeFile(join(receipts,suite.filename),suite.code);
   hash=digest(join(dir,suite.filename)).slice(0,12);
  }
  const review=await call('review_saas_product',brief);
  const result=await run(revision,review);
  assert.equal(new Set(result.tests.map(t=>t.id)).size,revision==='team'?25:22);
  assert.equal(result.tests.filter(t=>t.status==='passed').length,revision==='team'?25:revision==='agent'?22:6);
  compare[revision]={...review,release:result.decision};
 }
 const history=await call('release_history',{source});
 const delta=await call('compare_audit_reports',{before:compare.before,after:compare.agent});
 const final=await call('compare_audit_reports',{before:compare.agent,after:compare.team});
 await writeFile(join(receipts,'comparison.json'),JSON.stringify({delta,final,history},null,2));
 console.log('Evidence saved in',receipts);
 const previous=compare.agent.release.tests;
 assert.deepEqual(previous.filter(t=>t.status==='unknown').map(t=>t.id).sort(),
   ['rule:Document ownership','rule:Invitation expiry','rule:Membership and roles']);
 assert.deepEqual(compare.team.release.tests.map(t=>t.id).sort(),previous.map(t=>t.id).sort());
 assert.ok(compare.team.release.tests.every(t=>t.status==='passed'));
 assert.deepEqual(compare.team.release.blockers,[]);
 assert.equal(compare.team.release.verdict,'Supplied checks passed');
 assert.deepEqual(compare.team.release.verify,[]);
 assert.deepEqual(final.changes.tests.regressed,[]);
 console.log('Final review verified all 25 checks including the three previous unknowns.');
 assert.equal(delta.changes.tests.improved.length,16);
 assert.equal(delta.changes.tests.regressed.length,0);
 assert.equal(compare.agent.release.verdict,'Verification required');
}finally{child.kill();lines.close();rmSync(work,{recursive:true,force:true});rmSync(historyDir,{recursive:true,force:true});}
