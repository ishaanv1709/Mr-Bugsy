import ts from 'typescript'
export function formContracts(source){
 const fields=[],labels=[]
 function visit(n){
  if(ts.isJsxSelfClosingElement(n)||ts.isJsxOpeningElement(n)){
   const tag=n.tagName.getText()
   const attr=k=>n.attributes.properties.find(x=>ts.isJsxAttribute(x)&&x.name.getText()===k)
   const literal=k=>{
    const a=attr(k)?.initializer
    return a&&ts.isStringLiteral(a)?a.text:undefined
   }
   const site=source.fileName+':'+(source.getLineAndCharacterOfPosition(n.getStart()).line+1)
   if(tag==='label'&&literal('htmlFor'))labels.push({site,target:literal('htmlFor')})
   if(['input','textarea','select'].includes(tag)&&!n.attributes.properties.some(ts.isJsxSpreadAttribute)&&!['hidden','submit','button','image'].includes(literal('type'))){
    const id=literal('id'),name=literal('name')
    if(!id&&!name)return
    const wrapper=ts.findAncestor(n,p=>ts.isJsxElement(p)&&p.openingElement.tagName.getText()==='label')
    const hasName=!!(literal('aria-label')||attr('aria-labelledby')||wrapper)
    fields.push({site,tag,id,name,hasName,required:!!attr('required')&&!attr('required').initializer,custom:!!(attr('aria-label')&&!literal('aria-label')||attr('id')&&!id)})
   }
  }
  ts.forEachChild(n,visit)
 }
 visit(source)
 const rows=[]
 for(const f of fields){
  if(f.id&&fields.filter(x=>x.id===f.id).length>1)continue
  const label=labels.find(l=>l.target===f.id)
  const status=label||f.hasName?'consistent':'unresolved'
  rows.push({kind:'form label',site:f.site,target:f.id||f.name,status,detail:label?'Linked to '+label.site:f.hasName?'Label declaration present. Confirm the accessible name in the rendered UI.':'No static label link in this component. Verify the rendered accessible name.'})
 }
 for(const l of labels)if(fields.some(f=>f.name===l.target&&!f.custom&&f.id!==l.target)&&!fields.some(f=>f.id===l.target)){
  rows.push({kind:'label target',site:l.site,target:l.target,status:'different',detail:'The matching input name is not its id. Confirm the rendered label points to a control.'})
 }
 return rows
}
