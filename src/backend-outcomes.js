// Narrow lexical checks over production source. No dependency loading or project execution.
const skip=/(?:^|\/)(?:testdata|tests?|fixtures?|examples?|mocks?|__tests__|vendor|generated|migrations|third_party|node_modules)\/|(?:_test|\.gen|\.pb)\.go$|(?:^|\/)test_|Test\.php$/i
const tokens=/\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`[^`]*`|=>|[()[\]{},:]|[^\s]/g
function maps(file,lang,record){
 const py=lang==='py',stack=[]
 let prev='',literal=null
 for(const m of file.content.matchAll(tokens)){
  const t=m[0]
  if(t.startsWith('#')||t.startsWith('//')||t.startsWith('/*'))continue
  const top=stack.at(-1)
  if(t===(py?':':'=>')&&literal&&top?.keys){
   const {key,index}=literal
   if(top.keys.has(key)){
    record('duplicate literal mapping key',[top.keys.get(key),index],{identity:key.slice(0,60),key:key.slice(0,60)},
     'Two entries use the same literal key in one mapping. The later value replaces the first.',
     'Keep one definition or give the two entries distinct names.',
     'Load the mapping and check that each intended value is present under its own key.','source difference')
   }
   top.keys.set(key,index)
  }
  literal=null
  if(top?.keys&&(prev===top.start||prev===',')&&/^(['"])[\w. /-]{1,100}\1$/.test(t))literal={key:t.slice(1,-1),index:m.index}
  if('([{'.includes(t))stack.push({start:t,keys:t===(py?'{':'[')?new Map():null})
  else if(')]}'.includes(t))stack.pop()
  prev=t
 }
}
export function backendOutcomes(files,add){
 const stats={}
 for(const file of files){
  const lang=file.path.match(/\.(py|go|php)$/i)?.[1].toLowerCase()
  if(!lang||skip.test(file.path))continue
  const statsRow=stats[lang]??={checked:0,skipped:0,observations:0}
  const text=file.content
  if(typeof text!=='string'||text.length>450000||/Code generated .*DO NOT EDIT/.test(text.slice(0,500))){statsRow.skipped++;continue}
  statsRow.checked++
  const starts=[0]
  for(let i=text.indexOf('\n');i!==-1;i=text.indexOf('\n',i+1))starts.push(i+1)
  function loc(index){
   let a=0,b=starts.length
   while(a<b){const mid=(a+b)>>1;if(starts[mid]<=index)a=mid+1;else b=mid}
   return file.path+':'+a
  }
  const record=(kind,offsets,proof,detail,fix,retest,certainty='needs behavior check')=>{
   statsRow.observations++
   add({kind,evidence:offsets.map(loc),proof:{language:lang,...proof},detail,fix,retest,certainty})
  }
  if(lang==='py'||lang==='php')maps(file,lang,record)
  if(lang==='py'){
   const code=text.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#[^\n]*/g,s=>s.replace(/[^\n]/g,' '))
   for(const m of code.matchAll(/^[ \t]*(?:async\s+)?def\s+(\w+)\s*\(((?:[^()]|\([^()]*\)){0,2000})\)\s*(?:->[^:\n]*)?:/gm)){
    for(const param of m[2].matchAll(/(?:^|,)\s*(\w+)(?:\s*:\s*[^=,]+)?\s*=\s*((?:(?:datetime\.)?(?:datetime|date)\.(?:now|utcnow|today)|time\.time|timezone\.now)\s*\([^()]*\))\s*(?=,|$)/g)){
     record('time default fixed at function definition',[m.index],{identity:m[1]+'.'+param[1],operation:param[2]},
      'The default for '+m[1]+'.'+param[1]+' is evaluated once when the function is defined. Later calls that omit the argument reuse that time.',
      'If the caller expects the current time, use a None default and read the clock inside the call.',
      'Define the function, advance a controlled clock, and call it twice without the argument. Verify each timestamp reflects its invocation.','source control flow')
    }
    for(const param of m[2].matchAll(/(?:^|,)\s*(\w+)(?:\s*:[^=,]+)?\s*=\s*(?:\[\s*\]|\{\s*\}|set\(\))\s*(?=,|$)/g)){
     const offset=m.index+m[0].length,body=code.slice(offset,offset+6000)
     const match=new RegExp('^[ \\t]+'+param[1]+'\\.(append|extend|update|add|insert)\\s*\\(','m').exec(body)
     if(!match)continue
     const indent=m[0].match(/^[ \t]*/)[0].length
     const before=body.slice(0,match.index)
     if(before.split('\n').some(l=>l.trim()&&l.search(/\S/)<=indent)||new RegExp('\\b'+param[1]+'\\s*=').test(before)||/^\s*(?:async\s+)?(?:def|class)\s/m.test(before))continue
     record('mutable default reused across calls',[m.index,offset+match.index],{identity:m[1]+'.'+param[1],operation:match[1]},
      'A default collection is mutated in '+m[1]+'. Later calls can begin with prior values.',
      'Create a separate collection per call unless cross-call accumulation is intentional.',
      'Call twice with different inputs and no explicit collection. The second result should contain only the second input.')
    }
   }
  }
  if(lang==='go'){
   const code=text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`[^`]*`/g,s=>s.replace(/[^\n]/g,' '))
   for(const m of code.matchAll(/^\s*for\s+[^\n{]*\brange\s+[\w.]+\s*\{[ \t]*$/gm)){
    const start=m.index+m[0].length,segment=code.slice(start,start+6000)
    let level=1,opened=new Set()
    for(const x of segment.matchAll(/[{}]|(?:^|\n)[ \t]*(?:(\w+)\s*,\s*\w+\s*:=\s*(?:os\.(?:Open|OpenFile|Create)|http\.(?:Get|Post)|\w+\.Do)\s*\(|defer\s+(\w+)(?:\.Body)?\.Close\(\))/g)){
     if(x[0]==='{')level++
     if(x[0]==='}'&&!--level)break
     if(level!==1)continue
     if(x[1])opened.add(x[1])
     if(x[2]&&opened.has(x[2])){
      record('loop defers resource close until function exit',[m.index+m[0].indexOf('for'),start+x.index+(x[0].startsWith('\n')?1:0)],{identity:x[2],operation:'Close'},
       'Each iteration schedules a close for the enclosing function’s return. Long batches can keep many resources open.',
       'Scope each iteration to a helper with its own defer, or close the resource on every exit from that iteration.',
       'Use a counting test double for three items. Verify each resource closes before the following item opens.')
     }
    }
   }
   for(const m of code.matchAll(/\b(\w+)\s*:=\s*bufio\.NewScanner\(/g)){
    const part=code.slice(m.index,m.index+12000)
    const stop=part.indexOf('\n}')
    if(stop<0)continue
    const scope=part.slice(0,stop),id=m[1],loop=scope.indexOf('for '+id+'.Scan()')
    if(loop<0||scope.includes(id+'.Err(')||!/\breturn\s+(?:\w+,\s*)?nil\s*$/.test(scope))continue
    record('scanner loop returns without checking the final error',[m.index,m.index+loop],{identity:id,operation:'Scan'},
     'The scanner loop ends on either EOF or a read failure. The observed path returns nil without checking the scanner error here.',
     'Check the scanner error after iteration before reporting a complete import.',
     'Use a reader that returns one valid line and then a synthetic error. Verify the caller receives an incomplete result.')
   }
  }
  if(lang==='php'){
   const strings=[]
   const code=text.replace(tokens,(s,offset)=>{
    if(s.startsWith('#')||s.startsWith('//')||s.startsWith('/*'))return s.replace(/[^\n]/g,' ')
    if(/^['"]/.test(s))strings.push([offset,offset+s.length])
    return s
   })
   const quoted=i=>strings.some(([start,end])=>i>=start&&i<end)
   for(const m of code.matchAll(/\barray_filter\s*\(\s*explode\s*\(\s*['"][^'"\n]+['"]\s*,\s*\$[\w>_-]+\s*\)\s*\)/g))
    if(!quoted(m.index))record('default list filtering also drops zero',[m.index],{identity:'array_filter',sample:'1,0,2'},
     'Filtering split text without a callback drops the string “0” as well as empty fields. Verify that zero is an allowed option.',
     'Use an explicit empty-string predicate when zero must be retained.',
     'Parse a list containing 1, 0 and 2 and confirm that all three positions survive.')
   for(const m of code.matchAll(/(?:\bdate|->format)\s*\(\s*['"][^'"\n]*[HGh]:m:s[^'"\n]*['"]/g))
    if(!quoted(m.index))record('month token in clock minutes position',[m.index],{identity:'clock'},
     'PHP formats m as the month, even between the hour and seconds.',
     'Use i for minutes in the time portion of the format.',
     'Format a February timestamp at 12:47:03 and verify that it shows 47 minutes.')
  }
 }
 return stats
}
