export function readInvoice(records,session,id){
 return records.find(invoice=>invoice.id===id && invoice.tenantId===session.tenantId)?.marker??null;
}
export function paymentAccepted(invoice,amount){return amount>0 && amount<=invoice.total}
export function total(lines){return lines.reduce((n,line)=>n+line.price*line.units,0)}
export function applyPayment(receipts,key){receipts.add(key);return receipts.size}
export const tools={send_invoice:{execute:async({invoice},ctx)=>{
 if(!ctx.permission || !ctx.humanApproval)return false;
 return ctx.enqueue(invoice.id);
}}};
export function sendInvoice(queue,invoice){return queue.add('deliver-invoice',invoice)}
export function deliveryMessage(state){
 if(state==='failed')return 'failed';
 if(state==='queued')return 'queued';
 return state==='sent'?'Invoice sent':'pending';
}
export function register(router,db,bucket,cache,vector){
 router.get('/api/invoices',ctx=>db.invoice.findMany({where:{tenantId:ctx.tenantId}}));
 router.get('/api/invoices/export',ctx=>ctx.toCsv(ctx.invoices));
 return (invoice,tenantId)=>[bucket.putObject(tenantId,invoice),cache.set(tenantId,invoice),vector.retrieve({tenantId,invoice})];
}
export const policy={checkpoint:true,deduplicate:true,waitForReceipt:true,retry:true,rejectStale:true};
export function render(audience){
 if(audience==='Freelancer')return `<!doctype html><html lang="en"><title>Invoices</title><main>
  <h1>Invoices</h1>
  <button onclick="document.querySelector('section').hidden=false">Create invoice</button>
  <section hidden><h2>New invoice</h2><button onclick="document.querySelector('output').textContent='Draft saved'">Save draft</button></section>
  <output role="status"></output></main></html>`;
 const label=audience==='Freelancer'?'Create invoice':'Invite team';
 return '<!doctype html><html lang="en"><title>Invoices</title><main><h1>Invoices</h1><button onclick="document.querySelector(\'output\').textContent=this.textContent+\' complete\'">'+label+'</button><output role="status"></output></main></html>';
}

export function meter(usage,key,done){if(done)usage.add(key);return usage.size}
export function retrieve(vector,tenantId){return vector.filter(item=>item.tenantId===tenantId)}

export function renderDelivery(){
 return '<!doctype html><html lang="en"><title>Mail</title><style>*{box-sizing:border-box}body{margin:0;font:18px Arial;color:#18191c;background:#f6f5f1;padding:36px}main{border:1px solid #dedbd4;background:white;border-radius:18px;padding:32px;box-shadow:0 8px 25px #1111}small,b{font:600 14px monospace;letter-spacing:1px}h1{font-size:36px;letter-spacing:-1.5px;margin:26px 0 8px}p{margin:0 0 30px;color:#655e55}button{font:bold 16px Arial;color:white;background:#1b1b1b;border:0;padding:15px 21px;border-radius:10px}output{margin-left:24px;font-weight:bold}aside{margin-top:20px;border-radius:12px;background:#201b1a;color:#fff0de;padding:20px 24px;display:flex;justify-content:space-between;align-items:center}b{color:#ff955d}</style><main><small>DEMO STUDIO / OUTBOX</small><h1>Invoice #1042</h1><p>Design services &nbsp; &middot; &nbsp; $1,240.00</p><button id="send">Send invoice</button><output role="status">Draft</output></main><aside><b>MOCK MAIL PROVIDER</b><span id="receipt">Idle</span></aside><script>'
  +deliveryMessage.toString()+';'+sendInvoice.toString()+';'
  +'const display=state=>document.querySelector("output").textContent=deliveryMessage(state);'
  +'const queue={add:()=>{const receipt=document.getElementById("receipt");receipt.textContent="Queued / no receipt";window.rejectMail=()=>{receipt.textContent="Rejected";display("failed")};window.ackMail=()=>{receipt.textContent="Delivered";display("sent")};return "queued"}};'
  +'document.querySelector("#send").onclick=()=>display(sendInvoice(queue,{id:1}));'
  +'<\/script></html>';
}

export async function processIntent(key,state,service,replay){
 if(replay&&(!state.durable.has('one')||!policy.retry))return;
 if(policy.checkpoint)state.durable.set('one',key);
 state.screen=policy.waitForReceipt?'pending':'completed';
 try{
  await service.call(key,policy.deduplicate?'one':null,replay);
  state.screen='completed';
 }catch{if(policy.waitForReceipt)state.screen='retry'}
}
export function applyEvent(state,version){
 if(!policy.rejectStale||version>=state.revision)state.revision=version;
}
