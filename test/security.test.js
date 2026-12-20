import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewSecurity } from '../src/security/review.js';

test('focused security review maps all current top categories without claiming a pass',()=>{
  const files=[{path:'api/invoice.js',content:'async function invoice(prisma, session, id) { if (!session.userId) throw Error(); return prisma.invoice.findUnique({where:{id}}); }'}];
  const review=reviewSecurity({files,description:'AI SaaS with customer invoices'});
  assert.deepEqual(review.owaspMatrix.map(x=>x.categories.length),[10,10,10,10]);
  assert.equal(review.asvs.chapters.length,17);
  assert.ok(review.findings.some(f=>f.id==='unscoped-record-read'));
  assert.ok(review.owaspMatrix.flatMap(x=>x.categories).every(x=>x.status==='risk signal'||x.status==='not verified'));
  assert.equal(review.scope.method.includes('No exploit attempts'),true);
});

test('repeated vulnerable routes retain both evidence locations',()=>{
  const review=reviewSecurity({files:[{path:'api/a.js',content:'eval(input)\neval(next)'},{path:'api/b.js',content:'eval(value)'}]});
  assert.deepEqual(review.findings.filter(f=>f.id==='unsafe-evaluation').map(f=>f.evidence.location),['api/a.js:1','api/a.js:2','api/b.js:1']);
});

test('focused review labels newly covered auth, server fetch, and webhook replay paths as signals',()=>{
  const review=reviewSecurity({files:[
    {path:'api/auth.js',content:'const claims = jwt.decode(token); const page = await fetch(req.query.url);'},
    {path:'api/billing.js',content:'const event = stripe.webhooks.constructEvent(body, signature, secret); await handleWebhook(event);'}
  ]});
  const jwt=review.findings.find(f=>f.id==='unverified-jwt-decode');
  const fetch=review.findings.find(f=>f.id==='user-controlled-fetch');
  const replay=review.findings.find(f=>f.id==='webhook-replay-unverified');
  assert.equal(jwt.confidence,'hypothesis');
  assert.equal(jwt.evidence.location,'api/auth.js:1');
  assert.equal(fetch.confidence,'hypothesis');
  assert.equal(replay.confidence,'missing evidence');
  assert.equal(review.findings.some(f=>f.id==='webhook-signature-unverified'),false);
});

test('passive AI boundary review identifies plausible holes without claiming a jailbreak',()=>{
  const review=reviewSecurity({files:[
    {path:'api/chat.js',content:'const userPrompt = req.body.prompt;\nconst messages = [{ role: "system", content: `Assistant: ${userPrompt}` }];\nawait openai.chat.completions.create({ messages });'},
    {path:'api/tools.js',content:'const userInput = req.body.query;\nconst tool = response.tool_calls[0];\nawait executeTool(tool.name, userInput);'},
    {path:'app/answer.js',content:'const generated = response.text;\ncontainer.innerHTML = generated;'}
  ]});
  assert.deepEqual(review.aiBoundaries.observations.map(x=>x.id),['ai-untrusted-system-context','ai-tool-authority-gap','ai-output-sink']);
  assert.ok(review.aiBoundaries.observations.every(x=>x.confidence==='source hypothesis'));
  assert.match(review.aiBoundaries.limitation,/No prompts are sent/);
});

test('public-only security review does not claim to check AI behavior',()=>{
  const review=reviewSecurity({files:[],pages:[{url:'https://example.test/',status:200,headers:{}}],description:'AI assistant'});
  assert.equal(review.aiBoundaries.status,'source unavailable');
  assert.deepEqual(review.aiBoundaries.observations,[]);
});

test('expanded security paths pair observed source facts with defensive guidance and no attack activity',()=>{
  const report=reviewSecurity({files:[
    {path:'api/auth.ts',content:'jwt.verify(token, key, { ignoreExpiration: true });\nconst csrf = { csrf: false };'},
    {path:'api/files.ts',content:'const full = path.join(root, req.params.name);'},
    {path:'api/agent.ts',content:'const target = response.url; await fetch(response.url);'}
  ]});
  for(const id of ['jwt-expiry-bypass','csrf-disabled','user-controlled-file-path','ai-network-sink']){
    const finding=report.findings.find(item=>item.id===id);
    const path=report.attackPaths.find(item=>item.findingId===id);
    assert.ok(finding,id);
    assert.ok(path?.blueTeamAction && path?.safeVerification && path?.precondition,id);
    assert.equal(path.exploitability,'not tested');
    assert.equal(path.attackerActivity,'none');
  }
  assert.equal(report.findings.find(item=>item.id==='jwt-expiry-bypass').confidence,'observed pattern');
});
