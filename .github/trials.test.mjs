import {summarize,headings} from './trials.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const example=(number,id,answers={})=>{
 const fields=['Founder or builder reviewing my own product','First attempt without another person helping','Yes, I checked the cited evidence','version','Useful finding','3','example','','- [x] Include my de-identified outcome in aggregate trial results.'];
 return {title:'[Trial] Example',number,user:{id,login:'user'+id,type:'User'},body:headings.map((h,i)=>'### '+h+'\r\n\r\n'+(answers[i]??fields[i])).join('\r\n\r\n')};
};
test('self reports require consent, eligible account, first attempt and own project',()=>{
 const base=example(1,1);
 const excluded=[{...base,title:'Founder invitation'},example(2,2,{8:'- [ ] Include my de-identified outcome in aggregate trial results.'}),example(3,3,{0:'Automated evaluation'}),example(4,4,{1:'Repeat visit or automated check'}),example(5,5,{2:'I ran the sample or did not time the attempt'}),example(6,6),{...base,pull_request:{}},{...base,user:{...base.user,type:'Bot'}}];
 assert.equal(summarize(excluded,'user6').firstAttempts,0);
});
test('the earliest eligible attempt counts including failures, never a later replacement',()=>{
 const reports=[example(5,1),example(1,1,{4:'Install failed',2:'No, I could not verify anything useful'}),example(2,2,{1:'First attempt with help'}),example(3,3,{4:'Reran and verified a change'})];
 assert.deepEqual(summarize(reports,'owner'),{firstAttempts:3,unaidedInFiveMinutes:1,assisted:1,setupFailed:1,changed:1,reran:1});
});
test('the first five do not improve when later successes arrive',()=>{
 const reports=[example(1,1,{2:'No, I could not verify anything useful',4:'Install failed'}),
  example(2,2,{1:'First attempt with help'}),example(3,3,{0:'Automated evaluation'}),
  example(4,4),example(5,5),example(6,6),example(7,7)].reverse();
 const first=summarize(reports,'owner',5);
 assert.equal(first.firstAttempts,5);
 assert.equal(first.unaidedInFiveMinutes,3);
 assert.equal(first.setupFailed,1);
 assert.equal(first.assisted,1);
 assert.equal(summarize(reports,'owner').unaidedInFiveMinutes,4);
});
test('template headings and consent match the parser and all stage choices count',()=>{
 const source=readFileSync(new URL('./ISSUE_TEMPLATE/trial.yml',import.meta.url),'utf8');
 assert.deepEqual([...source.matchAll(/^      label: (.+)$/gm)].map(m=>m[1]),headings);
 const consent=source.match(/^        - label: (.+)$/m)[1];
 const section=source.split('label: How far did you get?')[1].split('validations:')[0];
 const stages=[...section.matchAll(/^        - (.+)$/gm)].map(m=>m[1]);
 const reports=stages.map((stage,i)=>example(i+1,i+1,{4:stage,8:'- [x] '+consent}));
 const counts=summarize(reports,'owner');
 assert.equal(counts.firstAttempts,6);
 assert.equal(counts.setupFailed,2);
 assert.equal(counts.unaidedInFiveMinutes,3);
});
