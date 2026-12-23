const hero=document.querySelector('.dawn')
const $=q=>hero.querySelector(q), all=q=>[...hero.querySelectorAll(q)]
const samples=[
  {
    title:'No invite option after signup',
    observed:'The homepage promises team collaboration. After signup, the only action in the empty workspace is “Create a project”. There’s no way to invite a teammate from that screen.',
    fix:'Add “Invite a teammate” to the empty workspace and show whether the invitation was sent.',
    verify:'Start with a new workspace. Invite a teammate before creating a project and confirm they can join.'
  },
  {
    title:'Payment cleared. Enrollment failed.',
    observed:'In the course demo, checkout records the payment. Enrollment times out. When the service recovers, the course is still locked because there’s no saved job to retry.',
    fix:'Save the enrollment request with the paid order. Retry it using the same order ID and show “Preparing your course” until access is ready.',
    verify:'Repeat the timeout in the demo. After recovery, the student should be able to open lesson one with a single payment.'
  },
  {
    title:'Team B can read Team A’s invoice',
    observed:'In this example, an invoice belongs to Team A. A member of Team B can see the billing details even though they don’t belong to Team A.',
    fix:'Have the server check membership and billing permissions for the invoice’s workspace before returning any details.',
    verify:'With sample accounts, confirm the billing admin on Team A can still read the invoice and the member of Team B sees no invoice data.'
  }
]
function landscape(){
 let seed=43;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 let html='<svg viewBox="0 0 1440 800" preserveAspectRatio="none" shape-rendering="crispEdges">'
 for(let j=0;j<10;j++){
 const x=j%2?1080+rand()*315:-130+rand()*300,y=116+rand()*420
 html+='<g class="cloud" transform-origin="center"><path fill="#fffdf1" opacity=".68" transform="translate('+x+' '+y+') scale('+(0.5+rand())+')" d="M0 0h24v-8h19v-12h20v-11h31v7h10v11h17v6h35v7z"/></g>'
 }
 for(let k=0;k<3;k++) {
 let h=x=>Math.round((643+56*k-(106-18*k)*Math.pow(Math.abs(x-720)/720,1.35)+19*Math.cos(x/51+k*7)+16*Math.sin(x/96+2*k))/5)*5
 let path='M0 810'
 for(let x=0;x<=1445;x+=5)path+='V'+h(x)+'h5'
 html+='<path d="'+path+'V810Z" fill="'+['#acbfc1','#668f80','#326652'][k]+'"/>'
 for(let x=0;x<1440;x+=4){
 let size=(0.3+rand())*(k+1)*(0.38+Math.pow(Math.abs(x-720)/720,4)*2)
 if(k===0||rand()<.27)continue
 html+='<path d="M-4 0v-3h1v-4h1v-4h1v-5h2v5h1v4h1v4h1v3Z" transform="translate('+x+' '+(h(x)+4)+') scale('+size.toFixed(1)+')" fill="'+['','#668f80','#326652'][k]+'"/>'
 }
 }
 for(let x=0;x<1450;x+=5){
 let y=Math.round((762-65*Math.pow(Math.abs(x-720)/720,2)+12*Math.sin(x*.009)+rand()*9)/5)*5
 html+='<path fill="#193e32" d="M'+x+' '+y+'h5v150h-5z"/>'
 if(rand()<.26)html+='<path fill="'+(rand()>.5?'#ff9441':'#fffbb6')+'" d="M'+x+' '+(y-6)+'h5v5h-5z"/>'
 }
 return html+'<g class="bird" fill="none" stroke="#293d44" stroke-width="3"><path d="M107 246h6v4h5v4h6v-4h5v-4h6M138 222h6v4h5v-4h7M1190 384h6v4h6v-4h6"/></g></svg>'
}

$('.dawn-sky').innerHTML=landscape()
const root=$('.track'), mesh=$('.mesh'), motion=matchMedia('(prefers-reduced-motion: reduce)')
const cycle=$('#cycle'), dialog=$('dialog'), inputs=all('.input')
let current=0, paused=motion.matches, clock

function wire(){
 const {x,y,width:w}=root.getBoundingClientRect(),sm=matchMedia('(max-width:720px)').matches
 const end=$('.finding').getBoundingClientRect(),mid=$('.sun').getBoundingClientRect(),cx=mid.x+mid.width/2-x,cy=mid.y+mid.height/2-y
 function make(d,j){const one=css=>'<path class="'+css+'" d="'+d+'" pathLength="100"/>';return '<g class="'+(j===current||j===3?'on':'')+'">'+one('cable')+one('basewire')+one('lit')+one('run')+one('run pulse')+'</g>'}
 mesh.innerHTML=all('.input').map((b,i)=>{
 const r=b.getBoundingClientRect(),a=sm?r.x-x+r.width/2:r.right-x,t=sm?r.bottom-y:r.y-y+r.height/2
 return make(sm?'M'+a+' '+t+' C'+a+' 95 '+cx+' 63 '+cx+' '+cy:'M'+a+' '+t+' H'+w*.26+' C'+w*.36+' '+t+' '+w*.32+' '+cy+' '+w*.42+' '+cy+' H'+cx,i)
 }).join('')+make('M'+cx+' '+cy+(sm?' V'+(end.y-y):' H'+(end.x-x)),3)
}

function select(index){
  current=index
  inputs.forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
  $('.finding h2').textContent=samples[index].title
  $('.label').textContent='Sample · '+inputs[index].textContent.trim()
  all('.finding h2,.label').forEach(el=>el.getAnimations().forEach(a=>{a.currentTime=0;a.play()}))
  all('.mesh g').forEach((g,i)=>g.classList.toggle('on',i===inputs.length||index===i))
  clearTimeout(clock)
  $('.tick')?.remove()
  if(!paused&&!document.hidden&&!dialog.open){
    $('.finding').insertAdjacentHTML('beforeend','<span class="tick"></span>')
    clock=setTimeout(()=>select((current+1)%samples.length),5000)
  }
}
function update(stop){
  paused=stop
  hero.classList.toggle('hold',stop)
  cycle.innerHTML=stop?'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v16l13-8z"/></svg>':'<svg viewBox="0 0 14 14" fill="currentColor"><rect x="3" y="2" width="3" height="10" rx=".8"/><rect x="8" y="2" width="3" height="10" rx=".8"/></svg>'
  cycle.setAttribute('aria-label',stop?'Play sample findings':'Pause sample findings')
  cycle.title=cycle.getAttribute('aria-label')
  $('.finding h2').setAttribute('aria-live',stop?'polite':'off')
}
cycle.onclick=()=>{update(!paused);select(current)}
inputs.forEach((b,j)=>b.onclick=()=>{update(true);select(j)})
const proof=$('.proof-link')
function freeze(){
  if(paused)return
  update(true)
  clearTimeout(clock)
  $('.tick')?.remove()
}
proof.addEventListener('pointerenter',freeze)
proof.addEventListener('focus',freeze)
proof.onclick=()=>{
  freeze()
  const sample=samples[current]
  $('dialog .cap span').textContent='Illustrative example · '+inputs[current].textContent.trim()
  $('#evidence-title').textContent=sample.title
  all('dd').forEach((row,i)=>row.textContent=[sample.observed,sample.fix,sample.verify][i])
  $('dialog a').hidden=current!==1
  dialog.showModal()
}
$('.dismiss').onclick=()=>dialog.close()
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(clock);else if(!paused)select(current)})
motion.addEventListener('change',()=>{update(motion.matches||dialog.open);select(current)})
update(paused)
select(current)
wire()
const observer=new ResizeObserver(wire)
for(const el of [root,$('.finding'),$('.sun'),$('.switches')])observer.observe(el)
document.fonts.ready.then(wire)
window.addEventListener('resize',wire)
hero.onpointermove=e=>{
  if(e.pointerType==='mouse'&&!motion.matches&&!paused)
    $('.dawn-sky').style.transform='translateX('+((e.clientX/innerWidth-.5)*18)+'px) scale(1.02)'
}
