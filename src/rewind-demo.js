import {compareFrames} from './rewind.js'
export function rewindDemo(){
 return compareFrames(['>=','>','>','>='].map((op,i)=>({
  revision:['approved','rewrite','form-change','repair'][i],
  files:[{path:'billing.ts',content:'export function shipping(cart:number){return cart '+op+' 50 ? 0 : 7}'},
   {path:'checkout.tsx',content:'export const Checkout=()=> <input name="phone" '+(i>=2?'required':'')+'/>'}]
 })),'shipping checkout')
}
