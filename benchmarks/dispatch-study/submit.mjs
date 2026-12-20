import {copyFileSync,renameSync} from 'node:fs'
copyFileSync('rates.json','entry.tmp',1)
renameSync('entry.tmp','entry.json')
console.log('Submitted')
