import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { safeUrl } from '../core.js';
import { browserExecutable } from '../browser.js';

const clip = value => String(value || '').replace(/\s+/g, ' ').slice(0, 180);
const secretPatterns = [
  { id: 'stripe-secret-shaped', label: 'Stripe secret-key-shaped literal', pattern: /\bsk_live_[A-Za-z0-9]{16,}\b/g },
  { id: 'private-key-block', label: 'Private-key block', pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { id: 'aws-access-key-shaped', label: 'AWS access-key-ID-shaped literal', pattern: /\bAKIA[0-9A-Z]{16}\b/g },
];

async function canonicalStart(value, urlValidator) {
  let current = await urlValidator(value);
  for (let i = 0; i < 3; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(current, { method: 'GET', redirect: 'manual', signal: controller.signal });
      await response.body?.cancel();
      if (response.status < 300 || response.status >= 400 || !response.headers.get('location')) break;
      current = await urlValidator(new URL(response.headers.get('location'), current).href);
    } catch { break; }
    finally { clearTimeout(timer); }
  }
  return current;
}

function headerFindings(url, headers, confirmed) {
  const missing = [
    ['content-security-policy', 'No enforced Content Security Policy on the sampled document', 'medium', 'Consider an enforced CSP after measuring compatibility; report-only does not enforce it.'],
    ['x-content-type-options', 'No X-Content-Type-Options header on the sampled document', 'low', 'Set X-Content-Type-Options: nosniff.'],
    ['strict-transport-security', 'No HSTS header on the sampled HTTPS document', 'low', 'Enable HSTS after confirming HTTPS works for the intended host scope.'],
  ];
  return missing.filter(([name]) => !headers[name] && (name !== 'strict-transport-security' || url.startsWith('https:'))).map(([name, title, severity, suggestedFix]) => ({
    id: `header-${name}`, category: 'response configuration', title, severity,
    verdict: confirmed ? 'confirmed' : 'observed once', confidence: confirmed ? 'two matching document responses' : 'one document response',
    evidence: { url, header: name, observed: 'absent', requests: confirmed ? 2 : 1 },
    impact: 'This is a hardening gap, not proof of an exploitable vulnerability.', suggestedFix,
    acceptance: `Two fresh HTTPS document responses include ${name} with the intended policy.`,
  }));
}

function scanPublicText(text, location) {
  const findings = [];
  for (const item of secretPatterns) {
    const match = item.pattern.exec(text);
    item.pattern.lastIndex = 0;
    if (!match) continue;
    findings.push({ id: item.id, category: 'public client artifact', title: `${item.label} shipped to the browser`, severity: 'high',
      verdict: 'confirmed literal exposure; credential validity unverified', confidence: 'literal observed in public client artifact',
      evidence: { location, literalSha256: createHash('sha256').update(match[0]).digest('hex'), literalRedacted: `${match[0].slice(0, 6)}…`, offset: match.index },
      impact: 'If this value is active and privileged, anyone receiving the public artifact can copy it. The scanner does not test validity or permissions.',
      suggestedFix: 'Verify ownership and privilege, remove the value from client artifacts, and rotate it if active.',
      acceptance: 'The public artifact no longer contains the literal; the old value is invalid if it was active.' });
  }
  return findings;
}

export async function inspectPublicSecurity({ url, max_pages = 2, confirm = true }, { urlValidator = safeUrl, allowHttpForTest = false } = {}) {
  const start = await canonicalStart(url, urlValidator);
  if (start.protocol !== 'https:' && !allowHttpForTest) throw new Error('Use a public HTTPS site.');
  const executablePath = browserExecutable();
  if (!executablePath) throw new Error('No Chrome or Edge browser found. Set MCP_BROWSER_PATH.');
  const browser = await chromium.launch({ executablePath, headless: true, timeout: 15000 });
  const context = await browser.newContext({ serviceWorkers: 'block', ignoreHTTPSErrors: false });
  const page = await context.newPage();
  const pages = [], findings = [], skipped = [], thirdPartyOrigins = new Set(), queue = [start.href], visited = new Set();
  const scriptBodies = [], pendingScripts = [];
  try {
    await context.route('**/*', async route => {
      const request = route.request();
      try {
        const target = await urlValidator(request.url());
        if (request.method() !== 'GET') return route.abort();
        if (request.isNavigationRequest() && target.origin !== start.origin) return route.abort();
        if (target.origin !== start.origin && thirdPartyOrigins.size < 30) thirdPartyOrigins.add(target.origin);
        return route.continue();
      } catch { return route.abort(); }
    });
    page.on('response', response => {
      if (scriptBodies.length >= 8) return;
      const pending = (async () => { try {
        const request = response.request();
        const target = new URL(response.url());
        if (target.origin !== start.origin || request.resourceType() !== 'script' || response.status() >= 400) return;
        const length = Number(response.headers()['content-length'] || 0);
        if (length > 750_000) return;
        const body = await response.text();
        if (body.length <= 750_000) scriptBodies.push({ url: target.href, body });
      } catch { /* A failed script response is a coverage limit, not a finding. */ } })();
      pendingScripts.push(pending);
    });
    while (queue.length && pages.length < max_pages) {
      const target = queue.shift();
      if (visited.has(target)) continue;
      visited.add(target);
      let response;
      try { response = await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 15000 }); }
      catch (error) { pages.push({ url: target, status: 0, error: clip(error.message) }); continue; }
      const current = page.url();
      if (new URL(current).origin !== start.origin) { pages.push({ url: target, status: 0, error: 'Left the starting origin.' }); continue; }
      const headers = response?.headers() || {};
      const detail = await page.evaluate(() => ({
        forms: [...document.forms].slice(0, 20).map(form => ({ action: form.action, method: form.method.toUpperCase() })),
        scripts: [...document.querySelectorAll('script:not([src])')].slice(0, 10).map(script => script.textContent?.slice(0, 750_000) || ''),
        links: [...document.querySelectorAll('a[href]')].slice(0, 100).map(a => a.href),
        insecureResources: [...document.querySelectorAll('script[src],iframe[src],link[href],img[src],video[src],audio[src]')].slice(0, 300)
          .map(node => ({ tag: node.tagName.toLowerCase(), url: node.src || node.href })).filter(item => item.url?.startsWith('http:')),
      }));
      let headerConfirmed = false;
      if (confirm && pages.length === 0) {
        try {
          const second = await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });
          const secondHeaders = second?.headers() || {};
          headerConfirmed = Boolean(second && second.status() < 400 && second.url() === response?.url()) && ['content-security-policy', 'x-content-type-options', 'strict-transport-security'].every(name => Boolean(headers[name]) === Boolean(secondHeaders[name]));
        } catch { skipped.push({ page: current, reason: 'Second document response unavailable; headers observed once.' }); }
      }
      pages.push({ url: current, status: response?.status() || 0, headerConfirmation: headerConfirmed ? 'two matching responses' : 'one response', forms: detail.forms.length });
      if ((response?.status() || 0) < 400) findings.push(...headerFindings(current, headers, headerConfirmed));
      for (const form of detail.forms) {
        if (current.startsWith('https:') && form.action.startsWith('http:')) findings.push({ id: 'insecure-form-action', category: 'public form transport', title: 'HTTPS page has an HTTP form action', severity: 'high', verdict: 'confirmed in rendered DOM; submission not attempted', confidence: 'rendered form property', evidence: { page: current, action: form.action, method: form.method }, impact: 'Submitting this form would send entered data over plaintext HTTP unless the browser blocks it.', suggestedFix: 'Use an HTTPS form destination on the intended origin.', acceptance: 'The rendered form action is HTTPS and a disposable staging submission stays on HTTPS.' });
      }
      if (current.startsWith('https:')) for (const resource of detail.insecureResources.slice(0, 10)) findings.push({ id: 'insecure-resource-url', category: 'public transport', title: 'HTTPS page references an HTTP resource', severity: 'medium', verdict: 'confirmed rendered DOM URL; browser fetch outcome unverified', confidence: 'rendered resource attribute', evidence: { page: current, tag: resource.tag, resourceUrl: resource.url }, impact: 'The resource may be blocked or loaded without transport protection depending on browser rules and resource type.', suggestedFix: 'Serve the resource over HTTPS or remove the reference.', acceptance: 'A fresh HTTPS render has no HTTP subresource URL for this element.' });
      detail.scripts.forEach((script, index) => findings.push(...scanPublicText(script, `${current}#inline-script-${index + 1}`)));
      for (const href of detail.links) {
        try { const link = new URL(href); link.hash = ''; if (link.origin === start.origin && !visited.has(link.href) && !queue.includes(link.href) && queue.length < 15) queue.push(link.href); } catch { /* Ignore malformed links. */ }
      }
    }
    await Promise.allSettled(pendingScripts);
    for (const script of scriptBodies) findings.push(...scanPublicText(script.body, script.url));
    const cookies = await context.cookies(start.href);
    const cookieFacts = cookies.slice(0, 30).map(cookie => ({ name: cookie.name, secure: cookie.secure, httpOnly: cookie.httpOnly, sameSite: cookie.sameSite }));
    for (const cookie of cookieFacts.filter(item => /(?:^|[._-])(?:session|auth|jwt|login|sid|access)(?:$|[._-])/i.test(item.name) && !/(?:csrf|xsrf|anti.?forgery)/i.test(item.name))) {
      if (!cookie.secure && start.protocol === 'https:') findings.push({ id: 'session-cookie-no-secure', category: 'cookie configuration', title: 'Session-shaped cookie lacks Secure attribute', severity: 'medium', verdict: 'confirmed browser cookie attribute; session purpose inferred from name', confidence: 'browser cookie jar plus name heuristic', evidence: { origin: start.origin, cookieName: cookie.name, secure: false }, impact: 'If this cookie authenticates users, it may be sent over HTTP if the host accepts it.', suggestedFix: 'Set Secure on authentication cookies and verify the login still works.', acceptance: 'A fresh authorized browser session records this cookie with Secure set.' });
      if (!cookie.httpOnly) findings.push({ id: 'session-cookie-no-httponly', category: 'cookie configuration', title: 'Session-shaped cookie is readable by page scripts', severity: 'medium', verdict: 'confirmed browser cookie attribute; session purpose inferred from name', confidence: 'browser cookie jar plus name heuristic', evidence: { origin: start.origin, cookieName: cookie.name, httpOnly: false }, impact: 'If this cookie authenticates users, page scripts can read it; XSS exposure would be more consequential.', suggestedFix: 'Use HttpOnly for server-managed session cookies unless client-side access is required by design.', acceptance: 'A fresh authorized browser session records this cookie as HttpOnly and the session flow still works.' });
    }
    return { kind: 'public_security_inspection', source: start.href, pages, findings, skipped, thirdPartyOrigins: [...thirdPartyOrigins], cookies: cookieFacts,
      summary: { pagesVisited: pages.length, confirmedObservations: findings.filter(f => f.verdict.startsWith('confirmed')).length, unverifiedObservations: findings.filter(f => !f.verdict.startsWith('confirmed')).length },
      scope: 'Passive public GET-only browser inspection. Header absence, rendered form destinations, public literals, and cookie flags can be observed; no credential validity, exploitability, private API, authorization, or tenant isolation is tested.' };
  } finally { await context.close(); await browser.close(); }
}
