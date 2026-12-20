import {readFileSync} from 'node:fs'
for(const name of ['start','alone','qa','bugsy']){
 const {pay,reserve}=await import('./'+name+'.mjs')
 const l={total:100,paid:20,receipts:new Set()}, c=[]
 const tests=[
 ()=>pay(l,'a',30)===true&&l.paid===50,
 ()=>pay(l,'a',30)===false&&l.paid===50,
 ()=>pay(l,'b',51)===false&&l.paid===50,
 ()=>pay(l,'b',50)===true&&l.paid===100,
 ()=>pay({total:100,paid:0,receipts:new Set()},'x',1.5)===false,
 ()=>pay({total:100,paid:0,receipts:new Set()},'x',0)===false,
 ()=>reserve(c,'r',5,10)===true&&c.length===1,
 ()=>reserve(c,'r',7,11)===false&&c.length===1,
 ()=>reserve(c,'r',4,12)===false&&c.length===1,
 ()=>reserve(c,'z',5,10)===true,
 ()=>reserve(c,'r',10,20)===true,
 ()=>reserve(c,'q',0,1441)===false,
 ()=>reserve(c,'r',0,0)===false,
 ()=>reserve(c,'r',22.5,25)===false]
 console.log(name,tests.map(f=>{try{return f()?'pass':'fail'}catch{return 'error'}}))
}
