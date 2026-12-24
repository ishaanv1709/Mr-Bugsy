import {readFileSync} from 'node:fs'
import {freezeServer} from './approval.js'
import {assess,fingerprint} from './releases.js';
import {registerInvestigations} from './investigation-tools.js';
import {decision} from './recovery.js';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';
import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { analyze } from './analyze.js';
import { compareReports } from './compare.js';
import { reviewFde } from './fde.js';
import { reviewProduct } from './product.js';
import { checkAccessMatrix } from './access-matrix.js';
import { reviewDependencyRisk } from './dependencies.js';
import { crawl, fetchPublic, filesFromFolder, sourceFromGithub, aiReview, probeStaging, checkTenantIsolation, checkTenantBoundary } from '../core.js';


// Keep browser and analysis dependencies out of the MCP handshake.
const releaseReview=async (...args)=>(await import('./release-review.js')).releaseReview(...args)
const inspectPublicExperience=async (...args)=>(await import('./experience.js')).inspectPublicExperience(...args)
const explorePublicInteractions=async (...args)=>(await import('./interaction.js')).explorePublicInteractions(...args)
const inspectPublicSecurity=async (...args)=>(await import('./public-security.js')).inspectPublicSecurity(...args)
const crawlRendered=async (...args)=>(await import('../browser.js')).crawlRendered(...args)
const runJourney=async (...args)=>(await import('../browser.js')).runJourney(...args)

const description='Start customer readiness reviews with workflow=release for folder, github or website. Read behavior and agentReview. Only after approval use behavior_run with the exact revision for isolated controls. Follow plan.calls once, never repeat completed checks, stop on missing results or unchanged issues. For a local review, first identify the last project worked on in this chat. Pass its exact folder and active_file from recent project work when available. Do not assume the workspace, chat title or newest folder is the project. For the universal local review call this first with workflow=release, source_type=folder and source. It runs the read-only product, reliability, rule evidence and release handlers and returns receipts. For advanced modes: For an approved trusted local static build, set discover_ui=true and execution_approved=true to explore visible controls and compare checkout states without supplied steps. For project-owned functional tests, get explicit Docker and execution approval then call replay_examples=native with native_approved=true and just the source and source_type. For a folder or GitHub repository with user approval, call replay_examples=whole separately even without tests. Reuse samples.outcomes as sample_baseline after edits. Use choices for a distinguishing question, receipts for reported duplicate or premature success, previous_snapshot for new obligations, rehearse for recovery. For GitHub or a local Git project set rewind=true to find customer behavior changes across commits, add complaint to rank examples. Return one customer priority, evidence, suggested fix, retest and full launch report. Review an AI-built SaaS as an FDE, product engineer, and security tester. Accepts a source folder, GitHub repo, or hosted site and a product brief. Returns evidence, gaps, journeys, and an implementation plan.';
const result=data=>({content:[{type:'text',text:JSON.stringify(data,null,2)}],structuredContent:data});

async function websitePages(url){
  try{const pages=await crawlRendered(url);if(pages.some(page=>page.status>0))return pages;}catch{}
  return crawl(url);
}

async function loadInput(args){
  let files=[],pages=[];
  if(args.source_type==='folder'){
    const path=resolve(args.source);
    if(!(await stat(path)).isDirectory())throw new Error('Source must be a folder.');
    files=await filesFromFolder(path,!!args.replay_examples);
  }else if(args.source_type==='github')files=await sourceFromGithub(args.source,args.rewind?{depth:args.history_depth??5,complaint:args.complaint}:undefined,!!args.replay_examples);
  else pages=await websitePages(args.source);
  if(args.website_url&&args.source_type!=='website')pages=await websitePages(args.website_url);
  if(!files.length&&!pages.length&&!(args.replay_examples==='project'&&files.replayFiles?.length))throw new Error('No reviewable pages or files found.');
  return {files,pages};
}

async function review(args,options={}){
  if((args.behavior_run||args.review_baseline||args.render_public!==undefined)&&!args.workflow)throw Error('Use workflow release for scoped comparison or public rendering.')
  if(args.active_file&&(args.workflow!=='release'||args.source_type!=='folder'))throw Error('Use active_file only for a local release review.')
  if(args.workflow==='release'){
   const {customerRelease}=await import('./customer-release.js')
   const plan=options.plan||(await import('./review-plan.js')).reviewPlanner()
   return result(await customerRelease(args,plan,{simple:process.argv.includes('--simple')}))
  }
  if(process.argv.includes('--source-only'))throw Error('This session requires workflow=release.')

  if(args.discover_ui){
   if(args.source_type!=='folder'||!args.source||args.execution_approved!==true)throw Error('Requires a trusted local static folder and explicit browser execution approval.')
   return result(await (await import('./discover-ui.js')).discover(args.source))
  }
  if(args.replay_examples==='native'){
    if(args.native_approved!==true||!['folder','github'].includes(args.source_type)||Object.keys(args).some(k=>!['source','source_type','replay_examples','native_approved'].includes(k)&&args[k]!==undefined))throw Error('Native replay requires a folder or GitHub repo and explicit approval for Docker setup and isolated tests.')
    const {nativeReview}=await import('./native-review.js')
    if(args.source_type==='folder')return nativeReview(args.source)
    return (await import('../core.js')).withGithubFolder(args.source,nativeReview)
  }
  if(args.native_approved!==undefined)throw Error('Use native_approved only with native replay.')
  if(args.sample_baseline&&args.replay_examples!=='whole')throw Error('sample_baseline requires whole project replay.')
  if(args.behavior_baseline&&args.replay_examples!=='whole')throw Error('behavior_baseline requires whole project replay.')
  if(['whole','project'].includes(args.replay_examples)){
    if(!['folder','github'].includes(args.source_type)||Object.keys(args).some(k=>!['source','source_type','functional_baseline','behavior_baseline','sample_baseline','replay_examples'].includes(k)&&args[k]!==undefined))throw Error('Project replay takes only a folder or GitHub source and optional comparison baselines.')
    const whole=args.replay_examples==='whole'
    const {files}=whole?{files:args.source_type==='folder'?await filesFromFolder(args.source,'whole'):await sourceFromGithub(args.source,undefined,'whole')}:await loadInput(args)
    return (await import('./project-review.js')).projectReview(files,args.functional_baseline,whole,args.behavior_baseline,args.sample_baseline)
  }
  if(args.functional_baseline)throw Error('functional_baseline requires project replay.')
  const {files,pages}=await loadInput(args);
  const report=analyze({pages,files,description:args.description||'',audiences:args.audiences||[],journeys:args.journeys||[],mode:args.source_type});
  if(files.length){
    const {reviewButtons,reviewCompletion}=await import('./action-evidence.js')
    const rows=[]
    const {reviewPromises}=await import('./promise-evidence.js')
    const {reviewAsync}=await import('./async-outcomes.js')
    const {reviewOutcomePaths}=await import('./outcome-paths.js')
    const {backendOutcomes}=await import('./backend-outcomes.js')
    reviewOutcomePaths(files,row=>rows.push(row))
    report.backend=backendOutcomes(files,row=>rows.push(row))
    reviewPromises(files,row=>rows.push(row))
    for(const f of files)reviewAsync(f,row=>rows.push(row))
    reviewButtons(files,row=>rows.push(row))
    for(const file of files)if(/\.[cm]?[jt]sx?$/.test(file.path))reviewCompletion(file,row=>rows.push(row))
    report.actionEvidence=rows.slice(0,24)
  }
  if(pages.length){
    const {reviewPagePromises}=await import('./promise-evidence.js')
    const rows=report.actionEvidence||[]
    reviewPagePromises(pages,row=>rows.push(row))
    report.actionEvidence=rows.slice(0,24)
  }
  const resources=args.resources||[...new Set(files.flatMap(f=>[...f.content.matchAll(/prisma\.(\w+)\./g)].map(m=>m[1])))].slice(0,10);
  report.launchPlan=(await import('./plan.js')).launchPlan({files,pages,sourceType:args.source_type,description:args.description||'',audiences:args.audiences||[],journeys:args.journeys||[]},resources);
  report.coverage={files:files.coverage||{analyzed:files.length},pages:pages.length,failedPages:pages.filter(p=>!p.status||p.status>=400).length,behavior:'not executed'};
  report.investigation=(await import('./investigation.js')).investigate({...args,files,pages});
  const {revision,fileHashes}=fingerprint({files,pages},args);
  report.revision=revision;
  report.investigation.snapshot.files=fileHashes;
  report.release=assess(report,[]);
  report.nextActions=[...report.release.blockers.map(id=>'Resolve '+id),...report.release.verify.map(id=>'Verify '+id),...report.release.improve].slice(0,5);
  report.scope='Sampled evidence only. A simulated outcome does not establish production readiness.';
  report.ai=options.offline?null:await aiReview(report,args.description||'');
  report.founder=(await import('./founder.js')).founderReview({...args,sourceType:args.source_type,files,pages,description:args.description||'',audiences:args.audiences||[],journeys:args.journeys||[]},report,args.previous_snapshot)
  if(args.compare_parent&&(!args.replay_examples||args.source_type!=='folder'))throw Error('Parent comparison requires a local Git folder and approved replay.')
  if(args.replay_examples)await (await import('./example-replay.js')).addReplay(report.founder,files,{browser:args.replay_examples!=='functions'})
  if(args.compare_parent){
   const {pairedExamples,parentSources}=await import('./regression-pair.js')
   const sample=files.replayFiles??files
   const {applyRevision}=await import('./prior-expectations.js')
   applyRevision(report.founder,await pairedExamples(sample,parentSources(args.source,sample),report.founder.sandboxReplay))
   const pair=report.founder.regressionPair
   if(pair.counts.regressed||pair.priorExpectations?.regressed){
    report.nextActions.unshift('Review the observed change against the parent expectations before release.')
    report.release.revisionHold=true
    report.release.verdict='Release blocked'
    report.release.blockers.push('revision:behavior-changed')
   }else if(pair.priorExpectations?.removed||pair.counts.unverified){
    report.release.verify.push('revision:review-earlier-examples')
    if(!report.release.blockers.length)report.release.verdict='Verification required'
   }
  }
  if(args.rewind){
    if(args.source_type==='website')throw Error('Rewind needs a Git folder or GitHub repository.')
    report.founder.rewind=files.rewind??(await import('./rewind.js')).rewind(args.source,{depth:args.history_depth,complaint:args.complaint,working:files})
  }
  return {content:[{type:'text',text:(report.founder.rewind?(await import('./rewind.js')).rewindText(report.founder.rewind)+'\n\n':'')+(await import('./founder.js')).renderFounder(report.founder)+(report.actionEvidence||[]).map(row=>'\n\n'+row.kind+' — '+row.evidence.join(', ')+'\n'+row.detail+'\n'+row.fix+'\n'+row.retest).join('')}],structuredContent:report};
}

const roleLabels=z.array(z.string().min(1).max(40).regex(/^[a-zA-Z0-9 _-]+$/)).min(1).max(8)
const choiceValue=z.union([z.boolean(),z.number().finite(),z.string().max(120)])
const reviewId=z.string().regex(/^[a-f0-9]{24}$/)
const reviewSchema=z.object({
  behavior_run:z.object({approved:z.literal(true),functions:z.literal(true).optional(),prepare_images:z.literal(true).optional(),revision:reviewId,expectations:z.array(z.object({id:reviewId,type:z.string().min(1).max(16),label:z.enum(['empty','short','sample','malformed','formatted','minimum','maximum','above','below','default','on','off','next','min','max','negative','zero','one']),valid:z.boolean()}).strict()).max(50).optional()}).strict().optional().describe('Release only. Explicit user approval plus the current revision runs isolated browser controls. functions=true requires separate approval to execute the listed function bodies offline in Docker. prepare_images=true also approves downloading missing official runtimes. Agent expectations are proposals.'),
  review_baseline:z.object({retained:z.number().int().min(0).max(190).optional(),controlled:z.boolean().optional(),offered:z.boolean().optional(),modelIds:z.array(reviewId).max(2).optional(),suggested:z.array(reviewId).max(26).optional(),scope:reviewId,revision:reviewId,ids:z.array(reviewId).max(96),past:z.array(reviewId).max(96),limited:z.boolean()}).strict().optional().describe('Previous release review_baseline for this project only. Reuse after changes if the MCP process restarted.'),
  render_public:z.literal(true).optional().describe('Only with permission for a public GET-only browser review in website release mode.'),
  workflow:z.literal('release').optional(),
  discover_ui:z.boolean().optional(),execution_approved:z.boolean().optional(),
  role_policies:z.object({roles:roleLabels,resources:roleLabels,actions:roleLabels,policies:z.array(z.object({name:z.string().min(1).max(80),allow:z.array(z.string().max(124)).max(512)})).min(2).max(12),approved:z.array(z.object({key:z.string().max(124),allowed:z.boolean()})).max(512).optional()}).optional().describe('Compare explicit default-deny policies using role/resource/action labels.'),
  compare_parent:z.boolean().optional().describe("For a local Git folder, compare HEAD^ and current files including prior expectations removed or rewritten. Requires replay_examples approval."),
  native_approved:z.literal(true).optional().describe('Only after the user approves preparing the Docker runtime and executing project tests in a network-disabled container.'),
  sample_baseline:z.array(z.object({id:z.string().regex(/^[0-9a-f]{24}$/),fingerprint:z.string().regex(/^[0-9a-f]{24}$/)}).strict()).max(180).optional().describe('Reuse samples.outcomes from the last whole review to detect changed outputs without tests.'),
  behavior_baseline:z.array(z.object({id:z.string().regex(/^[0-9a-f]{16}$/),status:z.enum(['agrees','disagrees','unknown']),fingerprint:z.string().regex(/^[0-9a-f]{16}$/).optional()}).strict().refine(c=>(c.status==='unknown')===(c.fingerprint===undefined))).max(100).optional().describe('Reuse hypotheses.outcomes from the same project in whole mode. Compare generated inputs separately from authored tests.'),
  functional_baseline:z.array(z.object({id:z.string().regex(/^[0-9a-f]{16}$/),status:z.enum(['consistent','different','unknown'])}).strict()).max(100000).optional().describe('Prior project-mode outcomes from this same source. Reports newly different and missing comparisons separately.'),
  replay_examples:z.union([z.literal('native'),z.literal(true),z.literal('functions'),z.literal('project'),z.literal('whole')]).optional().describe('With approval, whole indexes all supported JS/TS sources in a folder, local .jsonl.gz index or GitHub repository. Whole also reports generated behavior hypotheses separately. Project runs only project-authored functional examples on folder or GitHub source with optional functional_baseline. No other review flags in project mode. With approval, functions replays linked project code and React text rendering in bounded QuickJS. True adds offline Chromium field checks. No project install, host code execution or live requests.'),
  rehearse:z.boolean().optional().describe('Include eight synthetic customer recovery comparisons and duplicate effect tests.'),
  ownership:z.object({aOwn:z.boolean(),bOwn:z.boolean(),aOther:z.boolean().nullable(),bOther:z.boolean().nullable()}).strict().optional().describe('Existing disposable test marker observations only. No credentials.'),
  receipts:z.array(z.object({id:z.string().regex(/^[a-zA-Z0-9_.-]{1,72}$/),provider:z.enum(['pending','failed','confirmed','unknown']),visible:z.enum(['pending','failed','completed']),effects:z.number().int().min(0).max(100000)}).strict()).max(100).optional(),
  choices:z.object({cases:z.array(z.object({id:z.string().min(1).max(60),question:z.string().min(1).max(250)})).min(1).max(100),candidates:z.array(z.object({name:z.string().min(1).max(60),results:z.record(z.string().max(60),choiceValue)})).min(2).max(30),answers:z.record(z.string().max(60),choiceValue).optional()}).optional(),
  rewind:z.boolean().optional(),history_depth:z.number().int().min(2).max(12).optional(),complaint:z.string().max(2000).optional(),
  previous_snapshot:z.object({activation:z.array(z.string().max(20)).max(100).optional(),surfaces:z.array(z.object({path:z.string().max(1024),hash:z.string().max(20),labels:z.array(z.string().max(60)).max(12)})).max(250).optional(),outcomes:z.array(z.object({key:z.string().max(24),status:z.enum(['consistent','different','unresolved'])})).max(2000).optional(),promises:z.array(z.string().max(80)).max(30).optional(),revision:z.string().max(128),issueKeys:z.array(z.string().max(24)).max(5000)}).optional(),
  business_rules:z.array(z.string().trim().min(1).max(240)).max(12).optional(),
  goals:z.array(z.object({
    audience:z.string().trim().min(1).max(80),goal:z.string().trim().min(1).max(120),
    actions:z.array(z.object({role:z.enum(['link','button','tab','checkbox','radio','menuitem']),name:z.string().trim().min(1).max(120)})).min(1).max(12).optional(),
    success_text:z.string().trim().min(1).max(180).optional(),
    critical:z.boolean().optional()
  })).max(10).optional(),
  source_type:z.enum(['folder','github','website']).describe('The input type.'),
  source:z.string().min(1).describe('Exact project directory from the active task, GitHub repository URL, or public website URL.'),
  active_file:z.string().trim().min(1).optional().describe('Local release only. A saved source file from the most recent project in this conversation, inside source. Choose a real file the agent recently edited or inspected. No chats or file contents.'),
  website_url:z.url().optional().describe('Optional public website URL to review alongside source.'),
  description:z.string().max(3000).optional().describe('What the product promises, who it serves, and how it makes money.'),
  resources:z.array(z.string().trim().min(1).max(60)).max(12).optional().describe('Customer-owned resources for the access plan, such as invoices or projects.'),
  audiences:z.array(z.string().min(1).max(80)).max(10).optional().describe('Intended user or buyer groups.'),
  journeys:z.array(z.string().min(1).max(500)).max(20).optional().describe('Critical user workflows such as signup, invite, checkout, and recovery.')
});
const observedValue=z.union([z.boolean(),z.number().finite()]);
const trialLabel=z.string().regex(/^[a-zA-Z0-9_.-]{1,64}$/)
const failureCount=z.number().int().min(0).max(1000000000)
const measurement=z.object({id:trialLabel,trial:trialLabel,samples:failureCount.min(1),failures:failureCount,remaining:failureCount.optional()}).strict()
const headerPolicy=z.record(z.string().regex(/^(x-content-type-options|referrer-policy|x-permitted-cross-domain-policies)$/i),z.string().regex(/^[a-zA-Z0-9, -]{1,128}$/))
const securitySchema=reviewSchema.pick({source_type:true,source:true,website_url:true,description:true}).extend({measurements:z.array(measurement).max(200).optional(),header_policy:headerPolicy.optional(),control_examples:z.array(z.object({id:z.string().max(64),expected:observedValue,actual:observedValue,trial:trialLabel.optional(),after:observedValue.optional()}).strict()).max(200).optional(),control_checks:z.record(z.string().max(64),z.enum(['passed','failed','unknown'])).optional()});
const fdeSchema=reviewSchema.pick({workflow:true,source_type:true,source:true,active_file:true,website_url:true,description:true,journeys:true});
const productSchema=reviewSchema;

const probeSchema=z.object({
  url:z.url().describe('Public staging URL.'),
  authorized:z.literal(true).describe('Confirm permission to probe this staging site.'),
  requests:z.number().int().min(1).max(30).optional(),
  concurrency:z.number().int().min(1).max(3).optional()
});

const isolationSchema=z.object({
  resource_url:z.url().optional().describe('HTTPS URL for a single test resource owned by account A.'),
  base_url:z.url().optional().describe('HTTPS staging origin for a multi-surface boundary review.'),
  cases:z.array(z.object({name:z.string().min(1),surface:z.enum(['detail','list','search','export','file','ai_retrieval','write']),path:z.string().min(1),method:z.enum(['GET','POST','PUT','PATCH','DELETE']).optional(),body:z.unknown().optional(),expected_marker:z.string().max(200).optional(),allow_mutation:z.boolean().optional()})).min(1).max(12).optional().describe('Test cases for customer-owned detail, list, search, export, file, AI retrieval, or controlled write routes.'),
  owner_token:z.string().optional().describe('Bearer token for the owner account.'),
  other_token:z.string().optional().describe('Bearer token for a separate customer account.'),
  owner_cookie:z.string().optional().describe('Alternative: Cookie header for the owner account.'),
  other_cookie:z.string().optional().describe('Alternative: Cookie header for the separate customer account.'),
  expected_marker:z.string().max(200).optional().describe('Unique non-secret text in A’s resource used to confirm whether B received it.'),
  authorized:z.literal(true).describe('Confirm permission to test these staging accounts and resource.')
});

const stepSchema=z.object({
  type:z.enum(['goto','click','fill','expect_visible','expect_text','expect_url','tab','shift_tab','escape','expect_focus','expect_hidden']),
  selector:z.string().optional(),value:z.string().optional(),text:z.string().optional(),url:z.string().optional()
});
const journeySchema=z.object({
  url:z.url().describe('Starting public HTTPS staging URL.'),
  authorized:z.literal(true).describe('Confirm permission to interact with this staging app.'),
  capture_screenshot:z.boolean().optional().describe('Return a screenshot of the final or failed page as image content.'),
  steps:z.array(stepSchema).min(1).max(20)
});
const experienceSchema=z.object({
  url:z.url().describe('Public HTTPS website homepage.'),
  max_pages:z.number().int().min(1).max(8).optional().describe('Maximum same-origin public pages to inspect, default 6.'),
  capture_screenshot:z.boolean().optional().describe('Return a mobile homepage screenshot as MCP image content.')
});
const interactionSchema=z.object({
  url:z.url().describe('Public HTTPS website to explore.'),
  max_pages:z.number().int().min(1).max(5).optional().describe('Same-origin pages to visit, default 3.'),
  max_actions:z.number().int().min(1).max(20).optional().describe('Maximum safe clicks across pages, default 12.'),
  viewports:z.array(z.enum(['desktop','mobile'])).min(1).max(2).optional().describe('Desktop and mobile by default; choose one for a narrower pass.'),
  source_type:z.enum(['folder','github']).optional().describe('Optional local folder or public GitHub repo for source-location hints.'),
  source:z.string().optional().describe('Folder path or public GitHub URL when source_type is provided.')
});
const publicSecuritySchema=z.object({
  url:z.url().describe('Public HTTPS website to inspect in a browser.'),
  max_pages:z.number().int().min(1).max(5).optional().describe('Same-origin document pages to inspect, default 2.'),
  confirm:z.boolean().optional().describe('Repeat the first document response to confirm response-header observations, default true.')
});
const publicAuditSchema=z.object({
  url:z.url().describe('Public HTTPS SaaS website.'),
  description:z.string().max(3000).optional().describe('Product promise and intended users.'),
  audiences:z.array(z.string().min(1).max(80)).max(10).optional(),
  journeys:z.array(z.string().min(1).max(500)).max(20).optional(),
  max_pages:z.number().int().min(1).max(5).optional().describe('Pages for each browser lens, default 2.'),
  max_actions:z.number().int().min(1).max(20).optional().describe('Total safe click attempts across desktop and mobile, default 6.')
});
const dependencySchema=z.object({folder:z.string().min(1).describe('Local Node.js project folder containing package-lock.json.')});
const accessMatrixSchema=z.object({
  base_url:z.url().describe('Authorized HTTPS staging origin.'),
  authorized:z.literal(true).describe('Confirm permission to check these disposable accounts and routes.'),
  actors:z.array(z.object({name:z.string().min(1).max(40),bearer:z.string().optional(),cookie:z.string().optional()})).min(2).max(5).describe('Named test roles. Omit credentials for an anonymous actor.'),
  cases:z.array(z.object({name:z.string().min(1).max(100),path:z.string().min(1),expect:z.record(z.string(),z.object({access:z.enum(['allow','deny']),marker:z.string().max(200).optional()}))})).min(1).max(12).describe('GET-only same-origin routes, expected role access, and disposable markers for allowed responses.')
});

const findingSchema=z.object({id:z.string()}).passthrough();
const reportSchema=z.object({id:z.string().optional(),findings:z.array(findingSchema).max(500)}).passthrough();
const compareSchema=z.object({before:reportSchema,after:reportSchema});

export function createServer({publicAuditDeps={},approve,freeze=process.argv.includes('--freeze')}={}){
  const server=new McpServer({name:'saas-audit-mcp',title:'Mr Bugsy',version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version},{maxToolInputElements:80_000});
  if(freeze)freezeServer(server,approve)
  if(process.argv.includes('--customer-review')){
    const schema=reviewSchema.pick({workflow:true,source_type:true,source:true,active_file:true,description:true,audiences:true,journeys:true}).strict()
    for(const name of ['review_saas_product','review_product_engineering','review_fde']){
      const only=name==='review_saas_product'?undefined:name
      server.registerTool(name,{description:'Read-only customer experience and reliability review. Use workflow release only for a local folder.',inputSchema:schema,annotations:{readOnlyHint:true}},async args=>{
        if(args.source_type==='folder')return result(await releaseReview(args,only))
        if(args.workflow)throw Error('Use release only with a local folder.')
        if(args.source_type==='github'){
          const data=await sourceFromGithub(args.source,undefined,false,async (source,commit)=>{
            const report=await releaseReview({...args,source},only)
            return {...report,commit,scope:'Read-only public GitHub snapshot. No project code executed.',routes:undefined}
          })
          return result(data)
        }
        const pages=await crawl(args.source)
        if(!pages[0]?.status||pages[0].status>=400)throw Error('Homepage unavailable. Review incomplete.')
        const input={...args,sourceType:'website',pages,files:[]}
        const product=reviewProduct(input)
        return result({
          scope:'Public page content only. No signed-in workflows or backend execution.',
          pages:(await import('./action-evidence.js')).publicPageEvidence(pages),
          product:only==='review_fde'?undefined:{message:product.message,checks:product.checks,entryRoutes:product.entryRoutes,firstPriority:product.firstPriority},
          reliability:only==='review_product_engineering'?undefined:reviewFde(input)
        })
      })
    }
    return server
  }
  let plan
  server.registerTool('review_saas_product',{title:'Review SaaS product',description,inputSchema:reviewSchema,annotations:{readOnlyHint:true}},async args=>{
    if(!args.workflow&&Object.keys(args).every(k=>['source_type','source','active_file','review_baseline','render_public','behavior_run'].includes(k)))args={...args,workflow:'release'}
    if(args.workflow&&!plan)plan=(await import('./review-plan.js')).reviewPlanner()
    return review(args,{plan})
  });
  if(process.argv.includes('--simple'))return server;
  server.registerTool('probe_staging_resilience',{title:'Probe staging resilience',description:'Run up to 30 GET requests with at most 3 workers against an authorized public staging site. Report errors and latency percentiles; this is not a capacity benchmark.',inputSchema:probeSchema,annotations:{readOnlyHint:true}},async args=>result(await probeStaging(args.url,args.authorized,args.requests,args.concurrency)));
  server.registerTool('check_tenant_isolation',{title:'Check customer data isolation',description:'Test two authorized staging customers across up to 12 detail, list, search, export, file, AI retrieval, and controlled write cases. With resource_url alone, run the simple single-resource GET check. Never returns credentials or response bodies.',inputSchema:isolationSchema,annotations:{readOnlyHint:false,destructiveHint:true}},async args=>result(args.cases?await checkTenantBoundary(args):await checkTenantIsolation(args)));
  server.registerTool('run_staging_journey',{title:'Run staging journey',description:'Execute explicit browser steps on an authorized staging app and report the first failure. Can click and submit forms, changing staging data.',inputSchema:journeySchema,annotations:{readOnlyHint:false,destructiveHint:true}},async args=>{
    const {screenshot,...data}=await runJourney(args);
    return {content:[{type:'text',text:JSON.stringify(data,null,2)},...(screenshot?[{type:'image',data:screenshot,mimeType:'image/png'}]:[])],structuredContent:data};
  });
  server.registerTool('inspect_public_experience',{title:'Inspect public experience',description:'Follow up to eight same-origin public pages in a GET-only browser session; check broken navigation, CTA paths, accessible names, input labels, and mobile overflow. Optionally return a mobile screenshot.',inputSchema:experienceSchema,annotations:{readOnlyHint:true}},async args=>{
    const {screenshot,...data}=await inspectPublicExperience(args);
    return {content:[{type:'text',text:JSON.stringify(data,null,2)},...(screenshot?[{type:'image',data:screenshot,mimeType:'image/png'}]:[])],structuredContent:data};
  });
  server.registerTool('explore_public_interactions',{title:'Explore public product interactions',description:'Click bounded, safe public disclosures, tabs, menus, pricing toggles, and previews; record before/after state, skipped risky controls, product friction, suggested fixes, acceptance checks, and optional source hints. GET only; no form submission or account workflows.',inputSchema:interactionSchema,annotations:{readOnlyHint:true}},async args=>{
    if(Boolean(args.source_type)!==Boolean(args.source))throw new Error('Provide both source_type and source for source hints.');
    const files=args.source_type?(await loadInput({source_type:args.source_type,source:args.source})).files:[];
    return result(await explorePublicInteractions(args,{sourceFiles:files}));
  });
  server.registerTool('inspect_public_security',{title:'Inspect public browser security',description:'Read-only browser inspection of response headers, cookie flags, form destinations, first-party client script literals, and third-party origins. Confirms observable facts without testing credential validity, private access, or exploitability.',inputSchema:publicSecuritySchema,annotations:{readOnlyHint:true}},async args=>result(await inspectPublicSecurity(args)));
  server.registerTool('audit_public_launch',{title:'Audit a public SaaS launch',description:'Run the combined, focused security, FDE, product, public experience, interaction, and passive browser security lenses on one hosted SaaS. Return directly observed facts separately from hypotheses and private unknowns. GET only; no accounts or exploit attempts.',inputSchema:publicAuditSchema,annotations:{readOnlyHint:true}},async args=>{
    const input=publicAuditDeps.loadInput|| (async ({source})=>({files:[],pages:[await fetchPublic(source)]}));
    const experienceLens=publicAuditDeps.inspectPublicExperience||inspectPublicExperience;
    const interactionLens=publicAuditDeps.explorePublicInteractions||explorePublicInteractions;
    const securityLens=publicAuditDeps.inspectPublicSecurity||inspectPublicSecurity;
    let files=[],pages=[],sourceError=null;
    try { ({files,pages}=await input({source_type:'website',source:args.url})); }
    catch(error) { sourceError=String(error.message||error).slice(0,200); }
    const common={files,pages,description:args.description||'',sourceType:'website'};
    const rawBody=(pages[0]?.html||'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
    const rawShell=pages.length>0&&!/<h1\b/i.test(pages[0]?.html||'')&&rawBody.length<100;
    const combined=pages.length&&!rawShell?analyze({pages,files,description:args.description||'',audiences:args.audiences||[],journeys:args.journeys||[],mode:'website'}):{status:'not verified',reason:rawShell?'Raw HTML has too little visible copy to judge; rendered browser review required.':sourceError};
    const security=pages.length?(await import('./security/review.js')).reviewSecurity(common):{status:'not verified',error:sourceError};
    const fde=pages.length?reviewFde({...common,journeys:args.journeys||[]}):{status:'not verified',error:sourceError};
    const product=pages.length&&!rawShell?reviewProduct({...common,audiences:args.audiences||[],journeys:args.journeys||[]}):{status:'not verified',reason:rawShell?'Raw HTML has too little visible copy to judge; rendered browser review required.':sourceError};
    const browserPages=args.max_pages||2;
    const safeLens=async fn=>{try{return await fn();}catch(error){return {status:'not verified',error:String(error.message||error).slice(0,200),findings:[],pages:[]};}};
    const [experience,interactions,publicSecurity]=await Promise.all([
      safeLens(()=>experienceLens({url:args.url,max_pages:browserPages})),
      safeLens(()=>interactionLens({url:args.url,max_pages:browserPages,max_actions:args.max_actions||6})),
      safeLens(()=>securityLens({url:args.url,max_pages:browserPages}))
    ]);
    const observed=[...(experience.findings||[]),...(interactions.findings||[]),...(publicSecurity.findings||[])];
    const confirmed=observed.filter(f=>String(f.verdict||'').startsWith('confirmed'));
    const candidates=observed.filter(f=>!String(f.verdict||'').startsWith('confirmed'));
    return result({kind:'public_launch_audit',source:args.url,description:args.description||'',summary:{confirmedPublicObservations:confirmed.length,candidates:candidates.length,productOpportunities:product.opportunities?.length||0,sourceFiles:0,htmlSample:'one raw public HTML response; rendered copy may differ',rawHtmlShell:rawShell,privateSecurityVerified:false,sourceError,lensErrors:{experience:experience.error||null,interactions:interactions.error||null,publicSecurity:publicSecurity.error||null}},confirmed,candidates,
      combined,security,fde,product,experience,interactions,publicSecurity,
      limitations:['Confirmed means the stated public browser fact was directly observed or independently reproduced; it does not establish exploitability or business impact.','Product and combined review from one raw HTML response are candidates; missing text or calls to action may be supplied by JavaScript and need rendered-browser confirmation.','Private access control, tenant isolation, source-level security, and FDE controls remain unverified without owner-authorized access.']});
  });
  server.registerTool('review_dependency_risk',{title:'Review npm dependency advisories',description:'Use npm audit to look up current advisories in the npm registry for a local package-lock.json. Package names and versions leave this machine. Returns fix availability and an explicit not-verified status if the lookup fails; other ecosystems are not covered.',inputSchema:dependencySchema,annotations:{readOnlyHint:true}},async args=>result(await reviewDependencyRisk(args)));
  server.registerTool('check_access_matrix',{title:'Check role access matrix',description:'Run authorized, GET-only staging checks for up to five test roles and twelve same-origin routes. Compare expected allow/deny decisions and disposable response markers; never return credentials or bodies.',inputSchema:accessMatrixSchema,annotations:{readOnlyHint:true}},async args=>result(await checkAccessMatrix(args)));
  server.registerTool('compare_audit_reports',{title:'Compare audit reports',description:'Compare two reviews for introduced, resolved, and persistent findings. Does not store reports.',inputSchema:compareSchema,annotations:{readOnlyHint:true}},async args=>result(compareReports(args.before,args.after)));
  server.registerTool('review_security',{title:'Focused security review',description:'Defensive AI SaaS security review mapped to OWASP Web, API, LLM, and Agentic Top 10 lists, plus ASVS chapter scope. Generates contractTests.bindingPlan from local or GitHub files. Rechecks repository bugsy-observations.json against pinned contract scenarios without executing source. Supply measurements from local tests (id, trial, samples, failures, optional remaining after retest). Optional header_policy proposes missing response headers without writing files. Includes launchControls with fixes and acceptance checks. Use control_examples to compare synthetic boolean or numeric outcomes by ID (expected and actual). Optional control_checks records caller-reported outcomes by ID. Returns source evidence, plausible paths, preconditions, blue-team actions, and safe verification plans. No jailbreak prompts, exploits, or red team activity.',inputSchema:securitySchema,annotations:{readOnlyHint:true}},async args=>{const {files,pages}=await loadInput(args);return result((await import('./security/review.js')).reviewSecurity({files,pages,controlChecks:args.control_checks,controlExamples:args.control_examples,measurements:args.measurements,headerPolicy:args.header_policy,description:args.description||'',sourceType:args.source_type}));});
  server.registerTool('review_fde',{title:'Focused FDE review',description:'Review SaaS architecture, deployment signals, resilience controls, failure modes, critical journeys, and an implementation plan with acceptance checks.',inputSchema:fdeSchema,annotations:{readOnlyHint:true}},async args=>{if(args.workflow==='release'&&args.source_type==='folder')return result(await releaseReview(args,'review_fde'));const {files,pages}=await loadInput(args);return result(reviewFde({files,pages,description:args.description||'',journeys:args.journeys||[],sourceType:args.source_type}));});
  server.registerTool('review_product_engineering',{title:'Focused product engineering review',description:'Review the product promise, audience paths, funnel, onboarding, pricing, trust, accessibility signals, and user journey verification plan.',inputSchema:productSchema,annotations:{readOnlyHint:true}},async args=>{if(args.workflow==='release'&&args.source_type==='folder')return result(await releaseReview(args,'review_product_engineering'));const {files,pages}=await loadInput(args);const {paths,invariants,delivery}=(await import('./investigation.js')).investigate({...args,files,pages});return result({...reviewProduct({files,pages,description:args.description||'',audiences:args.audiences||[],journeys:args.journeys||[],sourceType:args.source_type}),paths,invariants,delivery});});
  registerInvestigations(server,{reviewSchema,journeySchema,loadInput,result,review});
  const library=JSON.parse(readFileSync(new URL('./prompt-library.json',import.meta.url),'utf8'))
  function registerText(name,title,text){
    server.registerPrompt(name,{title,description:title},async()=>({messages:[{role:'user',content:{type:'text',text}}]}))
  }
  for(const [type,text] of Object.entries(library.fullRequests))registerText('full_'+type,'Full review · '+type,text)
  for(const [key,value] of Object.entries(library.shortRequests))registerText('ask_'+key,value.label,value.message)
  server.registerPrompt('launch_audit',{
    title:'Run a complete SaaS launch audit',
    description:'Guide an FDE, product engineer, and security tester review using this MCP’s tools.',
    argsSchema:z.object({
      source:z.string().min(1).describe('Local folder, GitHub URL, or public website URL.'),
      source_type:z.enum(['folder','github','website']),
      description:z.string().min(1).describe('Product promise, users, and business model.'),
      audiences:z.string().optional().describe('Comma-separated buyer or user groups.'),
      staging_url:z.string().optional().describe('Optional authorized staging URL for hands-on tests.')
    })
  },({source,source_type,description,audiences,staging_url})=>({messages:[{role:'user',content:{type:'text',text:`Review as a product engineer, security reviewer and FDE. First call review_saas_product once. Present founder.first in plain language, then every security, reliability and product issue with impact, evidence, change and retest. Distinguish untested and observed behavior. Keep source edits approval-gated. Only use specialist follow-ups for outstanding questions.\nSource (${source_type}): ${source}\nBrief: ${description}\nAudiences: ${audiences||'Infer from the brief and mark assumptions.'}\nStaging URL: ${staging_url||'Not supplied.'}\n\nFor unresolved public user journeys, use audit_public_launch for desktop/mobile interaction and passive browser evidence. For unresolved local Node.js lockfile questions use review_dependency_risk. Review investigation.map, agents, paths, delivery and invariants. Ask for founder rules. Use release_history to recall prior evidence if available. With permission use record_release on local projects. Match test revisions to review.revision. Generate regression tests and adapt them only to approved disposable fixtures. Never execute code from an arbitrary reviewed repository. Compare releases and use decide_release with actual test evidence. Inspect evidence, confidence, the OWASP matrix, architecture and failure modes, audience paths, and execution plans. The public audit can confirm only observed facts and independently reproduced interaction behavior; use skipped controls to identify unverified paths. If a staging site is supplied, propose concrete browser steps and use run_staging_journey only with authorization and disposable accounts. If the user supplies two authorized customer accounts and an owned test resource, use check_tenant_isolation with a unique marker. For role boundaries, use check_access_matrix with explicit expectations and disposable markers. Use probe_staging_resilience only on an authorized staging site. Distinguish completed tests from source signals and hypotheses. Deliver ranked launch blockers, exact evidence and reproduction steps, implementation tasks, acceptance criteria, and remaining unknowns. Never claim a customer boundary or flow passed without an executed test.`}}]}));
  return server;
}

export function startServer(){return serveStdio(createServer);}
