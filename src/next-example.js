// Compare explicit, data-only candidate business policies in integer minor units.
const scalar=v=>Number.isSafeInteger(v)&&v>=0&&v<=10000000
export function amount(rule,x){
 const {free=0,unit=1,price=1,base=0,round='floor',cap=Number.MAX_SAFE_INTEGER}=rule
 if(!scalar(x)||![free,unit,price,base].every(scalar)||unit===0||!['floor','ceil','round'].includes(round)||!Number.isSafeInteger(cap)||cap<0)throw Error('Invalid bounded rule')
 return Math.min(cap,base+Math[round](Math.max(0,x-free)*price/unit))
}
export function nextExample({rules,examples=[],min=0,max=100}){
 if(!Array.isArray(rules)||rules.length<2||rules.length>40||!Array.isArray(examples)||examples.length>1000||!scalar(min)||!scalar(max)||max<min||max-min>10000)throw Error('Use 2–40 rules and a domain of at most 10001 integers')
 if(new Set(rules.map(r=>r.id)).size!==rules.length||rules.some(r=>typeof r.id!=='string'||!r.id.trim()||r.id.length>80))throw Error('Use distinct rule names')
 for(const r of rules)amount(r,min)
 if(examples.some(e=>!scalar(e.input)||e.input<min||e.input>max||!Number.isSafeInteger(e.expected)))throw Error('Example outside allowed range')
 const remaining=rules.filter(r=>examples.every(e=>amount(r,e.input)===e.expected))
 let question=null,score=Infinity
 if(remaining.length>1)for(let x=min;x<=max;x++){
  const groups=new Map()
  for(const r of remaining){
   const y=amount(r,x)
   if(!groups.has(y))groups.set(y,[])
   groups.get(y).push(r.id)
  }
  if(groups.size===1)continue
  const worst=Math.max(...[...groups.values()].map(ids=>ids.length))
  if(worst<score){
   score=worst
   question={input:x,choices:[...groups].map(([expected,ids])=>({expected,ids})),guaranteedEliminations:remaining.length-worst}
  }
 }
 return {status:!remaining.length?'inconsistent':remaining.length===1?'one supplied rule remains':question?'ask owner':'equivalent on supplied domain',
 remaining:remaining.map(r=>r.id),question,scope:{min,max,examples:examples.length}}
}
