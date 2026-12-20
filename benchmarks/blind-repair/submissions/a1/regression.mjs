import assert from 'node:assert/strict'
import {run as ledger} from './ledger.mjs'
import {run as schedule} from './scheduling.mjs'
import {run as inventory} from './inventory.mjs'
import {run as usage} from './usage.mjs'

// Each scenario states its expected log alongside the operations in time order.
// Supply time groups in reverse order, preserving ties. A dash marks a replay.
function check(run, options, rows, expected) {
  const log = [], groups = new Map()
  for (const [t,id,status,...args] of rows) {
    if (status !== '-') log.push([id,status])
    if (!groups.has(t)) groups.set(t,[])
    groups.get(t).push([id,t,...args])
  }
  const events = [...groups.values()].reverse().flat()
  assert.deepStrictEqual(run(structuredClone({...options,events})),{log,...expected})
}

check(ledger,{},[],{invoices:[],payments:[]})
check(ledger,{},[
  [1,'x','missing','refund','p',2],
  [1,'x','-','pay',9],
  [2,'z','ok','bill','a',9,5],
  [2,'y','ok','bill','B',9,6],
  [2,'b','ok','bill','C',12,4],
  [3,'a','ok','bill','Z',1,2],
  [4,'p','ok','pay',10],
  [4,'q','ok','pay',3],
  [4,'p','-','pay',90],
  [5,'r','exists','bill','B',6,2],
  [6,'x','-','pay',3],
  [7,'z','-','bill','D',9,1]
],{
  invoices:[['B',0],['C',4],['Z',0],['a',0]],
  payments:[['p',0,[['B',6],['Z',2],['a',2]]],['q',0,[['a',3]]]]
})

check(ledger,{},[
  [0,'p2','ok','pay',20],
  [0,'P','ok','pay',7],
  [1,'i','ok','bill','z',40,5],
  [2,'ii','ok','bill','A',2,8],
  [3,'iii','ok','bill','m',3,4],
  [4,'r','ok','refund','p2',2],
  [5,'s','ok','refund','p2',7],
  [6,'t','excess','refund','p2',12],
  [7,'u','ok','refund','P',3],
  [8,'v','ok','bill','0',0,3]
],{
  invoices:[['0',3],['A',0],['m',2],['z',0]],
  payments:[['p2',0,[['A',6],['z',5]]],['P',0,[['A',2],['m',2]]]]
})

check(ledger,{},[
  [1,'i','ok','bill','z',20,6],
  [2,'j','ok','bill','X',10,4],
  [3,'z','ok','pay',10],
  [4,'b','ok','pay',3],
  [4,'a','ok','pay',9],
  [5,'r','ok','refund','z',10],
  [5,'s','excess','refund','z',1],
  [6,'t','ok','refund','a',4],
  [7,'u','exists','bill','z',2,99]
],{
  invoices:[['X',0],['z',2]],
  payments:[['z',0,[]],['b',0,[['X',3]]],['a',0,[['X',1],['z',4]]]]
})

check(ledger,{},[
  [0,'__proto__','ok','pay',8],
  [1,'constructor','ok','pay',3],
  [2,'i','ok','bill','10',0,1],
  [3,'j','ok','bill','2',0,3],
  [4,'r','ok','refund','__proto__',1]
],{invoices:[['10',0],['2',0]],payments:[
  ['__proto__',3,[['10',1],['2',3]]],['constructor',3,[]]
]})

const rooms = {rooms:['A','B']}
check(schedule,rooms,[],{confirmed:[],waiting:[]})
check(schedule,rooms,[
  [0,'z','ok','book','A',10,20],
  [0,'a','ok','book','A',20,30],
  [0,'y','waiting','book','A',9,22],
  [0,'x','waiting','book','A',10,15],
  [0,'b','waiting','book','A',14,18],
  [0,'c','waiting','book','A',15,20],
  [0,'d','ok','book','B',10,20],
  [1,'e','busy','move','x','B',12,18],
  [2,'f','ok','cancel','z'],
  [3,'g','missing','cancel','z'],
  [4,'h','busy','move','a','A',19,25],
  [5,'i','ok','move','a','A',20,24],
  [6,'f','-','cancel','c'],
  [99,'x','-','book','A',100,110]
],{confirmed:[['a','A',20,24],['x','A',10,15],['c','A',15,20],['d','B',10,20]],
  waiting:[['y','A',9,22],['b','A',14,18]]})

check(schedule,rooms,[
  [1,'m','missing','move','q','C',0,1],
  [1,'m','-','book','B',1,10],
  [1,'p','room','book','a',0,8],
  [1,'q','past','book','A',0,9],
  [1,'r','ok','book','A',1,5],
  [1,'s','waiting','book','A',1,6],
  [1,'t','waiting','book','A',1,3],
  [1,'u','waiting','book','A',1,7],
  [1,'v','started','move','r','C',0,1],
  [1,'w','started','cancel','r'],
  [1,'x','ok','cancel','s'],
  [1,'y','ok','move','t','B',1,7],
  [2,'z','missing','cancel','u'],
  [2,'o','missing','move','s','A',3,7],
  [2,'a','started','cancel','t'],
  [5,'b','missing','cancel','r'],
  [5,'c','ok','book','A',5,7],
  [6,'d','waiting','book','A',6,10]
],{confirmed:[['t','B',1,7],['c','A',5,7]],waiting:[['d','A',6,10]]})

check(schedule,rooms,[
  [1,'r','ok','book','A',11,20],
  [2,'w','waiting','book','A',10,12],
  [2,'q','waiting','book','A',11,19],
  [3,'p','ok','book','A',21,25],
  [4,'a','room','move','w','C',3,7],
  [4,'b','past','move','r','B',3,5],
  [4,'c','busy','move','q','A',11,12],
  [4,'d','ok','move','r','B',9,14],
  [5,'e','busy','move','p','A',9,13],
  [6,'f','ok','move','q','A',12,21]
],{confirmed:[['r','B',9,14],['w','A',10,12],['q','A',12,21],['p','A',21,25]],waiting:[]})

const stock = [['Y','a',2],['X','a',5],['X','Z',3],['X','b',0]]
check(inventory,{stock},[],{free:stock,orders:[]})

check(inventory,{stock},[
  [0,'z','unsupported','order','X',[['Z',1],['b',2],['A',1]]],
  [0,'z','-','order','Y',[['a',1]]],
  [0,'x','unsupported','order','Y',[['Z',1]]],
  [1,'y','unsupported','receive','W','a',8],
  [2,'q','queued','order','X',[['a',2],['Z',2],['a',4]]],
  [2,'p','queued','order','X',[['a',5],['b',1]]],
  [2,'o','ok','order','X',[['a',1],['Z',3],['a',4]]],
  [3,'m','ok','order','Y',[['a',1]]],
  [4,'n','missing','ship','x','Z',1],
  [5,'u','queued','ship','q','b',4],
  [6,'v','excess','ship','o','b',1],
  [6,'w','ok','ship','o','a',2],
  [7,'t','excess','ship','o','a',4],
  [8,'q','-','cancel','o']
],{free:[['Y','a',1],['X','a',0],['X','Z',0],['X','b',0]],
  orders:[
    ['q','X','queued',[['Z',2],['a',6]]],['p','X','queued',[['a',5],['b',1]]],
    ['o','X','held',[['Z',3],['a',3]]],['m','Y','held',[['a',1]]]
  ]})

check(inventory,{stock},[
  [1,'a','ok','order','X',[['a',5],['Z',3]]],
  [2,'b','queued','order','X',[['a',5]]],
  [2,'z','queued','order','X',[['a',2],['Z',1]]],
  [2,'c','queued','order','X',[['a',2]]],
  [2,'d','queued','order','X',[['a',1],['Z',2]]],
  [3,'e','ok','ship','a','a',2],
  [4,'f','ok','cancel','a'],
  [4,'g','missing','cancel','a'],
  [4,'h','ok','ship','z','Z',1],
  [4,'i','excess','ship','z','Z',1],
  [4,'j','queued','ship','c','a',1],
  [5,'k','ok','cancel','b'],
  [6,'l','missing','ship','b','a',1],
  [7,'m','ok','ship','d','a',1],
  [7,'n','ok','ship','d','Z',2],
  [7,'o','missing','ship','d','Z',1],
  [8,'p','missing','cancel','d']
],{free:[['Y','a',2],['X','a',0],['X','Z',0],['X','b',0]],
  orders:[['z','X','held',[['a',2]]],['c','X','queued',[['a',2]]]]})

check(inventory,{stock},[
  [1,'x','queued','order','X',[['a',6],['b',1]]],
  [1,'z','queued','order','X',[['b',2],['Z',2]]],
  [1,'y','queued','order','X',[['b',1]]],
  [1,'a','queued','order','X',[['b',2]]],
  [2,'b','ok','receive','X','b',4],
  [3,'c','ok','receive','X','a',1],
  [4,'d','unsupported','receive','Y','b',8]
],{free:[['Y','a',2],['X','a',0],['X','Z',1],['X','b',0]],
  orders:[
    ['x','X','held',[['a',6],['b',1]]],['z','X','held',[['Z',2],['b',2]]],
    ['y','X','held',[['b',1]]],['a','X','queued',[['b',2]]]
  ]})

check(inventory,{stock:[['a:b','c',1],['a','b:c',4]]},[
  [2,'constructor','ok','order','a',[['b:c',2]]],
  [3,'__proto__','queued','order','a:b',[['c',2]]]
],{free:[['a:b','c',1],['a','b:c',2]],orders:[
  ['constructor','a','held',[['b:c',2]]],['__proto__','a:b','queued',[['c',2]]]
]})

const plan = {period:10,base:10,first:4,low:2,high:7}
check(usage,plan,[],{windows:[]})
check(usage,plan,[
  [0,'r','future','use',1,7],
  [0,'r','-','use',0,5],
  [1,'s','missing','adjust','r',-1],
  [9,'x','open','close',0],
  [9,'y','ok','use',9,11],
  [10,'z','ok','close',0],
  [10,'w','closed','use',9,2],
  [10,'v','closed','adjust','y',-12],
  [10,'u','ok','use',10,14],
  [10,'t','open','close',1],
  [20,'a','ok','use',20,15],
  [21,'b','ok','use',21,2],
  [30,'c','ok','close',2],
  [30,'d','closed','close',1],
  [30,'e','closed','close',2],
  [30,'f','closed','adjust','u',1],
  [30,'g','closed','use',20,4],
  [30,'h','missing','adjust','w',1],
  [30,'i','ok','use',30,10],
  [90,'r','-','use',60,33]
],{windows:[
  [0,true,11,0,0,2],[1,true,14,0,0,8],[2,true,17,0,0,29],[3,false,10,0,0,0]
]})

check(usage,plan,[
  [9,'a','ok','use',9,18],
  [15,'b','ok','use',11,10],
  [27,'c','ok','use',21,12],
  [35,'d','ok','use',32,20],
  [36,'e','ok','use',18,4],
  [37,'f','negative','adjust','e',-5],
  [38,'g','ok','adjust','a',-18],
  [38,'h','negative','adjust','a',-1],
  [39,'i','ok','adjust','a',3],
  [39,'j','ok','adjust','a',0],
  [39,'k','missing','adjust','g',1],
  [39,'a','-','use',33,99]
],{windows:[
  [0,false,3,0,7,0],[1,false,14,7,3,0],[2,false,12,3,1,0],[3,false,20,1,0,43]
]})

check(usage,plan,[
  [21,'u','ok','use',20,6],
  [35,'v','ok','use',31,21],
  [40,'w','ok','close',3],
  [73,'x','future','use',74,1]
],{windows:[
  [0,true,0,0,10,0],[1,true,0,10,10,0],[2,true,6,10,10,0],[3,true,21,10,0,2],
  [4,false,0,0,10,0],[5,false,0,10,10,0],[6,false,0,10,10,0],[7,false,0,10,10,0]
]})

check(usage,{period:1,base:0,first:0,low:0,high:3},[
  [0,'x','ok','use',0,2],
  [1,'y','ok','use',1,4],
  [2,'z','ok','adjust','x',-2],
  [2,'c','ok','close',1],
  [3,'d','open','close',4]
],{windows:[
  [0,true,0,0,0,0],[1,true,4,0,0,12],[2,false,0,0,0,0],[3,false,0,0,0,0]
]})

// Reopening z creates a second piece for p after its allocation to A.
check(ledger,{},[
  [1,'i','ok','bill','z',5,6],
  [2,'old','ok','pay',4],
  [3,'p','ok','pay',8],
  [4,'j','ok','bill','A',2,2],
  [5,'r','ok','refund','old',3],
  [6,'s','ok','refund','p',3]
],{invoices:[['A',0],['z',2]],payments:[
  ['old',0,[['z',1]]],['p',0,[['A',2],['z',3]]]
]})

check(ledger,{},[
  [1,'i','ok','bill','Z',5,6],
  [2,'old','ok','pay',4],
  [3,'p','ok','pay',8],
  [4,'j','ok','bill','a',2,2],
  [5,'r','ok','refund','old',3]
],{invoices:[['Z',0],['a',0]],payments:[
  ['old',0,[['Z',1]]],['p',1,[['Z',5],['a',2]]]
]})

check(schedule,rooms,[
  [1,'z','ok','book','A',8,13],
  [1,'a','waiting','book','A',5,9],
  [1,'b','waiting','book','A',5,12],
  [1,'c','waiting','book','A',5,10],
  [2,'d','ok','cancel','a'],
  [5,'e','ok','cancel','z'],
  [5,'f','started','move','b','B',6,7],
  [5,'g','ok','move','c','B',5,7],
  [5,'h','missing','cancel','g']
],{confirmed:[['b','A',5,12],['c','B',5,7]],waiting:[]})

check(schedule,rooms,[
  [0,'z','ok','book','A',6,10],
  [0,'y','waiting','book','A',4,12],
  [0,'x','ok','book','B',7,8],
  [1,'r','busy','move','z','B',6,10],
  [2,'s','busy','move','y','A',8,9],
  [2,'t','ok','book','A',3,6],
  [2,'u','waiting','book','A',9,10],
  [3,'v','past','move','y','B',2,8]
],{confirmed:[['z','A',6,10],['x','B',7,8],['t','A',3,6]],
  waiting:[['y','A',4,12],['u','A',9,10]]})

check(usage,{period:3,base:2,first:2,low:5,high:0},[
  [0,'z','ok','use',0,1],
  [3,'x','ok','use',3,5],
  [4,'y','ok','use',4,2],
  [5,'u','ok','adjust','x',-4],
  [6,'v','ok','adjust','x',1],
  [7,'w','ok','adjust','z',7],
  [8,'t','ok','use',7,2]
],{windows:[[0,false,8,0,0,10],[1,false,4,0,0,10],[2,false,2,0,0,0]]})
