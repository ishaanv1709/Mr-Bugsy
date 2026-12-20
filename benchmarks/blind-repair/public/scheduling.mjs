export function run({events,rooms}) {
  const log = [], seen = new Set()
  const confirmed=[], waiting=[]
  function process(id,t,op,a,b,c,d) {
    if (op==='book') {
      if (!rooms.includes(a)) return 'room'
      const row=[id,a,b,c]
      if (confirmed.some(([,r,s,e])=>a===r && b<e && c>s)) {
        waiting.push(row)
        return 'waiting'
      }
      confirmed.push(row)
    } else {
      const i=confirmed.findIndex(row=>row[0]===a)
      if (i===-1) return 'missing'
      if (op==='cancel') confirmed.splice(i,1)
      else confirmed[i]=[a,b,c,d]
    }
    return 'ok'
  }
  for (const event of events) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0],process(...event)])
  }
  return {log,confirmed,waiting}
}

