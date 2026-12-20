import {coverageManifest} from './receipts.js';
import {createHash,randomUUID} from 'node:crypto';
import {homedir} from 'node:os';
import {mkdir,readdir,readFile,lstat,writeFile,unlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {compareReports} from './compare.js';
import {generate} from './regression.js';
import {decision} from './recovery.js';

const hash=s=>createHash('sha256').update(s).digest('hex');
export function fingerprint({files,pages},args){
 const fileHashes=Object.fromEntries(files.map(f=>[f.path,hash(f.content)]).sort(([a],[b])=>a<b?-1:a>b?1:0));
 const pageHashes=pages.map(p=>hash(JSON.stringify([p.url,p.status,p.html]))).sort();
 const brief=['source_type','description','resources','business_rules','goals','journeys','audiences'].map(k=>args[k]);
 return {fileHashes,revision:hash(JSON.stringify([fileHashes,pageHashes,brief]))};
}

export function assess(report,input){
 const plans=generate(report.investigation).plans;
 const unbound=[];
 const tests=[];
 const ids=new Set([...plans,...input].map(p=>p.id));
 for(const id of ids){
  const p=plans.find(x=>x.id===id);
  const candidates=input.filter(t=>t.id===id);
  const valid=candidates.filter(t=>t.revision===report.revision&&report.revision);
  const unverified=candidates.filter(t=>!valid.includes(t));
  if(unverified.length)unbound.push(id);
  // A failure is never silently converted into a pass by missing provenance.
  const match=valid.find(t=>t.status==='failed')||valid.find(t=>t.status==='unknown')||valid[0];
  const status=match?.status||(candidates.some(t=>t.status==='failed'&&!t.revision)?'failed':'unknown');
  tests.push({id,status,critical:!!p?.critical||candidates.some(t=>t.critical),reference:match?.reference,revision:match?.revision});
 }
 return {...decision(report,tests),manifest:coverageManifest(report,tests),revision:report.revision,tests,unbound,
  provenance:'A pass requires a matching revision of sampled files, pages and brief. Evidence remains caller-supplied. Mismatched records are listed in unbound.'};
}

function directory(source){
 const root=process.env.MR_BUGSY_HISTORY_DIR||join(homedir(),'.mr-bugsy','history');
 return join(resolve(root),hash(resolve(source)));
}
function snapshot(report,release,label){
 const {snapshot,limits}=report.investigation;
 const findings=report.findings.map(f=>({id:f.id,severity:f.severity,area:f.area,
  evidence:{location:f.evidence?.location||null}}));
 return {id:randomUUID(),recordedAt:new Date().toISOString(),revision:report.revision,label,
  coverage:report.coverage,findings,investigation:{snapshot,limits},
  release:{verdict:release.verdict,verify:release.verify,blockers:release.blockers,
   tests:release.tests.map(({id,status,critical,reference,revision})=>({id,status,critical,revision:revision||null,referenceHash:reference?hash(reference):null}))}};
}
const describe=r=>({id:r.id,recordedAt:r.recordedAt,label:r.label,revision:r.revision,
 verdict:r.release.verdict,blockers:r.release.blockers.length,verification:r.release.verify.length,
 passed:r.release.tests.filter(t=>t.status==='passed').length,checks:r.release.tests.length});
async function entries(source){
 const dir=directory(source);
 let files;
 try{
  const stat=await lstat(dir);
  if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Invalid local history directory');
  files=await readdir(dir);
 }catch(e){if(e.code==='ENOENT')return [];throw e}
 const rows=[];
 for(const file of files.filter(s=>/^\d{13}-[a-f0-9-]{36}\.json$/.test(s)).sort().reverse().slice(0,30)){
  const path=join(dir,file);
  const stat=await lstat(path);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size>2000000)throw Error('Invalid local history entry');
  const row=JSON.parse(await readFile(path,'utf8'));
  if(!file.endsWith(row.id+'.json'))throw Error('Invalid release identifier');
  rows.push(row);
 }
 return rows;
}
export async function record(source,label,report,release){
 const [last]=await entries(source);
 const row=snapshot(report,release,label);
 const dir=directory(source);
 await mkdir(dir,{recursive:true,mode:0o700});
 const data=JSON.stringify(row);
 if(Buffer.byteLength(data)>2000000)throw Error('Release snapshot exceeds the 2 MB local storage limit.');
 const path=join(dir,Date.parse(row.recordedAt)+'-'+row.id+'.json');
 await writeFile(path,data,{flag:'wx',mode:0o600});
 const comparison=last?compareReports(last,row):null;
 return {saved:describe(row),previous:last?describe(last):null,comparison,
  report:markdown(row,comparison),storage:'Local metadata only. The history view reads the latest 30 entries. Remove saved files from '+dir+' to clear this project.'};
}
export async function history(source,beforeId,afterId){
 const rows=await entries(source);
 const selected=(id,index)=>{
  if(!id)return rows[index];
  const row=rows.find(r=>r.id===id);
  if(!row)throw Error('Unknown release for this folder in the last 30 entries.');
  return row;
 };
 const after=selected(afterId,0);
 const before=selected(beforeId,after?rows.indexOf(after)+1:1);
 if(before&&before.id===after?.id)throw Error('Select two different releases.');
 const comparison=before&&after?compareReports(before,after):null;
 return {entries:rows.map(describe),comparison,evidence:after?.release.tests||[],provenance:'Caller-supplied results. SHA-256 identifies the reference string only. Artifact contents and execution are not independently verified.',report:after?markdown(after,comparison):null};
}
function markdown(r,comparison){
 const {passed,checks}=describe(r);
 // No user text, project paths, test references or source snippets in the portable summary.
 return ['# Mr Bugsy release review','',r.release.verdict,'','Revision '+r.revision,
  '',passed+' of '+checks+' checks reported passing for this sampled revision.',
  'Caller-supplied evidence. Stored reference hashes cannot verify artifact contents or execution.',
  r.release.blockers.length+' blockers and '+r.release.verify.length+' items requiring verification.',
  r.coverage.files.analyzed+' files sampled.',
  'Unknown critical checks: '+r.release.tests.filter(t=>t.critical&&t.status==='unknown').length+' · Unknown optional checks: '+r.release.tests.filter(t=>!t.critical&&t.status==='unknown').length,
  'Production and uninspected surfaces remain unverified. Simulations use synthetic state.',
  ...(comparison?['',comparison.changes.severity.escalated.length+' severity increases, '+comparison.changes.severity.deescalated.length+' decreases.',comparison.changes.tests.regressed.length+' test regressions, '+comparison.changes.tests.lostEvidence.length+' missing test results.',comparison.unverified.length+' findings without comparable coverage.']:[]),
  '','Results apply to the sampled revision. Review evidence locally before shipping.'].join('\n');
}

export async function forget(source,expectedId){
 const [row]=await entries(source);
 if(!row||row.id!==expectedId)throw Error('Review current history and confirm the latest release ID.');
 const dir=directory(source);
 let deleted=0;
 for(const name of await readdir(dir)){
  if(!/^\d{13}-[a-f0-9-]{36}\.json$/.test(name))continue;
  const path=join(dir,name),stat=await lstat(path);
  if(stat.isFile()&&!stat.isSymbolicLink()&&Number(name.slice(0,13))<=Date.parse(row.recordedAt)){await unlink(path);deleted++}
 }
 return {deleted};
}
