export function replayProgram(){
 return `import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const schema=read('schema.json')
const rules=read('candidate.json')
const examples=read('replay.json')
for(const [input,expected] of examples){
 const got=rules.filter(rule=>Object.entries(rule.when).every(([k,d])=>
  Array.isArray(schema[k])?d.includes(input[k]):input[k]>=d[0]&&input[k]<=d[1])).map(r=>r.label)
 assert.deepStrictEqual(got,expected,JSON.stringify(input))
}
console.log(examples.length,'policy checks passed')
`
}
