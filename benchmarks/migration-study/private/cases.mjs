export const subscriptions = [], warehouse = [], ledger = []

for (let i = 0; i < 4; i++) {
  const days = 28+i
  const seats = i+1
  const use = (day,units) => ({day,type:'use',units})
  const change = (day,plan='basic',n=1) => ({day,type:'change',plan,seats:n})
  const bill = (events, opts={}) => subscriptions.push({
    days, seats, plan:'basic', percent:0, limit:0, taxBps:0, credit:0, events, ...opts
  })
  bill([use(2,100*seats)])
  bill([change(1,'pro',4+i),use(days,1300)],{percent:25,limit:500})
  bill([use(1,100*seats+1+i)])
  bill([use(2,90*seats),use(3,10*seats+20)],{limit:5000,percent:25})
  bill([change(3+i,'pro',1+i%2),use(days,900)])
  bill([],{percent:10+i})
  bill([use(1,5)],{taxBps:1000, credit:200*seats})
  bill([],{taxBps:500+i*100, credit:10000})
  const length = Array.from({length:days-1},(_,j)=>j+1).find(n=>100*n/days%1>=0.5)
  bill([use(1,Math.ceil(100*length/days)),change(length+1,'pro',4)],{seats:1})
  bill([change(2,'pro',4),change(days,'basic',2)],{taxBps:1200,percent:15,limit:100})
  bill([change(1,'pro',2),change(5),use(5,153+i),change(days-2,'pro',4),use(days,500)],{percent:15,credit:75,taxBps:900})
  bill([use(1,100*seats+10*(i+1))],{credit:300})

  const pack = i+3
  const lot = (id,qty,expires=20) => ({id,qty,expires})
  const hold = (order,qty,partial=false,unit='each',day=1) => ({type:'hold',order,qty,partial,unit,day})
  const ship = (order,day=2) => ({type:'ship',order,day})
  const cancel = (order,day=2) => ({type:'cancel',order,day})
  const check = (lots,...events)=>warehouse.push({lots,pack,today:10,events})
  const n = 3*pack
  check([lot('a',n),lot('b',pack,2)],hold('x',pack),ship('x',1))
  check([lot('a',n-1)])
  check([lot('z',pack),lot('a',n)],hold('x',pack),ship('x'))
  check([lot('z',n,1),lot('a',n)],hold('x',pack))
  check([lot('a',n)],hold('x',n+1),hold('y',pack),cancel('x'))
  check([lot('a',pack+1,12),lot('b',pack)],hold('x',4,true,'case'))
  check([lot('a',pack,2+i),lot('b',n)],hold('x',pack+1),ship('x',2+i),hold('y',n,false,'each',8))
  check([lot('a',n)],hold('x',1,false,'case'),cancel('x'),ship('x',3),hold('y',n,true,'each',4))
  check([lot('a',n,4+i)],hold('x',n+3,true),ship('x',10))
  check([lot('a',n),lot('b',pack,5)],hold('x',2,false,'case'),ship('x',3),cancel('x',5))
  check([lot('b',n),lot('a',pack,6)],hold('x',pack,true),hold('y',n+2,true),cancel('y',4))
  check([lot('a',n),lot('c',pack-1,13)],hold('x',8,true,'case'),hold('y',1),cancel('x'),hold('z',n,false,'each',3))

  const daily = 1000*(i+1)
  const pay = (id,amount,day=1,account='a',currency='usd')=>({type:'pay',id,amount,day,account,currency})
  const rev = (ref,day=1)=>({type:'reverse',ref,day})
  const audit = (events,opts={})=>ledger.push({
    accounts:[{id:'a',balance:daily*4},{id:'b',balance:100}],
    rates:{usd:10000,eur:11500},minimum:0,feeBps:0,daily,events,...opts
  })
  audit([pay('x',daily)])
  audit([pay('x',daily/2),pay('y',daily/2),pay('z',50)])
  audit([pay('x',104+i*20,1,'a','eur')])
  audit([pay('x',101+i)],{feeBps:100})
  audit([pay('x',daily+1,1,'b'),rev('x')])
  audit([pay('x',daily/2),rev('x',3),rev('x',4)],{minimum:5+i})
  audit([pay('x',daily/2),pay('y',daily-100,2),rev('x',2),pay('z',200,2)])
  audit([pay('x',daily/2),rev('x'),pay('y',daily-1),rev('x')],{minimum:10})
  audit([pay('x',100,1,'b'),pay('y',daily-1),pay('z',daily-1,2)])
  audit([pay('x',100+i,1,'b'),rev('x'),pay('y',80,2,'b')],{minimum:3})
  audit([pay('x',daily-5),pay('y',10),rev('y'),rev('x'),pay('z',30)])
  audit([pay('x',104+i*20,1,'a','eur'),pay('y',100,2,'b'),rev('x',2),pay('z',daily,2)],{feeBps:120})
}

// Independent histories. Reset the deterministic generator per scenario.
for (let i = 1; i <= 24; i++) {
  let state = Math.imul(i, 7919)
  function draw(n) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state * n / 4294967296)
  }
  const plan = () => draw(2) ? 'basic' : 'pro'
  const days = 28 + draw(4)
  const billing = {days, plan:plan(), seats:1+draw(8), percent:draw(5)*5, limit:draw(4)*200,
    taxBps:draw(4)*375, credit:draw(3)*1000, events:[]}
  const stock = {today:days, pack:2+draw(8), lots:Array.from({length:6},(_,j)=>({
    id:'l'+(6-j), qty:1+draw(50), expires:5+5*draw(8)
  })), events:[]}
  const payments = {accounts:['a','b','c'].map(id=>({id,balance:500+draw(10000)})),
    rates:{usd:10000,eur:9800+draw(2000)}, minimum:draw(5), feeBps:draw(5)*25, daily:500+draw(3000), events:[]}
  let orders = 0, transfers = 0
  for (let day = 1; day <= days; day++) {
    if (!draw(11)) billing.events.push({day,type:'change',plan:plan(),seats:1+draw(6)})
    if (!draw(4)) billing.events.push({day,type:'use',units:1+draw(240)})
    if (!draw(2)) {
      if (orders && draw(2)) stock.events.push({day,type:draw(2)?'cancel':'ship',order:'o'+draw(orders)})
      else stock.events.push({day,type:'hold',order:'o'+orders++,qty:1+draw(15),partial:!!draw(2),unit:draw(2)?'each':'case'})
    }
    if (!draw(4)) {
      const count = 1+draw(4)
      for (let j=0; j<count; j++) {
        if (transfers && !draw(4)) payments.events.push({day,type:'reverse',ref:'p'+draw(transfers)})
        else payments.events.push({day,type:'pay',id:'p'+transfers++,account:payments.accounts[draw(3)].id,
          amount:10+draw(1500),currency:draw(4)?'usd':'eur'})
      }
    }
  }
  subscriptions.push(billing)
  warehouse.push(stock)
  ledger.push(payments)
}
