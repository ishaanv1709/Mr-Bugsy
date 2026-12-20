import { isAbsolute, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual as equal } from 'node:util'
import { readFileSync } from 'node:fs'
import * as cases from './cases.mjs'

const dir = process.argv[2]
if (!dir || !isAbsolute(dir)) throw new Error('Expected absolute solution directory')
const report = { domains: {}, passed:0, total:0 }
for (const [domain, inputs] of Object.entries(cases)) {
  const oracle = await import('./reference/' + domain + '.mjs')
  let candidate
  try {
    candidate = await import(pathToFileURL(join(dir, domain + '.mjs')))
  } catch {}
  const check = input => {
    const expected = oracle.run(structuredClone(input))
    try {
      for (let i = 0; i < 2; i++) {
        const copy = structuredClone(input)
        const output = candidate.run(copy)
        if (!equal(copy, input) || !equal(output, expected)) return false
      }
      return true
    } catch { return false }
  }
  const seeds = JSON.parse(readFileSync(new URL('../public/' + domain + '.seeds.json',import.meta.url),'utf8'))
  const passed = inputs.filter(check).length
  report.domains[domain] = { passed, total: inputs.length, seedsPassed: seeds.filter(check).length, seedsTotal: seeds.length }
  report.total += inputs.length
  report.passed += passed
}
report.score = report.passed / report.total
console.log(JSON.stringify(report))
