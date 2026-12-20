export function run({events,period,base,first,low,high}) {
  const log = [], seen = new Set()
  const windows=[]
  function process(id,t,op,a,b,c,d) {
    const k=Math.floor(t/period)
    while (windows.length<=k) windows.push([windows.length,false,0,0,base,0])
    if (op==='close') {
      if (a>=k) return 'open'
      windows[a][1]=true
    } else {
      const row=windows[k]
      row[2]+=b
      row[4]=Math.max(0,base-row[2])
      row[5]=Math.max(0,row[2]-base)*low
    }
    return 'ok'
  }
  for (const event of events) {
    if (seen.has(event[0])) continue
    seen.add(event[0])
    log.push([event[0],process(...event)])
  }
  return {log,windows}
}

