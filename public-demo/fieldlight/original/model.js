export function purchase(name, newsletter, available){
 const order={name,charge:49,paid:true,enrolled:false,pending:false,newsletter:true}
 if(available)order.enrolled=true
 return order
}
export function refresh(order,available){
 return {...order}
}
export function receipt(order){
 return 'Course ready'
}
