// Match references against the same document, retaining visible markup locations.
// Dynamically mounted targets still require a rendered check.
export function documentOutcomes(doc,page,add){
 const ids=new Map(),links=[],labels=[],stack=[doc]
 const at=n=>page.url+':'+n.sourceCodeLocation.startLine
 const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value
 const text=n=>['script','style','template'].includes(n.tagName)?'':n.value??n.childNodes?.map(text).join(' ')??''
 for(const n of stack){
  if(['script','style','template','noscript'].includes(n.tagName))continue
  for(const child of n.childNodes||[])stack.push(child)
  if(!n.sourceCodeLocation)continue
  const id=attr(n,'id')||(n.tagName==='a'&&attr(n,'name'))
  if(id){if(!ids.has(id))ids.set(id,[]);ids.get(id).push(n)}
  if(['hidden','onclick','onmousedown','data-bs-toggle','data-toggle','hx-get','download'].some(k=>attr(n,k)!=null))continue
  if(n.tagName==='a'&&/^#[^#!/?]/.test(attr(n,'href')||''))links.push(n)
  if(n.tagName==='label'&&attr(n,'for'))labels.push(n)
 }
 for(const n of [...links,...labels]){
  const link=n.tagName==='a'
  let id=link?attr(n,'href').slice(1):attr(n,'for')
  if(link)try{id=decodeURIComponent(id)}catch{continue}
  if(id==='top'||id.startsWith(':~:')||id.includes('{')||id.length>100)continue
  const label=(attr(n,'aria-label')||text(n)).trim().replace(/\s+/g,' ').slice(0,85)
  if(!label)continue
  const targets=ids.get(id)||[]
  if(targets.length===1)continue
  if(!link&&targets.length>1&&!page.status)continue // local HTML already checks repeated IDs
  const target=link?'section':'form control'
  add({kind:link?'ambiguous or missing section target':'ambiguous or missing label target',certainty:'needs behavior check',
   evidence:[at(n),...targets.slice(0,2).map(at)],proof:{label,target:id,matches:targets.length,identity:label+'#'+id},
   detail:'“'+label+'” references the '+target+' “'+id+'”. The sampled document has '+targets.length+' matching targets. Check after rendering.',
   fix:'Connect the '+(link?'link':'label')+' to one existing '+target+' with a unique identifier.',
   retest:link?'After the page loads, follow the link. Verify the intended section comes into view.':'Click the label and verify the intended field is focused or toggled.'})
 }
}
