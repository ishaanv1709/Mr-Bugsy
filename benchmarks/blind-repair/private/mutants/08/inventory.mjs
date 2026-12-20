export function run({events,stock}) {
  const log = [], seen = new Set()
  const active = new Map(), free = stock.map(row=>row.slice())
  const cell = (w,s)=>free.find(([x,y])=>x===w && y===s)
  function reserve(x) {
    for (const [s,n] of x.lines) if (cell(x.w,s)[2]<n) return false
    for (const [s,n] of x.lines) cell(x.w,s)[2] -= n
    x.state = 'held'
    return true
  }
  function process(id,t,op,a,b,c,d) {
    if (op==='order') {
      const lines = new Map()
      for (const [s,n] of b) {
        if (!cell(a,s)) return 'unsupported'
        lines.set(s,(lines.get(s)||0)+n)
      }
      const x = {w:a,state:'queued',lines}
      active.set(id,x)
      return reserve(x)?'ok':'queued'
    }
    if (op==='receive') {
      if (!cell(a,b)) return 'unsupported'
      cell(a,b)[2] += c
    } else {
      const x = active.get(a)
      if (!x) return 'missing'
      if (op==='ship') {
        if (x.state==='queued') return 'queued'
        const n = (x.lines.get(b)||0)-c
        if (n<0) return 'excess'
        if (n) x.lines.set(b,n)
        else x.lines.delete(b)
        if (!x.lines.size) active.delete(a)
        return 'ok'
      }
      active.delete(a)
      if (x.state==='held') for (const [s,n] of x.lines) cell(x.w,s)[2] += n
    }
    for (const x of active.values()) if (x.state==='queued' && !reserve(x)) break
    return 'ok'
  }
  for (const event of [...events].sort((x,y)=>x[1]-y[1])) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0],process(...event)])
  }
  const orders = [...active].map(([id,x])=>[id,x.w,x.state,
    [...x.lines.keys()].sort().map(s=>[s,x.lines.get(s)])])
  return {log,free,orders}
}

