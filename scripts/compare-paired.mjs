import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(readFileSync('benchmarks/paired22-'+name+'.json'))
const before=read('before'),after=read('after')
const comparison=read('pins').map(({project,revision},i)=>{
 const a=before.rows[i],b=after.rows[i]
 for(const r of [a,b]){assert.equal(r.project,project);assert.equal(r.revision,revision)}
 assert.equal(a.digest,b.digest)
 const map=r=>new Map(r.observations.map(o=>[o.id,o.status]))
 const left=map(a),right=map(b),unknown=new Set(a.unknown.map(o=>o.id))
 const added=[...right.keys()].filter(id=>!left.has(id))
 const lost=[...left.keys()].filter(id=>!right.has(id))
 const flipped=[...left.keys()].filter(id=>right.has(id)&&right.get(id)!==left.get(id))
 return {project,revision,digest:a.digest,before:a.summary,after:b.summary,controls:[a.fixed.executed,b.fixed.executed],added,lost,flipped,resolved:added.filter(id=>unknown.has(id))}
})
console.table(comparison.map(r=>({project:r.project,before:r.before.compared,after:r.after.compared,unknown:r.after.unknown,added:r.added.length,lost:r.lost.length,changed:r.flipped.length,resolved:r.resolved.length,different:r.after.different,controls:r.controls.join('/')})))
writeFileSync('benchmarks/paired22-comparison.json',JSON.stringify(comparison,null,2)+'\n')
