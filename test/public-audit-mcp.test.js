import test from 'node:test';
import assert from 'node:assert/strict';
import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import { createServer } from '../src/server.js';

test('public MCP audit separates direct evidence, candidates, private unknowns, and lens failures', async () => {
  const url='https://fixture.example/';
  let page={url,status:200,html:'<html><head><title>Fixture</title><meta name="description" content="AI agent for teams"></head><body><h1>Fixture</h1><a href="/start">Get started</a></body></html>',headers:{'content-security-policy':"default-src 'self'",'strict-transport-security':'max-age=31536000'},durationMs:20};
  const server=createServer({publicAuditDeps:{
    loadInput:async()=>({files:[],pages:[page]}),
    inspectPublicExperience:async()=>({pages:[{url}],findings:[{id:'visible-issue',verdict:'confirmed public observation',evidence:{page:url}}]}),
    explorePublicInteractions:async()=>({summary:{actionsAttempted:1,skipped:1},findings:[{id:'unverified-click',verdict:'candidate',evidence:{page:url}}]}),
    inspectPublicSecurity:async()=>{throw new Error('fixture browser unavailable');}
  }});
  const client=new Client({name:'public-audit-test',version:'1.0.0'},{versionNegotiation:{mode:'auto'}});
  const [clientTransport,serverTransport]=InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  try {
    const response=await client.callTool({name:'audit_public_launch',arguments:{url,description:'AI agent for teams',max_pages:1,max_actions:1}});
    assert.notEqual(response.isError,true);
    const report=response.structuredContent;
    assert.deepEqual(report.confirmed.map(f=>f.id),['visible-issue']);
    assert.deepEqual(report.candidates.map(f=>f.id),['unverified-click']);
    assert.equal(report.summary.privateSecurityVerified,false);
    assert.equal(report.security.scope.sourceStatus,'unavailable');
    assert.equal(report.security.summary.high,0);
    assert.equal(report.security.findings.some(f=>f.id==='ai-budget-unverified'||f.id==='agent-approval-unverified'),false);
    assert.equal(report.fde.scope.sourceStatus,'unavailable');
    assert.deepEqual(report.fde.shipPlan,[]);
    assert.match(report.summary.lensErrors.publicSecurity,/fixture browser unavailable/);
    page={...page,html:'<html><head><title>Fixture</title></head><body><div id="app"></div><script src="/app.js"></script></body></html>'};
    const shell=(await client.callTool({name:'audit_public_launch',arguments:{url,description:'AI agent for teams',max_pages:1,max_actions:1}})).structuredContent;
    assert.equal(shell.summary.rawHtmlShell,true);
    assert.equal(shell.combined.status,'not verified');
    assert.equal(shell.product.status,'not verified');
  } finally { await client.close(); await server.close(); }
});
