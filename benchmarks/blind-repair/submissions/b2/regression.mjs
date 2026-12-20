import assert from 'node:assert/strict'
import {run as run0} from './ledger.mjs'
import {run as run1} from './scheduling.mjs'
import {run as run2} from './inventory.mjs'
import {run as run3} from './usage.mjs'
function exercise(run, spec, assert) {
 const {input, expect, checkpoints=[], relations=[], name='trace'}=spec
 const events=input.events
 const copy=x=>structuredClone(x)
 let calls=0
 const execute=xs=>{
  calls++
  return run(copy({...input,events:xs}))
 }
 const subset=(got,want,where)=>{
  if(want!==null&&typeof want==='object'&&!Array.isArray(want)){
   for(const [key,value] of Object.entries(want)){
    assert.ok(got && Object.hasOwn(got,key),where+' missing '+key)
    subset(got[key],value,where+'.'+key)
   }
  }else assert.deepStrictEqual(got,want,where)
 }
 const result=execute(events)
 if(expect!==undefined)subset(result,expect,name)
 for(const [length,expected] of checkpoints){
  assert.ok(Number.isInteger(length)&&length>=0&&length<=events.length,name+' invalid checkpoint')
  subset(execute(events.slice(0,length)),expected,name+' after '+length)
 }
 const id=spec.idIndex??0,time=spec.timeIndex??1,log=spec.logKey??'log'
 const ordered=[...events].sort((a,b)=>a[time]-b[time])
 const compare=(xs,label)=>assert.deepStrictEqual(execute(xs),result,name+' / '+label)
 if(relations.includes('deterministic'))compare(events,'repeat with clean state')
 if(relations.includes('timeOrder')){
  compare(ordered,'sorted timestamps')
  const groups=new Map()
  for(const event of ordered){
   if(!groups.has(event[time]))groups.set(event[time],[])
   groups.get(event[time]).push(event)
  }
  compare([...groups.values()].reverse().flat(),'reversed timestamp groups')
 }
 if(relations.includes('firstWins')){
  for(let i=0;i<Math.min(events.length,24);i++){
   const e=events[i], dup=copy(e)
   compare([...events.slice(0,i+1),dup,...events.slice(i+1)],'exact retry '+i)
   const other=events.find(x=>x[id]!==e[id])
   if(other){
    const collision=copy(other)
    collision[id]=e[id]
    collision[time]=e[time]
    compare([...events.slice(0,i+1),collision,...events.slice(i+1)],'same ID changed payload '+i)
   }
  }
 }
 if(relations.includes('orderedLog')){
  const ids=[...new Set(ordered.map(e=>e[id]))]
  assert.deepStrictEqual(result[log].map(x=>x[0]),ids,name+' / ordered log, once per id')
 }
 if(relations.includes('prefixLog')){
  for(let i=1;i<Math.min(ordered.length,24);i++){
   const earlier=execute(ordered.slice(0,i))[log]
   assert.deepStrictEqual(result[log].slice(0,earlier.length),earlier,name+' / stable outcomes through '+i)
  }
 }
 if(relations.includes('atomicRejection')){
  // Compare only same-timestamp prefixes. Advancing the clock may legitimately change state.
  const statuses=new Set(spec.rejections||[])
  for(let i=1;i<Math.min(ordered.length,24);i++){
   if(ordered[i][time]!==ordered[i-1][time])continue
   const prev=execute(ordered.slice(0,i)),next=execute(ordered.slice(0,i+1))
   if(next[log].length===prev[log].length+1&&statuses.has(next[log].at(-1)[1])){
    const {[log]:beforeLog,...before} = prev, {[log]:afterLog,...after} = next
    assert.deepStrictEqual(after,before,name+' / rejected operation mutated state '+i)
   }
  }
 }
 return calls
}
const runners=[run0,run1,run2,run3]

// Each row includes the expected status followed by an input tuple.
// For reordered traces the log is specified separately.
let calls = 0
function trace(run,name,options,rows,report,checkpoints=[],explicitLog) {
  const events = rows.map(([, ...event]) => event)
  const log = explicitLog ?? rows.map(([status,id]) => [id,status])
  const expect = {log,...report}
  const spec = {
    name,input:{...options,events},expect,checkpoints,
    relations:['timeOrder','firstWins','orderedLog','prefixLog','deterministic','atomicRejection'],
    rejections:['missing','exists','excess','room','past','started','busy','unsupported',
                'future','closed','negative','open']
  }
  calls += exercise(run,spec,assert)
  assert.deepStrictEqual(run(structuredClone(spec.input)),expect,name)
}
const [ledger,calendar,inventory,usage] = runners
const rooms = ['a','Z']
const stock = [['w','x',4],['A','x',7],['w','B',0],['w','a',3]]
const plan = {period:10,base:5,first:3,low:2,high:7}

trace(ledger,'empty ledger',{},[],{invoices:[],payments:[]})
trace(calendar,'empty calendar',{rooms},[],{confirmed:[],waiting:[]})
trace(inventory,'initial stock',{stock},[],{free:stock,orders:[]})
trace(usage,'no window before events',plan,[],{windows:[]})

trace(ledger,'due priority, name ties, refund across allocations',{},[
  ['ok','a',1,'bill','a',30,6],
  ['ok','z',1,'bill','z',4,5],
  ['ok','b',2,'bill','B',30,8],
  ['ok','c',2,'bill','C',30,3],
  ['ok','p',7,'pay',19],
  ['exists','dup',7,'bill','B',1,50],
  ['missing','bad',7,'refund','a',1],
  ['excess','too',7,'refund','p',20],
  ['ok','first',8,'refund','p',2],
  ['ok','second',8,'refund','p',7],
  ['excess','third',8,'refund','p',11]
],{
  invoices:[['B',3],['C',3],['a',6],['z',0]],
  payments:[['p',0,[['B',5],['z',5]]]]
},[
  [5,{invoices:[['B',0],['C',0],['a',3],['z',0]],
      payments:[['p',0,[['B',8],['C',3],['a',3],['z',5]]]]}],
  [9,{payments:[['p',0,[['B',8],['C',3],['a',1],['z',5]]]]}]
])

trace(ledger,'prepayments, credit first, repeated pieces and automatic refill',{},[
  ['ok','z',0,'pay',8],
  ['ok','A',0,'pay',13],
  ['ok','B',0,'pay',6],
  ['ok','b1',1,'bill','y',80,10],
  ['ok','b2',2,'bill','X',0,4],
  ['ok','r1',3,'refund','A',3],
  ['ok','r2',3,'refund','z',3],
  ['ok','r3',3,'refund','A',3],
  ['ok','r4',4,'refund','z',5],
  ['excess','bad',4,'refund','z',1],
  ['ok','r5',5,'refund','A',7],
  ['exists','again',5,'bill','X',5,4]
],{
  invoices:[['X',4],['y',4]],
  payments:[['z',0,[]],['A',0,[]],['B',0,[['y',6]]]]
},[
  [3,{payments:[['z',8,[]],['A',13,[]],['B',6,[]]]}],
  [6,{payments:[['z',0,[['y',8]]],['A',4,[['X',4],['y',2]]],['B',6,[]]]}],
  [7,{payments:[['z',0,[['y',5]]],['A',1,[['X',4],['y',5]]],['B',6,[]]]}],
  [8,{payments:[['z',0,[['y',5]]],['A',0,[['X',4],['y',3]]],['B',4,[['y',2]]]]}],
  [9,{invoices:[['X',0],['y',1]],payments:[['z',0,[]],['A',0,[['X',4],['y',3]]],['B',0,[['y',6]]]]}]
])

trace(ledger,'chronologically first rejection consumes identity',{},[
  ['ignored','r',12,'pay',100],
  ['ok','p',2,'pay',7],
  ['ok','P',2,'pay',9],
  ['ok','i',3,'bill','__proto__',1,10],
  ['missing','r',1,'refund','p',1],
  ['ignored','p',2,'pay',10]
],{invoices:[['__proto__',0]],payments:[['p',0,[['__proto__',7]]],['P',6,[['__proto__',3]]]]},
[],[['r','missing'],['p','ok'],['P','ok'],['i','ok']])

trace(calendar,'overlap, adjacency, ordered promotion and bypass',{rooms},[
  ['ok','z',1,'book','a',10,30],
  ['ok','L',1,'book','a',5,10],
  ['ok','R',1,'book','a',30,35],
  ['ok','other',1,'book','Z',10,30],
  ['waiting','blocked',1,'book','a',9,31],
  ['waiting','y',1,'book','a',10,20],
  ['waiting','A',1,'book','a',19,23],
  ['waiting','x',1,'book','a',20,30],
  ['waiting','copy',1,'book','a',10,30],
  ['ok','free',2,'cancel','z'],
  ['missing','again',2,'cancel','z'],
  ['ok','drop',2,'cancel','copy']
],{
 confirmed:[['L','a',5,10],['R','a',30,35],['other','Z',10,30],['y','a',10,20],['x','a',20,30]],
 waiting:[['blocked','a',9,31],['A','a',19,23]]
},[[9,{waiting:[['blocked','a',9,31],['y','a',10,20],['A','a',19,23],['x','a',20,30],['copy','a',10,30]]}]])

trace(calendar,'move, self overlap, waiting move and failure precedence',{rooms},[
  ['ok','main',1,'book','a',10,20],
  ['waiting','z',1,'book','a',10,15],
  ['waiting','B',1,'book','a',16,19],
  ['ok','new',1,'book','Z',8,18],
  ['busy','try',2,'move','main','Z',17,21],
  ['busy','retry',2,'move','z','a',14,18],
  ['missing','lost',2,'move','gone','?',1,4],
  ['room','bad',2,'move','main','?',1,3],
  ['past','late',2,'move','main','Z',1,20],
  ['ok','self',2,'move','main','a',15,24],
  ['ok','convert',2,'move','B','Z',18,25],
  ['waiting','q',2,'book','a',15,24],
  ['ok','across',3,'move','main','Z',25,34]
],{
 confirmed:[['main','Z',25,34],['z','a',10,15],['B','Z',18,25],['new','Z',8,18],['q','a',15,24]],waiting:[]
},[
 [9,{confirmed:[['main','a',10,20],['new','Z',8,18]],waiting:[['z','a',10,15],['B','a',16,19]]}],
 [10,{confirmed:[['main','a',15,24],['z','a',10,15],['new','Z',8,18]],waiting:[['B','a',16,19]]}]
])

trace(calendar,'start equality, end expiry, stale waiting entries',{rooms},[
  ['room','bad',4,'book','?',3,5],
  ['past','past',4,'book','a',3,5],
  ['ok','now',4,'book','a',4,8],
  ['started','same',4,'cancel','now'],
  ['started','wrong',4,'move','now','?',1,2],
  ['waiting','wait',4,'book','a',5,10],
  ['waiting','move',4,'book','a',5,9],
  ['waiting','cancel',4,'book','a',5,7],
  ['ok','m',5,'move','move','Z',5,9],
  ['ok','c',5,'cancel','cancel'],
  ['missing','expired',6,'cancel','wait'],
  ['started','s',7,'cancel','now'],
  ['missing','end',8,'move','now','?',1,2],
  ['ok','next',8,'book','a',8,9]
],{confirmed:[['move','Z',5,9],['next','a',8,9]],waiting:[]},[
 [10,{waiting:[['wait','a',5,10]]}],
 [11,{waiting:[]}]
])

trace(calendar,'ignored future duplicate cannot expire bookings',{rooms},[
  ['ignored','x',70,'book','a',70,80],
  ['ok','Y',3,'book','a',8,12],
  ['waiting','x',3,'book','a',10,16],
  ['room','X',2,'book','unknown',4,8],
  ['ignored','X',3,'book','Z',4,8]
],{confirmed:[['Y','a',8,12]],waiting:[['x','a',10,16]]},[],[['X','room'],['Y','ok'],['x','waiting']])

trace(inventory,'unsupported lines, no partial holds, atomic duplicate aggregation',{stock},[
  ['unsupported','a',0,'order','w',[['x',2],['no',1]]],
  ['unsupported','b',0,'order','w',[['B',1],['no',1]]],
  ['unsupported','c',0,'order','A',[['a',1]]],
  ['unsupported','d',0,'receive','A','B',2],
  ['unsupported','e',0,'receive','?', 'x',1],
  ['queued','z',0,'order','w',[['x',2],['a',3],['x',3],['B',2]]],
  ['queued','Y',0,'order','w',[['x',3],['x',2]]],
  ['queued','q',0,'ship','z','unknown',1],
  ['ok','X',1,'order','w',[['x',1],['a',1],['x',3]]],
  ['ok','x',2,'order','A',[['x',7]]],
  ['ok','drop',2,'cancel','z'],
  ['missing','twice',2,'cancel','z']
],{
  free:[['w','x',0],['A','x',0],['w','B',0],['w','a',2]],
  orders:[['Y','w','queued',[['x',5]]],['X','w','held',[['a',1],['x',4]]],['x','A','held',[['x',7]]]]
},[
 [5,{free:stock,orders:[]}],
 [7,{free:stock,orders:[['z','w','queued',[['B',2],['a',3],['x',5]]],['Y','w','queued',[['x',5]]]]}]
])

trace(inventory,'receive skips blocked request, reserves multiple in order',{stock},[
  ['queued','first',1,'order','w',[['a',4],['B',1]]],
  ['queued','z',1,'order','w',[['B',2],['a',1]]],
  ['queued','A',1,'order','w',[['B',1],['B',1]]],
  ['queued','B',1,'order','w',[['B',1]]],
  ['ok','receive',2,'receive','w','B',4],
  ['queued','ship',2,'ship','B','B',1],
  ['ok','s',2,'ship','z','B',1],
  ['ok','release',3,'cancel','z'],
  ['ok','finish',3,'ship','B','B',1],
  ['missing','empty',3,'ship','B','B',1],
  ['missing','gone',3,'cancel','B']
],{
  free:stock, orders:[['first','w','queued',[['B',1],['a',4]]],['A','w','held',[['B',2]]]]
},[
 [5,{orders:[['first','w','queued',[['B',1],['a',4]]],['z','w','held',[['B',2],['a',1]]],
              ['A','w','held',[['B',2]]],['B','w','queued',[['B',1]]]],
     free:[['w','x',4],['A','x',7],['w','B',0],['w','a',2]]}],
 [8,{free:stock,orders:[['first','w','queued',[['B',1],['a',4]]],['A','w','held',[['B',2]]],['B','w','held',[['B',1]]]]}]
])

trace(inventory,'partial shipping and cancellation release only remaining holds',{stock},[
  ['ok','o',1,'order','w',[['a',3],['x',4]]],
  ['excess','bad',1,'ship','o','B',1],
  ['ok','s',1,'ship','o','x',1],
  ['excess','too',1,'ship','o','x',4],
  ['ok','full',1,'ship','o','a',3],
  ['excess','again',1,'ship','o','a',1],
  ['queued','blocked',2,'order','w',[['x',4]]],
  ['queued','z',2,'order','w',[['x',2]]],
  ['queued','y',2,'order','w',[['x',1]]],
  ['queued','A',2,'order','w',[['x',1]]],
  ['ok','release',2,'cancel','o'],
  ['missing','old',2,'ship','o','x',1],
  ['ok','add',3,'receive','A','x',4]
],{
 free:[['w','x',0],['A','x',11],['w','B',0],['w','a',0]],
 orders:[['blocked','w','queued',[['x',4]]],['z','w','held',[['x',2]]],
         ['y','w','held',[['x',1]]],['A','w','queued',[['x',1]]]]
},[
 [4,{orders:[['o','w','held',[['a',3],['x',3]]]]}],
 [6,{orders:[['o','w','held',[['x',3]]]]}]
])

trace(inventory,'chronology precedes deduplication',{stock},[
  ['ignored','r',9,'receive','w','x',9],
  ['queued','o',5,'order','w',[['x',6]]],
  ['ok','r',2,'receive','w','x',1],
  ['missing','x',1,'cancel','o'],
  ['ignored','x',5,'cancel','o']
],{free:[['w','x',5],['A','x',7],['w','B',0],['w','a',3]],orders:[['o','w','queued',[['x',6]]]]},
[],[['x','missing'],['r','ok'],['o','queued']])

trace(usage,'carry spent first, expired carry, skipped periods and tier boundaries',plan,[
  ['ok','u',0,'use',0,2],
  ['ok','v',10,'use',10,1],
  ['ok','w',29,'use',29,7],
  ['ok','x',30,'use',30,11],
  ['ok','y',49,'use',40,4],
  ['ok','z',49,'use',49,6],
  ['ok','a',70,'use',70,12],
  ['future','bad',80,'use',81,20]
],{windows:[
 [0,false,2,0,3,0],[1,false,1,3,5,0],[2,false,7,5,3,0],[3,false,11,3,0,6],
 [4,false,10,0,0,20],[5,false,0,0,5,0],[6,false,0,5,5,0],[7,false,12,5,0,4],[8,false,0,0,5,0]
]})

trace(usage,'late correction propagates and zero records stay adjustable',plan,[
  ['ok','A',39,'use',9,5],
  ['ok','B',39,'use',10,6],
  ['ok','C',39,'use',20,14],
  ['ok','D',39,'use',19,1],
  ['ok','zero',40,'adjust','A',-5],
  ['negative','under',40,'adjust','A',-1],
  ['negative','perUse',40,'adjust','D',-2],
  ['ok','revive',40,'adjust','A',2],
  ['ok','late',40,'use',0,1],
  ['ok','change',40,'adjust','C',-5],
  ['ok','same',40,'adjust','C',0]
],{windows:[
 [0,false,3,0,2,0],[1,false,7,2,0,0],[2,false,9,0,0,13],[3,false,0,0,5,0],[4,false,0,5,5,0]
]},[
 [4,{windows:[[0,false,5,0,0,0],[1,false,7,0,0,4],[2,false,14,0,0,48],[3,false,0,0,5,0]]}],
 [7,{windows:[[0,false,0,0,5,0],[1,false,7,5,3,0],[2,false,14,3,0,27],[3,false,0,0,5,0],[4,false,0,5,5,0]]}],
 [8,{windows:[[0,false,2,0,3,0],[1,false,7,3,1,0],[2,false,14,1,0,41],[3,false,0,0,5,0],[4,false,0,5,5,0]]}]
])

trace(usage,'inclusive close, service time and rejection order',plan,[
  ['future','bad',8,'use',9,2],
  ['open','early',9,'close',0],
  ['ok','a',10,'use',9,3],
  ['ok','c',10,'close',0],
  ['closed','late',10,'use',9,2],
  ['closed','under',10,'adjust','a',-4],
  ['missing','lost',10,'adjust','bad',2],
  ['missing','never',10,'adjust','late',2],
  ['closed','again',10,'close',0],
  ['open','current',10,'close',1],
  ['ok','b',10,'use',10,4],
  ['ok','bb',29,'adjust','b',1],
  ['open','next',29,'close',2],
  ['ok','c2',30,'close',2],
  ['closed','old',30,'close',1],
  ['closed','bb2',30,'adjust','b',2],
  ['closed','back',30,'use',29,1],
  ['ok','now',30,'use',30,13],
  ['open','future',31,'close',5]
],{windows:[[0,true,3,0,2,0],[1,true,5,2,2,0],[2,true,0,2,5,0],[3,false,13,5,0,6]]},
[[11,{windows:[[0,true,3,0,2,0],[1,false,4,2,3,0]]}]])

trace(usage,'ignored duplicate cannot advance billing clock',{...plan,base:0,first:0},[
  ['ignored','d',90,'use',90,99],
  ['ok','D',10,'use',0,3],
  ['future','d',0,'use',1,5],
  ['ignored','d',0,'use',0,5],
  ['ok','x',10,'close',0],
  ['closed','X',10,'use',1,2]
],{windows:[[0,true,3,0,0,21],[1,false,0,0,0,0]]},[],[['d','future'],['D','ok'],['x','ok'],['X','closed']])

trace(usage,'zero high rate and reset each window',{period:1,base:0,first:2,low:4,high:0},[
  ['ok','A',0,'use',0,5],['ok','B',1,'use',1,1]
],{windows:[[0,false,5,0,0,8],[1,false,1,0,0,4]]})
trace(usage,'zero low rate',{...plan,low:0},[
  ['ok','A',0,'use',0,9]
],{windows:[[0,false,9,0,0,7]]})


trace(ledger,'unwind shared debt and refill by due date before name',{},[
  ['ok','one',0,'bill','A',9,4],
  ['ok','two',0,'bill','z',2,3],
  ['ok','three',0,'bill','b',6,5],
  ['ok','Z',1,'pay',14],
  ['ok','a',1,'pay',6],
  ['ok','r',2,'refund','Z',10],
  ['ok','new',2,'bill','0',0,2],
  ['ok','s',3,'refund','a',3]
],{
 invoices:[['0',2],['A',4],['b',1],['z',0]],
 payments:[['Z',0,[['b',1],['z',3]]],['a',0,[['b',3]]]]
},[[6,{invoices:[['A',2],['b',0],['z',0]],payments:[['Z',0,[['b',1],['z',3]]],['a',0,[['A',2],['b',4]]]]}]])

trace(calendar,'prune before failed action and promote exactly at start',{rooms},[
  ['ok','old',0,'book','a',0,4],
  ['ok','blocker',0,'book','a',6,9],
  ['waiting','late',0,'book','a',3,8],
  ['waiting','first',0,'book','a',4,8],
  ['waiting','second',0,'book','a',4,7],
  ['missing','invalid',4,'cancel','unknown'],
  ['ok','release',4,'cancel','blocker'],
  ['started','check',4,'cancel','first'],
  ['missing','expired',5,'move','second','Z',5,7]
],{confirmed:[['first','a',4,8]],waiting:[]},
[[6,{confirmed:[['blocker','a',6,9]],waiting:[['first','a',4,8],['second','a',4,7]]}],
 [7,{confirmed:[['first','a',4,8]],waiting:[['second','a',4,7]]}]])

trace(inventory,'multiple receipts complete repeated lines without partial reservation',{stock},[
  ['queued','o',1,'order','w',[['B',2],['x',5],['B',1]]],
  ['ok','r1',1,'receive','w','B',3],
  ['ok','r2',2,'receive','w','x',1],
  ['ok','s1',3,'ship','o','B',2],
  ['ok','s2',3,'ship','o','x',5]
],{free:[['w','x',0],['A','x',7],['w','B',0],['w','a',3]],orders:[['o','w','held',[['B',1]]]]},
[[2,{free:[['w','x',4],['A','x',7],['w','B',3],['w','a',3]],orders:[['o','w','queued',[['B',3],['x',5]]]]}]])

const emptyHistory = Array.from({length:10001},(_,k) => [k,k<=9999,0,k===0 ? 0 : 5,5,0])
assert.deepStrictEqual(usage({...plan,events:[['end',100000,'close',9999]]}),
  {log:[['end','ok']],windows:emptyHistory})

console.log('Regression suite passed with', calls, 'repair-kit executions plus full output checks')
