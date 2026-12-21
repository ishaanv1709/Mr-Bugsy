import {disposableProof} from './ownership.js'
import {browserExecutable} from '../browser.js'
import {chromium} from 'playwright'
export async function ownershipScreens(){
 const evidence=await disposableProof()
 const content=[{type:'text',text:JSON.stringify(evidence)}]
 const browser=await chromium.launch({executablePath:browserExecutable(),headless:true})
 try{
  const page=await browser.newPage({viewport:{width:740,height:440},offline:true})
  for(const key of ['before','scoped']){
   const state=evidence[key]
   await page.setContent('<style>body{font:20px system-ui;padding:30px;background:#102624;color:#f4faeb}p{border-bottom:1px solid #476055;padding-bottom:8px}</style><small>MR BUGSY / SYNTHETIC INVOICE / '+key.toUpperCase()+'</small><h2>Can A see B’s invoice? '+state.aSeesB+'</h2>'+state.rows.map(r=>'<p>Viewer '+r.viewer+' · Owner '+r.owner+' · Marker '+r.marker+' · '+(r.seen?'Visible':'Hidden')+'</p>').join(''))
   content.push({type:'image',mimeType:'image/png',data:(await page.screenshot()).toString('base64')})
  }
 }finally{await browser.close()}
 return {content,structuredContent:evidence}
}
