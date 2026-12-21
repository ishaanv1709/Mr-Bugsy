import {readFileSync} from 'node:fs'
import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { resolve } from 'node:path';

test('official MCP client connects, validates inputs, and receives structured reports',async()=>{
  const client=new Client({name:'release-test',version:'1.0.0'},{versionNegotiation:{mode:'auto'}});
  const transport=new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js')],cwd:resolve('.')});
  try{
    await client.connect(transport);
    const {tools}=await client.listTools();
    assert.deepEqual(tools.map(tool=>tool.name),['review_saas_product','probe_staging_resilience','check_tenant_isolation','run_staging_journey','inspect_public_experience','explore_public_interactions','inspect_public_security','audit_public_launch','review_dependency_risk','check_access_matrix','compare_audit_reports','review_security','review_fde','review_product_engineering','prepare_repair','map_customer_data','map_agent_authority','review_business_rules','generate_regression_tests','simulate_recovery','decide_release','review_audience_journey','prove_fixture_improvement','record_release','forget_release_history','release_history']);
    const choice=await client.callTool({name:'prepare_repair',arguments:{brief:'Which free allowance?',alternatives:{rules:[{id:'starter',free:3},{id:'basic',free:4}]}}})
    assert.equal(choice.structuredContent.alternatives.question.input,4)
    const carrier=JSON.parse(readFileSync(new URL('../examples/carriers.json',import.meta.url)))[2]
    const freight=await client.callTool({name:'prepare_repair',arguments:{brief:'Recover this freight contract',carrier}})
    assert.equal(freight.structuredContent.carrier.status,'candidate')
    assert.equal(freight.structuredContent.carrier.question.otherCents,1802)
    const repaired=await client.callTool({name:'prepare_repair',arguments:{brief:'Repair the total',formulas:[{id:'total',formula:'price + units',examples:[2,3,4,5].map(units=>({input:{price:13,units},expected:13*units}))}]}})
    assert.equal(repaired.structuredContent.formulas[0].candidate,'(price * units)')
    const invoices=await client.callTool({name:'prepare_repair',arguments:{brief:'Estimate the synthetic plan',billing:{rates:[{id:'seat',included:2,price:12,block:1}],history:[1,2,3,4,5,6].map(units=>({lines:[{id:'seat',units}],total:Math.max(0,units-2)*14}))}}})
    assert.equal(invoices.structuredContent.billing.matched,6)
    const policyStep=await client.callTool({name:'prepare_repair',arguments:{brief:'Reconcile eligibility',policy:{schema:{n:{min:0,max:9}},rules:[{id:'a',label:'offer',when:{n:[1,3]}}]}}})
    assert.equal(policyStep.structuredContent.policy.status,'needs_observation')
    const replayed=await client.callTool({name:'prepare_repair',arguments:{brief:'Match old billing',captures:[{input:{seats:6},approved:1,current:0}]}})
    assert.equal(replayed.structuredContent.comparison.mismatches,1)
    assert.match(replayed.structuredContent.comparison.regression,/deepStrictEqual/)
    const kit=await client.callTool({name:'prepare_repair',arguments:{brief:'Keep the first event per ID on retry.',traces:[{module:'example.mjs',input:{events:[['add',0,'send']]},relations:['firstWins']}]}})
    assert.equal(kit.isError,undefined)
    assert.match(kit.structuredContent.code,/same ID changed payload/)
    assert.ok(kit.structuredContent.checks.some(x=>x.topic==='Event identity'))
    const {prompts}=await client.listPrompts();
    assert.ok(prompts.some(prompt=>prompt.name==='launch_audit'));
    const prompt=await client.getPrompt({name:'launch_audit',arguments:{source:'examples/demo-app',source_type:'folder',description:'Invoices for freelancers and agencies'}});
    assert.match(prompt.messages[0].content.text,/product engineer/);
    const invalid=await client.callTool({name:'probe_staging_resilience',arguments:{url:'https://example.com',authorized:false,requests:1000}});
    assert.equal(invalid.isError,true);
    const invalidMatrix=await client.callTool({name:'check_access_matrix',arguments:{base_url:'https://example.com',authorized:false,actors:[],cases:[]}});
    assert.equal(invalidMatrix.isError,true);
    const review=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:resolve('examples/demo-app'),description:'Invoicing for freelancers and agencies',audiences:['freelancers','agencies'],journeys:['create invoice']}});
    assert.equal(review.isError,undefined);
    assert.ok(review.structuredContent.findings.some(f=>f.id==='audience-gap'));
    assert.equal(review.structuredContent.launchPlan.boundaries[0].resource,'invoice');
    assert.equal(review.structuredContent.launchPlan.activation[1].steps.length,3);
    assert.equal(review.structuredContent.coverage.files.analyzed,2);
    const security=await client.callTool({name:'review_security',arguments:{measurements:[{id:'coupon-budget',trial:'cart',samples:3,failures:1,remaining:0}],header_policy:{},control_examples:[{id:'payment-confirmation',expected:1,actual:2}],control_checks:{'reset-lifecycle':'failed','record-ownership':'passed'},source_type:'folder',source:resolve('examples/demo-app'),description:'AI invoicing SaaS'}});
    assert.ok(security.structuredContent.sourceInventory.paths.length>0)
    assert.equal(security.structuredContent.sourceInventory.paths.length,security.structuredContent.sourceInventory.coverage.analyzed)
    const plan=security.structuredContent.launchControls
    assert.equal(plan.summary.correctedCases,1)
    assert.equal(plan.headerProposal.changed.length,3)
    assert.equal(plan.headerProposal.applied,false)
    assert.deepEqual(plan.items.find(x=>x.id==='payment-confirmation').mismatches,[1])
    assert.ok(plan.reviewFirst.includes('reset-lifecycle'))
    assert.ok(plan.reviewFirst.includes('record-ownership'))
    assert.equal(plan.items.find(x=>x.id==='record-ownership').status,'review related evidence')
    assert.equal(security.structuredContent.owaspMatrix.length,4);
    assert.equal(security.structuredContent.owaspMatrix.flatMap(matrix=>matrix.categories).length,40);
    assert.ok(security.structuredContent.findings.some(f=>f.id==='unscoped-record-read'));
    const fde=await client.callTool({name:'review_fde',arguments:{source_type:'folder',source:resolve('examples/demo-app'),description:'AI invoicing SaaS',journeys:['create invoice']}});
    assert.ok(fde.structuredContent.controls.some(c=>c.id==='rate-limits'));
    const product=await client.callTool({name:'review_product_engineering',arguments:{source_type:'folder',source:resolve('examples/demo-app'),description:'Invoicing for freelancers and agencies',audiences:['freelancers','agencies']}});
    assert.ok(product.structuredContent.audiencePaths.some(a=>a.audience==='agencies'&&a.status==='path not found'));
    const compared=await client.callTool({name:'compare_audit_reports',arguments:{before:review.structuredContent,after:review.structuredContent}});
    assert.equal(compared.structuredContent.counts.introduced,0);
  }finally{await client.close();}
});
