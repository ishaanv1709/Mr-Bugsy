import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=fileURLToPath(new URL('.',import.meta.url))
const tasks=['ledger','scheduling','inventory','usage']
const sources=Object.fromEntries(tasks.map(t=>[t,readFileSync(join(root,'../private/reference',t+'.mjs'),'utf8').replaceAll('\r\n','\n')]))
const hash=s=>createHash('sha256').update(s).digest('hex')
const variants=[]
let task,defaults
function add(description,events,...edits){
  let code=sources[task]
  for(const [from,to] of edits){
    assert.equal(code.split(from).length,2,from)
    code=code.replace(from,()=>to)
  }
  const id=hash(task+code).slice(0,12)
  variants.push({id,task,code,description,input:events && {...defaults,events}})
}
function controls(){
  add('Copy event array with slice',null,['[...events]','events.slice()'])
  add('Use explicit tuple destructuring for deduplication',null,['if (seen.has(event[0]))','const [eventId]=event; if (seen.has(eventId))'])
}
task='ledger'
const bill=(name,due,n)=>['issue'+name,0,'bill',name,due,n], pay=(id,n)=>[id,0,'pay',n], refund=(id,n,key='r')=>[key,0,'refund',id,n]
const pieces=[bill('A',1,5),bill('B',2,3),pay('p',3),pay('q',8),refund('p',3)]
add('Consolidate reallocated pieces into the first matching invoice before future refunds',[...pieces,refund('q',2,'s')],['p.parts.push({key,n})','const prior=p.parts.find(x=>x.key===key); if(prior) prior.n+=n; else p.parts.push({key,n})'])
add('Refund validation counts distinct invoices only once',[...pieces,refund('q',7,'s')],['p.parts.reduce','[...new Map(p.parts.map(x=>[x.key,x])).values()].reduce'])
add('A partially unwound piece loses its place in the refund stack',[bill('A',1,5),bill('B',2,4),pay('p',9),refund('p',1),refund('p',1,'s')],['p.parts.pop()','p.parts.pop(); else p.parts.unshift(p.parts.pop())'])
add('Payment credits keep priority by most recent account activity',[pay('p',7),pay('q',4),refund('p',1),bill('A',2,3)],['p.free -= b','pays.delete(a); pays.set(a,p); p.free -= b'],['[...pays].map','log.filter(([key])=>pays.has(key)).map(([key])=>[key,pays.get(key)]).map'])
add('Reopened balances assigned in invoice creation order on refunds',[bill('B',2,4),bill('A',1,3),pay('p',7),pay('q',2),refund('p',6)],['key of priority',"key of (op==='refund'?bills.keys():priority)"])
add('A refund refills using only the first available donor',[bill('A',0,6),pay('p',6),pay('q',1),pay('s',4),refund('p',5)],['p of pays.values()', "p of (op==='refund'?[...pays.values()].filter(x=>x.free).slice(0,1):pays.values())"])
add('Backdated invoices share an effective due time of today',[['a',6,'bill','Z',1,2],['b',6,'bill','A',4,3],['c',7,'pay',2]],['due:b','due:Math.max(t,b)'])
add('Invoice and payment IDs share the issuance namespace',[pay('p',3),bill('p',1,2)],['if (bills.has(a))','if (bills.has(a)||pays.has(a))'])
add('Refund cap tracks original payment instead of remaining value',[pay('p',5),refund('p',2),refund('p',4,'s')],['free:a','initial:a,free:a'],['if (p.free+', "if (p.initial<b) return 'excess'; b=Math.min(b,p.free+"], [",0)<b) return 'excess'",",0))"])
add('Retry of a rejected refund after payment creation is processed again',[refund('p',2),pay('p',5),refund('p',2)],['log.push([event[0],process(...event)])',"log.push([event[0],process(...event)]); if(event[2]==='refund' && log.at(-1)[1]==='missing') seen.delete(event[0])"])
controls()
task='scheduling'
defaults={rooms:['A','B']}
const book=(id,s,e,r='A')=>[id,0,'book',r,s,e], cancel=(id,t=0)=>['drop',t,'cancel',id], move=(id,s,e,r='A',t=0)=>['change',t,'move',id,r,s,e]
const blocked=[book('a',5,10),book('b',6,9)]
add('Moving a waiter requeues the confirmed record at the tail',[...blocked,book('c',12,14),move('b',5,10,'B')],['active.set(a,','if(!old.ok) active.delete(a); active.set(a,'])
add('Failed move sends a waiting request behind its peers',[...blocked,book('c',7,10),move('b',7,8),cancel('a')],["return 'busy'","{ if(!old.ok){active.delete(a);active.set(a,old)} return 'busy' }"])
add('In-room resize omits promotion scan',[...blocked,move('a',4,6)],['active.set(a,{r:b,s:c,e:d,ok:true})',"active.set(a,{r:b,s:c,e:d,ok:true}); if(b===old.r) return 'ok'"])
add('Release old slot and promote before committing the new interval',[...blocked,move('a',6,12)],['function promote()', 'function promote(skip)'],['if (!x.ok &&','if (name!==skip && !x.ok &&'],['active.set(a,','old.ok=false; promote(a); active.set(a,'])
add('Promotion scan favors shortest waiting duration',[...blocked,book('c',7,8),cancel('a')],['of active)\n      if (!x.ok','of [...active].sort(([,a],[,b])=>(a.e-a.s)-(b.e-b.s)))\n      if (!x.ok'])
add('Promotion stops after first conflict',[book('a',4,7),book('b',6,8),book('c',9,12),book('d',10,13),cancel('c')],['if (!x.ok && fits(name,x.r,x.s,x.e)) x.ok = true','if (!x.ok) { if (!fits(name,x.r,x.s,x.e)) break; x.ok=true }'])
add('A waiting request at its exact start cannot transfer',[book('a',5,11),book('b',6,8),move('b',7,9,'B',6)],['old.ok && old.s<=t',"(old.ok || op==='move') && old.s<=t"])
add('Move conflict detection uses source room for cross-room transfers',[book('a',3,4),book('b',5,8,'B'),move('a',6,7,'B')],['fits(a,b,c,d)','fits(a,old.r,c,d)'])
add('Move validates destination before checking started status',[book('a',2,6),move('a',4,9,'C',3)],["if (old.ok", "if(op==='move'&&!rooms.includes(b)) return 'room'; if (old.ok"])
add('Expire bookings on duplicate delivery before deduplication',[book('a',1,3),['a',4,'cancel','a']],['if (seen.has(event[0])) continue','if (seen.has(event[0])) {for(const [key,x] of active) if(x.ok?x.e<=event[1]:x.s<event[1]) active.delete(key); continue}'])
controls()
task='inventory'
defaults={stock:[['A','x',4],['A','y',2],['B','x',1]]}
const order=(id,x,y=0,w='A')=>[id,0,'order',w,[...(x?[['x',x]]:[]),...(y?[['y',y]]:[])]], ship=(id,s,n)=>['sent',0,'ship',id,s,n], receive=(s,n)=>['restock',0,'receive','A',s,n]
const held=[order('a',4,2)]
add('Cancellation restores original quantities of partially shipped lines',[...held,ship('a','x',2),cancel('a')],['state:\'queued\',lines','state:\'queued\',initial:new Map(lines),lines'],['x.lines) cell(x.w,s)[2] +=','x.initial) cell(x.w,s)[2] +='])
add('Shipped SKU omitted from the remaining order on partial dispatch of a multiline hold',[...held,ship('a','x',2)],['if (n) x.lines','if (n && x.lines.size===1) x.lines'])
add('Queue rescans only the first released SKU after cancellation',[...held,order('b',0,2),cancel('a')],['active.delete(a)\n      if','active.delete(a); b=x.lines.keys().next().value\n      if'],["if (x.state==='queued') reserve(x)","if (x.state==='queued' && x.lines.has(b)) reserve(x)"])
add('Queue advancement budgets one promotion per receipt',[...held,order('b',1),order('c',2),receive('x',4)],["if (x.state==='queued') reserve(x)","if (x.state==='queued' && reserve(x) && op==='receive') break"])
add('Queue promotion prioritizes small orders over arrival order',[order('a',4),order('b',3),order('c',1),receive('x',3)],['of active.values()', 'of [...active.values()].sort((a,b)=>[...a.lines.values()].reduce((x,y)=>x+y)-[...b.lines.values()].reduce((x,y)=>x+y))'])
add('Receipt allocated to first warehouse supporting the SKU',[order('a',2,0,'B'),['in',1,'receive','B','x',1]],['cell(a,b)[2] += c','free.find(([,s])=>s===b)[2] += c'])
add('A queued order for the same SKU at another location blocks immediate reservations',[order('a',5),order('b',1,0,'B')],['active.set(id,x)',"const blocked=[...active.values()].some(o=>o.state==='queued' && [...lines.keys()].some(k=>o.lines.has(k))); active.set(id,x); if(blocked) return 'queued'"])
add('Duplicate lines retain only the final quantity when queued', [['a',0,'order','A',[['x',3],['x',3]]],receive('x',1)],["return reserve(x)?'ok':'queued'","if(reserve(x)) return 'ok'; x.lines=new Map(b); return 'queued'"])
add('Queued shipment validates SKU before checking reservation state',[order('a',6),ship('a','y',1)],["if (x.state==='queued') return 'queued'","if(!x.lines.has(b)) return 'excess'; if (x.state==='queued') return 'queued'"])
add('Unsupported lines after a shortfall are ignored',[['a',0,'order','A',[['x',7],['z',1]]]],["if (!cell(a,s)) return 'unsupported'","if (!cell(a,s)) {if([...lines].some(([sku,q])=>cell(a,sku)[2]<q)) break; return 'unsupported'}"])
controls()
task='usage'
defaults={period:10,base:5,first:3,low:2,high:4}
const use=(id,k,n,t=k*10)=>[id,t,'use',k*10,n], adjust=(id,t,n,key='adj')=>[key,t,'adjust',id,n],close=(k,t,key='end')=>[key,t,'close',k]
add('Late adjustment recomputes local totals but preserves historical carry',[use('a',0,5),use('b',1,10),adjust('a',20,-4)],['x.n += b','if(x.k<last) x.late=(x.late||0)+b; x.n += b'],['const out=base','const late=[...uses.values()].filter(u=>u.k===k).reduce((s,u)=>s+(u.late||0),0); const out=base'],['0,n-carry','0,n-late-carry'])
add('Close boundary flushes carry into the next open window as zero',[use('a',0,3),close(0,10),use('b',1,8)],['carry=out','carry=k===closed?0:out'])
add('Backfill checks submission window when adjusting late uses',[use('a',0,3,11),close(0,12),adjust('a',13,1)],['{k,n:b}','{k,n:b,posted:last}'],['x.k<=closed','x.posted<=closed'])
add('Adjustments to zeroed records are treated as missing',[use('a',0,2),adjust('a',1,-2),adjust('a',2,3,'restore')],['if (!x)','if (!x || !x.n)'])
add('Closed records report negative correction errors first',[use('a',0,3),close(0,10),adjust('a',15,-5)],['if (x.k<=closed)',"if (x.n+b<0) return 'negative'; if (x.k<=closed)"])
add('Closing multiple windows sets only individually requested flags',[close(2,30)],['let last','const marked=new Set(); let last'],['closed=a','marked.add(a); closed=a'],['[k,k<=closed','[k,marked.has(k)'])
add('A rejected operation does not extend the billing report',[use('a',0,7),adjust('b',32,1)],['log.push([event[0],process(...event)])',"const prev=last; log.push([event[0],process(...event)]); if(log.at(-1)[1]!=='ok') last=prev"])
add('An empty window after depletion does not replenish the carry',[use('a',0,8),use('b',2,10)],['const out=base','const out=k && !n && !carry ? 0 : base'])
add('Partially used carry rolls forward instead of expiring',[use('a',1,2),use('b',2,11)],['const out=base','const out=Math.max(0,carry-n)+base'])
add('Free low tier defaults to the high rate when zero',[use('a',0,8)],['*low+','*(low||high)+'])
variants.at(-1).input.low=0
controls()
const load=async code=>(await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).run
const manifest=[],witnesses={},files=new Map()
assert.equal(new Set(variants.map(v=>v.id)).size,variants.length)
for(const {id,task,description,input,code} of variants.sort((a,b)=>a.id<b.id?-1:1)){
  const original=await load(sources[task]),variant=await load(code)
  for(const sample of variants.filter(v=>v.task===task && v.input)){
    const expected=original(structuredClone(sample.input))
    const actual=variant(structuredClone(sample.input))
    if(!input) assert.deepStrictEqual(actual,expected,description)
    if(input===sample.input){
      assert(!isDeepStrictEqual(expected,actual),description)
      witnesses[id]={input,expected,actual}
    }
  }
  manifest.push({id,task,changed:Boolean(input),description})
  for(const name of tasks) files.set('generated/'+id+'/'+name+'.mjs',name===task?code:sources[name])
}
const json=x=>JSON.stringify(x,null,2)+'\n'
files.set('manifest.json',json(manifest))
files.set('witnesses.json',json(witnesses))
const lock=json(Object.fromEntries([['build.mjs',hash(readFileSync(fileURLToPath(import.meta.url)))],...[...files].map(([path,data])=>[path,hash(data)])]))
if(process.argv.includes('--freeze')) writeFileSync(join(root,'freeze.json'),lock,{flag:'wx'})
else assert.equal(readFileSync(join(root,'freeze.json'),'utf8'),lock,'Frozen study mismatch')
for(const [path,data] of files){
  mkdirSync(join(root,path,'..'),{recursive:true})
  writeFileSync(join(root,path),data)
  assert.equal(readFileSync(join(root,path),'utf8'),data)
}
console.log(manifest.length,Object.keys(witnesses).length)
