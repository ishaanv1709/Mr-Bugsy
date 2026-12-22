import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const source=readFileSync('public-demo/case.js','utf8')
const model=source.slice(source.indexOf('const booking='),source.indexOf('const checks='))
if(!model.includes('function checkout'))throw Error('Check booking model')
await build({entryPoints:['scripts/remote-mcp.mjs'],bundle:true,platform:'node',target:'node22',format:'esm',minify:true,banner:{js:"import {createRequire} from 'node:module';const require=createRequire(import.meta.url);"},plugins:[{name:'demo-model',setup(b){
 b.onResolve({filter:/ticket-model\.mjs$/},()=>({path:'model',namespace:'demo'}))
 b.onLoad({filter:/.*/,namespace:'demo'},()=>({contents:model+'\nexport {checkout,original,repaired,ticketCopy,ticketPage}'}))
}}],outfile:join(process.argv[2]||'public-demo','api/mcp.js')})
