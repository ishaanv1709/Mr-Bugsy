import assert from 'node:assert/strict'
import {run as ledger} from './ledger.mjs'
import {run as calendar} from './scheduling.mjs'
import {run as inventory} from './inventory.mjs'
import {run as usage} from './usage.mjs'

// For small test amounts, track individual cents in the order they were applied.
function receivables() {
  const due = new Map(), owed = new Map(), payments = []
  function apply(id, t, op, a, b, c) {
    if (op === 'bill') {
      if (due.has(a)) return 'exists'
      due.set(a, b)
      owed.set(a, c)
    } else if (op === 'pay') payments.push({id, cash:a, spent:[]})
    else {
      const p = payments.find(x => x.id === a)
      if (!p) return 'missing'
      if (p.cash + p.spent.length < b) return 'excess'
      for (let i = 0; i < b; i++) {
        if (p.cash) p.cash--
        else {
          const invoice = p.spent.pop()
          owed.set(invoice, owed.get(invoice) + 1)
        }
      }
    }
    const priority = [...due.keys()].sort().sort((a,b) => due.get(a) - due.get(b))
    for (const invoice of priority) {
      while (owed.get(invoice)) {
        const payer = payments.find(x => x.cash)
        if (!payer) return 'ok'
        payer.cash--
        payer.spent.push(invoice)
        owed.set(invoice, owed.get(invoice) - 1)
      }
    }
    return 'ok'
  }
  function report() {
    const names = [...due.keys()].sort()
    return {
      invoices:names.map(n => [n, owed.get(n)]),
      payments:payments.map(p => [p.id,p.cash,names.filter(n => p.spent.includes(n))
        .map(n => [n,p.spent.filter(x => x === n).length])])
    }
  }
  return {apply, report}
}

// Check every distinct minute of these short bookings.
function schedule({rooms}) {
  const confirmed = [], waiting = [], created = []
  function fits([id,room,s,e]) {
    for (let m = s; m < e; m++)
      if (confirmed.some(([key,r,start,end]) => key !== id && r === room && start <= m && m < end))
        return false
    return true
  }
  function remove(list, row) {
    if (list.includes(row)) list.splice(list.indexOf(row),1)
  }
  function promote() {
    for (const row of [...waiting]) if (fits(row)) {
      remove(waiting,row)
      confirmed.push(row)
    }
  }
  function apply(id,t,op,...args) {
    for (const row of [...confirmed]) if (row[3] <= t) remove(confirmed,row)
    for (const row of [...waiting]) if (row[2] < t) remove(waiting,row)
    promote()
    const key = op === 'book' ? id : args.shift()
    const old = confirmed.concat(waiting).find(r => r[0] === key)
    if (op !== 'book') {
      if (!old) return 'missing'
      if (confirmed.includes(old) && old[2] <= t) return 'started'
    }
    const row = [key,...args]
    if (op !== 'cancel') {
      if (!rooms.includes(args[0])) return 'room'
      if (args[1] < t) return 'past'
      if (op === 'book') created.push(id)
      if (!fits(row)) {
        if (op === 'move') return 'busy'
        waiting.push(row)
        return 'waiting'
      }
      confirmed.push(row)
    }
    remove(confirmed,old)
    remove(waiting,old)
    promote()
    return 'ok'
  }
  const ordered = rows => rows.toSorted((a,b) => created.indexOf(a[0])-created.indexOf(b[0]))
  return {apply,report:() => ({confirmed:ordered(confirmed),waiting:ordered(waiting)})}
}

// Reconstruct free units from total unshipped supply minus all active holds.
function fulfillment({stock}) {
  const supply = structuredClone(stock), active = []
  const match = (w,s) => supply.find(([a,b]) => a === w && b === s)
  function free(w,s) {
    let n = match(w,s)[2]
    for (const order of active)
      if (order.w === w && order.held) n -= order.items.filter(x => x === s).length
    return n
  }
  function apply(id,t,op,a,b,c) {
    if (op === 'order') {
      if (b.some(([s]) => !match(a,s))) return 'unsupported'
      active.push({id,w:a,held:false,items:b.flatMap(([s,n]) => Array(n).fill(s))})
    } else if (op === 'receive') {
      if (!match(a,b)) return 'unsupported'
      match(a,b)[2] += c
    } else {
      const order = active.find(x => x.id === a)
      if (!order) return 'missing'
      if (op === 'ship') {
        if (!order.held) return 'queued'
        if (order.items.filter(s => s === b).length < c) return 'excess'
        match(order.w,b)[2] -= c
        for (let i=0;i<c;i++) order.items.splice(order.items.indexOf(b),1)
        if (order.items.length) return 'ok'
      }
      active.splice(active.indexOf(order),1)
    }
    for (const o of active)
      if (!o.held && o.items.every(s => o.items.filter(x => x === s).length <= free(o.w,s)))
        o.held = true
    return op === 'order' && !active.at(-1).held ? 'queued' : 'ok'
  }
  function report() {
    return {
      free:stock.map(([w,s]) => [w,s,free(w,s)]),
      orders:active.map(o => [o.id,o.w,o.held?'held':'queued',
        [...new Set(o.items)].sort().map(s => [s,o.items.filter(x => x===s).length])])
    }
  }
  return {apply,report}
}

function meter({period,base,first,low,high}) {
  const records = [], closed = new Set()
  let count = 0
  function apply(id,t,op,a,b) {
    while (count * period <= t) count++
    if (op === 'use') {
      if (a > t) return 'future'
      const window = Math.floor(a/period)
      if (closed.has(window)) return 'closed'
      records.push({id,window,n:b})
    } else if (op === 'adjust') {
      const r = records.find(x => x.id === a)
      if (!r) return 'missing'
      if (closed.has(r.window)) return 'closed'
      if (b < -r.n) return 'negative'
      r.n += b
    } else {
      if (closed.has(a)) return 'closed'
      if ((a+1)*period > t) return 'open'
      for (let i=0;i<=a;i++) closed.add(i)
    }
    return 'ok'
  }
  function report() {
    const windows = []
    for (let k=0;k<count;k++) {
      const units = records.filter(x => x.window===k).reduce((sum,x) => sum+x.n,0)
      const incoming = windows.at(-1)?.[4] ?? 0
      let old = incoming, fresh = base, tier = first, cost = 0
      for (let i=0;i<units;i++) {
        if (old) old--
        else if (fresh) fresh--
        else if (tier) {tier--;cost+=low}
        else cost+=high
      }
      windows.push([k,closed.has(k),units,incoming,fresh,cost])
    }
    return {windows}
  }
  return {apply,report}
}

// Check every prefix, including prefixes ending in rejection or duplication.
function check(run,model,settings,events) {
  for (let i=0;i<=events.length;i++) {
    const input = {...settings,events:events.slice(0,i)}
    const ref = model(settings), log = []
    const times = [...new Set(input.events.map(e => e[1]))].sort((a,b) => a-b)
    for (const t of times)
      for (const e of input.events)
        if (e[1]===t && !log.some(([id]) => id===e[0]))
          log.push([e[0],ref.apply(...e)])
    assert.deepStrictEqual(run(structuredClone(input)),{log,...ref.report()})
  }
}

check(ledger,receivables,{},[
  ['E',30,'pay',10], ['q',1,'refund','E',2], ['q',1,'pay',9],
  ['X',1,'bill','z',30,6], ['x',1,'bill','a',1,5],
  ['d',1,'bill','Z',1,3], ['e',1,'bill','A',7,2],
  ['E',2,'pay',10], ['P',2,'pay',8], ['p',2,'pay',4],
  ['dup',2,'bill','a',0,7], ['r',3,'refund','P',1],
  ['r2',3,'refund','P',5], ['r3',3,'refund','E',6],
  ['r4',3,'refund','E',5], ['r5',3,'refund','E',4],
  ['r6',3,'refund','E',1], ['f',4,'bill','0',0,3],
  ['n',5,'pay',13], ['a',6,'refund','p',2]
])
check(ledger,receivables,{},[
  ['z',0,'pay',4], ['a',0,'pay',10], ['B',0,'pay',9],
  ['b1',2,'bill','X',12,7], ['b2',3,'bill','x',0,4],
  ['b3',3,'bill','A',0,2], ['r1',4,'refund','z',3],
  ['r2',4,'refund','a',2], ['r3',5,'refund','a',3],
  ['r4',5,'refund','B',4], ['r5',6,'refund','B',4],
  ['r6',6,'refund','B',1]
])

const rooms = {rooms:['R','r']}
check(calendar,schedule,rooms,[
  ['z',50,'book','R',50,55], ['bad',2,'book','X',1,4],
  ['bad',2,'book','r',5,6], ['past',2,'book','R',1,4],
  ['z',2,'book','R',10,20], ['a',2,'book','R',20,25],
  ['b',2,'book','R',5,10], ['c',2,'book','r',10,20],
  ['d',2,'book','R',9,25], ['e',2,'book','R',10,14],
  ['f',2,'book','R',13,17], ['g',2,'book','R',14,19],
  ['h',2,'book','R',18,23], ['i',2,'move','d','r',11,12],
  ['j',2,'move','z','R',16,21], ['k',3,'move','z','R',10,19],
  ['l',3,'move','z','r',20,26], ['m',3,'move','f','r',5,10],
  ['n',3,'cancel','h'], ['o',3,'cancel','h'], ['p',3,'cancel','b'],
  ['q',3,'cancel','a'], ['s',3,'cancel','g'], ['t',3,'cancel','e']
])
check(calendar,schedule,rooms,[
  ['A',0,'book','R',5,10], ['B',0,'book','R',4,6],
  ['C',0,'book','R',4,5], ['D',0,'book','R',4,7],
  ['E',0,'book','R',5,7], ['F',0,'book','R',6,8],
  ['u',4,'move','C','x',2,9], ['v',4,'move','D','x',2,9],
  ['w',4,'move','A','R',2,9], ['x',4,'move','none','x',2,9],
  ['y',4,'cancel','B'], ['z',5,'cancel','D'], ['aa',5,'cancel','A'],
  ['bb',5,'move','E','r',5,6], ['cc',6,'cancel','F'],
  ['dd',6,'move','E','R',9,10], ['ee',10,'cancel','A']
])
check(calendar,schedule,rooms,[
  ['a',0,'book','R',8,16], ['b',0,'book','R',6,10],
  ['c',0,'book','R',6,9], ['d',0,'book','R',10,15],
  ['e',6,'cancel','a'], ['f',6,'cancel','b'], ['g',6,'cancel','c']
])

const stock = {stock:[['w','z',4],['W','a',8],['w','A',0],['w','a',6],['X','A',2]]}
check(inventory,fulfillment,stock,[
  ['Z',20,'receive','w','a',2], ['k',1,'order','w',[['A',2],['Y',1]]],
  ['k',2,'receive','w','a',1], ['l',2,'order','w',[['a',1],['Y',3]]],
  ['m',2,'receive','W','A',1], ['Z',2,'order','w',[['z',2],['a',3],['z',3]]],
  ['f',2,'ship','Z','Y',3], ['g',2,'order','w',[['z',2],['a',4],['z',1]]],
  ['G',2,'order','W',[['a',5]]], ['a',2,'order','w',[['a',3],['A',1]]],
  ['b',2,'order','w',[['a',1],['A',1]]], ['c',2,'order','w',[['A',2]]],
  ['d',3,'receive','w','A',3], ['e',4,'ship','g','a',2],
  ['j',4,'ship','g','a',3], ['h',4,'ship','g','A',1],
  ['i',4,'cancel','g'], ['r',4,'ship','g','a',1],
  ['s',4,'cancel','Z'], ['t',4,'cancel','Z'], ['u',4,'cancel','b'],
  ['v',4,'ship','a','a',3], ['x',4,'ship','a','A',1],
  ['y',4,'cancel','a'], ['z',4,'ship','a','A',1]
])
check(inventory,fulfillment,stock,[
  ['z',0,'order','w',[['a',4],['z',4],['a',2]]],
  ['D',0,'order','w',[['z',2],['a',4]]],
  ['A',0,'order','w',[['a',3]]], ['B',0,'order','w',[['z',2]]],
  ['C',0,'order','w',[['a',2]]], ['R',1,'cancel','z'],
  ['S',1,'receive','w','a',3], ['T',2,'ship','D','z',2],
  ['U',3,'cancel','D'], ['V',4,'order','w',[['z',1],['a',1],['z',1]]]
])

const prices = {period:10,base:5,first:3,low:2,high:7}
check(usage,meter,prices,[
  ['a',120,'use',110,10], ['a',0,'use',0,2], ['A',9,'use',9,1],
  ['b',9,'use',10,5], ['b',10,'use',10,4], ['c',10,'adjust','b',1],
  ['d',10,'use',10,6], ['e',20,'use',20,13], ['f',21,'use',19,1],
  ['g',22,'adjust','a',-2], ['h',22,'adjust','a',-1],
  ['i',22,'adjust','a',5], ['j',22,'adjust','A',0],
  ['k',22,'close',2], ['l',30,'close',1], ['m',30,'close',0],
  ['n',30,'close',1], ['o',30,'use',19,1], ['p',30,'adjust','A',-8],
  ['q',30,'adjust','e',-13], ['r',30,'adjust','e',8],
  ['s',30,'close',2], ['t',30,'adjust','e',3],
  ['u',69,'use',60,14], ['v',69,'use',50,3], ['w',80,'use',70,8],
  ['x',90,'close',10]
])
for (const overrides of [{},{base:0},{first:0},{high:0},{low:0},{base:0,first:0,low:0}])
  check(usage,meter,{...prices,...overrides},[
    ['a',9,'close',0], ['b',10,'use',9,8], ['c',10,'close',0],
    ['d',18,'use',10,9], ['e',20,'use',20,5], ['f',30,'use',30,1],
    ['g',30,'use',30,10], ['h',31,'adjust','d',-8], ['i',40,'close',3]
  ])


// The later payment now holds X, Y, X in that chronological order.
// A partial refund must consume the new X piece, then Y, before the first X.
check(ledger,receivables,{},[
  ['b',0,'bill','X',0,8], ['p',0,'pay',5], ['q',0,'pay',15],
  ['c',0,'bill','Y',0,4], ['r',1,'refund','p',5],
  ['s',2,'refund','q',9], ['t',3,'refund','q',6]
])

// Rejected events win their IDs even when the conflicting event appears earlier in the array.
check(calendar,schedule,rooms,[
  ['dup',10,'book','R',10,18], ['x',1,'book','R',3,4],
  ['dup',1,'cancel','no'], ['w',1,'book','R',3,4], ['a',1,'cancel','x']
])
check(inventory,fulfillment,stock,[
  ['dup',10,'receive','w','A',9], ['x',1,'order','w',[['A',3]]],
  ['dup',1,'ship','x','A',1], ['r',1,'receive','w','A',3]
])
check(ledger,receivables,{},[
  ['dup',10,'pay',9], ['x',1,'bill','x',4,2],
  ['dup',1,'refund','x',1], ['r',1,'pay',1]
])
check(usage,meter,prices,[
  ['dup',100,'use',20,9], ['x',1,'use',1,10],
  ['dup',1,'use',2,5], ['r',1,'adjust','x',1]
])

// A waiting request that has already passed its start is gone before cancellation.
check(calendar,schedule,rooms,[
  ['x',1,'book','R',8,14], ['w',1,'book','R',3,9],
  ['q',1,'book','R',5,12], ['a',4,'cancel','x'], ['b',4,'move','w','R',12,13]
])
check(usage,meter,prices,[
  ['a',0,'use',0,1], ['b',10,'use',10,5], ['c',20,'use',20,6],
  ['d',30,'use',30,8], ['e',40,'use',40,11], ['f',40,'adjust','a',3],
  ['g',40,'adjust','b',-4], ['h',40,'use',1,2]
])
