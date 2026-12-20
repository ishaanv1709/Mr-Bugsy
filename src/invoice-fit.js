// Fit integer metered tariffs from bundled observations. No per-line prices
// or access to the previous implementation are needed.
const count=(units,r)=>Math.max(0,Math.ceil((units-r.included)/r.block))
const price=(units,r)=>r.price*count(units,r)
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]??0
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const isInt=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max

export function fitInvoices({rates,history,blocks=[1,5,10,20,25,50,100],maxIncluded=300,maxPrice=500}){
 if(!Array.isArray(rates)||!rates.length||rates.length>150||!Array.isArray(history)||!history.length||history.length>10000||
    !Array.isArray(blocks)||!blocks.length||blocks.length>16||!blocks.every(x=>isInt(x,1,10000))||
    !isInt(maxIncluded,0,1000)||!isInt(maxPrice,1,100000))throw Error('Invalid tariff model or history size')
 const byId=new Map(rates.map((r,i)=>[r.id,i]))
 if(byId.size!==rates.length||rates.some(r=>typeof r.id!=='string'||!r.id||!isInt(r.price,1,maxPrice)||!isInt(r.included,0,maxIncluded)||!blocks.includes(r.block)))throw Error('Check tariff values and unique IDs')
 const groups=rates.map(()=>[])
 const initial=history.map(({lines,total},i)=>{
   if(!Array.isArray(lines)||!lines.length||lines.length>rates.length||new Set(lines.map(l=>l.id)).size!==lines.length||!isInt(total,-1e13,1e13))throw Error('Expected invoice with distinct lines and integer total')
   return lines.reduce((res,{id,units})=>{
     if(!byId.has(id)||!isInt(units,0,1e7))throw Error('Unknown item or invalid units')
     const j=byId.get(id)
     groups[j].push({i,units})
     return res-price(units,rates[j])
   },total)
 })
 const candidate=structuredClone(rates)
 const residual=initial.slice()
 const historySize=groups.reduce((s,g)=>s+g.length,0)
 if(historySize*blocks.length*(maxIncluded+1)>1e8)throw Error('Reduce invoice count or parameter range')
 // Each pass holds other prices fixed, fits a weighted integer least-squares
 // price for every block and allowance, then updates the shared residuals.
 function update(j,scale,consensus=false,near=false){
   const g=groups[j], r=candidate[j]
   if(g.length<3)return false
   const target=g.map(({i,units})=>residual[i]+price(units,r))
   const weights=g.map(({i})=>1/(1+(residual[i]/scale)**2))
   let best=Infinity, chosen=r
   const consider=(p,a,b,value)=>{
     if(value<best){best=value;chosen={...r,price:p,included:a,block:b}}
   }
   function loss(p,a,b){
     let v=0
     for(let k=0;k<g.length;k++){
       const delta=target[k]-p*Math.max(0,Math.ceil((g[k].units-a)/b))
       v+=delta===0?0:1+Math.min(1,Math.abs(delta)/scale)*.25
       if(v>best)return Infinity
     }
     return v
   }
   if(consensus&&g.every(({i})=>!residual[i]))return false
   const votes=new Uint32Array(maxPrice+1)
   if(consensus)consider(r.price,r.included,r.block,loss(r.price,r.included,r.block))
   for(const b of blocks){ if(near&&Math.abs(blocks.indexOf(b)-blocks.indexOf(rates[j].block))>1)continue
     // Moving the allowance up one unit only changes lines with one residue
     // class. Update sum(w*x*x) and sum(w*x*y) incrementally.
     const bins=Array.from({length:Math.min(b,maxIncluded+1)},()=>[])
     let xx=0,xy=0,yy=0
     for(let k=0;k<g.length;k++){
       const units=g[k].units, x=Math.ceil(units/b), w=weights[k]
       xx+=w*x*x;xy+=w*x*target[k];yy+=w*target[k]*target[k]
       if(units>0&&(units-1)%b<bins.length)bins[(units-1)%b].push(k)
     }
     for(let a=0;a<=maxIncluded;a++){
       let p=xx>1e-7?clamp(Math.round(xy/xx),1,maxPrice):r.price
       if(near)p=clamp(p,rates[j].price-32,rates[j].price+32)
       if(!consensus&&(!near||Math.abs(a-rates[j].included)<=32)){
         const v=yy-2*p*xy+p*p*xx
         consider(p,a,b,v+(b===rates[j].block?0:.0001)+Math.abs(a-rates[j].included)*1e-7)
       }else if(consensus){
         // Vote on exact unit prices. Historical adjustments need not have a
         // known distribution, and several other products may still be wrong.
         votes.fill(0)
         let top=p, max=0
         for(let k=0;k<g.length;k++){
           if(g[k].units<=a||target[k]<=0)continue
           const value=target[k]/Math.ceil((g[k].units-a)/b)
           if(!isInt(value,1,maxPrice))continue
           const n=++votes[value]
           if(n>max){top=value;max=n}
         }
         consider(top,a,b,loss(top,a,b))
       }
       for(const k of bins[a%b]){
         const x=Math.ceil((g[k].units-a)/b)
         if(x<=0)continue
         xx-=weights[k]*(2*x-1)
         xy-=weights[k]*target[k]
       }
     }
   }
   if(r.price===chosen.price&&r.included===chosen.included&&r.block===chosen.block)return false
   for(const {i,units} of g)residual[i]+=price(units,r)-price(units,chosen)
   candidate[j]=chosen
   return true
 }
 const rounds=[]
 const matched=arr=>arr.filter(v=>v===0).length
 // Start near the migration values, then release all bounds for refinement.
 for(let t=0;t<70;t++){
   const scale=t<6?Infinity:Math.max(.2,median(residual.map(Math.abs))*3)
   let changes=0
   for(let i=0;i<groups.length;i++)if(update(t%2?groups.length-1-i:i,scale,false,t<30))changes++
   rounds.push({phase:'fit',changes,matched:matched(residual)})
   if((t>=31&&!changes)||matched(residual)===history.length)break
 }
 {
   let changes=0
   for(let j=0;j<groups.length;j++)if(update(j,5,true))changes++
   rounds.push({phase:'consensus',changes,matched:matched(residual)})
 }
 const changed=[],pending=[]
 for(const [j,r] of candidate.entries()){
   const support=groups[j].filter(({i,units})=>residual[i]===0&&units>r.included)
   const ambiguous=!support.length||[r.included-1,r.included+1].some(a=>a>=0&&a<=maxIncluded&&groups[j].every(({i,units})=>residual[i]!==0||price(units,r)===price(units,{...r,included:a})))
   if(ambiguous||support.length<3)pending.push(r.id)
   if(JSON.stringify(r)!==JSON.stringify(rates[j]))changed.push({before:rates[j],after:r,support:support.length})
 }
 return {candidate,initial:matched(initial),matched:matched(residual),total:history.length,changed,pending,rounds,
   discrepancies:residual.flatMap((difference,index)=>difference?[{index,difference}]:[])}
}
