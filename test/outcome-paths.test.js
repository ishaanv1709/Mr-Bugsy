import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewOutcomePaths} from '../src/outcome-paths.js'
import {backendOutcomes} from '../src/backend-outcomes.js'
import {reviewPagePromises} from '../src/promise-evidence.js'
const review=(...files)=>{
 const rows=[]
 reviewOutcomePaths(files,r=>rows.push(r))
 const stats=backendOutcomes(files,r=>rows.push(r))
 return {rows,stats}
}
const src=(content,path='src/form.ts')=>({content,path,size:content.length})
const cases=[
 ['py','def report(t=timezone.now()):\n    return t','def report(t=None):\n    return t or timezone.now()','time default'],
 ['py','def add(n, entries=[]):\n    entries.append(n)','def add(n, entries=[]):\n    entries = entries.copy()\n    entries.append(n)','mutable default'],
 ['py','names={"one":0, "two":{"one":2}, "one":1}','names={"one":0,"two":{"one":2}}','duplicate literal'],
 ['go','func export(){\n for _, path := range paths {\n f, err := os.Open(path)\n defer f.Close()\n }\n}', 'func export(){\n for _, path := range paths {\n func(){\n f, err := os.Open(path)\n defer f.Close()\n }()\n }\n}', 'loop defers'],
 ['go','func load() error {\n s := bufio.NewScanner(input)\n for s.Scan(){ use(s.Text()) }\n return nil\n}', 'func load() error {\n s := bufio.NewScanner(input)\n for s.Scan(){ use(s.Text()) }\n return s.Err()\n}', 'scanner loop'],
 ['php','<?php $a=["foo"=>1,"foo"=>2];','<?php $a=["foo"=>1,"nested"=>["foo"=>2]];', 'duplicate literal'],
 ['php',"<?php $out=array_filter(explode(';',$data));","<?php $out=array_filter(explode(';',$data), 'strlen');", 'default list'],
 ['php',"<?php echo date('Y-m-d H:m:s');","<?php echo date('Y-m-d H:i:s'); // date('H:m:s')",'month token'],
 ['ts',"const cents=Number(price.replace('.', ''))","const cents=Number(price.replace(',', ''))",'equivalent decimal'],
 ['js','function row(){let item={};item.display=item.label;return item}','function row(){let item={};if(ready)item.label=value;item.display=item.label;return item}', 'field copied'],
 ['tsx',"import write from 'copy-to-clipboard';function save(){toast.success('Copied');write(value)}","import write from 'copy-to-clipboard';function save(){if(write(value))toast.success('Copied')}",'copy success']
]
for(const [ext,bad,good,label] of cases)test(ext+' '+label,()=>{
 const path='src/handler.'+ext
 const {rows}=review(src(bad,path))
 assert.equal(rows.length,1)
 assert(rows[0].kind.startsWith(label))
 assert(rows[0].fix&&rows[0].retest&&rows[0].evidence[0].startsWith(path+':'))
 assert.deepEqual(review(src(good,path),src(bad,'tests/spec.'+ext)).rows,[])
})
test('follow an async clipboard method across files only with a unique target and a visible label',()=>{
 const helper=src("const actions={async copyToClipboard(x){return navigator.clipboard.writeText(x)}};window.site.actions=actions",'lib.js')
 const caller=src("function btn(){function onCopy(){site.actions.copyToClipboard(x);model.done=true}return ()=>model.done?'Copied':''}")
 assert.equal(review(caller,helper).rows[0].evidence.length,2)
 assert.equal(review(caller).rows.length,0)
 assert.equal(review(helper,caller,{...helper,path:'more.js'}).rows.length,0)
})
test('backend receipts separate excluded, large and observed inputs',()=>{
 assert.deepEqual(review(src('x','tests/a.py'),src('a'.repeat(450001),'b.py'),src('def f(d=date.today()): pass','c.py')).stats,{py:{checked:1,skipped:1,observations:1}})
})
test('ignore HTMX actions and unrendered labels while retaining a plain empty link',()=>{
 const out=[]
 reviewPagePromises([{url:'page.html',html:'<a href="#" hx-get="/more">More</a><a href="#">{{ label }}</a><a href="#">Details</a>'}],r=>out.push(r))
 assert.deepEqual(out.map(x=>x.proof.identity),['Details'])
})
test('escaped object and non-price conversion are inconclusive',()=>{
 assert.equal(review(src("function f(){const a={};const copy=fill(a);a.x=a.y;return Number(code.replace('.',''))}")).rows.length,0)
})
