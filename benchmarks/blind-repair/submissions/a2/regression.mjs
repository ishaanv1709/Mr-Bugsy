import assert from 'node:assert/strict'
import {run as ledger} from './ledger.mjs'
import {run as scheduling} from './scheduling.mjs'
import {run as inventory} from './inventory.mjs'
import {run as usage} from './usage.mjs'

// Expected trace tokens are id or id:status, always in processing order.
function check(run, input, trace, result) {
  const log = trace.trim() ? trace.trim().split(/\s+/).map(token => {
    const [id, status = 'ok'] = token.split(':')
    return [id, status]
  }) : []
  assert.deepStrictEqual(run(structuredClone(input)), {log, ...result})
}

check(ledger, {events: [
  ['dup', 8, 'pay', 100],
  ['z', 3, 'pay', 14],
  ['a', 3, 'pay', 5],
  ['dup', 0, 'refund', 'z', 1],
  ['b', 2, 'bill', 'b', 7, 4],
  ['X', 2, 'bill', 'X', 7, 3],
  ['A', 2, 'bill', 'A', 21, 20],
  ['y', 2, 'bill', 'y', 1, 5],
  ['b', 2, 'pay', 10],
  ['again', 3, 'bill', 'X', 0, 8],
  ['f', 4, 'refund', 'b', 1],
  ['g', 5, 'refund', 'z', 4],
  ['h', 5, 'refund', 'z', 11],
]}, 'dup:missing b X A y z a again:exists f:missing g h:excess', {
  invoices: [['A',15],['X',0],['b',2],['y',0]],
  payments: [['z',0,[['X',3],['b',2],['y',5]]],['a',0,[['A',5]]]]
})

const pieces = [
  ['z',0,'pay',8], ['a',0,'pay',16], ['b',1,'bill','x',8,10],
  ['c',2,'bill','Y',1,5], ['d',3,'refund','z',4]
]
check(ledger, {events: pieces}, 'z a b c d', {
  invoices: [['Y',0],['x',0]],
  payments: [['z',0,[['x',4]]],['a',5,[['Y',5],['x',6]]]]
})
check(ledger, {events: [...pieces, ['r',4,'refund','a',11]]}, 'z a b c d r', {
  invoices: [['Y',2],['x',4]],
  payments: [['z',0,[['x',4]]],['a',0,[['Y',3],['x',2]]]]
})
check(ledger, {events: [
  ['p',0,'pay',9], ['q',0,'pay',12], ['x',1,'bill','old',40,6],
  ['r',1,'refund','p',2], ['s',2,'bill','new',0,4],
  ['t',3,'refund','p',7], ['u',3,'refund','p',1], ['v',4,'bill','old',1,3]
]}, 'p q x r s t u:excess v:exists', {
  invoices: [['new',0],['old',0]], payments: [['p',0,[]],['q',2,[['new',4],['old',6]]]]
})
check(ledger,{events:[]},'',{invoices:[],payments:[]})

const rooms = ['R','r']
const calendar = (events, trace, confirmed, waiting = []) =>
  check(scheduling,{rooms,events},trace,{confirmed,waiting})
const conflict = [
  ['z',0,'book','R',10,30], ['k',1,'book','R',30,40],
  ['B',1,'book','R',25,35], ['y',1,'book','R',10,20],
  ['a',1,'book','R',15,22], ['b',1,'book','R',20,30],
  ['A',1,'book','r',10,30]
]
const conflictLog = 'z k B:waiting y:waiting a:waiting b:waiting A'
calendar([...conflict, ['x',2,'cancel','z']], conflictLog+' x',
  [['k','R',30,40],['y','R',10,20],['b','R',20,30],['A','r',10,30]],
  [['B','R',25,35],['a','R',15,22]])
calendar([...conflict, ['x',2,'move','z','r',30,50], ['q',2,'move','a','R',40,44],
  ['w',3,'move','k','R',31,41], ['e',4,'move','B','r',12,14]],
  conflictLog+' x q w:busy e:busy',
  [['z','r',30,50],['k','R',30,40],['y','R',10,20],['a','R',40,44],
   ['b','R',20,30],['A','r',10,30]], [['B','R',25,35]])
calendar([
  ['late',40,'cancel','x'], ['late',1,'book','?',0,5],
  ['x',2,'book','R',6,10], ['x',2,'book','r',7,12], ['p',2,'book','r',1,5],
  ['f',2,'move','?', 'X',1,2], ['g',3,'move','x','?',0,1],
  ['h',3,'move','x','R',2,7], ['i',4,'move','x','R',5,11],
  ['j',5,'cancel','x'], ['k',5,'move','x','?',0,1],
  ['l',5,'book','R',5,6], ['m',5,'cancel','l'], ['n',5,'cancel','l'],
  ['o',5,'book','r',5,7], ['q',6,'cancel','o']
], 'late:room x p:past f:missing g:room h:past i j:started k:started l:waiting m n:missing o q:started',
  [['x','R',5,11],['o','r',5,7]])
calendar([
  ['x',0,'book','R',5,11], ['y',0,'book','R',4,9], ['z',0,'book','R',5,9],
  ['w',0,'book','R',5,10], ['r',5,'cancel','y'], ['s',5,'move','z','r',5,8]
], 'x y:waiting z:waiting w:waiting r:missing s', [['x','R',5,11],['z','r',5,8]], [['w','R',5,10]])
calendar([
  ['x',0,'book','R',10,20], ['a',1,'book','R',4,15],
  ['b',1,'book','R',5,14], ['y',5,'cancel','x'], ['q',5,'cancel','b'],
  ['r',14,'move','b','R',15,18], ['s',14,'cancel','a']
], 'x a:waiting b:waiting y q:started r:missing s:missing', [])
calendar([], '', [])

const stock = [['W','z',4],['w','A',8],['W','A',0],['W','B',3]]
const warehouse = (events, trace, free, orders = []) =>
  check(inventory,{stock, events},trace,{free,orders})
warehouse([], '', stock)
warehouse([
  ['bad',6,'receive','W','z',10], ['bad',0,'order','W',[['A',1],['Q',2]]],
  ['r',0,'receive','w','z',3], ['s',0,'receive','u','A',4],
  ['t',0,'order','w',[['A',2],['z',1]]], ['u',0,'order','X',[['A',1]]],
  ['v',1,'ship','bad','Q',2], ['x',1,'cancel','t']
], 'bad:unsupported r:unsupported s:unsupported t:unsupported u:unsupported v:missing x:missing', stock)
const queue = [
  ['z',1,'order','W',[['z',2],['A',1],['z',3]]],
  ['a',1,'order','W',[['z',3],['z',2]]],
  ['k',1,'order','W',[['A',2],['B',1]]],
  ['b',1,'order','W',[['A',1]]],
  ['q',1,'order','W',[['A',2]]],
  ['m',1,'order','W',[['B',1],['z',2],['B',1]]],
  ['n',1,'order','w',[['A',8]]]
]
const queueLog = 'z:queued a:queued k:queued b:queued q:queued m n'
warehouse([...queue, ['x',2,'ship','z','?',20], ['y',2,'ship','m','A',1],
  ['e',2,'ship','m','B',3], ['f',2,'ship','m','B',1]],
  queueLog+' x:queued y:excess e:excess f',
  [['W','z',2],['w','A',0],['W','A',0],['W','B',1]],
  [['z','W','queued',[['A',1],['z',5]]],['a','W','queued',[['z',5]]],
   ['k','W','queued',[['A',2],['B',1]]],['b','W','queued',[['A',1]]],
   ['q','W','queued',[['A',2]]],['m','W','held',[['B',1],['z',2]]],['n','w','held',[['A',8]]]])
warehouse([['r',2,'receive','W','A',4], ...queue, ['r',2,'receive','W','A',2],
  ['s',2,'receive','W','z',3], ['t',3,'ship','z','A',1], ['u',3,'cancel','a'],
  ['v',3,'cancel','a'], ['x',3,'ship','n','A',8], ['y',3,'ship','n','A',1]],
  queueLog+' r s t u v:missing x y:missing',
  [['W','z',0],['w','A',0],['W','A',0],['W','B',0]],
  [['z','W','held',[['z',5]]],['k','W','held',[['A',2],['B',1]]],
   ['b','W','held',[['A',1]]],['q','W','queued',[['A',2]]],
   ['m','W','held',[['B',2],['z',2]]]])
warehouse([
  ['h',1,'order','W',[['B',3],['z',4]]], ['x',1,'ship','h','z',1],
  ['f',1,'ship','h','z',4], ['z',1,'order','W',[['z',4]]],
  ['y',1,'order','W',[['z',2]]], ['a',1,'order','W',[['z',2]]],
  ['b',1,'order','W',[['B',3],['z',1]]], ['c',2,'cancel','h'], ['d',3,'cancel','h']
], 'h x f:excess z:queued y:queued a:queued b:queued c d:missing',
  [['W','z',0],['w','A',8],['W','A',0],['W','B',0]],
  [['z','W','queued',[['z',4]]],['y','W','held',[['z',2]]],
   ['a','W','queued',[['z',2]]],['b','W','held',[['B',3],['z',1]]]])
warehouse([
  ['o',1,'order','W',[['z',4],['B',2]]], ['x',1,'ship','o','z',4],
  ['y',1,'ship','o','z',1], ['s',1,'ship','o','B',1], ['c',2,'cancel','o']
], 'o x y:excess s c', [['W','z',0],['w','A',8],['W','A',0],['W','B',2]])

const meter = (events, trace, windows, rates = {}) =>
  check(usage,{period:10,base:5,first:3,low:2,high:7,...rates,events},trace,{windows})
meter([], '', [])
meter([
  ['x',80,'use',0,10], ['x',1,'use',2,1], ['x',1,'use',1,3],
  ['y',1,'adjust','x',1], ['q',9,'close',0], ['z',30,'close',3]
], 'x:future y:missing q:open z:open', [
  [0,false,0,0,5,0],[1,false,0,5,5,0],[2,false,0,5,5,0],[3,false,0,5,5,0]
])
const billing = [
  ['c',29,'use',20,12], ['a',9,'use',9,4], ['b',10,'use',10,4],
  ['d',29,'use',27,2], ['e',30,'use',30,8], ['f',31,'use',0,1]
]
meter(billing,'a b c d e f',[
  [0,false,5,0,0,0],[1,false,4,0,1,0],[2,false,14,1,0,41],[3,false,8,0,0,6]
])
meter([...billing, ['r',32,'adjust','a',-4], ['s',32,'adjust','a',-1],
  ['u',33,'adjust','a',1], ['v',33,'adjust','f',-1], ['w',34,'adjust','d',0],
  ['m',35,'close',1], ['n',35,'adjust','b',-5], ['o',35,'use',8,3],
  ['p',36,'close',0], ['q',36,'close',1], ['t',36,'adjust','m',2],
  ['i',36,'adjust','o',1], ['j',36,'adjust','c',1]
], 'a b c d e f r s:negative u v w m n:closed o:closed p:closed q:closed t:missing i:missing j', [
  [0,true,1,0,4,0],[1,true,4,4,5,0],[2,false,15,5,0,20],[3,false,8,0,0,6]
])
meter([
  ['a',1,'use',1,8], ['b',10,'close',0], ['c',10,'adjust','a',1],
  ['d',10,'use',10,2], ['e',20,'use',20,1], ['f',30,'use',30,14],
  ['g',50,'use',50,11], ['h',50,'close',4], ['i',50,'close',5]
], 'a b c:closed d e f g h i:open', [
  [0,true,8,0,0,6],[1,true,2,0,3,0],[2,true,1,3,5,0],
  [3,true,14,5,0,13],[4,true,0,0,5,0],[5,false,11,5,0,2]
])
meter([['a',0,'use',0,3],['b',1,'use',1,5]],'a b',
  [[0,false,3,0,0,21],[1,false,5,0,0,35]],{period:1,base:0,first:0,low:0})
meter([['a',1,'use',0,7],['b',2,'use',0,3]],'a b',
  [[0,false,10,0,0,6]],{high:0})

// Credit from several later payments can refill a reopened invoice.
check(ledger, {events: [
  ['b',0,'bill','Z',50,10], ['x',0,'pay',10], ['z',0,'pay',3],
  ['a',0,'pay',12], ['r',1,'refund','x',8], ['s',1,'refund','a',4],
  ['t',1,'refund','a',9], ['u',2,'bill','A',0,2]
]}, 'b x z a r s t:excess u', {
  invoices: [['A',0],['Z',0]],
  payments: [['x',0,[['Z',2]]],['z',0,[['Z',3]]],['a',1,[['A',2],['Z',5]]]]
})
check(ledger, {events: [
  ['b',0,'bill','z',3,8], ['a',0,'bill','A',3,6], ['c',0,'bill','x',0,1],
  ['p',0,'pay',5], ['q',1,'pay',6], ['r',1,'refund','p',3]
]}, 'b a c p q r', {
  invoices: [['A',3],['x',0],['z',4]],
  payments: [['p',0,[['A',1],['x',1]]],['q',0,[['A',2],['z',4]]]]
})
calendar([...conflict, ['v',2,'move','y','r',12,15],
  ['w',3,'move','z','R',25,31], ['x',4,'cancel','z']],
  conflictLog+' v:busy w:busy x',
  [['k','R',30,40],['y','R',10,20],['b','R',20,30],['A','r',10,30]],
  [['B','R',25,35],['a','R',15,22]])
calendar([
  ['a',1,'book','R',7,20], ['b',1,'book','R',8,15],
  ['c',1,'book','R',12,13], ['d',1,'book','r',2,4],
  ['e',4,'book','R',1,8], ['f',9,'move','a','R',10,14]
], 'a b:waiting c:waiting d e:past f:started', [['a','R',7,20]], [['c','R',12,13]])
calendar([
  ['a',0,'book','R',5,15], ['b',0,'book','R',1,8],
  ['c',0,'book','R',2,10], ['d',1,'cancel','a'], ['e',1,'move','b','r',3,7]
], 'a b:waiting c:waiting d e:started', [['b','R',1,8]], [['c','R',2,10]])
warehouse([
  ['z',0,'order','W',[['A',1],['z',1]]], ['b',0,'order','W',[['z',4]]],
  ['c',0,'cancel','z'], ['r',1,'receive','W','A',1]
], 'z:queued b c r',[['W','z',0],['w','A',8],['W','A',1],['W','B',3]],
  [['b','W','held',[['z',4]]]])
meter([
  ['a',0,'use',0,2], ['b',10,'use',10,6], ['c',20,'use',20,6],
  ['d',30,'use',30,9], ['e',40,'adjust','a',-2], ['f',40,'close',2]
], 'a b c d e f', [
  [0,true,0,0,5,0],[1,true,6,5,4,0],[2,true,6,4,3,0],
  [3,false,9,3,0,2],[4,false,0,0,5,0]
])
meter([['a',0,'use',0,3],['b',1,'adjust','a',-4],['c',2,'use',0,2]],
  'a b:negative c', [[0,false,5,0,0,14]], {base:0,low:0})

