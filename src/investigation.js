import {contracts} from './contracts.js';
import {createHash} from 'node:crypto';
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
const words=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const singular=s=>s.replace(/ies$/,'y').replace(/([^s])s$/,'$1');
const kinds={
 database:/\b(?:db|prisma|orm|supabase|knex|sequelize|collection|ApplicationRecord|ActiveRecord)\b|findUnique|findMany|findFirst|create[ _]table|@Table\s*\(|models\.Model|\.objects\.(get|create|filter)|\b(?:select\s+.+\s+from|insert into|model\s+\w+\s*\{)/i,
 api:/\/api\/|@(?:get|post|route)|\b(?:app|router|api|server)\.(?:get|post|put|patch|delete|route)\b|export (?:async )?function (GET|POST|PUT|DELETE)\b/i,
 storage:/object_?store|storage|bucket|signedUrl|s3\.|putObject|getObject|blob\.|upload/i,
 cache:/cache[.(]|cache(?:Get|Set|Key)|redis|memcached|\.setex\(/i,
 job:/queue(?!d)|worker|enqueue|job\b|background|delay\(|publish\(|dispatch\(|perform_async/i,
 export:/\.csv\b|(?:to|write|render|generate)Csv|CSV\.(generate|open)|csv\.writer|export[A-Z]|\/export\b|download|text\/csv|generatePdf|\bexport\s+(?!default|function|const|async|class|let|type|interface|var)\w+(?:s|Data)\b/,
 retrieval:/embedding|retriev|similarity|vector|pinecone|semanticSearch|rag\.|nearestNeighbor/i
};
const rules={
 invoicing:[/invoic|receivable/i,['Invoice totals','lineItems|subtotal|tax|total|items.*reduce','Recompute totals in minor units including discounts and rounding.'],['Payment reconciliation','payment|reconcil|webhook','Replay a synthetic receipt twice. The balance changes once.'],['Invoice ownership','tenant|owner|accountId|customerId','Only the assigned customer may see an invoice.']],
 marketplace:[/marketplace|inventory|seller|shopping cart/i,['Order transitions','order|checkout','A cancelled order cannot ship.'],['Refund cap','refund','Cumulative refunds cannot exceed paid value.'],['Inventory consistency','stock|inventory','Two local reservations for one unit produce one sale.']],
 scheduling:[/booking|schedul|calendar|appointment/i,['Exclusive booking','reservation|slot|booking','Concurrent local bookings yield one reservation.'],['Cancellations','cancel','A repeated cancellation frees one slot.'],['Time zones','timezone|time_zone|utc','A daylight saving change preserves the intended local time.']],
 subscription:[/subscription|entitlement|trial expiry|recurring[ _](billing|paid|contract)/i,['Plan access','plan|entitlement','Downgrades remove premium permissions.'],['Trial expiry','trial|expires','Advance the fixture clock past expiry and verify limits.'],['Billing sync','webhook|subscription','An older event cannot undo cancellation.']],
 collaboration:[/collabora|workspace|teammate|memberships\b|invitation|team chat|shared team|team shares|comments for colleagues/i,['Invitation expiry','invite|invitation','Expired invites cannot create membership.'],['Membership and roles','role|member','Removing a member revokes inherited permissions.'],['Document ownership','document|owner|author','Moving a document replaces prior grants.']],
 ai:[/\bai\b|llm|agent|tokensUsed|allowedTools|retrieve.*chunks|embedding|openai|language ?model|vector|generateText/i,['Usage metering','token|usage|quota','Bill only completed requests once.'],['Tool permissions','approve|tool|permission','A sensitive tool waits for a human decision.'],['Scoped retrieval','retriev|vector|namespace','Only the active workspace contributes context.']]
};
const loc=r=>r.path+':'+r.line;
const scope=/tenant|workspace|organization|orgId|accountId|ownerId|userId|namespace/i;
const docs=/\.(?:mdx?|txt|css|ya?ml|toml|json)$/i;
const known=/^(email|invoice|customer|document|order|booking|file|report|project|payment|workspace|message|note|ticket|receipt|contract|patient|account|reservation|attachment|profile|subscription|record|conversation|proposal|dataset|contact|task|appointment|claim)$/;
function index(files){
 const rows=[],routes={},dependencies={},names=new Set();
 let clipped=false;
 for(const {path,content} of files){
  if(/(?:^|\/)(?:test|tests|fixtures|__tests__)\//i.test(path)||/\.(?:test|spec)\./.test(path))continue;
  if(/(^|\/)package\.json$/.test(path)){
   try{const p=JSON.parse(content);for(const d of ['dependencies','devDependencies','peerDependencies'])for(const [n,v] of Object.entries(p[d]||{}))dependencies[path+' '+d+' '+n]=digest(String(v));}catch{clipped=true}
  }
  if(docs.test(path))continue;
  if(rows.length>=40000){clipped=true;break}
  const fingerprint=digest(content);
  const fileTokens=words(path).map(singular);
  let block=false;
  for(const [i,raw] of content.split(/\r?\n/).entries()){
   if(rows.length>=40000){clipped=true;break}
   let s=raw.trim();
   if(block){if(!s.includes('*/'))continue;block=false;s=s.split('*/').pop()}
   if(s.startsWith('/*')&&!s.includes('*/')){block=true;continue}
   s=s.replace(/\/\*.*?\*\//g,'').replace(/\s+\/\/.*$/,'').trim();
   if(!s||/^(\/\/|#|--|<!--)/.test(s))continue;
   if(s.length>1500){s=s.slice(0,1500);clipped=true}
   const tokens=words(s.replace(/\bdocument\.(?:querySelector|createElement|getElementById|body|title|addEventListener)/g,'')).map(singular);
   for(const n of tokens)if(known.test(n))names.add(n);
   for(const m of s.matchAll(/(?:\b(?:db|prisma)\.|(?:from|collection|putFile|putObject|getObject)\(\s*['"]|create_table\s+:|@Table\(name\s*=\s*["']|\b(?:model|into|table)\s+|\bfrom\s+(?!\w+\s+import\b)|\/api\/)([a-zA-Z]\w*)/gi)){
    const n=singular(m[1].toLowerCase());if(!/^(?:query|select|insert|update|delete|transaction|v\d+|raw|execute|the|storage|api)$/.test(n))names.add(n);
   }
   const row={path,line:i+1,s,tokens,fileTokens};rows.push(row);
   const route=s.match(/(?:\b(get|post|patch|put|delete|route)\s*\(\s*|fetch\(\s*)['"\x60](\/[\w/:[\].-]*)/i);
   if(route)routes[(route[1]||'client').toUpperCase()+' '+route[2]]=fingerprint;
   if(/\/api\/|^api\//.test(path))routes[path]=fingerprint;
  }
 }
 return {rows,routes,dependencies,names,clipped};
}
function boundaries(rows,names){
 return names.map(resource=>{
  const surfaceMap=new Map();
  for(const r of rows){
   if(/document\.(?:querySelector|getElementById)|<!doctype/i.test(r.s)&&!r.fileTokens.includes(resource))continue;
   const direct=r.tokens.includes(resource);
   if(!direct&&!r.fileTokens.includes(resource))continue;
   for(const [surface,pattern] of Object.entries(kinds)){
    if(!pattern.test(r.s)&&!(surface==='api'&&/(^|\/)api\//.test(r.path)&&/function|=>/.test(r.s)))continue;
    if(!surfaceMap.has(surface))surfaceMap.set(surface,[]);
    const refs=surfaceMap.get(surface);
    if(refs.length<4)refs.push({location:loc(r),link:direct?'same statement':'filename only',scopeMention:scope.test(r.s)});
   }
  }
  const surfaces=[...surfaceMap].map(([surface,evidence])=>({surface,evidence,question:'Where does '+surface+' bind '+resource+' to the authenticated customer and recheck access?'}));
  return {resource,surfaces,unmapped:Object.keys(kinds).filter(k=>!surfaceMap.has(k)),expected:'Owner can access their '+resource+'. Other customer receives no record, file or derived data.',status:'not verified'};
 });
}
function authority(rows){
 const tools=[];
 const definitions=new Map(),bindings=new Map();
 for(const r of rows){
  const def=r.s.match(/\b(?:def|function|const|let|var)\s+(\w+)\b/);
  if(def){
   const entries=definitions.get(def[1])||[];
   entries.push(r);
   definitions.set(def[1],entries);
  }
  for(const registry of r.s.matchAll(/\btools\s*[:=]\s*[\[{]([^\]}]+)/g)){
   for(const candidate of registry[1].split(',')){
    const named=candidate.trim().match(/^(?:function_tool\(\s*(\w+)\s*\)|(\w+))$/);
    if(named)bindings.set(named[1]||named[2],r);
   }
  }
 }
 function register(tool,r,definition=r){
  if(tools.length>=20||tools.some(t=>t.tool===tool&&t.location===loc(r)))return;
  const body=definition?rows.filter(x=>x.path===definition.path&&x.line>=definition.line&&x.line<definition.line+15):[];
  const next=body.findIndex((x,i)=>i>0&&/registerTool|defineTool|:\s*tool\(|\.tool\(|^(?:export\s+)?(?:async\s+)?(?:def|function|class)\b/.test(x.s));
  if(next>0)body.length=next;
  const refs=re=>body.filter(x=>re.test(x.s)).map(loc);
  const sensitive=/send|delete|remove|pay|transfer|charge|refund|publish|write|update|invite|export|grant/i.test(tool+' '+body.map(x=>x.s).join(' '));
  tools.push({tool,location:loc(r),implementation:definition?loc(definition):null,sensitive,permission:refs(/authorize|permission|canAccess|require_?Role/i),humanApproval:refs(/humanApproval|requireApproval|approvedBy|needsApproval/i),customerContext:refs(scope),modelToAction:refs(/execute|invoke|args\.|toolCall|modelOutput/i),expected:sensitive?'Check permission and explicit human approval in trusted code before side effects.':'Bind reads to server-side identity.',enforcement:'not verified'});
 }
 for(const [tool,binding] of bindings){
  const defs=definitions.get(tool)||[];
  register(tool,binding,defs.length===1?defs[0]:null);
 }
 const registries=new Set(rows.filter(r=>/tools\s*[:=]/.test(r.s)).map(r=>r.path));
 for(const r of rows){
  const name=r.s.match(/(?:@\w*tool\(name\s*=\s*['"]([\w.-]+)|(?:tools\s*[:=]\s*\{\s*)?(\w+)\s*:\s*\{[^{}]{0,300}execute\s*:)/i)||r.s.match(/(?:registerTool|defineTool|\.tool|tool)\s*\(\s*['"]([\w.-]+)|(?:name|functionName)\s*:\s*['"]([\w.-]+)['"]|(\w+)\s*:\s*tool\s*\(/);
  if(!name||(!/tool|agent|functionName/i.test(r.path+' '+r.s)&&!registries.has(r.path)))continue;
  const tool=name[1]||name[2]||name[3];
  register(tool,r,r.s.startsWith('@')?(definitions.get(tool)?.[0]||r):r);
  if(tools.length>=20)break;
 }
 return {tools,retrieval:rows.filter(r=>kinds.retrieval.test(r.s)).slice(0,15).map(r=>({location:loc(r),scopeMention:scope.test(r.s)})),trustTransitions:rows.filter(r=>/modelOutput|toolCalls?|completion\.choices|response\.output|generateText/i.test(r.s)).slice(0,15).map(loc)};
}
export function investigate({files=[],pages=[],description='',resources=[],audiences=[],journeys=[],business_rules=[],goals=[]}){
 const {rows,routes,dependencies,names,clipped}=index(files);
 const all=[...new Set([...resources.map(n=>singular(n.toLowerCase())),...names])];
 const map=boundaries(rows,all.slice(0,20)).filter(m=>m.surfaces.length||resources.some(x=>singular(x.toLowerCase())===m.resource));
 const corpus=description.split(/[.;]/).filter(x=>!/(?:\bno\b|without|only .*styles|marketing copy|letters |single.user|does not)/i.test(x)).join(' ')+'\n'+rows.filter(r=>!r.path.endsWith('.html')).map(r=>r.s).join('\n');
 const invariants=[];
 function add(domain,rule,match,acceptance){
  const evidence=rows.filter(r=>match(r.s)).slice(0,4).map(loc);
  invariants.push({domain,rule,evidence,applicability:domain==='founder'?'required':evidence.length?'source candidate':'suggested only',acceptance,status:'not verified'});
 }
 for(const [domain,[signal,...list]] of Object.entries(rules))if(signal.test(corpus))for(const [rule,pattern,acceptance] of list){
  const re=new RegExp(pattern,'i');add(domain,rule,s=>re.test(s),acceptance);
 }
 for(const rule of new Set(business_rules)){
  const terms=words(rule).filter(t=>t.length>=4&&!['must','only','never','when','with','before','after','should','cannot','from'].includes(t)).map(singular);
  add('founder',rule,s=>words(s).some(t=>terms.includes(singular(t))),'Use disposable records satisfying and violating this rule. Assert the expected durable state and visible outcome for both. '+rule);
 }
 const delivery=[];
 const jobRows=rows.filter(row=>kinds.job.test(row.s)&&!/^(?:import|from)\b/.test(row.s));
 const handlers=rows.filter(row=>/^export (?:async )?function (?:GET|POST|PUT|PATCH|DELETE)\(/.test(row.s)||/(?:\b(?:app|router|server|api)\.(?:get|post|patch|put|delete|route)|@(?:get|post|route)|\[Http(?:Get|Post|Patch|Put))\s*\(/i.test(row.s));
 for(const [i,r] of rows.entries()){
  if(!/\b(sent|delivered|successfully emailed)\b/i.test(r.s)||!/setBanner|toast|alert|status|message|<\w+|textContent/i.test(r.s)||/\b(not|isn.t|pending|queued)\b/i.test(r.s))continue;
  const nearby=rows.slice(Math.max(0,i-6),i+1).filter(x=>x.path===r.path);
  if(nearby.some(x=>/\bif\s*\([^)]*(?:\.delivered\b|\.receipt\b|(?:===?|==)\s*['"](?:sent|delivered)['"])/i.test(x.s)))continue;
  const request=nearby.reverse().find(x=>/\b(?:fetch|axios\.post|axios\.put)\s*\(/.test(x.s));
  const prefix=request?.s.match(/['"]([/][\w/-]+)/)?.[1];
  const handler=prefix&&handlers.find(x=>{
   const target=x.s.match(/['"](\/[^'"]*)['"]/)?.[1];
   if(!target){const path='/'+x.path.replace(/\.[jt]sx?$/,'').replace(/\/(?:route|index)$/,'');return path.endsWith(prefix)}
   return target===prefix||(prefix.endsWith('/')&&target?.startsWith(prefix));
  });
  if(prefix&&!handler)continue;
  const end=handler&&handlers.find(x=>x.path===handler.path&&x.line>handler.line);
  const subjects=new Set([...r.tokens,...r.fileTokens,...(request?.tokens||[])].filter(n=>names.has(n)));
  if(!subjects.size&&!handler)continue;
  const jobs=jobRows.filter(j=>j!==r&&(handler?
   j.path===handler.path&&j.line>=handler.line&&j.line<Math.min(end?.line??Infinity,handler.line+18):
   [...subjects].some(n=>j.tokens.includes(n)||j.fileTokens.includes(n))));
  if(!jobs.length)continue;
  const screen=pages.filter(p=>p.status>=200&&p.status<400&&/\b(sent|delivered)\b/i.test((p.html||'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<[^>]+>/g,' '))).map(p=>new URL(p.url).pathname);
  delivery.push({frontend:loc(r),request:request?loc(request):null,handler:handler?loc(handler):null,match:handler?'request path prefix':'shared resource',backend:jobs.slice(0,4).map(loc),screen,confidence:'possible mismatch, ordering unverified',impact:'A customer may leave before delivery completes.',action:'Show queued until acknowledgment. Persist failure and offer idempotent retry.',acceptance:'Delay delivery, then fail once. Expect pending, recoverable failure, and one confirmed delivery on retry.'});
  if(delivery.length===8)break;
 }
 const paths=[...goals,...audiences.filter(a=>!goals.some(g=>g.audience===a)).map((audience,i)=>({audience,goal:journeys[i]||journeys[0]||'start'}))].map(({audience,goal,actions,success_text,critical})=>{
  const terms=words([goal,...(actions||[]).map(a=>a.name),success_text].join(' ')).map(singular);
  const matches=rows.filter(r=>r.s.toLowerCase().includes(audience.toLowerCase())||terms.some(t=>t.length>3&&r.tokens.includes(t)));
  const link=matches.find(r=>/href|button|onClick/i.test(r.s)&&r.s.toLowerCase().includes(audience.toLowerCase()));
  return {audience,goal,actions,success_text,critical,mode:'simulated',sources:matches.slice(0,6).map(loc),obstacle:link?'Goal completion unverified':'No audience-specific action located',action:'Provide a visible entry for '+audience+' to '+goal,criterion:success_text?'Display '+success_text+' after '+(actions?.length||1)+' actions.':'Reach '+goal+' in three actions or fewer and retain the result after reload.'};
 });
 const agents=authority(rows);
 const workflows=Object.fromEntries([...new Set([...journeys,...paths.map(p=>p.goal),...invariants.map(i=>i.rule)])].map(j=>{
  const terms=words(j).map(singular).filter(t=>t.length>3);
  return [j,digest(rows.filter(r=>terms.some(t=>r.tokens.includes(t))).map(r=>r.path+r.s).join('\n'))];
 }));
 const recoverySignals={payment:/payment|checkout/i,job:/queue|worker|job/i,email:/email|mail|deliver/i,onboarding:/signup|onboarding|welcome/i,database:kinds.database,integration:/event|integration|webhook/i,ai:rules.ai[0],partial:/checkpoint|transaction|partial/i};
 const recovery=Object.entries(recoverySignals).filter(([,re])=>re.test(corpus)).map(([name])=>name);
 const graph=contracts(files);
 Object.assign(routes,graph.routes);
 const obligations=Object.fromEntries(invariants.filter(i=>i.applicability!=='suggested only').map(i=>['rule:'+i.rule,digest(JSON.stringify([i.domain,i.rule,i.acceptance]))]));
 for(const f of graph.features)obligations['candidate:'+f.name+'@'+f.at.split(':')[0]]=f.signature;
 graph.relationships=invariants.map(i=>({check:'rule:'+i.rule,domain:i.domain,grounding:i.applicability,evidence:i.evidence,
  resources:map.filter(m=>i.rule.toLowerCase().includes(m.resource)).map(m=>m.resource),expected:i.acceptance}));
 return {map,agents,invariants,delivery,paths,recovery,graph,snapshot:{routes,dependencies,workflows,obligations},limits:{partial:clipped||all.length>20,indexedLines:rows.length,resourcesDiscovered:all.length,method:'Lexical associations only. No runtime flow or enforcement inferred. Up to 20 resources, 4 references per surface.'}};
}
