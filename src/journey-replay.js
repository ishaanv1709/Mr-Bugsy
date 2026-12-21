import {createHash} from 'node:crypto'
import {runJourney} from '../browser.js'
function fingerprint(data){return createHash('sha256').update(JSON.stringify(data)).digest('hex')}
export function journeyRecord({audience,goal,steps,url},result){
 const id=fingerprint([new URL(url).origin,audience,goal])
 const asserted=steps.some(s=>s.type.startsWith('expect_'))
 const outcome=!result.passed?'stopped':asserted?'reached':'unverified'
 const script=fingerprint([new URL(url).pathname,steps.map(s=>[s.type,s.selector,s.text,s.url])])
 const signature=fingerprint([outcome,result.failedAt,new URL(result.finalUrl).pathname,result.steps.map(x=>[x.type,x.status,x.control?.name])])
 return {id,outcome,signature,script}
}
export async function replayJourneys(args,run=runJourney){
 const {also=[],previous_journeys:old=[]}=args
 const previous=new Map(old.map(v=>[v.id,v]))
 const specs=[args,...also]
 const ids=specs.map(s=>fingerprint([new URL(args.url).origin,s.audience,s.goal]))
 if(new Set(ids).size!==ids.length)throw Error('Use a distinct audience and goal for each journey')
 const snapshot=[],changes=[],images=[]
 for(const item of specs){
  const spec={...item,url:args.url,authorized:args.authorized,capture_screenshot:args.capture_screenshot}
  const {screenshot,...journey}=await run(spec)
  const current=journeyRecord(spec,journey),prior=previous.get(current.id)

  snapshot.push(current)
  previous.delete(current.id)
  if(prior?.signature===current.signature&&prior.script===current.script)continue
  const status=!prior?'new':prior.script!==current.script?'steps changed':prior.outcome==='reached'&&current.outcome==='stopped'?'recheck':current.outcome==='reached'&&prior.outcome==='stopped'?'recovered':'outcome changed'
  const last=journey.steps.find(s=>s.status==='failed')
  const obstacle=last?{step:last.step,atMs:journey.steps.reduce((n,s)=>n+s.durationMs,0),control:last.control??journey.steps.filter(s=>s.control).at(-1)?.control,
   suggestion:'Label the next action “'+item.goal.slice(0,80)+'” and make the expected result visible. Reproduce the stop before attributing user abandonment.'}:null
  const row={audience:item.audience,goal:item.goal,status,current,obstacle,journey}
  if(screenshot){row.image=images.length;images.push({type:'image',mimeType:'image/png',data:screenshot})}
  changes.push(row)
 }
 return {data:{snapshot,changes,missing:[...previous.keys()],scope:'Approved journey observations only. Stopped steps may be timeouts. Field values are excluded from comparisons. Screenshots may contain visible customer data.'},images}
}
