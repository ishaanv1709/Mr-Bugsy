import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'
const file=(path,content)=>({path,content})
const run=async files=>(await projectReview(files,null,true)).structuredContent
const chai=source=>run([file('call.ts','export function callable(v){return typeof v==="function"}'),file('call.cy.ts',"import {callable} from './call';"+source)])
test('Chai aliases follow inert callable fixtures and preserve strict comparison',async()=>{
 const r=await chai("function a(){};const b=async()=>{};it('works',()=>{const x=callable(a);const y=callable(b);const obj={};const objResult=callable(obj);expect(x).to.eq(true);expect(y).to.equal(true);expect(objResult).to.equals(false);expect(callable(3)).to.eq(0)})")
 assert.equal(r.summary.consistent,3)
 assert.equal(r.summary.different,1)
})
test('skip disabled, shadowed, mutated, nonempty and dynamically loaded Chai fixtures',async()=>{
 const r=await chai("const foo=()=>{throw Error()};it.skip('later',()=>{expect(callable(3)).to.eq(true)});it('x',()=>{const obj={};obj.k=1;expect(callable(obj)).to.eq(true);expect(callable(foo)).to.eq(true);expect(callable(load())).to.eq(false)});it('y',()=>{const callable=()=>true;expect(callable(1)).to.eq(true)})")
 assert.equal(r.summary.eligible,0)
})
test('diagnostic logging keeps arguments and has no host output',async()=>{
 const r=await run([file('x.js',"export function size(n){console.info(n++);console.warn(n);return n}"),file('x.test.js',"import {size} from './x';expect(size(3)).toBe(4)")])
 assert.equal(r.summary.consistent,1)
})
test('regular expression data survives a barrel import',async()=>{
 const r=await run([file('lib.js',"export const retry=s=>/failed to fetch/.test(s)"),file('index.js',"export {retry} from './lib'"),file('x.test.js',"import {retry} from './index';expect(retry('failed to fetch')).toBe(true);expect(retry('other')).toBe(false)")])
 assert.equal(r.summary.consistent,2)
})
for(const [name,version,body,input,expected] of [
 ['react-router-dom','7.18.7',"import {matchPath} from 'react-router-dom';export function label(s){return matchPath('/shop/:id',s)?.params.id}",'/shop/b','b'],
 ['acorn','8.16.0',"import {parse} from 'acorn';export function label(s){return parse(s,{ecmaVersion:2022}).body[0].type}",'let a=0','VariableDeclaration'],
 ['css-color-names','1.0.1',"import colors from 'css-color-names';export function label(s){return colors[s]}",'red','#ff0000'],
 ['iso-639-1','3.1.7',"import langs from 'iso-639-1';export function label(s){return langs.getName(s)}",'en','English'],
 ['iso-3166-1','2.1.1',"import {whereAlpha2} from 'iso-3166-1';export function label(s){return whereAlpha2(s).alpha3}",'DE','DEU']
])test(name+' compares outputs and rejects incompatible dependencies',async()=>{
 for(const v of [version,'0.0.1']){
  const r=await run([file('package.json',JSON.stringify({dependencies:{[name]:v}})),file('lib.js',body),file('lib.test.js',"import {label} from './lib';expect(label('"+input+"')).toBe('"+expected+"');expect(label('other')).toBe('wrong')")])
  if(v===version)assert.equal(r.rows[0].status,'consistent',JSON.stringify(r.rows[0]))
  else assert.equal(r.summary.compared,0)
 }
})

test('Jasmine literal local clock setup is replayed in a fixed calendar',async()=>{
 const r=await run([file('time.ts','export function hour(){return new Date().getHours()}'),file('time.test.ts',[
 "import {hour} from './time'",
 "describe('clock',()=>{",
 "beforeEach(()=>{jasmine.clock().install()})",
 "it('early',()=>{",
 "jasmine.clock().mockDate(new Date('2025-01-05T09:05:09'))",
 "expect(hour()).toBe(9)",
 "})",
 "})"].join('\n'))])
 assert.equal(r.summary.consistent,1)
 assert.equal(r.rows[0].fixture.time,Date.UTC(2025,0,5,9,5,9))
})
