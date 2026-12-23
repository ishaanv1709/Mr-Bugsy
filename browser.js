import {flowRecorder} from './src/flow-observations.js'
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { safeUrl } from './core.js';

const browserPaths=[
  process.env.MCP_BROWSER_PATH,
  chromium.executablePath(),
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
].filter(Boolean);
export const browserExecutable = () => browserPaths.find(existsSync);

export async function runJourney({url,steps,authorized,capture_screenshot=false},{urlValidator=safeUrl,allowHttpForTest=false}={}){
  if(authorized!==true)throw new Error('Set authorized=true only for a staging app you own or may test.');
  const start=await urlValidator(url);
  if((start.protocol!=='https:'&&!allowHttpForTest)||start.username||start.password)throw new Error('Use a public HTTPS staging URL without embedded credentials.');
  if(!Array.isArray(steps)||steps.length<1||steps.length>20)throw new Error('Provide 1 to 20 journey steps.');
  const executablePath=browserExecutable();
  if(!executablePath)throw new Error('No Chrome or Edge browser found. Set MCP_BROWSER_PATH.');
  const browser=await chromium.launch({executablePath,headless:true,timeout:15000});
  const context=await browser.newContext({ignoreHTTPSErrors:false,serviceWorkers:'block'});
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  const results=[]; const flow=flowRecorder(start.origin);let phase=0;flow.observe(page,()=>phase);
  let failedAt=null;
  try{
    await page.route('**/*',async route=>{
      const request=route.request();
      try{
        const target=await urlValidator(request.url());
        if(request.isNavigationRequest()&&request.frame()===page.mainFrame()&&target.origin!==start.origin)return route.abort();
        if(target.origin!==start.origin&&request.method()!=='GET')return route.abort();
        return route.continue();
      }catch{return route.abort();}
    });
    await page.goto(start.href,{waitUntil:'domcontentloaded',timeout:15000});
    for(let i=0;i<steps.length;i++){phase=i+1;
      const step=steps[i],began=Date.now();let control;
      try{
        if(!step||typeof step!=='object')throw new Error('Step must be an object.');
        if(step.selector&&['click','expect_visible'].includes(step.type)){
          const loc=page.locator(step.selector).first()
          if(await loc.count()){
           const tree=await loc.ariaSnapshot({timeout:1200}).catch(()=> '')
           const match=/^- ([a-z]+)(?: "([^"\n]+)")?/.exec(tree)
           if(match)control={role:match[1],name:(match[2]??'').slice(0,100)}
          }
        }
        if(step.type==='goto'){
          const target=new URL(step.url,start);
          if(target.origin!==start.origin)throw new Error('Navigation must stay on the starting origin.');
          await page.goto(target.href,{waitUntil:'domcontentloaded',timeout:15000});
        }else if(step.type==='click'){
          if(!step.selector)throw new Error('click requires selector.');
          await page.locator(step.selector).first().click();
        }else if(step.type==='fill'){
          if(!step.selector||typeof step.value!=='string')throw new Error('fill requires selector and value.');
          await page.locator(step.selector).first().fill(step.value);
        }else if(['tab','shift_tab','escape'].includes(step.type)){
          await page.keyboard.press(({tab:'Tab',shift_tab:'Shift+Tab',escape:'Escape'})[step.type]);
        }else if(step.type==='expect_focus'){
          if(!step.selector)throw new Error('expect_focus requires selector.');
          const target=page.locator(step.selector);
          await target.waitFor({state:'visible'});
          // A dialog restores native focus before its asynchronous close handler runs.
          // Require a stable target through subsequent browser tasks.
          const settled=await target.evaluate(async el=>{
            let consecutive=0
            for(let sample=0;sample<31;sample++){
              const focused=el.isConnected&&el===el.getRootNode().activeElement&&el.matches(':focus')
              consecutive=focused?consecutive+1:0
              if(consecutive>=5)return true
              await new Promise(resolve=>setTimeout(resolve,40))
            }
            return false
          },undefined,{timeout:5000});
          if(!settled)throw new Error('Keyboard focus did not settle on the expected control.');
        }else if(step.type==='expect_hidden'){
          if(!step.selector)throw new Error('expect_hidden requires selector.');
          await page.locator(step.selector).waitFor({state:'hidden'});
        }else if(step.type==='expect_visible'){
          if(!step.selector)throw new Error('expect_visible requires selector.');
          await page.locator(step.selector).first().waitFor({state:'visible'});
        }else if(step.type==='expect_text'){
          if(!step.text)throw new Error('expect_text requires text.');
          await page.getByText(step.text,{exact:false}).first().waitFor({state:'visible'});
        }else if(step.type==='expect_url'){
          if(!step.url)throw new Error('expect_url requires url.');
          await page.waitForURL(new URL(step.url,start).href);
        }else throw new Error('Unsupported step type.');
        results.push({...(control?{control}:{}),step:i+1,type:step.type,status:'passed',durationMs:Date.now()-began,url:page.url()});
      }catch(error){
        failedAt=i+1;
        const raw=String(error.message||error);
        results.push({...(control?{control}:{}),step:i+1,type:step?.type||'unknown',status:'failed',durationMs:Date.now()-began,url:page.url(),error:(typeof step?.value==='string'?raw.replaceAll(step.value,'[redacted]'):raw).slice(0,300)});
        break;
      }
    }
    const screenshot=capture_screenshot===true?(await page.screenshot({type:'png',fullPage:false,mask:[page.locator('input,textarea,[contenteditable=true]')]})).toString('base64'):null;
    return {flow:await flow.finish(results),startUrl:start.href,passed:failedAt===null,failedAt,steps:results,pageTitle:await page.title(),finalUrl:page.url(),screenshot,scope:'Headless browser journey on an authorized staging app. Field values are omitted from the text result.'};
  }finally{await context.close();await browser.close();}
}

export async function crawlRendered(url,maxPages=8){
  const start=await safeUrl(url);
  const executablePath=browserExecutable();
  if(!executablePath)throw new Error('No Chrome or Edge browser found for rendered website review.');
  const browser=await chromium.launch({executablePath,headless:true});
  const context=await browser.newContext({serviceWorkers:'block'});
  const page=await context.newPage();
  const queue=[start.href],seen=new Set(),pages=[];
  try{
    await page.route('**/*',async route=>{
      const request=route.request();
      try{
        const target=await safeUrl(request.url());
        if(request.method()!=='GET')return route.abort();
        if(request.isNavigationRequest()&&request.frame()===page.mainFrame()&&target.origin!==start.origin)return route.abort();
        return route.continue();
      }catch{return route.abort();}
    });
    while(queue.length&&pages.length<maxPages){
      const next=queue.shift();
      if(seen.has(next))continue;
      seen.add(next);
      const began=Date.now();
      try{
        const response=await page.goto(next,{waitUntil:'domcontentloaded',timeout:10000});
        await page.waitForTimeout(400);
        const html=(await page.content()).slice(0,1_000_000);
        pages.push({url:page.url(),status:response?.status()||0,headers:await response?.allHeaders()||{},html,durationMs:Date.now()-began});
        const hrefs=await page.locator('a[href]').evaluateAll(nodes=>nodes.map(a=>a.href));
        for(const href of hrefs){try{const u=new URL(href);u.hash='';if(u.origin===start.origin&&!seen.has(u.href)&&!queue.includes(u.href)&&queue.length<25)queue.push(u.href);}catch{}}
      }catch(error){pages.push({url:next,status:0,error:String(error.message||error).slice(0,200),headers:{},html:'',durationMs:Date.now()-began});}
    }
    return pages;
  }finally{await context.close();await browser.close();}
}
