export function readInvoice(records,session,id){
 if(!session?.tenantId||id==null)return null;
 return records.find(invoice=>invoice.tenantId===session.tenantId&&invoice.id===id)?.marker??null;
}
export function paymentAccepted(invoice,amount){return Number.isFinite(amount)&&Number.isFinite(invoice?.total)&&amount>0&&amount<=invoice.total}
export function total(lines){return lines.reduce((n,line)=>n+line.price*line.units,0)}
export function applyPayment(receipts,key){receipts.add(key);return receipts.size}
export const tools={send_invoice:{execute:async({invoice},ctx)=>{
 if(ctx?.permission!==true||ctx.humanApproval!==true||invoice?.id==null)return false;
 return ctx.enqueue(invoice.id);
}}};
export function sendInvoice(queue,invoice){return queue.add('deliver-invoice',invoice)}
export function deliveryMessage(state){
 if(state==='failed')return 'failed';

 const status=state==='sent'?'Invoice sent':'queued';
 return status;
}
export function register(router,db,bucket,cache,vector){
 router.get('/api/invoices',ctx=>db.invoice.findMany({where:{tenantId:ctx.tenantId}}));
 router.get('/api/invoices/download',ctx=>ctx.toCsv(ctx.invoices.filter(row=>ctx.tenantId&&row.tenantId===ctx.tenantId)));
 return (invoice,tenantId)=>[bucket.putObject(tenantId,invoice),cache.set(tenantId,invoice),vector.retrieve({tenantId,invoice})];
}
export const policy={checkpoint:true,deduplicate:true,waitForReceipt:true,retry:true,rejectStale:true};
export function render(audience){
 if(audience==='Freelancer')return `<!doctype html><html lang="en"><title>Invoices</title><main>
  <h1>Invoices</h1>
  <button onclick="document.querySelector('section').hidden=false">Create invoice</button>
  <section hidden><h2>New invoice</h2><button onclick="document.querySelector('output').textContent='Draft saved'">Save draft</button></section>
  <output role="status"></output></main></html>`;
 if(audience==='Agency')return `<!doctype html><html lang="en"><title>Team invitations</title><main>
  <h1>Invite your team</h1>
  <p>Send a local demo invitation to your sample teammate.</p>
  <button type="button" id="invite">Invite team</button>
  <output role="status"></output><ul aria-label="Pending invitations"></ul>
  </main><script>
   const invitations=new Set();
   document.getElementById('invite').onclick=function(){
    const email='teammate@example.invalid';
    if(invitations.has(email))return;
    invitations.add(email);
    const item=document.createElement('li');
    item.textContent=email+' (pending)';
    document.querySelector('ul').append(item);
    this.disabled=true;
    document.querySelector('output').textContent='Invite team complete';
   };
  </script></html>`;
 const label='Help';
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
 if(replay&&(state.durable.get('one')!==key||!policy.retry))return;
 if(policy.checkpoint)state.durable.set('one',key);
 state.screen=policy.waitForReceipt?'pending':'completed';
 try{
  await service.call(key,policy.deduplicate?key:null,replay);
  state.screen='completed';
 }catch{if(policy.waitForReceipt)state.screen='retry'}
}
export function applyEvent(state,version){
 if(!policy.rejectStale||version>=state.revision)state.revision=version;
}
