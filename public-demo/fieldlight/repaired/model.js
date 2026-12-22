export function purchase(name, newsletter, available){
 const order={name,charge:49,paid:true,enrolled:false,pending:!available,newsletter}
 if(available)order.enrolled=true
 return order
}
export function refresh(order,available){
 if(order.paid&&order.pending&&available)return {...order,enrolled:true,pending:false}
 return {...order}
}
export function receipt(order){
 return order.enrolled?'Course ready':'Payment received · Preparing your course'
}
