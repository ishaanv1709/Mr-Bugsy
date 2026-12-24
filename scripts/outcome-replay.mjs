// Only the reviewed ranges at these exact Git commits. No checkout, project install or app startup.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
const root=process.argv[2]
if(!root)throw Error('Pass the directory containing pocketbase, illa-builder and actual-server clones.')
function read(dir,sha,path,start,end){
 return execFileSync('git',['-C',join(root,dir),'cat-file','blob',sha+':'+path],{encoding:'utf8'}).split(/\r?\n/).slice(start-1,end).join('\n')
}
const run=async code=>JSON.parse(await vm.runInNewContext('(async()=>{'+code+'\n})()',{}, {timeout:1000,contextCodeGeneration:{strings:false,wasm:false}}))
const pb=(p,a,b)=>read('pocketbase','7f2773ec234b62d0b80ca47c508397cb3d0da3ea','ui/src/'+p+'.js',a,b)
const button=pb('base/copyButton',18,61),utils=pb('utils',796,815)
const illa=ts.transpileModule(read('illa-builder','a468660903e2a17b1778ba97dd17a375181a72e0','apps/builder/src/utils/eventHandlerHelper/utils/commonUtils.ts',72,98).replace('export ',''),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
const actual=(a,b)=>read('actual-server','7bd499c5be758c47958e351fa62faf91e0bc2b80','src/app-simplefin/app-simplefin.js',a,b)
const transform=actual(145,235).split('function invalidToken')[0]+actual(313,315)
const results=[]
for(const changed of [false,true]){
 const pocketbase=[],illaBuilder=[]
 for(const ok of [false,true]){
  const helper=changed?utils.replace('.catch((err) => {','.then(()=>true).catch((err) => {return false;'):utils
  const ui=changed?button.replace('function copy()', 'async function copy()').replace('app.utils.copyToClipboard(value);','const written=await app.utils.copyToClipboard(value);').replace('data.active = true;', 'data.active=!!written;'):button
  pocketbase.push(await run(`
    const attempts=[],window={navigator:{clipboard:{writeText:async v=>{attempts.push(v);if(!${ok})throw Error("write rejected")}}}}
    const app=window.app={components:{},utils:{${helper}},attrs:{tooltip:x=>x}},store=x=>x,t={button:x=>x,i:x=>x},setTimeout=()=>0,clearTimeout=()=>{}
    ${ui}
    const b=app.components.copyButton("demo")
    b.onclick({preventDefault(){},stopPropagation(){}})
    const immediately=b.ariaDescription()
    for(let i=0;i<8;i++)await Promise.resolve()
    return JSON.stringify({attempts,immediately,settled:b.ariaDescription()})`))
  const copyCode=changed?illa.slice(0,illa.indexOf('message.success'))+'if(copy(typeof copiedValue==="string"||typeof copiedValue==="number"?String(copiedValue):JSON.stringify(copiedValue)))message.success({content:i18n.t("copied")});}':illa
  illaBuilder.push(await run(`const events=[],estimateMemoryUsage=()=>1,LIMIT_MEMORY=1000,i18n={t:x=>x},message={success:x=>events.push(x.content)},copy=x=>{events.push("attempt");return ${ok}}
   ${copyCode}
   copyToClipboard('demo');return JSON.stringify(events)`))
 }
 const conversion=changed?transform.replace("parseInt(account.balance.replace('.', ''))",`Number(account.balance.split('.')[0]+(account.balance.split('.')[1]||'').padEnd(2,'0'))`).replace('newTrans.bookingDate','newTrans.date'):transform
 const actualServer=await run(conversion+`
  return JSON.stringify(['12.30','12.3','12','12.00'].map(balance=>{
   const r=getAccountResponse({accounts:[{id:'a',org:{name:'Demo'},balance,currency:'USD','balance-date':1740000000,transactions:[{posted:1740000000,amount:'1.99',description:'Demo',id:'tx'}]}],sferrors:[]},'a',new Date(0))
   const {date,valueDate}=r.transactions.all[0]
   return {balance,startingBalance:r.startingBalance,date,valueDate}
  }))`)
 assert.deepEqual(pocketbase.map(x=>x.attempts),[['demo'],['demo']])
 assert.deepEqual(pocketbase.map(x=>x.settled),[changed?null:'Copied','Copied'])
 assert.deepEqual(illaBuilder,changed?[['attempt'],['attempt','copied']]:[['copied','attempt'],['copied','attempt']])
 assert.deepEqual(actualServer.map(x=>x.startingBalance),changed?[1230,1230,1200,1200]:[1230,123,12,1200])
 assert(actualServer.every(x=>x.date&&x.valueDate===(changed?x.date:undefined)))
 results.push({changed,pocketbase,illaBuilder,actualServer})
}
console.log(JSON.stringify(results,null,2))
