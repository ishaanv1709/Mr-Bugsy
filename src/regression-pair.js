import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {replayExamples} from './example-replay.js'

import {priorExpectations,renderPrevious,testPath} from './prior-expectations.js'
const digest=s=>createHash('sha256').update(s).digest('hex')

export function parentSources(root,files,base='HEAD^'){
 const folder=resolve(root)
 const git=(...args)=>execFileSync('git',['--no-replace-objects','-C',folder,...args],{encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0',GIT_NO_LAZY_FETCH:'1'}})
 if(base!=='HEAD^'&&!/^[a-f\d]{40}$/.test(base))throw Error('Choose a full Git commit hash.')
 const prefix=git('rev-parse','--show-prefix').trim()
 const revision=git('rev-parse','--verify',base+'^{commit}').trim()
 const tree=new Map()
 for(const entry of git('ls-tree','-rlz','--full-tree',revision).split('\0')){
  const m=/^100\d+ blob ([a-f0-9]+)\s+(\d+)\t([^\r\n]+)$/.exec(entry)
  if(m&&Number(m[2])<=384000&&m[3].startsWith(prefix))tree.set(m[3].slice(prefix.length),m[1])
 }
 const parent=[],changes=[],historical=[],testChanges=[]
 const load=(path,oid)=>{
  if(changes.length+testChanges.length>=80)throw Error('Too many changed files to compare. Select a smaller project folder.')
  return {path,content:git('cat-file','blob',oid)}
 }
 for(const file of files){

  const oid=tree.get(file.path)
  const test=testPath(file.path)
  if(test)parent.push(file)
  if(!oid){if(test)testChanges.push(file.path);continue}
  const text=file.content.replaceAll('\r\n','\n')
  const current=createHash('sha1').update('blob '+Buffer.byteLength(text)+'\0'+text).digest('hex')
  const previous=oid===current?file:load(file.path,oid)
  historical.push(previous)
  if(!test)parent.push(previous)
  if(oid!==current)(test?testChanges:changes).push(file.path)
 }
 const sampled=new Set(files.map(f=>f.path))
 const deleted=git('diff','--no-ext-diff','--no-textconv','--no-renames','--name-only','--diff-filter=D','-z',revision,'--','.').split('\0')
 for(const full of deleted){
  if(!full.startsWith(prefix))continue
  const path=full.slice(prefix.length)
  if(!tree.has(path)||sampled.has(path)||!testPath(path)||path.split('/').some(x=>x.startsWith('.')||['node_modules','dist','build','coverage','vendor'].includes(x)))continue
  historical.push(load(path,tree.get(path)))
  testChanges.push(path)
 }
 return {revision,parent,changes,testChanges,...(testChanges.length?{historical}:{})}
}

export async function pairedExamples(files,base,after){
 const oldFiles=new Map(base.parent.map(f=>[f.path,f]))
 const differences=files.filter(f=>!testPath(f.path)&&oldFiles.has(f.path)&&digest(f.content)!==digest(oldFiles.get(f.path).content)).map(f=>f.path)
 const before=await replayExamples(base.parent,{browser:false})
 const right=after??await replayExamples(files,{browser:false})
 const left=new Map(before.rows.map(r=>[r.id,r]))
 const rows=[]
 for(const r of right.rows){
  const prior=left.get(r.id)
  if(!prior||(!differences.includes(r.path)&&prior.status===r.status)||r.path!==prior.path||r.symbol!==prior.symbol||r.site!==prior.site||!(r.origin==='assertion'||r.retryTrace&&prior.retryTrace))continue
  const matched=prior.status!=='unknown'&&r.status!=='unknown'
  const state=!matched?'unverified':prior.status===r.status?(r.status==='different'?'still different':'unchanged'):r.status==='consistent'?'recovered':'regressed'
  rows.push({id:r.id,site:r.site,path:r.path,symbol:r.symbol,before:prior.status,after:r.status,...(r.clockUTC?{clockUTC:r.clockUTC}:{}),oldOutput:prior.observed,newOutput:r.observed,state})
 }
 const history=await priorExpectations(files,base,right)
 const rewritten=new Set(history?.rows.map(x=>x.replacedBy).filter(Boolean)??[])
 for(const row of rows)if(row.state==='recovered'&&rewritten.has(row.id))row.state='changed expectation'
 const counts=Object.fromEntries(['recovered','regressed','still different','unchanged','unverified'].map(k=>[k,rows.filter(r=>r.state===k).length]))
 const changes=rows.filter(x=>x.state==='changed expectation').length
 if(changes)counts['changed expectation']=changes
 return {base:base.revision,counts,rows,...(history?{priorExpectations:history}:{}),scope:'Identical current test inputs and expectations replayed against two source revisions. Includes status changes in callers whose own file was unchanged. Dependencies, unexecuted setup and sampled files limit the result.'}
}
export function renderPair(pair){
 return [...renderPrevious(pair.priorExpectations),'## Did this revision fix the example?',pair.base+' · '+Object.entries(pair.counts).map(([k,v])=>v+' '+k).join(' · '),...pair.rows.filter(r=>!['unchanged','unverified'].includes(r.state)).slice(0,30).map(r=>r.site+' · '+r.symbol+(r.clockUTC?' at '+r.clockUTC:'')+' · '+r.state+' ('+r.before+' → '+r.after+')'+(typeof r.oldOutput==='boolean'&&typeof r.newOutput==='boolean'?' · returned '+r.oldOutput+' → '+r.newOutput:'')),pair.scope].join('\n\n')
}
