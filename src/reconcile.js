import { Script, createContext } from 'node:vm'
import ts from 'typescript'

const json = JSON.stringify
function canonical(x) {
  if (Array.isArray(x)) return x.map(canonical)
  if (x && typeof x === 'object') return Object.fromEntries(Object.keys(x).sort().map(k => [k,canonical(x[k])]))
  return x
}
export function encode(x) {
  if (x === undefined || typeof x?.then === 'function') throw Error('Expected synchronous JSON')
  return json(canonical(x))
}

// Repeatable crossover of related histories, field values and adjacent boundaries.
export function* variants(seeds,count=2400) {
  let state=401
  const random=()=> (state=Math.imul(1664525,state)+1013904223>>>0)/4294967296
  const pick=a=>a[Math.floor(random()*a.length)]
  function visit(value,fn,key='') {
    if (!value || typeof value!=='object') return
    for (const k of Object.keys(value)) {
      fn(value,k,Array.isArray(value)?key:k)
      visit(value[k],fn,Array.isArray(value)?key:k)
    }
  }
  const pool=new Map(), numbers=[0,1,2,3,9,10,49,50,99,100,101,999,1000,10000]
  for(const seed of seeds) visit(seed,(obj,k,name)=>{
    const id=name+':'+typeof obj[k]
    if(!pool.has(id)) pool.set(id,[])
    pool.get(id).push(obj[k])
    if(typeof obj[k]==='number') numbers.push(obj[k])
  })
  yield* structuredClone(seeds)
  for(let i=0;i<count;i++){
    const x=structuredClone(pick(seeds))
    const loops=1+i%8
    for(let j=0;j<loops;j++){
      const slots=[]
      visit(x,(o,k,n)=>slots.push([o,k,n]))
      if(!slots.length) break
      const [o,k,n]=pick(slots), v=o[k], family=pool.get(n+':'+typeof v)
      if(Array.isArray(v)){
        const pos=Math.floor(random()*(v.length+1))
        const items=family?.flat()??v
        if(items.length && v.length<60 && random()<.6) v.splice(pos,0,structuredClone(pick(items)))
        else if(random()<.5) v.reverse()
        else v.splice(pos,1)
      } else if(typeof v==='number'){
        const local=[]
        visit(x,(a,b)=>{if(typeof a[b]==='number') local.push(a[b])})
        const base=pick([v,pick(local),pick(numbers),pick(numbers),Math.round(v*random()*2)])
        o[k]=base+pick([-1,0,0,1])
      } else if(typeof v==='boolean') o[k]=!v
      else if(family?.length) o[k]=structuredClone(pick(family))
    }
    yield x
  }
}

// This is a convenience context for reviewed, pure fixtures only, never a trust boundary.
export function compile(source){
  const ctx=createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}})
  const program=source.replace(/\bexport\s+(?=(?:function|const|let|var)\s+run\b)/g,'')
  new Script('"use strict";\n'+program+'\n;globalThis.invoke=run').runInContext(ctx,{timeout:500})
  const batch=new Script('inputs.map(s=>JSON.stringify(invoke(JSON.parse(s))))')
  return inputs=>{
    ctx.inputs=inputs.map(x=>json(x))
    return Array.from(batch.runInContext(ctx,{timeout:1200}),s=>encode(JSON.parse(s)))
  }
}

function edits(source){
  const file=ts.createSourceFile('fixture.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
  const options=[]
  const add=(node,choices)=>{
    const start=node.getStart(file),end=node.end, before=node.getText(file)
    for(const after of choices) if(before!==after)
      options.push({start,end,before,after,line:file.getLineAndCharacterOfPosition(start).line+1})
  }
  function walk(node){
    if(ts.isBinaryExpression(node)){
      const op=node.operatorToken.getText(file)
      const swaps={'<':['<=','>'],'>':['>=','<'],'<=':['<','>='],'>=':['>','<='],'===':['!=='],'!==':['==='],'&&':['||'],'||':['&&'],'+':['-'],'-':['+'],'*':['/'],'/':['*']}
      if(Object.hasOwn(swaps,op)) add(node.operatorToken,swaps[op])
      if(['+','-','*','/','||','&&'].includes(op)) add(node,[node.left.getText(file),node.right.getText(file)])
    }
    if(ts.isPropertyAccessExpression(node)&&node.expression.getText(file)==='Math'){
      const name=node.name.text
      for(const family of [['floor','round','ceil','trunc'],['min','max']]) if(family.includes(name)) add(node.name,family)
    }
    if(ts.isNumericLiteral(node)&&['0','1'].includes(node.text)) add(node,['0','1'])
    if(ts.isConditionalExpression(node)) add(node,[node.whenTrue.getText(file),node.whenFalse.getText(file)])
    ts.forEachChild(node,walk)
  }
  walk(file)
  return options.slice(0,180)
}
function differences(a,b,path='$',out=[]){
  if(out.length>=12||a===b)return out
  if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
    for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
      differences(a[k],b[k],path+(Array.isArray(a)?'[]':'.'+k),out)
    }
  }else out.push(path+(typeof a==='string'?' → '+a:''))
  return out
}
export function reconcile({source,seeds,oracle,prepare=x=>x,count=2400,rounds=6}){
  if(!Array.isArray(seeds)||!seeds.length||seeds.length>100) throw Error('Provide 1–100 JSON examples')
  const rows=[], seen=new Set()
  let skipped=0
  for(const raw of variants(seeds,count)){
    const input=prepare(raw)
    if(input==null){skipped++;continue}
    const key=json(input)
    if(seen.has(key))continue
    seen.add(key)
    rows.push({input})
  }
  if(!rows.length) throw Error('No valid inputs')
  const inputs=rows.map(r=>r.input)
  const expected=oracle(inputs)
  if(expected.length!==inputs.length)throw Error('Expected one oracle value per input')
  const score=(output,index)=>output===expected[index]
  let actual=compile(source)(inputs)
  const passes=()=>actual.filter(score).length
  const initial=passes(), changes=[]
  for(let i=0;i<rounds && passes()<rows.length;i++){
    const good=[],bad=[]
    actual.forEach((v,j)=>(score(v,j)?good:bad).push(j))
    const subset=[...bad.slice(0,128),...good.slice(0,128)]
    const sample=subset.map(j=>inputs[j])
    const leaders=[]
    for(const edit of edits(source)){
      const next=source.slice(0,edit.start)+edit.after+source.slice(edit.end)
      try{
        const values=compile(next)(sample)
        if(values.some((v,k)=>score(actual[subset[k]],subset[k])&&!score(v,subset[k])))continue
        const gain=values.filter((v,k)=>score(v,subset[k])).length
        if(gain>Math.min(128,good.length))leaders.push({edit,next,gain})
      }catch{/* discard invalid alternatives */}
    }
    let best
    for(const option of leaders.sort((a,b)=>b.gain-a.gain).slice(0,10)){
      try{
        const values=compile(option.next)(inputs)
        const gain=values.filter(score).length-passes()
        if(gain>(best?.gain??0)&&actual.every((v,j)=>!score(v,j)||score(values[j],j)))best={...option,values,gain}
      }catch{/* no evidence for this edit */}
    }
    if(!best) break
    source=best.next
    actual=best.values
    changes.push({...best.edit,additionalMatches:best.gain})
  }
  const groups=new Map()
  actual.forEach((value,i)=>{
    if(score(value,i))return
    const wanted=JSON.parse(expected[i]), got=JSON.parse(value)
    const signature=[...new Set(differences(wanted,got))].sort().join(', ')
    const old=groups.get(signature)
    const witness={signature,input:inputs[i],expected:wanted,actual:got}
    if(!old||json(witness).length<json(old).length) groups.set(signature,witness)
  })
  const examples=[...groups.values()].sort((a,b)=>json(a).length-json(b).length).slice(0,30)
  const check=compile(source)
  for(const w of examples){
    for(const key of Object.keys(w.input)){
      if(!Array.isArray(w.input[key])) continue
      for(let i=w.input[key].length-1;i>=0;i--){
        const x=structuredClone(w.input)
        x[key].splice(i,1)
        const trial=prepare(x)
        if(!trial) continue
        try{
          const wanted=JSON.parse(oracle([trial])[0]),got=JSON.parse(check([trial])[0])
          if([...new Set(differences(wanted,got))].sort().join(', ')===w.signature)
            Object.assign(w,{input:trial,expected:wanted,actual:got})
        }catch{/* keep the previous witness */}
      }
    }
  }
  return {source,report:{checked:inputs.length,skipped,initial,matched:passes(),changes,distinctRemaining:groups.size,examples},
    corpus:inputs.map((input,i)=>[input,JSON.parse(expected[i])])}
}
export function regression(corpus){
  return "import assert from 'node:assert/strict'\nimport {run} from './candidate.mjs'\nconst cases=JSON.parse("+json(json(corpus))+")\nfor(const [input,want] of cases)assert.deepStrictEqual(run(input),want)\nconsole.log(cases.length,'checks passed')\n"
}
