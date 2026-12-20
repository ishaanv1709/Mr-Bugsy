import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { explorePublicInteractions } from '../src/interaction.js';

test('interaction explorer observes working disclosure, finds no-op, and skips mutation controls', async t => {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html');
    response.end(`<!doctype html><html lang="en"><title>Fixture</title><body>
      <button id="menu" aria-expanded="false" aria-controls="panel" onclick="const p=document.getElementById('panel');p.hidden=!p.hidden;this.setAttribute('aria-expanded',String(!p.hidden))">Show menu</button>
      <div id="panel" hidden>Plans and features</div>
      <button role="tab" aria-selected="false" aria-controls="tab-panel" onclick="const p=document.getElementById('tab-panel');p.hidden=false;this.setAttribute('aria-selected','true')">Features</button>
      <div id="tab-panel" hidden>Team sharing</div>
      <button id="no-effect" aria-controls="">View details</button>
      <button onclick="location.href='https://example.com/private'">Preview external</button>
      <button>Delete account</button>
      <form method="post"><button type="submit">Submit</button></form>
    </body></html>`);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/`;
  let report;
  try {
    report = await explorePublicInteractions({ url, max_pages: 1, max_actions: 5, viewports: ['desktop'] }, { urlValidator: async value => new URL(value), allowHttpForTest: true, sourceFiles: [{ path: 'src/components/details.tsx', content: '<button>View details</button>' }] });
  } catch (error) {
    if (/browserType\.launch|No Chrome or Edge browser found/.test(String(error))) return t.skip('Headless browser unavailable in this environment');
    throw error;
  }
  assert.equal(report.summary.actionsAttempted, 4);
  assert.ok(report.actions.some(a => a.control === 'Show menu' && a.outcome === 'state changed'),JSON.stringify(report.actions));
  assert.ok(report.actions.some(a => a.control === 'Features' && a.outcome === 'state changed'));
  assert.ok(report.findings.some(f => f.id === 'interaction-no-effect' && f.control === 'View details' && f.suggestedFix && f.acceptance && f.verdict.startsWith('confirmed')));
  assert.deepEqual(report.findings.find(f => f.control === 'View details').sourceHints, ['src/components/details.tsx']);
  assert.ok(report.skipped.some(s => s.control === 'Preview external' && s.reason === 'external navigation blocked'));
  assert.equal(report.findings.some(f => f.control === 'Preview external'), false);
  assert.ok(report.skipped.some(s => s.control === 'Delete account'));
  assert.ok(report.skipped.some(s => s.control === 'Submit'));
});
