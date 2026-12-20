import test from 'node:test';
import assert from 'node:assert/strict';
import {investigate} from '../src/investigation.js';
import {generate} from '../src/regression.js';
import {simulate,decision} from '../src/recovery.js';
import {compareReports} from '../src/compare.js';
import {filesFromFolder} from '../core.js';
const booking={description:'studio booking marketplace',files:[{path:'app.js',content:'router.get("/booking",getBooking); const slot = reserveSlot()'}]};
test('marketplace wording alone does not impose store operations on bookings',()=>{
 const report=investigate(booking);
 assert.equal(report.invariants.filter(r=>r.domain==='marketplace'&&r.applicability==='suggested only').length,3);
 const plans=generate(report).plans;
 assert.ok(plans.some(p=>p.id==='rule:Exclusive booking'));
 assert.ok(!plans.some(p=>/Refund cap|Inventory consistency|Order transitions/.test(p.id)));
});
test('maps invoice surfaces and connects queue and display references',async()=>{
 const input=investigate({files:await filesFromFolder('examples/proof/before')});
 assert.deepEqual(input.map.map(m=>m.resource),['invoice']);
 assert.equal(input.map[0].surfaces.length,7);
 assert.ok(input.agents.tools[0].sensitive);
 assert.equal(input.agents.tools[0].humanApproval.length,0);
 assert.ok(input.delivery[0].backend.length);
 assert.deepEqual(input.delivery[0].screen,[]);
 const after=investigate({files:await filesFromFolder('examples/proof/fix')});
 assert.ok(after.agents.tools[0].humanApproval.length);
 assert.equal(after.delivery.length,0);
});
test('requires evidence even for a custom rule without a matching term',()=>{
 const investigation=investigate({...booking,business_rules:['No overlapping reservations']});
 const report={investigation,coverage:{files:{analyzed:1}},findings:[]};
 const first=decision(report);
 assert.ok(first.verify.includes('rule:No overlapping reservations'));
 assert.equal(first.verdict,'Verification required');
 const failed=decision(report,[{critical:true,status:'failed',id:'rule:No overlapping reservations'}]);
 assert.equal(failed.verdict,'Release blocked');
 assert.ok(!failed.verify.includes(failed.blockers[0]));
});
test('fault model exercises persistence, replay and stale events independently',()=>{
 const policy={waitForReceipt:true,retry:true,deduplicate:true,rejectStale:true,checkpoint:true};
 assert.equal(simulate({default:policy}).filter(x=>x.status==='model passed').length,8);
 assert.equal(simulate({default:{...policy,deduplicate:false}},['job'])[0].events[1].effects,2);
 assert.equal(simulate({default:{...policy,rejectStale:false}},['integration'])[0].checks.recovered,false);
 assert.equal(simulate({},['database'])[0].status,'not modeled');
});
test('compares manifest fingerprints without echoing registry details and flags reduced coverage',()=>{
 const report=(version,n)=>({findings:[],coverage:{files:{analyzed:n}},investigation:investigate({files:[{path:'package.json',content:JSON.stringify({dependencies:{example:version}})}]})});
 const delta=compareReports(report('one',3),report('two',2));
 assert.equal(delta.changes.dependencies.changed.length,1);
 assert.equal(delta.changes.coverageReduced,true);
});
test('no evidence of access from words in a comment or static UI alone',()=>{
 const result=investigate({files:[{path:'frontend.js',content:'// db.invoice.findMany()\ndocument.getElementById("receipt").textContent="queued"'}]});
 assert.deepEqual(result.map,[]);
 assert.deepEqual(result.agents.tools,[]);
});

test('delivery references connect the caller to the correct route and stop at the next handler',()=>{
 const server={path:'server.ts',content:[
  "app.post('/api/invoices/preview', preview)",
  "app.post('/api/invoices', async () => {",
  " await mailQueue.add('invoice')",
  "})"
 ].join('\n')};
 const review=(url,guard)=>investigate({files:[server,{path:'client.ts',content:[
  "const result=await fetch('"+url+"')",
  "if(result."+guard+")alert('Invoice sent')"
 ].join('\n')}]}).delivery;
 const [finding]=review('/api/invoices','ok');
 assert.equal(finding.request,'client.ts:1');
 assert.equal(finding.handler,'server.ts:2');
 assert.deepEqual(finding.backend,['server.ts:3']);
 assert.deepEqual(review('/api/invoices/preview','ok'),[]);
 assert.deepEqual(review('/api/invoice','ok'),[]);
 assert.deepEqual(review('/api/invoices','delivered'),[]);
});
test('agent registrations resolve only uniquely named implementations',()=>{
 const app={path:'bot.py',content:'tools=[function_tool(read_chart)]'};
 const method={path:'chart.py',content:'def read_chart(ctx):\n    return authorize(ctx.userId)'};
 const [tool]=investigate({files:[app,method]}).agents.tools;
 assert.equal(tool.implementation,'chart.py:1');
 assert.deepEqual(tool.permission,['chart.py:2']);
 const duplicate=investigate({files:[app,method,{...method,path:'other.py'}]}).agents.tools;
 assert.equal(duplicate[0].implementation,null);
});

test('multi-file delivery cases point to the actual caller, alert, endpoint and queue',async()=>{
 const {readFile}=await import('node:fs/promises');
 const apps=JSON.parse(await readFile(new URL('../benchmarks/fresh-apps.json',import.meta.url),'utf8'));
 for(const [id,frontend,request,handler,job] of [
  ['dispatch','client/Invoice.tsx:3','client/Invoice.tsx:2','server/invoices.ts:2','server/invoices.ts:3'],
  ['studio','src/Invite.vue:4','src/Invite.vue:3','api/invitations.py:5','api/invitations.py:7']
 ]){
  const findings=investigate(apps.find(a=>a.id===id)).delivery;
  assert.equal(findings.length,1);
  const candidate=findings[0];
  assert.deepEqual([candidate.frontend,candidate.request,candidate.handler],[frontend,request,handler]);
  assert.ok(candidate.backend.includes(job));
 }
});
