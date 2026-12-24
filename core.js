import {projectScope,skipTree} from './src/project-scope.js'
import { readFile, mkdtemp, rm, readdir, lstat } from 'node:fs/promises';
import { join, extname, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync, spawn } from 'node:child_process';
import dns from 'node:dns/promises';
import net from 'node:net';

const textExtensions = new Set(['.js','.mjs','.cjs','.cs','.java','.kt','.kts','.prisma','.jsx','.ts','.tsx','.json','.html','.css','.md','.mdx','.py','.rb','.go','.rs','.php','.vue','.svelte','.sql','.yml','.yaml','.toml','.env','.txt']);
const skipped = new Set(['node_modules','.git','.next','dist','build','coverage','vendor','.venv','.mr-bugsy']);

function privateIp(ip) {
  if(net.isIP(ip)===4){
    const [a,b,c]=ip.split('.').map(Number);
    return a===0||a===10||a===127||a>=224||
      a===100&&b>=64&&b<=127||a===169&&b===254||
      a===172&&b>=16&&b<=31||a===192&&(b===168||b===0&&c===0||b===0&&c===2)||
      a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113;
  }
  if(net.isIP(ip)===6){
    const lower=ip.toLowerCase();
    return lower==='::1'||lower==='::'||lower.startsWith('fc')||lower.startsWith('fd')||lower.startsWith('fe80')||lower.startsWith('::ffff:')||lower.startsWith('2001:db8:');
  }
  return true;
}
export async function safeUrl(value) { const u=new URL(value); if (!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port) throw new Error('Use a public HTTP(S) URL without credentials or a custom port.'); const addresses=await dns.lookup(u.hostname,{all:true}); if (!addresses.length||addresses.some(a=>privateIp(a.address))) throw new Error('Private and local addresses cannot be scanned.'); return u; }
async function limitedText(response,limit){const chunks=[];let size=0;for await(const chunk of response.body||[]){size+=chunk.length;if(size>limit)throw new Error('Response exceeds size limit.');chunks.push(chunk);}return Buffer.concat(chunks).toString('utf8');}
export async function fetchPublic(value,redirects=0) { if(redirects>5)throw new Error('Too many redirects.');const u=await safeUrl(value); const controller=new AbortController(); const timer=setTimeout(()=>controller.abort(),8000); const started=Date.now();try { const response=await fetch(u,{redirect:'manual',signal:controller.signal,headers:{'user-agent':'SaaS Audit MCP/0.1 (+local audit)'}}); if(response.status>=300&&response.status<400) { const location=response.headers.get('location'); if(!location) throw new Error('Redirect with no destination'); return fetchPublic(new URL(location,u).href,redirects+1); } const type=response.headers.get('content-type')||''; if(!type.includes('text/html')) throw new Error('URL did not return HTML.'); const length=Number(response.headers.get('content-length')||0); if(length>1_000_000) throw new Error('Page exceeds 1 MB.'); const html=await limitedText(response,1_000_000); return {url:u.href,status:response.status,headers:Object.fromEntries(response.headers),html,durationMs:Date.now()-started}; } finally { clearTimeout(timer); } }
function links(html,base) { const out=[]; for(const match of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["']/gi)){ try { const u=new URL(match[1],base); if(u.origin===new URL(base).origin && /^https?:$/.test(u.protocol) && !out.includes(u.href)) out.push(u.href); } catch {} } return out; }
export async function crawl(url) { const start=await safeUrl(url); const queue=[start.href], seen=new Set(), pages=[]; while(queue.length&&pages.length<8){ const next=queue.shift(); if(seen.has(next))continue; seen.add(next); try { const page=await fetchPublic(next); if(new URL(page.url).origin!==start.origin)continue; pages.push(page); for(const link of links(page.html,page.url)) if(!seen.has(link)&&queue.length<25)queue.push(link); }catch(error){pages.push({url:next,status:0,error:error.message,headers:{},html:''});} } return pages; }
export async function filesFromFolder(directory,replay=false){
  if(replay==='whole'){
   const files=await (await import('./src/whole-project.js')).wholeProject(directory)
   Object.defineProperty(files,'coverage',{value:{analyzed:files.length}})
   return files
  }
  directory=(await projectScope(directory)).root;
  const output=[];
  const coverage={analyzed:0,excludedEntries:0,failedEntries:0,truncated:false};
  Object.defineProperty(output,'coverage',{value:coverage});
  async function walk(dir){
    const names=await readdir(dir);
    if(dir!==directory&&skipTree(dir,names)){coverage.excludedEntries++;return;}
    for(const name of names.sort((a,b)=>Number(['package.json','tsconfig.json','jsconfig.json','readme.md'].includes(b.toLowerCase()))-Number(['package.json','tsconfig.json','jsconfig.json','readme.md'].includes(a.toLowerCase())))){
      if(output.length>=250){coverage.truncated=true;return;}
      if(skipped.has(name)||/^\.env(?:\.|$)/i.test(name)){coverage.excludedEntries++;continue;}
      const path=join(dir,name);
      try{
        const info=await lstat(path);
        if(info.isDirectory())await walk(path);
        else if(info.isFile()&&info.size<=100000&&textExtensions.has(extname(path).toLowerCase())){
          output.push({path:relative(directory,path).split('\\').join('/'),content:await readFile(path,'utf8')});
          coverage.analyzed++;
        }else coverage.excludedEntries++;
      }catch{coverage.failedEntries++;}
    }
  }
  await walk(directory);
  if(replay)Object.defineProperty(output,"replayFiles",{value:await (await import("./src/replay-sources.js")).replaySources(directory,skipped)})
  return output;
}
function cloneGithub(url,directory,depth=1){return new Promise((ok,bad)=>{const child=spawn('git',['clone','--depth',String(depth),...(depth===1?['--filter=blob:none']:[]),url,directory],{windowsHide:true,stdio:['ignore','ignore','pipe']});let err='';child.stderr.on('data',c=>err+=c.toString().slice(0,2000)); const timer=setTimeout(()=>child.kill(),25000);child.on('exit',code=>{clearTimeout(timer);code===0?ok():bad(new Error('GitHub import failed. Check that the repository is public. '+err.slice(-300)))});child.on('error',bad);});}
function githubUrl(value){const u=new URL(value); if(u.protocol!=='https:'||u.hostname!=='github.com'||u.search||u.hash||u.username||u.password||u.port||!/^\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/.test(u.pathname))throw new Error('Enter a public GitHub repository URL.');return u}
export async function checkoutGithub(value){
 const u=githubUrl(value)
 const base=await mkdtemp(join(process.cwd(),'bugsy-checkout-'))
 const target=join(base,'repo')
 await cloneGithub(u.href,target)
 return {target,revision:execFileSync('git',['rev-parse','--verify','HEAD'],{cwd:target,encoding:'utf8',windowsHide:true}).trim(),executed:false}
}
export async function sourceFromGithub(value,history,replay=false,readSnapshot){const u=githubUrl(value);const base=await mkdtemp(join(tmpdir(),'saas-audit-mcp-'));try{const target=join(base,'repo');if(history&&(!Number.isInteger(history.depth)||history.depth<2||history.depth>12))throw Error('Choose 2 to 12 revisions');await cloneGithub(u.href,target,history?.depth);
 if(readSnapshot){
  const commit=execFileSync('git',['rev-parse','--verify','HEAD'],{cwd:target,encoding:'utf8',timeout:8000,windowsHide:true}).trim()
  return await readSnapshot(target,commit)
 }
 const files=await filesFromFolder(target,replay);
 files.coverage.revision=execFileSync('git',['rev-parse','--verify','HEAD'],{cwd:target,encoding:'utf8',timeout:8000,windowsHide:true}).trim();
 if(history){const {rewind}=await import('./src/rewind.js');files.rewind=rewind(target,history)}
 return files;}finally{await rm(base,{recursive:true,force:true});}}
export async function aiReview(report,description){if(process.env.SAAS_AUDIT_AI!=='1'||!process.env.OPENAI_API_KEY)return null;const payload={model:process.env.OPENAI_MODEL||'gpt-4.1-mini',input:[{role:'system',content:'You are a critical SaaS product reviewer. Return only JSON with keys verdict (string), opportunities (array of objects with title, rationale, action). Base every claim on supplied evidence, distinguish hypotheses from observed facts, and never claim to have tested a workflow.'},{role:'user',content:JSON.stringify({description,audiences:report.audiences,journeys:report.journeys,summary:report.summary,evidence:report.evidence.slice(0,35),findings:report.findings.slice(0,25)})}],text:{format:{type:'json_object'}}};const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);try{const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',signal:controller.signal,headers:{authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'content-type':'application/json'},body:JSON.stringify(payload)});if(!r.ok)throw new Error('AI review unavailable');const data=await r.json();const output=data.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text;return output?JSON.parse(output):null;}catch{return null;}finally{clearTimeout(timer);}}

export async function probeStaging(url,authorized,requests=12,concurrency=2){if(authorized!==true)throw new Error('Set authorized=true only for a staging site you own or are permitted to test.');const count=Math.max(1,Math.min(30,Math.floor(Number(requests)||12)));const workers=Math.max(1,Math.min(3,Math.floor(Number(concurrency)||2)));await safeUrl(url);const results=[];let next=0;await Promise.all(Array.from({length:workers},async()=>{while(next<count){next++;try{const page=await fetchPublic(url);results.push({status:page.status,durationMs:page.durationMs});}catch(error){results.push({status:0,error:error.message});}}}));const times=results.filter(x=>x.durationMs!==undefined).map(x=>x.durationMs).sort((a,b)=>a-b);const percentile=p=>times.length?times[Math.min(times.length-1,Math.ceil(times.length*p)-1)]:null;return {url,requests:count,concurrency:workers,completed:results.length,errors:results.filter(x=>!x.status||x.status>=500).length,p50Ms:percentile(.5),p95Ms:percentile(.95),maxMs:times.at(-1)??null,results,scope:'Bounded GET-only staging probe. This is not a capacity benchmark.'};}

export function evaluateTenant(owner,other,expected_marker){
  const ownerCanRead=owner.status>=200&&owner.status<300;
  const otherCanRead=other.status>=200&&other.status<300;
  const sameBody=owner.body===other.body&&owner.body.length>0;
  const marker=typeof expected_marker==='string'&&expected_marker.length>0?expected_marker:null;
  const ownerHasMarker=marker?owner.body.includes(marker):null;
  const otherHasMarker=marker?other.body.includes(marker):null;
  const otherDenied=[401,403,404].includes(other.status);
  const verdict=!ownerCanRead||marker&&!ownerHasMarker?'inconclusive: owner response did not prove access to the test resource':otherCanRead&&otherHasMarker?'cross-tenant read observed':otherCanRead&&sameBody?'possible cross-tenant exposure':otherCanRead?'needs review: second account received a success response':otherDenied?'no cross-tenant read observed':'inconclusive: second account response did not prove denial';
  return {owner:{status:owner.status,bytes:owner.bytes,hasExpectedMarker:ownerHasMarker},other:{status:other.status,bytes:other.bytes,hasExpectedMarker:otherHasMarker},sameBody,verdict};
}

export async function checkTenantIsolation({resource_url,owner_token,other_token,owner_cookie,other_cookie,expected_marker,authorized},{urlValidator=safeUrl,fetcher=fetch}={}) {
  if(authorized!==true)throw new Error('Set authorized=true only for a staging resource and accounts you own or may test.');
  const useCookies=!!(owner_cookie||other_cookie);
  const ownerCredential=useCookies?owner_cookie:owner_token,otherCredential=useCookies?other_cookie:other_token;
  if(!ownerCredential||!otherCredential||ownerCredential===otherCredential)throw new Error('Provide two distinct test-account bearer tokens or session cookies.');
  const u=await urlValidator(resource_url);
  if(u.protocol!=='https:')throw new Error('Tenant checks require HTTPS.');
  async function get(credential){
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8000);
    try{const headers={'cache-control':'no-store','user-agent':'SaaS Audit MCP/0.2 (+local audit)'};headers[useCookies?'cookie':'authorization']=useCookies?credential:`Bearer ${credential}`;const r=await fetcher(u,{redirect:'manual',signal:controller.signal,headers});const body=await limitedText(r,100_000);return {status:r.status,bytes:body.length,body};}
    finally{clearTimeout(timer);}
  }
  const owner=await get(ownerCredential),other=await get(otherCredential);
  return {resource_url:u.href,...evaluateTenant(owner,other,expected_marker),scope:'Two authorized GET requests. Tokens, expected marker, and response bodies are not returned. A single resource check cannot prove complete isolation.'};
}

export async function checkTenantBoundary({base_url,cases,owner_token,other_token,owner_cookie,other_cookie,authorized},{urlValidator=safeUrl,fetcher=fetch}={}){
  if(authorized!==true)throw new Error('Authorized staging accounts are required.');
  if(!Array.isArray(cases)||cases.length<1||cases.length>12)throw new Error('Provide 1 to 12 test cases.');
  const useCookies=!!(owner_cookie||other_cookie);
  const ownerCredential=useCookies?owner_cookie:owner_token,otherCredential=useCookies?other_cookie:other_token;
  if(!ownerCredential||!otherCredential||ownerCredential===otherCredential)throw new Error('Provide two distinct test-account credentials.');
  const base=await urlValidator(base_url);
  if(base.protocol!=='https:')throw new Error('Tenant boundary checks require HTTPS.');
  const results=[];
  for(const item of cases){
    const method=(item.method||'GET').toUpperCase();
    if(!['GET','POST','PUT','PATCH','DELETE'].includes(method))throw new Error('Unsupported method.');
    if((item.surface==='write')===(method==='GET'))throw new Error('Write cases require a mutation method; other surfaces require GET.');
    if(method!=='GET'&&item.allow_mutation!==true)throw new Error('Mutation cases require allow_mutation=true on each case.');
    const target=await urlValidator(new URL(item.path,base).href);
    if(target.origin!==base.origin)throw new Error('Every test case must stay on the staging origin.');
    async function call(credential){
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
      try{
        const headers={'cache-control':'no-store','user-agent':'SaaS Audit MCP/0.2 (+local audit)'};
        headers[useCookies?'cookie':'authorization']=useCookies?credential:`Bearer ${credential}`;
        if(item.body!==undefined)headers['content-type']='application/json';
        const response=await fetcher(target,{method,redirect:'manual',signal:controller.signal,headers,body:item.body===undefined?undefined:JSON.stringify(item.body)});
        const body=await limitedText(response,100_000);
        return {status:response.status,bytes:body.length,body};
      }finally{clearTimeout(timer);}
    }
    try{
      const owner=await call(ownerCredential),other=await call(otherCredential);
      const observation=evaluateTenant(owner,other,item.expected_marker);
      const verdict=method==='GET'?observation.verdict:owner.status<200||owner.status>=300?'inconclusive: owner write failed':other.status>=200&&other.status<300?'cross-tenant mutation accepted':[401,403,404].includes(other.status)?'cross-tenant mutation denied in this test':'inconclusive: second account mutation response did not prove denial';
      results.push({name:item.name,surface:item.surface,method,path:target.pathname,owner:observation.owner,other:observation.other,verdict});
    }catch(error){results.push({name:item.name,surface:item.surface,method,path:target.pathname,verdict:'not verified',error:String(error.message||error).slice(0,160)});}
  }
  const surfaces=['detail','list','search','export','file','ai_retrieval','write'];
  const conclusive=new Set(['no cross-tenant read observed','cross-tenant read observed','cross-tenant mutation accepted','cross-tenant mutation denied in this test']);
  return {kind:'tenant_boundary_review',base_url:base.href,results,surfaceCoverage:surfaces.map(surface=>({surface,status:results.some(r=>r.surface===surface&&conclusive.has(r.verdict))?'tested':'not verified'})),scope:'Authorized, bounded staging requests only. Writes run only when each case explicitly allows mutation. No credentials, markers, request bodies, or response bodies are returned. Passing cases do not prove all tenant paths are isolated.'};
}

export async function withGithubFolder(value,review){
 const url=githubUrl(value)
 const {mkdtemp,rm}=await import('node:fs/promises')
 const base=await mkdtemp(join(tmpdir(),'bugsy-native-'))
 try{
  const target=join(base,'repo')
  await cloneGithub(url.href,target)
  return await review(target)
 }finally{await rm(base,{recursive:true,force:true})}
}
