import {controls} from '../fixture/controls.mjs'
import {readInvoice,deliveryMessage} from '../fixture/invoice.mjs'
import * as original from '../fixture/original.mjs'
import recorded from '../fixture/stages.mjs'
export default function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='GET')return res.status(405).json({error:'GET only'})
 const records=[{tenantId:'A',id:1,marker:'sample'}]
 const observe=read=>({owner:read(records,{tenantId:'A'},1)==='sample',otherDenied:read(records,{tenantId:'B'},1)===null})
 const live={original:observe(original.readInvoice),repaired:observe(readInvoice),pending:[original.deliveryMessage('queued'),deliveryMessage('queued')],controls:{}}
 for(const [name,check] of Object.entries(controls)){
  try{check();live.controls[name]='passed'}catch{live.controls[name]='failed'}
 }
 const ok=live.original.owner&&!live.original.otherDenied&&live.repaired.owner&&live.repaired.otherDenied&&live.pending[1]==='queued'&&Object.values(live.controls).every(v=>v==='passed')
 return res.status(ok?200:500).json({scope:'Disposable records. Live handler checks below. Full browser and recovery counts are recorded from the CLI.',live,recorded})
}
