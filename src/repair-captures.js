import {isDeepStrictEqual} from 'node:util'

// Compare data only. Never evaluate the caller's fixture or text in the MCP server.
export function compareCaptures(captures){
  if(JSON.stringify(captures).length>200000)throw Error('Limit captures to 200,000 JSON characters')
  const groups=new Map()
  let mismatches=0
  for(const [index,{input,approved,current}] of captures.entries()){
    if(isDeepStrictEqual(approved,current))continue
    mismatches++
    const paths=new Set()
    function walk(a,b,path){
      if(paths.size>=20||isDeepStrictEqual(a,b))return
      if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
        for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
          const child=path+(Array.isArray(a)?'[]':'['+JSON.stringify(k)+']')
          if(!Object.hasOwn(a,k)||!Object.hasOwn(b,k))paths.add(child)
          else walk(a[k],b[k],child)
          if(paths.size>=20)return
        }
      }else paths.add(path)
    }
    walk(approved,current,'$')
    const key=JSON.stringify([...paths].sort())
    const group=groups.get(key)??{paths:[...paths],count:0,smallest:index}
    group.count++
    if(JSON.stringify(input).length<JSON.stringify(captures[group.smallest].input).length)group.smallest=index
    groups.set(key,group)
  }
  const pairs=captures.map(({input,approved})=>[input,approved])
  const code="import assert from 'node:assert/strict'\nimport {run} from './candidate.mjs'\nconst cases=JSON.parse("+JSON.stringify(JSON.stringify(pairs))+")\nfor(const [x,want] of cases) assert.deepStrictEqual(run(x),want)\n"
  return {checked:captures.length,mismatches,groups:[...groups.values()],indexing:'Zero-based capture indices. Grouped by up to 20 differing paths.',regression:code}
}
