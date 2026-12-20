import {repairFormula} from '../src/formula-repair.js'
import {writeFileSync} from 'node:fs'
const examples=[13,22,34,100].map(x=>({input:{x},expected:Math.floor(x/10)}))
const row={id:'fee',formula:'Math.ceil(x / 10)',examples}
const initial=repairFormula(row)
const q=initial.question
if(!q)throw Error('Expected an ambiguous fee')
const decisions=[q.proposed,q.alternative].map(expected=>{
 const next=repairFormula({...row,examples:[...examples,{input:q.input,expected}]})
 if(next.status!=='candidate')throw Error('Unresolved fee')
 return {expected,candidate:next.candidate,matched:next.matched}
})
writeFileSync(new URL('../public-demo/rounding.json',import.meta.url),JSON.stringify({row,q,decisions},null,2)+'\n')
