export function compareReports(before,after){
  if(!Array.isArray(before?.findings)||!Array.isArray(after?.findings))throw new Error('Provide two review reports with findings arrays.');
  const key=f=>`${f.id}::${f.evidence?.location||f.page||f.evidence?.url||''}`;
  const old=new Map(before.findings.map(f=>[key(f),f]));
  const current=new Map(after.findings.map(f=>[key(f),f]));
  const summarize=f=>({id:f.id,location:f.evidence?.location||f.page||f.evidence?.url||null,title:f.title,area:f.area,severity:f.severity,confidence:f.confidence,action:f.action});
  const introduced=[...current].filter(([id])=>!old.has(id)).map(([,f])=>summarize(f));
  const resolved=[...old].filter(([id])=>!current.has(id)).map(([,f])=>summarize(f));
  const persistent=[...current].filter(([id])=>old.has(id)).map(([,f])=>summarize(f));
  const changes={};
  for(const field of ['routes','dependencies','workflows']){
    const a=before.investigation?.snapshot?.[field],b=after.investigation?.snapshot?.[field];
    changes[field]=a&&b?{added:Object.keys(b).filter(k=>!Object.hasOwn(a,k)),removed:Object.keys(a).filter(k=>!Object.hasOwn(b,k)),changed:Object.keys(b).filter(k=>Object.hasOwn(a,k)&&a[k]!==b[k])}:{status:'not measured'};
  }
  const risks=r=>new Set([...(r.release?.verify||[]),...(r.release?.blockers||[])]);
  const previous=risks(before),next=risks(after);
  changes.risks={introduced:[...next].filter(x=>!previous.has(x)),persistent:[...next].filter(x=>previous.has(x)),noLongerReported:[...previous].filter(x=>!next.has(x))};
  changes.coverageReduced=!!(after.coverage?.files?.truncated||after.coverage?.files?.failedEntries||after.coverage?.files?.analyzed<before.coverage?.files?.analyzed||after.coverage?.pages<before.coverage?.pages);
  return {changes,beforeId:before.id||null,afterId:after.id||null,introduced,resolved,persistent,counts:{introduced:introduced.length,resolved:resolved.length,persistent:persistent.length},scope:'Compares finding ID plus location when available. A moved line or changed scan coverage may look resolved; verify the underlying issue is fixed.'};
}
