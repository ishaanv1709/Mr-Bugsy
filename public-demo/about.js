const form=document.querySelector('#feedback-form')
const note=document.querySelector('#report-note')
form.addEventListener('submit',event=>{
  event.preventDefault()
  const fields=new FormData(form)
  const title=fields.get('title').trim()
  const body=fields.get('body').trim()
  const area=fields.get('area')
  const request=area==='Feature request'
  if(title.length<5||body.length<12){
    note.textContent=request?'Add a title of at least 5 characters and at least 12 characters of detail.':'Add a short title and a few more details about what happened.'
    return
  }
  const target=new URL(form.action)
  target.searchParams.set('title','['+area+'] '+title)
  const quote=body.split(/\r?\n/).map(line=>'    '+line).join('\n')
  target.searchParams.set('body',(request?'Mr Bugsy feature request for @ishaanv1709':'Mr Bugsy website report for @ishaanv1709\n\n**Area** '+area)+'\n\n'+quote+'\n')
  if(target.href.length>7500){
    note.textContent='Please shorten the description to fit the GitHub link.'
    return
  }
  note.textContent='Finish on GitHub by choosing Create. Your '+(request?'request':'report')+' hasn’t been submitted yet.'
  window.location.assign(target.href)
})
