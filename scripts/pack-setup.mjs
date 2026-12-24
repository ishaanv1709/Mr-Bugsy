import {readFileSync,copyFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
const site=resolve(process.argv[2])
const {version,package:asset,sha256}=JSON.parse(readFileSync('public-demo/release.json'))
if(JSON.parse(readFileSync('setup/package.json')).version!==version)throw Error('Update setup version')
const dir=mkdtempSync(join(tmpdir(),'bugsy-pack-'))
for(const file of ['package.json','install.mjs','prompt.mjs'])copyFileSync('setup/'+file,join(dir,file))
const bytes=readFileSync(join(site,asset))
if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Unexpected release')
writeFileSync(join(dir,'release.bin'),bytes)
writeFileSync(join(dir,'release.json'),JSON.stringify({version,sha256}))
console.log(dir)
