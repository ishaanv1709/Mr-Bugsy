// Each output label describes one axis-aligned box. A positive example
// isolates one axis at a time. Every query also teaches us about other labels.
export function recoverPolicy({schema,rules,oracle,budget=1000}){
  const fields=Object.keys(schema)
  const cat=k=>Array.isArray(schema[k])
  const center=(k,d)=>cat(k)?d[0]:Math.floor((d[0]+d[1])/2)
  const range=k=>cat(k)?schema[k]:[schema[k].min,schema[k].max]
  const labels=new Set(rules.map(r=>r.label))
  if(!Number.isInteger(budget)||budget<1||budget>10000||!fields.length||fields.length>80||
    labels.size!==rules.length||!rules.length||rules.length>500)throw Error('Check budget, schema and unique labels')
  for(const k of fields){
    const d=range(k)
    if(!d.length||d.length>200||(cat(k)?d.some(v=>!['string','boolean','number'].includes(typeof v)):
      (!d.every(Number.isSafeInteger)||d[0]>d[1]||d.some(n=>Math.abs(n)>1e12))))throw Error('Invalid dimension '+k)
  }
  const inside=(k,d,v)=>cat(k)?d.includes(v):v>=d[0]&&v<=d[1]
  const cache=new Map(), rows=[], anchors=new Map(), pending=new Set()
  const candidate=structuredClone(rules)
  const anchorsFor=r=>Object.fromEntries(fields.map(k=>[k,center(k,r.when[k]??range(k))]))
  for(const r of rules){
    if(typeof r.label!=='string'||!r.when||typeof r.when!=='object')throw Error('Expected label and when')
    for(const [k,d] of Object.entries(r.when)){
      if(!fields.includes(k)||!Array.isArray(d)||!d.length||d.some(x=>!inside(k,range(k),x))||
        (!cat(k)&&(d.length!==2||!d.every(Number.isInteger)||d[0]>d[1])))throw Error('Invalid predicate '+k)
    }
  }
  function ask(input){
    const key=JSON.stringify(fields.map(k=>input[k]))
    if(cache.has(key))return cache.get(key)
    if(rows.length>=budget)return null
    const answer=oracle(structuredClone(input))
    if(!Array.isArray(answer)||answer.some(s=>!labels.has(s)))throw Error('Unknown oracle label or output shape')
    const record={input,answer:[...answer],hits:new Set(answer)}
    rows.push(record)
    for(const label of answer) if(!anchors.has(label)) anchors.set(label,input)
    cache.set(key,record)
    return record
  }
  for(const r of rules) if(!anchors.has(r.label)) ask(anchorsFor(r))

  function choices(k,d){
    const [lo,hi]=range(k)
    if(cat(k))return schema[k].filter(x=>x!==d[0])
    return [...new Set([d[0],d[1],d[0]-1,d[1]+1,lo,hi,Math.floor((lo+hi)/2),d[0]-2,d[1]+2])].filter(x=>x>=lo&&x<=hi)
  }
  function search(r,depth,limit){
    const root=anchorsFor(r), dims=Object.keys(r.when).sort((a,b)=>Number(cat(b))-Number(cat(a)))
    let left=limit
    function visit(start,x,n){
      if(left<=0||anchors.has(r.label)||rows.length>=budget)return
      if(n===0){ask(x);left--;return}
      for(let i=start;i<=dims.length-n;i++){
        const k=dims[i]
        for(const v of choices(k,r.when[k])) {
          if(v!==x[k])visit(i+1,{...x,[k]:v},n-1)
          if(left<=0||anchors.has(r.label))return
        }
      }
    }
    visit(0,root,depth)
  }
  for(const r of rules)if(!anchors.has(r.label))search(r,1,48)
  function solve(r){
    const anchor=anchors.get(r.label)
    if(!anchor)return false
    const next={}
    for(const [k,prior] of Object.entries(r.when)){
      const others=Object.keys(r.when).filter(p=>p!==k)
      const positive=rows.filter(row=>row.hits.has(r.label))
      const hull=others.map(p=>{
        const vs=positive.map(row=>row.input[p])
        return [p,cat(p)?[...new Set(vs)]:[Math.min(...vs),Math.max(...vs)]]
      })
      const yes=positive.map(row=>row.input[k])
      const no=new Set(rows.filter(row=>!row.hits.has(r.label)&&hull.every(([p,d])=>inside(p,d,row.input[p]))).map(row=>row.input[k]))
      function test(v){
        if(yes.includes(v))return true
        if(no.has(v))return false
        const row=ask({...anchor,[k]:v})
        return row?row.hits.has(r.label):null
      }
      if(cat(k)){
        const values=[]
        for(const v of schema[k]){
          const hit=test(v)
          if(hit===null)return false
          if(hit)values.push(v)
        }
        next[k]=values
      }else{
        // Express both edges as a monotone search outward from known positives.
        const edges=[]
        for(const direction of [-1,1]){
          let low=Math.max(...yes.map(v=>v*direction))
          let high=(direction===1?schema[k].max:-schema[k].min)+1
          for(const v of no) if(v*direction>low)high=Math.min(high,v*direction)
          const guess=direction===1?prior[1]:-prior[0]
          for(const v of [guess,guess+1,guess-1,guess+2]){
            if(v<=low||v>=high)continue
            const hit=test(v*direction)
            if(hit===null)return false
            if(hit)low=v
            else high=v
          }
          while(high-low>1){
            const mid=Math.floor((high+low)/2)
            const hit=test(mid*direction)
            if(hit===null)return false
            if(hit)low=mid
            else high=mid
          }
          edges.push(low*direction||0)
        }
        next[k]=edges
      }
    }
    r.when=next
    return true
  }
  for(const r of candidate)if(!solve(r))pending.add(r.label)
  for(const depth of [2,3]){
    for(const r of candidate)if(pending.has(r.label)&&rows.length<budget){
      search(r,depth,Math.max(1,Math.floor((budget-rows.length)/pending.size)))
      if(solve(r))pending.delete(r.label)
    }
  }
  const predict=(rs,x)=>rs.filter(r=>Object.entries(r.when).every(([k,d])=>inside(k,d,x[k]))).map(r=>r.label)
  const changes=[]
  for(const [i,r] of candidate.entries())for(const [field,after] of Object.entries(r.when)){
    const before=rules[i].when[field]
    if(after.length!==before.length||after.some(v=>!before.includes(v)))changes.push({label:r.label,field,before,after})
    else r.when[field]=before
  }
  const failures=rs=>rows.filter(({input,answer})=>JSON.stringify(predict(rs,input))!==JSON.stringify(answer))
  const left=failures(candidate)
  return {candidate,changes,pending:[...pending],queries:rows.length,initialMisses:failures(rules).length,remainingMisses:left.length,
    examples:left.slice(0,8).map(({input,answer})=>({input,answer,got:predict(candidate,input)})),
    replay:rows.map(({input,answer})=>[input,answer])}
}
