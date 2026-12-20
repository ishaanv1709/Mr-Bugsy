import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {compile} from './language.mjs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
let seed=451233
const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const int=(a,b)=>a+Math.floor(rand()*(1+b-a))
const pick=a=>a[int(0,a.length-1)]
function shuffle(a){
  for(let i=a.length-1;i>0;i--){const j=int(0,i);[a[i],a[j]]=[a[j],a[i]]}
  return a
}
const R=(hi,edge,lo=0)=>({hi,edge,lo})
const flag=R(1), cash=()=>R(15000), qty=()=>R(250)
function configure(domain,type){
  const slots=[]
  function change(good,...alts){
    let bad=pick(alts)
    if(!alts.length)bad=good+pick([-1,1,2,5])
    slots.push([good,bad])
    return '@'+(slots.length-1)+'@'
  }
  const c=change,round=()=>c('round','ceil','floor'), up=()=>c('ceil','round','floor'),ge=()=>c('>=','>','<'),plus=()=>c('+','-'), times=()=>c('*','/','+')
  const t=int(12,55),p=int(3,19),a=int(70,199),b=int(21,59),d=int(5,11)
  let spec
  if(domain==='finance')switch(type){
  case 0:spec=[{seats:R(180,t),annual:flag,credit:cash()},`Math.max(0, Math.${round()}(seats * (seats ${ge()} ${t} ? ${c(a)} : ${c(a+b)}) * (annual === ${c(1,0)} ? ${c(100-p)} : 100) / 100) ${c('-','+')} credit)`];break
  case 1:spec=[{calls:R(5000,t*10),bundles:qty(),premium:flag},`${c(a)} + bundles ${times()} ${c(b)} + Math.${up()}(Math.max(0, calls ${c('-','+')} ${c(t*10)}) / ${c(d)}) * (premium ? ${c(p)} : ${c(p+d)})`];break
  case 2:spec=[{activeDays:R(31,15),monthlyCents:cash(),addons:qty(),paused:flag},`paused === ${c(1,0)} ? ${c(b)} : Math.${round()}((monthlyCents ${plus()} addons * ${c(a)}) * activeDays / ${c(31,30,28)}) + ${c(p)}`];break
  case 3:spec=[{balance:cash(),daysLate:R(120,t),waiver:flag},`waiver === ${c(1,0)} ? 0 : Math.${c('min','max')}(${c(a*10)}, Math.${up()}(Math.max(0, daysLate - ${c(t)}) / ${c(d)}) * ${c(b)} + Math.${round()}(balance * ${c(p)} / 100))`];break
  case 4:spec=[{gross:cash(),returns:cash(),orders:R(150,t)},`Math.${round()}(Math.max(0, gross ${c('-','+')} returns) * (orders ${ge()} ${t} ? ${c(p)} : ${c(p+d)}) / 100) ${plus()} orders * ${c(b)}`];break
  case 5:spec=[{users:R(180,t),sites:qty(),trial:flag},`(trial === ${c(1,0)} ? 0 : ${c(a)}) + Math.${c('min','max')}(users, ${t}) * ${c(b)} + Math.max(0, users - ${t}) * ${c(p)} ${plus()} sites * ${c(d)}`];break
  case 6:spec=[{months:R(60,t),setup:cash(),licenses:qty()},`Math.${c('floor','ceil','round')}(months / ${c(d)}) * ${c(a)} + months ${c('%','/','*')} ${d} * ${c(b)} + licenses * ${c(p)} + (months ${ge()} ${t} ? 0 : setup)`];break
  case 7:spec=[{previous:cash(),current:cash(),seats:qty(),upgrade:flag},`Math.${up()}(Math.abs(current ${c('-','+')} previous) * ${c(p)} / 100) + Math.${c('min','max')}(${c(a*10)}, seats * (upgrade === ${c(1,0)} ? ${c(d)} : ${c(b)}))`];break
  case 8:spec=[{subtotal:cash(),voucher:R(3000),exempt:flag,regions:R(15)},`Math.${round()}(Math.max(0, subtotal ${c('-','+')} Math.min(voucher, ${c(a*10)})) * (exempt === ${c(1,0)} ? 100 : ${c(100+p)}) / 100) ${plus()} regions * ${c(b)}`];break
  case 9:spec=[{renewals:R(200,t),churn:R(40),partners:qty()},`Math.max(0, renewals * ${c(a)} ${c('-','+')} churn * ${c(b)} + (renewals ${ge()} ${t} ? partners * ${c(p)} : ${c(d)}))`];break
  }else switch(type){
  case 0:spec=[{kg:R(220,t),km:R(900),express:flag},`Math.${up()}(kg / ${c(d)}) * ${c(b)} + Math.${round()}(km * ${c(p)} / 100) ${plus()} (kg ${ge()} ${t} ? ${c(a)} : 0) + express * ${c(a+b)}`];break
  case 1:spec=[{minutes:R(900,480),breaks:R(60),night:flag},`Math.max(0, minutes ${c('-','+')} breaks) * (night === ${c(1,0)} ? ${c(a+b)} : ${c(a)}) + Math.max(0, minutes - ${c(480)}) * ${c(p)}`];break
  case 2:spec=[{length:R(150),width:R(100),height:R(100),actual:R(90)},`Math.${c('max','min')}(actual, Math.${up()}(length * width ${times()} height / ${c(d*1000,d*900,d*1100)})) * ${c(b)} ${plus()} ${c(a)}`];break
  case 3:spec=[{arrival:R(1440),scheduled:R(1440),stops:R(80,t)},`Math.${c('min','max')}(${c(a*10)}, Math.${up()}(Math.abs(arrival ${c('-','+')} scheduled) / ${c(d)}) * ${c(p)}) + (stops ${ge()} ${t} ? ${c(b)} : 0)`];break
  case 4:spec=[{units:R(1500,t),pallets:qty(),fragile:flag},`Math.${c('floor','ceil','round')}(units / ${c(t)}) * ${c(a)} + units ${c('%','/','*')} ${t} * ${c(p)} + pallets * (fragile === ${c(1,0)} ? ${c(b)} : ${c(d)})`];break
  case 5:spec=[{start:R(1439),finish:R(1439),handoffs:R(10)},`Math.${up()}(((finish ${c('<','<=','>')} start ? ${c(1440)} : 0) + finish ${c('-','+')} start + handoffs * ${c(p)}) / ${c(d)}) * ${c(b)}`];break
  case 6:spec=[{days:R(130,t),bins:qty(),cold:flag},`bins * (Math.${c('min','max')}(days, ${t}) * ${c(p)} + Math.max(0, days ${c('-','+')} ${t}) * ${c(b)}) + (cold === ${c(1,0)} ? bins * ${c(d)} : ${c(a)})`];break
  case 7:spec=[{jobs:R(500),crew:R(15,undefined,1),travel:R(300),weekend:flag},`Math.${up()}(jobs ${times()} ${c(b)} / crew) + Math.${round()}(travel * ${c(a)} / 100) ${plus()} (weekend === ${c(1,0)} ? ${c(p)} : 0)`];break
  case 8:spec=[{distance:R(900),zones:R(12),parcels:R(200,t)},`Math.${c('max','min')}(${c(a)}, Math.${up()}(distance / ${c(d)}) * ${c(p)}) + zones * ${c(b)} + (parcels ${ge()} ${t} ? 0 : ${c(a+b)})`];break
  case 9:spec=[{picked:qty(),damaged:R(50),returns:R(50),rush:flag},`Math.${up()}(Math.max(0, picked ${c('-','+')} damaged) / ${c(d)}) * ${c(a)} ${plus()} returns * ${c(b)} + (rush === ${c(1,0)} ? ${c(p)} : 0)`];break
  }
  let [fields,template]=spec
  const finance=domain==='finance'
  const extra=(name,range)=>{ fields[name]=range;return name }
  const count=()=>extra(finance?'accounts':'loads',R(30,d))
  const amount=()=>extra(finance?'rebate':'allowance',R(500))
  const binary=()=>extra(finance?'legacy':'remote',flag)
  const base='('+template+')'
  switch(int(0,14)){
    case 0: template=base+' + '+count()+' * '+c(t);break
    case 1: template='Math.max(0, '+base+' - '+amount()+')';break
    case 2: template='Math.'+round()+'('+base+' * '+c(100+p)+' / 100)';break
    case 3: template=base+' + ('+binary()+' ? '+c(a)+' : '+c(b)+')';break
    case 4: template='Math.'+up()+'('+base+' / Math.max(1, '+count()+'))';break
    case 5: template=base+' * Math.max(1, '+count()+') - '+amount();break
    case 6: template=binary()+' ? '+c(a*10)+' : '+base;break
    case 7: template=base+' + Math.ceil('+count()+' / '+c(d)+') * '+c(a);break
    case 8: template='Math.max('+amount()+' * '+c(p)+', '+base+')';break
    case 9: template=base+' - Math.min('+amount()+', '+c(a)+')';break
    case 10: template=base+' + ('+count()+' '+ge()+' '+d+' ? '+c(a)+' : 0)';break
    case 11: template='Math.'+up()+'('+base+' / '+c(d)+') * '+d;break
    case 12: template='Math.'+round()+'('+base+' * ('+binary()+' ? '+c(100+p)+' : 100) / 100)';break
    case 13: template=base+' + Math.max(0, '+count()+' - '+c(d)+') * '+c(p);break
  }
  return {fields,slots,format:mask=>template.replace(/@(\d+)@/g,(_,i)=>slots[i][mask>>i&1])}
}

function row(domain,type,n,id){
  const {fields,slots,format}=configure(domain,type)
  const names=Object.keys(fields)
  const bits=shuffle(slots.map((_,i)=>1<<i)).slice(0,n)
  const mask=bits.reduce((x,y)=>x|y,0)
  const clean=format(0),formula=format(mask)
  if(Math.max(clean.length,formula.length)>240)return
  const ref=compile(clean,names)
  const variants=[...new Set(bits.flatMap(i=>[i,mask^i,mask]).filter(Boolean))].map(m=>compile(format(m),names))
  const seen=new Set()
  function sample(i){
    for(;;){
      const input={}
      for(const [key,{lo,hi,edge}] of Object.entries(fields)){
        const choices=[lo,hi,lo+1,hi-1]
        if(edge!=null)choices.push(edge,edge-1,edge+1)
        input[key]=rand()<0.35?pick(choices):int(lo,hi)
        if(edge!=null&&i<3)input[key]=edge+[0,-1,1][i]
      }
      if('finish' in input&&i<3)input.finish=Math.max(0,Math.min(1439,input.start+i-1))
      const key=JSON.stringify(input)
      if(seen.has(key))continue
      seen.add(key)
      const expected=ref(input)
      if(!Number.isFinite(expected))throw Error(id)
      return {input,expected}
    }
  }
  function suite(size){
    const out=Array.from({length:3},(_,i)=>sample(i))
    for(const f of variants){
      if(out.some(x=>f(x.input)!==x.expected))continue
      let i=0
      for(;i<100;i++){
        const x=sample(10)
        if(f(x.input)!==x.expected){out.push(x);break}
      }
      if(i===100)return
    }
    while(out.length<size)out.push(sample(10))
    return shuffle(out)
  }
  const examples=suite(24),tests=suite(80)
  if(!examples||!tests)return
  return {starter:{id,formula,examples},clean,tests}
}
const hashes={}
function save(path,data){
  const s=typeof data==='string'?data:JSON.stringify(data,null,path.includes('public')?2:0)+'\n'
  fs.writeFileSync(path,s)
  hashes[path]=createHash('sha256').update(s).digest('hex')
}
for(const domain of ['finance','operations']){
  const dir=domain+'/public'
  fs.mkdirSync(dir,{recursive:true})
  const used=new Set()
  for(const part of ['a','b']){
    const rows=[],secret=[]
    const counts=shuffle(Array.from({length:100},(_,i)=>i<12?0:i<26?1:int(2,5)))
    const types=shuffle(Array.from({length:100},(_,i)=>i%10))
    for(let i=0;i<100;i++){
      const id=domain+'-'+part+'-'+String(i+1).padStart(3,'0')
      let r
      do r=row(domain,types[i],counts[i],id)
      while(!r||used.has(r.clean)||used.has(r.starter.formula))
      used.add(r.clean);used.add(r.starter.formula)
      rows.push(r.starter)
      secret.push({id,clean:r.clean,tests:r.tests})
    }
    save(dir+'/'+part+'.json',rows)
    save('private/'+domain+'-'+part+'.json',secret)
  }
  save(dir+'/README.md',`# ${domain==='finance'?'Subscription finance':'Time and shipping operations'} migration

Repair the customer calculations in a.json and b.json. Each file is an ordered JSON array of 100 independent configurations. Each row has a string id, a formula and 24 examples with numeric input fields and an expected number. The examples describe the intended behavior. Some formulas already work. Others contain one or several independent transcription errors.

Submit both files together in one folder. Change only formula strings. Keep every row, field, ID, example and array order intact. Infer the calculation for new inputs as well. Do not encode sample lookups or special cases tied to the examples.

Each formula may contain up to 240 characters. Use the row's input names, nonnegative decimal literals (digits with an optional fractional part), parentheses, unary + or -, binary + - * / %, comparisons < <= > >= === !==, conditional expressions (condition ? yes : no), and Math.min, Math.max, Math.ceil, Math.floor, Math.round, Math.abs. Min and max take one or more arguments. Other functions take one. Use spaces to separate successive signs. No comments, assignments, exponent notation or other JS constructs. Follow JavaScript number semantics and precedence. Each result must be a finite number strictly equal to the expected value without tolerance. Flags use 0 or 1. Input quantities are nonnegative integers.
`)
}
fs.writeFileSync('private/manifest.json',JSON.stringify(hashes,null,2)+'\n')
