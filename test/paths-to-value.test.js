import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pathsToValue} from '../src/paths-to-value.js'
test('entry points track local aliases and cycles without guessing missing modules',()=>{
 const {paths,unresolvedImportsIn}=pathsToValue([
 {path:'src/app/api/orders/route.ts',content:"import {orders} from '@/orders'"},
 {path:'src/orders.ts',content:"import {db} from './db'; import './other'"},
 {path:'src/db.ts',content:"import './orders'; prisma.invoice.findMany()"}])
 assert.equal(paths[0].related[0].role,'Prisma model')
 assert.deepEqual(unresolvedImportsIn,['src/orders.ts'])
})
