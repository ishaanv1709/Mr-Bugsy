import ts from 'typescript'

// Read only literal clock setup in the containing test and enclosing hooks.
// The original test file never executes in the host.
export function clockFixture(file,site,source){
 if(!file||!/(setSystemTime|mockDate|getTimezoneOffset|advanceTimersByTime)/.test(file.content))return
 const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 const line=Number(site.split(':').at(-1))-1
 const contains=n=>tree.getLineAndCharacterOfPosition(n.getStart()).line<=line&&tree.getLineAndCharacterOfPosition(n.end).line>=line
 const body=n=>n.arguments.find(x=>ts.isArrowFunction(x)||ts.isFunctionExpression(x))?.body
 let block=tree,local
 const setup=[]
 while(block?.statements){
  const calls=block.statements.filter(ts.isExpressionStatement).map(x=>x.expression).filter(ts.isCallExpression)
  for(const hook of calls.filter(x=>x.expression.getText()==='beforeEach'))setup.push(...(body(hook)?.statements??[]))
  const call=calls.find(x=>contains(x)&&['describe','it','test'].includes(x.expression.getText()))
  if(!call)return
  block=body(call)
  if(call.expression.getText()!=='describe'){local=block;break}
 }
 if(!local?.statements)return
 const statements=[...setup,...local.statements.filter(x=>tree.getLineAndCharacterOfPosition(x.end).line<line)]
 let time,offset,advance=0,jasmine=false
 for(const statement of statements){
  if(!ts.isExpressionStatement(statement))continue
  const s=statement.expression.getText()
  if(s==='jasmine.clock().install()'){jasmine=true;continue}
  if(s==='jasmine.clock().uninstall()')return
  const mock=/^jasmine\.clock\(\)\.mockDate\(\s*new Date\(\s*['"](\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z?)['"]\s*\)\s*\)$/.exec(s)
  if(mock&&jasmine){time=Date.parse(mock[1].endsWith('Z')?mock[1]:mock[1]+'Z');advance=0;continue}
  const date=/^(?:jest|vi)(?:\.useFakeTimers\(\))?\.setSystemTime\(\s*new Date\(\s*['"](\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z)?)['"]\s*\)\s*\)$/.exec(s)
  const zone=/^Date\.prototype\.getTimezoneOffset\s*=\s*(?:jest|vi)\.fn\(\(\)\s*=>\s*(-?\d+)\)$/.exec(s)
  const tick=/^(?:jest|vi)\.advanceTimersByTime\(([A-Z_][A-Z_0-9]*|\d+)(?:\s*-\s*(\d+))?\)$/.exec(s)
  if(date){time=Date.parse(date[1]);advance=0}
  else if(zone)offset=Number(zone[1])
  else if(tick){
   let n=Number(tick[1])
   if(!Number.isFinite(n)){
    const values=[...source.matchAll(/^(?:export )?const ([A-Z_][A-Z_0-9]*)\s*=\s*(\d+)\s*;?\s*$/gm)].filter(m=>m[1]===tick[1])
    if(values.length!==1||!tree.statements.some(x=>ts.isImportDeclaration(x)&&x.importClause?.namedBindings?.elements?.some(y=>!y.propertyName&&y.name.text===tick[1])))return
    n=Number(values[0][2])
   }
   n-=Number(tick[2]??0)
   if(n<0||!Number.isSafeInteger(n))return
   advance+=n
  }else if(/mockDate|setSystemTime|getTimezoneOffset|advanceTimers|useRealTimers/.test(s))return
 }
 if(time===undefined&&offset===undefined&&!advance)return
 if(time!==undefined&&!Number.isFinite(time)||Math.abs(offset)>1440||advance>86400000)return
 return {time,offset,advance}
}

export function withClock(program,fixture){
 const {time,offset,advance}=fixture
 const clock=time!==undefined||advance?'let __replayNow='+ (time??0)+';const __CalendarDate=globalThis.Date;class Date extends __CalendarDate{constructor(...a){super(...(a.length?a:[__replayNow]))}static now(){return __replayNow}};':''
 const zone=offset===undefined?'':'Date.prototype.getTimezoneOffset=()=>'+offset+';'
 const calendar=time===undefined?'':'for(const op of ["get","set"])for(const field of ["FullYear","Month","Date","Day","Hours","Minutes","Seconds","Milliseconds"]){const f=__CalendarDate.prototype[op+"UTC"+field];if(f)Date.prototype[op+field]=f}Date.prototype.getTimezoneOffset=()=>0;'
 return clock+calendar+zone+'\n'+program+(advance?'\n;__replayNow+='+advance+';':'')
}
