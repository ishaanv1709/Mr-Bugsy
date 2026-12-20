for(const block of document.querySelectorAll('.code-block')){
  const code=block.querySelector('pre code');
  const head=block.querySelector('.code-head');
  if(!code||!head)continue;
  const button=document.createElement('button');
  button.type='button';
  button.textContent='Copy';
  button.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(code.textContent);button.textContent='Copied'}
    catch{button.textContent='Select text to copy'}
    setTimeout(()=>button.textContent='Copy',2200);
  });
  head.append(button);
}