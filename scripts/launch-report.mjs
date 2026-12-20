import {filesFromFolder} from '../core.js'
import {reviewSecurity} from '../src/security/review.js'
import {fileURLToPath} from 'node:url'
import {writeFileSync} from 'node:fs'
const files=await filesFromFolder(fileURLToPath(new URL('../examples/demo-app',import.meta.url)))
const {sourceInventory,launchControls}=reviewSecurity({files,headerPolicy:{},
 measurements:[{id:'record-ownership',trial:'team-export',samples:8,failures:2,remaining:0},
 {id:'payment-confirmation',trial:'checkout',samples:4,failures:1,remaining:1},
 {id:'worker-recovery',trial:'retry',samples:6,failures:0,remaining:1}]})
writeFileSync(new URL('../examples/launch-report.json',import.meta.url),JSON.stringify({
 scope:'Sampled demo-app files. Three illustrative caller measurements, not executed app tests. Empty supplied header policy. No edits.',
 sourceInventory,launchControls
},null,2)+'\n')
