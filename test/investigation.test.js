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
