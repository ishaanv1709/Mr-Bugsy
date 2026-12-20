import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAccessMatrix } from '../src/access-matrix.js';

test('role matrix distinguishes allowed, denied, leaked, and unverified responses without returning credentials', async () => {
  const report = await checkAccessMatrix({
    base_url: 'https://staging.example.com', authorized: true,
    actors: [{ name: 'owner', bearer: 'owner-secret' }, { name: 'viewer', bearer: 'viewer-secret' }, { name: 'anonymous' }],
    cases: [
      { name: 'private invoice', path: '/api/invoices/one', expect: {
        owner: { access: 'allow', marker: 'fixture-invoice-one' }, viewer: { access: 'deny' }, anonymous: { access: 'deny' },
      } },
      { name: 'shared preview', path: '/api/previews/one', expect: {
        owner: { access: 'allow', marker: 'fixture-preview-one' }, viewer: { access: 'deny' },
      } },
    ],
  }, {
    urlValidator: async value => new URL(value),
    fetcher: async (url, options) => {
      const token = options.headers.authorization || '';
      if (url.pathname.includes('invoices') && token === 'Bearer owner-secret') return new Response('fixture-invoice-one', { status: 200 });
      if (url.pathname.includes('previews')) return new Response('fixture-preview-one', { status: 200 });
      return new Response('denied', { status: 403 });
    },
  });
  assert.equal(report.summary.passed, 4);
  assert.equal(report.summary.failed, 1);
  assert.equal(report.summary.notVerified, 1);
  assert.equal(report.results[1].actors[1].status, 'failed');
  assert.doesNotMatch(JSON.stringify(report), /owner-secret|viewer-secret|fixture-invoice-one|fixture-preview-one/);
});
