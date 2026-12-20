import {mkdtemp,cp,writeFile,rm} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const here=dirname(fileURLToPath(import.meta.url));
export async function proof(call){
 const dir=await mkdtemp(join(here,'.proof-'));
 try{
 const receipts=await mkdtemp(join(process.cwd(),'mr-bugsy-evidence-'));
 const source=join(dir,'app');
 const brief={source,source_type:'folder',description:'Invoice automation with onboarding, database and integration events',business_rules:['Payment must never exceed invoice total'],goals:[{audience:'Freelancer',goal:'Create invoice',actions:[{role:'button',name:'Create invoice'},{role:'button',name:'Save draft'}],success_text:'Draft saved',critical:true},{audience:'Agency',goal:'Invite team'}]};
 await cp(join(here,'proof/before'),source,{recursive:true});
 await cp(join(here,'proof/fixture.mjs'),join(dir,'fixture.mjs'));
 const before=await call('review_saas_product',brief);
 const {map,agents,delivery,invariants}=before.investigation;
 assert.equal(map.find(m=>m.resource==='invoice').surfaces.length,7);
 console.log('Can an invoice show as sent while still queued? Checking the same workflow before and after a fixture fix.');
 console.log('Invoice boundaries:',map[0].surfaces.map(s=>s.surface).join(', '));
 console.log('No human approval check located near',agents.tools[0].tool,'in the original source. Testing it locally.');
 console.log('Business rules:',invariants.map(r=>r.rule).join(', '));
 console.log('Trace:',delivery[0].frontend,'->',delivery[0].backend.join(', '),delivery[0].action);
 const suite=await call('generate_regression_tests',brief);
 await writeFile(join(dir,suite.filename),suite.code);
 await writeFile(join(receipts,suite.filename),suite.code);
 const hash=createHash('sha256').update(suite.code).digest('hex').slice(0,12);
 console.log('Synthetic fixtures only. Offline Playwright screens, mocked mail queue and disposable service state.');
 async function run(revision,review){
  const {policy}=await import('./proof/'+revision+'/invoice.mjs');
  const recovery=await call('simulate_recovery',{policy:{default:policy}});
  console.log(revision,'model failures:',recovery.results.filter(r=>r.status==='model failed').map(r=>r.name).join(', ')||'none');
  let log,exit=0;
  try{log=(await promisify(execFile)(process.execPath,[suite.filename,'--approved-local-fixture'],{cwd:dir,env:{...process.env,MR_BUGSY_REVISION:review.revision},windowsHide:true,timeout:90000})).stdout}
  catch(e){log=e.stdout||'';exit=e.code}
  const tests=log.split(/\r?\n/).filter(l=>l.includes('BUGSY {')).map(l=>({...JSON.parse(l.slice(l.indexOf('BUGSY ')+6)),reference:revision+'/regression.mjs'}));
  if(tests.some(t=>t.status==='unknown')||tests.length!==suite.plans.length||!log.includes('Observed pending screen')||revision==='fix'&&exit!==0)throw Error('Browser, fixture or harness failure. Check Chromium installation. '+JSON.stringify(tests.filter(t=>t.status==='unknown'))+' '+log.slice(0,2200));
  console.log(log.match(/Observed pending screen[^\r\n]*/)[0]);
  console.log(revision,'suite '+hash,tests.filter(t=>t.status==='passed').length+'/'+tests.length,'fixture tests passed. Failed:',tests.filter(t=>t.status==='failed').map(t=>t.id).join(', ')||'none');
  const decision=await call('decide_release',{...brief,tests});
  assert.deepEqual(decision.unbound,[]);
  const saved=await call('record_release',{...brief,save_locally:true,label:revision,tests});
  assert.equal(saved.saved.revision,review.revision);
  await writeFile(join(receipts,revision+'-report.md'),saved.report);
  console.log(decision.verdict,'| Unverified:',decision.verify.join(', ')||'none in supplied scope');
  await cp(join(dir,'pending.png'),join(receipts,revision+'-pending.png'));
  await writeFile(join(receipts,revision+'.json'),JSON.stringify({tests,decision,recovery},null,2));
  return {tests,decision};
 }
 const first=await run('before',before);
 for(const id of ['ownership:invoice','delivery','approval:send_invoice','journey:Agency','recovery:job','rule:Payment must never exceed invoice total'])assert.ok(first.decision.blockers.includes(id)||first.tests.some(t=>t.id===id&&t.status==='failed'),id);
 assert.equal(first.decision.verdict,'Release blocked');
 console.log('Applying packaged fixture remediation to disposable copy...');
 await cp(join(here,'proof/fix'),source,{recursive:true,force:true});
 const after=await call('review_saas_product',brief);
 const last=await run('fix',after);
 assert.ok(last.tests.every(t=>t.status==='passed'));
 assert.ok(!last.decision.blockers.length);
 const history=await call('release_history',{source});
 assert.equal(history.entries.length,2);
 assert.ok(history.comparison.changes.tests.improved.includes('delivery'));
 console.log('Release history:',history.comparison.changes.tests.improved.length,'improved checks,',history.comparison.changes.tests.regressed.length,'regressions.');
 const delta=await call('compare_audit_reports',{before:{...before,release:first.decision},after:{...after,release:last.decision}});
 assert.ok(delta.changes.tests.improved.includes('ownership:invoice'));
 console.log('Changed routes',delta.changes.routes,'dependencies',delta.changes.dependencies.changed,'workflows',delta.changes.workflows.changed);
 assert.ok(delta.changes.routes.added.length&&delta.changes.dependencies.changed.length&&delta.changes.workflows.changed.length);
 await writeFile(join(receipts,'comparison.json'),JSON.stringify({before:before.investigation,after:after.investigation,delta},null,2));
 console.log('Evidence saved in',receipts);
 console.log('Proof complete. Remaining source concerns:',after.findings.map(f=>f.id).join(', ')||'none','| Production and customer outcomes unverified.');
 }finally{await rm(dir,{recursive:true,force:true})}
}
