import {chromium} from 'playwright'
import {browserExecutable} from '../browser.js'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve('public-demo')
const server=createServer(async(req,res)=>{
 try{
 const file=resolve(root,'.'+(req.url==='/'?'/index.html':req.url))
 if(!file.startsWith(root+sep)||file.includes(sep+'.'))throw Error()
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.woff2':'font/woff2'}
 if(!mime[extname(file)])throw Error()
 res.setHeader('Content-Type',mime[extname(file)])
 res.end(await readFile(file))
 }catch{res.writeHead(404).end()}
})
server.listen(0,'127.0.0.1')
const b=await chromium.launch({executablePath:browserExecutable(),headless:true})
try{
 const page=await b.newPage()
 for(const width of [320,375,430,768,910,1024,1280,1440]){
  await page.setViewportSize({width,height:width<500?740:850})
  await page.goto(process.argv[2]||'http://127.0.0.1:'+server.address().port)
  await page.evaluate(()=>document.fonts.ready)
  const result=await page.evaluate(()=>{
   const box=s=>document.querySelector(s).getBoundingClientRect()
   const title=box('h1'),art=box('.hero-art'),score=box('.scoreline')
   return {width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,overlap:title.right>art.left&&title.bottom>art.top,score:score.bottom,nav:box('nav').right}
  })
  console.log(result)
  if(width===375||width===1280)await page.screenshot({path:'.home-'+width+'.png'})
  assert.ok(!result.overlap&&result.overflow<2&&result.score<740&&result.nav<=width)
 }
}finally{await b.close();server.close()}

