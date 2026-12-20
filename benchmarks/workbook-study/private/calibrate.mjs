import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {score} from './score.mjs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const get=p=>JSON.parse(fs.readFileSync(p))
for(const domain of ['finance','operations']){
  const dir=fs.mkdtempSync(resolve('private/reference-'))
  const starter=score(domain,resolve(domain,'public'))
  const shapes=new Set()
  try{
    for(const part of ['a','b']){
      const secret=get('private/'+domain+'-'+part+'.json')
      const rows=get(domain+'/public/'+part+'.json')
      rows.forEach((row,i)=>{
        const {clean,tests}=secret[i]
        const inputs=[...row.examples,...tests]
        const f=Function(...Object.keys(inputs[0].input),'return ('+clean+')')
        assert(inputs.every(x=>f(...Object.values(x.input))===x.expected))
        assert.equal(new Set(inputs.map(x=>JSON.stringify(x.input))).size,104)
        assert.equal(clean===row.formula,starter[part].passed.includes(row.id))
        if(clean!==row.formula)assert(starter[part].failed[row.id].indices.some(i=>i<24))
        shapes.add(clean.replace(/\d+/g,'#'))
        row.formula=clean
      })
      fs.writeFileSync(join(dir,part+'.json'),JSON.stringify(rows))
    }
    const clean=score(domain,dir)
    console.log(domain,shapes.size,'structures')
    for(const p of ['a','b']){
      assert.equal(clean[p].passed.length,100)
      console.log(p,starter[p].passed.length,'starter passes',starter[p].failedCases,'failed cases of',starter[p].cases,clean[p].passed.length,'clean passes')
    }
  }finally{
    for(const p of ['a.json','b.json'])if(fs.existsSync(join(dir,p)))fs.unlinkSync(join(dir,p))
    fs.rmdirSync(dir)
  }
}
