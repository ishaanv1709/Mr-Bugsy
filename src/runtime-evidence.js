import ts from 'typescript'

// Look for direct dependencies on developer machines, never return the literal paths.
export function fixedEnvironment(files) {
 const findings=[]
 const local=/^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(?:[:/?#]|$)/i
 const machine=/^(?:[a-z]:[\\/](?:Users|Documents and Settings)[\\/]|\/(?:Users|home)\/[^/]+\/)/i
 const deployed=/^https?:\/\/(?:[a-z0-9-]+\.)*(?:staging|sandbox|dev|preview|test)\.[a-z0-9.-]+(?:[:/?#]|$)/i
 for(const f of files){
  if(findings.length>=50)break
  if(!/\.(?:[cm]?[jt]sx?|py|go|rb|java|cs)$/i.test(f.path)||/(?:^|\/)(?:examples?|demo|mocks?|scripts|e2e|dev|spec|benchmarks?|playground|stories|storybook|__mocks__)(?:\/|$)|\.(?:stories|config|mock)\./i.test(f.path))continue
  if(!/localhost|127\.0\.0\.1|0\.0\.0\.0|::1|\/home\/|[\\/]Users[\\/]|(?:staging|sandbox|dev|preview|test)\./i.test(f.content))continue
  const record=(value,line,isFile)=>{
   const id=isFile?(machine.test(value)?'fixed-machine-path':null):local.test(value)?'fixed-local-dependency':deployed.test(value)?'fixed-deployment-target':null
   if(!id||findings.length>=50)return
   const evidence=f.path+':'+line
   if(!findings.some(row=>row.evidence===evidence))findings.push({id,status:'needs review',context:f.path,evidence,acceptance:id==='fixed-machine-path'?'Resolve the file relative to a configured workspace. Open the same file from a second working directory.':'Compare the selected dependency with the configured destination in a second deployment. Confirm this line is reachable before treating it as a defect.'})
  }
  if(/\.[cm]?[jt]sx?$/i.test(f.path)){
   const tree=ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true)
   function visit(node){
    if(ts.isCallExpression(node)||ts.isNewExpression(node)){
     const arg=node.arguments?.[0],callee=node.expression.getText(tree)
     if(arg&&/^(?:(?:window|globalThis)\.)?(?:fetch|axios(?:\.(?:get|post|put|patch|delete))?|(?:https?|client|api)\.(?:request|get|post|put|patch)|WebSocket|EventSource|(?:fs(?:\.promises)?\.)?(?:readFile(?:Sync)?|open(?:Sync)?|createReadStream))$/.test(callee)){
      const value=ts.isStringLiteralLike(arg)?arg.text:ts.isTemplateExpression(arg)?arg.head.text:null
      if(value)record(value,tree.getLineAndCharacterOfPosition(arg.getStart(tree)).line+1,/(?:readFile|open|createReadStream)/.test(callee))
     }
    }
    ts.forEachChild(node,visit)
   }
   visit(tree)
  }else{
   for(const [i,line] of f.content.split('\n').entries()){
    if(/^\s*(?:#|\/\/|\*)/.test(line))continue
    const match=/\b(?:requests\.(?:get|post|put)|http\.Get|open|File\.open|Files\.readString|File\.ReadAllText|os\.Open)\(\s*["']([^'"]+)/.exec(line)
    if(match)record(match[1],i+1,!/^(?:requests\.|http\.Get)/.test(match[0]))
   }
  }
 }
 return findings
}

// Use consecutive window medians so one spike or a single GC pause is insufficient.
export function retainedGrowth(x){
 const a=x.retainedMiB, length=Math.floor(a.length/3)
 if(length<3)return null
 const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)]
 const windows=[a.slice(0,length),a.slice(length,length*2),a.slice(length*2)].map(median)
 const growth=windows[2]-windows[0]
 if(growth<=x.allowedGrowthMiB)return true
 if(windows[1]<=windows[0]||windows[2]<=windows[1])return null
 return 'Median retained memory increased across three windows by '+growth+' MiB over '+((a.length-1)*x.intervalSeconds)+' seconds. Confirm steady load and repeat over a longer period.'
}
