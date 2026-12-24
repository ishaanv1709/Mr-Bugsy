{
  const app=document.getElementById('setup-app')
  function showApp(){
    for(const item of document.querySelectorAll('#setup-steps [data-app]')){
      item.hidden=item.dataset.app!==app.value
    }
  }
  app.addEventListener('change',showApp)
  window.addEventListener('pageshow',showApp)
  showApp()

  // Emphasize section headings without changing the copied prompt.
  for(const code of document.querySelectorAll('#sources pre code')){
    const lines=code.textContent.split('\n')
    code.replaceChildren()
    lines.forEach((line,index)=>{
      if(index)code.append('\n')
      const label=line.startsWith('• ')||(!line.startsWith(' ')&&lines[index+1]?.startsWith('• '))?line:null
      if(!label){code.append(line);return}
      const strong=document.createElement('strong')
      strong.textContent=label
      code.append(strong,line.slice(label.length))
    })
  }

  const tabs=[...document.querySelectorAll('#review-tabs [role="tab"]')]
  const panel=tab=>document.getElementById(tab.getAttribute('aria-controls'))
  function select(tab,focus=false){
    for(const item of tabs){
      item.setAttribute('aria-selected',item===tab)
      item.tabIndex=item===tab?0:-1
      panel(item).hidden=item!==tab
    }
    if(focus){
      tab.focus({preventScroll:true})
      history.replaceState(null,'','#'+panel(tab).id)
    }
  }
  function followHash(){
    const tab=tabs.find(t=>'#'+panel(t).id===location.hash)
    if(!tab)return
    select(tab)
    document.getElementById('sources').scrollIntoView()
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>select(tab,true))
    tab.addEventListener('keydown',event=>{
      const next={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1}[event.key]
      if(next===undefined)return
      event.preventDefault()
      select(tabs[next],true)
    })
  })
  window.addEventListener('hashchange',followHash)
  followHash()
}
