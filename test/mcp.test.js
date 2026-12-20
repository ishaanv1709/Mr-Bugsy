import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

test('MCP initializes, lists tools, and reviews a local folder', async () => {
  const child=spawn(process.execPath,[resolve('mcp.js')],{cwd:resolve('.'),stdio:['pipe','pipe','pipe']});
  const messages=new Map();let buffer='';
  child.stdout.on('data',chunk=>{buffer+=chunk;let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);try{const value=JSON.parse(line);messages.get(value.id)?.(value);}catch{}}});
  function request(id,method,params){return new Promise((ok,bad)=>{const timer=setTimeout(()=>bad(new Error(`Timed out: ${method}`)),30000);messages.set(id,value=>{clearTimeout(timer);ok(value)});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');});}
  try{
    const init=await request(1,'initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1.0'}});
    assert.ok(init.result.serverInfo.name);
    const list=await request(2,'tools/list',{});
    assert.equal(list.result.tools[0].name,'review_saas_product');
    assert.equal(list.result.tools[1].name,'probe_staging_resilience');
    assert.equal(list.result.tools[2].name,'check_tenant_isolation');
    assert.equal(list.result.tools[3].name,'run_staging_journey');
    assert.equal(list.result.tools[4].name,'inspect_public_experience');
    assert.equal(list.result.tools[5].name,'explore_public_interactions');
    assert.equal(list.result.tools[6].name,'inspect_public_security');
    assert.equal(list.result.tools[7].name,'audit_public_launch');
    assert.equal(list.result.tools[8].name,'review_dependency_risk');
    assert.equal(list.result.tools[9].name,'check_access_matrix');
    assert.equal(list.result.tools[10].name,'compare_audit_reports');
    const review=await request(3,'tools/call',{name:'review_saas_product',arguments:{source_type:'folder',source:resolve('test/fixture'),description:'A SaaS for creators',audiences:['creators','agencies'],journeys:['create invoice']}});
    assert.equal(review.result.structuredContent.mode,'folder');
    assert.ok(review.result.structuredContent.findings.some(f=>f.id==='eval'));
    assert.ok(review.result.structuredContent.flows.some(f=>f.name==='create invoice'));
    assert.ok(review.result.structuredContent.journeyPlan.some(f=>f.name==='create invoice'&&f.status==='not executed'));
    assert.ok(review.result.structuredContent.lenses.securityTester);
    assert.ok(review.result.structuredContent.executionPlan.every(item=>item.acceptance));
    const probe=await request(4,'tools/call',{name:'probe_staging_resilience',arguments:{url:'https://example.com',authorized:false}});
    assert.equal(probe.result.isError,true);
    const tenant=await request(5,'tools/call',{name:'check_tenant_isolation',arguments:{resource_url:'https://example.com/private',owner_token:'a',other_token:'b',authorized:false}});
    assert.equal(tenant.result.isError,true);
    const journey=await request(6,'tools/call',{name:'run_staging_journey',arguments:{url:'https://example.com',authorized:false,steps:[{type:'expect_text',text:'Example Domain'}]}});
    assert.equal(journey.result.isError,true);
    const comparison=await request(7,'tools/call',{name:'compare_audit_reports',arguments:{before:{findings:[{id:'a'}]},after:{findings:[]}}});
    assert.equal(comparison.result.structuredContent.counts.resolved,1);
  }finally{child.kill();}
});
