import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const base=process.argv[2]||'https://saas-audit-mcp-demo.vercel.app'
const release=JSON.parse(readFileSync('public-demo/release.json'))
const r=await fetch(base+'/release.json')
assert.equal(r.status,200)
assert.deepEqual(await r.json(),release)
const data=JSON.parse(readFileSync('public-demo/examples.json'));assert.deepEqual(await (await fetch(base+'/examples.json')).json(),data);const urls=[base+release.package]
if(process.argv.includes('--github'))urls.push(release.repository+'/releases/download/v'+release.version+release.package)
for(const url of urls){
 const res=await fetch(url)
 assert.equal(res.status,200)
 const hash=createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex')
 assert.equal(hash,release.sha256)
 console.log(url,hash)
}
const check=spawnSync(process.execPath,['scripts/field-check.mjs',base],{stdio:'inherit'})
assert.equal(check.status,0)
