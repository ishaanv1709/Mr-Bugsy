const minor=n=>Number.isSafeInteger(n)&&n>=0
export function total(lines,discountBps=0){
 if(!minor(discountBps)||discountBps>10000)throw RangeError('Invalid discount')
 let sum=0n
 for(const {price,units} of lines){
  if(!minor(price)||!minor(units))throw RangeError('Integer minor units required')
  sum+=BigInt(price)*BigInt(units)
 }
 const result=Number((sum*BigInt(10000-discountBps)+5000n)/10000n)
 if(!minor(result))throw RangeError('Out of range')
 return result
}
export function paymentAccepted({total,paid=0},amount){
 return minor(total)&&minor(paid)&&minor(amount)&&amount>0&&amount<=total-paid
}
