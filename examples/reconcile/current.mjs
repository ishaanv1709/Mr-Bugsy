// A workspace buys capacity in ten-seat packs. The free tier covers the first five seats.
export function run({seats,price,credit}) {
  const packs=Math.floor(Math.max(0,seats-5)/10)
  const due=Math.max(0,packs*price-credit)
  return {packs,due,paid:due<=0}
}
