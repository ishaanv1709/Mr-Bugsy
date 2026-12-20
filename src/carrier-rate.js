// Contract v1. All amounts are integer cents, all dimensions are metric.
export function units(t, shipment){
 let weight=0
 for(const {grams,cm3} of shipment.packages){
   const charge=Math.max(grams,Math.ceil(cm3*1000/t.divisor))
   weight+=t.pool ? charge : Math.ceil(charge/t.step)
 }
 return t.pool ? Math.ceil(weight/t.step) : weight
}
export function quote(t, shipment){
 const n=units(t,shipment)
 const low=Math.max(0,Math.min(n,t.threshold)-t.included)
 const high=Math.max(0,n-t.threshold)
 const line=Math.max(t.minimum,t.zones[shipment.zone]+low*t.first+high*t.extra)
 const fees=(shipment.remote?t.remote:0)+(shipment.residential?t.residential:0)
 const fuel=Math[t.rounding]((line+(t.fuelOnFees?fees:0))*t.fuelBps/10000)
 return line+fees+fuel
}
