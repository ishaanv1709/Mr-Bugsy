import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readdir,readFile,rm,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {Client} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import {compareReports} from '../src/compare.js';

test('removed files and moved references are not counted as fixes',()=>{
 const old={id:'missing',evidence:{location:'a.ts:1'}};
 const moved={id:'moved',evidence:{location:'b.ts:5'}};
 const before={findings:[old,moved],investigation:{snapshot:{files:{'a.ts':'a','b.ts':'b'}}},release:{tests:[{id:'scope',status:'passed'},{id:'job',status:'passed'}]}};
 const after={findings:[{id:'moved',evidence:{location:'b.ts:9'}}],investigation:{snapshot:{files:{'b.ts':'c','c.ts':'d'}}},release:{tests:[{id:'job',status:'failed'}]}};
 const diff=compareReports(before,after);
 assert.deepEqual(diff.resolved,[]);
 assert.equal(diff.moved[0].previousLocation,'b.ts:5');
 assert.equal(diff.unverified[0].id,'missing');
 assert.deepEqual(diff.changes.tests.regressed,['job']);
 assert.deepEqual(diff.changes.tests.lostEvidence,['scope']);
});

test('cross-session history keeps evidence local, rejects stale passes and compares real revisions',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'bugsy history '));
 const root=join(dir,'private-history');
 const source=join(dir,'sample');
 const input={source,source_type:'folder',resources:['invoice'],description:'private brief'};
 let client;
 async function connect(){
  client=new Client({name:'history-test',version:'1.0'},{versionNegotiation:{mode:'auto'}});
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js')],env:{...process.env,MR_BUGSY_HISTORY_DIR:root,SAAS_AUDIT_AI:'0'}}));
 }
 async function call(name,args){
  const response=await client.callTool({name,arguments:args});
  assert.ok(!response.isError,response.content[0]?.text?.slice(0,300));
  return response.structuredContent;
 }
 try{
  await mkdir(source);
  await writeFile(join(source,'invoice.js'),'// private-source-canary\nexport const invoice = 1;');
  await connect();
  const args={...input,label:'private label',save_locally:true};
  const one=await call('review_saas_product',input);
  const suite=await call('generate_regression_tests',input);
  assert.equal(suite.revision,one.revision);
  assert.equal((await call('release_history',{source})).entries.length,0);
  assert.ok((await client.callTool({name:'record_release',arguments:{...args,save_locally:false}})).isError);
  assert.deepEqual(await readdir(dir),['sample']);
  const test={id:'ownership:invoice',status:'passed',critical:true,reference:'private reference',revision:one.revision};
  const a=await call('record_release',{...args,tests:[test]});
  assert.equal(a.saved.passed,1);
  assert.doesNotMatch(a.report,/private|invoice/);
  await client.close();
  await connect();
  await writeFile(join(source,'invoice.js'),'export const invoice = 2;');
  const stale=await call('decide_release',{...input,tests:[test]});
  assert.notEqual(stale.revision,one.revision);
  assert.ok(stale.verify.includes(test.id));
  assert.deepEqual(stale.unbound,[test.id]);
  const b=await call('record_release',{...args,tests:[{...test,revision:stale.revision,status:'failed'}]});
  assert.equal(b.previous.id,a.saved.id);
  assert.deepEqual(b.comparison.changes.tests.regressed,[test.id]);
  const replay=await call('release_history',{source,before_id:a.saved.id,after_id:b.saved.id});
  assert.equal(replay.entries.length,2);
  const evidence=replay.evidence.find(t=>t.id===test.id);
  assert.equal(evidence.revision,stale.revision);
  assert.match(evidence.referenceHash,/^[0-9a-f]{64}$/);
  assert.match(replay.report,/Caller-supplied evidence/);
  assert.match(replay.report,/1 test regressions/);
  assert.deepEqual(replay.comparison.changes.files.changed,['invoice.js']);
  assert.equal((await call('release_history',{source:dir})).entries.length,0);
  const location=join(root,(await readdir(root))[0]);
  for(const name of await readdir(location))assert.doesNotMatch(await readFile(join(location,name),'utf8'),/private-source-canary|private brief|private reference/);
 }finally{await client?.close();await rm(dir,{recursive:true,force:true})}
});

test('persistent and moved findings still expose severity changes',()=>{
 const issue=(line,severity)=>({id:'delivery',severity,evidence:{location:'mail.js:'+line}});
 const diff=compareReports({findings:[issue(1,'low'),issue(3,'high')]},{findings:[issue(1,'critical'),issue(9,'medium')]});
 assert.equal(diff.changes.severity.escalated[0].to,'critical');
 assert.equal(diff.changes.severity.deescalated[0].from,'high');
 assert.equal(diff.moved.length,1);
});