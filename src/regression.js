// Emit portable Node tests with static imports only. User data remains JSON.
export function generate(investigation){
 const goalKey=p=>investigation.paths.filter(x=>x.audience===p.audience).length>1?p.audience+' / '+p.goal:p.audience;
 const specs=[
 ...investigation.map.map(m=>({id:'ownership:'+m.resource,description:m.expected,critical:true})),
 ...investigation.agents.tools.filter(t=>t.sensitive).map(t=>({id:'approval:'+t.tool,description:t.expected,critical:true})),
  ...investigation.invariants.filter(r=>r.applicability!=='suggested only').map(r=>({id:'rule:'+r.rule,description:r.acceptance,critical:true})),
 ...investigation.paths.map(p=>({id:'journey:'+goalKey(p),audience:p.audience,description:p.goal,critical:false})),
 ...investigation.paths.map(p=>({id:'accessibility:'+goalKey(p),audience:p.audience,description:p.goal,critical:false})),
 ...(investigation.delivery.length?[{id:'delivery',description:investigation.delivery[0].acceptance,critical:true}]:[]),
 ...investigation.recovery.map(name=>({id:'recovery:'+name,description:'Retain intent, communicate delay, recover exactly once',critical:true}))
 ];
 const plans=[...new Map(specs.map(item=>[item.id,item])).values()];
 const code=[
 "import {test} from 'node:test';",
 "import assert from 'node:assert/strict';",
 "const record=(p,status)=>console.log('BUGSY '+JSON.stringify({id:p.id,critical:p.critical,status}));",
 "if(!process.argv.includes('--approved-local-fixture'))throw Error('Review the local fixture adapter and approve explicitly.');",
 "const fixture=await import('./fixture.mjs');",
 "const plans="+JSON.stringify(plans)+";",
 "for(const p of plans)test(p.id,async t=>{try{",
 " const i=p.id.indexOf(':'), name=p.id.slice(i+1);",
 " const kind=i<0?p.id:p.id.slice(0,i);",
 " if(kind==='ownership'){",
 "  const data=await fixture.ownership(name);",
 "  assert.ok(data.marker&&data.owner===data.marker);assert.equal(data.other,null);",
 " }else if(kind==='approval'){",
 "  assert.deepEqual(await fixture.approval(name),[false,false,true]);",
 " }else if(kind==='delivery'){",
 "  assert.deepEqual(await fixture.delivery(),['queued','failed','sent']);",
 " }else if(kind==='recovery'){",
 "  const result=await fixture.recovery(name);",
 "  assert.deepEqual(result,{preserved:true,honest:true,recovered:true});",
 " }else if(kind==='rule'){",
 "  const pair=await fixture.business(name,p.description);",
 "  assert.deepEqual(pair,{valid:true,invalid:false},p.description);",
 " }else{",
 "  const page=await fixture.page(p.audience);",
 "  try{const control=page.getByRole('button',{name:p.description,exact:true});",
 "   assert.equal(await control.count(),1);assert.ok(await control.isVisible());",
 "   if(kind==='accessibility'){",
 "    const {default:Axe}=await import('@axe-core/playwright');",
 "    const scan=await new Axe({page}).withTags(['wcag2a','wcag2aa']).analyze();",
 "    assert.deepEqual(scan.violations.map(x=>x.id),[]);",
 "   }else{await control.click({timeout:2000});assert.equal(await page.getByRole('status').innerText(),p.description+' complete');}",
 "  }finally{await page.context().close()}",
 " }",
 " record(p,'passed');}catch(error){record(p,error.code==='ERR_ASSERTION'?'failed':'unknown');throw error}",
 "});",
 "import {after} from 'node:test';",
 "after(async()=>fixture.close?.());"
 ].join('\n');
 return {plans,filename:'regression.mjs',code,command:'node regression.mjs --approved-local-fixture',contract:'Provide reviewed local fixture.mjs beside the file with the exported methods used here. page returns an isolated Playwright Page. Missing methods fail. Only use synthetic data. No code executed by this generator.'};
}
