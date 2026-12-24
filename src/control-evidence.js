import ts from 'typescript'

// Inspect the authored control, then ask for a rendered name check.
// Custom controls, dynamic attributes and icon components with unknown output are excluded.
const ignored=/(?:^|\/)(?:fixtures?|tests?|examples?|mocks?|__tests__|vendor|generated|stories)\/|\.(?:test|spec|stories)\./i
const nameAttrs=['aria-label','aria-labelledby','title','aria-hidden','hidden','inert','dangerouslySetInnerHTML','children','ref','role']
const row=(at,tag,identity)=>({
 kind:'control lacks a visible or accessible name',certainty:'needs behavior check',
 evidence:[at],proof:{control:tag,identity},
 detail:'This '+tag+' contains only icons or hidden content and has no explicit text label here. Verify its computed name after rendering.',
 fix:'Give this control a visible label or an accessible name that describes its action.',
 retest:'Render this screen and focus the control. Check that the accessibility tree announces its role and the intended action.'
})
function checkKeydown(at,identity){
 return {kind:'click action lacks keyboard handling',certainty:'needs behavior check',evidence:[at],proof:{identity},
 detail:'A non-native button declares a click handler but no keyboard handler here. Check for delegated keyboard support.',
 fix:'Use a native button or provide focus, Enter and Space behavior.',
 retest:'Tab to this action. Enter and Space should each trigger it once without scrolling the page.'}
}
function iconChild(c,icons){
 const node=ts.isJsxElement(c)?c.openingElement:ts.isJsxSelfClosingElement(c)?c:null
 if(!node||node.attributes.properties.some(ts.isJsxSpreadAttribute))return false
 if(node.attributes.properties.some(a=>a.name?.getText()==='aria-hidden'&&(a.initializer?.text==='true'||a.initializer?.expression?.kind===ts.SyntaxKind.TrueKeyword)))return true
 if(node.attributes.properties.some(a=>['aria-label','aria-labelledby','title','role','children','ref','titleId'].includes(a.name?.getText())))return false
 const tag=node.tagName.getText()
 return (tag==='svg'||icons.has(tag))&&(ts.isJsxSelfClosingElement(c)||!/<(?:title|desc|text|foreignObject)\b|\{/.test(c.children.map(x=>x.getText()).join('')))
}
const emptyLink=(at,identity)=>({
 kind:'navigation points to an empty fragment',certainty:'needs behavior check',evidence:[at],proof:{identity},
 detail:'A visible link points to “#” with no local activation handler. It can move the visitor to the top instead of opening a destination. Check delegated navigation.',
 fix:'Link to the intended destination. For a current breadcrumb use plain text with aria-current. Use a button for an action.',
 retest:'Activate this label by mouse and keyboard. It should reach the advertised destination without an unintended jump.'
})
// Group sibling choices, rather than treating each static button as an independent failure.
// Skip controls with native form behavior, delegation, refs or component wrappers.
function unboundChoices(parent,at,add){
 const tag=parent.openingElement.tagName.getText()
 if(!/^(?:div|nav|section|span|aside|header|footer)$/.test(tag))return
 const children=parent.children.filter(c=>!(ts.isJsxText(c)&&!c.text.trim())&&!(ts.isJsxExpression(c)&&!c.expression))
 if(children.length<2||children.length>12)return
 const interactive=el=>el.attributes.properties.some(a=>ts.isJsxSpreadAttribute(a)||/^(?:on[A-Z]|ref$|data-|aria-(?:hidden|disabled)|role$|id$|inert$|disabled$|hidden$|name$|form|popover|command|value$)/i.test(a.name?.getText()))
 for(let p=parent;p;p=p.parent){
  if(ts.isFunctionLike(p))break
  if(ts.isJsxElement(p)&&(/^(?:[A-Z]|form$|label$|a$|button$|details$)/.test(p.openingElement.tagName.getText())||interactive(p.openingElement)))return
 }
 const labels=[]
 for(const child of children){
  if(!ts.isJsxElement(child)||child.openingElement.tagName.getText()!=='button'||interactive(child.openingElement))return
  const type=child.openingElement.attributes.properties.find(a=>a.name?.getText()==='type')
  if(type&&type.initializer?.text!=='button')return
  if(!child.children.every(ts.isJsxText))return
  const label=child.children.map(c=>c.text).join('').trim().replace(/\s+/g,' ')
  if(!label||label.length>60||labels.includes(label))return
  labels.push(label)
 }
 add({kind:'button group has no visible action',certainty:'needs behavior check',evidence:children.map(at),
  proof:{identity:labels.join('/'),labels},detail:'These choices have no local handler, form or visible delegation in the component. Check whether an outer listener supplies an action.',
  fix:'Connect each choice to the state that controls the result. Indicate the selected option and disable unavailable choices.',
  retest:'Activate each choice using a pointer and keyboard. Check that the selected value and displayed result change together.'})
}
export function controlEvidence(files,add){
 for(const f of files){
  if(!/\.[jt]sx$/.test(f.path)||ignored.test(f.path)||!/<(?:button|a|Link|LinkOverlay)\b|role\s*=\s*["']button/.test(f.content))continue
  const tree=ts.createSourceFile(f.path,f.content,ts.ScriptTarget.Latest,true)
  if(tree.parseDiagnostics.length)continue
  const icons=new Set()
  for(const s of tree.statements)if(ts.isImportDeclaration(s)&&/^(?:lucide-react|@heroicons\/react\/|react-icons\/|@tabler\/icons-react|@radix-ui\/react-icons)/.test(s.moduleSpecifier.text)){
   for(const e of s.importClause?.namedBindings?.elements||[])icons.add(e.name.text)
  }
  const delegated=/addEventListener\s*\(|querySelector|\.on\s*\(\s*['"]click|cloneElement/.test(f.content)
  function visit(n){
   if(ts.isJsxElement(n)){
    const el=n.openingElement,tag=el.tagName.getText()
    if(!delegated)unboundChoices(n,node=>f.path+':'+(tree.getLineAndCharacterOfPosition(node.getStart()).line+1),add)
    if(/^(?:a|Link|LinkOverlay)$/.test(tag)&&el.attributes.properties.some(a=>a.name?.getText()==='href'&&a.initializer?.text==='#')&&
      !el.attributes.properties.some(a=>ts.isJsxSpreadAttribute(a)||/^(?:on|role|data-|aria-disabled|tabIndex|hidden|ref|download)/.test(a.name?.getText()))&&
      n.children.some(c=>ts.isJsxText(c)&&c.text.trim()||ts.isJsxExpression(c)&&c.expression&&ts.isIdentifier(c.expression))&&!/back to top|scroll to top/i.test(n.getText()))
      add(emptyLink(f.path+':'+(tree.getLineAndCharacterOfPosition(el.getStart()).line+1),n.children.map(x=>x.getText()).join('').slice(0,80)))
    if(/^[a-z]+$/.test(tag)&&!el.attributes.properties.some(ts.isJsxSpreadAttribute)){
     const attr=new Map(el.attributes.properties.map(a=>[a.name.getText(),a.initializer]))
     const val=k=>attr.get(k)?.text??attr.get(k)?.expression?.getText()
     const at=()=>f.path+':'+(tree.getLineAndCharacterOfPosition(el.getStart()).line+1)
     const identity=(val('id')||val('data-testid')||val('onClick')?.match(/^[a-zA-Z_$][\w$]*$/)?.[0]||val('href')?.split(/[?#]/)[0]||tag).slice(0,75)
     if((tag==='button'||tag==='a'&&attr.has('href'))&&!nameAttrs.some(k=>attr.has(k))){
      const elements=n.children.filter(c=>!(ts.isJsxText(c)&&!c.text.trim())&&!(ts.isJsxExpression(c)&&!c.expression))
      if(elements.length&&elements.every(c=>iconChild(c,icons)))add(row(at(),tag,identity+'-'+elements.map(c=>c.openingElement?.tagName.getText()||c.tagName?.getText()).join('-')))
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
 if(n.tagName==='a'&&a.get('href')==='#'&&![...a.keys()].some(k=>/^(?:on|role|data-|hx-|@click|v-on:|x-on:|ng-click|wire:click|aria-disabled|tabindex|hidden|download)/.test(k))){
  const label=n.childNodes.filter(c=>c.nodeName==='#text').map(c=>c.value).join('').trim()
  // Unrendered template directives are not customer-facing labels.
  if(label&&!/\{[%{]|<%|back to top|scroll to top/i.test(label))add(emptyLink(at,label.slice(0,80)))
 }
 if((n.tagName==='button'||n.tagName==='a'&&a.has('href'))&&!nameAttrs.some(k=>a.has(k))){
  const children=n.childNodes.filter(c=>c.nodeName!=='#comment'&&(c.nodeName!=='#text'||c.value.trim()))
  if(children.length&&children.every(c=>c.attrs?.some(x=>x.name==='aria-hidden'&&x.value==='true')||c.tagName==='svg'&&!c.attrs.some(x=>nameAttrs.includes(x.name))&&!c.childNodes.some(d=>['title','desc','text','foreignObject','g'].includes(d.tagName))))add(row(at,n.tagName,a.get('id')||n.tagName))
 }
}
