import {posix} from 'node:path'
import ts from 'typescript'
import {randomUUID} from 'node:crypto'
import {docker} from './native-review.js'
import {fingerprint,production} from './application-map.js'

const images={py:'python:3.13-slim',js:'node:22-alpine',php:'php:8.3-cli-alpine',go:'golang:1.24-alpine'}
const select=/to_?cents|format|subtotal|discount|duration|timezone|validate_bool|validate_string|minutes|seconds|amount|total|page_numbers|page_range|bytes|file_?size|calculate|quantity|unitprice|percent|slotAt|convert|rounding|toHours|toDays/i
const outOfScope=/password|credential|secret|auth|token|session|permission|crypto|admin|encrypt|decrypt|signing|access|cookie|oauth|payment|hash|transport|security|api_?key/i
const pure=/\breturn\b/
const external=/\b(?:exec|eval|fetch|include|require|process|spawn|system|open|import|globalThis|global|window|document|database|request|subprocess|os|sys|curl|http|file_get_contents|shell_exec|print|printf|console|logger|self|this|super|unsafe|reflect|gointernal|exit)\b|\$\w+->|::|__\w+__|\/\/go:/i
const sample=(name,str)=>{
 if(/validate_string/i.test(name))return ['Example','0','2024-02-29']
 if(/to_?cents/i.test(name))return [0,1,1.01,1.005,1.015,2.675,12.34,19.99]
 if(str&&/size.*bytes/i.test(name))return ['1K','2M','1G','1024','1048576']
 if(/timezone/i.test(name))return [0,1,5.5,5.75,-3.5]
 if(/bool/i.test(name))return [false,true,0,1]
 if(/page_numbers|page_range/i.test(name))return [1,2,5,9,10]
 if(/value[s]$/i.test(name)&&!str)return [0,1,23,41]
 if(str)return /format/i.test(name)?['Example','100%%','%s','%d','%']:['0','1','12.30','Example','2024-02-29']
 return [0,1,59,60,61,1023,1024,3600,86400]
}
function goImports(code){
 const libs={fmt:'fmt',math:'math',time:'time',strconv:'strconv',strings:'strings',unicode:'unicode'}
 return Object.entries(libs).filter(([key])=>new RegExp('\\b'+key+'\\.').test(code)).map(([,v])=>'import "'+v+'"').join('\n')
}
export function functionPlans(files){
 const list=[],counts={},sources=new Map(files.map(f=>[f.path,f.content]))
 for(const file of files){
  const suffix=file.path.match(/\.(js|ts|php|py|go)$/)?.[1]
  if(!suffix||!production(file.path)||outOfScope.test(file.path)||file.content.length>220000||!select.test(file.content))continue
  const lang=suffix==='ts'?'js':suffix
  const regex=lang==='py'?/^def (\w+)\(([^()\n]{1,100})\)[^:\n]*:[ \t]*\n(?:[ \t][^\n]*(?:\n|$)|\n)+/gm:
   lang==='go'?/^func (\w+)\(([\w ]+)\) (?:string|bool|int|float64|int64) \{\s*[\s\S]{1,2600}?^\}/gm:
   lang==='php'?/^([ \t]*)(?:(?:public|protected|private|static)\s+)*function (\w+)\(([^()\n]{1,110})\)[^;{\n]*\s*\{[\s\S]{1,3500}?^\1\}/gm:
   /^(?:export )?function (\w+)\(([^()\n]{1,130})\)[^;{\n]*\{[\s\S]{1,1250}?^\}/gm
  const content=file.content.replaceAll('\r','')
  for(const m of content.matchAll(regex)){
   const name=m[lang==='php'?2:1],params=m[lang==='php'?3:2]
   if(!select.test(name)||outOfScope.test(name)||!pure.test(m[0])||external.test(m[0])||m[0].length>3600)continue
   const args=params.split(',').map(x=>x.trim())
   if(args.length>2||args.some(x=>!x||/[={}()[\]&*]/.test(x))||/^(?:remove|set|delete|update|create|send|reset|drop|run|save|start|write|load|reset)/i.test(name))continue
   if(lang==='php'&&args.some(x=>!/^\??(?:(?:string|int|float|bool)\s+)?\$\w+$/.test(x)))continue
   if(lang==='js'&&(/\b(?:dayjs|getDayJsInstance|state|dispatch|store|locale|use[A-Z]\w*)\b/.test(m[0])||args.some(x=>/:/.test(x)&&!/:\s*(?:number|string)\b/.test(x))))continue
   if(lang==='go'&&(!/^\w+ (?:string|int|int64|float64)$/.test(params)||/\b(?:go |chan |interface|defer |panic\()/.test(m[0])))continue
   const values=sample(name,/\b(?:str|string)\b/i.test(args[0]))
   let body=m[0]
   if(lang==='js'){
    if(/\b(?:async|await|yield)\b/.test(body))continue
    const constants=[]
    for(const c of content.matchAll(/^(?:export )?const ([A-Z][A-Z_0-9]{2,64})\s*=\s*([0-9]{1,6});?\s*$/gm))if(body.includes(c[1]))constants.push('const '+c[1]+'='+c[2]+';')
    for(const dependency of content.matchAll(/import\s*\{([\w,\s]+)\}\s*from\s*['"](\.\.?\/[\w./-]+)['"]/g)){
     const target=posix.join(posix.dirname(file.path),dependency[2])
     const candidates=[target,target+'.ts',target+'.js'].filter(x=>sources.has(x))
     if(candidates.length!==1)continue
     const imported=dependency[1].split(',').map(s=>s.trim())
     for(const c of sources.get(candidates[0]).matchAll(/^export const ([A-Z][A-Z_0-9]{2,64})\s*=\s*([0-9]{1,6});?\s*$/gm))if(imported.includes(c[1])&&body.includes(c[1]))constants.push('const '+c[1]+'='+c[2]+';')
    }
    body=constants.join('\n')+'\n'+ts.transpileModule(body.replace(/^export /,''),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
   }
   if(lang==='py')body=[...file.content.matchAll(/^([A-Z][A-Z_0-9]{2,64})\s*=\s*([0-9]{1,6})[ \t]*$/gm)].filter(m=>body.includes(m[1])).map(m=>m[0]).join('\n')+'\n'+body
   if(lang==='py'&&/\.total_seconds\(\)/.test(body)&&args.length===1)body+='\n_original='+name+'\ndef '+name+'(n):\n    return _original(datetime.timedelta(seconds=n))'
   if(lang==='py'&&/\.number\b/.test(body)&&/\.currency\b/.test(body)&&args.length===1)body+='\nfrom types import SimpleNamespace\n_original='+name+'\ndef '+name+'(n):\n    return _original(SimpleNamespace(number=n,currency="USD"))'
   if(lang==='py'&&/\bis (?:date|time|datetime)\b/.test(body))body='from datetime import datetime,date,time\n'+body
   if(lang==='php')body=body.replace(/^[^{]*?function /,'function ')
   const adapted=lang==='py'&&body.includes('_original=')?body.includes('SimpleNamespace')?'amount record with synthetic USD':'duration in seconds':null
   const inputs=values.map(x=>args.length===2?[x,10]:[x])
   const id=fingerprint([file.path,name,params])
   const source=file.path+':'+(content.slice(0,m.index).split('\n').length)
   const score=(args.length===1?12:0)+(/size|seconds|timezone|page_numbers|validate_bool|formatting|slotAt|to_?cents/i.test(name)?8:0)+(/^(?:format|calculate|convert)/i.test(name)?3:0)-Math.floor(body.length/350)
   list.push({id,name,lang,source,body,inputs,score,adapted})
   counts[lang]=(counts[lang]||0)+1
   if(list.length>=800)break
  }
  if(list.length>=800)break
 }
 const chosen=[]
 for(const lang of Object.keys(images)){
  chosen.push(...list.filter(x=>x.lang===lang).sort((a,b)=>b.score-a.score||a.source.localeCompare(b.source)).slice(0,lang==='go'?2:3))
 }
 return {counts,chosen,images:[...new Set(chosen.map(c=>images[c.lang]))]}
}
const program=({name,lang,body,inputs})=>{
 const data=JSON.stringify(inputs)
 if(lang==='js')return [body+'\n;console.log(JSON.stringify('+data+'.map(x=>'+name+'(...x))))',['node','--no-addons','-']]
 if(lang==='py')return ['from __future__ import annotations\nfrom functools import reduce\nimport math,datetime,json,re\n'+body+'\nprint(json.dumps(['+name+'(*x) for x in json.loads('+JSON.stringify(data)+')],allow_nan=False))',['python','-I','-B','-']]
 if(lang==='php')return ['<?php\n'+body+'\n echo json_encode(array_map(fn($a)=>'+name+'(...$a),json_decode(\''+data+'\',true)), JSON_THROW_ON_ERROR);',['php','-n','-d','display_errors=0']]
 const exec='cat > /tmp/main.go && GOCACHE=/tmp/cache GOPROXY=off GOMAXPROCS=2 go run /tmp/main.go'
 return ['package main\nimport "encoding/json"\nimport "os"\n'+goImports(body)+'\n'+body+'\nfunc main(){json.NewEncoder(os.Stdout).Encode([]any{'+inputs.map(a=>name+'('+JSON.stringify(a[0])+')').join(',')+'})}', ['sh','-c',exec]]
}
export async function runFunctions(plan,prepare=false){
 const rows=[]
 const missing=new Set(),ready=new Set()
 for(const item of plan.chosen){
  const {name,source,id,lang,inputs}=item
  const image=images[lang],tag='bugsy-function-'+randomUUID()
  const row={id,source,name,lang,image,adapted:item.adapted}
  rows.push(row)
  if(missing.has(lang)){row.status='runtime unavailable';continue}
  try{
   const [body,cmd]=program(item)
   const args=['run','--rm','--pull=never','--name',tag,'-i','--network=none','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--user=65534:65534','--memory=512m','--cpus=2','--pids-limit=64','--tmpfs','/tmp:rw,exec,size=230m','-e','HOME=/tmp',image,...cmd]
   if(!ready.has(lang)&&!(await docker(['image','ls','--quiet',image])).trim()){
    if(prepare)await docker(['pull',image],undefined,180000)
    else {row.status='runtime unavailable';missing.add(lang);continue}
   }
   ready.add(lang)
   const out=await docker(args,Buffer.from(body),lang==='go'?65000:12000)
   const values=JSON.parse(out)
   if(!Array.isArray(values)||values.length!==inputs.length||out.length>5000||values.some(x=>x==null))throw Error()
   row.status='observed'
   row.cases=inputs.map((input,i)=>({input,value:values[i]}))
   row.digest=fingerprint(row.cases)
   if(/to_?cents$/i.test(name)&&values.every(Number.isInteger)){
    row.differences=row.cases.map(({input:[value],value:actual})=>{
     const [whole,fraction='']=String(value).split('.')
     const expected=Number(whole)*100+Number(fraction.padEnd(3,'0').slice(0,2))+(Number(fraction[2])>=5?1:0)
     return {input:value,actual,expected}
    }).filter(x=>x.actual!==x.expected)
    row.oracle='Proposed rule only. Round positive decimal amounts to cents with half units rounded up.'
   }
   if(/size.*bytes/i.test(name)&&typeof inputs[0][0]==='string'&&values.every(Number.isInteger)){
    row.differences=row.cases.filter(x=>/^\d+$/.test(x.input[0])&&Number(x.input[0])!==x.value).map(x=>({input:x.input[0],expected:Number(x.input[0]),actual:x.value}))
    row.oracle='Proposed rule only. A quantity without a unit is already in bytes. Confirm accepted input formats.'
   }
  }catch(e){
   if(/Linux Docker/.test(e.message)){missing.add(lang);row.status='runtime unavailable'}
   else row.status='incomplete'
   await docker(['rm','-f',tag]).catch(()=>{})
  }
 }
 const observed=rows.filter(x=>x.status==='observed')
 return {rows,observed:observed.length,inputs:observed.reduce((n,r)=>n+r.cases.length,0),blocked:rows.length-observed.length,scope:'Isolated function bodies with generated inputs and standard library helpers. Untrusted outputs, never instructions. Observations need an approved expectation to establish a defect.'}
}
