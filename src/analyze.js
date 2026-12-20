const strip = html => html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&(?:nbsp|amp|lt|gt);/g,' ').replace(/\s+/g,' ').trim();
const title = html => (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').trim();
const meta = html => (html.match(/<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']+)/i)?.[1]||html.match(/<meta\s+[^>]*content=["']([^"']+)["'][^>]*name=["']description/i)?.[1]||'').trim();
const has = (text,pattern) => pattern.test(text);
const routes = {signup:/sign.?up|register|create account|get started|start free/i,login:/log.?in|sign.?in/i,pricing:/pricing|plans|subscription/i,docs:/docs|documentation|help center|support/i,contact:/contact|book a demo|talk to sales/i,privacy:/privacy|terms/i};
const issue = (id,area,severity,confidence,title,detail,evidence,action) => ({id,area,severity,confidence,title,detail,evidence,action});

export function analyze({pages=[],files=[],description='',audiences=[],journeys=[],mode}) {
  const findings=[], evidence=[];
  const pageText=pages.map(p=>strip(p.html));
  const allText=pageText.join(' ');
  const source=files.map(f=>`${f.path}\n${f.content}`).join('\n');
  const fileNames=files.map(f=>f.path);
  const home=pages[0];
  const localHome=files.find(f=>/(^|\/)(?:index|home|landing|page)\.(?:html|tsx|jsx|vue|svelte|mdx)$/i.test(f.path));
  const homeCopy=home?.html||localHome?.content||'';
  const homeEvidence=home?.url||localHome?.path||'Homepage not found';
  const add=(...args)=>findings.push(issue(...args));
  const present={};
  for(const [key,regex] of Object.entries(routes)) present[key]=has(allText,regex)||files.some(f=>regex.test(f.path)||regex.test(f.content));
  const routeEvidence=Object.fromEntries(Object.entries(routes).map(([key,regex])=>{const pageIndex=pageText.findIndex(t=>regex.test(t));const file=files.find(f=>regex.test(f.path)||regex.test(f.content));return [key,pageIndex>=0?pages[pageIndex].url:file?.path||null];}));
  if(pages.length){
    for(const page of pages){evidence.push({type:'page',label:page.url,value:page.status?`HTTP ${page.status} · ${title(page.html)||'Untitled'} · ${page.durationMs??'?'} ms`:`Could not load: ${page.error}`});if(page.durationMs>3000)add('slow-page-'+findings.length,'Stress readiness','medium','observed','Slow public page response',`${page.url} took ${page.durationMs} ms for a single GET request.`,page.url,'Profile server and page delivery before testing under load.');}
    if(home.status>=400||!home.status)add('site-unavailable','Journey','critical','observed','Homepage failed to load',`The first page returned ${home.status||'an error'}.`,home.url,'Fix availability before inviting users.');
    if(!title(home.html))add('missing-title','Product','medium','observed','Homepage has no page title','The browser title and search result label are missing.',home.url,'Write a specific title naming the audience and outcome.');
    if(!meta(home.html))add('missing-description','Product','low','observed','No homepage description','Search and social previews have no authored summary.',home.url,'Add a concise description that names the customer and benefit.');
    const h1=[...home.html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(x=>strip(x[1]));
    if(!h1.length)add('missing-h1','Product','medium','observed','The first screen has no clear headline','No H1 was found on the homepage.',home.url,'Add one outcome-focused headline for the primary buyer.');
    if(h1.length>1)add('multiple-h1','Product','low','observed','Multiple primary headlines',`${h1.length} H1 elements were found.`,home.url,'Make the main promise easy to identify.');
    const cta=has(home.html,/<(?:a|button)\b[^>]*>[^<]*(?:get started|start free|try|sign up|book a demo|create account)/i);
    if(!cta)add('no-cta','Journey','high','observed','No clear starting action on the homepage','A common signup or demo CTA was not found in link or button text.',home.url,'Put a specific next action above the fold and repeat it after proof.');
    for(const p of pages){if(p.status>=400)add('broken-page-'+findings.length,'Journey','high','observed','Internal page is broken',`HTTP ${p.status} on ${p.url}`,p.url,'Repair or remove the broken link.');}
    const headers=home.headers;
    if(!headers['content-security-policy'])add('csp','Security','medium','observed','Content Security Policy missing','The homepage response did not include a CSP header.',home.url,'Start with a report-only CSP, then enforce a policy that fits the app.');
    if(!headers['strict-transport-security']&&home.url.startsWith('https:'))add('hsts','Security','low','observed','HSTS header missing','The HTTPS response did not include Strict-Transport-Security.',home.url,'Enable HSTS after verifying all subdomains support HTTPS.');
    if(!headers['x-content-type-options'])add('nosniff','Security','low','observed','MIME sniffing protection missing','The response did not include X-Content-Type-Options.',home.url,'Set X-Content-Type-Options: nosniff.');
    const forms=(allText.match(/\b(?:email|password|submit)\b/gi)||[]).length;
    evidence.push({type:'surface',label:'Public pages reviewed',value:String(pages.length)});
    evidence.push({type:'surface',label:'Form signals',value:String(forms)});
  }
  if(files.length){
    evidence.push({type:'source',label:'Files reviewed',value:String(files.length)});
    const checks=[
      {id:'client-secret',pattern:/(?:NEXT_PUBLIC_|VITE_|REACT_APP_)[A-Z0-9_]*(?:SECRET|PRIVATE_KEY|API_KEY|TOKEN)\s*=/i,title:'Secret-shaped variable exposed to client build',area:'Security',severity:'high',action:'Move server credentials to server-only environment variables and rotate any exposed value.'},
      {id:'hardcoded-key',pattern:/(?:sk_live_|sk_test_|AKIA[0-9A-Z]{16}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/,title:'Credential-shaped value in source',area:'Security',severity:'critical',action:'Verify the credential, remove it from source and history, and rotate it if real.'},
      {id:'permissive-rls',pattern:/\b(?:USING|WITH CHECK)\s*\(\s*true\s*\)/i,title:'Permissive row-level security policy',area:'Security',severity:'high',action:'Review this policy against tenant ownership and role requirements; test with two accounts.'},
      {id:'service-role-client',pattern:/(?:NEXT_PUBLIC_|VITE_|REACT_APP_)[A-Z0-9_]*SERVICE_ROLE/i,title:'Service role variable exposed to client build',area:'Security',severity:'critical',action:'Keep privileged database keys on the server and rotate any exposed key.'},
      {id:'eval',pattern:/\beval\s*\(|new Function\s*\(/,title:'Dynamic code execution found',area:'Security',severity:'high',action:'Replace dynamic evaluation with a parser or explicit mapping.'},
      {id:'dangerous-html',pattern:/dangerouslySetInnerHTML|\binnerHTML\s*=/,title:'Raw HTML rendering deserves review',area:'Security',severity:'medium',action:'Check the input source and sanitize untrusted HTML before rendering.'},
      {id:'insecure-tls',pattern:/NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*["']?0|rejectUnauthorized\s*:\s*false/,title:'TLS verification disabled',area:'Security',severity:'high',action:'Remove the bypass and fix the certificate or trust chain.'},
      {id:'cors-all',pattern:/Access-Control-Allow-Origin["']?\s*[:,]\s*["']?\*|cors\s*\(\s*\{\s*origin\s*:\s*["']\*["']/,title:'Broad cross-origin policy',area:'Security',severity:'medium',action:'Review whether credentials or sensitive responses are exposed and restrict origins.'},
      {id:'debug',pattern:/\bdebug\s*:\s*true|DEBUG\s*=\s*true/,title:'Debug mode signal in source',area:'Reliability',severity:'medium',action:'Ensure debug behavior is disabled in production.'}
    ];
    for(const check of checks){const match=files.find(f=>check.pattern.test(f.content));if(match){add(check.id,check.area,check.severity,'observed',check.title,`A matching pattern was found in ${match.path}. This requires contextual review.`,match.path,check.action);evidence.push({type:'source',label:check.title,value:match.path});}}
    const testFiles=fileNames.filter(f=>/(^|\/)(test|tests|__tests__|e2e)\/|\.(test|spec)\./i.test(f));
    if(!testFiles.length)add('no-tests','Reliability','high','missing evidence','No tests found in reviewed files','No test or spec paths were found among the sampled files.','Source inventory','Add a signup-to-value smoke test and a permission regression test.');
    if(!/(sentry|bugsnag|rollbar|opentelemetry|datadog)/i.test(source))add('no-monitoring','Reliability','medium','missing evidence','No error monitoring integration found','Common monitoring integrations were not found in sampled source.','Source inventory','Capture production errors with release and user context.');
    if(!/(rateLimit|rate-limit|ratelimit|upstash\/ratelimit|express-rate-limit)/i.test(source))add('no-rate-limit','Stress readiness','medium','missing evidence','No rate limit implementation found','Common rate limiting patterns were not found in sampled source.','Source inventory','Protect login, signup, AI calls, and expensive endpoints with quotas.');
    if(!/(retry|backoff|queue|bullmq|inngest|trigger\.dev)/i.test(source))add('no-async','Stress readiness','low','missing evidence','No queue or retry pattern found','The sampled source did not show asynchronous job handling.','Source inventory','For long-running tasks, use jobs with retries, timeouts, and idempotency.');
    if(/stripe|paddle|lemonsqueezy/i.test(source)&&/webhook/i.test(source)&&!/(constructEvent|verifyWebhook|webhooks\.verify|signature\.verify)/i.test(source))add('webhook-verification','Security','high','missing evidence','Payment webhook verification was not found','Billing webhook references exist, but a common signature verification pattern was not found in sampled source.','Source inventory','Verify the provider signature before granting entitlements; test duplicate delivery.');
    if(/openai|anthropic|generativemodel|gemini/i.test(source)&&!/(max[_A-Z]?tokens|maxOutputTokens|quota|usage_limit|budget)/i.test(source))add('ai-cost-control','Stress readiness','medium','missing evidence','AI usage limit was not found','AI provider references exist, but a token cap, quota, or budget signal was not found in sampled source.','Source inventory','Set per-request and per-customer limits; test parallel expensive requests.');
    if(/prisma|drizzle|supabase|knex|sequelize|mongoose/i.test(source)&&/auth|session|userId/i.test(source)&&!/(tenant_id|tenantId|organizationId|org_id|workspaceId)/i.test(source))add('tenant-scope-evidence','Security','high','missing evidence','Tenant scoping was not found in sampled source','Database and identity signals exist, but no common tenant or organization scope term was found.','Source inventory','Trace one customer-owned resource through every read and write, then run the two-account isolation check.');
  }
  if(!present.signup)add('signup-gap','Journey','medium','missing evidence','Signup path was not discovered','No signup signal appeared in the reviewed public pages or sampled files.','Route inventory','Trace the path from landing page to first useful result.');
  if(!present.pricing)add('pricing-gap','Product','medium','missing evidence','Pricing or plan explanation was not discovered','No pricing or plans signal was found.','Route inventory','Explain cost, trial limits, and what happens at the end of the trial.');
  if(!present.docs&&!present.contact)add('help-gap','Journey','medium','missing evidence','No help or contact path was discovered','No docs, help, support, or contact signal was found.','Route inventory','Give blocked users a visible route to help.');
  const promise=(homeCopy?`${title(homeCopy)} ${meta(homeCopy)} ${strip(homeCopy)}`:source).slice(0,2500);
  const briefAudiences=audiences.length?audiences:(description.match(/\b(?:for|serves|helps)\s+([a-z][a-z ]{2,35})/gi)||[]).slice(0,3).map(a=>a.replace(/^(for|serves|helps)\s+/i,''));
  if(homeCopy&&briefAudiences.length>1){const missing=briefAudiences.filter(a=>!promise.toLowerCase().includes(a.toLowerCase()));if(missing.length)add('audience-gap','Product','medium','hypothesis','An intended audience is not named on the homepage',`The brief names ${briefAudiences.join(', ')}. The sampled homepage copy does not name ${missing.join(', ')}.`,homeEvidence,'Give each intended audience a clear path, use case, or example.');}
  const flows=[
    {name:'Discover the promise',status:home&&title(home.html)&&has(home.html,/<h1\b/i)?'evidenced':'needs review',detail:home?`${title(home.html)||'No title'} · ${meta(home.html)||'No description'}`:'Requires a hosted page'},
    {name:'Start or sign up',status:present.signup?'signal found':'missing evidence',detail:present.signup?`Signup signal in ${routeEvidence.signup||'sampled content'}`:'No signup signal found'},
    {name:'Understand pricing',status:present.pricing?'signal found':'missing evidence',detail:present.pricing?`Pricing signal in ${routeEvidence.pricing||'sampled content'}`:'No pricing signal found'},
    {name:'Recover when stuck',status:present.docs||present.contact?'signal found':'missing evidence',detail:present.docs||present.contact?`Help or contact signal in ${routeEvidence.docs||routeEvidence.contact||'sampled content'}`:'No help or contact signal found'}
  ];
  for(const journey of journeys){const words=journey.toLowerCase().split(/\W+/).filter(x=>x.length>3);const pageIndex=pageText.findIndex(t=>words.some(x=>t.toLowerCase().includes(x)));const file=fileNames.find(f=>words.some(x=>f.toLowerCase().includes(x)));const found=pageIndex>=0||!!file;flows.push({name:journey,status:found?'signal found':'missing evidence',detail:found?`Related signal in ${pageIndex>=0?pages[pageIndex].url:file}. The end-to-end journey was not executed.`:'No related signal was found in the sampled surface.'});if(!found)add('journey-'+encodeURIComponent(journey.trim().toLowerCase()),'Journey','medium','missing evidence',`Journey not found: ${journey}`,'No related signal was found in the sampled pages or files.','Product brief','Trace this journey with a test account and record the first blocked step.');}
  const journeyPlan=(journeys.length?journeys:['sign up','reach first value','upgrade','recover when stuck']).map(name=>{
    const lower=name.toLowerCase();
    const category=/sign|register|onboard/.test(lower)?'account creation':/pay|bill|upgrade|subscription|checkout/.test(lower)?'billing':/invite|team|share|collaborat/.test(lower)?'collaboration':/recover|reset|support|help/.test(lower)?'recovery':'core value';
    const checks={
      'account creation':['A new user can begin from the public site','The form explains validation errors','The user reaches the first useful screen'],
      billing:['The plan and price are clear before checkout','A failed payment has a recoverable path','The purchased entitlement appears once'],
      collaboration:['An invited user receives the correct role','A revoked member loses access','Users from another customer cannot read shared resources'],
      recovery:['A blocked user can find help','Reset links expire and cannot be reused','The user can resume without losing work'],
      'core value':['A new user can locate the starting action','The action succeeds with realistic input','The result is visible, saved, and understandable']
    };
    return {name,category,status:'not executed',checks:checks[category],method:'Run with disposable staging accounts and record the first failed step. The static review only supplies signals.'};
  });
  const order={critical:0,high:1,medium:2,low:3},areaOrder={Security:0,Journey:1,Reliability:2,'Stress readiness':3,Product:4},confidenceOrder={observed:0,hypothesis:1,'missing evidence':2};
  findings.sort((a,b)=>order[a.severity]-order[b.severity]||confidenceOrder[a.confidence]-confidenceOrder[b.confidence]||areaOrder[a.area]-areaOrder[b.area]);
  const counts=Object.fromEntries(['Security','Journey','Reliability','Stress readiness','Product'].map(area=>[area,findings.filter(f=>f.area===area).length]));
  const observedHigh=findings.some(f=>f.confidence==='observed'&&['critical','high'].includes(f.severity));
  const decision=observedHigh?'Fix observed risks':findings.some(f=>f.confidence==='missing evidence')?'Validate key gaps':'Ready for hands-on review';
  const topActions=findings.slice(0,5).map(f=>({title:f.title,action:f.action,evidence:f.evidence}));
  const acceptance={
    Security:'Re-run the check with two separate staging customers; the non-owner must not receive the owner’s resource.',
    Journey:'Run the full staging journey with a disposable account and confirm the expected result and recovery path.',
    Product:'Ask a person from each intended audience to identify the offer and next action from the homepage.',
    Reliability:'Add an automated regression check and confirm failures appear in monitoring.',
    'Stress readiness':'Run the bounded staging probe, then verify quotas, timeouts, and failure recovery under realistic load.'
  };
  const executionPlan=findings.slice(0,10).map((f,index)=>({rank:index+1,findingId:f.id,lens:['Security'].includes(f.area)?'security tester':['Product','Journey'].includes(f.area)?'product engineer':'FDE',change:f.action,acceptance:acceptance[f.area],evidence:f.evidence,confidence:f.confidence}));
  const lenses={
    fde:{focus:'Ship a reliable, supportable implementation',findingCount:counts.Reliability+counts['Stress readiness'],nextWork:executionPlan.filter(x=>x.lens==='FDE').slice(0,3)},
    productEngineer:{focus:'Make the promise, audience paths, and first value clear',findingCount:counts.Product+counts.Journey,nextWork:executionPlan.filter(x=>x.lens==='product engineer').slice(0,3)},
    securityTester:{focus:'Test customer isolation and high-impact abuse paths',findingCount:counts.Security,tenantIsolation:'not tested in this review; use check_tenant_isolation with two staging accounts',nextWork:executionPlan.filter(x=>x.lens==='security tester').slice(0,3)}
  };
  return {id:crypto.randomUUID(),createdAt:new Date().toISOString(),mode,description,audiences:briefAudiences,journeys,summary:{name:home?title(home.html)||new URL(home.url).hostname:fileNames[0]?.split('/')[0]||'Source review',pages:pages.length,files:files.length,findings:findings.length,counts,coverage:pages.length&&files.length?'Public pages and sampled source':mode==='website'?'Public surface only':'Sampled source only',decision,topActions},lenses,executionPlan,flows,journeyPlan,findings,evidence,ai:null};
}
