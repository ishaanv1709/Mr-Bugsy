export * from './base.mjs'
import {business as original} from './base.mjs'
import {controls} from './app/controls.mjs'

export async function business(name, description) {
  if (!Object.hasOwn(controls, name)) return original(name, description)
  controls[name]() // Throws on any unexpected grant, denial, or state transition.
  return {valid: true, invalid: false}
}
