import { safeUrl } from '../core.js';

const denied = new Set([401, 403, 404]);
const success = status => status >= 200 && status < 300;

export function assessAccess(response, expectation) {
  if (!response) return { status: 'not verified', reason: 'The request did not complete.' };
  const actual = response.status;
  if (expectation.access === 'deny') return {
    status: denied.has(actual) ? 'passed' : success(actual) ? 'failed' : 'not verified',
    reason: denied.has(actual) ? 'Access denied in this test.' : success(actual) ? 'Unexpected successful response.' : 'Response does not establish denial.',
  };
  if (!success(actual)) return { status: 'failed', reason: `Expected access, received HTTP ${actual}.` };
  if (!expectation.marker) return { status: 'not verified', reason: 'Success status alone does not prove the expected resource was returned.' };
  return response.body.includes(expectation.marker)
    ? { status: 'passed', reason: 'Expected disposable marker was present.' }
    : { status: 'failed', reason: 'Successful response lacked the expected disposable marker.' };
}

async function readBounded(response) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body || []) {
    bytes += chunk.length;
    if (bytes > 100_000) throw new Error('Response exceeded 100 KB.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function checkAccessMatrix({ base_url, actors, cases, authorized }, { urlValidator = safeUrl, fetcher = fetch } = {}) {
  if (authorized !== true) throw new Error('Confirm authorization for these staging accounts and routes.');
  if (!Array.isArray(actors) || actors.length < 2 || actors.length > 5) throw new Error('Provide 2 to 5 distinct actors.');
  if (!Array.isArray(cases) || cases.length < 1 || cases.length > 12) throw new Error('Provide 1 to 12 GET cases.');
  if (new Set(actors.map(a => a.name)).size !== actors.length) throw new Error('Actor names must be distinct.');
  if (actors.some(a => a.bearer && a.cookie)) throw new Error('Use either a bearer token or cookie for each actor.');
  const credentials = actors.map(a => a.bearer || a.cookie).filter(Boolean);
  if (new Set(credentials).size !== credentials.length) throw new Error('Test actors must use distinct credentials.');
  const base = await urlValidator(base_url);
  if (base.protocol !== 'https:') throw new Error('Access checks require HTTPS.');
  const results = [];
  for (const item of cases) {
    const target = await urlValidator(new URL(item.path, base).href);
    if (target.origin !== base.origin) throw new Error('Every case must stay on the staging origin.');
    const outcome = { name: item.name, path: target.pathname, actors: [] };
    for (const actor of actors) {
      const expected = item.expect?.[actor.name];
      if (!expected) { outcome.actors.push({ actor: actor.name, status: 'not verified', reason: 'No expectation provided.' }); continue; }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const headers = { 'cache-control': 'no-store', 'user-agent': 'SaaS Audit MCP/0.3 (+local audit)' };
        if (actor.bearer) headers.authorization = `Bearer ${actor.bearer}`;
        else if (actor.cookie) headers.cookie = actor.cookie;
        const response = await fetcher(target, { method: 'GET', redirect: 'manual', signal: controller.signal, headers });
        const body = await readBounded(response);
        const assessment = assessAccess({ status: response.status, body }, expected);
        outcome.actors.push({ actor: actor.name, httpStatus: response.status, bytes: body.length, ...assessment });
      } catch (error) {
        outcome.actors.push({ actor: actor.name, status: 'not verified', reason: error.name === 'AbortError' ? 'Request timed out.' : error.message === 'Response exceeded 100 KB.' ? 'Response exceeded the size limit.' : 'Request failed.' });
      } finally { clearTimeout(timer); }
    }
    results.push(outcome);
  }
  const observations = results.flatMap(r => r.actors);
  return {
    kind: 'access_matrix', base_url: base.origin, results,
    summary: { passed: observations.filter(r => r.status === 'passed').length, failed: observations.filter(r => r.status === 'failed').length, notVerified: observations.filter(r => r.status === 'not verified').length },
    scope: 'Authorized, sequential, GET-only staging checks. Credentials, expected markers, and response bodies are never returned. Passing cases cover only the specified routes and disposable fixtures.',
  };
}
