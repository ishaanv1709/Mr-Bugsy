const root=document.getElementById('examples')
const select=id=>root.querySelector('#'+id)
const project=select('example-project'),kind=select('example-kind'),list=select('example-list')
const filters={
 recovered:c=>c.before==='different'&&c.after==='consistent',
 gained:c=>c.before==='unknown'&&c.after!=='unknown',
 unknown:c=>c.after==='unknown',
 different:c=>c.after==='different',
 all:()=>true
}
async function start(){
 const response=await fetch('/examples.json')
 if(!response.ok)throw Error()
 const {projects,intro,scope}=await response.json()
 select('example-intro').textContent=intro
 select('example-scope').textContent=scope
 for(const p of projects)project.add(new Option(p.project,p.project))
 let visible=10
 function render(){
  const rows=projects.filter(p=>!project.value||p.project===project.value).flatMap(p=>p.cases.filter(filters[kind.value]).map(c=>({p,c})))
  select('example-count').textContent=rows.length+' examples'
  list.replaceChildren()
  for(const {p,c} of rows.slice(0,visible)){
   const row=document.createElement('li'),link=document.createElement('a'),note=document.createElement('span')
   const [path,line]=c.site.split(':')
   link.href='https://github.com/'+p.project+'/blob/'+p.revision+'/'+path.split('/').map(encodeURIComponent).join('/')+'#L'+line
   link.textContent=p.project+' / '+c.symbol+' · line '+line
   const why=c.reason|| (c.fixture?.offset!==undefined?'Mocked timezone offset':c.fixture?.advance?'Elapsed test time':c.fixture?.time!==undefined?'Fixed UTC clock':c.before==='different'?'Numeric locale sorting':'')
   note.textContent=c.before+' → '+c.after+(why?' · '+why:'')
   row.append(link,note)
   list.append(row)
  }
  select('example-more').hidden=visible>=rows.length
 }
 project.onchange=kind.onchange=()=>{visible=10;render()}
 select('example-more').onclick=()=>{visible+=25;render()}
 render()
}
start().catch(()=>{select('example-intro').textContent='The example records could not load. Open the downloadable report below.'})
