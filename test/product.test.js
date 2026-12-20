import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/analyze.js';
import { reviewProduct } from '../src/product.js';

test('local landing copy exposes a missing audience',()=>{
  const files=[{path:'src/app/page.tsx',content:'<h1>Invoices for freelancers</h1><p>Start free</p>'}];
  const report=analyze({pages:[],files,description:'Invoices for freelancers and agencies',audiences:['freelancers','agencies'],journeys:[],mode:'folder'});
  const gap=report.findings.find(f=>f.id==='audience-gap');
  assert.ok(gap);
  assert.equal(gap.evidence,'src/app/page.tsx');
  assert.match(gap.detail,/agencies/);
});

test('focused product review identifies an unserved second audience',()=>{
  const files=[{path:'src/app/page.tsx',content:'<h1>Invoices for freelancers</h1><a href="/signup">Start free</a>'}];
  const report=reviewProduct({files,description:'Invoicing for freelancers and agencies',audiences:['freelancers','agencies']});
  assert.equal(report.audiencePaths.find(a=>a.audience==='agencies').status,'path not found');
  assert.equal(report.message.primaryAction.text,'Start free');
  assert.ok(report.opportunities.some(x=>x.title.includes('agencies')));
});

test('product review exposes first-value and recovery gaps without claiming user drop-off',()=>{
  const report=reviewProduct({files:[{path:'src/app/page.tsx',content:'<h1>Team analytics</h1><a href="/signup">Start free</a>'}],description:'Team analytics SaaS'});
  assert.equal(report.checks.find(item=>item.id==='first-value').status,'not verified');
  assert.equal(report.checks.find(item=>item.id==='progress-recovery').status,'not verified');
  assert.equal(report.activationPlan.status,'not verified');
  assert.match(report.activationPlan.evidence,/no user events/);
});
