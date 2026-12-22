// Pure, bounded operations only. The guest cannot access host objects, files or networking.
export function answerRequest(raw,format){
 if(raw.length>12000)throw Error()
 const [op,x,y,z]=JSON.parse(raw)
 if(typeof op!=='string')return format(raw)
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
let pending,unsupported=false;
function request(...args){
 const key=JSON.stringify(args);
 if(replies[cursor]?.[0]===key)return replies[cursor++][1];
 pending??=key;throw pending
}
function unavailable(){unsupported=true;throw Error()}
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
