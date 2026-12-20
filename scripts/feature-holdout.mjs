import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {investigate} from '../src/investigation.js'
const input=readFileSync('benchmarks/feature-holdout.json')
const cases=JSON.parse(input)
const run=(files,description)=>investigate({description,files:Object.entries(files).map(([path,content])=>({path,content}))}).invariants.filter(x=>x.applicability!=='suggested only').map(x=>x.rule)
const results=cases.map(({id,description,before,after,added,absent})=>{
 const prior=run(before,description), current=run(after,description)
 const predicted=current.filter(x=>!prior.includes(x))
 return {id,prior,current,predicted,hit:added.filter(x=>predicted.includes(x)),miss:added.filter(x=>!predicted.includes(x)),falseAlarm:absent.filter(x=>predicted.includes(x)),correctNegative:absent.filter(x=>!predicted.includes(x)),unlabeled:predicted.filter(x=>![...added,...absent].includes(x))}
})
const count=k=>results.flatMap(r=>r[k]).length
const tp=count('hit'),fp=count('falseAlarm'),fn=count('miss')
const summary={cases:results.length,tp,fp,fn,tn:count('correctNegative'),unlabeled:count('unlabeled'),precision:tp+fp?tp/(tp+fp):null,recall:tp+fn?tp/(tp+fn):null}
console.log(summary)
writeFileSync(process.argv.includes('--tuned')?'benchmarks/feature-tuned.json':'benchmarks/feature-outcomes.json',JSON.stringify({sha256:createHash('sha256').update(input).digest('hex'),summary,results},null,2)+'\n',{flag:'wx'})
