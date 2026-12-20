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
 if(expect!==undefined)assert.deepStrictEqual(result,expect,name)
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
    const {[log]:oldLog,...before}=prev, {[log]:newLog,...after}=next
    assert.deepStrictEqual(after,before,name+' / rejected operation mutated state '+i)
   }
  }
 }
 return calls
}
const runners=[run0,run1,run2,run3]
const specs=[
{
  "name": "ledger empty",
  "module": "ledger.mjs",
  "input": {
    "events": []
  },
  "expect": {
    "invoices": [],
    "payments": [],
    "log": []
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic"],
  "rejections": []
},
{
  "name": "scheduling empty",
  "module": "scheduling.mjs",
  "input": {
    "rooms": [],
    "events": []
  },
  "expect": {
    "confirmed": [],
    "waiting": [],
    "log": []
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic"],
  "rejections": []
},
{
  "name": "inventory empty",
  "module": "inventory.mjs",
  "input": {
    "stock": [
      ["z", "S", 0]
    ],
    "events": []
  },
  "expect": {
    "free": [
      ["z", "S", 0]
    ],
    "orders": [],
    "log": []
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic"],
  "rejections": []
},
{
  "name": "usage empty",
  "module": "usage.mjs",
  "input": {
    "period": 1,
    "base": 1,
    "first": 0,
    "low": 1,
    "high": 3,
    "events": []
  },
  "expect": {
    "windows": [],
    "log": []
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic"],
  "rejections": []
},
{
  "name": "due ties, spillover, refunds and retained identities",
  "module": "ledger.mjs",
  "input": {
    "events": [
      ["err", 100, "refund", "none", 1],
      ["z", 1, "bill", "a", 8, 5],
      ["Y", 1, "bill", "Z", 8, 4],
      ["J", 2, "bill", "m", 3, 6],
      ["P", 2, "pay", 12],
      ["A", 3, "pay", 9],
      ["err", 3, "refund", "z", 1],
      ["dup", 3, "bill", "Z", 0, 9],
      ["r", 4, "refund", "P", 7],
      ["f", 4, "refund", "P", 6],
      ["early", 5, "bill", "B", 0, 8],
      ["g", 5, "refund", "P", 5],
      ["g2", 5, "refund", "P", 1]
    ]
  },
  "expect": {
    "invoices": [
      ["B", 8],
      ["Z", 0],
      ["a", 1],
      ["m", 5]
    ],
    "payments": [
      [
        "P",
        0,
        []
      ],
      [
        "A",
        0,
        [
          ["Z", 4],
          ["a", 4],
          ["m", 1]
        ]
      ]
    ],
    "log": [
      ["z", "ok"],
      ["Y", "ok"],
      ["J", "ok"],
      ["P", "ok"],
      ["A", "ok"],
      ["err", "missing"],
      ["dup", "exists"],
      ["r", "ok"],
      ["f", "excess"],
      ["early", "ok"],
      ["g", "ok"],
      ["g2", "excess"]
    ]
  },
  "checkpoints": [
    [
      5,
      {
        "invoices": [
          ["Z", 0],
          ["a", 3],
          ["m", 0]
        ],
        "payments": [
          [
            "P",
            0,
            [
              ["Z", 4],
              ["a", 2],
              ["m", 6]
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
            "P",
            0,
            [
              ["Z", 4],
              ["a", 2],
              ["m", 6]
            ]
          ],
          [
            "A",
            6,
            [
              ["a", 3]
            ]
          ]
        ]
      }
    ],
    [
      9,
      {
        "invoices": [
          ["Z", 0],
          ["a", 1],
          ["m", 0]
        ],
        "payments": [
          [
            "P",
            0,
            [
              ["m", 5]
            ]
          ],
          [
            "A",
            0,
            [
              ["Z", 4],
              ["a", 4],
              ["m", 1]
            ]
          ]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["missing", "exists", "excess"]
},
{
  "name": "unwind a recurring pair by piece after using credit",
  "module": "ledger.mjs",
  "input": {
    "events": [
      ["z", 0, "pay", 3],
      ["A", 0, "pay", 20],
      ["b", 1, "bill", "X", 100, 7],
      ["j", 1, "bill", "a", 0, 5],
      ["l", 2, "bill", "B", 0, 3],
      ["u", 3, "refund", "A", 2],
      ["v", 3, "refund", "z", 3],
      ["w", 4, "refund", "A", 7],
      ["q", 4, "refund", "A", 12],
      ["d", 4, "bill", "X", 0, 1]
    ]
  },
  "expect": {
    "invoices": [
      ["B", 1],
      ["X", 3],
      ["a", 0]
    ],
    "payments": [
      [
        "z",
        0,
        []
      ],
      [
        "A",
        0,
        [
          ["B", 2],
          ["X", 4],
          ["a", 5]
        ]
      ]
    ],
    "log": [
      ["z", "ok"],
      ["A", "ok"],
      ["b", "ok"],
      ["j", "ok"],
      ["l", "ok"],
      ["u", "ok"],
      ["v", "ok"],
      ["w", "ok"],
      ["q", "excess"],
      ["d", "exists"]
    ]
  },
  "checkpoints": [
    [
      3,
      {
        "payments": [
          [
            "z",
            0,
            [
              ["X", 3]
            ]
          ],
          [
            "A",
            16,
            [
              ["X", 4]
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
            "z",
            0,
            [
              ["X", 3]
            ]
          ],
          [
            "A",
            6,
            [
              ["B", 3],
              ["X", 4],
              ["a", 5]
            ]
          ]
        ]
      }
    ],
    [
      7,
      {
        "payments": [
          [
            "z",
            0,
            []
          ],
          [
            "A",
            3,
            [
              ["B", 3],
              ["X", 7],
              ["a", 5]
            ]
          ]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["excess", "exists"]
},
{
  "name": "chronological winner, rejected retry and unused credit",
  "module": "ledger.mjs",
  "input": {
    "events": [
      ["X", 9, "pay", 10],
      ["x", 1, "refund", "X", 1],
      ["X", 2, "pay", 7],
      ["x", 3, "pay", 9],
      ["T", 4, "refund", "X", 8],
      ["U", 4, "refund", "X", 3],
      ["V", 4, "refund", "X", 5]
    ]
  },
  "expect": {
    "invoices": [],
    "payments": [
      [
        "X",
        4,
        []
      ]
    ],
    "log": [
      ["x", "missing"],
      ["X", "ok"],
      ["T", "excess"],
      ["U", "ok"],
      ["V", "excess"]
    ]
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["missing", "excess"]
},
{
  "name": "self moves and multiple promotions past blocked requests",
  "module": "scheduling.mjs",
  "input": {
    "rooms": ["r", "R"],
    "events": [
      ["z", 0, "book", "r", 10, 30],
      ["a", 0, "book", "r", 30, 40],
      ["b", 0, "book", "r", 20, 35],
      ["Y", 0, "book", "r", 10, 20],
      ["C", 0, "book", "r", 20, 30],
      ["D", 0, "book", "r", 11, 13],
      ["Z", 0, "book", "R", 10, 30],
      ["M", 1, "move", "z", "r", 12, 29],
      ["F", 1, "move", "z", "R", 9, 11],
      ["n", 1, "move", "b", "r", 30, 31],
      ["P", 2, "cancel", "z"],
      ["Q", 2, "move", "D", "R", 30, 50],
      ["S", 2, "cancel", "z"]
    ]
  },
  "expect": {
    "confirmed": [
      ["a", "r", 30, 40],
      ["Y", "r", 10, 20],
      ["C", "r", 20, 30],
      ["D", "R", 30, 50],
      ["Z", "R", 10, 30]
    ],
    "waiting": [
      ["b", "r", 20, 35]
    ],
    "log": [
      ["z", "ok"],
      ["a", "ok"],
      ["b", "waiting"],
      ["Y", "waiting"],
      ["C", "waiting"],
      ["D", "waiting"],
      ["Z", "ok"],
      ["M", "ok"],
      ["F", "busy"],
      ["n", "busy"],
      ["P", "ok"],
      ["Q", "ok"],
      ["S", "missing"]
    ]
  },
  "checkpoints": [
    [
      10,
      {
        "confirmed": [
          ["z", "r", 12, 29],
          ["a", "r", 30, 40],
          ["Z", "R", 10, 30]
        ],
        "waiting": [
          ["b", "r", 20, 35],
          ["Y", "r", 10, 20],
          ["C", "r", 20, 30],
          ["D", "r", 11, 13]
        ]
      }
    ],
    [
      11,
      {
        "waiting": [
          ["b", "r", 20, 35],
          ["D", "r", 11, 13]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["busy", "missing"]
},
{
  "name": "start and end boundary, error priority and ignored clock",
  "module": "scheduling.mjs",
  "input": {
    "rooms": ["x", "y"],
    "events": [
      ["bad", 90, "book", "x", 100, 120],
      ["A", 2, "book", "x", 2, 9],
      ["B", 2, "book", "x", 2, 7],
      ["C", 2, "book", "x", 2, 6],
      ["D", 2, "book", "x", 2, 8],
      ["bad", 2, "book", "Y", 1, 2],
      ["p", 2, "book", "y", 1, 4],
      ["s", 2, "move", "A", "?", 1, 2],
      ["c", 2, "cancel", "A"],
      ["n", 2, "move", "bad", "?", 1, 4],
      ["o", 2, "move", "B", "?", 1, 4],
      ["p2", 2, "move", "B", "x", 1, 4],
      ["b", 2, "cancel", "B"],
      ["d", 2, "move", "D", "y", 2, 5],
      ["e", 3, "cancel", "C"],
      ["f", 5, "move", "D", "x", 7, 9],
      ["g", 8, "cancel", "A"],
      ["h", 9, "cancel", "A"],
      ["j", 9, "book", "x", 9, 11]
    ]
  },
  "expect": {
    "confirmed": [
      ["j", "x", 9, 11]
    ],
    "waiting": [],
    "log": [
      ["A", "ok"],
      ["B", "waiting"],
      ["C", "waiting"],
      ["D", "waiting"],
      ["bad", "room"],
      ["p", "past"],
      ["s", "started"],
      ["c", "started"],
      ["n", "missing"],
      ["o", "room"],
      ["p2", "past"],
      ["b", "ok"],
      ["d", "ok"],
      ["e", "missing"],
      ["f", "missing"],
      ["g", "started"],
      ["h", "missing"],
      ["j", "ok"]
    ]
  },
  "checkpoints": [
    [
      14,
      {
        "confirmed": [
          ["A", "x", 2, 9],
          ["D", "y", 2, 5]
        ],
        "waiting": [
          ["C", "x", 2, 6]
        ]
      }
    ],
    [
      15,
      {
        "waiting": []
      }
    ],
    [
      16,
      {
        "confirmed": [
          ["A", "x", 2, 9]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["room", "past", "started", "missing"]
},
{
  "name": "promote in old room at exact waiting start with FIFO ties",
  "module": "scheduling.mjs",
  "input": {
    "rooms": ["r", "s"],
    "events": [
      ["q", 1, "book", "r", 12, 20],
      ["z", 1, "book", "r", 10, 14],
      ["A", 1, "book", "r", 10, 15],
      ["Y", 1, "book", "r", 10, 16],
      ["a", 1, "book", "r", 20, 25],
      ["move", 10, "move", "q", "s", 11, 15],
      ["c", 10, "cancel", "z"],
      ["t", 10, "book", "r", 14, 20]
    ]
  },
  "expect": {
    "confirmed": [
      ["q", "s", 11, 15],
      ["z", "r", 10, 14],
      ["a", "r", 20, 25],
      ["t", "r", 14, 20]
    ],
    "waiting": [
      ["A", "r", 10, 15],
      ["Y", "r", 10, 16]
    ],
    "log": [
      ["q", "ok"],
      ["z", "waiting"],
      ["A", "waiting"],
      ["Y", "waiting"],
      ["a", "ok"],
      ["move", "ok"],
      ["c", "started"],
      ["t", "ok"]
    ]
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["started"]
},
{
  "name": "all or nothing reservations, partial shipment, cancellation and bypass",
  "module": "inventory.mjs",
  "input": {
    "stock": [
      ["w", "x", 5],
      ["W", "x", 2],
      ["w", "Z", 3],
      ["w", "a", 0]
    ],
    "events": [
      ["bad", 20, "receive", "w", "x", 15],
      [
        "bad",
        0,
        "order",
        "w",
        [
          ["x", 1],
          ["a", 2],
          ["?", 3]
        ]
      ],
      ["no", 0, "receive", "W", "Z", 1],
      [
        "z",
        0,
        "order",
        "w",
        [
          ["Z", 3],
          ["x", 3],
          ["x", 3]
        ]
      ],
      [
        "A",
        0,
        "order",
        "w",
        [
          ["x", 3],
          ["Z", 1],
          ["x", 2]
        ]
      ],
      [
        "Q",
        0,
        "order",
        "w",
        [
          ["x", 2]
        ]
      ],
      [
        "P",
        0,
        "order",
        "w",
        [
          ["x", 1]
        ]
      ],
      [
        "B",
        1,
        "order",
        "W",
        [
          ["x", 2]
        ]
      ],
      ["s", 1, "ship", "z", "k", 9],
      ["ss", 1, "ship", "A", "k", 1],
      ["sh", 1, "ship", "A", "x", 2],
      ["e", 1, "ship", "A", "x", 4],
      ["d", 2, "cancel", "A"],
      ["d2", 2, "cancel", "A"],
      ["f", 3, "ship", "Q", "x", 2],
      ["g", 3, "ship", "Q", "x", 1],
      ["h", 3, "ship", "B", "x", 1],
      ["i", 3, "cancel", "z"]
    ]
  },
  "expect": {
    "free": [
      ["w", "x", 0],
      ["W", "x", 0],
      ["w", "Z", 3],
      ["w", "a", 0]
    ],
    "orders": [
      [
        "P",
        "w",
        "held",
        [
          ["x", 1]
        ]
      ],
      [
        "B",
        "W",
        "held",
        [
          ["x", 1]
        ]
      ]
    ],
    "log": [
      ["bad", "unsupported"],
      ["no", "unsupported"],
      ["z", "queued"],
      ["A", "ok"],
      ["Q", "queued"],
      ["P", "queued"],
      ["B", "ok"],
      ["s", "queued"],
      ["ss", "excess"],
      ["sh", "ok"],
      ["e", "excess"],
      ["d", "ok"],
      ["d2", "missing"],
      ["f", "ok"],
      ["g", "missing"],
      ["h", "ok"],
      ["i", "ok"]
    ]
  },
  "checkpoints": [
    [
      4,
      {
        "free": [
          ["w", "x", 5],
          ["W", "x", 2],
          ["w", "Z", 3],
          ["w", "a", 0]
        ],
        "orders": [
          [
            "z",
            "w",
            "queued",
            [
              ["Z", 3],
              ["x", 6]
            ]
          ]
        ]
      }
    ],
    [
      12,
      {
        "orders": [
          [
            "z",
            "w",
            "queued",
            [
              ["Z", 3],
              ["x", 6]
            ]
          ],
          [
            "A",
            "w",
            "held",
            [
              ["Z", 1],
              ["x", 3]
            ]
          ],
          [
            "Q",
            "w",
            "queued",
            [
              ["x", 2]
            ]
          ],
          [
            "P",
            "w",
            "queued",
            [
              ["x", 1]
            ]
          ],
          [
            "B",
            "W",
            "held",
            [
              ["x", 2]
            ]
          ]
        ]
      }
    ],
    [
      13,
      {
        "free": [
          ["w", "x", 0],
          ["W", "x", 0],
          ["w", "Z", 3],
          ["w", "a", 0]
        ],
        "orders": [
          [
            "z",
            "w",
            "queued",
            [
              ["Z", 3],
              ["x", 6]
            ]
          ],
          [
            "Q",
            "w",
            "held",
            [
              ["x", 2]
            ]
          ],
          [
            "P",
            "w",
            "held",
            [
              ["x", 1]
            ]
          ],
          [
            "B",
            "W",
            "held",
            [
              ["x", 2]
            ]
          ]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["unsupported", "excess", "missing"]
},
{
  "name": "receive promotes multiple orders, exhausted lines disappear",
  "module": "inventory.mjs",
  "input": {
    "stock": [
      ["B", "q", 0],
      ["a", "q", 4],
      ["B", "p", 2]
    ],
    "events": [
      [
        "m",
        0,
        "order",
        "B",
        [
          ["q", 10]
        ]
      ],
      [
        "z",
        1,
        "order",
        "B",
        [
          ["q", 2],
          ["p", 2]
        ]
      ],
      [
        "Y",
        1,
        "order",
        "B",
        [
          ["q", 1]
        ]
      ],
      [
        "A",
        1,
        "order",
        "B",
        [
          ["q", 2]
        ]
      ],
      ["r", 2, "receive", "B", "q", 4],
      ["X", 2, "ship", "z", "q", 2],
      ["n", 2, "ship", "z", "q", 1],
      ["b", 3, "ship", "z", "p", 2],
      ["j", 3, "cancel", "z"],
      ["c", 4, "cancel", "A"],
      ["w", 5, "receive", "B", "q", 9],
      [
        "u",
        5,
        "order",
        "x",
        [
          ["q", 1]
        ]
      ]
    ]
  },
  "expect": {
    "free": [
      ["B", "q", 0],
      ["a", "q", 4],
      ["B", "p", 0]
    ],
    "orders": [
      [
        "m",
        "B",
        "held",
        [
          ["q", 10]
        ]
      ],
      [
        "Y",
        "B",
        "held",
        [
          ["q", 1]
        ]
      ]
    ],
    "log": [
      ["m", "queued"],
      ["z", "queued"],
      ["Y", "queued"],
      ["A", "queued"],
      ["r", "ok"],
      ["X", "ok"],
      ["n", "excess"],
      ["b", "ok"],
      ["j", "missing"],
      ["c", "ok"],
      ["w", "ok"],
      ["u", "unsupported"]
    ]
  },
  "checkpoints": [
    [
      5,
      {
        "free": [
          ["B", "q", 1],
          ["a", "q", 4],
          ["B", "p", 0]
        ],
        "orders": [
          [
            "m",
            "B",
            "queued",
            [
              ["q", 10]
            ]
          ],
          [
            "z",
            "B",
            "held",
            [
              ["p", 2],
              ["q", 2]
            ]
          ],
          [
            "Y",
            "B",
            "held",
            [
              ["q", 1]
            ]
          ],
          [
            "A",
            "B",
            "queued",
            [
              ["q", 2]
            ]
          ]
        ]
      }
    ],
    [
      7,
      {
        "orders": [
          [
            "m",
            "B",
            "queued",
            [
              ["q", 10]
            ]
          ],
          [
            "z",
            "B",
            "held",
            [
              ["p", 2]
            ]
          ],
          [
            "Y",
            "B",
            "held",
            [
              ["q", 1]
            ]
          ],
          [
            "A",
            "B",
            "queued",
            [
              ["q", 2]
            ]
          ]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["excess", "missing", "unsupported"]
},
{
  "name": "late changes propagate through tiers, zero and closure",
  "module": "usage.mjs",
  "input": {
    "period": 10,
    "base": 5,
    "first": 3,
    "low": 2,
    "high": 7,
    "events": [
      ["bad", 100, "use", 5, 11],
      ["bad", 1, "use", 2, 5],
      ["a", 9, "use", 9, 4],
      ["b", 9, "close", 0],
      ["j", 10, "use", 10, 4],
      ["q", 20, "use", 20, 6],
      ["k", 29, "use", 21, 7],
      ["r", 30, "adjust", "a", -4],
      ["f", 30, "adjust", "a", -1],
      ["s", 30, "adjust", "a", 2],
      ["e", 30, "adjust", "bad", 8],
      ["g", 30, "close", 1],
      ["h", 30, "close", 0],
      ["i", 30, "close", 1],
      ["t", 30, "adjust", "j", -9],
      ["u", 30, "use", 19, 8],
      ["v", 30, "close", 3],
      ["o", 30, "use", 29, 1],
      ["p", 30, "adjust", "q", -1]
    ]
  },
  "expect": {
    "windows": [
      [0, true, 2, 0, 3, 0],
      [1, true, 4, 3, 4, 0],
      [2, false, 13, 4, 0, 13],
      [3, false, 0, 0, 5, 0]
    ],
    "log": [
      ["bad", "future"],
      ["a", "ok"],
      ["b", "open"],
      ["j", "ok"],
      ["q", "ok"],
      ["k", "ok"],
      ["r", "ok"],
      ["f", "negative"],
      ["s", "ok"],
      ["e", "missing"],
      ["g", "ok"],
      ["h", "closed"],
      ["i", "closed"],
      ["t", "closed"],
      ["u", "closed"],
      ["v", "open"],
      ["o", "ok"],
      ["p", "ok"]
    ]
  },
  "checkpoints": [
    [
      7,
      {
        "windows": [
          [0, false, 4, 0, 1, 0],
          [1, false, 4, 1, 2, 0],
          [2, false, 13, 2, 0, 27]
        ]
      }
    ],
    [
      9,
      {
        "windows": [
          [0, false, 0, 0, 5, 0],
          [1, false, 4, 5, 5, 0],
          [2, false, 13, 5, 0, 6],
          [3, false, 0, 0, 5, 0]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["future", "open", "negative", "missing", "closed"]
},
{
  "name": "close at boundary, empty gaps and rejected last event",
  "module": "usage.mjs",
  "input": {
    "period": 10,
    "base": 5,
    "first": 3,
    "low": 2,
    "high": 7,
    "events": [
      ["j", 0, "use", 0, 6],
      ["k", 10, "close", 0],
      ["l", 10, "adjust", "j", 0],
      ["m", 39, "use", 31, 12],
      ["n", 40, "use", 40, 8],
      ["a", 50, "close", 4],
      ["x", 60, "adjust", "h", 1]
    ]
  },
  "expect": {
    "windows": [
      [0, true, 6, 0, 0, 2],
      [1, true, 0, 0, 5, 0],
      [2, true, 0, 5, 5, 0],
      [3, true, 12, 5, 0, 4],
      [4, true, 8, 0, 0, 6],
      [5, false, 0, 0, 5, 0],
      [6, false, 0, 5, 5, 0]
    ],
    "log": [
      ["j", "ok"],
      ["k", "ok"],
      ["l", "closed"],
      ["m", "ok"],
      ["n", "ok"],
      ["a", "ok"],
      ["x", "missing"]
    ]
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["closed", "missing"]
},
{
  "name": "zero allowance and first tier",
  "module": "usage.mjs",
  "input": {
    "period": 1,
    "base": 0,
    "first": 0,
    "low": 0,
    "high": 9,
    "events": [
      ["q", 3, "use", 2, 3],
      ["r", 1, "use", 0, 2],
      ["s", 2, "adjust", "r", 1],
      ["t", 3, "adjust", "q", -2]
    ]
  },
  "expect": {
    "windows": [
      [0, false, 3, 0, 0, 27],
      [1, false, 0, 0, 0, 0],
      [2, false, 1, 0, 0, 9],
      [3, false, 0, 0, 0, 0]
    ],
    "log": [
      ["r", "ok"],
      ["s", "ok"],
      ["q", "ok"],
      ["t", "ok"]
    ]
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic"],
  "rejections": []
},
{
  "name": "multiple credits compete for reopened balances",
  "module": "ledger.mjs",
  "input": {
    "events": [
      ["Z", 1, "bill", "a", 2, 2],
      ["A", 1, "bill", "B", 1, 2],
      ["P", 2, "pay", 4],
      ["z", 2, "pay", 3],
      ["a", 2, "pay", 4],
      ["o", 3, "refund", "P", 4],
      ["b", 3, "bill", "B", 1, 2],
      ["c", 3, "bill", "C", 4, 2]
    ]
  },
  "expect": {
    "invoices": [
      ["B", 0],
      ["C", 0],
      ["a", 0]
    ],
    "payments": [
      [
        "P",
        0,
        []
      ],
      [
        "z",
        0,
        [
          ["B", 2],
          ["a", 1]
        ]
      ],
      [
        "a",
        1,
        [
          ["C", 2],
          ["a", 1]
        ]
      ]
    ],
    "log": [
      ["Z", "ok"],
      ["A", "ok"],
      ["P", "ok"],
      ["z", "ok"],
      ["a", "ok"],
      ["o", "ok"],
      ["b", "exists"],
      ["c", "ok"]
    ]
  },
  "checkpoints": [],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["exists"]
},
{
  "name": "conflicts on both sides, successful move and cascading release",
  "module": "scheduling.mjs",
  "input": {
    "rooms": ["x", "y"],
    "events": [
      ["b", 0, "book", "x", 8, 15],
      ["Q", 1, "book", "x", 6, 16],
      ["s", 1, "book", "x", 5, 8],
      ["m", 2, "move", "b", "x", 7, 14],
      ["j", 2, "move", "s", "x", 5, 8],
      ["w", 2, "book", "x", 12, 16],
      ["f", 2, "cancel", "s"],
      ["h", 2, "move", "b", "y", 3, 9],
      ["p", 2, "cancel", "Q"]
    ]
  },
  "expect": {
    "confirmed": [
      ["b", "y", 3, 9],
      ["w", "x", 12, 16]
    ],
    "waiting": [],
    "log": [
      ["b", "ok"],
      ["Q", "waiting"],
      ["s", "ok"],
      ["m", "busy"],
      ["j", "ok"],
      ["w", "waiting"],
      ["f", "ok"],
      ["h", "ok"],
      ["p", "ok"]
    ]
  },
  "checkpoints": [
    [
      7,
      {
        "confirmed": [
          ["b", "x", 8, 15]
        ],
        "waiting": [
          ["Q", "x", 6, 16],
          ["w", "x", 12, 16]
        ]
      }
    ],
    [
      8,
      {
        "confirmed": [
          ["b", "y", 3, 9],
          ["Q", "x", 6, 16]
        ],
        "waiting": [
          ["w", "x", 12, 16]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["busy"]
},
{
  "name": "queued lines hold nothing and cancellation returns only held quantities",
  "module": "inventory.mjs",
  "input": {
    "stock": [
      ["W", "z", 1],
      ["W", "A", 5],
      ["X", "A", 2]
    ],
    "events": [
      [
        "r",
        1,
        "order",
        "W",
        [
          ["A", 1],
          ["z", 3],
          ["A", 1]
        ]
      ],
      [
        "z",
        2,
        "order",
        "W",
        [
          ["A", 5]
        ]
      ],
      ["s", 2, "ship", "r", "A", 1],
      ["c", 2, "cancel", "r"],
      ["f", 2, "receive", "W", "z", 2],
      [
        "n",
        2,
        "order",
        "W",
        [
          ["z", 2],
          ["x", 1]
        ]
      ],
      [
        "a",
        2,
        "order",
        "W",
        [
          ["z", 3],
          ["A", 1]
        ]
      ],
      ["b", 2, "cancel", "z"],
      ["q", 2, "ship", "a", "z", 1]
    ]
  },
  "expect": {
    "free": [
      ["W", "z", 0],
      ["W", "A", 4],
      ["X", "A", 2]
    ],
    "orders": [
      [
        "a",
        "W",
        "held",
        [
          ["A", 1],
          ["z", 2]
        ]
      ]
    ],
    "log": [
      ["r", "queued"],
      ["z", "ok"],
      ["s", "queued"],
      ["c", "ok"],
      ["f", "ok"],
      ["n", "unsupported"],
      ["a", "queued"],
      ["b", "ok"],
      ["q", "ok"]
    ]
  },
  "checkpoints": [
    [
      3,
      {
        "free": [
          ["W", "z", 1],
          ["W", "A", 0],
          ["X", "A", 2]
        ],
        "orders": [
          [
            "r",
            "W",
            "queued",
            [
              ["A", 2],
              ["z", 3]
            ]
          ],
          [
            "z",
            "W",
            "held",
            [
              ["A", 5]
            ]
          ]
        ]
      }
    ],
    [
      6,
      {
        "free": [
          ["W", "z", 3],
          ["W", "A", 0],
          ["X", "A", 2]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["unsupported"]
},
{
  "name": "late use in open window, zero low rate, adjust one of multiple uses",
  "module": "usage.mjs",
  "input": {
    "period": 7,
    "base": 3,
    "first": 2,
    "low": 0,
    "high": 5,
    "events": [
      ["x", 0, "use", 0, 6],
      ["z", 7, "use", 7, 4],
      ["A", 14, "use", 14, 9],
      ["c", 14, "close", 0],
      ["b", 15, "use", 8, 1],
      ["a", 15, "adjust", "z", -4],
      ["d", 15, "adjust", "z", 0],
      ["e", 15, "adjust", "b", -2],
      ["k", 15, "use", 6, 1]
    ]
  },
  "expect": {
    "windows": [
      [0, true, 6, 0, 0, 5],
      [1, false, 1, 0, 2, 0],
      [2, false, 9, 2, 0, 10]
    ],
    "log": [
      ["x", "ok"],
      ["z", "ok"],
      ["A", "ok"],
      ["c", "ok"],
      ["b", "ok"],
      ["a", "ok"],
      ["d", "ok"],
      ["e", "negative"],
      ["k", "closed"]
    ]
  },
  "checkpoints": [
    [
      5,
      {
        "windows": [
          [0, true, 6, 0, 0, 5],
          [1, false, 5, 0, 0, 0],
          [2, false, 9, 0, 0, 20]
        ]
      }
    ]
  ],
  "relations": ["timeOrder", "firstWins", "orderedLog", "prefixLog", "deterministic", "atomicRejection"],
  "rejections": ["negative", "closed"]
}
]
const modules=["ledger.mjs","scheduling.mjs","inventory.mjs","usage.mjs"]
let calls=0
for(const s of specs)calls+=exercise(runners[modules.indexOf(s.module)],s,assert)
console.log(specs.length+' traces passed, '+calls+' handler executions')