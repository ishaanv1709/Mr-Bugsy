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
    catch{button.textContent='Select text to copy'}
    setTimeout(()=>button.textContent='Copy',2200);
  });
  head.append(button);
}