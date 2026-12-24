import {production} from './application-map.js'

// Connect a filtered collection, its paginator, and the included empty state.
// Require the same named context and a unique template to avoid merging unrelated lists.
export function searchEmpty(files,add){
 const templates=files.filter(f=>production(f.path)&&/\.html?$/.test(f.path))
 const at=(f,i)=>f.path+':'+f.content.slice(0,i).split('\n').length
 const choices=new Map()
 for(const f of templates){
  for(const m of f.content.matchAll(/\{%\s*if\s+(\w+)\.is_empty\s*%\}\s*\{%\s*include\s+["']([\w./-]+\.html?)["']\s*%\}/g)){
   const list=choices.get(m[1])||[]
   list.push({at:at(f,m.index),name:m[2]})
   choices.set(m[1],list)
  }
 }
 if(!choices.size)return
 for(const f of files){
  if(!production(f.path)||!f.path.endsWith('.py')||!f.content.includes('Paginator('))continue
  for(const m of f.content.matchAll(/^class\s+([A-Z]\w*?)Context(?:\([^)]*\))?:/gm)){
   const key=m[1].replace(/([a-z])([A-Z])/g,'$1_$2').toLowerCase()
   const links=choices.get(key)
   if(links?.length!==1)continue
   const body=f.content.slice(m.index+m[0].length,m.index+6400).split(/^class\s/m)[0]
   const setup=/^[ \t]*(\w+)[ \t]*=[ \t]*[^\n]*(?:search|filter|\.query)\b[^\n]*$/gim
   for(const filtered of body.matchAll(setup)){
    const tail=body.slice(filtered.index+filtered[0].length)
    const pagination=new RegExp('^(\\s*)(\\w+)\\s*=\\s*Paginator\\(\\s*'+filtered[1]+'\\s*,','m').exec(tail)
    if(!pagination)continue
    const empty=new RegExp('self\\.is_empty\\s*=\\s*'+pagination[2]+'\\.count\\s*==\\s*0\\s*$','m').exec(tail)
    if(!empty||empty.index<pagination.index)continue
    const matching=templates.filter(t=>t.path.endsWith('/'+links[0].name)||t.path===links[0].name)
    if(matching.length!==1)continue
    const t=matching[0],phrase=/\b(?:you have no|you don['’]t have any|no)\s+[\w -]{2,48}\s+yet\b/i.exec(t.content)
    if(!phrase||/no (?:search )?(?:results|matches)|clear (?:the )?(?:filter|search)|\{%\s*(?:el)?if\s+(?:not\s+)?[\w.]*\b(?:search|filters?|query)\b/i.test(t.content))continue
    const offset=m.index+m[0].length+filtered.index+filtered[0].length
    add({kind:'filtered results use a first-time empty state',certainty:'needs behavior check',
     evidence:[at(f,offset+empty.index),links[0].at,at(t,phrase.index)],
     proof:{identity:key,labels:phrase[0],inputs:['empty collection','existing collection, valid query with no matches']},
     detail:'The filtered paginator can be empty even when the collection contains records. Both paths appear to show “'+phrase[0]+'”.',
     fix:'Distinguish no matches from an empty collection. Offer Clear search for the former and onboarding for the latter.',
     retest:'Save one item. Search for an absent term and expect a no-results message. Clear the search and expect the saved item. Check that a new account still sees onboarding.'})
    break
   }
  }
 }
}
