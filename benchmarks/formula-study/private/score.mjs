import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'

const root = fileURLToPath(new URL('../',import.meta.url))
const read = name => fs.readFileSync(path.join(root,name))
const manifest = JSON.parse(read('manifest.json'))
for(const [file,digest] of Object.entries(manifest.sha256)){
  if(createHash('sha256').update(read(file)).digest('hex')!==digest) throw Error('Changed fixture '+file)
}

// Interpret only the specified expression language. Never run submitted code.
function compile(source,fields){
  if(typeof source!=='string'||source.length>240) throw Error('Expected expression up to 240 characters')
  const tokens=source.match(/[a-zA-Z_]\w*|(?:0|[1-9]\d*)(?:\.\d+)?|===?|!==?|<=|>=|&&|\|\||[^\s]/g)??[]
  let i=0
  const take = t=>tokens[i]===t && (++i,true)
  const need = t=>{if(!take(t)) throw Error('Expected '+t+' at token '+i)}
  const binary = {
    '||':[1,(a,b)=>a||b], '&&':[2,(a,b)=>a&&b],
    '==':[3,(a,b)=>a==b], '!=':[3,(a,b)=>a!=b],
    '===':[3,(a,b)=>a===b], '!==':[3,(a,b)=>a!==b],
    '<':[4,(a,b)=>a<b], '>':[4,(a,b)=>a>b], '<=':[4,(a,b)=>a<=b], '>=':[4,(a,b)=>a>=b],
    '+':[5,(a,b)=>a+b], '-':[5,(a,b)=>a-b],
    '*':[6,(a,b)=>a*b], '/':[6,(a,b)=>a/b], '%':[6,(a,b)=>a%b]
  }
  function expr(level=0){
    let fn
    if(take('(')){fn=expr();need(')')}
    else if(take('Math')){
      need('.')
      const name=tokens[i++]
      if(!['min','max','ceil','floor','round','abs'].includes(name)) throw Error('Invalid function')
      need('(')
      const args=[expr()]
      while(take(','))args.push(expr())
      need(')')
      if(args.length!==1 && !['min','max'].includes(name)) throw Error('Invalid arity')
      fn=x=>Math[name](...args.map(a=>a(x)))
    }else if(take('-')){const val=expr(7);fn=x=>-val(x)}
    else if(take('+')){const val=expr(7);fn=x=>+val(x)}
    else{
      const term=tokens[i++]
      if(fields.includes(term))fn=x=>x[term]
      else if(/^\d/.test(term))fn=()=>Number(term)
      else throw Error('Invalid term '+term)
    }
    while(Object.hasOwn(binary,tokens[i]) && binary[tokens[i]][0]>=level){
      const [p,op]=binary[tokens[i++]], left=fn,right=expr(p+1)
      fn=x=>op(left(x),right(x))
    }
    if(!level&&take('?')){
      const test=fn,yes=expr();need(':')
      const no=expr()
      fn=x=>test(x)?yes(x):no(x)
    }
    return fn
  }
  const f=expr()
  if(i!==tokens.length) throw Error('Unexpected token '+tokens[i])
  return f
}

const dir=process.argv[2]
if(!dir||!path.isAbsolute(dir))throw Error('Usage: node score.mjs <absolute catalog directory>')
const report={}
for(const domain of manifest.domains){
  const baseline=JSON.parse(read('public/'+domain+'.json'))
  const tests=JSON.parse(read('private/'+domain+'.json'))
  const submission=JSON.parse(fs.readFileSync(path.join(dir,domain+'.json')))
  if(!Array.isArray(submission)||submission.length!==baseline.length)throw Error('Invalid catalog '+domain)
  const result=report[domain]={passed:[],failed:{},cases:0,failedCases:0}
  baseline.forEach((row,i)=>{
    const candidate=submission[i]
    if(!isDeepStrictEqual({...candidate,formula:row.formula},row)||!Object.hasOwn(candidate,'formula'))throw Error('Changed metadata '+row.id)
    const cases=tests[row.id]
    let evaluate,reason
    try {evaluate=compile(candidate.formula,Object.keys(row.examples[0].input))}
    catch(e){reason=e.message}
    const failed=[]
    cases.forEach(({input,expected},index)=>{
      const actual=evaluate?.(input)
      if(!Number.isFinite(actual)||actual!==expected)failed.push(index)
    })
    result.cases+=cases.length
    result.failedCases+=failed.length
    if(failed.length)result.failed[row.id]={indices:failed,reason}
    else result.passed.push(row.id)
  })
}
console.log(JSON.stringify(report))
