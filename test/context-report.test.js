import {test} from 'node:test'
import assert from 'node:assert/strict'
import {renderContext} from '../src/context-report.js'
test('report separates setup-dependent outcomes from discrepancies without printing values',()=>{
 const row={site:'amount.test.ts:20',symbol:'parseAmount',origin:'assertion',args:['private-customer'],observed:'private-customer'}
 const text=renderContext({rows:[{...row,status:'different',setup:['setLocale']},{...row,status:'unknown',isolatedDifference:true,reason:'requires mock'}]}).join(' ')
 assert.match(text,/setLocale/)
 assert.match(text,/1 isolated/)
 assert.match(text,/excluded from comparisons/)
 assert.doesNotMatch(text,/private-customer/)
 assert.deepEqual(renderContext(),[])
})
