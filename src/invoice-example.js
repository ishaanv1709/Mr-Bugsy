import {getInvoice} from '../examples/demo-app/src/api/invoice.js'
import {autoHandlers} from './security/auto-handlers.js'
import {scenarios} from './security/scenarios.js'

// Only this shipped, disposable example is executable here. Never import a user path.
async function scoped(prisma,session,id){
 if(!session.userId)throw new Error('Sign in')
 return prisma.invoice.findUnique({where:{id,ownerId:session.userId}})
}
export async function invoiceExample(report){
 const item=report.evidence.bindings.find(i=>i.id==='record-ownership')
 if(item?.options[0]?.style!=='fixture-read'||item.status!=='matched')throw Error('Invoice example does not match the expected sample')
 const run=fn=>autoHandlers({items:[item]},async()=>({getInvoice:fn}))['record-ownership']
 const cases=[]
 for(const {input,expect} of scenarios['record-ownership']){
  const before=(await run(getInvoice)(input)).visible,after=(await run(scoped)(input)).visible
  cases.push({...input,expected:expect.visible,before,after})
 }
 const failed=cases.filter(c=>c.before!==c.expected).length,remaining=cases.filter(c=>c.after!==c.expected).length
 const title='Can a customer open only their own records?'
 const evidence={title,area:'Security',key:'demo-only',customerImpact:'In the original synthetic invoice example, customers could read a different account’s invoice.',evidence:'src/api/invoice.js:4 — '+failed+' of '+cases.length+' read expectations failed before, '+remaining+' after the separate scoped sample. Writes untested.',suggestedFix:'Match both the invoice ID and the signed-in owner ID. A separate local example models this change. No project files were changed.',acceptance:'Each test customer can open their own invoice. The unrelated and signed-out cases must return no invoice.',confidence:'Executed against two synthetic implementations with an in-memory database double.',priority:'high'}
 report.first=evidence
 report.decision='Hold the original invoice example'
 report.sections[0].issues=[evidence,...report.sections[0].issues.filter(x=>x.title!==title)]
 report.invoiceExample={cases,failed,remaining,writes:'untested',scope:'Built-in fixture and a separate scoped implementation. No customer project edited.'}
 report.coverage.behavior='Four synthetic invoice reads before and after. No writes.'
 report.limitations=report.limitations.filter(s=>!s.includes('No compatible recorded behavior'))
 return report
}
