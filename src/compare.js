export function compareReports(before,after){
  if(!Array.isArray(before?.findings)||!Array.isArray(after?.findings))throw new Error('Provide two review reports with findings arrays.');
  const key=f=>`${f.id}::${f.evidence?.location||f.page||f.evidence?.url||''}`;
  const old=new Map(before.findings.map(f=>[key(f),f]));
  const current=new Map(after.findings.map(f=>[key(f),f]));
  const summarize=f=>({id:f.id,location:f.evidence?.location||f.page||f.evidence?.url||null,title:f.title,area:f.area,severity:f.severity,confidence:f.confidence,action:f.action});
  const introduced=[...current].filter(([id])=>!old.has(id)).map(([,f])=>summarize(f));
  const resolved=[...old].filter(([id])=>!current.has(id)).map(([,f])=>summarize(f));
  const persistent=[...current].filter(([id])=>old.has(id)).map(([,f])=>summarize(f));
  return {beforeId:before.id||null,afterId:after.id||null,introduced,resolved,persistent,counts:{introduced:introduced.length,resolved:resolved.length,persistent:persistent.length},scope:'Compares finding ID plus location when available. A moved line or changed scan coverage may look resolved; verify the underlying issue is fixed.'};
}
