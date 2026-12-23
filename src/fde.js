import {authorityReport} from './approval.js'
import {operationalReview} from './operational-review.js'
import {deliverySignals} from './delivery-signals.js'
const capabilities=[
  {id:'automated-tests',title:'Automated regression tests',match:(files)=>files.filter(f=>/(^|\/)(test|tests|__tests__|e2e)\/|\.(test|spec)\./i.test(f.path)),priority:'high',verify:'Run one signup-to-first-value test and one cross-customer permission regression in CI.'},
  {id:'ci',title:'Continuous integration',match:(files)=>files.filter(f=>/\.github\/workflows\/|\.gitlab-ci|circleci\/|azure-pipelines/i.test(f.path)),priority:'high',verify:'Confirm tests, type checks, and security checks block a bad release.'},
  {id:'error-monitoring',title:'Production error capture',match:(files)=>files.filter(f=>/sentry|bugsnag|rollbar|opentelemetry|datadog/i.test(f.content)),priority:'high',verify:'Trigger a controlled staging error and confirm it reaches the right owner with release context.'},
  {id:'structured-logs',title:'Structured operational logs',match:(files)=>files.filter(f=>/pino|winston|structlog|logging\.getLogger|loguru|opentelemetry/i.test(f.content)),priority:'medium',verify:'Trace one request across app, job, and provider without exposing tokens or customer content.'},
  {id:'rate-limits',title:'Rate limits and quotas',match:(files)=>files.filter(f=>/rate.?limit|ratelimit|quota|usage.?limit/i.test(f.content)),priority:'high',verify:'Confirm per-account and per-tenant limits on login, invites, AI calls, and expensive exports.'},
  {id:'async-jobs',title:'Background jobs',match:(files)=>files.filter(f=>/bullmq|inngest|trigger\.dev|celery|sidekiq|queue\.add|enqueue/i.test(f.content)),priority:'medium',verify:'Confirm long-running work is queued, observable, and can resume after a worker restart.'},
  {id:'retry-timeout',title:'Retries and timeouts',match:(files)=>files.filter(f=>/retry|backoff|timeout|AbortController/i.test(f.content)),priority:'medium',verify:'Simulate a slow provider and confirm bounded retries, timeout, and user recovery.'},
  {id:'idempotency',title:'Idempotent operations',match:(files)=>files.filter(f=>/idempotencyKey\s*:|deduplicat|unique.*event|event.*unique|onConflictDoNothing/i.test(f.content)),priority:'high',verify:'Replay a payment or job event and confirm the user is charged or provisioned once.'},
  {id:'schema-migrations',title:'Database migrations',match:(files)=>files.filter(f=>/migrations?\/|prisma\/schema\.prisma|alembic\/versions/i.test(f.path)),priority:'high',verify:'Apply and roll back a schema change on a copy of production-like data.'},
  {id:'backup-restore',title:'Backup and restore',match:(files)=>files.filter(f=>/backup|restore|point.in.time/i.test(f.path+' '+f.content)),priority:'high',verify:'Restore a recent backup into staging and measure recovery time and data loss.'},
  {id:'health-check',title:'Health and readiness checks',match:(files)=>files.filter(f=>/healthz|readyz|\/health|healthcheck/i.test(f.path+' '+f.content)),priority:'medium',verify:'Confirm readiness fails when a required dependency is unavailable.'},
  {id:'rollback',title:'Safe rollout and rollback',match:(files)=>files.filter(f=>/rollback|feature.?flag|canary|blue.?green/i.test(f.path+' '+f.content)),priority:'medium',verify:'Rehearse disabling a bad release or feature without data loss.'},
  {id:'ai-budget',title:'AI cost guardrails',when:ctx=>ctx.ai,match:(files)=>files.filter(f=>/max[_A-Z]?tokens|maxOutputTokens|quota|budget|spend.?limit/i.test(f.content)),priority:'high',verify:'Cap tokens, requests, concurrency, and spend per customer; alert on an abnormal spike.'},
  {id:'webhook-integrity',title:'Payment webhook integrity',when:ctx=>ctx.billing,match:(files)=>files.filter(f=>/constructEvent|verifyWebhook|webhooks\.verify|signature\.verify/i.test(f.content)),priority:'high',verify:'Reject an unsigned event, then replay a valid event to confirm one-time processing.'},
  {id:'incident-runbook',title:'Incident ownership and runbook',match:(files)=>files.filter(f=>/incident|on.call|runbook|escalation/i.test(f.path+' '+f.content)),priority:'high',verify:'Name an owner, alert route, rollback decision, and customer communication step for one realistic incident.'},
  {id:'data-lifecycle',title:'Customer data export and deletion',match:(files)=>files.filter(f=>/data.?export|delete.?account|delete.?workspace|retention|purge/i.test(f.path+' '+f.content)),priority:'medium',verify:'Export and delete a disposable customer; verify files, jobs, caches, and backups follow the documented retention policy.'},
  {id:'tenant-observability',title:'Per-customer usage and error visibility',match:(files)=>files.filter(f=>/(tenantId|orgId|workspaceId|organizationId).{0,100}(metric|trace|log|usage)|(metric|trace|log|usage).{0,100}(tenantId|orgId|workspaceId|organizationId)/i.test(f.content)),priority:'medium',verify:'Locate latency, failures, and expensive operations for one test tenant without exposing customer content.'},
  {id:'configuration-validation',title:'Startup configuration validation',match:(files)=>files.filter(f=>/env\.parse|envSchema|validateEnv|cleanEnv|envalid|z\.object\([\s\S]{0,300}process\.env/i.test(f.content)),priority:'medium',verify:'Start staging with one required secret absent and confirm startup fails clearly before traffic is accepted.'},
  {id:'synthetic-critical-journey',title:'Synthetic business-flow monitoring',match:(files)=>files.filter(f=>/synthetic|playwright.*(?:cron|schedule)|monitor.*(?:signup|checkout|login)|(?:signup|checkout|login).*monitor/i.test(f.path+' '+f.content)),priority:'high',verify:'Run a disposable signup or checkout smoke path on a schedule and alert an owner when it fails.'},
  {id:'email-delivery',title:'Transactional email delivery and failure handling',match:(files)=>files.filter(f=>/resend|postmark|sendgrid|ses\.send|nodemailer|hard_bounce|DeliveryReceipt|email.*(?:bounce|delivery|failed)/i.test(f.content)),priority:'high',verify:'Confirm signup, reset, and invite email delivery, bounce handling, and resend from a disposable mailbox.'},
  {id:'queue-dead-letter',title:'Failed-job queue and replay',when:ctx=>ctx.jobs,match:(files)=>files.filter(f=>/dead.?letter|failedJobs|on\s*\(\s*['"]failed|retryJob|queue\.retry/i.test(f.content)),priority:'high',verify:'Force one disposable job to fail, confirm it is visible, and replay it without duplicate side effects.'},
  {id:'integration-silence',title:'Silent integration failure detection',match:(files)=>files.filter(f=>/missing.?event|last.?seen|lastSuccessful(?:Event|Sync)At|(?:last|latest)_success(?:ful)?_at|heartbeat|expected.?volume|stale.?integration|webhook.?lag/i.test(f.content)),priority:'high',verify:'Pause a disposable integration and confirm an alert fires before a customer reports missing data.'},
  {id:'provider-fallback',title:'Dependency failure behavior',match:(files)=>files.filter(f=>/circuit.?breaker|fallback|degrad|provider.?failover/i.test(f.content)),priority:'medium',verify:'Make one optional provider unavailable in staging and confirm the core journey either works or fails clearly.'},
  {id:'expand-contract-migration',title:'Backward-compatible schema rollout',match:(files)=>files.filter(f=>/expand.?contract|backward.?compatib|dual.?write|migration.?phase/i.test(f.path+' '+f.content)),priority:'medium',verify:'Run old and new app versions against the migrated staging schema and verify a safe rollback path.'},
  {id:'restore-drill',title:'Documented restore drill',match:(files)=>files.filter(f=>/\.restore\([\s\S]{0,350}(?:assert|mismatch|manifest|integrity)|restore.?drill|restore.?test|recovery.?test|disaster.?recovery/i.test(f.path+' '+f.content)),priority:'high',verify:'Restore a recent backup into isolated staging and measure recovery time and data completeness.'},
  {id:'release-smoke',title:'Post-deploy smoke verification',match:(files)=>files.filter(f=>/post.?deploy|smoke.?test|deploy.?check|release.?verify/i.test(f.path+' '+f.content)),priority:'high',verify:'Immediately after a staging release, check login, first value, billing, and one integration with disposable data.'},
  {id:'data-consistency',title:'Reconciliation of durable state',match:(files)=>files.filter(f=>/reconcil|consistency.?check|entitlement.?sync|ledger/i.test(f.path+' '+f.content)),priority:'medium',verify:'Compare provider and local entitlement or job state after delayed and duplicate events.'},
  {id:'usage-metering',title:'Per-tenant usage accounting',when:ctx=>ctx.ai||ctx.billing,match:(files)=>files.filter(f=>/usage.?meter|token.?usage|billable.?usage|metered.?event/i.test(f.content)),priority:'high',verify:'Attribute a disposable costly operation to the correct tenant exactly once and show the amount to the owner.'},
  {id:'support-diagnostics',title:'Support-visible request diagnostics',match:(files)=>files.filter(f=>/requestId|correlationId|traceId|helpCode\s*:\s*trace|support.?diagnostic/i.test(f.content)),priority:'medium',verify:'Use a safe request ID to trace one failed journey from user report to server logs without exposing customer content.'}
];

const technologies=[
  ['frontend',/next|react|vue|svelte|angular|vite/i],['api',/express|fastify|hono|fastapi|django|flask|graphql|trpc/i],
  ['database',/prisma|drizzle|supabase|postgres|mysql|mongodb|mongoose|sqlite/i],['identity',/clerk|auth0|next-auth|better-auth|firebase.?auth|supabase.?auth/i],
  ['billing',/stripe|paddle|lemonsqueezy|recurly/i],['ai',/openai|anthropic|gemini|bedrock|langchain|llamaindex/i],
  ['jobs',/bullmq|inngest|trigger\.dev|celery|sidekiq/i],['deployment',/vercel|netlify|cloudflare|docker|kubernetes|railway|fly\.io/i]
];

const routeSignals=[
  ['identity',/getServerSession|requireAuth|auth\s*\(|verifyToken|currentUser|clerkClient|request\.user/i,'A disposable anonymous request is denied when the route requires a user.'],
  ['tenant scope',/tenantId|orgId|workspaceId|organizationId|userId|accountId/i,'A second customer cannot read or mutate the first customer’s owned marker.'],
  ['input validation',/safeParse|\.parse\s*\(|validate\s*\(|schema|pydantic|serializer/i,'Malformed staging input is rejected without a partial write or internal error.'],
  ['bounded external work',/AbortController|timeout|deadline|signal\s*:/i,'A slow provider request times out and the user receives a recoverable result.'],
  ['idempotency',/idempoten|deduplicat|eventId|event\.id|unique\s*\(/i,'Repeating the same test event creates exactly one durable result.'],
  ['error reporting',/catch\s*\(|captureException|logger\.error|log\.error|reportError/i,'A controlled staging failure is traceable by the owner without leaking customer content.'],
];

export function reviewFde({operationsOnly=false,files=[],pages=[],description='',journeys=[],sourceType='folder'}){
  const toolAuthority=authorityReport(files)
  const flows=journeys.length?journeys:['signup','checkout','invite','export','cancel','onboarding']
  const operations=operationalReview(files,flows)
  files=files.filter(f=>!['bugsy-evidence.json','bugsy-tools.json'].includes(f.path)).map(f=>({...f,content:f.content.replace(/^\s*\/\/.*$/gm,'').replace(/\/\*[^]*?\*\//g,'')}));
  operations.sourceSignals=deliverySignals(files)
  const hasSource=files.length>0;
  const text=files.map(f=>`${f.path}\n${f.content}`).join('\n');
  const stack=technologies.map(([layer,regex])=>({layer,evidence:files.filter(f=>regex.test(f.path+' '+f.content)).slice(0,3).map(f=>f.path)})).filter(x=>x.evidence.length);
  const ctx={ai:/openai|anthropic|gemini|bedrock|\bAI\b/i.test(text+' '+description),billing:/stripe|paddle|lemonsqueezy|billing|subscription/i.test(text+' '+description),jobs:/bullmq|inngest|trigger\.dev|celery|sidekiq|queue\.add|enqueue/i.test(text)};
  const controls=capabilities.map(c=>{
    if(c.when&&!c.when(ctx))return {id:c.id,title:c.title,status:'applicability unclear',evidence:[],priority:c.priority,acceptance:c.verify};
    const evidence=c.match(files).slice(0,3).map(f=>f.path);
    return {id:c.id,title:c.title,status:evidence.length?'implementation signal':hasSource?'not verified':'source unavailable',evidence,priority:c.priority,acceptance:c.verify};
  });
  for(const control of controls){
    control.evidenceType='source sample';
    control.behaviorStatus='not tested';
    control.limitation='Infrastructure settings and shared services may be outside the sample.';
  }
  const routeFiles=files.filter(f=>/(^|\/)(api|routes|controllers|app)\/|route\.(?:js|ts)|views\.py/i.test(f.path)).slice(0,50).map(f=>f.path);
  const routeReadiness=operationsOnly?[]:files.filter(f=>routeFiles.includes(f.path)).slice(0,20).map(file=>({path:file.path,
    signals:routeSignals.map(([name,pattern,acceptance])=>({name,status:pattern.test(file.content)?'local implementation signal':'not verified in this file',acceptance})),
    note:'Middleware and shared helpers may implement these controls elsewhere; this is a route-local review, not a failure verdict.'}));
  const paths=(journeys.length?journeys:['signup','first useful result','billing','support']).map(name=>({name,verification:'not executed',acceptance:`Complete “${name}” with a disposable staging account, capture the result, error path, and elapsed time.`}));
  const failureModes=[
    {event:'Identity provider is slow or unavailable',expected:'Users see a recoverable error; existing sessions follow a documented policy.',evidenceStatus:controls.find(c=>c.id==='retry-timeout').status},
    {event:'AI provider times out or returns malformed output',expected:'The request has a bounded timeout and budget; no model output is executed or trusted without validation.',evidenceStatus:ctx.ai?controls.find(c=>c.id==='ai-budget').status:'applicability unclear'},
    {event:'Payment webhook is delayed or delivered twice',expected:'Entitlements reconcile correctly and duplicate events are idempotent.',evidenceStatus:ctx.billing?controls.find(c=>c.id==='idempotency').status:'applicability unclear'},
    {event:'Database migration or release fails',expected:'The release halts safely and can be rolled back or restored.',evidenceStatus:controls.find(c=>c.id==='rollback').status},
    {event:'A customer triggers many expensive requests',expected:'Per-customer limits contain latency and cost without affecting other tenants.',evidenceStatus:controls.find(c=>c.id==='rate-limits').status}
  ];
  const work=hasSource?controls.filter(c=>c.status==='not verified').sort((a,b)=>(a.priority==='high'?0:1)-(b.priority==='high'?0:1)).slice(0,10).map((c,index)=>({rank:index+1,title:c.title,reason:'No implementation signal found in sampled source; verify before treating this as a gap.',acceptance:c.acceptance,priority:c.priority})):[];
  return {kind:'fde_review',toolAuthority,operations,createdAt:new Date().toISOString(),sourceType,scope:{files:files.length,pages:pages.length,sourceStatus:hasSource?'sampled':'unavailable',method:'Read-only architecture and operations review; source code and migrations are not executed.'},architecture:{detectedLayers:stack,routeFiles,unknowns:['Actual deployment topology','Production traffic and latency','Data volumes and recovery objectives','Provider SLAs and cost limits']},controls,routeReadiness,criticalJourneys:paths,failureModes,shipPlan:work,
    releaseGates:[
      {gate:'First value',check:'Run the named critical journey with a disposable account on desktop and mobile.',proof:'Recorded result, elapsed time, first failure, and recovery path.'},
      {gate:'Customer boundary',check:'Run owned-record tests with two separate authorized staging customers across relevant routes.',proof:'Owner and non-owner status plus a unique owned marker; no credentials or response body in the report.'},
      {gate:'Failure recovery',check:'Inject one slow provider and one failed background job in staging.',proof:'Bounded timeout, retry budget, user message, owner alert, and a successful retry.'},
      {gate:'Safe release',check:'Rehearse a schema migration and rollback or forward fix on a production-like staging copy.',proof:'Migration duration, data integrity check, recovery decision, and accountable owner.'}
    ],summary:{implementationSignals:controls.filter(c=>c.status==='implementation signal').length,controlsNotVerified:controls.filter(c=>c.status==='not verified').length,routeFilesReviewed:routeReadiness.length,decision:'Hands-on staging and operations verification required before launch'},limitations:['An implementation signal does not prove a control works.','A missing signal in sampled files does not prove a control is absent.']};
}
