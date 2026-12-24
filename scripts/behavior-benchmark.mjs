// Each independent label has a paired fixed version. Generated cases do not count as observed executions.
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {releaseReview} from '../src/release-review.js'
const fixtures=[
 ['amount.py','mutable default reused across calls','def push(item, values=[]):\n    values.append(item)','def push(item, values=None):\n    values = list(values or [])\n    values.append(item)'],
 ['schedule.py','time default fixed at function definition','def schedule(at=date.today()):\n    return at','def schedule(at=None):\n    return at or date.today()'],
 ['list.php','default list filtering also drops zero',"<?php $v=array_filter(explode(',', $text));","<?php $v=array_filter(explode(',', $text), 'strlen');"],
 ['format.php','month token in clock minutes position',"<?php echo date('H:m:s');","<?php echo date('H:i:s');"],
 ['import.go','scanner loop returns without checking the final error','func load() error {\n s := bufio.NewScanner(input)\n for s.Scan(){ use(s.Text()) }\n return nil\n}','func load() error {\n s := bufio.NewScanner(input)\n for s.Scan(){ use(s.Text()) }\n return s.Err()\n}'],
 ['money.js','equivalent decimal amounts convert differently',"const n=Number(price.replace('.', ''))","const n=decimalToCents(price)"],
 ['checkout.ts','success announced before completion',"async function checkout(){show('Saved');await save()}","async function checkout(){await save();show('Saved')}"],
 ['publish.js','success announced before completion',"async function submitPost(){flash('Published');await publish()}","async function submitPost(){await publish();flash('Published')}"],
 ['index.html','button without a visible action','<h1>Start</h1><button>Book a seat</button>','<h1>Start</h1><form><button>Book a seat</button></form>'],
 ['results.py','filtered results use a first-time empty state','class ProductListContext:\n    def load(self):\n        rows = query.filter(self.search)\n        pages = Paginator(rows, 10)\n        self.is_empty = pages.count == 0','class ProductListContext:\n    def load(self):\n        self.is_empty = self.all_products.count() == 0']
]
const dir=await mkdtemp(join(tmpdir(),'bugsy-pairs-'))
try{
 await writeFile(join(dir,'package.json'),'{}')
 await writeFile(join(dir,'list.html'),'{% if product_list.is_empty %}{% include "empty.html" %}{% endif %}')
 await writeFile(join(dir,'empty.html'),'<h1>You have no products yet</h1>')
 const sets=[]
 for(const version of [2,3,2]){
  for(const row of fixtures)await writeFile(join(dir,row[0]),row[version])
  const report=await releaseReview({source:dir,source_type:'folder'})
  assert(report.receipts.every(r=>r.status==='completed'))
  sets.push(report.findings)
 }
 const has=(rows,test)=>rows.some(f=>f.kind===test[1]&&f.evidence.some(e=>e.startsWith(test[0]+':')))
 const detected=fixtures.filter(t=>has(sets[0],t))
 const cleared=detected.filter(t=>!has(sets[1],t))
 const recovered=cleared.filter(t=>has(sets[2],t))
 const examined=sets[0].length+sets[1].length
 const result={scope:'Paired source fixtures only. No estimate of real-project precision, recall or production repairs.',positive:fixtures.length,negative:fixtures.length,matched:detected.length,falseAlarms:examined-detected.length,precision:detected.length/examined,recall:detected.length/fixtures.length,cleared:cleared.length,returned:recovered.length,missed:fixtures.filter(t=>!has(sets[0],t)).map(t=>t[0])}
 console.log(JSON.stringify(result,null,2))
 assert.equal(result.returned,fixtures.length);assert.equal(result.falseAlarms,0)
}finally{await rm(dir,{recursive:true,force:true})}
