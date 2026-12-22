import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {engineVersion,summarize} from '../src/native-review.js'
import {snapshot} from '../src/native/files.js'
const row={file:'tests/display.test.js',passed:2,skipped:0,failed:0,modules:['src/view.js'],runner:'node'}
const score=overrides=>summarize({candidates:3,rows:[{...row,...overrides}]})
test('credits clean file with source evidence only',()=>{
 assert.equal(score({}).passed,2)
 assert.equal(score({modules:[]}).passed,0)
 assert.equal(score({reason:'missing setup'}).passed,0)
 assert.equal(score({failed:1}).passed,0)
 assert.equal(score({}).untested,2)
})
test('rejects duplicate or invalid native results',()=>{
 assert.throws(()=>summarize({candidates:2,rows:[row,row]}))
 for(const data of [{file:'../test.js'},{modules:['/tmp/test.js']},{passed:1.5},{runner:'generated'}])assert.throws(()=>score(data))
})
test('snapshot omits environment and unrelated binary files',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'bugsy-files-'))
 try{
  for(const p of ['.env','.npmrc','private.key','cart.py','payment.test.js','test.exe'])await writeFile(join(dir,p),'x')
  const data=gunzipSync(await snapshot(dir)).toString().trim().split('\n').map(s=>JSON.parse(s)[0])
  assert.deepEqual(data,['cart.py','payment.test.js'])
  assert.match(await engineVersion(),/^[a-f0-9]{64}$/)
 }finally{await rm(dir,{recursive:true,force:true})}
})
