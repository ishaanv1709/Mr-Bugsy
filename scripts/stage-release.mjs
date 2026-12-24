import fs from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const {version}=read('package.json');
const archive='saas-audit-mcp-'+version+'.tgz';
for(const path of ['plugin.json','.claude-plugin/plugin.json','package-lock.json','setup/package.json','src/dependency-lock.json']){
 if(read(path).version!==version)throw Error(path+' version mismatch');
}
for(const path of ['index.html','docs/index.html','demo/index.html']){
 const page=fs.readFileSync('public-demo/'+path,'utf8');
 if(!page.includes(archive)||[...page.matchAll(/saas-audit-mcp-[\d.]+tgz/g)].some(m=>m[0]!==archive))throw Error(path+' stale release');
}
if(!fs.readFileSync('bin/doctor.mjs','utf8').startsWith('#!/usr/bin/env node\n'))throw Error('Broken npm launcher');
for(const name of Object.values(read('package.json').bin)){
 if(!fs.readFileSync(name,'utf8').startsWith('#!/usr/bin/env node\n'))throw Error('Broken launcher '+name);
}
if(fs.readFileSync('README.md','utf8').includes('\u2014'))throw Error('README typography');
const manifest=read('public-demo/release.json');
manifest.version=version;
manifest.package='/'+archive;
manifest.sha256=createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
fs.copyFileSync(archive,'public-demo/'+archive);
// The archived sample report retains its original engine version.
fs.writeFileSync('public-demo/release.json',JSON.stringify(manifest,null,2)+'\n');
console.log(manifest.sha256);
