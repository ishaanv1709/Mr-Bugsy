import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {proof} from './prove.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname,join } from 'node:path';
import { createInterface } from 'node:readline';

const here=dirname(fileURLToPath(import.meta.url));
delete process.env.SAAS_AUDIT_AI;
const historyDir=mkdtempSync(join(tmpdir(),'bugsy-demo-history-'));
const child=spawn(process.execPath,[join(here,'..','mcp.js')],{env:{...process.env,MR_BUGSY_HISTORY_DIR:historyDir},stdio:['pipe','pipe','inherit'],windowsHide:true});
const pending=new Map();let nextId=0;
const lines=createInterface({input:child.stdout});
lines.on('line',line=>{try{const message=JSON.parse(line);const waiter=pending.get(message.id);if(waiter){pending.delete(message.id);waiter.resolve(message);}}catch{}});
child.on('exit',code=>{for(const waiter of pending.values())waiter.reject(new Error(`MCP exited with ${code}`));pending.clear();});
function request(method,params){return new Promise((resolve,reject)=>{const id=++nextId;const timer=setTimeout(()=>{pending.delete(id);reject(new Error(`${method} timed out`));},20000);pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value);},reject:error=>{clearTimeout(timer);reject(error);}});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');});}
async function call(name,args){const response=await request('tools/call',{name,arguments:args});if(response.error||response.result?.isError)throw new Error(JSON.stringify(response.error||response.result?.content));return response.result.structuredContent;}
const brief={source_type:'folder',description:'Invoicing SaaS for freelancers and agencies',audiences:['freelancers','agencies'],journeys:['sign up','create invoice','invite teammate']};
try{
  await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'zero-credential-demo',version:'1.0'}});
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
  const before=await call('review_saas_product',{...brief,source:join(here,'demo-app')});
  const after=await call('review_saas_product',{...brief,source:join(here,'fixed-app')});
  const delta=await call('compare_audit_reports',{before,after});
  const security=await call('review_security',{source_type:'folder',source:join(here,'demo-app'),description:brief.description});
  const product=await call('review_product_engineering',{...brief,source:join(here,'demo-app')});
  const fde=await call('review_fde',{source_type:'folder',source:join(here,'demo-app'),description:brief.description,journeys:brief.journeys});
  console.log('Guided review',before.launchPlan.boundaries[0].resource,before.launchPlan.activation[1].suggestedCopy);
  console.log('Mr Bugsy | zero-credential demo');
  console.log('Input: bundled invoicing SaaS for freelancers and agencies');
  console.log(`Before: ${before.findings.length} findings`);
  console.log(`Customer boundary signal: ${security.findings.find(f=>f.id==='unscoped-record-read')?.title||'not found'}`);
  console.log(`Product gap: ${product.audiencePaths.find(a=>a.audience==='agencies')?.status}`);
  console.log(`FDE control: ${fde.controls.find(c=>c.id==='rate-limits')?.status||'not found'}`);
  console.log(`After scoped lookup and agency path: ${after.findings.length} findings`);
  console.log(`Resolved finding IDs: ${delta.resolved.map(f=>f.id).join(', ')||'none'}`);
  console.log(`Remaining finding IDs: ${delta.persistent.map(f=>f.id).join(', ')||'none'}`);
  console.log(process.argv.includes('--live')?'The source findings above are signals; the HTTPS boundary results below are executed tests.':'This demo reviews source. It does not claim a live tenant boundary passed.');
  if(process.argv.includes('--proof'))await proof(call);
  if(process.argv.includes('--live')){
    const base_url=process.env.SAAS_AUDIT_DEMO_URL||'https://saas-audit-mcp-demo.vercel.app';
    const boundary=await call('check_tenant_isolation',{base_url,owner_token:'demo-owner',other_token:'demo-other',authorized:true,cases:[
      {name:'scoped invoice',surface:'detail',path:'/api/demo/secure',expected_marker:'demo-owned-marker-1'},
      {name:'leaky invoice fixture',surface:'detail',path:'/api/demo/leaky',expected_marker:'demo-owned-marker-1'}
    ]});
    console.log('Live HTTPS boundary fixture:');
    for(const item of boundary.results)console.log(`  ${item.name}: ${item.verdict} (owner ${item.owner?.status??'error'}, other ${item.other?.status??'error'})`);
    const matrix=await call('check_access_matrix',{base_url,authorized:true,actors:[
      {name:'owner',bearer:'demo-owner'},{name:'other customer',bearer:'demo-other'},{name:'anonymous'}
    ],cases:[
      {name:'scoped invoice',path:'/api/demo/secure',expect:{owner:{access:'allow',marker:'demo-owned-marker-1'},'other customer':{access:'deny'},anonymous:{access:'deny'}}},
      {name:'leaky invoice fixture',path:'/api/demo/leaky',expect:{owner:{access:'allow',marker:'demo-owned-marker-1'},'other customer':{access:'deny'},anonymous:{access:'deny'}}}
    ]});
    console.log(`Role matrix: ${matrix.summary.passed} passed, ${matrix.summary.failed} failed, ${matrix.summary.notVerified} not verified`);
    try{
      const experience=await call('inspect_public_experience',{url:base_url,max_pages:3});
      console.log(`Public experience: ${experience.coverage.visitedPages} pages, ${experience.findings.length} findings, ${experience.browserErrors.length} browser errors`);
    }catch{console.log('Public experience: not run (Chrome or Edge and a reachable public site required)');}
    try{
      const interaction=await call('explore_public_interactions',{url:base_url,max_pages:1,max_actions:6});
      console.log(`Public interactions: ${interaction.summary.actionsAttempted} safe click attempts across desktop/mobile, ${interaction.findings.length} confirmed no-effect observations, ${interaction.summary.skipped} skips`);
    }catch{console.log('Public interactions: not run (Chrome or Edge and a reachable public site required)');}
    console.log('These are invented public fixture records, never customer data.');
  }
}finally{child.kill();lines.close();rmSync(historyDir,{recursive:true,force:true});}
