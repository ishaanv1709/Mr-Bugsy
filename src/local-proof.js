import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
export async function proveFixture(){
 const cwd=await mkdtemp(join(tmpdir(),'bugsy-'));
 try{
  const entry=fileURLToPath(new URL('../bin/proof.mjs',import.meta.url));
  const {stdout}=await promisify(execFile)(process.execPath,[entry],{cwd,timeout:210000,windowsHide:true});
  const dir=join(cwd,(await readdir(cwd)).find(n=>n.startsWith('mr-bugsy-evidence-')));
  const json=async name=>JSON.parse(await readFile(join(dir,name+'.json'),'utf8'));
  const [before,agent,after,comparison]=await Promise.all(['before','agent','team','comparison'].map(json));
  const image=async name=>({type:'image',mimeType:'image/png',data:await readFile(join(dir,name+'-pending.png'),'base64')});
  return {content:[{type:'text',text:stdout.replace(/^Evidence saved in .*$/m,'Screenshots show the pending state before and after the fixture patch.')},await image('before'),await image('team')],structuredContent:{before,agent,after,changes:comparison.delta.changes,scope:'Synthetic local fixture only'}};
 }finally{await rm(cwd,{recursive:true,force:true})}
}
