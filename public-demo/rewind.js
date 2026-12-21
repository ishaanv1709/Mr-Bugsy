const at=id=>document.getElementById('rw-'+id)
let report,example
const show=(name,value)=>{at(name).textContent=value}
async function start(){
 try{
  if(!report){
   const response=await fetch('/rewind.json')
   if(!response.ok)throw Error()
   report=await response.json()
  }
  example=report.changes.find(c=>c.name==='shipping')
  show('input','The first sampled disagreement is a $'+example.input.cart+' cart. Here is what that customer would have paid for shipping.')
  at('grid').replaceChildren()
  const phone=report.changes.find(c=>c.name==='phone required')
  report.revisions.forEach((name,i)=>{
   const cell=document.createElement('div')
   cell.className='rw-cell'+(example.values[i]!==example.values[0]?' rw-drift':'')
   const title=document.createElement('small')
   title.textContent=(i+1)+' / '+name.toUpperCase()
   const fee=document.createElement('strong')
   fee.textContent='$'+example.values[i]+' fee'
   cell.append(title,fee,document.createTextNode(phone.values[i]===true||phone.values[i]==='true'?'Phone required':'Phone optional'))
   at('grid').append(cell)
  })
  at('panel').hidden=false
  at('start').hidden=true
  show('status','Shipping recovered. The new phone requirement remained. Should a $50 cart ship free?')
 }catch{show('status','The example report could not load. Try again.')}
}
function choose(expected){
 const different=example.values.flatMap((v,i)=>v===expected?[]:[i+1])
 show('status','Your rule flags revisions '+different.join(' and ')+'. Latest shipping '+(example.values.at(-1)===expected?'matches':'differs')+'. Review the phone requirement separately.')
 const guard={...example.guard,expected}
 at('save').href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(guard,null,2))
 at('save').hidden=false
}
at('start').onclick=start
at('free').onclick=()=>choose(0)
at('paid').onclick=()=>choose(7)
if(location.hash==='#rewind')start()
