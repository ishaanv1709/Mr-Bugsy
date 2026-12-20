const location=f=>f.evidence?.location||f.page||f.evidence?.url||'';
const key=f=>f.id+'::'+location(f);
const fileKey=f=>key(f).replace(/:\d+(?::\d+)?$/,'');
const summarize=f=>({id:f.id,location:location(f)||null,title:f.title,area:f.area,severity:f.severity,confidence:f.confidence,action:f.action});
function changesIn(a,b){
 if(!a||!b)return {status:'not measured'};
 return {
  added:Object.keys(b).filter(k=>!Object.hasOwn(a,k)),
  removed:Object.keys(a).filter(k=>!Object.hasOwn(b,k)),
  changed:Object.keys(b).filter(k=>Object.hasOwn(a,k)&&a[k]!==b[k])
 };
}
export function compareReports(before,after){
 if(!Array.isArray(before?.findings)||!Array.isArray(after?.findings))throw new Error('Provide two review reports with findings arrays.');
 const changes={severity:{escalated:[],deescalated:[],unranked:[]}};
 function compareSeverity(previous,current){
  const from=String(previous.severity||'').toLowerCase();
  const to=String(current.severity||'').toLowerCase();
  if(from===to)return;
  const order=['info','low','medium','high','critical'];
  const direction=!order.includes(from)||!order.includes(to)?'unranked':order.indexOf(to)>order.indexOf(from)?'escalated':'deescalated';
  changes.severity[direction].push({id:current.id,location:location(current),from,to});
 }
 for(const field of ['routes','dependencies','workflows','files','obligations']){
  changes[field]=changesIn(before.investigation?.snapshot?.[field],after.investigation?.snapshot?.[field]);
 }
 const risks=r=>new Set([...(r.release?.verify||[]),...(r.release?.blockers||[])]);
 const previous=risks(before),next=risks(after);
 changes.risks={introduced:[...next].filter(x=>!previous.has(x)),persistent:[...next].filter(x=>previous.has(x)),noLongerReported:[...previous].filter(x=>!next.has(x))};
 const oldCoverage=before.coverage,coverage=after.coverage;
 changes.coverageReduced=!!(coverage?.files?.truncated||coverage?.files?.failedEntries||
  coverage?.failedPages||after.investigation?.limits?.partial||changes.files.removed?.length||
  (oldCoverage?.files?.analyzed||0)>(coverage?.files?.analyzed||0)||
  (oldCoverage?.pages||0)>(coverage?.pages||0));
 const old=before.findings.slice(),persistent=[],moved=[],candidates=[];
 for(const f of after.findings){
  const idx=old.findIndex(x=>key(x)===key(f));
  if(idx===-1)candidates.push(f);
  else {compareSeverity(old.splice(idx,1)[0],f);persistent.push(summarize(f))}
 }
 const introduced=[];
 for(const f of candidates){
  const idx=old.findIndex(x=>fileKey(x)===fileKey(f));
  if(idx===-1)introduced.push(summarize(f));
  else {
   const prior=old.splice(idx,1)[0];
   compareSeverity(prior,f);
   moved.push({...summarize(f),previousLocation:location(prior)});
  }
 }
 const absent=old.map(summarize);
 const resolved=changes.coverageReduced?[]:absent;
 const unverified=changes.coverageReduced?absent:[];
 const oldTests=new Map((before.release?.tests||[]).map(t=>[t.id,t.status]));
 const current=new Map((after.release?.tests||[]).map(t=>[t.id,t.status]));
 changes.tests={regressed:[],improved:[],lostEvidence:[],newFailures:[]};
 for(const [id,status] of oldTests){
  const now=current.get(id);
  if(status==='passed'&&now==='failed')changes.tests.regressed.push(id);
  if(status==='failed'&&now==='passed')changes.tests.improved.push(id);
  if(status!=='unknown'&&(!now||now==='unknown'))changes.tests.lostEvidence.push(id);
 }
 for(const [id,status] of current)if(status==='failed'&&!oldTests.has(id))changes.tests.newFailures.push(id);
 return {beforeId:before.id||null,afterId:after.id||null,changes,introduced,resolved,persistent,moved,unverified,
  counts:{introduced:introduced.length,resolved:resolved.length,persistent:persistent.length},
  scope:'Resolved means a signal disappeared at comparable coverage. Moved candidates and reduced coverage require follow-up. Changed test results are caller-supplied.'};
}
