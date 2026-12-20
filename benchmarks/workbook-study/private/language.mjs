const ops={
  '===':[1,(a,b)=>a===b], '!==':[1,(a,b)=>a!==b],
  '<':[2,(a,b)=>a<b], '>':[2,(a,b)=>a>b],
  '<=':[2,(a,b)=>a<=b], '>=':[2,(a,b)=>a>=b],
  '+':[3,(a,b)=>a+b], '-':[3,(a,b)=>a-b],
  '*':[4,(a,b)=>a*b], '/':[4,(a,b)=>a/b], '%':[4,(a,b)=>a%b]
}
export function compile(source,fields) {
  function bad(){throw new Error('Invalid expression')}
  if(typeof source!=='string'||source.length>240||/\+\+|--|\/[/*]|\*\*/.test(source)) bad()
  const tokens=source.match(/Math\.(?:min|max|round|ceil|floor|abs)\b|[A-Za-z_]\w*|(?:0|[1-9]\d*)(?:\.\d+)?|===|!==|<=|>=|\S/g)||[]
  let i=0
  function take(t){if(tokens[i]===t){i++;return true}return false}
  function atom(){
    if(take('(')){const f=expr(); if(!take(')')) bad();return f}
    if(take('-')){const f=atom();return x=>-f(x)}
    if(take('+')){const f=atom();return x=>+f(x)}
    const t=tokens[i++]
    if(fields.includes(t)) return x=>x[t]
    if(/^\d/.test(t)) return ()=>Number(t)
    if(t?.startsWith('Math.')&&take('(')){
      const fn=Math[t.slice(5)],args=[expr()]
      while(take(','))args.push(expr())
      if(!take(')')||(args.length>1&&!['Math.min','Math.max'].includes(t))) bad()
      return x=>fn(...args.map(f=>f(x)))
    }
    bad()
  }
  function expr(level=0){
    let left=atom()
    while(Object.hasOwn(ops,tokens[i])&&ops[tokens[i]][0]>=level){
      const [p,fn]=ops[tokens[i++]],a=left,b=expr(p+1)
      left=x=>fn(a(x),b(x))
    }
    if(!level&&take('?')){
      const yes=expr()
      if(!take(':'))bad()
      const no=expr()
      return x=>left(x)?yes(x):no(x)
    }
    return left
  }
  const f=expr()
  if(i!==tokens.length)bad()
  return f
}
