for(const block of document.querySelectorAll('.code-block')){
  const code=block.querySelector('pre code');
  const head=block.querySelector('.code-head');
  if(!code||!head||block.classList.contains('live-code'))continue;
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('aria-label','Copy '+head.querySelector('span').textContent);
  button.setAttribute('aria-live','polite');
  button.textContent='Copy';
  button.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(code.textContent);button.textContent='Copied'}
    catch{const selection=window.getSelection();selection.selectAllChildren(code);button.textContent='Selected · copy manually'}
    setTimeout(()=>button.textContent='Copy',2200);
  });
  head.append(button);
}
const client=document.querySelector('#client')
if(client){
 const commands=[...document.querySelectorAll('#start .code-block')].slice(0,2)
 function choose(){commands.forEach((block,i)=>block.hidden=i!==client.selectedIndex)}
 client.addEventListener('change',choose)
 choose()
}
