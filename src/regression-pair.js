import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {replayExamples} from './example-replay.js'

const testPath=p=>/(^|\/)(?:tests?\/|__tests__\/|test\.|[^/]+\.(?:test|spec)\.)/.test(p)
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
  if(m&&Number(m[2])<=100000&&m[3].startsWith(prefix))tree.set(m[3].slice(prefix.length),m[1])
 }
 const parent=[],changes=[]
 for(const file of files){
  if(testPath(file.path)){parent.push(file);continue}
  const oid=tree.get(file.path)
  if(!oid)continue
  const text=file.content.replaceAll('\r\n','\n')
  const current=createHash('sha1').update('blob '+Buffer.byteLength(text)+'\0'+text).digest('hex')
  if(oid===current){parent.push(file);continue}
  if(changes.length>=80)throw Error('Too many changed sources in this sample. Select a smaller project folder.')
  parent.push({path:file.path,content:git('cat-file','blob',oid)})
  changes.push(file.path)
 }
 return {revision,parent,changes}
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
  if(!prior||!differences.includes(r.path)||r.path!==prior.path||r.symbol!==prior.symbol||r.site!==prior.site||!(r.origin==='assertion'||r.retryTrace&&prior.retryTrace))continue
  const matched=prior.status!=='unknown'&&r.status!=='unknown'
  const state=!matched?'unverified':prior.status===r.status?(r.status==='different'?'still different':'unchanged'):r.status==='consistent'?'recovered':'regressed'
  rows.push({id:r.id,site:r.site,path:r.path,symbol:r.symbol,before:prior.status,after:r.status,...(r.clockUTC?{clockUTC:r.clockUTC}:{}),oldOutput:prior.observed,newOutput:r.observed,state})
 }
 const counts=Object.fromEntries(['recovered','regressed','still different','unchanged','unverified'].map(k=>[k,rows.filter(r=>r.state===k).length]))
 return {base:base.revision,counts,rows,scope:'Identical current test inputs and expectations replayed against two source revisions. Only comparable calls in changed files count. Dependencies, unexecuted setup and sampled files limit the result.'}
}
export function renderPair(pair){
 return ['## Did this revision fix the example?',pair.base+' · '+Object.entries(pair.counts).map(([k,v])=>v+' '+k).join(' · '),...pair.rows.filter(r=>!['unchanged','unverified'].includes(r.state)).slice(0,30).map(r=>r.site+' · '+r.symbol+(r.clockUTC?' at '+r.clockUTC:'')+' · '+r.state+' ('+r.before+' → '+r.after+')'+(typeof r.oldOutput==='boolean'&&typeof r.newOutput==='boolean'?' · returned '+r.oldOutput+' → '+r.newOutput:'')),pair.scope].join('\n\n')
}
