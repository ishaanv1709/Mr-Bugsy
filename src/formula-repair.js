import ts from 'typescript'

// Parse a small expression language. No source evaluation, imports or calls
// into the supplied application, even while ranking proposed changes.
const binary = {
 '+':(a,b)=>a+b, '-':(a,b)=>a-b, '*':(a,b)=>a*b, '/':(a,b)=>a/b, '%':(a,b)=>a%b,
 '<':(a,b)=>a<b, '>':(a,b)=>a>b, '>=':(a,b)=>a>=b, '<=':(a,b)=>a<=b,
 '===':(a,b)=>a===b, '!==':(a,b)=>a!==b, '==':(a,b)=>a==b, '!=':(a,b)=>a!=b,
 '&&':(a,b)=>a&&b, '||':(a,b)=>a||b
}
const round=['floor','ceil','round','abs']
const math=[...round,'min','max']
const call=(op,...args)=>({op,args})
const leaf=value=>({op:'leaf',value,args:[]})
function parse(source,keys){
 if(typeof source!=='string'||!source.trim()||source.length>500)throw Error('Expected a short formula')
 const f=ts.createSourceFile('input.js','('+source+')',ts.ScriptTarget.Latest,true,ts.ScriptKind.JS)
 if(f.parseDiagnostics.length||f.statements.length!==1||!ts.isExpressionStatement(f.statements[0]))throw Error('Expected one expression')
 let size=0
 function visit(n){
   if(++size>125||n.questionDotToken)throw Error('Unsupported expression')
   if(ts.isParenthesizedExpression(n))return visit(n.expression)
   if(ts.isIdentifier(n)&&keys.includes(n.text))return leaf(n.text)
   if(ts.isNumericLiteral(n)&&Number.isFinite(+n.text))return leaf(+n.text)
   if(ts.isConditionalExpression(n))return call('?',visit(n.condition),visit(n.whenTrue),visit(n.whenFalse))
   if(ts.isPrefixUnaryExpression(n)&&n.operator===ts.SyntaxKind.MinusToken)return call('neg',visit(n.operand))
   if(ts.isBinaryExpression(n)){
     const op=n.operatorToken.getText(f)
     if(Object.hasOwn(binary,op))return call(op,visit(n.left),visit(n.right))
   }
   if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&!n.expression.questionDotToken&&n.expression.expression.getText(f)==='Math'){
     const name=n.expression.name.text
     if(math.includes(name)&&(round.includes(name)?n.arguments.length===1:n.arguments.length>=2&&n.arguments.length<=6))
       return call(name,...n.arguments.map(visit))
   }
   throw Error('Only numeric fields, literals, comparisons, arithmetic, ternaries and supported Math functions are allowed')
 }
 return visit(f.statements[0].expression)
}
function render(n){
 if(n.text)return n.text
 const {op,args}=n
 if(op==='leaf')return String(n.value)
 const a=args.map(render)
 return n.text=op==='?'?'('+a[0]+' ? '+a[1]+' : '+a[2]+')':op==='neg'?'(-'+a[0]+')':
   math.includes(op)?'Math.'+op+'('+a.join(', ')+')':'('+a[0]+' '+op+' '+a[1]+')'
}
function values(n,xs){
 if(n.values)return n.values
 const op=n.op
 if(op==='leaf')return n.values=xs.map(x=>typeof n.value==='string'?x[n.value]:n.value)
 const vs=n.args.map(a=>values(a,xs))
 const [a,b,c]=vs, out=Array(xs.length)
 const fn=binary[op]??Math[op]
 for(let i=0;i<xs.length;i++)out[i]=op==='?'?(a[i]?b[i]:c[i]):op==='neg'?-a[i]:
   vs.length===1?fn(a[i]):vs.length===2?fn(a[i],b[i]):fn(...vs.map(v=>v[i]))
 return n.values=out
}
const families=[['+','-','*','/','%'],['<','<=','>','>=','===','!=='],['&&','||'],['min','max'],round]
// Field transpositions and allowance/threshold changes are common in bulk
// conversions. Keep paired replacements as one edit so a bad intermediate
// expression cannot hide an otherwise useful change.
function* pairs(root,keys){
 const leaves=[]
 function walk(n){if(n.op==='leaf')leaves.push(n);else n.args.forEach(walk)}
 walk(root)
 function replace(n,left,right){
   if(n===left)return right
   if(n===right)return left
   return n.op==='leaf'?n:call(n.op,...n.args.map(v=>replace(v,left,right)))
 }
 for(const [i,v] of leaves.entries()){
   for(const w of leaves.slice(i+1))if(typeof v.value===typeof w.value&&v.value!==w.value)yield replace(root,v,w)
 }
}
function* changes(n,keys,extended,compact){
 const {op,args,value}=n
 const [a,b,c]=args
 if(op==='leaf'){
   if(typeof value==='number'){
     const pool=new Set([0,1,2,3,4,5,7,10,12,15,20,24,25,30,50,60,100,365,1000,1024,3600,10000,60000,86400,value-1,value+1,value*10,value/10,value*2,value/2])
     if(extended)for(const x of [6,8,9,14,16,21,28,31,40,45,90,120,180,250,300,500,720,1440,360,100000,1000000,1000000000,2048,4096,8192,5000,6000,8000,100000000,262144,525600,604800,52,3650,144,2500,1500,3000,75,80,200,400,600,750,800,1048576,86400000])pool.add(x)
     if(!compact)for(const offset of [2,3,4,5,7,10,15,20,25,30,50,100]){pool.add(value+offset);pool.add(value-offset)}
     for(const x of pool)if(x!==value&&x>=0&&Number.isFinite(x))yield leaf(x)
   }
   if(!compact&&extended&&typeof value==='number'&&value>1)for(const k of keys)for(const op of ['+','-'])yield call(op,n,leaf(k))
   for(const k of keys)if(k!==value)yield leaf(k)
 }else{
   for(const family of families)if(family.includes(op))for(const alt of family)if(op!==alt)yield call(alt,...args)
   for(const child of args)yield child
   if(op==='?')yield call('?',a,c,b)
   if(['-','/','%'].includes(op))yield call(op,b,a)
   if(['min','max'].includes(op)&&args.length===2){
     for(const alt of ['+','-','*','/'])yield call(alt,a,b)
   }
   if(['+','-','/','*'].includes(op)){
     for(const alt of ['min','max'])yield call(alt,a,b)
     if(['+','-','/','*'].includes(a.op))yield call(a.op,a.args[0],call(op,a.args[1],b))
     if(['+','-','/','*'].includes(b.op))yield call(b.op,call(op,a,b.args[0]),b.args[1])
     for(const fn of round){
       if(a.op===fn)yield call(fn,call(op,a.args[0],b))
       if(b.op===fn)yield call(fn,call(op,a,b.args[0]))
     }
   }
   if(round.includes(op)&&a.args.length===2){
     yield call(a.op,call(op,a.args[0]),a.args[1])
     yield call(a.op,a.args[0],call(op,a.args[1]))
   }
   for(let i=0;i<args.length;i++){
     for(const updated of changes(args[i],keys,extended,compact)){
       const next=args.slice()
       next[i]=updated
       yield call(op,...next)
     }
   }
 }
 if(op==='leaf'&&typeof value==='number')return
 if(['+','-','/','*','leaf','min','max','?','%'].includes(op)){
   for(const r of round)yield call(r,n)
   for(const x of [0,1])yield call('max',leaf(x),n)
   for(const alt of ['+','-'])yield call(alt,n,leaf(1))
   if(extended){
     for(const k of keys){
       for(const alt of ['+','-','*','/','min','max'])yield call(alt,n,leaf(k))
     }
     for(const scale of [10,60,100,1000,10000])for(const alt of ['*','/'])yield call(alt,n,leaf(scale))
   }
 }
}
export function repairFormula({id,formula,examples},{width=26,depth=4,limit=45000,compact=false}={}){
 if(!Array.isArray(examples)||!examples.length||examples.length>500)throw Error('Supply 1–500 examples')
 const keys=Object.keys(examples[0].input)
 if(!keys.length||keys.length>24||keys.some(k=>!/^[A-Za-z_$][\w$]*$/.test(k)||k==='Math')||
    examples.some(({input,expected})=>!Number.isFinite(expected)||!input||Object.keys(input).length!==keys.length||keys.some(k=>!Object.hasOwn(input,k)||!Number.isFinite(input[k]))))throw Error('Expected consistent, finite numeric inputs and outputs')
 const xs=examples.map(e=>e.input)
 const original=parse(formula,keys)
 function measure(n){
   const v=values(n,xs)
   let matches=0, error=0
   for(let i=0;i<v.length;i++){
     const expected=examples[i].expected
     if(expected===v[i])matches++
     else error+=Number.isFinite(v[i])?Math.log1p(Math.abs(v[i]-expected)/(1+Math.abs(expected))):25
   }
   return {n,matches,error,score:matches-error}
 }
 const base=measure(original)
 let best=base, beam=[base], searched=0, steps=0
 const seen=new Set([render(original)])
 const rank=(a,b)=>b.score-a.score||render(a.n).length-render(b.n).length
 const found=[]
 for(let d=1;d<=depth&&best.matches<xs.length&&searched<limit;d++){
   const next=[], vectors=new Set()
   for(const parent of beam){
     const variants=function*(){
       if(!compact&&d<=2)yield* pairs(parent.n,keys)
       yield* changes(parent.n,keys,d===1||d===3,compact)
     }
     for(const n of variants()){
       const text=render(n)
       if(text.length>240||seen.has(text))continue
       seen.add(text)
       const m=measure(n)
       if(m.matches===xs.length)found.push(text)
       if(m.matches>best.matches||m.matches===best.matches&&rank(m,best)<0){best=m;steps=d}
       if(next.length<width||rank(m,next.at(-1))<0){
         const key=values(n,xs).join('|')
         if(vectors.has(key)){if(++searched>=limit)break;continue}
         vectors.add(key)
         next.push(m)
         next.sort(rank)
         if(next.length>width)next.pop()
       }
       if(++searched>=limit)break
     }
     if(searched>=limit)break
   }
   beam=next
 }
 if(!compact&&depth>=3&&best.matches<xs.length&&xs.length>=3){
   const alternate=repairFormula({id,formula,examples},{width,depth,limit,compact:true})
   if(alternate.matched>best.matches)return {...alternate,searched:alternate.searched+searched}
   searched+=alternate.searched
 }
 let question
 const alternatives=found.filter(t=>t!==render(best.n)).slice(0,8)
 if(alternatives.length){
   const probes=[]
   for(const x of xs.slice(0,12))for(const k of keys)for(const v of [0,1,x[k]-1,x[k]+1])probes.push({...x,[k]:v})
   const output=values(parse(render(best.n),keys),probes)
   for(const other of alternatives){
     const alt=values(parse(other,keys),probes)
     const i=alt.findIndex((v,i)=>Number.isFinite(v)&&Number.isFinite(output[i])&&output[i]!==v)
     if(i>=0){question={input:probes[i],proposed:output[i],alternative:alt[i],other};break}
   }
 }
 const before=values(original,xs), after=values(best.n,xs)
 const lost=examples.flatMap((e,i)=>before[i]===e.expected&&after[i]!==e.expected?[i]:[])
 const accepted=base.matches<xs.length&&best.matches===xs.length&&xs.length>=3
 return {id,formula,candidate:accepted?render(best.n):formula,proposal:best===base?formula:render(best.n),status:base.matches===xs.length?'unchanged':accepted?'candidate':'pending',
  initial:base.matches,matched:best.matches,total:xs.length,steps,searched,lost,
  alternatives,question,
  misses:examples.flatMap((e,i)=>after[i]===e.expected?[]:[{index:i,expected:e.expected,actual:Number.isFinite(after[i])?after[i]:null}]).slice(0,5)}
}
