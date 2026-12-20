import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const client=process.argv[2];
if(!['codex','claude'].includes(client))throw Error('Use node bin/connect.mjs codex or node bin/connect.mjs claude');
const entry=fileURLToPath(new URL('../mcp.js',import.meta.url));
const args=['mcp','add',...(client==='claude'?['--scope','user','--transport','stdio']:[]),'saas-audit-mcp','--',process.execPath,entry];
if(process.argv.includes('--preview'))console.log(JSON.stringify([client,...args]));
else {
  const registration=spawnSync(client,args,{stdio:'inherit',windowsHide:true});
  if(registration.error)throw Error('Install the '+client+' CLI and ensure it is on PATH. '+registration.error.message);
  process.exitCode=registration.status??1;
}
