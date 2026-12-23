const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
async function copy(b,text){
 const old=b.innerText
 try{
  await navigator.clipboard.writeText(text)
  b.innerText='Copied!'
  const detail=text.startsWith('npx -y ')?'install_copy':'prompt_copy'
  document.dispatchEvent(new CustomEvent('bugsy:activity',{detail}))
 }catch{window.prompt('Copy this text',text)}
 setTimeout(()=>b.innerText=old,1400)
}
all('.copy').forEach(b=>b.onclick=()=>copy(b,b.closest('.code').querySelector('code').textContent))
all('.switch').forEach(s=>{const buttons=[...s.querySelectorAll('.tabs button')];buttons.forEach((b,i)=>b.onclick=()=>buttons.forEach((a,j)=>{a.setAttribute('aria-pressed',i===j);s.querySelectorAll('.pane')[j].hidden=i!==j}))})
if($('#brief')){
 const update=()=>{
 const items=all('.risk input:checked')
 $('#brief').replaceChildren()
 for(const i of items){let p=document.createElement('p');p.textContent=i.dataset.detail;$('#brief').append(p)}
 if(!items.length)$('#brief').textContent='Select a question to get started.'
 $('#briefcopy').disabled=!items.length
 $('#briefcopy').onclick=()=>copy($('#briefcopy'),'Use Mr Bugsy to review this project. '+items.map(i=>i.dataset.detail).join(' ')+' Prioritize one issue. Include evidence, unknowns, the smallest fix and a retest. Ask before edits or execution.')
 }
 all('.risk input').forEach(i=>i.onchange=update);update()
}
if($('aside')){
 const links=all('aside a')
 $('aside input').oninput=e=>{for(const a of links)a.hidden=!$(a.hash).textContent.toLowerCase().includes(e.target.value.trim().toLowerCase());$('#empty').hidden=links.some(a=>!a.hidden)}
 const sync=()=>{let current=links.filter(a=>$(a.hash).getBoundingClientRect().top<140).pop()||links[0];if(innerHeight+scrollY>=document.body.scrollHeight-3)current=links.at(-1);links.forEach(a=>a===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))}
 addEventListener('scroll',sync,{passive:true});sync()
}
if($('#projects'))fetch('/native64.json').then(r=>r.json()).then(({projects})=>{
 const el=$('#projects'),out=$('#results')
 projects.forEach(({project},i)=>el.add(new Option(project,String(i))))
 el.selectedIndex=Math.max(0,projects.findIndex(p=>p.project==="frappe/hrms"))
 el.onchange=()=>{
 const r=projects[el.value]
 out.textContent=r.passed+' cases passed · '+r.blocked+' files blocked · '+r.untested+' outside the sample'
 if(!r.rows.length)out.textContent='No supported functional suite selected. This project remains unverified.'
 if(!r.rows.length)return
 const example=r.rows.find(row=>row.examples.length)
 const summary=document.createElement('p')
 summary.textContent=example?'Example · '+example.examples[0].replace(/^test_/,'').replaceAll('_',' '):r.passed?'See the project’s test files for the exact behavior covered.':'The runner could not verify these files. This does not establish a product defect.'
 const details=document.createElement('details'),label=document.createElement('summary')
 label.textContent='Inspect file evidence'
 details.append(label);out.append(summary,details)
 for(const row of r.rows){
 const p=document.createElement('p'),a=document.createElement('a')
 a.textContent=row.file;a.href='https://github.com/'+r.project+'/blob/'+r.revision+'/'+row.file
 p.append(a,' — '+(row.reason||row.passed+' passed · '+row.modules[0]));details.append(p)
 }}
 el.onchange()
}).catch(()=>$('#results').textContent='Could not load results. Open the download below.')
if($('.modes')){
 const answers=[Array.from($('.answer').children,x=>x.innerHTML),['What if a customer retries a payment?','The confirmation screen timed out. The payment provider still shows a completed order.','<b>Next step</b> Check the existing order before accepting another payment.'],['Can one workspace see another’s files?','The public page shows a workspace selector. That alone cannot establish who can read the files.','<b>Next step</b> Review the server’s access rules and request evidence from staging.']]
 const modes=all('.modes button')
 modes.forEach((btn,i)=>btn.onclick=()=>{
 const panel=$('.answer')
 panel.classList.remove('reveal')
 void panel.offsetWidth
 panel.classList.add('reveal')
 modes.forEach(b=>b.setAttribute('aria-pressed',b===btn))
 answers[i].forEach((text,j)=>$('.answer').children[j].innerHTML=text)
 })
}

if($('#prompt-search')){
 const filter=$('#prompt-search')
 const rows=all('#prompts [data-tool]')
 filter.oninput=()=>{
  const q=filter.value.toLowerCase().trim().split(/\s+/)
  let count=0
  for(const row of rows){
   const content=(row.parentElement.querySelector('h3').textContent+' '+row.textContent).toLowerCase()
   row.hidden=!q.every(word=>content.includes(word))
   if(!row.hidden)count++
  }
  all('.prompt-group').forEach(group=>group.hidden=!group.querySelector('details:not([hidden])'))
  $('#prompt-count').textContent=count?count+' of 26 examples':'No matches. Try a different word.'
 }
 const reveal=()=>{
  if(!location.hash.startsWith('#tool-'))return
  const row=document.getElementById(location.hash.slice(1))
  if(!row)return
  filter.value=''
  filter.oninput()
  row.open=true
  row.scrollIntoView()
 }
 window.addEventListener('hashchange',reveal)
 reveal()
}
