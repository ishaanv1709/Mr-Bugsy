import {readFileSync} from 'node:fs'
import {compile,reconcile,regression} from './reconcile.js'
const {source,approved,data,normalize}=JSON.parse(readFileSync(0,'utf8'))
const valid=normalize&&compile(normalize)
const oracle=compile(approved)
const {source:candidate,report,corpus}=reconcile({source,seeds:JSON.parse(data),oracle,prepare:valid?x=>JSON.parse(valid([x])[0]):undefined})
const inputs=corpus.map(([x])=>x)
const repeat=compile(approved)(inputs)
if(repeat.some((value,i)=>value!==JSON.stringify(corpus[i][1]))) throw Error('Approved output was unstable')
const rerun=compile(candidate)(inputs)
if(rerun.filter((v,i)=>v===repeat[i]).length!==report.matched)throw Error('Unstable candidate')
process.stdout.write(JSON.stringify({candidate,report,tests:regression(corpus)}))
