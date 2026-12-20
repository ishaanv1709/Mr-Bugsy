import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { runJourney } from '../browser.js';

test('browser completes signup to first value and reports a failed expectation',async t=>{
  const server=createServer((request,response)=>{
    response.setHeader('content-type','text/html');
    if(request.url==='/welcome')return response.end('<h1>Welcome</h1><p>Your first workspace is ready</p>');
    if(request.url==='/signup'&&request.method==='POST'){
      request.resume();request.on('end',()=>{response.writeHead(303,{location:'/welcome'});response.end();});return;
    }
    response.end('<h1>Start your workspace</h1><form action="/signup" method="post"><input name="email" type="email"><button type="submit">Create account</button></form>');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const url=`http://127.0.0.1:${server.address().port}`;
  const options={urlValidator:async value=>new URL(value),allowHttpForTest:true};
  let success;
  try{success=await runJourney({url,authorized:true,steps:[
    {type:'fill',selector:'input[name=email]',value:'demo@example.test'},
    {type:'click',selector:'button[type=submit]'},
    {type:'expect_text',text:'Your first workspace is ready'}
  ]},options);}catch(error){if(/browserType\.launch|No Chrome or Edge browser found/.test(String(error)))return t.skip('Headless browser unavailable in this environment');throw error;}
  assert.equal(success.passed,true);
  assert.equal(success.steps.length,3);
  const failure=await runJourney({url,authorized:true,steps:[{type:'expect_visible',selector:'#missing'}]},options);
  assert.equal(failure.passed,false);
  assert.equal(failure.failedAt,1);
});
