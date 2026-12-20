export * from './base.mjs'
import {business as original} from './base.mjs'
import {controls} from './app/controls.mjs'

import {total,paymentAccepted} from './app/amounts.mjs'
export async function business(name, description) {
  if(name==='Invoice totals')return {valid:total([{price:99,units:3},{price:2,units:2}],5000)===151,invalid:total([{price:1,units:1}],10000)!==0}
  if(name==='Payment must never exceed invoice total')return {valid:paymentAccepted({total:100,paid:95},5),invalid:paymentAccepted({total:100,paid:95},6)}
  if (!Object.hasOwn(controls, name)) return original(name, description)
  controls[name]() // Throws on any unexpected grant, denial, or state transition.
  return {valid: true, invalid: false}
}
