import {interfaceReview} from './interface-review.js'
import {parseFragment} from 'parse5'

const normalize = s => s.replace(/\s+/g,' ').trim()
const nonempty = x => typeof x === 'string' && x.trim()
const unique = list => [...new Set(list)]
const action = /\b(?:start|sign up|subscribe|buy|checkout|upgrade|purchase|join|pay|create account|try free)\b/i
const trust = /\b(?:privacy|terms|refund policy|money.back|no credit card|cancel anytime|security|testimonials?)\b/i
const validURL = s => nonempty(s) && !/^(?:#?$|javascript:|data:|blob:|about:|file:)|[{}]/i.test(s.trim())
function extract(html) {
  const parts=[], links=[], blocks=[]
  function walk(node) {
    if(node.nodeName==='#text'){
      const text=normalize(node.value)
      if(text)parts.push(text)
      return
    }
    const tag=node.tagName
    const attrs=Object.fromEntries((node.attrs??[]).map(a=>[a.name,a.value]))
    if(['script','style','template','noscript'].includes(tag)||'hidden' in attrs||attrs['aria-hidden']==='true'||/display:\s*none/i.test(attrs.style??''))return
    const start=parts.length
    for(const child of node.childNodes??[])walk(child)
    if(!tag)return
    const link=['a','button','link','input'].includes(tag)
    const block=['p','h1','h2','h3','h4','li','small','div','section','summary','aside'].includes(tag)||['status','alert'].includes(attrs.role)
    if(!link&&!block)return
    const text=normalize(parts.slice(start,start+24).join(' '))
    if(link&&!('disabled' in attrs)&&attrs['aria-disabled']!=='true'){
      const label=attrs['aria-label']||text||attrs.value||''
      if(label)links.push({text:label.slice(0,120),href:attrs.href||attrs.to||attrs.formaction||null,start})
    }
    if(block&&text&&text.length<320)blocks.push({text,start,end:parts.length,role:attrs.role,tag})
  }
  // Next and router link components otherwise parse as void HTML metadata tags.
  walk(parseFragment(html.replace(/<(\/?)Link\b/g,'<$1a')))
  return {parts,links,blocks,text:parts.join(' ')}
}

// Only infer explicitly named audiences. Preserve the source of each candidate.
export function audiencesFrom(supplied,description,home) {
  const found=new Map()
  function add(name,from) {
    name=normalize(name)
    const key=name.toLowerCase()
    if(!name||name.length>80)return
    if(!found.has(key)&&found.size>=30)return
    if(!found.has(key))found.set(key,{name,sources:[]})
    const row=found.get(key)
    if(!row.sources.includes(from))row.sources.push(from)
  }
  for(const a of supplied)add(a,'supplied')
  function infer(line,from) {
    for(const match of line.matchAll(/\b(?:for|serving|built to help|audiences?\s*:|target users?\s*:|designed to help)\s+([^.!?;|:\n]{2,200})/gi)){
      const group=match[1].split(/\s+(?:who|that|with|using|to|looking|needing|so|start|try|sign|manage|track|create|across|in|build|run|can|on|get)\s+/i)[0]
      for(let name of group.split(/\s*(?:,|&|\/|\band\b|\bor\b)\s*/i)){
        name=name.trim().replace(/^(?:both|our|your)\s+/i,'')
        if(!/^[\p{L}][\p{L} '-]{1,56}$/u.test(name)||name.split(/\s+/).length>5)continue
        if(/\b(?:free|trial|month|year|days?|weeks?|each|more|every|everyone|anyone|you|help|support|details|example|pricing|sale|information|life|today|all|less|this|that)\b/i.test(name))continue
        if(/s$|(?:staff|faculty|people|personnel|enterprise|finance|education|healthcare|marketing|retail|it|hr)$/i.test(name)||/audience|target users/i.test(match[0]))add(name,from)
      }
    }
  }
  infer(description,'brief')
  let listing=false
  for(const line of description.split(/\r?\n/)){
    if(/^\s*(?:audiences?|target users?|buyer groups?|personas?)\s*:\s*$/i.test(line)){listing=true;continue}
    const bullet=listing&&line.match(/^\s*(?:[-*•]|\d+\.)\s+([\p{L}][\p{L}\d &'-]{0,55})(?:\s*[:–—].*)?$/u)
    if(bullet)add(bullet[1],'brief')
    else if(line.trim())listing=false
  }
  for(const [i,heading] of home.blocks.entries()){
    if(!/^h[1-3]$/.test(heading.tag)||!/^who (?:it.s|this is|we.re) for$|^who we (?:help|serve)$|^(?:our )?audiences?$/i.test(heading.text))continue
    for(const b of home.blocks.slice(i+1)){
      if(b.tag==='h1'||b.tag===heading.tag)break
      if(['li','h2','h3'].includes(b.tag)&&/^[\p{L}][\p{L}\d &'-]{1,55}$/u.test(b.text))add(b.text,'homepage')
    }
  }
  // Handle headline-style lists such as "Freelancers & agencies" without a prefix.
  function headlineList(text,from){
    const list=text.trim().split(/\s*(?:,|&|\band\b|\bor\b)\s*/i)
    if(list.length>=2&&list.every(x=>/^[\p{L}'-]+(?: [\p{L}'-]+)?s$/iu.test(x))&&
       !/\b(?:for|products|features|pricing|payments|services|terms|conditions|reports|orders|projects|invoices|plans)\b/i.test(text))
      infer('For '+text,from)
  }
  headlineList(description,'brief')
  for(const b of home.blocks.filter(b=>['h1','h2'].includes(b.tag)))headlineList(b.text,'homepage')
  for(const b of home.blocks.filter(b=>['h1','h2','h3','p','li'].includes(b.tag)))infer(b.text,'homepage')
  for(const l of home.links)if(/^for /i.test(l.text))infer(l.text,'homepage')
  return [...found.values()].slice(0,30)
}

function routeEvidence(href,base,pages,files) {
  if(!validURL(href))return 'missing destination'
  if(/^mailto:|^tel:/i.test(href))return 'contact link'
  let resolved
  try{ resolved=new URL(href,base?.startsWith('http')?base:'https://local.invalid/') }catch{return 'invalid destination'}
  if(!/^https?:$/.test(resolved.protocol))return 'invalid destination'
  const path=resolved.pathname.replace(/\/$/,'')||'/'
  const hit=pages.find(p=>p.url?.split('#')[0]===resolved.href.split('#')[0])
  if(hit&&hit.status>=400)return 'HTTP '+hit.status
  if(href.startsWith('#'))return 'fragment unverified'
  if(hit&&hit.status>=200&&hit.status<300)return 'loaded'
  if(resolved.hostname==='local.invalid'&&files.some(f=>{
    const route='/'+f.path.replace(/^(?:src\/)?(?:app|pages|public)\//,'').replace(/\.(?:html?|tsx?|jsx?|vue|svelte)$/i,'').replace(/(^|\/)(index|page)$/,'')
    return route===path
  }))return 'source route'
  return 'not visited'
}

export function productEvidence({html,label,files,pages,description,audiences}) {
  const home=extract(html)
  const groups=audiencesFrom(audiences,description,home)
  const candidates=files.filter(f=>/\.(?:html?|tsx|jsx|vue|svelte|mdx|astro)$/i.test(f.path)&&!/(?:^|\/)(?:test|examples?|fixtures?|node_modules)\//.test(f.path)&&!/\.(?:test|spec)\./.test(f.path))
  const inputs=[...pages.filter(p=>p.status>0).map(p=>[p.url,p.html]),...candidates.map(f=>[f.path,f.content])].filter(([path,h])=>path!==label&&h)
  const samples=[{...home,path:label||'No homepage'}]
  let chars=0
  for(const [path,content] of inputs){
    if(samples.length>=80||chars+content.length>1500000)break
    chars+=content.length
    samples.push({...extract(content),path})
  }
  const paths=groups.map(({name,sources})=>{
    const key=name.toLowerCase()
    const slug=key.replace(/\s+/g,'-')
    const candidate=home.links.filter(l=>validURL(l.href)&&(!l.href.startsWith('#')||html.includes('id="'+l.href.slice(1)+'"')||html.includes("id='"+l.href.slice(1)+"'"))&&(l.text.toLowerCase().includes(key)||l.href.toLowerCase().split(/[/?#]/).includes(slug)))
    const link=candidate.find(l=>['loaded','source route'].includes(routeEvidence(l.href,label,pages,files)))??candidate[0]
    const state=link?routeEvidence(link.href,label,pages,files):'missing destination'
    const present=home.text.toLowerCase().includes(key)
    const elsewhere=samples.slice(1).find(s=>s.text.toLowerCase().includes(key))
    return {audience:name,sources,homepageNamed:present,dedicatedPath:link?.href??null,otherSignal:elsewhere?.path??null,
      status:!link?'path not found':/^HTTP|invalid/.test(state)?'broken path':'visible path',destination:state,
      acceptance:'A visitor from '+name+' can identify the benefit and follow a working link to the first action.'}
  })
  const checks=[]
  const add=(id,title,status,ref,detail,acceptance,rank=40)=>checks.push({id,title,status,evidence:ref||null,detail,acceptance,rank})
  const links=samples.flatMap(s=>s.links.map(l=>({...l,path:s.path})))
  for(const [id,title,pattern,goal] of [
    ['help','Get help',/help|contact|support|faq|recover|reset password/i,'Open help from the blocked step and return without losing your work.'],
    ['cancel','Cancel the plan',/\bcancel(?: subscription| plan| membership)?$|manage subscription/i,'Open billing and complete cancellation on a test account. Confirm the end date.'],
    ['export','Export customer data',/\b(?:export|download (?:your |my )?data)\b/i,'Download a test export and check the expected records can be reopened.'],
    ['portability','Move data to another service',/export.*(?:csv|json)|download.*(?:csv|json)|portability/i,'Import the exported CSV or JSON into a clean workspace and compare record counts.']
  ]){
    const matches=links.filter(l=>pattern.test(l.text))
    const rows=matches.map(l=>({...l,state:routeEvidence(l.href,l.path,pages,files)}))
    const broken=rows.find(r=>/^HTTP|invalid/.test(r.state))
    const hit=broken||rows.find(r=>r.state==='loaded'||r.state==='source route')||rows[0]
    add(id,title,broken?'broken destination':hit&&hit.state!=='missing destination'?'signal found':'not verified',hit?.path,
      hit?hit.text+' — '+hit.state:'No separate control found in sampled views.',goal,broken?99:34)
  }
  const states=[
    ['loading',/loading|please wait|fetching|skeleton/i,/^loading$/i],
    ['404',/page not found|404|couldn.t find this page/i,/^(?:404|not-found)$/i],
    ['500',/internal server error|server error|something went wrong|\b500\b/i,/^(?:500|global-error|error)$/i],
    ['empty',/nothing here|no (?:results|records|items|projects|messages)|create your first|is empty/i,/^(?:empty|empty-state|emptystate)$/i]
  ]
  for(const [id,re,file] of states){
    const s=samples.find(s=>re.test(s.text)||file.test(s.path.split('/').pop().split('.')[0])||id==='empty'&&/<EmptyState\b/.test(candidates.find(x=>x.path===s.path)?.content??''))
    const next=s&&(s.links.some(l=>/create|add|import|try again|retry|back|home|start/i.test(l.text))||/create your first|try again|import (?:your|a)/i.test(s.text))
    add('state-'+id,'Show a useful '+id+' state',!s?'not verified':id==='empty'&&!next?'needs next action':'signal found',s?.path,
      s?'State found in view.'+(id==='empty'&&!next?' No clear first action found.':''):'No matching view in the sample.',
      id==='empty'?'Open an empty workspace and complete one action from its first screen.':'Render the '+id+' state in a test build and confirm the user sees progress or a recovery action.',id==='empty'?68:28)
  }

  const messages=[],confirmations=[],plans=[],pricing=[],commitments=[],limits=[]
  for(const s of samples){
    for(const b of s.blocks){
      // Keep the smallest matching block. A footer elsewhere is not a recovery action.
      const nearby=s.parts.slice(b.start,b.end+1).join(' ')
      const record=(list,ok,reason)=>{
        if(list.some(x=>x.path===s.path&&x.start>=b.start&&x.end<=b.end))return
        list.push({path:s.path,start:b.start,end:b.end,ok,reason})
      }
      if(b.role==='alert'||/\b(?:error|failed|could not|couldn.t|something went wrong|invalid|unable to)\b/i.test(b.text)){
        const specific=/payment|card|order|address|email|upload|file|connection|password|code|save|network|invoice|limit|name|server|\b\d+ MB/i.test(b.text)
        const recover=/try again|retry|choose|enter|check|contact|refresh|resend|replace|update|smaller|go back/i.test(nearby)
        record(messages,specific&&recover,[!specific&&'Name what failed',!recover&&'Offer a recovery action'].filter(Boolean).join('. '))
      }
      if(/\b(?:submitted|request received|thank you|thanks for|order placed|payment received|signup complete|registration complete|application received|successfully sent)\b/i.test(b.text))
        record(confirmations,/next step|check your|go to|continue to|open your|within \d+|we.ll (?:send|contact|email)|you.ll receive|track (?:your|order)/i.test(nearby),'Explain the next action or give a delivery time.')
      if(/[$£€₹]\s*\d|\b\d+(?:\.\d+)?\s*(?:USD|EUR|GBP)\b/i.test(b.text))
        record(pricing,/per (?:seat|user|month|year)|\/\s*(?:mo|month|yr|year)|monthly|annually|one[ -]time|once|lifetime/i.test(nearby),'Name the billing interval or say one-time.')
      if(/(?:trial|credit|usage|seat) (?:ends?|limits?|expired|reached)|out of credits|\d+[ -]day (?:free )?trial|limit reached/i.test(b.text)){
        const boundary=/\d+ (?:seats|credits|days)|\d+[ -]day|expires? (?:in|on)|ends? (?:on|in)|limit reached|out of credits/i.test(nearby)
        const consequence=/read.only|upgrade|reset[s ]|renews?|charged|downgrade|reverts?|no charge|billing starts|free plan/i.test(nearby)
        record(limits,boundary&&consequence,'State the limit and what changes when it is reached.')
      }
    }
    const tiers=s.blocks.filter(b=>/^h[1-4]$/.test(b.tag)&&/^(?:free|starter|basic|personal|pro|professional|business|team|growth|premium|enterprise|standard|plus|scale)(?: plan)?$/i.test(b.text))
    if(tiers.length>=2){
      const details=tiers.map((t,i)=>{
        const stop=tiers[i+1]?.start??s.parts.length
        const info=s.parts.slice(t.end,Math.min(stop,t.end+12)).join(' ')
        const quote=/contact sales|custom pric|request (?:a )?quote/i.test(info)
        const free=/^free\b/i.test(t.text)||/\bfree forever\b|[$€£₹]0(?:\.00)?(?:\s|$)/.test(info)
        const priced=free||quote||/[$€£₹]\s*\d|\d\s*(?:USD|GBP|EUR)\b/i.test(info)
        const basis=free||quote||/month|annual|year|\/\s*(?:mo|yr)\b|one[ -]time|lifetime/i.test(info)
        const limit=/(?:\d+|unlimited)\s+(?:members?|users?|seats?|projects?|credits?|requests?|GB)\b|includes?\b|everything in|custom limits/i.test(info)
        const missing=[!priced&&'price or quote',!basis&&'billing interval',!limit&&'included features or allowance'].filter(Boolean)
        return {path:s.path,ok:!missing.length,reason:'Clarify the '+t.text+' tier. Specify '+missing.join(', ')+'.'}
      })
      plans.push(...details)
    }
    const c=s.links.find(l=>action.test(l.text))
    if(c)commitments.push({path:s.path,ok:trust.test(s.parts.slice(0,c.start).join(' ')),reason:'Place relevant terms or privacy information before the first commitment.'})
  }
  for(const [id,title,rows,goal,rank] of [
    ['error-guidance','Explain how to recover',messages,'Trigger a validation error. Fix the input using the message alone and retry.',90],
    ['next-step','Explain what happens next',confirmations,'Complete the form and identify the next action or expected wait.',85],
    ['plan-comparison','Make plans comparable',plans,'Compare each tier for a price, billing period and included allowance before choosing one.',81],
    ['billing-interval','Explain the price',pricing,'Ask a buyer to state both the amount and how often it is charged.',82],
    ['trust-order','Show terms before commitment',commitments,'Check that relevant terms appear before the first commitment in the rendered journey.',64],
    ['limit-outcome','Explain plan limits',limits,'Reach the last included unit on a test plan and compare the next screen to the stated consequence.',79]
  ]){
    const fail=rows.find(x=>!x.ok)
    add(id,title,fail?'needs review':rows.length?'signal found':'not verified',fail?.path??rows[0]?.path,
      fail?.reason??(rows.length?'The sampled copy contains the expected cues.':'No applicable message was identified.'),goal,rank)
  }
  const seen=new Set()
  for(const [ref,markup] of [[label||'Homepage',html],...inputs.slice(0,samples.length-1)]){
    for(const gap of interfaceReview(markup,ref)){
      if(!seen.has(gap.id))checks.push(gap)
      seen.add(gap.id)
    }
  }
  return {paths,checks,scope:{views:samples.length,truncated:inputs.length+1>samples.length,method:'Sampled markup and text. A link, component or message alone cannot establish runtime behavior.'}}
}
