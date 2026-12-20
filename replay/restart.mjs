import {DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

// Only the parent creates a private disposable store. The provider ledger commits
// separately to simulate a successful delivery whose acknowledgement was lost.
const [phase,dir]=process.argv.slice(2)
if (!phase) {
 const root=mkdtempSync(join(tmpdir(),'bugsy-store-'))
 try{
  for(const [step,status] of [['submit',0],['interrupt',17],['resume',0],['repeat',0]]){
   const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),step,root],{encoding:'utf8',windowsHide:true})
   assert.equal(child.status,status,child.stderr)
   console.log(step,child.stdout.trim())
  }
 }finally{rmSync(root,{recursive:true,force:true})}
} else {
 const db=new DatabaseSync(join(dir,'store.db'))
 const mail=new DatabaseSync(join(dir,'provider.db'))
 const state=()=>db.prepare('SELECT * FROM queue').get()
 const effects=()=>mail.prepare('SELECT count(*) AS n FROM deliveries').get().n
 if(phase==='submit'){
  db.exec("CREATE TABLE members(id TEXT PRIMARY KEY, canSend INTEGER); INSERT INTO members VALUES ('editor',1),('removed',0); CREATE TABLE queue(id TEXT PRIMARY KEY, actor TEXT, status TEXT);")
  mail.exec('CREATE TABLE deliveries(id TEXT PRIMARY KEY)')
  const submit=db.prepare("INSERT INTO queue SELECT ?,id,'pending' FROM members WHERE id=? AND canSend=1")
  assert.equal(submit.run('denied','removed').changes,0)
  assert.equal(submit.run('invoice-1','editor').changes,1)
  assert.equal(state().status,'pending')
 }else{
  const record=state()
  assert.equal(db.prepare("SELECT canSend FROM members WHERE id='removed'").get().canSend,0)
  assert.equal(db.prepare('SELECT canSend FROM members WHERE id=?').get(record.actor).canSend,1)
  assert.equal(record.status,phase==='repeat'?'sent':'pending')
  if(record.status==='pending'){
   db.exec('BEGIN IMMEDIATE')
   const first=mail.prepare('INSERT OR IGNORE INTO deliveries VALUES (?)').run(record.id)
   assert.equal(first.changes,phase==='interrupt'?1:0)
   db.prepare("UPDATE queue SET status='sent' WHERE id=?").run(record.id)
   if(phase==='interrupt')process.exit(17)
   db.exec('COMMIT')
  }
  assert.equal(effects(),1)
  assert.equal(state().status,'sent')
 }
 console.log(JSON.stringify({pid:process.pid,state:state().status,deliveries:effects()}))
 db.close()
 mail.close()
}
