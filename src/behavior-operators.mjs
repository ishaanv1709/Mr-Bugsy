import ts from 'typescript'
const pairs=[['<','<='],['>','>='],['===','!=='],['+','-'],['min','max'],['floor','ceil']]
const replacements=new Map(pairs.flatMap(([a,b])=>[[a,b],[b,a]]))
export function operations(code,{metadataOnly=false}={}){
 const file=ts.createSourceFile('app.mjs',code,ts.ScriptTarget.Latest,true)
 if(file.parseDiagnostics.length)throw Error('Expected parsable source')
 const mutations=[]
 function visit(node){
  let token
  if(ts.isBinaryExpression(node))token=node.operatorToken
  if(ts.isPropertyAccessExpression(node)&&node.expression.getText(file)==='Math')token=node.name
  if(token&&replacements.has(token.getText(file))){
   const from=token.getText(file),to=replacements.get(from),pos=token.getStart(file)
   const {line,character}=file.getLineAndCharacterOfPosition(pos)
   mutations.push({line:line+1,column:character+1,from,to,pos,end:token.end,...(metadataOnly?{}:{code:code.slice(0,pos)+to+code.slice(token.end)})})
  }
  if(ts.isIterationStatement(node,false)){visit(node.statement);return}
  ts.forEachChild(node,visit)
 }
 visit(file)
 return mutations
}
