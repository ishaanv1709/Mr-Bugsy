import {compareFrames} from './rewind.js'
export function demoFrames(){
 return ['>=','>','>','>='].map((op,i)=>({
  revision:['approved','rewrite','form-change','repair'][i],
  files:[{path:'billing.ts',content:'export function shipping(cart:number){return cart '+op+' 50 ? 0 : 7}'},
   {path:'checkout.tsx',content:'export const Checkout=()=> <input name="phone" '+(i>=2?'required':'')+'/>'}]
 }))
}
export function rewindDemo(){
 return compareFrames(demoFrames(),'shipping checkout')
}
