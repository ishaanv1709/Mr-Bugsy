import {parseFragment} from 'parse5'

// A sampled view is evidence of what was present, never of user intent or completion.
export function interfaceReview(html,path='sample'){
  const nodes=[], ids=new Map(), issues=[]
  const root=parseFragment(html.slice(0,160000).replace(/<(\/?)Link\b/g,'<$1a'),{sourceCodeLocationInfo:true})
  function walk(node,depth,parent){
    if(depth>80||nodes.length>=3500)return ''
    if(node.nodeName==='#text')return node.value.trim().slice(0,500)
    const a=Object.fromEntries((node.attrs??[]).map(x=>[x.name,x.value]))
    const tag=node.tagName
    if(['script','style','noscript','template'].includes(tag)||'hidden' in a||a.type==='hidden'||a['aria-hidden']==='true'||/display:\s*none/i.test(a.style||''))return ''
    const el={tag,a,parent,index:nodes.length,line:node.sourceCodeLocation?.startLine}
    nodes.push(el)
    if(a.id)ids.set(a.id,el)
    el.text=(node.childNodes??[]).map(c=>walk(c,depth+1,el)).filter(Boolean).join(' ').replace(/\s+/g,' ').slice(0,2000)
    el.label=a['aria-label']||el.text||a.value||''
    el.end=nodes.length
    return el.text
  }
  walk(root,0,null)
  const inside=n=>nodes.slice(n.index+1,n.end)
  const controls=nodes.filter(n=>['a','button'].includes(n.tag)||['link','button'].includes(n.a.role)).filter(n=>!('disabled'in n.a)&&n.a['aria-disabled']!=='true')
  const any=(pattern,list=nodes)=>list.some(n=>n.end===n.index+1&&pattern.test(n.text))
  const text=nodes.map(n=>n.end===n.index+1?n.text:'').join(' ')
  const has=re=>re.test(text)||any(re)
  const add=(id,node,title,detail,acceptance,rank=65,effort='small')=>{
    if(issues.some(x=>x.id===id))return
    issues.push({id,title,detail,acceptance,rank,effort,status:'needs review',evidence:path+(node?.line?':'+node.line:'')})
  }
  const tiers=nodes.filter(n=>/^h[1-4]$/.test(n.tag)&&/^(free|basic|starter|standard|pro|team|business|enterprise|premium)( plan)?$/i.test(n.text))
  const table=nodes.some(n=>(n.tag==='table'||n.a.role==='table'||n.a.role==='grid')&&
    inside(n).filter(c=>c.tag==='tr'||c.a.role==='row').length>=2&&tiers.filter(t=>n.text.toLowerCase().includes(t.text.toLowerCase())).length>=2)
  if(tiers.length>=2&&!table)add('plan-table',tiers[0],'Compare the plans side by side','Multiple plans appear without a shared comparison table.','Show the same feature rows and allowances for every tier.',71,'medium')
  const primary=controls.filter(n=>/\b(primary|cta)\b/i.test(n.a.class??n.a.classname??'')||'data-primary'in n.a)
  if(new Set(primary.map(n=>n.a.href||n.label.toLowerCase())).size>1&&primary.some(n=>primary.some(m=>m!==n&&m.parent===n.parent&&(m.a.href||m.label)!==(n.a.href||n.label))))
    add('cta-conflict',primary[0],'Choose one primary action','Adjacent primary controls lead to different actions.','Give one action visual priority and demote the alternative.',78)
  for(const c of controls){
    if(c.a.href&&!/^#/.test(c.a.href)&&/coming soon|not yet available/i.test(c.label)&&!/waitlist|notify|preview/i.test(c.label))
      add('premature-link',c,'Separate planned features from live ones','A coming-soon control points to a destination.','Offer a labeled preview or waitlist instead of a live feature link.')
    if(/\b(subscribe|buy now|start free trial|checkout|sign up)\b/i.test(c.label)&&!any(/testimonial|rated \d|trusted by|customer story|reviews? from|\d+ customers/i,nodes.slice(Math.max(0,c.index-10),c.index)))
      add('nearby-proof',c,'Give buyers evidence near the decision','No nearby customer proof was identified before this commitment.','Show a relevant, verifiable example before the decision if available.',32)
    if(/^(permanently )?(delete|erase|remove) (all |my |this )?(workspace|account|project|files?|team|records?)/i.test(c.label)){
      const target=ids.get(c.a['aria-controls'])
      if(!target&&!/confirm|dialog/i.test((c.a['aria-haspopup']||'')+(c.a.onclick||''))&&!has(/cannot be undone|are you sure|confirm deletion/i))
        add('confirm-action',c,'Verify the confirmation step','No visible confirmation cue was linked to a destructive action. Dynamic dialogs may appear later.','In a disposable project, cancel the dialog and confirm nothing changed.',92)
      if(!has(/undo|restore|trash|recycle bin/i))add('undo-action',c,'Give people a recovery window','No visible restore or undo path was found beside a removal action.','Restore a disposable item and confirm its contents.',70,'medium')
    }
    if(c.a.href?.startsWith('#')&&c.a.href.length>1&&!ids.has(c.a.href.slice(1))&&!c.a.href.startsWith('#/'))
      add('dead-fragment',c,'Repair the section link','A same-page fragment has no matching visible id.','Follow the link and confirm focus reaches the target section.',76)
  }
  if(has(/step\s+\d+|continue to (?:payment|shipping|review)|next step/i)&&!nodes.some(n=>n.tag==='progress'||n.a.role==='progressbar'||n.a['aria-current']==='step'||/step\s+\d+\s*(?:of|\/)\s*\d+/i.test(n.text)))
    add('flow-progress',nodes[1],'Show progress through setup','A step is mentioned without a progress or total-step cue.','Show the current step and total as text or accessible progress.')
  const technical=nodes.find(n=>n.text.length<400&&/TypeError:|ReferenceError:|Unhandled Promise|ECONNREFUSED|SQLSTATE|undefined is not|cannot read propert|exception at/i.test(n.text))
  if(technical)add('technical-copy',technical,'Explain the failure in customer language','A developer diagnostic appears in the sampled UI.','Describe what was saved and give one safe next action.',86)
  const fields=nodes.filter(n=>['input','select','textarea'].includes(n.tag)&&!['submit','reset','button'].includes(n.a.type))
  for(const form of nodes.filter(n=>n.tag==='form')){
    const group=inside(form)
    if(group.filter(n=>fields.includes(n)).length>=7&&!/save (?:as )?draft|autosav|save and (?:resume|continue)|progress saved/i.test(form.text))
      add('long-form',form,'Protect long form entries','At least seven fields have no visible draft or autosave cue.','Leave halfway through, return and verify saved values.',66,'medium')
  }
  for(const f of fields){
    if(f.a['aria-invalid']==='true'){
      const labels=[f.a['aria-errormessage'],f.a['aria-describedby']].filter(Boolean).join(' ').split(/\s+/)
      const linked=labels.map(k=>ids.get(k)).some(n=>n?.text&&Math.abs(n.index-f.index)<=4)
      if(!linked)add('field-error',f,'Associate the error with its field','An invalid field has no nearby linked explanation.','Link visible error text to the input and check that it is announced.',82)
    }
    if(f.a.type==='datetime-local'&&!has(/time zone|timezone|utc|gmt|local time|[A-Z]{2,4}[DS]T\b/i))
      add('zone-label',f,'Name the scheduling time zone','A local date and time field has no visible zone cue.','Show the zone and confirm a saved time from a second locale.')
  }
  if(has(/\b(?:0 results|no results|nothing found|no matches)\b/i)&&!has(/clear (?:all )?filters|reset filters|try (?:a|another)|broaden|change (?:your )?search/i))
    add('filter-recovery',nodes[1],'Help people recover from no results','No filter reset or alternative search is visible.','Clear the active filters and show the original results.')
  const rows=nodes.filter(n=>n.tag==='tr'||n.a.role==='row')
  if(rows.length>=20&&!has(/select all|bulk|batch/i)&&!fields.some(n=>n.a.type==='checkbox'))
    add('bulk',rows[0],'Consider a bulk action','Twenty or more rows have no selection control.','Complete one repeated operation for multiple rows at once.',36,'medium')
  if(has(/account settings|manage account|close account|delete account|account preferences/i)&&!controls.some(n=>/(close|delete|remove) (my |your )?account/i.test(n.label)))
    add('delete-path',nodes[1],'Show how to close the account','No account closure control appears on this account view.','Find the closure path and cancel without changing data.',81)
  if(nodes.some(n=>n.tag==='nav'||n.a.role==='navigation')){
    const main=nodes.find(n=>n.tag==='main'||n.a.role==='main')
    if(!main)add('main-landmark',nodes[1],'Mark the main content','The navigation has no matching main landmark.','Check that a screen reader can jump directly to main.')
    if(!controls.some(n=>/^skip/i.test(n.label)&&n.a.href?.startsWith('#')&&ids.has(n.a.href.slice(1))))
      add('skip-link',nodes[1],'Skip repeated navigation','No working same-page skip link precedes the main content.','Press Tab then Enter and check that the content gets focus.')
  }
  return issues
}
