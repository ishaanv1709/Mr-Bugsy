const run=document.querySelector('#run-live')
const result=document.querySelector('#result')
run.onclick=async()=>{
 run.disabled=true
 result.textContent='Running checks on disposable records…'
 try{
  const response=await fetch('/api/replay',{cache:'no-store'})
  if(!response.ok)throw Error('unavailable')
  const {live,recorded}=await response.json()
  result.textContent='Live sample · Other customer denied after repair: '+(live.repaired.otherDenied?'yes':'no')+'. Delivery: '+live.pending.join(' → ')+'. '+Object.entries(live.controls).map(pair=>pair.join(' · ')).join('. ')+'. Recorded full CLI runs: '+recorded.map(r=>r.counts.passed+'/'+(r.counts.passed+r.counts.failed+r.counts.unknown)).join(' → ')+'.'
 }catch{result.textContent='Live sample unavailable. Open the saved reports below or run the packaged proof.'}
 finally{run.disabled=false}
}
