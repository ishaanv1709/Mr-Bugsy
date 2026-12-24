import ts from 'typescript'

// A native button with only a decorative child has no authored name in this markup.
// Custom controls, dynamic attributes and icon components with unknown output are excluded.
const ignored=/(?:^|\/)(?:fixtures?|tests?|examples?|mocks?|__tests__|vendor|generated|stories)\/|\.(?:test|spec|stories)\./i
const nameAttrs=['aria-label','aria-labelledby','title','aria-hidden','hidden','inert','dangerouslySetInnerHTML','children','ref','role']
const row=(at,tag,identity)=>({
 kind:'control lacks a visible or accessible name',certainty:'needs behavior check',
 evidence:[at],proof:{control:tag,identity},
 detail:'This '+tag+' has no text, explicit accessible name or non-decorative content in the markup. Verify its computed name after rendering.',
 fix:'Give this control a visible label or an accessible name that describes its action.',
 retest:'Render this screen and focus the control. Check that the accessibility tree announces its role and the intended action.'
})
function checkKeydown(at,identity){
 return {kind:'click action lacks keyboard handling',certainty:'needs behavior check',evidence:[at],proof:{identity},
 detail:'A non-native button declares a click handler but no keyboard handler here. Check for delegated keyboard support.',
 fix:'Use a native button or provide focus, Enter and Space behavior.',
 retest:'Tab to this action. Enter and Space should each trigger it once without scrolling the page.'}
}
export function controlEvidence(files,add){
 for(const f of files){
  if(!/\.[jt]sx$/.test(f.path)||ignored.test(f.path)||!/<(?:button|a)\b|role\s*=\s*["']button/.test(f.content))continue
  const tree=ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true)
  if(tree.parseDiagnostics.length)continue
  function visit(n){
   if(ts.isJsxElement(n)){
    const el=n.openingElement,tag=el.tagName.getText()
    if(/^[a-z]+$/.test(tag)&&!el.attributes.properties.some(ts.isJsxSpreadAttribute)){
     const attr=new Map(el.attributes.properties.map(a=>[a.name.getText(),a.initializer]))
     const val=k=>attr.get(k)?.text??attr.get(k)?.expression?.getText()
     const at=()=>f.path+':'+(tree.getLineAndCharacterOfPosition(el.getStart()).line+1)
     const identity=(val('id')||val('data-testid')||val('onClick')?.match(/^[a-zA-Z_$][\w$]*$/)?.[0]||val('href')?.split(/[?#]/)[0]||tag).slice(0,75)
     if((tag==='button'||tag==='a'&&attr.has('href'))&&!nameAttrs.some(k=>attr.has(k))){
      const elements=n.children.filter(c=>!(ts.isJsxText(c)&&!c.text.trim())&&!(ts.isJsxExpression(c)&&!c.expression))
      if(elements.length&&elements.every(c=>{
       const child=ts.isJsxElement(c)?c.openingElement:ts.isJsxSelfClosingElement(c)?c:null
       return child&&!child.attributes.properties.some(ts.isJsxSpreadAttribute)&&child.attributes.properties.some(a=>a.name?.getText()==='aria-hidden'&&(a.initializer?.text==='true'||a.initializer?.expression?.kind===ts.SyntaxKind.TrueKeyword))
      }))add(row(at(),tag,identity))
     }
     if(/^(?:span|div|li|section)$/.test(tag)&&val('role')==='button'&&attr.has('onClick')&&!['onKeyDown','onKeyUp','onKeyPress','hidden','aria-hidden','aria-disabled','inert'].some(k=>attr.has(k)))add(checkKeydown(at(),identity))
    }
   }
   ts.forEachChild(n,visit)
  }
  visit(tree)
 }
}
export function markupControl(n,at,add){
 if(!n.attrs)return
 const a=new Map(n.attrs.map(x=>[x.name,x.value]))
 if((n.tagName==='button'||n.tagName==='a'&&a.has('href'))&&!nameAttrs.some(k=>a.has(k))){
  const children=n.childNodes.filter(c=>c.nodeName!=='#comment'&&(c.nodeName!=='#text'||c.value.trim()))
  if(children.length&&children.every(c=>c.attrs?.some(x=>x.name==='aria-hidden'&&x.value==='true')))add(row(at,n.tagName,a.get('id')||n.tagName))
 }
}
