import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTenant, checkTenantBoundary } from '../core.js';

test('tenant verdict requires the other account to receive the owned marker',()=>{
  const owner={status:200,bytes:18,body:'invoice: A-123-one'};
  const denied={status:403,bytes:0,body:''};
  const exposed={status:200,bytes:18,body:'invoice: A-123-one'};
  assert.equal(evaluateTenant(owner,denied,'A-123-one').verdict,'no cross-tenant read observed');
  assert.equal(evaluateTenant(owner,exposed,'A-123-one').verdict,'cross-tenant read observed');
  assert.equal(evaluateTenant({status:200,bytes:12,body:'login screen'},exposed,'A-123-one').verdict,'inconclusive: owner response did not prove access to the test resource');
  assert.equal(evaluateTenant(owner,{status:200,bytes:12,body:'login screen'},'A-123-one').verdict,'needs review: second account received a success response');
  assert.match(evaluateTenant(owner,{status:500,bytes:0,body:''},'A-123-one').verdict,/inconclusive/);
});

test('multi-surface boundary executes requests and distinguishes leak, denial, and gaps',async()=>{
  const requests=[];
  const fetcher=async(url,options)=>{
    requests.push({path:url.pathname,method:options.method,authorization:options.headers.authorization});
    const other=options.headers.authorization==='Bearer other';
    const leak=url.pathname==='/export';
    const denied=other&&!leak;
    return new Response(denied?'denied':'owned: unique-123',{status:denied?403:200});
  };
  const report=await checkTenantBoundary({base_url:'https://staging.example.com',authorized:true,owner_token:'owner',other_token:'other',cases:[
    {name:'invoice detail',surface:'detail',path:'/invoice/1',expected_marker:'unique-123'},
    {name:'invoice export',surface:'export',path:'/export',expected_marker:'unique-123'},
    {name:'invoice update',surface:'write',path:'/invoice/1',method:'PATCH',body:{note:'test'},allow_mutation:true}
  ]},{urlValidator:async value=>new URL(value),fetcher});
  assert.deepEqual(report.results.map(r=>r.verdict),['no cross-tenant read observed','cross-tenant read observed','cross-tenant mutation denied in this test']);
  assert.equal(report.surfaceCoverage.find(s=>s.surface==='file').status,'not verified');
  assert.equal(requests.length,6);
  assert.ok(!JSON.stringify(report).includes('unique-123'));
  assert.ok(!JSON.stringify(report).includes('Bearer owner'));
});

test('failed boundary requests stay unverified and write surfaces require mutation',async()=>{
  const base={base_url:'https://staging.example.com',authorized:true,owner_token:'owner',other_token:'other'};
  const options={urlValidator:async value=>new URL(value),fetcher:async()=>{throw new Error('fixture offline');}};
  const report=await checkTenantBoundary({...base,cases:[{name:'file download',surface:'file',path:'/file/1'}]},options);
  assert.equal(report.results[0].verdict,'not verified');
  assert.equal(report.surfaceCoverage.find(s=>s.surface==='file').status,'not verified');
  await assert.rejects(checkTenantBoundary({...base,cases:[{name:'bad write',surface:'write',path:'/file/1'}]},options),/Write cases require/);
  const serverError={urlValidator:options.urlValidator,fetcher:async(url,request)=>new Response('',{status:request.headers.authorization==='Bearer other'?500:200})};
  const errored=await checkTenantBoundary({...base,cases:[{name:'detail 500',surface:'detail',path:'/detail'},{name:'write 500',surface:'write',path:'/detail',method:'PATCH',allow_mutation:true,body:{test:true}}]},serverError);
  assert.ok(errored.results.every(r=>r.verdict.startsWith('inconclusive')));
  assert.ok(errored.surfaceCoverage.every(s=>s.status==='not verified'));
});
