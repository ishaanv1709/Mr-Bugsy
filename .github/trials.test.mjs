import {summarize,headings} from './trials.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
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
