export function run({plan,annual,seats}) {
 const benefits=[]
 if(plan==='pro'&&annual&&seats>=50)benefits.push('concierge')
 if(seats>=100&&seats<=1000)benefits.push('volume')
 return benefits
}
