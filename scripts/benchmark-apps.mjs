// Fresh multi-file evaluation. Only the released MCP reads the synthetic files.
// Never import app code. Do not infer a negative result from a failed review.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve, sep} from 'node:path';
import {Client} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';

const corpus = new URL('../benchmarks/fresh-apps.json', import.meta.url);
const bytes = await readFile(corpus);
const apps = JSON.parse(bytes.toString().replace(/^\uFEFF/, ''));
assert.equal(apps.length, 12);
assert.equal(new Set(apps.map(a => a.id)).size, apps.length);
const entry = resolve(process.argv[2] || 'mcp.js');
const env = {...process.env};
delete env.SAAS_AUDIT_AI;
delete env.OPENAI_API_KEY;
const client = new Client({name:'fresh-apps', version:'1.0.0'}, {versionNegotiation:{mode:'auto'}});
const scratch = await mkdtemp(join(tmpdir(), 'mr-bugsy-corpus-'));
const results = [];
try {
  await client.connect(new StdioClientTransport({command:process.execPath, args:[entry], env}));
  const server = client.getServerVersion();
  for (const [i, app] of apps.entries()) {
    assert.ok(app.files.length >= 2 && app.description && app.id);
    const labels = Object.entries(app.labels);
    assert.equal(labels.length, 5);
    assert.ok(labels.some(([,v]) => v) && labels.some(([,v]) => !v));
    const source = join(scratch, String(i));
    for (const {path, content} of app.files) {
      const file = resolve(source, path);
      assert.ok(file.startsWith(source + sep) && !path.includes(':'));
      await mkdir(dirname(file), {recursive:true});
      await writeFile(file, content, {flag:'wx'});
    }
    const reply = await client.callTool({name:'review_saas_product',arguments:{
      source_type:'folder', source, description:app.description
    }});
    if(reply.isError){
      assert.match(reply.content[0].text,/No reviewable pages or files found/);
      for(const [label,expected] of labels) results.push({app:app.id,label,expected,observed:null,files:0,supplied:app.files.length});
      continue;
    }
    const {coverage, investigation:r} = reply.structuredContent;
    assert.ok(!r.limits.partial && !coverage.files.truncated && !coverage.files.failedEntries);
    const complete = coverage.files.analyzed === app.files.length;
    const keys = new Set([
      ...r.map.flatMap(m => m.surfaces.map(s => 'surface:'+m.resource+':'+s.surface)),
      ...r.agents.tools.map(t => 'authority:'+t.tool),
      ...r.invariants.map(item => 'domain:'+item.domain),
      ...(r.delivery.length ? ['delivery:premature'] : [])
    ]);
    for (const [label, expected] of labels) {
      assert.match(label, /^(?:surface:[a-z_]+:(?:database|api|cache|storage|retrieval|export|job)|authority:[\w.-]+|domain:(?:invoicing|marketplace|scheduling|subscription|collaboration|ai)|delivery:premature)$/);
      assert.equal(typeof expected, 'boolean');
      results.push({app:app.id,label,expected,observed:complete ? keys.has(label) : null, files:coverage.files.analyzed, supplied:app.files.length});
    }
  }
  function summarize(rows) {
    const count = (a,b) => rows.filter(r => r.expected===a && r.observed===b).length;
    const tp=count(true,true),tn=count(false,false),fp=count(false,true),fn=count(true,false);
    const ratio=(x,y)=>y ? Number((x/y).toFixed(4)) : null;
    return {matched:tp+tn,total:rows.length,unscored:rows.length-tp-tn-fp-fn,tp,tn,fp,fn,precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn)};
  }
  const summary = summarize(results);
  const byType = Object.fromEntries(['domain','surface','delivery','authority'].map(key =>
    [key,summarize(results.filter(r=>r.label.startsWith(key+':')))]));
  const report = {server, corpusSha256:createHash('sha256').update(bytes.toString().replace(/\r\n/g,'\n')).digest('hex'),
    summary,byType,fullyMatchedApps:apps.filter(a=>results.every(r=>r.app!==a.id || r.observed===r.expected)).length,results};
  console.log({server,summary,byType,fullyMatchedApps:report.fullyMatchedApps});
  console.table(results.filter(r=>r.observed!==r.expected));
  if (process.argv[3]) await writeFile(process.argv[3], JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  const baseline = new URL('../benchmarks/fresh-apps-0.7.0.json',import.meta.url);
  if (server.version !== '0.7.0' && !process.argv[3]) assert.equal(summary.matched,60,'Multi-file regression');
  if (server.version === '0.7.0' && !process.argv[3]) {
    assert.deepEqual(report, JSON.parse(await readFile(baseline,'utf8')), 'Released behavior changed');
  }
} finally {
  await client.close();
  await rm(scratch,{recursive:true,force:true});
}
