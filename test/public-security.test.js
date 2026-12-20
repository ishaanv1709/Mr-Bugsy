import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { inspectPublicSecurity } from '../src/public-security.js';

test('public security inspection confirms headers and redacts public credential-shaped literals', async t => {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html');
    response.setHeader('set-cookie', ['XSRF-TOKEN=csrf-value; Path=/', 'session_id=session-value; Path=/']);
    response.end('<!doctype html><title>Fixture</title><h1>Fixture</h1><script>window.fixture="sk_live_12345678901234567890"</script>');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  let report;
  try {
    report = await inspectPublicSecurity({ url: `http://127.0.0.1:${server.address().port}/`, max_pages: 1 },
      { urlValidator: async value => new URL(value), allowHttpForTest: true });
  } catch (error) {
    if (/browserType\.launch|No Chrome or Edge browser found/.test(String(error))) return t.skip('Headless browser unavailable in this environment');
    throw error;
  }
  assert.equal(report.pages.length, 1);
  assert.ok(report.findings.some(f => f.id === 'header-content-security-policy' && f.verdict === 'confirmed'));
  assert.ok(report.findings.some(f => f.id === 'header-x-content-type-options' && f.verdict === 'confirmed'));
  assert.equal(report.findings.some(f => f.id === 'header-strict-transport-security'), false);
  assert.ok(report.findings.some(f => f.id === 'session-cookie-no-httponly' && f.evidence.cookieName === 'session_id'));
  assert.equal(report.findings.some(f => f.id === 'session-cookie-no-httponly' && f.evidence.cookieName === 'XSRF-TOKEN'), false);
  const literal = report.findings.find(f => f.id === 'stripe-secret-shaped');
  assert.equal(literal.verdict, 'confirmed literal exposure; credential validity unverified');
  assert.match(literal.evidence.literalRedacted, /…$/);
  assert.equal(JSON.stringify(report).includes('sk_live_12345678901234567890'), false);
});
