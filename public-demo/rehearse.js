import {movie,sampleQuestion,distinguish,samples} from './proof/rehearsal.js'
import {disposableProof} from './proof/ownership.js'
const $=id=>document.getElementById('run-'+id)
const text=(id,message)=>{$(id).textContent=message}
const log={scope:'Disposable synthetic examples only. No network calls to customer applications.',failures:movie(),decisions:{}}
let stage=0,timer
function draw(){
 const row=log.failures[$('failure').selectedIndex]
 for(const side of ['before','recovered']){
  const state=row[side]
  const scene=state.scenes[Math.min(stage,state.scenes.length-1)]
  text(side,scene.message)
  text(side+'-detail',scene.stage+' · '+scene.effects+' effects')
  text(side+'-count',state.trials.map(t=>t.scenario+' — '+t.effects+' effects, expected '+t.expected).join('\n'))
 }
 text('advice',row.fix)
 text('phase','Step '+(stage+1)+' of '+row.before.scenes.length)
}
function pause(){clearInterval(timer)}
function restart(){pause();stage=0;draw()}
log.failures.forEach(f=>$('failure').add(new Option(f.fault,f.name)))
$('failure').onchange=restart
$('next').onclick=()=>{pause();stage=(stage+1)%log.failures[$('failure').selectedIndex].before.scenes.length;draw()}
$('play').onclick=()=>{
 restart()
 timer=setInterval(()=>{
  if(++stage>=log.failures[$('failure').selectedIndex].before.scenes.length){stage--;pause();return}
  draw()
 },1600)
}
$('ownership').onclick=async()=>{
 const r=log.invoice=await disposableProof()
 for(const side of ['before','scoped']){
  const s=r[side]
  text('invoice-'+side,'A sees B — '+s.aSeesB+' · B sees A — '+s.bSeesA)
  text('markers-'+side,s.rows.map(v=>v.viewer+' reads '+v.owner+' · '+v.marker+' · '+(v.seen?'visible':'hidden')).join('\n'))
 }
 $('invoices').hidden=false
}
function question(){
 const lens=$('lens').value
 const q=sampleQuestion(lens)
 text('question',q.best.question)
 $('answers').replaceChildren()
 text('decision',log.decisions[lens]?'Kept '+log.decisions[lens].result:'Both candidates passed the ordinary example.')
 for(const choice of q.best.choices){
  const btn=document.createElement('button')
  btn.type='button'
  btn.textContent=choice.result
  btn.onclick=()=>{
   const [prompt,a,b]=samples[lens]
   const settled=distinguish({cases:[{id:'choice',question:prompt}],candidates:[{name:'A',results:{choice:a}},{name:'B',results:{choice:b}}],answers:{choice:choice.result}})
   log.decisions[lens]={prompt,result:choice.result,candidate:settled.remaining[0]}
   text('decision','Keep '+settled.remaining[0]+' — '+choice.result+'. Saved in this report.')
  }
  $('answers').append(btn)
 }
}
$('lens').onchange=question
$('save').onclick=()=>{
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}))
 a.href=url;a.download='bugsy-rehearsal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
draw();question()
