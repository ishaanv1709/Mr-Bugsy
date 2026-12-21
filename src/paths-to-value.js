import {posix} from 'node:path'
// Report relationships visible in the supplied files. A dependency is not proof of invocation.
export function pathsToValue(files){
 const names=new Set(files.map(f=>f.path))
 const paths=[]
 const edges=new Map()
 const missing=new Set()
 for(const f of files){
  const deps=new Set()
  if(!/\.[cm]?[jt]sx?$/.test(f.path))continue
  for(const [,spec] of f.content.matchAll(/(?:\bfrom\s*|\b(?:import|require)\s*\(?\s*)['"]((?:\.\.?\/|@\/)[^'"]+)['"]/g)){
   const bases=spec.startsWith('@/')?[spec.slice(2),'src/'+spec.slice(2)]:[posix.join(posix.dirname(f.path),spec)]
   const hits=new Set(bases.flatMap(p=>['','.js','.jsx','.ts','.tsx','.mjs','/index.js','/index.ts','/index.tsx'].map(e=>p+e)).filter(p=>names.has(p)))
   if(hits.size===1)deps.add([...hits][0])
   else missing.add(f.path)
  }
  edges.set(f.path,[...deps])
  const patterns=[['Next.js page',/(^|\/)app\/(.*\/)?page\.[jt]sx?$/],['Next.js API',/\bapp\/(.*\/)?route\.[jt]s$/],['Pages API',/pages\/api\//],['Express route',/\b(?:app|router)\.(get|post|put|delete|patch)\s*\(/],['Prisma model',/\bprisma\.\w+\./],['Server action',/['"]use server['"]/],['Worker',/new Worker\(|queue\.process/],['Checkout',/checkout\.sessions|paymentIntents/],['Customer email',/sendMail\(|emails\.send/],['Cache',/redis\.(get|set)/]]
  for(const [role,pattern] of patterns)if(pattern.test(f.path)||pattern.test(f.content))paths.push({role,path:f.path})
 }
 for(const p of paths){
  const visited=new Set([p.path]),q=[p.path]
  while(q.length&&visited.size<50){
   const current=q.shift()
   for(const next of edges.get(current)??[])if(!visited.has(next)&&visited.size<50){visited.add(next);q.push(next)}
  }
  p.related=paths.filter(x=>x.path!==p.path&&visited.has(x.path)).slice(0,10).map(x=>({role:x.role,path:x.path}))
 }
 return {paths,unresolvedImportsIn:[...missing],scope:'Sampled import relationships only. Runtime calls are unverified.'}
}
