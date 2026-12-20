// Shared public input constraints, available to every arm.
export function prepare(x) {
  const bound=(v,a,b)=>Math.min(b,Math.max(a,v))
  const unique=a=>[...new Map(a.map(v=>[v.id,v])).values()]
  const known=new Set()
  const days=new Set()
  if(x.days!=null){
    x.days=bound(x.days,28,31)
    x.seats=bound(x.seats,1,100)
    x.percent=bound(x.percent,0,100)
    x.limit=bound(x.limit,0,1e6)
    x.taxBps=bound(x.taxBps,0,3000)
    x.credit=bound(x.credit,0,1e7)
  }else if(x.lots){
    if(!x.lots.length)return null
    x.today=bound(x.today,1,365)
    x.pack=bound(x.pack,1,100)
    x.lots=unique(x.lots).slice(0,40)
    for(const l of x.lots){l.expires=bound(l.expires,1,365);l.qty=bound(l.qty,1,10000)}
  }else{
    if(!x.accounts.length)return null
    x.accounts=unique(x.accounts).slice(0,40)
    for(const a of x.accounts)a.balance=bound(a.balance,0,1e7)
    x.daily=bound(x.daily,1,1e7)
    x.feeBps=bound(x.feeBps,0,3000)
    x.minimum=bound(x.minimum,0,10000)
    for(const k of Object.keys(x.rates)) x.rates[k]=bound(x.rates[k],1000,1e5)
  }
  for(const e of x.events)e.day=bound(e.day,1,x.days??x.today??365)
  x.events.sort((a,b)=>a.day-b.day||Number(b.type==='change')-Number(a.type==='change'))
  x.events=x.events.filter((e,i)=>{
    if(e.type==='change'&&e.plan){
      if(days.has(e.day))return false
      days.add(e.day)
      e.seats=bound(e.seats,1,100)
    }else if(e.type==='use'&&e.units!=null)e.units=bound(e.units,1,1e5)
    else if(e.type==='pay'&&e.amount!=null){
      e.amount=bound(e.amount,10,1e6)
      if(!x.accounts.some(a=>a.id===e.account))e.account=x.accounts[0].id
      if(known.has(e.id))e.id='n'+i
      known.add(e.id)
    }else if(e.type==='hold'&&e.qty!=null){
      e.qty=bound(e.qty,1,10000)
      if(known.has(e.order))e.order='n'+i
      known.add(e.order)
    }else if(e.type==='reverse'&&e.ref)return known.has(e.ref)
    else if(['ship','cancel'].includes(e.type)&&e.qty==null)return known.has(e.order)
    else return false
    return true
  })
  return x
}
