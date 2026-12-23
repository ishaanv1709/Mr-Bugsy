import {productOutcomes} from './operational-review.js'
import {productEvidence} from './product-evidence.js'
const strip=html=>html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const getTitle=html=>(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').trim();
const getH1=html=>(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||'').replace(/<[^>]+>/g,' ').trim();
const getMeta=html=>(html.match(/<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']+)/i)?.[1]||'').trim();
const has=(text,re)=>re.test(text);

export function reviewProduct({files=[],pages=[],description='',audiences=[],journeys=[],sourceType='folder'}){
  const recorded=productOutcomes(files)
  files=files.filter(f=>!['bugsy-evidence.json','bugsy-tools.json'].includes(f.path))
  const localHome=files.filter(f=>!/(?:^|\/)(?:tests?|__tests__|fixtures?|examples?|storybook)\//i.test(f.path)&&/(^|\/)(?:index|home|landing|\+?page)\.(?:html?|tsx|jsx|vue|svelte|mdx|astro)$/i.test(f.path))
    .sort((a,b)=>a.path.split('/').length-b.path.split('/').length)[0];
  const publicHome=pages.find(p=>p.status>0&&p.html);
  const home=publicHome?{label:publicHome.url,html:publicHome.html}:localHome?{label:localHome.path,html:localHome.content}:null;
  const html=home?.html||'';
  const title=getTitle(html),headline=getH1(html),meta=getMeta(html);
  const visible=strip(html.replace(/<!--[^]*?-->/g,'').replace(/^\s*\/\/.*$/gm,''));
  const pageText=pages.map(p=>({label:p.url,text:strip(p.html||'')}));
  const fileText=files.map(f=>({label:f.path,text:strip(f.content.replace(/^\s*\/\/.*$/gm,'').replace(/\/\*[^]*?\*\//g,''))}));
  const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||html;
  const actionsIn=markup=>[...markup.matchAll(/<(?:a|button)\b([^>]*)>([\s\S]*?)<\/(?:a|button)>/gi)].slice(0,40).filter(m=>!/(?:^|\s)disabled(?:\s|=|$)|aria-disabled=["\x27]true/i.test(m[1])).map(m=>({text:strip(m[2]).slice(0,80),href:m[1].match(/href=["']([^"']+)/i)?.[1]||null})).filter(x=>x.text);
  const links=actionsIn(html);
  const likelyAction=x=>x.href!=='#'&&!/^javascript:/i.test(x.href||'')&&/start|install|try|sign.?up|register|book|demo|create|join|request access|get access/i.test(x.text);
  const cta=actionsIn(main).find(likelyAction)||links.find(likelyAction);
  const entryRoutes=links.filter(x=>x.href&&/start|install|try|sign.?up|register|book|demo|create|join|request access|get access|pricing|plans|docs|help/i.test(x.text)).slice(0,12).map(link=>{
    let resolved=null;
    try{resolved=new URL(link.href,home?.label?.startsWith('http')?home.label:'https://local.invalid').href;}catch{}
    const sampled=pages.find(page=>page.url===resolved);
    return {label:link.text,url:resolved,status:sampled?.status>=400?'sampled route returned error':sampled?.status>0?'sampled route loaded':'not visited',httpStatus:sampled?.status||null};
  });
  const detail=productEvidence({html,label:home?.label,files,pages,description,audiences})
  const audiencePaths=detail.paths
  const allText=[visible,...pageText.map(x=>x.text),...fileText.map(x=>x.text)].join(' ');
  const signals={signup:has(allText,/sign.?up|register|create account|start free/i),pricing:has(allText,/[$€£₹]\s*\d|per (?:month|year|seat)|free (?:trial|plan|forever)|contact sales|billed (?:annually|monthly)/i),help:has(allText,/help center|support|contact|faq/i),trust:has(allText,/privacy|security|testimonial|case study|customer story/i),emptyState:has(allText,/empty state|no results|nothing here|is empty.{0,160}(?:import|create|add)|create your first/i),errorRecovery:has(allText,/try again|retry|reset password|forgot password|contact support/i),mobileViewport:has(html,/<meta[^>]*name=["']viewport["']/i),formLabels:has(html,/<label\b|aria-label=/i),sampleData:has(allText,/sample data|example project|demo workspace|try with example|prefilled/i),activationEvent:has(allText,/first[_ -]?(?:value|result|output)|activation[_ -]?event|project[_ -]?created|onboarding[_ -]?complete/i),progressSave:files.some(f=>/draft/i.test(f.content)&&/Storage\.getItem/.test(f.content)&&/Storage\.setItem/.test(f.content))||has(allText,/save draft|draft saved|resume (?:your )?draft|autosave|resume setup|continue where|saved progress/i),invite:has(allText,/invite teammate|invite member|share with team|add collaborator/i),limits:has(allText,/usage limit|credit limit|trial ends|cancel anytime|no credit card|per seat/i),cancel:has(allText,/cancel subscription|manage subscription|delete account|export data/i),feedback:has(allText,/send feedback|report a problem|request a feature|contact support/i)};
  const checks=[
    {id:'promise',title:'Clear promise at first glance',status:headline?'signal found':'missing evidence',evidence:headline?home.label:null,detail:headline||'No homepage headline found.',acceptance:'A first-time visitor can say what the product does and for whom after five seconds.'},
    {id:'entry',title:'Obvious starting action',status:cta?'signal found':'missing evidence',evidence:cta?home.label:null,detail:cta?`${cta.text}${cta.href?` → ${cta.href}`:''}`:'No clear signup, trial, or demo action found.',acceptance:'The primary audience can begin the intended journey from the first screen.'},
    {id:'pricing',title:'Cost and plan clarity',status:signals.pricing?'signal found':'not verified',evidence:signals.pricing?'sampled pages or source':null,detail:signals.pricing?'Pricing-related text found; clarity still needs a user check.':'No pricing or plan signal found in the sample.',acceptance:'A visitor can tell the price, trial limits, and what happens after the trial.'},
    {id:'trust',title:'Trust before commitment',status:signals.trust?'signal found':'not verified',evidence:signals.trust?'sampled pages or source':null,detail:signals.trust?'Trust-related text found; credibility not assessed.':'No privacy, security, case study, or testimonial signal found.',acceptance:'A buyer can find concrete proof and data-handling information before signup or purchase.'},
    {id:'mobile',title:'Mobile presentation',status:signals.mobileViewport?'signal found':'not verified',evidence:signals.mobileViewport?home?.label:null,detail:signals.mobileViewport?'Viewport declaration found; layout not visually verified.':'No viewport declaration found in sampled homepage.',acceptance:'The primary journey can be completed on a narrow viewport with no hidden controls.'},
    {id:'accessibility',title:'Form accessibility',status:signals.formLabels?'signal found':'not verified',evidence:signals.formLabels?home?.label:null,detail:signals.formLabels?'A label signal was found; association and keyboard behavior are unverified.':'No label signal found on the sampled homepage.',acceptance:'Every input has an accessible name, useful errors, and keyboard access.'},
    {id:'first-value',title:'First useful result after signup',status:signals.activationEvent?'signal found':'not verified',evidence:signals.activationEvent?'sampled pages or source':null,detail:signals.activationEvent?'A first-value or activation signal exists; task completion is unverified.':'No first-value event or outcome signal found in the sample.',acceptance:'A new user completes one meaningful result in the first session; measure the step and elapsed time.'},
    {id:'empty-state',title:'Useful first empty state',status:signals.emptyState||signals.sampleData?'signal found':'not verified',evidence:signals.emptyState||signals.sampleData?'sampled pages or source':null,detail:signals.emptyState||signals.sampleData?'Empty-state or sample-data signal found; usefulness is unverified.':'No guided first action, sample data, or useful empty-state signal found.',acceptance:'A new account immediately sees a concrete next action or a safe example that demonstrates value.'},
    {id:'progress-recovery',title:'Setup progress recovery',status:signals.progressSave?'signal found':'not verified',evidence:signals.progressSave?'sampled pages or source':null,detail:signals.progressSave?'Progress-save signal found; recovery is unverified.':'No save or resume signal found for interrupted setup.',acceptance:'A user who leaves mid-setup can return without losing completed work.'},
    {id:'plan-limits',title:'Trial and usage limits explained',status:signals.limits?'signal found':'not verified',evidence:signals.limits?'sampled pages or source':null,detail:signals.limits?'Limit or trial text found; accuracy is unverified.':'No clear trial, credit, seat, or cancellation terms found in the sample.',acceptance:'A buyer can explain what is included, when billing begins, and what happens at a limit.'},
    {id:'feedback-loop',title:'Feedback at the point of friction',status:signals.feedback?'signal found':'not verified',evidence:signals.feedback?'sampled pages or source':null,detail:signals.feedback?'Feedback or contact signal found; response quality is unverified.':'No clear feedback or problem-report path found.',acceptance:'A blocked user can report the exact step and receive a support path.'}
  ];
  checks.push(...detail.checks)
  const missingExit=checks.filter(c=>['cancel','export','portability'].includes(c.id)&&c.status!=='signal found')
  checks.push({id:'cancel-export',title:'Exit and data portability',status:missingExit.length?'not verified':'signal found',
    detail:missingExit.length?'Review the separate paths for '+missingExit.map(c=>c.id).join(', ')+'.':'Three distinct capabilities signaled. Completion remains unverified.',
    acceptance:'Complete both cancellation and data export on a disposable account. Reopen the exported records.'})
  for(const [basic,specific] of [['pricing','billing-interval'],['empty-state','state-empty'],['trust','trust-order'],['plan-limits','limit-outcome']]){
    const cue=checks.find(c=>c.id===specific)
    if(cue.status==='needs review'||cue.status==='needs next action')Object.assign(checks.find(c=>c.id===basic),{status:cue.status,detail:cue.detail,evidence:cue.evidence})
  }
  const funnel=[
    {stage:'Discover',status:headline?'message signal':'unverified',proof:headline||null},
    {stage:'Choose audience path',status:audiencePaths.length&&audiencePaths.every(x=>x.status==='visible path')?'paths signaled':'needs review',proof:audiencePaths.filter(x=>x.status!=='visible path').map(x=>x.audience)},
    {stage:'Start',status:cta?'entry signal':'unverified',proof:cta?.text||null},
    {stage:'Reach first value',status:signals.emptyState?'activation copy signal':'not executed',proof:null},
    {stage:'Pay or upgrade',status:signals.pricing?'pricing signal':'not executed',proof:null},
    {stage:'Recover and return',status:signals.errorRecovery?'recovery copy signal':'not executed',proof:null}
  ];
  const opportunities=recorded.filter(c=>c.status==='receipt mismatch').map(c=>({
    title:c.title,priority:'high',rank:110,effort:'medium',evidence:c.evidence+' · '+c.detail,change:c.acceptance,acceptance:c.acceptance,confidence:'recorded mismatch, provenance unverified'
  }));
  for(const audience of audiencePaths.filter(x=>x.status!=='visible path'))opportunities.push({priority:'high',rank:audience.status==='broken path'?100:88,title:`Give ${audience.audience} a visible homepage path`,evidence:[home?.label||'No homepage sample',audience.destination].join(' · '),change:`Add a specific use case, outcome, or audience route for ${audience.audience}.`,acceptance:audience.acceptance,confidence:'hypothesis from sampled copy'});
  for(const c of detail.checks.filter(c=>!['signal found','not verified'].includes(c.status))){
    opportunities.push({rank:c.rank,effort:c.effort,title:c.title,priority:c.rank>=80?'high':'medium',evidence:c.evidence,change:c.status==='broken destination'?'Repair the destination and confirm it loads. '+c.detail:c.detail,acceptance:c.acceptance,confidence:c.status==='broken destination'?'sampled destination':'hypothesis from sampled interface'})
  }
  for(const check of checks.filter(x=>!x.rank&&(x.status==='missing evidence'||x.status==='not verified')))opportunities.push({priority:check.id==='entry'||check.id==='promise'?'high':'medium',title:check.title,evidence:check.evidence||'No signal in sample',change:check.detail,acceptance:check.acceptance,confidence:'missing evidence'});
  if(detail.checks.find(c=>c.id==='state-empty')?.status==='not verified'&&signals.emptyState===false){
    const missing=opportunities.find(o=>o.title==='Useful first empty state')
    if(missing)missing.change='Show a first action on the empty screen and give an example of the result.'
  }
  for(const c of detail.checks.filter(c=>c.id==='help'&&c.status==='not verified'))
    opportunities.push({title:c.title,priority:'medium',evidence:c.evidence,change:'Offer a visible help link near the interrupted action.',acceptance:c.acceptance,confidence:'missing evidence'})
  const rank=o=>o.rank??(o.priority==='high'?75:35)
  opportunities.sort((a,b)=>rank(b)-rank(a))
  for(const o of opportunities){
    o.impact=o.priority==='high'?'May block a customer outcome':'May add friction'
    o.effort??=/route|path|recover|export|billing/i.test(o.title)?'medium':'small'
    o.estimate='Heuristic. Confirm implementation effort before planning.'
  }
  const journeyTests=(journeys.length?journeys:['signup','first useful result','upgrade','recover']).map(name=>{
    const route=entryRoutes.find(item=>item.label.toLowerCase().includes(name.toLowerCase())||item.url?.toLowerCase().includes(name.toLowerCase().replace(/\s+/g,'-'))) || null;
    return {name,status:'not executed',candidateEntrance:route?.url||null,test:`Use a disposable staging account to complete ${name}; record time, confusion, first failure, and recovery.`,success:`The user completes ${name} and understands what changed.`};
  });
  const decisionMap=[
    {question:'Who is this for?',evidence:audiencePaths.map(path=>({audience:path.audience,status:path.status,dedicatedPath:path.dedicatedPath})),verification:'Ask a first-time visitor from each named audience to state the intended outcome after seeing the homepage.'},
    {question:'What can I do first?',evidence:cta?{label:cta.text,destination:cta.href}:null,verification:'A fresh visitor can locate and complete the first useful action without founder guidance.'},
    {question:'What happens if I pay or need help?',evidence:{pricingSignal:signals.pricing,helpSignal:signals.help},verification:'A buyer can explain plan limits and a blocked user can find a recovery path.'}
  ];
  const activationPlan={event:'first meaningful customer outcome',status:signals.activationEvent?'instrumentation or copy signal found':'not verified',recommendedSteps:['signup completed','setup started','first useful output created','second session started','paid intent or upgrade'],reviewQuestions:['What result convinces each audience this product works?','Where does a new account stop before that result?','Does an empty account show a next action or relevant example?','Can an interrupted user resume?'],evidence:'Source and page text only; no user events or completion rates were observed.'};
  return {kind:'product_engineering_review',recorded,firstPriority:opportunities[0]??null,debt:opportunities.slice(0,25),interfaceScope:detail.scope,createdAt:new Date().toISOString(),sourceType,brief:description,scope:{files:files.length,pages:pages.length,homepage:home?.label||null,method:'Read-only copy, route, and interface-signal review; user comprehension and task success require hands-on validation.'},message:{title,headline,meta,primaryAction:cta||null},audiencePaths,entryRoutes,decisionMap,checks,funnel,activationPlan,journeyTests,opportunities:opportunities.slice(0,18),summary:{unservedAudiences:audiencePaths.filter(x=>x.status!=='visible path').length,highPriorityOpportunities:opportunities.filter(x=>x.priority==='high').length,decision:'Validate key user journeys with target customers before launch'},limitations:['Text presence is a signal, not proof of clarity or conversion.','Client-rendered pages are sampled; authenticated experiences require staging journeys.']};
}
