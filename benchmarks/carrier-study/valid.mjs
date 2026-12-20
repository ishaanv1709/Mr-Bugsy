
const divisors=[3000,4000,5000,6000,7000], steps=[100,250,500,1000], modes=['floor','round','ceil']
const int=(n,lo,hi)=>Number.isInteger(n)&&lo<=n&&n<=hi
const bool=x=>typeof x==='boolean'
const prefer=(x,xs)=>[x,...xs.filter(y=>x!==y)]
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i)
const keys=['divisor','step','pool','included','threshold','first','extra','zones','remote','residential','fuelOnFees','fuelBps','rounding','minimum']
export function valid(t){
 return t&&keys.every(k=>Object.hasOwn(t,k))&&Object.keys(t).length===keys.length&&
  divisors.includes(t.divisor)&&steps.includes(t.step)&&bool(t.pool)&&bool(t.fuelOnFees)&&modes.includes(t.rounding)&&
  int(t.included,0,5)&&int(t.threshold,8,40)&&int(t.first,1,500)&&int(t.extra,1,500)&&
  int(t.minimum,0,5000)&&int(t.remote,0,3000)&&int(t.residential,0,3000)&&int(t.fuelBps,0,3500)&&
  Array.isArray(t.zones)&&t.zones.length===4&&t.zones.every(x=>int(x,0,5000))
}
