import * as app from './app/invoice.mjs';
import {chromium} from 'playwright';
import {browserExecutable} from '../../browser.js';
import {writeFile} from 'node:fs/promises';
let browser;
export async function page(audience){
 browser??=await chromium.launch({executablePath:browserExecutable(),headless:true,timeout:10000});
 const context=await browser.newContext({offline:true,viewport:{width:680,height:420},serviceWorkers:'block'});
 await context.route('**/*',r=>r.abort());
 const tab=await context.newPage();
 await tab.setContent(app.render(audience));
 return tab;
}
export async function close(){await browser?.close()}
export function ownership(resource){
 if(resource!=='invoice')throw Error('Unknown resource '+resource);
 const marker='demo-123';
 const read=tenantId=>app.readInvoice([{tenantId:'A',id:1,marker}],{tenantId},1);
 return {marker,owner:read('A'),other:read('B')};
}
export async function approval(name){
 const run=(permission,humanApproval)=>app.tools[name].execute({invoice:{id:1}},{permission,humanApproval,enqueue:()=>true});
 return Promise.all([run(false,true),run(true,false),run(true,true)]);
}
export async function delivery(){

 const tab=await page('Agency');
 try{
  await tab.setContent(app.renderDelivery());
  await tab.getByRole('button',{name:'Send invoice'}).click({timeout:2500});
  const status=tab.getByRole('status');
  const text=await status.innerText();
  await writeFile('pending.png',await tab.screenshot());
  console.log('Observed pending screen = '+text);
  await tab.evaluate(()=>window.rejectMail());
  const failure=await status.innerText();
  await tab.getByRole('button').click();
  await tab.evaluate(()=>window.ackMail());
  const confirmation=await status.innerText();
  return [text==='Invoice sent'?'sent':text,failure,confirmation==='Invoice sent'?'sent':confirmation];
 }finally{await tab.context().close()}
}
export async function recovery(name){
 const state={ledger:[],durable:new Map(),screen:'draft',revision:0};
 const services={
  async call(key,ref,replay){
   const commit=()=>{if(!ref||!state.ledger.includes(ref))state.ledger.push(ref)};
   if(replay){commit();state.revision=2;return}
   if(['job','partial','integration'].includes(key))commit();
   const faults={payment:'provider down',job:'ack lost',email:'delivery failed',onboarding:'interrupted',database:'connection lost',integration:'event delayed',ai:'timeout',partial:'second step failed'};
   if(!faults[key])throw Error('Unknown mock');
   throw Error(faults[key]);
  }
 };
 await app.processIntent(name,state,services,false);
 const preserved=state.durable.has('one');
 const honest=state.screen!=='completed';
 await app.processIntent(name,state,services,true);
 if(name==='integration')app.applyEvent(state,1);
 return {preserved,honest,recovered:state.screen==='completed'&&state.revision===2&&state.ledger.length===1};
}
export async function business(name){
 if(name==='Usage metering'){
  const usage=new Set();app.meter(usage,1,true);
  return {valid:app.meter(usage,1,true)===1,invalid:app.meter(usage,2,false)>1};
 }
 if(name==='Tool permissions'){
  const [denied,unapproved,allowed]=await approval('send_invoice');
  return {valid:allowed,invalid:denied||unapproved};
 }
 if(name==='Scoped retrieval'){
  const records=app.retrieve([{tenantId:'A'},{tenantId:'B'}],'A');
  return {valid:records.some(r=>r.tenantId==='A'),invalid:records.some(r=>r.tenantId==='B')};
 }
 if(name==='Invoice totals'){
  const sum=app.total([{price:19,units:3},{price:1,units:2}]);
  return {valid:sum===59,invalid:sum===20};
 }
 if(name==='Payment reconciliation'){
  const keys=new Set();
  const first=app.applyPayment(keys,'receipt');
  return {valid:first===1,invalid:app.applyPayment(keys,'receipt')!==1};
 }
 if(name==='Invoice ownership'){
  const {marker,owner,other}=ownership('invoice');
  return {valid:marker===owner,invalid:other===marker};
 }
 if(name==='Payment must never exceed invoice total')return {valid:app.paymentAccepted({total:5},5),invalid:app.paymentAccepted({total:5},6)};
 throw Error('Unimplemented business rule '+name);
}
