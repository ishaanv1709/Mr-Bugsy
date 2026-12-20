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
  return copy(run(copy({...input,events:xs})))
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
 assert.deepStrictEqual(result,expect,name)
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
    delete prev[log];delete next[log]
    assert.deepStrictEqual(next,prev,name+' / rejected operation mutated state '+i)
   }
  }
 }
 return calls
}
const runners=[run0,run1,run2,run3]
const specs=[
 {
  "module": "ledger.mjs",
  "name": "prepayments and partial refunds",
  "input": {
   "events": [
    ["bad", 55, "pay", 70],
    ["z", 1, "pay", 7],
    ["B", 1, "pay", 15],
    ["bad", 1, "refund", "unknown", 4],
    ["l", 2, "bill", "a", 50, 10],
    ["e", 2, "bill", "a", 0, 10],
    ["m", 2, "bill", "Z", 0, 5],
    ["r", 3, "refund", "B", 4],
    ["s", 3, "refund", "B", 6],
    ["t", 3, "refund", "B", 6],
    ["u", 4, "refund", "B", 5],
    ["v", 4, "refund", "B", 1],
    ["w", 4, "refund", "l", 1]
   ]
  },
  "expect": {
   "log": [
    ["z", "ok"],
    ["B", "ok"],
    ["bad", "missing"],
    ["l", "ok"],
    ["e", "exists"],
    ["m", "ok"],
    ["r", "ok"],
    ["s", "ok"],
    ["t", "excess"],
    ["u", "ok"],
    ["v", "excess"],
    ["w", "missing"]
   ],
   "invoices": [
    ["Z", 5],
    ["a", 3]
   ],
   "payments": [
    [
     "z",
     0,
     [
      ["a", 7]
     ]
    ],
    [
     "B",
     0,
     []
    ]
   ]
  },
  "checkpoints": [
   [
    0,
    {
     "log": [],
     "payments": [],
     "invoices": []
    }
   ],
   [
    7,
    {
     "payments": [
      [
       "z",
       0,
       [
        ["a", 7]
       ]
      ],
      [
       "B",
       7,
       [
        ["Z", 5],
        ["a", 3]
       ]
      ]
     ]
    }
   ],
   [
    8,
    {
     "payments": [
      [
       "z",
       0,
       [
        ["a", 7]
       ]
      ],
      [
       "B",
       3,
       [
        ["Z", 5],
        ["a", 3]
       ]
      ]
     ]
    }
   ],
   [
    10,
    {
     "invoices": [
      ["Z", 3],
      ["a", 0]
     ],
     "payments": [
      [
       "z",
       0,
       [
        ["a", 7]
       ]
      ],
      [
       "B",
       0,
       [
        ["Z", 2],
        ["a", 3]
       ]
      ]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["exists", "missing", "excess"]
 },
 {
  "module": "ledger.mjs",
  "name": "priority, ties, cross-invoice unwinding and credit reapplication",
  "input": {
   "events": [
    ["p", 5, "pay", 16],
    ["m", 1, "bill", "B", 20, 6],
    ["b", 2, "bill", "a", 10, 5],
    ["d", 2, "bill", "Z", 10, 4],
    ["a", 2, "bill", "z", 0, 3],
    ["q", 6, "pay", 4],
    ["r", 7, "refund", "p", 10],
    ["n", 8, "bill", "A", 1, 2],
    ["c", 8, "pay", 5],
    ["f", 8, "refund", "q", 3]
   ]
  },
  "expect": {
   "log": [
    ["m", "ok"],
    ["b", "ok"],
    ["d", "ok"],
    ["a", "ok"],
    ["p", "ok"],
    ["q", "ok"],
    ["r", "ok"],
    ["n", "ok"],
    ["c", "ok"],
    ["f", "ok"]
   ],
   "invoices": [
    ["A", 0],
    ["B", 5],
    ["Z", 1],
    ["a", 2],
    ["z", 0]
   ],
   "payments": [
    [
     "p",
     0,
     [
      ["Z", 3],
      ["z", 3]
     ]
    ],
    [
     "q",
     0,
     [
      ["B", 1]
     ]
    ],
    [
     "c",
     0,
     [
      ["A", 2],
      ["a", 3]
     ]
    ]
   ]
  },
  "checkpoints": [
   [
    5,
    {
     "invoices": [
      ["B", 2],
      ["Z", 0],
      ["a", 0],
      ["z", 0]
     ],
     "payments": [
      [
       "p",
       0,
       [
        ["B", 4],
        ["Z", 4],
        ["a", 5],
        ["z", 3]
       ]
      ]
     ]
    }
   ],
   [
    6,
    {
     "payments": [
      [
       "p",
       0,
       [
        ["B", 4],
        ["Z", 4],
        ["a", 5],
        ["z", 3]
       ]
      ],
      [
       "q",
       2,
       [
        ["B", 2]
       ]
      ]
     ]
    }
   ],
   [
    7,
    {
     "invoices": [
      ["B", 4],
      ["Z", 0],
      ["a", 4],
      ["z", 0]
     ],
     "payments": [
      [
       "p",
       0,
       [
        ["Z", 3],
        ["z", 3]
       ]
      ],
      [
       "q",
       0,
       [
        ["B", 2],
        ["Z", 1],
        ["a", 1]
       ]
      ]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["exists", "missing", "excess"]
 },
 {
  "module": "ledger.mjs",
  "name": "piece chronology survives consolidation",
  "input": {
   "events": [
    ["i", 0, "bill", "A", 4, 8],
    ["p", 1, "pay", 5],
    ["q", 1, "pay", 10],
    ["j", 2, "bill", "B", 1, 2],
    ["k", 3, "refund", "p", 4],
    ["r", 4, "refund", "q", 6]
   ]
  },
  "expect": {
   "log": [
    ["i", "ok"],
    ["p", "ok"],
    ["q", "ok"],
    ["j", "ok"],
    ["k", "ok"],
    ["r", "ok"]
   ],
   "payments": [
    [
     "p",
     0,
     [
      ["A", 1]
     ]
    ],
    [
     "q",
     0,
     [
      ["A", 3],
      ["B", 1]
     ]
    ]
   ],
   "invoices": [
    ["A", 4],
    ["B", 1]
   ]
  },
  "checkpoints": [
   [
    5,
    {
     "payments": [
      [
       "p",
       0,
       [
        ["A", 1]
       ]
      ],
      [
       "q",
       1,
       [
        ["A", 7],
        ["B", 2]
       ]
      ]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["exists", "missing", "excess"]
 },
 {
  "module": "scheduling.mjs",
  "name": "promotion around blockers and touching intervals",
  "input": {
   "rooms": ["R", "r"],
   "events": [
    ["z", 1, "book", "R", 10, 30],
    ["a", 1, "book", "R", 30, 40],
    ["X", 2, "book", "R", 12, 32],
    ["y", 2, "book", "R", 10, 20],
    ["b", 2, "book", "R", 20, 30],
    ["f", 2, "book", "R", 15, 25],
    ["e", 3, "book", "r", 10, 30],
    ["bad", 3, "move", "z", "r", 8, 11],
    ["can", 4, "cancel", "z"],
    ["fail", 4, "move", "X", "R", 29, 32],
    ["m", 5, "move", "X", "r", 30, 35],
    ["m2", 5, "move", "b", "R", 21, 29],
    ["c", 6, "cancel", "f"],
    ["d", 6, "cancel", "f"],
    ["g", 6, "move", "z", "?", 0, 1]
   ]
  },
  "expect": {
   "log": [
    ["z", "ok"],
    ["a", "ok"],
    ["X", "waiting"],
    ["y", "waiting"],
    ["b", "waiting"],
    ["f", "waiting"],
    ["e", "ok"],
    ["bad", "busy"],
    ["can", "ok"],
    ["fail", "busy"],
    ["m", "ok"],
    ["m2", "ok"],
    ["c", "ok"],
    ["d", "missing"],
    ["g", "missing"]
   ],
   "confirmed": [
    ["a", "R", 30, 40],
    ["X", "r", 30, 35],
    ["y", "R", 10, 20],
    ["b", "R", 21, 29],
    ["e", "r", 10, 30]
   ],
   "waiting": []
  },
  "checkpoints": [
   [
    0,
    {
     "log": [],
     "confirmed": [],
     "waiting": []
    }
   ],
   [
    8,
    {
     "confirmed": [
      ["z", "R", 10, 30],
      ["a", "R", 30, 40],
      ["e", "r", 10, 30]
     ],
     "waiting": [
      ["X", "R", 12, 32],
      ["y", "R", 10, 20],
      ["b", "R", 20, 30],
      ["f", "R", 15, 25]
     ]
    }
   ],
   [
    10,
    {
     "confirmed": [
      ["a", "R", 30, 40],
      ["y", "R", 10, 20],
      ["b", "R", 20, 30],
      ["e", "r", 10, 30]
     ],
     "waiting": [
      ["X", "R", 12, 32],
      ["f", "R", 15, 25]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["room", "past", "missing", "started", "busy"]
 },
 {
  "module": "scheduling.mjs",
  "name": "clock boundaries and failure precedence",
  "input": {
   "rooms": ["R", "r"],
   "events": [
    ["rej", 99, "book", "r", 100, 110],
    ["A", 1, "book", "R", 5, 10],
    ["B", 1, "book", "R", 5, 9],
    ["C", 1, "book", "R", 6, 11],
    ["D", 1, "book", "R", 7, 12],
    ["E", 1, "book", "r", 13, 20],
    ["rej", 5, "book", "P", 0, 3],
    ["p", 5, "book", "R", 4, 10],
    ["s", 5, "cancel", "A"],
    ["m", 5, "move", "A", "?", 1, 2],
    ["n", 5, "cancel", "B"],
    ["r", 5, "move", "E", "?", 1, 2],
    ["q", 5, "move", "E", "R", 1, 9],
    ["f", 5, "book", "r", 5, 9],
    ["k", 6, "move", "C", "r", 9, 13],
    ["h", 8, "cancel", "D"],
    ["i", 10, "cancel", "A"],
    ["j", 10, "move", "f", "R", 11, 15]
   ]
  },
  "expect": {
   "log": [
    ["A", "ok"],
    ["B", "waiting"],
    ["C", "waiting"],
    ["D", "waiting"],
    ["E", "ok"],
    ["rej", "room"],
    ["p", "past"],
    ["s", "started"],
    ["m", "started"],
    ["n", "ok"],
    ["r", "room"],
    ["q", "past"],
    ["f", "ok"],
    ["k", "ok"],
    ["h", "missing"],
    ["i", "missing"],
    ["j", "missing"]
   ],
   "confirmed": [
    ["C", "r", 9, 13],
    ["E", "r", 13, 20]
   ],
   "waiting": []
  },
  "checkpoints": [
   [
    14,
    {
     "waiting": [
      ["C", "R", 6, 11],
      ["D", "R", 7, 12]
     ]
    }
   ],
   [
    16,
    {
     "confirmed": [
      ["A", "R", 5, 10],
      ["C", "r", 9, 13],
      ["E", "r", 13, 20],
      ["f", "r", 5, 9]
     ],
     "waiting": []
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["room", "past", "missing", "started", "busy"]
 },
 {
  "module": "scheduling.mjs",
  "name": "immediate move promotions and priority",
  "input": {
   "rooms": ["R", "r"],
   "events": [
    ["m", 4, "move", "host", "r", 10, 20],
    ["host", 1, "book", "R", 10, 20],
    ["z", 2, "book", "R", 8, 15],
    ["a", 2, "book", "R", 9, 13],
    ["c", 2, "book", "R", 15, 18],
    ["k", 5, "cancel", "z"]
   ]
  },
  "expect": {
   "log": [
    ["host", "ok"],
    ["z", "waiting"],
    ["a", "waiting"],
    ["c", "waiting"],
    ["m", "ok"],
    ["k", "ok"]
   ],
   "confirmed": [
    ["host", "r", 10, 20],
    ["a", "R", 9, 13],
    ["c", "R", 15, 18]
   ],
   "waiting": []
  },
  "checkpoints": [
   [
    5,
    {
     "confirmed": [
      ["host", "r", 10, 20],
      ["z", "R", 8, 15],
      ["c", "R", 15, 18]
     ],
     "waiting": [
      ["a", "R", 9, 13]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["room", "past", "missing", "started", "busy"]
 },
 {
  "module": "inventory.mjs",
  "name": "all-or-none and mixed warehouses",
  "input": {
   "stock": [
    ["W", "a", 5],
    ["V", "a", 4],
    ["W", "Z", 0],
    ["W", "B", 3]
   ],
   "events": [
    ["bad", 9, "receive", "W", "a", 8],
    [
     "bad",
     1,
     "order",
     "W",
     [
      ["a", 2],
      ["Z", 2],
      ["x", 1]
     ]
    ],
    ["bad2", 1, "receive", "V", "Z", 1],
    [
     "bad3",
     1,
     "order",
     "V",
     [
      ["a", 1],
      ["Z", 2]
     ]
    ],
    [
     "z",
     2,
     "order",
     "W",
     [
      ["a", 3],
      ["B", 2],
      ["a", 3]
     ]
    ],
    [
     "y",
     2,
     "order",
     "W",
     [
      ["B", 1],
      ["Z", 2]
     ]
    ],
    [
     "A",
     2,
     "order",
     "W",
     [
      ["a", 2],
      ["B", 1],
      ["a", 1]
     ]
    ],
    [
     "v",
     3,
     "order",
     "V",
     [
      ["a", 3]
     ]
    ],
    ["s", 4, "ship", "z", "absent", 1],
    ["f", 4, "ship", "A", "Z", 1],
    ["m", 4, "ship", "bad", "a", 1],
    ["c", 4, "cancel", "z"],
    ["d", 4, "cancel", "z"],
    ["r", 5, "receive", "W", "Z", 3],
    ["i", 5, "ship", "A", "a", 2],
    ["j", 5, "ship", "A", "a", 2],
    ["k", 6, "ship", "A", "B", 1],
    ["l", 6, "ship", "v", "a", 3],
    ["h", 6, "cancel", "v"],
    ["g", 6, "ship", "v", "a", 1]
   ]
  },
  "expect": {
   "log": [
    ["bad", "unsupported"],
    ["bad2", "unsupported"],
    ["bad3", "unsupported"],
    ["z", "queued"],
    ["y", "queued"],
    ["A", "ok"],
    ["v", "ok"],
    ["s", "queued"],
    ["f", "excess"],
    ["m", "missing"],
    ["c", "ok"],
    ["d", "missing"],
    ["r", "ok"],
    ["i", "ok"],
    ["j", "excess"],
    ["k", "ok"],
    ["l", "ok"],
    ["h", "missing"],
    ["g", "missing"]
   ],
   "free": [
    ["W", "a", 2],
    ["V", "a", 1],
    ["W", "Z", 1],
    ["W", "B", 1]
   ],
   "orders": [
    [
     "y",
     "W",
     "held",
     [
      ["B", 1],
      ["Z", 2]
     ]
    ],
    [
     "A",
     "W",
     "held",
     [
      ["a", 1]
     ]
    ]
   ]
  },
  "checkpoints": [
   [
    0,
    {
     "free": [
      ["W", "a", 5],
      ["V", "a", 4],
      ["W", "Z", 0],
      ["W", "B", 3]
     ],
     "orders": [],
     "log": []
    }
   ],
   [
    6,
    {
     "free": [
      ["W", "a", 5],
      ["V", "a", 4],
      ["W", "Z", 0],
      ["W", "B", 3]
     ],
     "orders": [
      [
       "z",
       "W",
       "queued",
       [
        ["B", 2],
        ["a", 6]
       ]
      ],
      [
       "y",
       "W",
       "queued",
       [
        ["B", 1],
        ["Z", 2]
       ]
      ]
     ]
    }
   ],
   [
    12,
    {
     "free": [
      ["W", "a", 2],
      ["V", "a", 1],
      ["W", "Z", 0],
      ["W", "B", 2]
     ],
     "orders": [
      [
       "y",
       "W",
       "queued",
       [
        ["B", 1],
        ["Z", 2]
       ]
      ],
      [
       "A",
       "W",
       "held",
       [
        ["B", 1],
        ["a", 3]
       ]
      ],
      [
       "v",
       "V",
       "held",
       [
        ["a", 3]
       ]
      ]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["unsupported", "missing", "excess"]
 },
 {
  "module": "inventory.mjs",
  "name": "queue skip and priority on cancel",
  "input": {
   "stock": [
    ["w", "x", 7],
    ["w", "y", 1]
   ],
   "events": [
    [
     "h",
     0,
     "order",
     "w",
     [
      ["x", 7],
      ["y", 1]
     ]
    ],
    ["part", 1, "ship", "h", "x", 2],
    [
     "q",
     2,
     "order",
     "w",
     [
      ["x", 6]
     ]
    ],
    [
     "z",
     2,
     "order",
     "w",
     [
      ["x", 3]
     ]
    ],
    [
     "a",
     3,
     "order",
     "w",
     [
      ["x", 3]
     ]
    ],
    [
     "m",
     3,
     "order",
     "w",
     [
      ["x", 2]
     ]
    ],
    ["c", 4, "cancel", "h"],
    ["s", 4, "ship", "z", "x", 1],
    ["f", 4, "ship", "a", "x", 1]
   ]
  },
  "expect": {
   "log": [
    ["h", "ok"],
    ["part", "ok"],
    ["q", "queued"],
    ["z", "queued"],
    ["a", "queued"],
    ["m", "queued"],
    ["c", "ok"],
    ["s", "ok"],
    ["f", "queued"]
   ],
   "free": [
    ["w", "x", 0],
    ["w", "y", 1]
   ],
   "orders": [
    [
     "q",
     "w",
     "queued",
     [
      ["x", 6]
     ]
    ],
    [
     "z",
     "w",
     "held",
     [
      ["x", 2]
     ]
    ],
    [
     "a",
     "w",
     "queued",
     [
      ["x", 3]
     ]
    ],
    [
     "m",
     "w",
     "held",
     [
      ["x", 2]
     ]
    ]
   ]
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["unsupported", "missing", "excess"]
 },
 {
  "module": "inventory.mjs",
  "name": "queue skip and priority on receive",
  "input": {
   "stock": [
    ["w", "x", 0],
    ["w", "y", 1]
   ],
   "events": [
    [
     "q",
     2,
     "order",
     "w",
     [
      ["x", 6]
     ]
    ],
    [
     "z",
     2,
     "order",
     "w",
     [
      ["x", 3]
     ]
    ],
    [
     "a",
     3,
     "order",
     "w",
     [
      ["x", 3]
     ]
    ],
    [
     "m",
     3,
     "order",
     "w",
     [
      ["x", 2]
     ]
    ],
    ["r", 4, "receive", "w", "x", 5],
    ["s", 4, "ship", "z", "x", 1],
    ["f", 4, "ship", "a", "x", 1]
   ]
  },
  "expect": {
   "log": [
    ["q", "queued"],
    ["z", "queued"],
    ["a", "queued"],
    ["m", "queued"],
    ["r", "ok"],
    ["s", "ok"],
    ["f", "queued"]
   ],
   "free": [
    ["w", "x", 0],
    ["w", "y", 1]
   ],
   "orders": [
    [
     "q",
     "w",
     "queued",
     [
      ["x", 6]
     ]
    ],
    [
     "z",
     "w",
     "held",
     [
      ["x", 2]
     ]
    ],
    [
     "a",
     "w",
     "queued",
     [
      ["x", 3]
     ]
    ],
    [
     "m",
     "w",
     "held",
     [
      ["x", 2]
     ]
    ]
   ]
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["unsupported", "missing", "excess"]
 },
 {
  "module": "usage.mjs",
  "name": "corrections propagate through downstream charges",
  "input": {
   "period": 10,
   "base": 5,
   "first": 3,
   "low": 2,
   "high": 7,
   "events": [
    ["u", 9, "use", 9, 3],
    ["v", 10, "use", 10, 6],
    ["w", 20, "use", 20, 11],
    ["x", 31, "use", 30, 8],
    ["r", 32, "adjust", "u", -3],
    ["n", 32, "adjust", "u", -1],
    ["p", 33, "adjust", "u", 1],
    ["b", 34, "use", 21, 2],
    ["z", 35, "adjust", "w", -2],
    ["k", 35, "adjust", "b", -3]
   ]
  },
  "expect": {
   "log": [
    ["u", "ok"],
    ["v", "ok"],
    ["w", "ok"],
    ["x", "ok"],
    ["r", "ok"],
    ["n", "negative"],
    ["p", "ok"],
    ["b", "ok"],
    ["z", "ok"],
    ["k", "negative"]
   ],
   "windows": [
    [0, false, 1, 0, 4, 0],
    [1, false, 6, 4, 3, 0],
    [2, false, 11, 3, 0, 6],
    [3, false, 8, 0, 0, 6]
   ]
  },
  "checkpoints": [
   [
    0,
    {
     "log": [],
     "windows": []
    }
   ],
   [
    4,
    {
     "windows": [
      [0, false, 3, 0, 2, 0],
      [1, false, 6, 2, 1, 0],
      [2, false, 11, 1, 0, 20],
      [3, false, 8, 0, 0, 6]
     ]
    }
   ],
   [
    6,
    {
     "windows": [
      [0, false, 0, 0, 5, 0],
      [1, false, 6, 5, 4, 0],
      [2, false, 11, 4, 0, 4],
      [3, false, 8, 0, 0, 6]
     ]
    }
   ],
   [
    8,
    {
     "windows": [
      [0, false, 1, 0, 4, 0],
      [1, false, 6, 4, 3, 0],
      [2, false, 13, 3, 0, 20],
      [3, false, 8, 0, 0, 6]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["future", "closed", "negative", "missing", "open"]
 },
 {
  "module": "usage.mjs",
  "name": "closing boundaries, delayed usage, gaps and rejected events",
  "input": {
   "period": 10,
   "base": 5,
   "first": 3,
   "low": 2,
   "high": 7,
   "events": [
    ["bad", 170, "use", 120, 1],
    ["bad", 0, "use", 1, 7],
    ["a", 1, "adjust", "bad", 7],
    ["e", 9, "close", 0],
    ["c", 10, "close", 0],
    ["f", 10, "use", 9, 3],
    ["l", 39, "use", 10, 2],
    ["m", 39, "use", 29, 14],
    ["h", 39, "close", 3],
    ["i", 39, "close", 2],
    ["d", 39, "close", 1],
    ["k", 39, "close", 2],
    ["r", 39, "adjust", "l", -3],
    ["t", 39, "adjust", "m", 3],
    ["v", 39, "use", 20, 3],
    ["o", 39, "adjust", "v", 1],
    ["n", 60, "use", 39, 4],
    ["w", 60, "use", 60, 12],
    ["x", 70, "use", 71, 10]
   ]
  },
  "expect": {
   "log": [
    ["bad", "future"],
    ["a", "missing"],
    ["e", "open"],
    ["c", "ok"],
    ["f", "closed"],
    ["l", "ok"],
    ["m", "ok"],
    ["h", "open"],
    ["i", "ok"],
    ["d", "closed"],
    ["k", "closed"],
    ["r", "closed"],
    ["t", "closed"],
    ["v", "closed"],
    ["o", "missing"],
    ["n", "ok"],
    ["w", "ok"],
    ["x", "future"]
   ],
   "windows": [
    [0, true, 0, 0, 5, 0],
    [1, true, 2, 5, 5, 0],
    [2, true, 14, 5, 0, 13],
    [3, false, 4, 0, 1, 0],
    [4, false, 0, 1, 5, 0],
    [5, false, 0, 5, 5, 0],
    [6, false, 12, 5, 0, 4],
    [7, false, 0, 0, 5, 0]
   ]
  },
  "checkpoints": [
   [
    5,
    {
     "windows": [
      [0, true, 0, 0, 5, 0],
      [1, false, 0, 5, 5, 0]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["future", "closed", "negative", "missing", "open"]
 },
 {
  "module": "usage.mjs",
  "name": "zero allowances and zero rate",
  "input": {
   "period": 1,
   "base": 0,
   "first": 0,
   "low": 0,
   "high": 4,
   "events": [
    ["x", 2, "use", 0, 7],
    ["A", 1, "use", 1, 4],
    ["a", 1, "adjust", "A", 0],
    ["c", 2, "close", 1]
   ]
  },
  "expect": {
   "log": [
    ["A", "ok"],
    ["a", "ok"],
    ["x", "ok"],
    ["c", "ok"]
   ],
   "windows": [
    [0, true, 7, 0, 0, 28],
    [1, true, 4, 0, 0, 16],
    [2, false, 0, 0, 0, 0]
   ]
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["future", "closed", "negative", "missing", "open"]
 },
 {
  "module": "ledger.mjs",
  "name": "partial tie and interleaved prepayment reallocation",
  "input": {
   "events": [
    ["z", 0, "bill", "z", 11, 6],
    ["b", 0, "bill", "a", 10, 6],
    ["a", 0, "bill", "Z", 10, 3],
    ["a2", 0, "bill", "A", 30, 2],
    ["p", 1, "pay", 5],
    ["q", 2, "pay", 14],
    ["Q", 2, "pay", 9],
    ["r", 3, "refund", "p", 4],
    ["R", 4, "refund", "Q", 3],
    ["n", 6, "bill", "b", 0, 2]
   ]
  },
  "expect": {
   "log": [
    ["z", "ok"],
    ["b", "ok"],
    ["a", "ok"],
    ["a2", "ok"],
    ["p", "ok"],
    ["q", "ok"],
    ["Q", "ok"],
    ["r", "ok"],
    ["R", "ok"],
    ["n", "ok"]
   ],
   "invoices": [
    ["A", 0],
    ["Z", 0],
    ["a", 0],
    ["b", 0],
    ["z", 0]
   ],
   "payments": [
    [
     "p",
     0,
     [
      ["Z", 1]
     ]
    ],
    [
     "q",
     0,
     [
      ["A", 2],
      ["Z", 2],
      ["a", 4],
      ["z", 6]
     ]
    ],
    [
     "Q",
     2,
     [
      ["a", 2],
      ["b", 2]
     ]
    ]
   ]
  },
  "checkpoints": [
   [
    5,
    {
     "invoices": [
      ["A", 2],
      ["Z", 0],
      ["a", 4],
      ["z", 6]
     ],
     "payments": [
      [
       "p",
       0,
       [
        ["Z", 3],
        ["a", 2]
       ]
      ]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["exists", "missing", "excess"]
 },
 {
  "module": "scheduling.mjs",
  "name": "waiting moves preserve identity and failed moves preserve priority",
  "input": {
   "rooms": ["A", "B"],
   "events": [
    ["z", 1, "book", "A", 9, 14],
    ["q", 2, "book", "A", 8, 11],
    ["a", 3, "book", "A", 8, 13],
    ["h", 4, "book", "B", 7, 9],
    ["f", 5, "move", "q", "B", 8, 10],
    ["u", 5, "move", "q", "C", 6, 7],
    ["x", 5, "move", "q", "B", 4, 6],
    ["p", 8, "cancel", "z"],
    ["s", 8, "cancel", "q"],
    ["k", 8, "move", "a", "B", 9, 12]
   ]
  },
  "expect": {
   "log": [
    ["z", "ok"],
    ["q", "waiting"],
    ["a", "waiting"],
    ["h", "ok"],
    ["f", "busy"],
    ["u", "room"],
    ["x", "past"],
    ["p", "ok"],
    ["s", "started"],
    ["k", "ok"]
   ],
   "confirmed": [
    ["q", "A", 8, 11],
    ["a", "B", 9, 12],
    ["h", "B", 7, 9]
   ],
   "waiting": []
  },
  "checkpoints": [
   [
    7,
    {
     "waiting": [
      ["q", "A", 8, 11],
      ["a", "A", 8, 13]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["room", "past", "missing", "started", "busy"]
 },
 {
  "module": "scheduling.mjs",
  "name": "expiration and self move at current time",
  "input": {
   "rooms": ["A"],
   "events": [
    ["i", 1, "book", "A", 5, 10],
    ["j", 1, "book", "A", 4, 7],
    ["k", 1, "book", "A", 6, 9],
    ["m", 5, "book", "A", 11, 20],
    ["r", 5, "cancel", "j"],
    ["z", 10, "move", "m", "A", 10, 14]
   ]
  },
  "expect": {
   "log": [
    ["i", "ok"],
    ["j", "waiting"],
    ["k", "waiting"],
    ["m", "ok"],
    ["r", "missing"],
    ["z", "ok"]
   ],
   "confirmed": [
    ["m", "A", 10, 14]
   ],
   "waiting": []
  },
  "checkpoints": [
   [
    4,
    {
     "waiting": [
      ["k", "A", 6, 9]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["room", "past", "missing", "started", "busy"]
 },
 {
  "module": "inventory.mjs",
  "name": "bypass queued requests, then promote with repeated sku",
  "input": {
   "stock": [
    ["w", "s", 3],
    ["w", "S", 3]
   ],
   "events": [
    [
     "x",
     1,
     "order",
     "w",
     [
      ["s", 2],
      ["S", 2],
      ["s", 2]
     ]
    ],
    [
     "y",
     2,
     "order",
     "w",
     [
      ["s", 1],
      ["s", 2]
     ]
    ],
    ["z", 2, "receive", "w", "s", 1],
    ["k", 3, "cancel", "y"],
    ["j", 4, "ship", "x", "s", 2],
    ["p", 4, "cancel", "x"],
    ["d", 5, "ship", "x", "s", 1]
   ]
  },
  "expect": {
   "log": [
    ["x", "queued"],
    ["y", "ok"],
    ["z", "ok"],
    ["k", "ok"],
    ["j", "ok"],
    ["p", "ok"],
    ["d", "missing"]
   ],
   "orders": [],
   "free": [
    ["w", "s", 2],
    ["w", "S", 3]
   ]
  },
  "checkpoints": [
   [
    3,
    {
     "orders": [
      [
       "x",
       "w",
       "queued",
       [
        ["S", 2],
        ["s", 4]
       ]
      ],
      [
       "y",
       "w",
       "held",
       [
        ["s", 3]
       ]
      ]
     ],
     "free": [
      ["w", "s", 1],
      ["w", "S", 3]
     ]
    }
   ],
   [
    4,
    {
     "orders": [
      [
       "x",
       "w",
       "held",
       [
        ["S", 2],
        ["s", 4]
       ]
      ]
     ],
     "free": [
      ["w", "s", 0],
      ["w", "S", 1]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["unsupported", "missing", "excess"]
 },
 {
  "module": "usage.mjs",
  "name": "carry rollover after adjustment to zero and explicit close",
  "input": {
   "period": 4,
   "base": 7,
   "first": 3,
   "low": 5,
   "high": 0,
   "events": [
    ["old", 0, "use", 0, 7],
    ["b", 4, "use", 4, 8],
    ["c", 8, "use", 8, 16],
    ["delta", 12, "adjust", "old", -7],
    ["e", 12, "close", 2],
    ["n", 13, "adjust", "old", 1]
   ]
  },
  "expect": {
   "log": [
    ["old", "ok"],
    ["b", "ok"],
    ["c", "ok"],
    ["delta", "ok"],
    ["e", "ok"],
    ["n", "closed"]
   ],
   "windows": [
    [0, true, 0, 0, 7, 0],
    [1, true, 8, 7, 6, 0],
    [2, true, 16, 6, 0, 15],
    [3, false, 0, 0, 7, 0]
   ]
  },
  "checkpoints": [
   [
    3,
    {
     "windows": [
      [0, false, 7, 0, 0, 0],
      [1, false, 8, 0, 0, 5],
      [2, false, 16, 0, 0, 15]
     ]
    }
   ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["future", "closed", "negative", "missing", "open"]
 }
]
const modules=["ledger.mjs","scheduling.mjs","inventory.mjs","usage.mjs"]
let calls=0
for(const s of specs)calls+=exercise(runners[modules.indexOf(s.module)],s,assert)
console.log(specs.length+' traces passed, '+calls+' handler executions')
