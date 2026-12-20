import {chromium} from 'playwright';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {browserExecutable} from '../browser.js';
const source=process.argv[2];
const read=name=>readFileSync(join(source,name));
const score=name=>JSON.parse(read(name+'.json')).tests.filter(t=>t.status==='passed').length;
const temp=mkdtempSync(join(tmpdir(),'proof-reel-'));
const browser=await chromium.launch({executablePath:browserExecutable()});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true});
 const slides=[
 ['Run the proof','Can customers trust “sent”?','npm run proof','Mr Bugsy starts a disposable invoice app and records what a customer sees.'],
 ['01   /   Observe','The app says sent.','before','The mail provider has no receipt. The customer may walk away too soon.'],
 ['02   /   Trace','Follow the invoice.','UI   invoice.mjs:15             ↓     queue.add   invoice.mjs:11','The UI reports success before the queue confirms delivery.'],
 ['03   /   Test',score('before')+' of 22 checks pass.','Release blocked','The suite catches the premature message, missing approval, ownership errors and failed recovery.'],
 ['04   /   Apply the fixture patch','Wait for the receipt.','fix','The app now shows the pending state. The provider is still queued.'],
 ['05   /   Replay',score('fix')+' of 22 checks pass.','Verification required','Same tests. Same fixture inputs. The app still needs its own tests and production evidence.']
 ];
 for(const [i,[step,title,media,text]] of slides.entries()){
  const picture=['before','fix'].includes(media);
  await page.setContent('<style>body{margin:0;background:#141213;color:#fff6e5;font:32px Arial;padding:70px}header{display:flex;justify-content:space-between;color:#ff854a;font:600 24px monospace}main{height:520px;display:flex;align-items:center;gap:45px}h1{font-size:68px;letter-spacing:-3px;line-height:1.02}p{color:#d1c7bd;font-size:29px;line-height:1.4}img,pre{flex:none;width:590px;border-radius:20px}pre{padding:42px;background:#2a2422;font:600 32px/1.6 monospace;white-space:pre-wrap;color:#ff935e;box-sizing:border-box}footer{font:21px monospace;color:#c6b6ad}</style><header>Mr Bugsy / MCP <span>'+step+'</span></header><main><section><h1>'+title+'</h1><p>'+text+'</p></section>'+(picture?'<img src="data:image/png;base64,'+read(media+'-pending.png').toString('base64')+'">':'<pre>'+media.replace(/ +↓ +/,'\n    ↓\n')+'</pre>')+'</main><footer>LOCAL FIXTURE   /   OFFLINE PLAYWRIGHT   /   MOCK MAIL PROVIDER</footer>');
  await page.screenshot({path:join(temp,i+'.png')});
 }
 execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','1/4','-i',join(temp,'%d.png'),'-vf','fps=24,format=yuv420p','-vcodec','libx264','-movflags','+faststart','public-demo/proof.mp4'],{windowsHide:true});
}finally{await browser.close();rmSync(temp,{recursive:true,force:true})}
