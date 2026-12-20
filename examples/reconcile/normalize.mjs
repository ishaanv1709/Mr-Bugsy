export function run(x){
  return x.seats>=0 && x.price>0 && x.credit>=0 ? x : null
}
