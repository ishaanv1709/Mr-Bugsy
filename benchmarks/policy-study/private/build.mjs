import {readFileSync,writeFileSync} from 'node:fs'
let seed = 193841
const rand = n => (seed = seed*16807 % 2147483647) % n
const pick = a => a[rand(a.length)]
const shuffle = a => {
  for(let i=a.length-1;i>0;i--) {
    const j=rand(i+1)
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
const save=(file,obj)=>writeFileSync(file+'.json',JSON.stringify(obj,null,2)+'\n')
const flag=[false,true], limit=(max,min=0)=>({min,max})
const schema={
 shipping:{
  zone:['metro','regional','rural','island','cross_border'],
  service:['economy','standard','express','overnight'],
  parcel:['envelope','box','tube','crate','cooler'],
  account:['guest','member','merchant','enterprise'],
  signature:flag, weekend:flag, weight_g:limit(30000,1), value_cents:limit(250000), distance_km:limit(6000)
 },
 benefits:{
  tier:['trial','starter','team','business','scale'],
  region:['americas','emea','apac','oceania'],
  industry:['retail','education','nonprofit','software','finance'],
  channel:['direct','partner','marketplace','reseller'],
  annual:flag, verified:flag, seats:limit(2500,1), tenure_days:limit(3650), storage_gb:limit(10000)
 },
 rebates:{
  product:['events','compute','archive','egress','search'],
  segment:['developer','growth','corporate','strategic'],
  pool:['east','west','central','north','south'],
  contract:['flex','reserved','committed','prepaid'],
  autopay:flag, rollover:flag, units:limit(1000000), spend_cents:limit(5000000), active_days:limit(31)
 }
}
save('public/schema',schema)
const specs={
shipping:`
letter_rate p0 w1-100 s01 z012
metro_courier z0 s23 d0-40 w1-5000
freight_quote p13 w20001-30000 z1234 a23
coolant_pack p4 s23 w800-16000 e0
long_route z123 s01 d1201-4700 a123
customs_form z4 v2000-250000 p1234
vip_pickup a3 z01 w1-15000 e0
island_barge z3 s01 p134 d100-3000
tube_sort p2 w250-4000 s012 i0
weekend_rush e1 s23 z012 v5000-120000
secure_handoff i1 v50000-250000 a012 p013
bulk_lane a23 w5000-18000 d51-999 s01
fragile_scan p14 s12 v15000-84999 i1
remote_fuel z23 d800-6000 w3001-30000
free_standard a12 s1 v7500-49999 z012
express_credit s2 a23 d0-300 w1-2500
locker_drop p01 i0 w1-2000 z01
cargo_screen p23 z34 v30000-250000 s12
manifest_check a23 z4 w100-22000 i1
urban_window z0 e1 d10-15 s12
starter_coupon a0 v2500-3999 s01 p01
crate_lift p3 w12000-30000 z012 e0
priority_sort s23 a13 w1001-6000 i0
regional_relay z1 d150-700 p124 w1-8000
micro_parcel w1-50 p01 a012 s01
insurance_step v49900-50099 i0 z1234
night_dispatch s3 z01 e0 w1-7000
fleet_discount a3 d500-2500 p13 s12
chilled_relay p4 z12 d200-550 w500-9999
preclearance z4 v80000-250000 a23 s23
oversize_tube p2 w4001-12000 d251-1800
distance_review d995-1005 s012 a12 e1
local_return z01 d0-99 p012 i1
light_export z4 w1-499 p02 v1-20000
pallet_band p3 w19950-20050 a23 s01
member_upgrade a1 v10000-30000 s12 e0
resort_supply z3 p34 w2500-25000 a23 i1
rural_weekend z2 e1 d100-900 s01
sample_lane v0-499 p014 w1-300 z014
bonded_transfer z34 a3 i1 v125000-250000 d1000-6000`,
benefits:`
guided_setup t01 n0-30 s1-10 c02
team_chat t234 s3-250 v1
audit_export t34 i34 v1 g20-10000
education_grant i1 v1 s10-500 r012
partner_hours c13 t234 n60-730 a1
trial_extension t0 n12-15 s1-25 v1
storage_boost g80-500 t12 a1 i03
nonprofit_rate i2 v1 t123 s1-200
priority_review r13 t34 n90-3650 s50-2500
marketplace_credit c2 a1 n0-120 g0-250
annual_gift a1 n360-370 t1234
training_bundle s25-99 t23 c01 v1
dedicated_manager t4 s500-2500 n180-3650
sandbox_access i34 t234 v1 g1-2000
reseller_demo c3 n0-45 t012 a0
regional_webinars r23 i012 s2-80
migration_help g500-4000 t34 c03 n0-90
small_team_pass s2-5 t12 a0 n7-180
vault_trial g950-999 t23 i04 v1
finance_retention i4 t34 a1 n365-3650
archive_preview g2000-8000 r01 v1 t34
founder_support c0 t12 s1-15 n0-60
retail_season i0 r023 s20-300 a1
renewal_session n710-730 a1 c013 s10-1000
privacy_workshop r1 i134 v1 s5-500
beta_workspace t02 i3 c02 g0-100
campus_license i1 s300-2500 a1 t34
seat_bridge s49-51 t23 n30-500 v1
legacy_restore n1095-3650 g100-5000 t134
agency_dashboard c13 s10-150 v1 t234
free_backup g0-50 a1 t123 r02
regional_success r3 t34 s100-2500 c01
accelerator n30-89 i03 s6-40 c02
guest_pack t23 s10-49 g10-999 a0
quota_warning g4990-5000 v0 t34
community_office i12 c01 n0-365 t012
enterprise_lab t4 v1 g1000-10000 s200-2000 a1
annual_conversion a0 n300-359 t123 c02
trial_restore t0 v1 g1-25 n16-21
loyalty_pool n1800-3650 s25-2500 t234 r013 a1`,
rebates:`
event_volume p0 u100000-750000 s12
reserved_compute p1 c12 d20-31 b50000-3000000
archive_loyalty p2 r1 d25-31 s123
west_transfer l1 p3 u1000-100000 c03
search_starter p4 s0 b1000-25000 a1
prepaid_bonus c3 b100000-1000000 d10-31
month_close d30-31 a1 s23 c12
low_activity d1-5 u1-5000 s01
central_burst l2 p01 u800000-1000000 r0
strategic_match s3 b500000-5000000 c23 a1
weekend_pack d6-8 l03 p04 u100-50000
flex_credit c0 a1 b25000-150000 s01
north_reserve l3 c1 p12 d15-31
rollover_cap r1 u499900-500100 c123
growth_bonus s1 d16-30 b20000-200000 p014
pool_balancing l124 u300000-900000 p13 c12
commit_floor c2 b99900-100099 a1
developer_lab s0 p14 d1-14 u1-10000
south_egress l4 p3 b5000-500000 r0
sustained_load d28-31 u600000-1000000 s23
archive_restore p2 u10000-50000 c03 a1
early_payment a1 b10000-99999 d1-10
small_search p4 u50-999 s01 r0
zero_spend b0-0 u1-10000 c03
east_peak l0 u200000-500000 d20-31 p01
idle_commit d0-2 c12 b50000-500000
volume_step u99950-100050 p034 a1
corporate_pool s2 l012 b250000-1500000 r1
transfer_pair p03 l14 d12-25 c13
monthly_roll r1 d29-31 b10000-250000 c23
elastic_tier c0 p14 u50001-250000 s12
compute_trial p1 d1-7 b1-10000 a0
cross_pool l034 s23 u150000-1000000 a1
retention_credit r0 c12 d26-31 s12
premium_search p4 b150000-2000000 s23 d21-31
high_watermark b3999900-4000100 c23 s23
meter_adjustment u1-100 p023 d1-3
growth_renewal s1 c23 r1 d15-31 a1
data_bundle p23 l023 u25000-200000 b10000-500000
annual_trueup c2 s3 b2000000-5000000 d30-31 r1`
}
for(const [domain,spec] of Object.entries(specs)) {
 const fields=schema[domain]
 const keys=Object.keys(fields)
 const codes={shipping:'zspaiewvd',benefits:'tricavsng',rebates:'pslcarubd'}[domain]
 const rules=spec.trim().split('\n').map((line,index)=>{
  const [label,...terms]=line.split(' ')
  const when={}
  for(const term of terms){
   const k=keys[codes.indexOf(term[0])], f=fields[k]
   when[k]=Array.isArray(f)?[...term.slice(1)].map(x=>f[x]):term.slice(1).split('-').map(Number)
   if(!f||when[k].some(x=>x===undefined)||k===undefined)throw Error(line)
  }
  return {id:domain[0].toUpperCase()+String(index+1).padStart(2,'0'),label,when}
 })
 save('private/reference/'+domain,rules)
 const draft=structuredClone(rules)
 for(const [i,{when}] of shuffle([...draft]).entries()){
  for(const k of shuffle(Object.keys(when)).slice(0,i<8?0:i<22?1:i<35?2:3)){
   const field=fields[k], a=when[k]
   if(Array.isArray(field)){
    if(a.length>1 && rand(3)===0) a.splice(rand(a.length),1)
    else {
      const x=pick(field.filter(y=>!a.includes(y)))
      if(field.length>2 && rand(2)) a.push(x)
      else a[rand(a.length)]=x
      when[k]=field.filter(x=>a.includes(x))
    }
   } else {
    const j=rand(2)
    const shift=pick([1,1,2,5,10,Math.ceil((a[1]-a[0]+1)/10)])
    const choices=[shift,-shift,1,-1].map(x=>a[j]+x).filter(x=>j?x<=field.max&&x>=a[0]:x>=field.min&&x<=a[1])
    a[j]=choices[0]??a[j]
    if(!choices.length) a[1]++
   }
  }
 }
 save('public/rules/'+domain,draft)
}
