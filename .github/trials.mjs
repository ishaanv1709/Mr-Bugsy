import {appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const headings = [
  'Who used the product?',
  'Which attempt are you reporting?',
  'Did you confirm a useful recommendation in your own code within five minutes including setup?',
  'Release, operating system, Node version and client',
  'How far did you get?',
  'Minutes to install and minutes to first useful result, or step where you stopped',
  'How many recommendations were useful, misleading or missed? Describe a non-sensitive example.',
  'Did you need help? Would you use it again or recommend it? What should change?',
  'Optional consent'
];

export function summarize(issues, owner, limit=Infinity) {
  const seen = new Set();
  const counts = {firstAttempts:0, unaidedInFiveMinutes:0, assisted:0, setupFailed:0, changed:0, reran:0};
  for (const issue of [...issues].sort((a,b)=>a.number-b.number)) {
    if(counts.firstAttempts>=limit)break;
    const user = issue.user;
    if (issue.pull_request || !user?.id || user.type !== 'User' ||
        owner.toLowerCase() === user.login.toLowerCase() ||
        !issue.title.startsWith('[Trial]') || seen.has(user.id)) continue;
    const fields = (issue.body || '').replace(/\r/g,'').split(/^### (.+)$/m);
    const answers = headings.map(h => {
      const i = fields.indexOf(h);
      return i>0 && i%2 && i===fields.lastIndexOf(h) ? fields[i+1].trim() : '';
    });
    const [role,attempt,outcome,version,stage,time,example,,consent] = answers;
    if (!/^- \[[xX]\] Include my de-identified outcome in aggregate trial results\.$/.test(consent)) continue;
    if (role !== 'Founder or builder reviewing my own product' ||
        !['First attempt without another person helping','First attempt with help'].includes(attempt) ||
        !['Yes, I checked the cited evidence','No, I needed more time','No, I could not verify anything useful'].includes(outcome) ||
        ![version,time,example].every(s=>s && s!=='_No response_')) continue;
    const stages=['Install failed','Installed but could not connect','Connected but no useful finding','Useful finding','Implemented a change','Reran and verified a change'];
    const level=stages.indexOf(stage);
    if (level<0) continue;
    seen.add(user.id);
    counts.firstAttempts++;
    if (attempt==='First attempt with help') counts.assisted++;
    else if (level>=3 && outcome.startsWith('Yes,')) counts.unaidedInFiveMinutes++;
    if (level<2) counts.setupFailed++;
    if (level>=4) counts.changed++;
    if (level===5) counts.reran++;
  }
  return counts;
}

async function run(){
  const repo=process.env.GITHUB_REPOSITORY;
  const issues=[];
  for(let page=1;;page++){
    const response=await fetch('https://api.github.com/repos/'+repo+'/issues?state=all&sort=created&direction=asc&per_page=100&page='+page,{
      headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json'},
      signal:AbortSignal.timeout(20000)
    });
    if (!response.ok) throw Error('GitHub issue retrieval failed with HTTP '+response.status);
    const batch=await response.json();
    issues.push(...batch);
    if(batch.length<100)break;
  }
  const owner=repo.split('/')[0];
  const c=summarize(issues,owner);
  const first=summarize(issues,owner,5);
  const summary=[
    '## First-use trial',
    '',
    'First five eligible attempts: '+first.firstAttempts+'/5 received. '+first.unaidedInFiveMinutes+' reported a useful result without help within five minutes. '+first.setupFailed+' could not finish setup.',
    '',
    '### All eligible attempts',
    '',
    '| Consenting self-reports | Count |',
    '| --- | ---: |',
    '| First attempts on own project | '+c.firstAttempts+' |',
    '| Useful within five minutes without help | '+c.unaidedInFiveMinutes+' |',
    '| Received help | '+c.assisted+' |',
    '| Setup failed | '+c.setupFailed+' |',
    '| Implemented a change | '+c.changed+' |',
    '| Reran and checked a change | '+c.reran+' |',
    '',
    'One first attempt per GitHub account. The target is four unaided results among five independent founders. Human review is required to verify independence, timing and evidence.',
    ''
  ].join('\n');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
  console.log({firstFive:first,all:c});
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run();
