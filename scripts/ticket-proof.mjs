import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const client=new Client({name:'ticket-proof',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
const root=process.env.BUGSY_PACKAGE||'.'
const base='https://saas-audit-mcp-demo.vercel.app/demo/'
const cases=[
 ['Payment',['pay','retry'],'#balance','$160 charged','$80 charged'],
 ['Tickets',['pay','retry'],'#journey-ui [data-action=browse]','Browse shows','View tickets'],
 ['Shared copy',['pay','retry','bookings','open','share'],'#journey-ui .stub','maya@example.invalid','Email hidden']
]
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[join(root,'mcp.js')]}))
 const version=client.getServerVersion().version
 assert.equal(version,'0.24.0')
 for(const mode of process.argv.slice(2)){
 const url=base+(mode==='after'?'?version=repaired':'')
 const rows=[]
 for(const [name,actions,selector,old,goal] of cases){
 const steps=actions.map(a=>({type:'click',selector:'[data-action='+a+']'}))
 const expect=text=>({type:'expect_visible',selector:selector+':has-text("'+text+'")'})
 if(mode==='before')steps.push(expect(old))
 steps.push(expect(goal))
 const response=await client.callTool({name:'run_staging_journey',arguments:{url,authorized:true,steps}},{timeout:90000})
 if(response.isError)throw Error(response.content[0].text.slice(0,350))
 const {passed,failedAt,steps:results}=response.structuredContent
 console.log(name,mode,passed,failedAt,results.at(-1)?.error||'')
 assert.equal(results.length,steps.length)
 assert(results.slice(0,-1).every(r=>r.status==='passed'))
 assert.equal(passed,mode==='after')
 if(!passed)assert.match(results.at(-1).error,/timeout/i)
 rows.push({name,goal,observed:passed?goal:old,passed,failedAt,steps:results.map(({step,status,durationMs},i)=>({...steps[i],step,status,durationMs}))})
 }
 writeFileSync('public-demo/ticket-'+mode+'.json',JSON.stringify({version,url,tool:'run_staging_journey',scope:'Scripted browser assertions on synthetic UI, no real payments or automatic discovery.',rows},null,2)+'\n')
 }
}finally{await client.close()}
