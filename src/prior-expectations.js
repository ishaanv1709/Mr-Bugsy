import {isDeepStrictEqual} from 'node:util'
import {projectExamples} from './project-examples.js'
import {replayExamples} from './example-replay.js'

export const testPath=p=>/(^|\/)(?:tests?\/|__tests__\/|test[-.]|[^/]+\.(?:test|spec)\.)/.test(p)&&/\.[cm]?[jt]sx?$/.test(p)

export async function priorExpectations(files,base,current){
 if(!base.historical)return null
 const surviving=new Set(current.rows.filter(x=>x.origin==='assertion').map(x=>x.id))
 const candidates=projectExamples(base.historical,true).candidates.filter(x=>!x.origin)
 const priorIds=new Set(candidates.map(x=>x.id))
 const removed=candidates.filter(x=>!surviving.has(x.id))
 const ids=new Set(removed.map(x=>x.id))
 const summary={testChanges:base.testChanges,removed:ids.size,regressed:0,stillMet:0,unverified:0,alreadyDifferent:0,rows:[]}
 if(!ids.size)return summary
 const replacements=projectExamples(files,true).candidates.filter(x=>!x.origin&&!priorIds.has(x.id))
 const rewritten=new Map()
 for(const prior of removed){
  const corresponding=replacements.filter(x=>x.path===prior.path&&x.symbol===prior.symbol&&
   x.scenario?.source===prior.scenario?.source&&isDeepStrictEqual(x.flags,prior.flags)&&isDeepStrictEqual(x.args,prior.args)&&isDeepStrictEqual(x.setup??[],prior.setup??[]))
  if(corresponding.length===1)rewritten.set(prior.id,corresponding[0].id)
 }
 const previousTests=base.historical.filter(x=>testPath(x.path))
 const working=[...files.filter(x=>!testPath(x.path)),...previousTests]
 const run=async input=>new Map((await replayExamples(input,{browser:false,onlyIds:ids})).rows.map(x=>[x.id,x]))
 const old=await run(base.historical)
 const now=await run(working)
 for(const {id,site,symbol,path} of removed){
  const a=old.get(id),b=now.get(id)
  const compared=a?.attempted&&b?.attempted&&a.status!=='unknown'&&b.status!=='unknown'&&a.path===b.path&&a.symbol===b.symbol
  const state=!compared?'unverified':a.status==='different'?'alreadyDifferent':b.status==='consistent'?'stillMet':'regressed'
  const row={id,site,symbol,path,state,before:a?.status??'unbound',after:b?.status??'unbound'}
  if(rewritten.has(id))row.replacedBy=rewritten.get(id)
  if(a?.clockUTC)row.clockUTC=a.clockUTC
  for(const [k,x] of [['oldOutput',a],['newOutput',b]])if(typeof x?.observed==='boolean'||typeof x?.observed==='number')row[k]=x.observed
  summary.rows.push(row)
  summary[state]++
 }
 return summary
}

export function applyRevision(report,pair){
 report.regressionPair=pair
 const history=pair.priorExpectations
 if(history?.regressed||pair.counts.regressed){
  report.decision='Hold for review'
  const old=history?.rows.find(x=>x.state==='regressed')
  const issue=old??pair.rows.find(x=>x.state==='regressed')
  const priority={
   title:old?'A previous expectation disappeared and the behavior changed':'A previously passing example now disagrees',
   customerImpact:'People relying on the earlier behavior may see a different result.',
   evidence:issue.site+' · '+issue.symbol+' agreed on the parent and disagreed on this revision.',
   suggestedFix:'Confirm whether the change was intentional. Restore the previous behavior and assertion, or document the new rule and approve the replacement example.',
   acceptance:'Run the same example on both revisions and verify the intended result.',
   priority:'high',confidence:'Isolated source replay. Review the original test setup before attributing customer impact.'
  }
  if(report.first?.priority!=='critical')report.first=priority
 }else if((history?.removed||pair.counts.unverified)&&report.decision==='No blocker in this sample')report.decision='Verify before launch'
}

export function renderPrevious(history){
 if(!history)return []
 const text=['## Did the tests stop checking earlier behavior?',
  history.testChanges.length+' changed test files · '+history.removed+' prior expectations absent from the current replay · '+history.regressed+' regressed · '+history.stillMet+' still met · '+history.alreadyDifferent+' already disagreed · '+history.unverified+' unverified']
 for(const row of history.rows.filter(x=>x.state==='regressed'||x.state==='unverified').slice(0,15)){
  const output=row.oldOutput!==undefined&&row.newOutput!==undefined?' · '+row.oldOutput+' → '+row.newOutput:''
  text.push('- Parent '+row.site+' · '+row.symbol+(row.clockUTC?' at '+row.clockUTC:'')+' · '+row.before+' → '+row.after+output)
 }
 if(history.regressed)text.push('Confirm the intended behavior before shipping. These earlier examples passed against the parent and now disagree, even if the current tests pass.')
 if(history.stillMet)text.push('Restore equivalent test coverage for any behavior that customers still rely on.')
 text.push('Only supported assertions from sampled or deleted test files were replayed. A renamed or unsupported assertion may appear absent. No edits were made.')
 return text
}
