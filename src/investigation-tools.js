import {movie} from './rehearsal.js'
import {nextExample} from './next-example.js'
import {fitCarrier} from './carrier-fit.js';
import {fitInvoices} from './invoice-fit.js';
import {nextPolicy} from './policy-session.js';
import {compareCaptures} from './repair-captures.js';
import {compileSuite,repairPlan} from './repair-kit.js';
import {assess,history,forget,record,fingerprint} from './releases.js';
import {proveFixture} from './local-proof.js';
import * as z from 'zod/v4';
import {generate} from './regression.js';
import {simulate,failures} from './recovery.js';


// Keep browser and analysis dependencies out of the MCP handshake.
const releaseReview=async (...args)=>(await import('./release-review.js')).releaseReview(...args)
const regressionSuite=async (...args)=>(await import('./release-review.js')).regressionSuite(...args)
const ownershipScreens=async (...args)=>(await import('./proof-screens.js')).ownershipScreens(...args)
const replayJourneys=async (...args)=>(await import('./journey-replay.js')).replayJourneys(...args)

const controls=z.object({checkpoint:z.boolean(),deduplicate:z.boolean(),waitForReceipt:z.boolean(),retry:z.boolean(),rejectStale:z.boolean()});
const policy=z.object(Object.fromEntries(['default',...Object.keys(failures)].map(k=>[k,controls.optional()]))).strict();
const evidence=z.object({revision:z.string().regex(/^[a-f0-9]{64}$/).optional(),id:z.string().min(1).max(300),status:z.enum(['passed','failed','unknown']),critical:z.boolean(),reference:z.string().min(1).max(200)});
export function registerInvestigations(server,{reviewSchema,journeySchema,loadInput,result,review}){
 const tool=(name,description,inputSchema,fn)=>server.registerTool(name,{description,inputSchema,annotations:{readOnlyHint:true}},async args=>result(await fn(args)));
 const inspect=async args=>(await import('./investigation.js')).investigate({...args,...await loadInput(args)});
 tool('prepare_repair','Use alternatives to compare two or more integer pricing, refund, quota or eligibility policies over a given range and find the best question. Recover one shipping contract from approved quotes using carrier. Repair calculations from approved examples using the formulas array. Turn a business brief into trace suggestions. Estimate metered rates from synthetic invoices. Request the next rule example with policy or compare approved and current JSON captures, group differences and generate regression tests. Optionally compile reviewed event traces to standalone Node assertions without executing project code.',
  z.object({brief:z.string().min(1).max(50000),alternatives:z.object({rules:z.array(z.object({id:z.string(),free:z.number().optional(),unit:z.number().optional(),price:z.number().optional(),base:z.number().optional(),round:z.enum(['floor','round','ceil']).optional(),cap:z.number().optional()}).strict()).min(2).max(40),min:z.number().optional(),max:z.number().optional(),examples:z.array(z.object({input:z.number(),expected:z.number()})).max(1000).optional()}).optional(),carrier:z.object({id:z.string().min(1).max(128),terms:z.record(z.string(),z.json()),quotes:z.array(z.json()).min(1).max(240)}).optional(),formulas:z.array(z.object({
    id:z.string().min(1).max(128),formula:z.string().min(1).max(240),
    examples:z.array(z.object({input:z.record(z.string(),z.number()),expected:z.number()}).strict()).min(3).max(60)
   }).strict()).min(1).max(5).optional(),billing:z.object({
    rates:z.array(z.object({id:z.string().min(1).max(100),included:z.number().int(),block:z.number().int(),price:z.number().int()}).strict()).min(1).max(12),
    history:z.array(z.object({lines:z.array(z.object({id:z.string().min(1).max(100),units:z.number().int()}).strict()).min(1).max(12),total:z.number().int()}).strict()).min(3).max(150)
   }).strict().optional(),policy:z.object({
    schema:z.record(z.string(),z.union([z.array(z.union([z.string(),z.boolean(),z.number()])).max(32),z.object({min:z.number().int(),max:z.number().int()})])),
    rules:z.array(z.object({id:z.string(),label:z.string(),when:z.record(z.string(),z.array(z.union([z.string(),z.boolean(),z.number()])).max(32))}).strict()).min(1).max(60),
    observations:z.array(z.tuple([z.record(z.string(),z.unknown()),z.array(z.string())])).max(1000).optional(),
    budget:z.number().int().min(1).max(1000).optional()
   }).strict().optional(),captures:z.array(z.object({input:z.json(),approved:z.json(),current:z.json()}).strict()).min(1).max(250).optional(),traces:z.array(z.object({
   module:z.string().max(100),name:z.string().max(150).optional(),input:z.record(z.string(),z.unknown()),expect:z.unknown().optional(),
   checkpoints:z.array(z.tuple([z.number().int(),z.unknown()])).max(50).optional(),
   relations:z.array(z.enum(['timeOrder','firstWins','orderedLog','prefixLog','deterministic','atomicRejection'])).max(6).optional(),
   idIndex:z.number().int().nonnegative().optional(),timeIndex:z.number().int().nonnegative().optional(),logKey:z.string().max(100).optional(),rejections:z.array(z.string()).optional()
  }).strict()).min(1).max(200).optional()}).strict(),
  async ({brief,traces,captures,policy,billing,formulas,carrier,alternatives})=>({...repairPlan(brief),...(alternatives?{alternatives:nextExample(alternatives)}:{}),...(carrier?{carrier:fitCarrier(carrier)}:{}),...(formulas?{formulas:(await import("./formula-catalog.js")).formulaCatalog(formulas).details}:{}),...(billing?{billing:fitInvoices(billing)}:{}),...(policy?{policy:nextPolicy(policy)}:{}),...(captures?{comparison:compareCaptures(captures)}:{}),...(traces?compileSuite(traces):{})}));
 tool('map_customer_data','Map candidate resource boundaries, trace references, missing surfaces and ownership questions.',reviewSchema,async args=>{const {map,limits,graph}=await inspect(args);return {map,limits,graph}});
 tool('map_agent_authority','Trace tool registrations, permission and approval hints, retrieval and model output.',reviewSchema,async args=>(await inspect(args)).agents);
 tool('review_business_rules','Associate industry and founder rules with source references and acceptance scenarios.',reviewSchema,async args=>args.workflow==='release'&&args.source_type==='folder'?releaseReview(args,'review_business_rules'):({rules:(await inspect(args)).invariants}));
 tool('generate_regression_tests','Generate a local Node and Playwright contract suite and adapter instructions. For workflow release return runnable snapshot regression tests. No execution.',reviewSchema,async args=>{
  if(args.workflow==='release')return regressionSuite(args);
  const input=await loadInput(args);
  const investigation=(await import('./investigation.js')).investigate({...args,...input});return {...generate(investigation),bindings:investigation.graph.adapters,limits:investigation.graph.limits,revision:fingerprint(input,args).revision};
 });
 tool('simulate_recovery','Exercise an in-memory model with eight disposable failure scenarios. No connections to the app.',z.object({policy,scenarios:z.array(z.enum(Object.keys(failures))).min(1).max(8).optional()}).strict(),args=>({scope:'policy model only',results:simulate(args.policy,args.scenarios),movie:movie(args.policy,args.scenarios)}));
 tool('decide_release','Combine current review and caller-supplied local test evidence. Evidence is not independently authenticated.',reviewSchema.extend({tests:z.array(evidence).max(150)}),async args=>{
  if(args.workflow==='release'&&args.source_type==='folder'){if(args.tests.length)throw Error('Use standard mode for execution evidence.');return releaseReview(args)}
   const report=(await review(args)).structuredContent;
  return assess(report,args.tests);
 });
 server.registerTool('review_audience_journey',{description:'Run authorized staging steps. Supply also for up to four more journeys. Pass the last snapshot as previous_journeys to see only changed outcomes. Connect the first failed step and optional screenshot to likely source files.',inputSchema:journeySchema.extend({also:z.array(z.object({audience:z.string().min(1).max(80),goal:z.string().min(1).max(140),steps:journeySchema.shape.steps})).max(4).optional(),previous_journeys:z.array(z.object({id:z.string().length(64),signature:z.string().length(64),script:z.string().length(64),outcome:z.enum(['reached','stopped','unverified'])})).max(5).optional(),audience:z.string().min(1),goal:z.string().min(1),folder:z.string().optional()}),annotations:{readOnlyHint:false,destructiveHint:true}},async args=>{
  const files=args.folder?(await loadInput({source_type:'folder',source:args.folder})).files:[];
  const path=(await import('./investigation.js')).investigate({files,goals:[args]}).paths[0];
  const {data,images}=await replayJourneys(args)
  if(args.also||args.previous_journeys){const out=result(data);out.content.push(...images);return out}
  const journey=data.changes[0].journey,screenshot=images[0]?.data;
  const asserted=args.steps.some(s=>s.type.startsWith('expect_'));
  const output=result({...path,snapshot:data.snapshot,friction:data.changes[0].obstacle,mode:'observed staging steps',obstacle:journey.passed?(asserted?'No failed assertion':'No goal assertion supplied'):'Step '+journey.failedAt+' failed',journey});
  if(screenshot)output.content.push({type:'image',mimeType:'image/png',data:screenshot});
  return output;
 });
 server.registerTool('prove_fixture_improvement',{description:'Set ownership=true for a two-customer synthetic read proof with rendered evidence screenshots. Otherwise run the packaged synthetic invoice investigation and frozen tests in local Chromium. Returns both pending-state screenshots. No external app or input code.',inputSchema:z.object({approved_local_fixture:z.literal(true),ownership:z.boolean().optional()}).strict(),annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false}},args=>args.ownership?ownershipScreens():proveFixture());

 const folder=reviewSchema.omit({website_url:true}).extend({source_type:z.literal('folder')});
 server.registerTool('record_release',{
  description:'With save_expectations, create a new bugsy.behavior.json only after the owner approves the supplied controls and function digests for this revision. With permission, save a local folder review to private history and compare to its predecessor. Persists file paths, rules, route names and check metadata. Never saves source bodies or request credentials.',
  inputSchema:folder.extend({save_expectations:z.object({revision:z.string().regex(/^[0-9a-f]{24}$/),guards:z.array(z.object({id:z.string().regex(/^[0-9a-f]{24}$/),type:z.string().regex(/^[a-z]{1,16}$/),label:z.string().regex(/^[a-z0-9 ]{1,40}$/),valid:z.boolean()}).strict()).max(150),functions:z.array(z.object({id:z.string().regex(/^[0-9a-f]{24}$/),digest:z.string().regex(/^[0-9a-f]{24}$/)}).strict()).max(40)}).strict().optional(),save_locally:z.literal(true),label:z.string().trim().min(1).max(80),tests:z.array(evidence).max(150).default([])}).strict(),
  annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false}
 },async args=>{
  if(args.save_expectations){
   const {revision,guards,functions}=args.save_expectations
   if(!guards.length&&!functions.length)throw Error('Choose at least one approved expectation.')
   const {snapshot}=await import('./release-review.js')
   const {project,revision:current,files}=await snapshot(args.source,args.active_file)
   if(current!==revision)throw Error('Review the latest project before saving expectations.')
   const {collectControls}=await import('./control-replay.js')
   const {functionPlans}=await import('./function-replay.js')
   const controls=collectControls(files).rows,plans=functionPlans(files).chosen
   if(guards.some(g=>!controls.some(c=>c.stable&&c.id===g.id&&c.type===g.type))||functions.some(g=>!plans.some(p=>p.id===g.id)))throw Error('Expectation does not belong to this project.')
   const {writeFile}=await import('node:fs/promises')
   const {join}=await import('node:path')
   const path=join(project.root,'bugsy.behavior.json')
   await writeFile(path,JSON.stringify({version:1,guards,functions},null,2)+'\n',{flag:'wx',mode:0o600})
   return result({project,path,revision,saved:guards.length+functions.length,next:'Review the new snapshot. Run the approved checks again. Existing files are never replaced.'})
  }
  const report=(await review(args,{offline:true})).structuredContent;
  return result(await record(args.source,args.label,report,assess(report,args.tests)));
 });
 server.registerTool('forget_release_history',{description:'Delete saved release metadata for this project after confirming its latest release ID.',inputSchema:z.object({source:z.string().min(1),confirm_latest_id:z.string().uuid()}).strict(),annotations:{readOnlyHint:false,destructiveHint:true,openWorldHint:false}},async args=>result(await forget(args.source,args.confirm_latest_id)));
 tool('release_history','Read up to 30 recent saved releases for a folder. Compare two IDs, defaulting to the latest pair. Returns a portable Markdown summary.',
  z.object({source:z.string().min(1),before_id:z.string().uuid().optional(),after_id:z.string().uuid().optional()}).strict(),
  args=>history(args.source,args.before_id,args.after_id));
}
