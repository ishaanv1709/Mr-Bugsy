// Evaluate only a restricted gettext plural expression. Never load the registration script.
export function* pluralChecks(file){
 if(!/\.js$/.test(file.path)||file.content.length>500000||!file.content.includes('nplurals='))return
 const pattern=/["']nplurals\s*=\s*([1-9]);\s*plural\s*=\s*([n0-9 \t%<>=!?:()&|+*/-]{1,300});["']/
 const match=pattern.exec(file.content)
 if(!match||/[^=!<>]=[^=]|[+]{2}|--|\/[/*]|\*\*/.test(match[2]))return
 const [,total,expr]=match
 const line=file.content.slice(0,match.index).split('\n').length
 const js='const subject=n=>{const value=Number('+expr+');return Number.isInteger(value)&&value>=0&&value<'+total+'}'
 const examples=[0,1,2,5,11,21,100,1000000].map(n=>({mode:'plural',rule:'Select a declared plural form for a displayed count',args:[n],expected:true}))
 yield {name:'plural',owner:'gettext',line,examples,js}
}
