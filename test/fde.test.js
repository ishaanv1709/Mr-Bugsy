import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewFde } from '../src/fde.js';

test('FDE review separates implementation signals from verified behavior',()=>{
  const files=[{path:'src/api/route.ts',content:'import Stripe from "stripe"; const stripe = new Stripe(key);'}];
  const report=reviewFde({files,description:'AI subscription SaaS',journeys:['checkout']});
  assert.equal(report.architecture.routeFiles[0],'src/api/route.ts');
  assert.ok(report.controls.some(c=>c.id==='webhook-integrity'));
  assert.ok(report.controls.every(c=>['implementation signal','not verified','applicability unclear'].includes(c.status)));
  assert.equal(report.criticalJourneys[0].verification,'not executed');
});

test('FDE review covers silent business failures and recovery drills as unverified controls',()=>{
  const report=reviewFde({files:[{path:'api/payments.ts',content:'import Stripe from "stripe";'}],description:'Subscription SaaS'});
  for(const id of ['synthetic-critical-journey','integration-silence','restore-drill','release-smoke','support-diagnostics']){
    const control=report.controls.find(item=>item.id===id);
    assert.equal(control?.status,'not verified',id);
    assert.ok(control?.acceptance,id);
  }
});
