import {quote} from '../../src/carrier-rate.js'
import {fitCarrier} from '../../src/carrier-fit.js'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
let seed=2607
const pick=n=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)%n
const bool=()=>pick(223)%2===0
function contract(){
 return {divisor:[3000,4000,5000,6000,7000][pick(5)],step:[100,250,500,1000][pick(4)],pool:bool(),included:pick(6),threshold:8+pick(33),
 first:30+pick(300),extra:10+pick(220),zones:[500,1000,1700,2500].map(v=>v+pick(300)),minimum:700+pick(500),
 fuelBps:pick(3501),rounding:['round','floor','ceil'][pick(3)],remote:25+pick(1000),residential:10+pick(400),fuelOnFees:bool()}
}
export function practice(i){
 const original=contract()
 const terms=i%7===0?structuredClone(original):contract()
 function sample(j){
  const zone=pick(791)%4,remote=j>=80&&bool(),residential=j>=80&&bool()
  const n=j%60+1
  const pieces=1+pick(3)
  const packages=Array.from({length:pieces},()=>({grams:1+pick(Math.ceil(original.step*n/pieces)),cm3:1+pick(Math.ceil(original.step*n*original.divisor/1000/pieces))}))
  const shipment={zone,packages,remote,residential}
  return {shipment,expected:quote(original,shipment)}
 }
 const row={id:'practice'+i,terms,quotes:Array.from({length:160},(_,j)=>sample(j))}
 const fresh=Array.from({length:400},(_,j)=>sample(80+j))
 return {row,fresh}
}
if(fileURLToPath(import.meta.url)===process.argv[1]){
 let exact=0,correct=0,unresolved=0,multiple=0
 const list=[]
 for(let i=0;i<50;i++){
  const {row,fresh}=practice(i)
  const result=fitCarrier(row)
  const pass=fresh.filter(({shipment,expected})=>quote(result.candidate,shipment)===expected).length
  correct+=pass
  if(pass===fresh.length)exact++
  if(result.status==='pending')unresolved++
  if(result.solutionsFound>1)multiple++
  if(i<3)list.push(row)
 }
 console.log({exact,correct,unresolved,multiple})
 if(process.argv.includes('--demo'))writeFileSync(new URL('../../examples/carriers.json',import.meta.url),JSON.stringify(list)+'\n')
}
