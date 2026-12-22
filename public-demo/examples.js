const root=document.getElementById('examples')
const select=id=>root.querySelector('#'+id)
const project=select('example-project'),kind=select('example-kind'),list=select('example-list')
const blocker=select('example-blocker')
const filters={
 baseline:c=>c.before!=='new',
 added:c=>c.before==='new',
 missed:c=>c.before!=='new'&&['absent','unknown'].includes(c.after),
 gained:c=>c.before==='unknown'&&['different','consistent'].includes(c.after),
 unknown:c=>c.after==='unknown',
 different:c=>c.after==='different',
 all:()=>true
}
async function start(){
 const response=await fetch('/examples.json')
 if(!response.ok)throw Error()
 const {projects,intro,scope}=await response.json()
 select('example-intro').textContent=intro
 select('example-scope').textContent=scope
 for(const p of projects)project.add(new Option(p.project,p.project))
 let visible=10
 function render(){
  let rows=projects.filter(p=>!project.value||p.project===project.value).flatMap(p=>p.cases.filter(filters[kind.value]).map(c=>({p,c})))
  const show=kind.value==='unknown'
  select('example-reasons').hidden=!show
  if(show){
   const reasons=new Map()
   for(const {c} of rows)reasons.set(c.reason,(reasons.get(c.reason)??0)+1)
   const chosen=blocker.value
   blocker.replaceChildren(new Option('All reasons',''))
   for(const [reason,n] of [...reasons].sort((a,b)=>b[1]-a[1]))blocker.add(new Option(n+' · '+reason,reason))
   if(reasons.has(chosen)){
    blocker.value=chosen
    rows=rows.filter(({c})=>c.reason===chosen)
   }
  }
  const data=projects.filter(p=>!project.value||p.project===project.value)
  const sum=key=>data.reduce((n,p)=>n+p.stats[key],0)
  select('example-summary').textContent='Same examples · '+sum('before')+' → '+sum('after')+' of '+sum('original')+' completed. Whole index · '+sum('compared')+' of '+sum('eligible')+' completed across '+sum('files')+' files.'
  select('example-count').textContent=rows.length+' examples'
  list.replaceChildren()
  for(const {p,c} of rows.slice(0,visible)){
   const row=document.createElement('li'),link=document.createElement('a'),note=document.createElement('span')
   const [path,line]=c.site.split(':')
   link.href='https://github.com/'+p.project+'/blob/'+p.revision+'/'+path.split('/').map(encodeURIComponent).join('/')+'#L'+line
   link.textContent=p.project+' / '+c.symbol+' · line '+line
   const why=[c.reason,c.testMocks,c.environment].filter(Boolean).join(' · ')
   note.textContent=(c.before==='new'?'New example':c.before)+' → '+c.after+(why?' · '+why:'')
   row.append(link,note)
   list.append(row)
  }
  select('example-more').hidden=visible>=rows.length
 }
 blocker.onchange=()=>{visible=10;render()}
 project.onchange=kind.onchange=()=>{blocker.value='';visible=10;render()}
 select('example-more').onclick=()=>{visible+=25;render()}
 render()
}
start().catch(()=>{select('example-intro').textContent='The example records could not load. Open the downloadable report below.'})

async function decisionProof(){
 const r=await fetch('/behavior-proof.json')
 if(!r.ok)return
 const proof=await r.json()
 const panel=select('decision-proof'),output=select('decision-results')
 if(!panel||proof.symbol!=='median'||JSON.stringify(proof.args)!=='[[1,3,5,7]]'||proof.observed.length!==4)return
 panel.hidden=false
 const buttons=panel.querySelectorAll('[data-median]')
 for(const button of buttons)button.onclick=()=>{
  for(const option of buttons)option.setAttribute('aria-pressed',String(option===button))
  const choice=Number(button.dataset.median)
  const count=proof.observed.filter(o=>o.actual===choice).length
  const summary=document.createElement('p'),list=document.createElement('ul')
  summary.textContent=count+' of '+proof.observed.length+' helpers returned your choice of '+choice+'. '+proof.question
  for(const item of proof.observed){
   const [path,line]=item.site.split(':')
   const li=document.createElement('li'),a=document.createElement('a')
   a.href='https://github.com/'+proof.project+'/blob/'+proof.revision+'/'+path.split('/').map(encodeURIComponent).join('/')+'#L'+line
   a.textContent=path.split('/').at(-1)+' · line '+line
   li.append(a,' returned '+item.actual)
   list.append(li)
  }
  output.replaceChildren(summary,list)
 }
}
decisionProof().catch(()=>{})

async function latestResults(){
 const picker=select('latest-project'),detail=select('latest-detail')
 try{
  const group=select('latest-group')
  const [replay48,fresh49]=await Promise.all(['replay48','fresh49'].map(async name=>{
   const res=await fetch('/'+name+'.json')
   if(!res.ok)throw Error()
   return (await res.json()).projects
  }))
  let projects
  function switchGroup(){
   projects=group.value==='fresh49'?fresh49:replay48
   picker.replaceChildren()
   for(const p of projects)picker.add(new Option(p.project,p.project))
   if(group.value==='replay48')picker.value='evidence-dev/evidence'
   select('latest-download').href='/'+group.value+'.json'
   render()
  }
  function render(){
   const p=projects[picker.selectedIndex]
   detail.replaceChildren()
   function show(tag,text){
    const el=document.createElement(tag)
    el.textContent=text
    detail.append(el)
    return el
   }
   show('strong',p.eligible?p.before+' → '+p.after+' of '+p.eligible+' completed':'No supported examples linked')
   show('p',p.added+' newly completed · '+p.lost+' lost · '+p.changed+' changed outcomes · '+p.different+' differing · '+p.unknown+' unresolved')
   if(p.project==='evidence-dev/evidence')show('p','This run includes two previously omitted translation files from the same commit.')
   if(p.sample){
    const {site,symbol,status}=p.sample
    const path=site.slice(0,site.lastIndexOf(':')),line=site.slice(site.lastIndexOf(':')+1)
    const link=show('a',symbol+' · '+(status==='different'?'different in isolation, verify in the app':'matched the test')+' ↗')
    link.href='https://github.com/'+p.project+'/blob/'+p.revision+'/'+path.split('/').map(encodeURIComponent).join('/')+'#L'+line
   }
   if(p.top)show('p','Most common blocker · '+p.top[0]+' ('+p.top[1]+')')
   if(!p.eligible)show('p','We could not pair a supported test with its source. This project has no demonstrated coverage.')
  }
  group.addEventListener('change',switchGroup)
  picker.disabled=false
  picker.addEventListener('change',render)
  switchGroup()
 }catch{detail.textContent='The comparison could not load. Use the full report below.'}
}
latestResults()

async function orderProof(){
 const input=select('order-input'),detail=select('order-detail')
 try{
  const res=await fetch('/interface50.json')
  if(!res.ok)throw Error()
  const {order,projects}=await res.json()
  const rows=order.filter(r=>r.project==='hackmdio/codimd'&&r.helper==='parseHistoryToArray'&&r.input.length===2)
  if(!rows.length)throw Error()
  rows.forEach((r,i)=>input.add(new Option(r.input.join(', '),String(i))))
  function render(){
   const r=rows[input.selectedIndex]
   const returned=r.positions.map(i=>r.input[i]??'(changed)')
   const title=document.createElement('strong'),note=document.createElement('p'),link=document.createElement('a')
   title.textContent=r.input.join(', ')+' → '+returned.join(', ')
   note.textContent=JSON.stringify(returned)===JSON.stringify(r.input)?'The original order survived this conversion.':'These IDs changed places. If the UI must preserve insertion order, store the ordered IDs separately and rerun this input.'
   link.href='https://github.com/'+r.project+'/blob/'+r.revision+'/'+r.site.replace(/:(\d+)$/,'#L$1')
   link.textContent='Inspect '+r.helper+' ↗'
   detail.replaceChildren(title,note,link)
  }
  input.disabled=false
  input.selectedIndex=rows.findIndex(r=>r.input[0]==='10')
  input.addEventListener('change',render)
  render()
  const selectProject=select('interface-project'),summary=select('interface-summary')
  try{
   const extra=await (await fetch('/fresh51.json')).json()
   const all=projects.concat(extra.projects)
   for(const [index,p] of all.entries())selectProject.add(new Option((index<projects.length?'Follow-up · ':'Fresh · ')+p.project,p.project))
   function show(){
    const p=all[selectProject.selectedIndex]
    summary.textContent='Project assertions completed: '+p.before+' → '+p.after+'. '+p.unknown+' unresolved. '+(p.after===0?'No demonstrated authored coverage. ':'')+'Separately, '+p.generated+' generated UI examples ran across '+p.sites+' helper locations. '+p.questions+' suggested rules need confirmation.'
   }
   selectProject.disabled=false
   selectProject.value='frappe/helpdesk'
   selectProject.addEventListener('change',show)
   show()
  }catch{summary.textContent='Open the reports above to compare projects.'}
 }catch{detail.textContent='Open the ten-project follow-up to view the recorded results.'}
}
orderProof()

async function workspaceResults(){
 const picker=select('workspace-project'),detail=select('workspace-detail')
 try{
  const group=select('workspace-group')
  const data=await Promise.all([...group.options].map(async option=>{
   try{
    const res=await fetch('/'+option.value+'.json')
    if(!res.ok)throw Error()
    const report=await res.json()
    if(!Array.isArray(report.projects)||!report.totals)throw Error()
    return report
   }catch{
    option.disabled=true
    option.text+=' (unavailable)'
    return null
   }
  }))
  const initial=new URL(location.href).searchParams
  const index=[...group.options].findIndex((opt,i)=>opt.value===initial.get('run')&&data[i])
  group.selectedIndex=index>=0?index:data.findIndex(Boolean)
  if(group.selectedIndex<0)throw Error()
  let projects,totals
  function switchGroup(){
   projects=data[group.selectedIndex].projects
   totals=data[group.selectedIndex].totals
   picker.replaceChildren(new Option('All '+projects.length+' projects',''))
   for(const p of projects)picker.add(new Option(p.project,p.project))
   select('workspace-download').href='/'+group.value+'.json'
   render()
  }
  function render(){
   const p=projects.find(x=>x.project===picker.value)??totals
   const proof=new URL(location.pathname,location.origin)
   proof.hash='workspace-results'
   proof.searchParams.set('run',group.value)
   if(p.project)proof.searchParams.set('project',p.project)
   select('workspace-copy').dataset.url=proof.href
   select('workspace-copy').textContent='Copy result link'
   detail.replaceChildren()
   function line(tag,message){
    const el=document.createElement(tag)
    el.textContent=message
    detail.append(el)
    return el
   }
   line('strong',p.before+' → '+p.after+' completed comparisons')
   if(!p.project){
    const before=projects.filter(x=>x.before>0).length,after=projects.filter(x=>x.after>0).length
    line('p','Projects with completed comparisons went from '+before+' to '+after+' out of '+projects.length+'.')
    const gain=projects.slice().sort((a,b)=>(b.after-b.before)-(a.after-a.before))[0]
    const empty=projects.find(x=>!x.after)
    function jump(project,label){
     const button=line('button',label+' '+project.project)
     button.type='button'
     button.className='workspace-jump'
     button.addEventListener('click',()=>{picker.value=project.project;render();picker.focus()})
    }
    if(gain.after>gain.before)jump(gain,'Explore the largest gain in')
    if(empty)jump(empty,'See a coverage gap in')
   }
   if(!p.after)line('p','No authored coverage demonstrated for this project.')
   if(p.testFiles!==undefined)line('p',p.testFiles+' candidate test files. '+p.parseErrors+' could not be parsed.')
   if(!p.after&&p.testFiles!==undefined)line('p',!p.testFiles?'Open the folder containing the JS or TS tests and source together.':p.parseErrors?'Check the test compiler and run the original suite.':'Ask your agent to trace an active test to its imported helper. Browser interactions can require the original runner.')
   if(p.priorUnknown)line('p',p.recovered+' of '+p.priorUnknown+' earlier unknowns now run. '+p.still+' remain unresolved from that group.')
   line('p',p.newlyCompleted+' new comparisons · '+p.lost+' lost · '+p.changed+' changed · '+p.excluded+' excluded by test markers · '+p.removed+' other removals')
   if(p.unknown)line('p',p.unknown+' examples still need evidence.')
   if(p.different)line('p',p.different+' results differ. Reproduce these in the original test environment before changing the app.')
   for(const item of p.transitions??[]){
    const link=line('a',item.before+' to '+item.after+' at '+item.site)
    link.href='https://github.com/'+p.project+'/blob/'+p.revision+'/'+item.site.replace(/:(\d+)$/,'#L$1')
   }
   for(const loss of p.lostEvidence??[]){
    const link=line('a','Earlier result was '+loss.status+'. Check '+loss.site+' ('+loss.reason+').')
    link.href='https://github.com/'+p.project+'/blob/'+p.revision+'/'+loss.site.replace(/:(\d+)$/,'#L$1')
   }
   if(p.note)line('p',p.note)
   if(p.top)line('p','Most frequent blocker · '+p.top[0]+' ('+p.top[1]+')')
   function cases(key){
    if(p.project)return p[key]
    return projects.flatMap(project=>(project[key]??[]).map(row=>({...row,project:project.project,revision:project.revision})))
   }
   for(const [label,items] of [['Newly completed',cases('evidence')],['Reproduce first',cases('differences')],['Still unresolved',cases('remaining')]]){

    if(!items?.length)continue
    const panel=line('details','')
    panel.className='case-list'
    const summary=document.createElement('summary')
    summary.textContent=label+' ('+items.length+')'
    const search=document.createElement('input')
    search.type='search'
    search.placeholder='Find a project, helper, file or reason'
    search.setAttribute('aria-label','Filter '+label.toLowerCase())
    const list=document.createElement('ol')
    const count=document.createElement('small')
    count.setAttribute('role','status')
    const more=document.createElement('button')
    more.type='button'
    more.className='workspace-jump'
    more.textContent='Show more'
    panel.append(summary,search,count,list,more)
    function display(limit){
     const q=search.value.trim().toLowerCase()
     const matches=items.filter(r=>[r.project,r.site,r.symbol,r.reason,r.before,r.after,r.id].join(' ').toLowerCase().includes(q))
     list.replaceChildren()
     for(const r of matches.slice(0,limit)){
      const li=document.createElement('li')
      const a=document.createElement('a')
      a.href='https://github.com/'+(r.project??p.project)+'/blob/'+(r.revision??p.revision)+'/'+r.site.split('/').map(encodeURIComponent).join('/').replace(/%3A(\d+)$/,'#L$1')
      a.textContent=(r.project?r.project+' / ':'')+r.symbol+' / '+r.site
      const reason=document.createElement('div')
      reason.textContent=r.reason??(r.before?r.before+' to '+r.after:'Output differed in isolation. Run this test with its original setup.')
      li.append(a,reason)
      list.append(li)
     }
     count.textContent=matches.length?'Showing '+list.children.length+' of '+matches.length:'No matching examples'
     more.hidden=matches.length<=limit
    }
    panel.addEventListener('toggle',()=>{if(panel.open)display(5)})
    search.addEventListener('input',()=>display(5))
    more.addEventListener('click',()=>display(list.children.length+10))
   }
   if(p.example){
    const {site,symbol,status}=p.example
    const link=line('a',symbol+' · '+(status==='different'?'verify this difference':'open the matched test')+' ↗')
    link.href='https://github.com/'+p.project+'/blob/'+p.revision+'/'+site.replace(/:(\d+)$/,'#L$1')
   }
  }
  picker.disabled=false
  picker.addEventListener('change',render)
  group.addEventListener('change',switchGroup)
  switchGroup()
  if(index>=0&&projects.some(x=>x.project===initial.get('project'))){
   picker.value=initial.get('project')
   render()
  }
  const copy=select('workspace-copy')
  copy.disabled=false
  copy.addEventListener('click',async()=>{
   const target=copy.dataset.url
   try{
    await navigator.clipboard.writeText(target)
    if(target===copy.dataset.url)copy.textContent='Link copied'
   }catch{
    if(target===copy.dataset.url){
     history.replaceState(null,'',target)
     copy.textContent='Copy the address bar link'
    }
   }
  })
 }catch{detail.textContent='Open the full comparisons below for the complete results.'}
}
workspaceResults()

async function evidencePanel(name,url,draw){
 const area=document.getElementById(name+'-result')
 if(!area)return
 try{
  const response=await fetch(url)
  if(!response.ok)throw Error()
  const put=(text,link)=>{
   const p=document.createElement('p')
   const item=link?document.createElement('a'):p
   if(link){item.href=link;p.append(item)}
   item.textContent=text
   area.append(p)
  }
  const picker=(id,options,display)=>{
   const el=document.getElementById(id)
   el.replaceChildren(...options.map((x,i)=>new Option(x,String(i))))
   el.onchange=()=>{area.replaceChildren();display(Number(el.value))}
   el.onchange()
  }
  draw(await response.json(),put,picker)
 }catch{area.textContent='Results could not load. Use the download or reproduction link below.'}
}
evidencePanel('obs','/observe63.json',(data,put,picker)=>{
 const group=document.getElementById('obs-group')
 group.onchange=()=>{
  const set=data[group.value]
  picker('obs-project',set.map(x=>x.project),i=>{
   const {project,revision,before:b,after:a}=set[i]
   put(project+' · '+a.files+' indexed files · '+a.tests+' candidate test files')
   put('0.22.8 → 0.23.0 · Project comparisons '+b.authored+' → '+a.authored+' · Generated rule checks '+b.generated+' → '+a.generated+' · New repeated observations '+a.observations)
   put(a.different+' project disagreements · '+a.unknown+' unresolved examples · '+a.disagreements+' generated rules to confirm.'+(a.limited?' Sampling budget reached.':''))
   const r=a.example
   if(!r){put('No completed generated example. A native test or fixture is needed to establish more behavior here.');return}
   put(r.symbol+'('+r.args.map(x=>JSON.stringify(x)).join(', ')+') → '+(r.display??JSON.stringify(r.actual)))
   if(r.rule)put('Proposed rule · '+r.rule)
   put('Confirm the intended outcome with the owner before treating a change as a defect.')
   const [path,line]=r.site.split(':')
   put(r.site,'https://github.com/'+project+'/blob/'+revision+'/'+path+'#L'+line)
  })
 }
 group.onchange()
})
evidencePanel('history','/history62.json',({cases},put,picker)=>{
 picker('history-case',cases.map(c=>c.title),i=>{
  const c=cases[i],k=c.counts,base='https://github.com/'+c.project
  put(c.project+' · '+k.recovered+' different → consistent · '+k.regressed+' consistent → different')
  put(k.consistent+' matched both times · '+k.different+' differed both times · '+k.unverified+' unverified')
  put(c.note)
  const r=c.rows.find(x=>x.state==='recovered')
  if(r){
   const [path,line]=r.site.split(':')
   put(r.symbol+' · '+r.site,base+'/blob/'+c.fix+'/'+path+'#L'+line)
  }
  put('Review the change on GitHub',base+'/commit/'+c.fix)
 })
})

evidencePanel('native','/native64.json',({projects},put,picker)=>{
 picker('native-project',projects.map(r=>r.group+' · '+r.project),i=>{
  const r=projects[i],base='https://github.com/'+r.project+'/blob/'+r.revision+'/'
  put(r.project+' · '+r.passed+' native cases passed · '+r.blocked+' files blocked · '+r.untested+' outside budget')
  put('Earlier isolated JS/TS assertions compared: '+r.before.authored+'. These use a different unit and are kept separate.')
  if(!r.rows.length)put('No supported functional suite selected. No evidence of a pass or a product defect.')
  for(const row of r.rows){
   put(row.runner+' · '+row.file,base+row.file)
   put(row.reason||row.passed+' passed · '+(row.examples[0]||'See test source'))
   if(row.passed)put('Application module · '+row.modules[0],base+row.modules[0])
  }
 })
})
