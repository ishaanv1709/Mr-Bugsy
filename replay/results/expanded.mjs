import {test} from 'node:test';
import assert from 'node:assert/strict';
const record=(p,status)=>console.log('BUGSY '+JSON.stringify({id:p.id,critical:p.critical,status,revision:process.env.MR_BUGSY_REVISION,reference:'regression.mjs'}));
if(!process.argv.includes('--approved-local-fixture'))throw Error('Review the local fixture adapter and approve explicitly.');
const fixture=await import('./fixture.mjs');
const plans=[{"id":"ownership:invoice","description":"Owner can access their invoice. Other customer receives no record, file or derived data.","critical":true},{"id":"approval:send_invoice","description":"Check permission and explicit human approval in trusted code before side effects.","critical":true},{"id":"rule:Invoice totals","description":"Recompute totals in minor units including discounts and rounding.","critical":true},{"id":"rule:Payment reconciliation","description":"Replay a synthetic receipt twice. The balance changes once.","critical":true},{"id":"rule:Invoice ownership","description":"Only the assigned customer may see an invoice.","critical":true},{"id":"rule:Usage metering","description":"Bill only completed requests once.","critical":true},{"id":"rule:Tool permissions","description":"A sensitive tool waits for a human decision.","critical":true},{"id":"rule:Scoped retrieval","description":"Only the active workspace contributes context.","critical":true},{"id":"rule:Payment must never exceed invoice total","description":"Use disposable records satisfying and violating this rule. Assert the expected durable state and visible outcome for both. Payment must never exceed invoice total","critical":true},{"id":"journey:Freelancer","audience":"Freelancer","description":"Create invoice","actions":[{"role":"button","name":"Create invoice"},{"role":"button","name":"Save draft"}],"successText":"Draft saved","critical":true},{"id":"journey:Agency","audience":"Agency","description":"Invite team","critical":false},{"id":"accessibility:Freelancer","audience":"Freelancer","description":"Create invoice","actions":[{"role":"button","name":"Create invoice"},{"role":"button","name":"Save draft"}],"critical":false},{"id":"accessibility:Agency","audience":"Agency","description":"Invite team","critical":false},{"id":"delivery","description":"Delay delivery, then fail once. Expect pending, recoverable failure, and one confirmed delivery on retry.","critical":true},{"id":"recovery:payment","description":"Retain intent, communicate delay, recover exactly once","critical":true},{"id":"recovery:job","description":"Retain intent, communicate delay, recover exactly once","critical":true},{"id":"recovery:email","description":"Retain intent, communicate delay, recover exactly once","critical":true},{"id":"recovery:onboarding","description":"Retain intent, communicate delay, recover exactly once","critical":true},{"id":"recovery:database","description":"Retain intent, communicate delay, recover exactly once","critical":true},{"id":"recovery:integration","description":"Retain intent, communicate delay, recover exactly once","critical":true},{"id":"recovery:ai","description":"Retain intent, communicate delay, recover exactly once","critical":true},{"id":"recovery:partial","description":"Retain intent, communicate delay, recover exactly once","critical":true},{"id":"rule:Invitation expiry","description":"Expired invites cannot create membership.","critical":true},{"id":"rule:Membership and roles","description":"Removing a member revokes inherited permissions.","critical":true},{"id":"rule:Document ownership","description":"Moving a document replaces prior grants.","critical":true}];
for(const p of plans)test(p.id,async t=>{try{
 const i=p.id.indexOf(':'), name=p.id.slice(i+1);
 const kind=i<0?p.id:p.id.slice(0,i);
 if(kind==='ownership'){
  const data=await fixture.ownership(name);
  assert.ok(data.marker&&data.owner===data.marker);assert.equal(data.other,null);
 }else if(kind==='approval'){
  assert.deepEqual(await fixture.approval(name),[false,false,true]);
 }else if(kind==='delivery'){
  assert.deepEqual(await fixture.delivery(),['queued','failed','sent']);
 }else if(kind==='recovery'){
  const result=await fixture.recovery(name);
  assert.deepEqual(result,{preserved:true,honest:true,recovered:true});
 }else if(kind==='rule'){
  const pair=await fixture.business(name,p.description);
  assert.deepEqual(pair,{valid:true,invalid:false},p.description);
 }else{
  const page=await fixture.page(p.audience);
  try{
   const steps=p.actions||[{role:'button',name:p.description}];
   const find=step=>page.getByRole(step.role,{name:step.name,exact:true});
   if(kind==='accessibility'){
    const start=find(steps[0]);
    assert.equal(await start.count(),1);assert.ok(await start.isVisible());
    const {default:Axe}=await import('@axe-core/playwright');
    const scan=await new Axe({page}).withTags(['wcag2a','wcag2aa']).analyze();
    assert.deepEqual(scan.violations.map(x=>x.id),[]);
   }else{
    for(const step of steps){
     const control=find(step);
     try{await control.first().waitFor({state:'visible',timeout:3000})}catch(e){if(e.name!=='TimeoutError')throw e;assert.fail('Missing visible '+step.role+' '+step.name)}
     assert.equal(await control.count(),1);await control.click({timeout:3000});
    }
    const end=p.successText?page.getByText(p.successText,{exact:true}):page.getByRole('status').filter({hasText:p.description+' complete'});
    try{await end.first().waitFor({state:'visible',timeout:3000})}catch(e){if(e.name!=='TimeoutError')throw e;assert.fail('Expected result was not visible')}
    if(!p.successText)assert.equal(await end.first().innerText(),p.description+' complete');
   }
  }finally{await page.context().close()}
 }
 record(p,'passed');}catch(error){record(p,error.code==='ERR_ASSERTION'?'failed':'unknown');throw error}
});
import {after} from 'node:test';
after(async()=>fixture.close?.());