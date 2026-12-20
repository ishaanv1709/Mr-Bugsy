// Serializable runtime. No project code is loaded while generating a test file.
// Supply trusted local modules only when actually running the file.
export function exercise(run, spec, assert) {
 const {input, expect, checkpoints=[], relations=[], name='trace'}=spec
 const events=input.events
 const copy=x=>structuredClone(x)
 let calls=0
 const execute=xs=>{
  calls++
  return run(copy({...input,events:xs}))
 }
 const subset=(got,want,where)=>{
  if(want!==null&&typeof want==='object'&&!Array.isArray(want)){
   for(const [key,value] of Object.entries(want)){
    assert.ok(got && Object.hasOwn(got,key),where+' missing '+key)
    subset(got[key],value,where+'.'+key)
   }
  }else assert.deepStrictEqual(got,want,where)
 }
 const result=execute(events)
 if(expect!==undefined)subset(result,expect,name)
 for(const [length,expected] of checkpoints){
  assert.ok(Number.isInteger(length)&&length>=0&&length<=events.length,name+' invalid checkpoint')
  subset(execute(events.slice(0,length)),expected,name+' after '+length)
 }
 const id=spec.idIndex??0,time=spec.timeIndex??1,log=spec.logKey??'log'
 const ordered=[...events].sort((a,b)=>a[time]-b[time])
 const compare=(xs,label)=>assert.deepStrictEqual(execute(xs),result,name+' / '+label)
 if(relations.includes('deterministic'))compare(events,'repeat with clean state')
 if(relations.includes('timeOrder')){
  compare(ordered,'sorted timestamps')
  const groups=new Map()
  for(const event of ordered){
   if(!groups.has(event[time]))groups.set(event[time],[])
   groups.get(event[time]).push(event)
  }
  compare([...groups.values()].reverse().flat(),'reversed timestamp groups')
 }
 if(relations.includes('firstWins')){
  for(let i=0;i<Math.min(events.length,24);i++){
   const e=events[i], dup=copy(e)
   compare([...events.slice(0,i+1),dup,...events.slice(i+1)],'exact retry '+i)
   const other=events.find(x=>x[id]!==e[id])
   if(other){
    const collision=copy(other)
    collision[id]=e[id]
    collision[time]=e[time]
    compare([...events.slice(0,i+1),collision,...events.slice(i+1)],'same ID changed payload '+i)
   }
  }
 }
 if(relations.includes('orderedLog')){
  const ids=[...new Set(ordered.map(e=>e[id]))]
  assert.deepStrictEqual(result[log].map(x=>x[0]),ids,name+' / ordered log, once per id')
 }
 if(relations.includes('prefixLog')){
  for(let i=1;i<Math.min(ordered.length,24);i++){
   const earlier=execute(ordered.slice(0,i))[log]
   assert.deepStrictEqual(result[log].slice(0,earlier.length),earlier,name+' / stable outcomes through '+i)
  }
 }
 if(relations.includes('atomicRejection')){
  // Compare only same-timestamp prefixes. Advancing the clock may legitimately change state.
  const statuses=new Set(spec.rejections||[])
  for(let i=1;i<Math.min(ordered.length,24);i++){
   if(ordered[i][time]!==ordered[i-1][time])continue
   const prev=execute(ordered.slice(0,i)),next=execute(ordered.slice(0,i+1))
   if(next[log].length===prev[log].length+1&&statuses.has(next[log].at(-1)[1])){
    delete prev[log];delete next[log]
    assert.deepStrictEqual(next,prev,name+' / rejected operation mutated state '+i)
   }
  }
 }
 return calls
}

const families=[
 [/expir|deadline|window|interval|start|through|period/i,'Time bounds','Try one tick before, exactly at and one tick after every cutoff. Test two equal timestamps, empty gaps and an event arriving late with an older effective date.'],
 [/duplicate|dedup|first event|first per|only the first|idempot/i,'Event identity','Replay with an identical payload, then a conflicting one after a rejection. Put the chronologically earlier copy last in the input. Test that a discarded event cannot advance the clock.'],
 [/queue|waitlist|promot|reserve/i,'Queue progress','Block the oldest item while two smaller requests can fit. Free capacity without a new arrival. Check that every eligible entry progresses in original order and incomplete entries retain no partial holds.'],
 [/balance|credit|refund|receivable|allocat/i,'Conservation','Pay before issuing the debt. Use multiple payments and debt priorities different from insertion order. Reverse a partial amount across several allocations. Verify both credit and reopened debt and keep historical ordering distinct from display sorting.'],
 [/stock|inventory|quantity|sku/i,'Resource accounting','Aggregate repeated lines before comparing capacity. Combine a partial shipment, cancellation and reallocation. Check a second location carrying the same item and both supported zero stock and unsupported entries.'],
 [/book|calendar|overlap/i,'Rescheduling','Test touching versus overlapping ranges, a self-overlapping move, a failed move and a move of a waiting entry. Check promotion in the old location and expiry before processing the next action.'],
 [/meter|carry|tier|usage/i,'Recalculation','Use unequal rates and test both sides of the threshold, then a retroactive correction to zero. Compare downstream balances across empty periods and a rejected correction to a closed period.'],
 [/status|reject|precedence|error/i,'Rejection order','Trigger two rejection reasons at once. Verify the first specified error, unchanged business state and whether identity was consumed.'],
 [/sort|order|ascending/i,'Stable presentation','Deliberately separate arrival order, effective time and output ordering. Include mixed-case identifiers, ties and more than one active record.']
]
export function repairPlan(brief){
 const lines=brief.split(/\r?\n/)
 const checks=families.flatMap(([signal,topic,scenario])=>{
  const references=lines.flatMap((s,i)=>signal.test(s)?[i+1]:[])
  return references.length?[{topic,scenario,lines:references.slice(0,8)}]:[]
 })
 return {origin:'proposed from supplied requirements',checks,scope:'Review every relation against the contract. These are test ideas, not observed failures.'}
}
export function compileSuite(specs){
 if(!Array.isArray(specs)||!specs.length||specs.length>200||JSON.stringify(specs).length>500000)throw Error('Supply 1–200 bounded JSON traces')
 const modules=[...new Set(specs.map(s=>s.module))]
 for(const x of specs){
  if(typeof x.module!=='string'||!/^[\w-]+\.(?:mjs|js)$/.test(x.module))throw Error('Use an adjacent module filename')
  if(!Array.isArray(x.input?.events)||x.input.events.length>200||!x.input.events.every(Array.isArray))throw Error('Supply tuple events')
  if(!x.relations?.length&&!x.checkpoints?.length&&x.expect===undefined)throw Error('A trace needs an expectation or relation')
  if(x.relations&&!Array.isArray(x.relations))throw Error('Expected a list of relations')
  for(const r of x.relations||[])if(!['timeOrder','firstWins','orderedLog','prefixLog','deterministic','atomicRejection'].includes(r))throw Error('Unknown relation '+r)
  if(x.relations?.includes('atomicRejection')&&!x.rejections?.length)throw Error('Name the rejection statuses')
 }
 const code=[
 "import assert from 'node:assert/strict'",
 ...modules.map((m,i)=>"import {run as run"+i+"} from './"+m+"'"),
 exercise.toString(),
 'const runners=['+modules.map((_,i)=>'run'+i).join(',')+']',
 'const specs=JSON.parse('+JSON.stringify(JSON.stringify(specs))+')',
 'const modules='+JSON.stringify(modules),
 'let calls=0',
 'for(const s of specs)calls+=exercise(runners[modules.indexOf(s.module)],s,assert)',
 "console.log(specs.length+' traces passed, '+calls+' handler executions')"
 ].join('\n')
 return {filename:'regression.mjs',code,scope:'Only run locally after reviewing imports. Input must be disposable JSON. No handlers were executed.'}
}
