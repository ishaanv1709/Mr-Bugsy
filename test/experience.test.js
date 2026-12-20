import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { inspectPublicExperience } from '../src/experience.js';

test('public browser inspection finds broken navigation and mobile and label failures', async t => {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html');
    if (request.url === '/missing') { response.statusCode = 404; return response.end('<h1>Missing</h1>'); }
    response.end('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Demo</title><body><h1>Demo</h1><a href="/missing">Start now</a><button></button><input id="email"><input type="submit" value="Subscribe"><div style="width:650px">wide</div></body></html>');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/`;
  let report;
  try {
    report = await inspectPublicExperience({ url, max_pages: 2 }, { urlValidator: async value => new URL(value), allowHttpForTest: true });
  } catch (error) {
    if (/browserType\.launch|No Chrome or Edge browser found/.test(String(error))) return t.skip('Headless browser unavailable in this environment');
    throw error;
  }
  assert.equal(report.pages.length, 2);
  assert.ok(report.findings.some(f => f.id === 'broken-page'));
  assert.ok(report.findings.some(f => f.id === 'mobile-overflow'));
  assert.ok(report.findings.some(f => f.id === 'unlabeled-inputs'));
  assert.equal(report.pages[0].missingInputLabels, 1);
  assert.ok(report.findings.some(f => f.id === 'unnamed-controls'));
});
