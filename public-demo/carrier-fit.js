import {units,quote} from './carrier-rate.js'

const divisors=[3000,4000,5000,6000,7000], steps=[100,250,500,1000], modes=['floor','round','ceil']
const int=(n,lo,hi)=>Number.isInteger(n)&&lo<=n&&n<=hi
const bool=x=>typeof x==='boolean'
const prefer=(x,xs)=>[x,...xs.filter(y=>x!==y)]
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i)
const keys=['divisor','step','pool','included','threshold','first','extra','zones','remote','residential','fuelOnFees','fuelBps','rounding','minimum']
function valid(t){
 return t&&keys.every(k=>Object.hasOwn(t,k))&&Object.keys(t).length===keys.length&&
  divisors.includes(t.divisor)&&steps.includes(t.step)&&bool(t.pool)&&bool(t.fuelOnFees)&&modes.includes(t.rounding)&&
  int(t.included,0,5)&&int(t.threshold,8,40)&&int(t.first,1,500)&&int(t.extra,1,500)&&
  int(t.minimum,0,5000)&&int(t.remote,0,3000)&&int(t.residential,0,3000)&&int(t.fuelBps,0,3500)&&
  Array.isArray(t.zones)&&t.zones.length===4&&t.zones.every(x=>int(x,0,5000))
}
function validQuote({shipment:s,expected}){
 return s&&int(s.zone,0,3)&&bool(s.remote)&&bool(s.residential)&&int(expected,0,1e12)&&
 Array.isArray(s.packages)&&int(s.packages.length,1,12)&&s.packages.every(p=>int(p.grams,1,1e6)&&int(p.cm3,1,1e6))
}
function differences(a,b){
 return keys.filter(k=>k==='zones'?a.zones.some((v,i)=>v!==b.zones[i]):a[k]!==b[k])
}
// Invert a monotone integer surcharge exactly. An impossible cent value
// disqualifies this rounding mode and rate, without fitting any other field.
function undo(y,bps,fn){
 const x=Math.round(y*10000/(10000+bps))
 if(x+fn(x*bps/10000)===y)return x
 for(const z of [x-1,x+1])if(z>=0&&z+fn(z*bps/10000)===y)return z
 return -1
}
function finishFees(t,rows,original){
 const fn=Math[t.rounding],sets={}
 for(const {shipment:s,expected} of rows){
   const line=quote({...t,fuelBps:0,remote:0,residential:0},s)
   const value=t.fuelOnFees?undo(expected,t.fuelBps,fn)-line:expected-line-fn(line*t.fuelBps/10000)
   const key=s.remote?(s.residential?'both':'remote'):'residential'
   if(!int(value,0,key==='both'?6000:3000)||sets[key]!==undefined&&sets[key]!==value)return null
   sets[key]=value
 }
 const remote=sets.remote??(sets.both!==undefined&&sets.residential!==undefined?sets.both-sets.residential:original.remote)
 const residential=sets.residential??(sets.both!==undefined?sets.both-remote:original.residential)
 if(!int(remote,0,3000)||!int(residential,0,3000)||sets.both!==undefined&&sets.both!==remote+residential)return null
 return {...t,remote,residential}
}
function layouts(original,rows){
 const layouts=[]
 for(const divisor of prefer(original.divisor,divisors))for(const step of prefer(original.step,steps))for(const pool of [original.pool,!original.pool]){
   const t={divisor,step,pool}
   const n=rows.map(r=>units(t,r.shipment))
   const groups=[[],[],[],[]]
   rows.forEach((r,i)=>groups[r.shipment.zone].push(i))
   let possible=true
   for(const g of groups){
     g.sort((a,b)=>n[a]-n[b])
     for(let j=1;j<g.length;j++){
       const a=g[j-1],b=g[j]
       const diff=rows[b].expected-rows[a].expected
       if(diff<0||diff>(n[b]-n[a])*675){possible=false;break}
     }
   }
   if(possible)layouts.push({t,n,groups})
 }
 return layouts
}
export function fitCarrier({id,terms,quotes}){
 if(typeof id!=='string'||!id.length||!valid(terms)||!Array.isArray(quotes)||!int(quotes.length,1,2000)||!quotes.every(validQuote))throw Error('Use a supported contract and integer-cent quotes')
 const matched=quotes.filter(r=>quote(terms,r.shipment)===r.expected).length
 const result={id,initial:matched,total:quotes.length,candidate:terms,changes:[],status:'unchanged',checked:0}
 if(matched===quotes.length)return result
 result.status='pending'
 const bare=quotes.filter(r=>!r.shipment.remote&&!r.shipment.residential)
 const extras=quotes.filter(r=>r.shipment.remote||r.shipment.residential)
 if(bare.length<8||new Set(bare.map(r=>r.shipment.zone)).size<4){
   return {...result,reason:'Need at least eight quotes without fees spanning all four zones'}
 }
 const shapes=layouts(terms,bare)
 const order=bare.map((_,i)=>i).sort((i,j)=>bare[j].expected-bare[i].expected)
 const thresholdOrder=prefer(terms.threshold,range(8,40))
 const includedOrder=prefer(terms.included,range(0,5))
 const fuelOrder=prefer(terms.fuelBps,range(0,3500))
 const cost=Array(bare.length)
 let distance=Infinity,solutions=0
 const answers=new Set(),accepted=[]
 const maxChecks=250000
 outer:for(const fuelBps of fuelOrder)for(const rounding of prefer(terms.rounding,modes)){
   const fn=Math[rounding]
   let possible=true
   for(const i of order){
     cost[i]=undo(bare[i].expected,fuelBps,fn)
     if(cost[i]<0){possible=false;break}
   }
   if(!possible)continue
   const bottom=cost[order.at(-1)]
   shape:for(const {t,n,groups} of shapes){
     // All observations above the largest breakpoint share one marginal
     // rate across zones. Equal prices at the minimum carry no slope data.
     let tail
     for(const g of groups){
       const last=g.at(-1)
       for(let j=g.length-2;j>=0;j--){
         const i=g[j]
         if(n[i]<40||cost[i]===bottom)break
         if(n[last]===n[i])continue
         const slope=(cost[last]-cost[i])/(n[last]-n[i])
         if(!int(slope,1,500)||tail!==undefined&&tail!==slope)continue shape
         tail=slope
       }
     }
     for(const threshold of thresholdOrder){
       let extra=tail,first
       let ok=true
       for(const g of groups){
         let a,b
         for(const i of g){
           if(cost[i]===bottom)continue
           if(n[i]>=threshold){
             if(a!==undefined&&n[i]!==n[a]){
               const slope=(cost[i]-cost[a])/(n[i]-n[a])
               if(!int(slope,1,500)||extra!==undefined&&slope!==extra){ok=false;break}
               extra=slope
             }
             a=i
           }
           if(n[i]>=5&&n[i]<=threshold){
             if(b!==undefined&&n[i]!==n[b]){
               const slope=(cost[i]-cost[b])/(n[i]-n[b])
               if(!int(slope,1,500)||first!==undefined&&slope!==first){ok=false;break}
               first=slope
             }
             b=i
           }
         }
         if(!ok)break
       }
       if(!ok)continue
       for(const included of includedOrder){
         if(++result.checked>maxChecks)break outer
         let baseRate=first,tailRate=extra
         // Resolve a missing tier from any two exposed charges in one zone.
         let pair=null,consistent=true
         for(const g of groups){
           const last=g.at(-1)
           for(const i of g){
             if(cost[i]===bottom||i===last)continue
             const x=Math.max(0,Math.min(threshold,n[last])-included)-Math.max(0,Math.min(threshold,n[i])-included)
             const y=Math.max(0,n[last]-threshold)-Math.max(0,n[i]-threshold)
             const z=cost[last]-cost[i]
             if(baseRate!==undefined&&tailRate!==undefined){
               if(x*baseRate+y*tailRate!==z){consistent=false;break}
             }else if(x&&(!y||tailRate!==undefined))baseRate=(z-y*(tailRate??0))/x
             else if(y&&(!x||baseRate!==undefined))tailRate=(z-x*(baseRate??0))/y
             else if(pair&&pair.x*y!==pair.y*x){
               const det=pair.x*y-pair.y*x
               baseRate=(pair.z*y-pair.y*z)/det
               tailRate=(pair.x*z-pair.z*x)/det
             }else if(x||y)pair={x,y,z}
           }
           if(!consistent)break
         }
         if(!consistent)continue
         baseRate??=terms.first
         tailRate??=terms.extra
         if(!int(baseRate,1,500)||!int(tailRate,1,500))continue
         const add=i=>Math.max(0,Math.min(threshold,n[i])-included)*baseRate+Math.max(0,n[i]-threshold)*tailRate
         const zones=[]
         let minRequired=false
         for(const [zone,g] of groups.entries()){
           const last=g.at(-1)
           const intercept=cost[last]-add(last)
           const z=cost[last]===bottom?Math.min(terms.zones[zone],intercept):intercept
           if(!int(z,0,5000)){consistent=false;break}
           zones.push(z)
           for(const i of g){
             const raw=z+add(i)
             if(raw!==cost[i]){
               if(raw>cost[i]||cost[i]!==bottom){consistent=false;break}
               minRequired=true
             }
           }
           if(!consistent)break
         }
         if(!consistent)continue
         for(const fuelOnFees of [terms.fuelOnFees,!terms.fuelOnFees]){
         const minima=new Set(minRequired?[bottom]:[Math.min(terms.minimum,bottom),bottom])
         if(!minRequired){
           // If the lightest parcel carried an extra fee, infer the plateau
           // from the smallest adjusted quote for each fee combination.
           const base={...terms,...t,zones,first:baseRate,extra:tailRate,included,threshold,minimum:0,fuelBps,rounding,fuelOnFees,remote:0,residential:0}
           const offsets=new Map()
           for(const {shipment,expected} of extras){
             const raw=quote({...base,fuelBps:0},shipment)
             const gross=fuelOnFees?undo(expected,fuelBps,fn):expected
             const add=gross-(fuelOnFees?raw:quote(base,shipment))
             const key=Number(shipment.remote)*2+Number(shipment.residential)
             const prior=offsets.get(key)
             offsets.set(key,{low:Math.min(gross,prior?.low??Infinity),fee:Math.min(add,prior?.fee??Infinity)})
           }
           for(const {low,fee} of offsets.values()){
             const value=fuelOnFees?low-fee:undo(low-fee,fuelBps,fn)
             if(value>=0&&value<bottom)minima.add(value)
           }
         }
         for(const minimum of minima){
           if(!int(minimum,0,5000))continue
           const next=finishFees({...terms,...t,zones,first:baseRate,extra:tailRate,included,threshold,minimum,fuelBps,rounding,fuelOnFees},extras,terms)
           if(!next||!quotes.every(r=>quote(next,r.shipment)===r.expected))continue
           const key=JSON.stringify(next)
           if(answers.has(key))continue
           answers.add(key);accepted.push(next)
           solutions++
           const changes=differences(terms,next)
           const score=changes.length+Math.abs(next.fuelBps-terms.fuelBps)/10000+Math.abs(included-terms.included)/50
           if(score<distance){
             distance=score
             result.candidate=next
             result.changes=changes
           }
           if(solutions>=128)break outer
         }
         }
       }
     }
   }
 }
 result.solutionsFound=solutions
 result.truncated=solutions>=128||result.checked>maxChecks
 if(solutions){
   result.status='candidate'
   if(solutions>1)result.question=disagreement(accepted,result.candidate)
 }
 else result.reason='No exact candidate found. Check quote coverage, adjustments, rounding and supported terms.'
 return result
}

function disagreement(options,candidate){
 for(let n=1;n<=70;n++)for(let zone=0;zone<4;zone++)for(const flag of [0,1,2,3]){
   const shipment={packages:[{grams:n*candidate.step,cm3:1}],zone,remote:!!(flag&1),residential:!!(flag&2)}
   const expected=quote(candidate,shipment)
   const other=options.find(t=>quote(t,shipment)!==expected)
   if(other)return {shipment,candidateCents:expected,otherCents:quote(other,shipment),fields:differences(candidate,other)}
 }
}
