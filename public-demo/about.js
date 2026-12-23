const form=document.querySelector('#feedback-form')
const note=document.querySelector('#report-note')
form.addEventListener('submit',event=>{
  event.preventDefault()
  const fields=new FormData(form)
  const title=fields.get('title').trim()
  const body=fields.get('body').trim()
  const area=fields.get('area')
  if(title.length<5||body.length<12){
    note.textContent='Add a short title and a few more details about what happened.'
    return
  }
  const target=new URL(form.action)
  target.searchParams.set('title','['+area+'] '+title)
  const quote=body.split(/\r?\n/).map(line=>'    '+line).join('\n')
  target.searchParams.set('body','Mr Bugsy website report for @ishaanv1709\n\n**Area** '+area+'\n\n'+quote+'\n')
  if(target.href.length>7500){
    note.textContent='Please shorten the description to fit the GitHub link.'
    return
  }
  note.textContent='Finish on GitHub by choosing Create. Your report hasn’t been submitted yet.'
  window.location.assign(target.href)
})
