import {copyFileSync,writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
for(const file of ['carrier-rate.js','carrier-fit.js'])copyFileSync('src/'+file,'public-demo/'+file)
writeFileSync('public-demo/shipping.json',JSON.stringify(JSON.parse(readFileSync('examples/carriers.json'))[2])+'\n')
