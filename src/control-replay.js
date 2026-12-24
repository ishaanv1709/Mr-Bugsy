import {parseFragment} from 'parse5'
import {fingerprint,production} from './application-map.js'

const supported=/\.(?:html?|vue|svelte|astro|[jt]sx|php|erb|twig|tmpl|hbs)$/i
const safeTypes=new Set(['text','number','email','url','date','time','month','search','tel','checkbox','radio','range','textarea','select'])
const identifier=/^[a-zA-Z][\w.[\]-]{0,70}$/
const numeric=/^-?\d{1,9}(?:\.\d{1,6})?$/
const permitted=['min','max','step','minlength','maxlength','required','multiple']
export function collectControls(files){
 const rows=[],seen=new Map()
 let ignored=0,limited=false
 for(const f of files){
  if(!supported.test(f.path)||!production(f.path)||!/<(?:input|select|textarea)\b/i.test(f.content))continue
  if(f.content.length>360000){ignored++;continue}
  if(rows.length>=2500){limited=true;break}
  const root=parseFragment(f.content,{sourceCodeLocationInfo:true})
  const stack=[root]
  while(stack.length){
   const node=stack.pop()
   if(['script','style','noscript','svg'].includes(node.tagName))continue
   const children=node.content?.childNodes||node.childNodes||[]
   for(let i=children.length-1;i>=0;i--)stack.push(children[i])
   if(!['input','select','textarea'].includes(node.tagName)||!node.sourceCodeLocation)continue
   const a=Object.fromEntries(node.attrs.map(x=>[x.name,x.value]))
   const type=node.tagName==='input'?(a.type||'text').toLowerCase():node.tagName
   if(!safeTypes.has(type)||'disabled' in a||'readonly' in a||'hidden' in a||':type' in a||'v-bind:type' in a||'v-bind' in a){ignored++;continue}
   const attrs={}
   for(const key of permitted){
    if(!Object.hasOwn(a,key))continue
    if(['required','multiple'].includes(key)){
     if(['',key,'true'].includes(a[key]))attrs[key]=''
    }else if(numeric.test(a[key])||/^\d{4}-\d\d(-\d\d)?$|^\d\d:\d\d$/.test(a[key]))attrs[key]=a[key]
   }
   if(type==='number'&&numeric.test(a.value))attrs.value=a.value
   if(type==='select'){
    const opts=children.filter(n=>n.tagName==='option')
    if(!opts.length||opts.some(n=>n.attrs.some(x=>x.name==='disabled'||x.name===':value'))){ignored++;continue}
    attrs.options=opts.slice(0,20).map(o=>o.attrs.some(x=>x.name==='value'&&x.value==='')?'':'option')
   }
   const name=[a.id,a.name].find(s=>s&&identifier.test(s))
   const base=fingerprint([f.path,name||type])
   const index=seen.get(base)||0
   seen.set(base,index+1)
   const id=fingerprint([base,index])
   rows.push({id,at:f.path+':'+node.sourceCodeLocation.startLine,type,attrs,stable:!!name,priority:Object.keys(attrs).length*2+Number(!!name)})
   if(rows.length>=2500){limited=true;break}
  }
 }
 const unique=rows.sort((a,b)=>b.priority-a.priority||a.at.localeCompare(b.at))
 return {rows:unique,ignored,limited}
}
// Runs in a blank page. Only numeric constraints, flags and generated values cross the boundary.
function exercise(cases){
 return cases.map(({id,type,attrs,at})=>{
  const el=document.createElement(type==='textarea'||type==='select'?type:'input')
  if(el.tagName==='INPUT')el.type=type
  for(const [k,v] of Object.entries(attrs)){
   if(k==='options'){v.forEach((s,i)=>el.add(new Option('Choice '+i,s?String(i):'')));continue}
   el.setAttribute(k,v)
  }
  const form=document.createElement('form')
  el.name='sample'
  form.appendChild(el)
  document.body.appendChild(form)
  const test=(label,value)=>{
   form.reset()
   if(typeof value==='boolean')el.checked=value
   else if(value!==null)el.value=value
   const status=['badInput','typeMismatch','valueMissing','rangeUnderflow','rangeOverflow','stepMismatch','tooShort','tooLong'].find(k=>el.validity[k])
   const result={label,input:value,valid:el.checkValidity(),state:status||'valid',included:new FormData(form).has('sample')}
   form.reset()
   return result
  }
  const checks=[test('default',null)]
  if(['checkbox','radio'].includes(type))checks.push(test('off',false),test('on',true))
  else if(type==='select')attrs.options.forEach((s,i)=>checks.push(test('option '+i,s?String(i):'')))
  else{
   checks.push(test('empty',''))
   if(type==='number'||type==='range'){
    checks.push(test('negative','-1'),test('zero','0'),test('one','1'))
    const lo=el.min===''?0:Number(el.min),hi=el.max===''?lo+2:Number(el.max)
    const step=Number(el.step)||1
    if(Number.isFinite(lo)&&Number.isFinite(hi)){
     for(const [label,num] of [['below',lo-step],['minimum',lo],['next',lo+step],['maximum',hi],['above',hi+step]])checks.push(test(label,String(num)))
    }
   }else if(['date','month','time'].includes(type)){
    for(const [k,v] of [['min',el.min],['max',el.max],['sample',type==='date'?'2028-02-29':type==='time'?'12:30':'2028-02']])if(v)checks.push(test(k,v))
   }else if(['email','url'].includes(type)){
    checks.push(test('malformed','example'),test('formatted',type==='email'?'demo@example.test':'https://example.test/'))
   }else checks.push(test('short','x'),test('sample','Example'))
  }
  const conflict=type==='number'&&el.min!==''&&el.max!==''&&Number.isFinite(Number(el.min))&&Number.isFinite(Number(el.max))&&Number(el.min)>Number(el.max)
  const lengths=['text','search','url','email','tel','textarea'].includes(type)&&el.minLength>=0&&el.maxLength>=0&&el.minLength>el.maxLength
  const reason=conflict?'minimum exceeds maximum':lengths?'minimum length exceeds maximum length':type==='number'&&attrs.value!==undefined&&!checks[0].valid?'initial number violates its constraint':null
  form.remove()
  return {id,at,type,checks,reason}
 })
}
export async function replayControls(rows){
 if(!rows.length)return []
 const {chromium}=await import('playwright')
 let browser
 try{
  for(const channel of [undefined,'chrome','msedge']){
   try{browser=await chromium.launch({channel,timeout:12000});break}catch{}
  }
  if(!browser)throw Error('No Chromium browser available')
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  await page.route('**/*',r=>r.abort())
  return await page.evaluate(exercise,rows)
 }finally{await browser?.close()}
}
