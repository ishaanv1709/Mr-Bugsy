import ts from 'typescript'
import {createHash} from 'node:crypto'

// Each family has its own input domain and oracle. No repository or file names
// participate in selecting a rule. Declaration text is only evaluated in the guest.
const assignment=[
 [{type:'VariableDeclarator',id:{type:'Identifier',name:'item'}},{type:'Identifier',name:'item'}],
 [{type:'AssignmentExpression',left:{type:'Identifier',name:'newValue'}},{type:'Identifier',name:'newValue'}],
 [{type:'Literal',value:42},null]
]
const formHarness=String.raw`
function element(tag,props,...children){return {tag,props:props||{},children}}
function run(marker){
 const root=subject({action:marker,children:marker})
 const all=[]
 function collect(n){if(n&&n.tag){all.push(n);n.children.forEach(collect)}}
 collect(root)
 const fields=all.filter(n=>n.tag==='input'&&n.props.type!=='hidden')
 return [root.tag==='form',root.props.action===marker,root.children.includes(marker),
  fields.length>0&&fields.every(n=>!!n.props.name),
  fields.every(n=>n.props['aria-label']||all.some(l=>l.tag==='label'&&l.props.htmlFor&&l.props.htmlFor===n.props.id))]
}`
const clockHarness=String.raw`
function run(seconds){
 const NativeDate=globalThisDate
 return subject(new NativeDate(1700000000000-seconds*1000))
}`
const controls=[
 {id:'assignment-target',match:(b,n)=>n===1&&b.includes('VariableDeclarator')&&b.includes('AssignmentExpression')&&/\.left\b/.test(b)&&/\.id\b/.test(b),
 cases:assignment.map(([node,out])=>[[node],out]),fix:'Preserve the left-hand identifier for declarations and assignments.'},
 {id:'metadata-literals',match:(b,n)=>n===1&&b.includes('.properties.reduce')&&b.includes('Literal')&&b.includes('Identifier'),
 cases:['Page',1,0,'',false].map(v=>[[{type:'ObjectExpression',properties:[{type:'Property',key:{type:'Identifier',name:'sample'},value:{type:'Literal',value:v}}]}],{sample:v}]),
 fix:'Preserve explicit zero, false and empty strings when extracting metadata. Check the node type before reading the value.'},
 {id:'string-property-guard',match:(b,n,signature)=>n===2&&/\bis\s*\{[^}]*:\s*string/.test(signature)&&/\bin\b/.test(b),
 cases:[[{title:'text'},true],[{},false],[{title:17},false],[{title:null},false],[{title:false},false]].map(([obj,result])=>[[obj,'title'],result]),
 fix:'Check that the selected value is a string before returning true from the type predicate.'},
 {id:'relative-time-copy',match:(b,n)=>n===1&&b.includes('new Date()')&&b.includes('getTime()')&&/minutes? ago/.test(b)&&/hours? ago/.test(b),
 prefix:'const globalThisDate=Date;const build=(Date)=>{',suffix:';return subject}; const subject=build(class extends globalThisDate {constructor(...xs){super(...(xs.length?xs:[1700000000000]))}});',
 harness:clockHarness,cases:[[60,'1 minute ago'],[120,'2 minutes ago'],[3600,'1 hour ago'],[7200,'2 hours ago'],[86400,'1 day ago'],[172800,'2 days ago']].map(([x,y])=>[[x],y]),
 fix:'Use singular units for one minute, hour and day. Confirm the copy at each boundary.'},
 {id:'form-prop-forwarding',match:(b,n,sig)=>n===1&&/<form\b/.test(b)&&/<input\b/.test(b)&&/\baction\b/.test(sig)&&/\bchildren\b/.test(sig)&&!/^\s*<[A-Z]/m.test(b),
 harness:formHarness,cases:['first','second'].map(m=>[[m],[true,true,true,true,true]]),
 fix:'Forward the action and children, name the visible inputs and associate their labels. Check rendered behavior separately.'},
 {id:'icon-input',match:(b,n,sig)=>n===1&&/icon|emoji/i.test(sig)&&b.includes('Emoji')&&b.includes('.length'),
 cases:[['',false],['🌲',true],['text',false],['abcdefghijkl',false]].map(([x,y])=>[[x],y]),
 fix:'Confirm whether plain text is allowed in the emoji field. If emoji is required, align its validation and help text.'},
 {id:'numeric-suffix',match:(b,n)=>n===1&&b.includes(".split('-')")&&b.includes(".join('-')")&&b.includes('.pop()')&&b.includes('\\d+'),
 cases:[['article','article'],['article-2','article'],['article-2-3','article'],['article-a','article-a'],['123','123']].map(([x,y])=>[[x],y]),
 fix:'Remove trailing numeric counters consistently while retaining the base segment.'},
 {id:'custom-alphabet-length',match:(b,n,sig)=>n===2&&/alphabet/i.test(sig)&&b.includes('Math.random()')&&/return\s*\(/.test(b),
 harness:"function run(size){const make=subject('Q',3);return size===null?make():make(size)}",
 cases:[null,1,3,8].map(x=>[[x],'Q'.repeat(x??3)]),
 fix:'Honor the requested length and alphabet, including the default size. This checks formatting only.'}
]
export function runtimeCases(files){
 const entries=[]
 for(const {path,content} of files){
  if(!/\.[cm]?[jt]sx?$/.test(path)||/\.d\.ts$|(?:^|\/)(?:tests?|__tests__|node_modules)\/|\.(?:test|spec)\./.test(path))continue
  if(!/VariableDeclarator|\.properties\.reduce|:\s*string|minutes? ago|<form|Emoji|\.pop\(|Math\.random/.test(content))continue
  const tree=ts.createSourceFile(path,content,ts.ScriptTarget.Latest,true)
  if(tree.parseDiagnostics.length)continue
  for(const statement of tree.statements){
   const defs=ts.isFunctionDeclaration(statement)?[[statement.name,statement]]:ts.isVariableStatement(statement)?statement.declarationList.declarations.map(d=>[d.name,d.initializer]):[]
   for(const [name,fn] of defs){
    if(!name||!ts.isIdentifier(name)||!fn||!(ts.isFunctionDeclaration(fn)||ts.isFunctionExpression(fn)||ts.isArrowFunction(fn))||!fn.body||fn.asteriskToken||fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword))continue
    const body=fn.body.getText(),sig=name.text+' '+fn.getText().slice(0,fn.body.getStart()-fn.getStart())
    const rule=controls.find(r=>r.match(body,fn.parameters.length,sig))
    if(!rule||entries.length+rule.cases.length>180)continue
    const site=path+':'+(tree.getLineAndCharacterOfPosition(fn.getStart()).line+1)
    const expr=ts.isFunctionDeclaration(fn)?fn.getText().slice(fn.getText().indexOf('function')):fn.getText()
    const unit=(rule.prefix??'')+'const subject='+expr+';'+(rule.suffix??'')+'\n'+(rule.harness??'')+'\nexport default '+(rule.harness?'run':'subject')
    for(const [args,expected] of rule.cases){
     const id=createHash('sha256').update(JSON.stringify([site,name.text,rule.id,args,expected])).digest('hex').slice(0,16)
     entries.push({id,path,site,symbol:'default',declaration:name.text,args,expected,unit,origin:rule.id,generated:true,fix:rule.fix})
    }
   }
  }
 }
 return entries
}
export function runtimePlan(candidates){
 const groups=new Map()
 for(const c of candidates){
  const family=c.origin??'assertion',symbol=c.declaration??c.symbol
  const key=JSON.stringify([family,c.path,symbol])
  if(!groups.has(key))groups.set(key,{family,path:c.path,symbol,cases:0})
  groups.get(key).cases++
 }
 return [...groups.values()]
}
