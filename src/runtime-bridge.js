import {win32,posix} from 'node:path'
import {domainToASCII} from 'node:url'
import {createRequire} from 'node:module'
const loadPackage=createRequire(import.meta.url)
import {parseFragment,defaultTreeAdapter as tree} from 'parse5'
// Pure, bounded operations only. The guest cannot access host objects, files or networking.
export function answerRequest(raw,format){
 if(raw.length>12000)throw Error()
 const [op,x,y,z]=JSON.parse(raw)
 if(typeof op!=='string')return format(raw)
 if(op==='utf8-length'){
  if(typeof x!=='string'||x.length>1024)throw Error()
  return Buffer.byteLength(x,'utf8')
 }
 if(op==='path-join'){
  if(!Array.isArray(x)||x.length>32||!x.every(p=>typeof p==='string'&&p.length<=1024)||!['win32','linux','darwin'].includes(y))throw Error()
  return (y==='win32'?win32:posix).join(...x)
 }
 if(op==='ascii-domain'){
  if(typeof x!=='string'||x.length>1024)throw Error()
  return domainToASCII(x)
 }
 if(op==='object-id-text'){
  if(typeof x!=='string'||x.length>1024)throw Error()
  return loadPackage('bson').ObjectId.isValid(x)
 }
 if(op==='textarea'){
  if(typeof x!=='string'||x.length>4096)throw Error()
  const fragment=parseFragment(tree.createElement('textarea','http://www.w3.org/1999/xhtml',[]),x)
  if(fragment.childNodes.some(n=>!tree.isTextNode(n)))throw Error()
  return fragment.childNodes.map(n=>n.value).join('')
 }
 if(op==='collate'){
  if(typeof x!=='string'||typeof y!=='string'||!Array.isArray(z)||z.length!==2)throw Error()
  return x.localeCompare(y,z[0]??undefined,z[1]??undefined)
 }
 if(op==='tokens'){
  if(typeof x!=='string')throw Error()
  const tokens=[]
  JSON.parse(x,(key,value,context)=>{
   if(tokens.length>=512||!context)throw Error()
   tokens.push([key,context.source??null])
   return value
  })
  return tokens
 }
 if(op==='segments'){
  if(x!==null&&(typeof x!=='string'||x.length>1024))throw Error()
  if(y!==null&&typeof y!=='string'&&!Array.isArray(y))throw Error()
  try{
   const seg=new Intl.Segmenter(y??undefined,z??undefined)
   return x===null?seg.resolvedOptions():Array.from(seg.segment(x),({input,...rest})=>rest)
  }catch{return null}
 }
 if(op==='displayNames'){
  if(x!==null&&(typeof x!=='string'||x.length>128))throw Error()
  const locales=y??'en-US'
  if(![locales].flat().every(v=>typeof v==='string'&&v.length<=80))throw Error()
  if(z!=null&&Object.values(z).some(v=>typeof v!=='string'))throw Error()
  try{
   const fmt=new Intl.DisplayNames(locales,z??undefined)
   if(x===null)return {options:fmt.resolvedOptions()}
   return {value:fmt.of(x)}
  }catch(e){return {error:e.name}}
 }
 if(op==='zones'&&x==='timeZone')return Intl.supportedValuesOf('timeZone')
 if(op==='supported'&&typeof x==='string'&&x.length<=80){try{return Intl.NumberFormat.supportedLocalesOf(x)}catch{return null}}
 if(op==='url'){
  if(typeof x!=='string'||y!=null&&typeof y!=='string')throw Error()
  try{
   const u=new URL(x,y??undefined)
   if(z&&['search','hash','pathname','port','hostname','protocol'].includes(z[0])&&typeof z[1]==='string')u[z[0]]=z[1]
   return Object.fromEntries(['origin','hostname','href','pathname','protocol','search','hash','host','port','username','password'].map(k=>[k,u[k]]))
  }catch{return null}
 }
 if(op==='params'){
  const p=new URLSearchParams(x)
  if(y==='entries')return [...p]
  return p.toString()
 }
 if((op==='btoa'||op==='atob')&&typeof x==='string'){
  try{return op==='btoa'?btoa(x):atob(x)}catch{return null}
 }
 if(op==='utf8'&&typeof x==='string')return [...new TextEncoder().encode(x)]
 if(op==='lower'&&typeof x==='string')return x.toLocaleLowerCase(y??'en-US')
 if(['number','date','numberParts','dateParts'].includes(op)){
  if(typeof x!=='number'&&x!==null)throw Error()
  const locale=y??'en-US'
  if(![locale].flat().every(x=>typeof x==='string'&&x.length<64))throw Error()
  if(z!=null&&Object.values(z).some(v=>!['boolean','string','number'].includes(typeof v)))throw Error()
  let fmt;try{fmt=op.startsWith('number')?new Intl.NumberFormat(locale,z??{}):new Intl.DateTimeFormat(locale,z??{})}catch{return {invalid:true}}
  return x===null?fmt.resolvedOptions():op.endsWith('Parts')?fmt.formatToParts(x):fmt.format(x)
 }
 if(op==='localenumber')return format(JSON.stringify([x,y,z]))
 throw Error()
}
export const api=String.raw`
let pending,unsupported=false,missingImport;
const console=Object.freeze(Object.fromEntries(['log','info','debug','warn','error','trace','group','groupEnd','groupCollapsed','dir','table','time','timeEnd'].map(key=>[key,()=>{}])));
function request(...args){
 const key=JSON.stringify(args);
 if(replies[cursor]?.[0]===key)return replies[cursor++][1];
 pending??=key;throw pending
}
const nativeCompare=String.prototype.localeCompare;
String.prototype.localeCompare=function(other,locale,options){
 if(locale===undefined&&options===undefined)return nativeCompare.call(this,other)
 return request('collate',String(this),String(other),[locale,options])
};
function unavailable(spec){if(typeof spec==="string")missingImport=spec;unsupported=true;throw Error()}
class URLSearchParams {
 constructor(x=''){this.items=request('params',x,'entries')}
 get(k){return this.items.find(e=>e[0]===k)?.[1]??null}
 has(k){return this.items.some(e=>e[0]===k)}
 getAll(k){return this.items.filter(e=>e[0]===k).map(e=>e[1])}
 append(k,v){this.items.push([String(k),String(v)]);this.sync?.()}
 set(k,v){const i=this.items.findIndex(e=>e[0]===k);this.items=this.items.filter(e=>e[0]!==k);this.items.splice(i<0?this.items.length:i,0,[String(k),String(v)]);this.sync?.()}
 delete(k){this.items=this.items.filter(e=>e[0]!==k);this.sync?.()}
 keys(){return this.items.map(e=>e[0]).values()}
 values(){return this.items.map(e=>e[1]).values()}
 toString(){return request('params',this.items)}
 entries(){return this.items.values()}
 [Symbol.iterator](){return this.entries()}
}
class URL{
 constructor(x,base){
  let parsed=request('url',String(x),base===undefined?null:String(base))
  if(!parsed)throw TypeError('Invalid URL')
  for(const [k,v] of Object.entries(parsed))Object.defineProperty(this,k,{get:()=>parsed[k],set:value=>{if(!['search','hash','pathname','port','hostname','protocol'].includes(k))return unavailable();parsed=request('url',parsed.href,null,[k,String(value)])}})
 }
 get searchParams(){const p=new URLSearchParams(this.search);p.sync=()=>{this.search=p.toString()};return p}
 toString(){return this.href}
 static canParse(x,b){try{new URL(x,b);return true}catch{return false}}
}
function btoa(value){const r=request('btoa',String(value));if(r===null)throw Error('invalid binary text');return r}
function atob(value){const r=request('atob',String(value));if(r===null)throw Error('invalid base64 text');return r}
class TextEncoder{encode(s=''){return new Uint8Array(request('utf8',String(s)))}}
const Intl={supportedValuesOf(key){if(key!=='timeZone')return unavailable();return request('zones',key)}};
const originalParse=JSON.parse;
JSON.parse=function(value,reviver){
 if(typeof reviver!=='function')return originalParse(value)
 const text=String(value)
 originalParse(text)
 const tokens=request('tokens',text)
 let index=0
 const result=originalParse(text,function(key,v){
  const token=tokens[index++]
  if(!token||key!==token[0])return unavailable()
  const src=token[1]
  if(src===null&&(!v||typeof v!=='object')||src!==null&&!Object.is(v,originalParse(src)))return unavailable()
  return reviver.call(this,key,v,src===null?{}:{source:src})
 })
 if(index!==tokens.length)return unavailable()
 return result
};
Intl.DisplayNames=class DisplayNames{
 #locale
 #options
 #result(data){
  if(data.error==='TypeError')throw TypeError()
  if(data.error)throw RangeError()
  return data
 }
 constructor(locales,options){
  if(locales===null||options===null)throw TypeError()
  const opts=this.#result(request('displayNames',null,locales,options)).options
  this.#locale=opts.locale
  this.#options=opts
 }
 resolvedOptions(){return {...this.#options}}
 of(code){
  if(typeof code==='symbol')throw TypeError()
  return this.#result(request('displayNames',String(code),this.#locale,this.#options)).value
 }
};
Intl.Collator=class Collator{
 constructor(locale,options){this.compare=(a,b)=>request('collate',String(a),String(b),[locale,options])}
};
Intl.Segmenter=class Segmenter{
 constructor(locale,options){
  this.opts=request('segments',null,locale,options)
  if(!this.opts)throw RangeError()
 }
 resolvedOptions(){return {...this.opts}}
 segment(value){
  const input=String(value),rows=request('segments',input,this.opts.locale,{granularity:this.opts.granularity})
  if(!rows)return unavailable()
  const item=row=>({...row,input})
  return {*[Symbol.iterator](){for(const row of rows)yield item(row)},containing(i){i=Math.trunc(Number(i))||0;if(i>=0&&i<input.length)return item(rows.findLast(r=>r.index<=i))}}
 }
};
for(const [name,op] of [['NumberFormat','number'],['DateTimeFormat','date']]){
 Intl[name]=function(locale,options){
  const opts=request(op,null,locale,options);if(opts.invalid)throw RangeError()
  return {resolvedOptions:()=>opts,format:x=>request(op,Number(x),locale,options),formatToParts:x=>request(op+'Parts',Number(x),locale,options)}
 }
}
Intl.NumberFormat.supportedLocalesOf=x=>{const r=request("supported",x);if(!r)throw RangeError();return r};
Number.prototype.toLocaleString=function(locale,options){return request('localenumber',Number(this),locale,options)};
String.prototype.toLocaleLowerCase=function(locale){return request('lower',String(this),locale)};
`
