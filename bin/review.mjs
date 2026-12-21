#!/usr/bin/env node
import {filesFromFolder,sourceFromGithub} from '../core.js'
import {reviewFolder,renderFounder} from '../src/founder.js'
import {resolve,join} from 'node:path'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const [source,...args]=process.argv.slice(2)
if(!source||source==='--help'){
 console.log('mr-bugsy-review <folder | GitHub URL | --demo> [--brief description] [--audiences a,b] [--previous report.json]')
}else{
 const opt=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:null
 const demo=source==='--demo',github=source.startsWith('https://github.com/')
 const folder=demo?fileURLToPath(new URL('../examples/demo-app',import.meta.url)):resolve(source)
 const files=github?await sourceFromGithub(source):await filesFromFolder(folder)
 if(!files.length)throw Error('No eligible project files were found.')
 const previous=opt('--previous')?JSON.parse(readFileSync(opt('--previous'),'utf8')).snapshot:null
 if(opt('--previous')&&!Array.isArray(previous?.issueKeys))throw Error('Expected a prior founder report')
 const report=reviewFolder(files,{sourceType:github?'github':'folder',description:opt('--brief')||(demo?'Invoicing software for freelancers and agencies':''),audiences:(opt('--audiences')||(demo?'freelancers,agencies':'')).split(',').map(x=>x.trim()).filter(Boolean)},previous)
 const directory=mkdtempSync('bugsy-release-')
 for(const [file,data] of [['report.md',renderFounder(report)],['report.json',JSON.stringify(report,null,2)]]){
  writeFileSync(join(directory,file),data+'\n',{flag:'wx',mode:0o600})
 }
 console.log(renderFounder(report).split('## Security')[0])
 console.log('Full review saved to '+resolve(directory))
}
