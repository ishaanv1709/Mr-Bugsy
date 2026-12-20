import { chromium } from 'playwright';
import { safeUrl } from '../core.js';
import { browserExecutable } from '../browser.js';

const selector = 'button,[role="tab"],summary,[aria-expanded],[aria-controls]';
const unsafeName = /sign\s?in|log\s?in|sign\s?up|register|checkout|buy|purchase|pay|subscribe|delete|remove|reset|log\s?out|upload|send|submit|save|apply|connect|authorize|install|download|trial|start|book|contact|create|generate|publish/i;
const exploreName = /menu|faq|question|feature|pricing|month|year|annual|details|more|show|hide|compare|toggle|view|demo|preview|watch|expand|collapse|filter/i;
const clean = value => String(value || '').replace(/\s+/g, ' ').trim().slice(0, 120);

async function canonicalStart(value, urlValidator) {
  let current = await urlValidator(value);
  for (let i = 0; i < 3; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(current, { method: 'GET', redirect: 'manual', signal: controller.signal, headers: { 'user-agent': 'SaaS Audit MCP/0.4.1 (+public interaction review)' } });
      await response.body?.cancel();
      if (response.status < 300 || response.status >= 400 || !response.headers.get('location')) break;
      current = await urlValidator(new URL(response.headers.get('location'), current).href);
    } catch { break; }
    finally { clearTimeout(timer); }
  }
  return current;
}

export function classifyInteraction(control) {
  if (control.disabled) return 'disabled control';
  if ((control.role === 'tab' || control.tabContainer) && control.active) return 'already selected tab';
  if (control.form || control.type === 'submit' || control.type === 'reset') return 'form or submission control';
  if (unsafeName.test(`${control.name} ${control.href || ''}`)) return 'account, payment, mutation, or external workflow';
  if (!control.name) return 'unnamed control';
  if (control.href && control.external) return 'external destination';
  if (control.role === 'tab' || control.tabContainer || control.tag === 'SUMMARY' || control.expanded !== null || control.pressed !== null || control.controls || exploreName.test(control.name)) return null;
  return 'purpose unclear; skipped to avoid changing data';
}

async function controlsOn(page, origin) {
  return page.locator(selector).evaluateAll((nodes, origin) => nodes.map((node, index) => {
    const style = getComputedStyle(node);
    const box = node.getBoundingClientRect();
    const href = node instanceof HTMLAnchorElement ? node.href : null;
    const label = (node.getAttribute('aria-label') || node.innerText || node.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120);
    return { index, id: node.id || null, tag: node.tagName, role: node.getAttribute('role'), tabContainer: !!node.closest('[role="tablist"],.tabs,.tab-list,.lens-tabs') || node.hasAttribute('data-lens'), name: label, href,
      external: !!href && new URL(href).origin !== origin, type: node.getAttribute('type'),
      form: !!node.closest('form'), disabled: node.matches(':disabled') || node.getAttribute('aria-disabled') === 'true',
      active: node.getAttribute('aria-selected') === 'true' || node.classList.contains('active') || node.getAttribute('data-state') === 'active',
      expanded: node.getAttribute('aria-expanded'), pressed: node.getAttribute('aria-pressed'), controls: node.getAttribute('aria-controls'),
      visible: box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none',
    };
  }), origin);
}

async function markControl(page, candidate) {
  const token = `saas-audit-${Math.random().toString(36).slice(2)}`;
  const index = await page.locator(selector).evaluateAll((nodes, { candidate, token }) => {
    const name = node => (node.getAttribute('aria-label') || node.innerText || node.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120);
    const match = (candidate.id && nodes.find(node => node.id === candidate.id && node.tagName === candidate.tag)) ||
      nodes.find(node => node.tagName === candidate.tag && name(node) === candidate.name) || nodes[candidate.index];
    if (!match) return -1;
    match.setAttribute('data-saas-audit-target', token);
    return nodes.indexOf(match);
  }, { candidate, token });
  return { index, locator: page.locator(`[data-saas-audit-target="${token}"]`) };
}

// Only retry the actionability check. Replaying a real click could toggle a control twice.
async function confirmActionable(locator) {
 try { await locator.click({trial:true,timeout:2500}); }
 catch(error) {
  if(error.name!=='TimeoutError')throw error;
  await locator.click({trial:true,timeout:4500});
 }
}

async function replayNoEffect(browser, pageUrl, candidate, viewport, start, urlValidator) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport });
  const page = await context.newPage();
  let blocked = null;
  try {
    await context.route('**/*', async route => {
      try {
        const target = await urlValidator(route.request().url());
        if (route.request().method() !== 'GET') { blocked = 'non-GET request blocked during replay'; return route.abort(); }
        if (route.request().isNavigationRequest() && target.origin !== start.origin) { blocked = 'external navigation blocked during replay'; return route.abort(); }
        return route.continue();
      } catch { blocked = 'non-public request blocked during replay'; return route.abort(); }
    });
    await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
    const target = await markControl(page, candidate);
    if (target.index < 0) return { status: 'control absent in fresh session' };
    await confirmActionable(target.locator);
    const before = await snapshot(page, target.index);
    await target.locator.click({ timeout: 4000 });
    await page.waitForTimeout(1400);
    const after = await snapshot(page, target.index);
    if (blocked) return { status: blocked };
    return { status: change(before, after).changed ? 'state changed in fresh session' : 'no visible effect in fresh session', before: { url: before.url, expanded: before.expanded, selected: before.selected }, after: { url: after.url, expanded: after.expanded, selected: after.selected } };
  } catch (error) { return { status: 'fresh session could not complete click', reason: clean(error.message) }; }
  finally { await context.close(); }
}

async function snapshot(page, index) {
  return page.evaluate(({ selector, index }) => {
    const node = document.querySelectorAll(selector)[index];
    const lines = (document.body?.innerText || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 250);
    const controlId = node?.getAttribute('aria-controls');
    const target = controlId ? document.getElementById(controlId) : null;
    return { url: location.href, expanded: node?.getAttribute('aria-expanded') ?? null, selected: node?.getAttribute('aria-selected') ?? null,
      pressed: node?.getAttribute('aria-pressed') ?? null, open: node?.tagName === 'DETAILS' ? node.open : node?.closest('details')?.open ?? null,
      controlClass: node?.getAttribute('class') ?? null, controlStyle: node?.getAttribute('style') ?? null,
      targetVisible: target ? target.getBoundingClientRect().height > 0 : null,
      targetClass: target?.getAttribute('class') ?? null, targetStyle: target?.getAttribute('style') ?? null,
      dialogs: [...document.querySelectorAll('dialog,[role="dialog"]')].filter(el => el.getBoundingClientRect().height > 0).length,
      media: [...document.querySelectorAll('video,audio')].map(el => `${el.paused}:${Math.floor(el.currentTime)}`).join('|'),
      canvasCount: document.querySelectorAll('canvas').length, lines, scrollY,
    };
  }, { selector, index });
}

function change(before, after) {
  const previous = new Set(before.lines);
  const addedText = after.lines.filter(line => !previous.has(line)).slice(0, 4).map(clean);
  const changed = before.url !== after.url || before.expanded !== after.expanded || before.selected !== after.selected ||
    before.pressed !== after.pressed || before.open !== after.open || before.targetVisible !== after.targetVisible ||
    before.controlClass !== after.controlClass || before.controlStyle !== after.controlStyle ||
    before.targetClass !== after.targetClass || before.targetStyle !== after.targetStyle ||
    before.dialogs !== after.dialogs || before.media !== after.media || addedText.length > 0 || Math.abs(after.scrollY - before.scrollY) > 40;
  return { changed, addedText };
}

async function exploreOnce({ url, max_pages, max_actions }, { urlValidator, allowHttpForTest, sourceFiles }, viewportName, viewport) {
  const start = await canonicalStart(url, urlValidator);
  if (start.protocol !== 'https:' && !allowHttpForTest) throw new Error('Use a public HTTPS site.');
  const executablePath = browserExecutable();
  if (!executablePath) throw new Error('No Chrome or Edge browser found. Set MCP_BROWSER_PATH.');
  const browser = await chromium.launch({ executablePath, headless: true, timeout: 15000 });
  const context = await browser.newContext({ serviceWorkers: 'block', ignoreHTTPSErrors: false, viewport });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const pages = [], actions = [], skips = [], findings = [], queue = [start.href], visited = new Set();
  let activeClick = false, blockedRequest = null;
  try {
    await context.route('**/*', async route => {
      const request = route.request();
      try {
        const target = await urlValidator(request.url());
        if (request.method() !== 'GET') { if (activeClick) blockedRequest = 'non-GET request blocked'; return route.abort(); }
        if (request.isNavigationRequest() && target.origin !== start.origin) { if (activeClick) blockedRequest = 'external navigation blocked'; return route.abort(); }
        return route.continue();
      } catch { if (activeClick) blockedRequest = 'non-public request blocked'; return route.abort(); }
    });
    context.on('page', opened => { if (opened !== page) opened.close().catch(() => {}); });
    while (queue.length && pages.length < max_pages && actions.length < max_actions) {
      const current = queue.shift();
      if (visited.has(current)) continue;
      visited.add(current);
      let response;
      try { response = await page.goto(current, { waitUntil: 'domcontentloaded', timeout: 15000 }); }
      catch (error) { pages.push({ url: current, status: 0, error: clean(error.message) }); continue; }
      const pageUrl = page.url();
      if (new URL(pageUrl).origin !== start.origin) { pages.push({ url: current, status: 0, error: 'Navigation left the starting origin.' }); continue; }
      const links = await page.locator('a[href]').evaluateAll(nodes => nodes.map(a => ({ href: a.href, text: (a.innerText || a.textContent || '').trim().slice(0, 80) })));
      const sameOrigin = links.filter(link => { try { return new URL(link.href).origin === start.origin; } catch { return false; } });
      const entrances = sameOrigin.filter(link => /demo|try|start|sign\s?up|pricing|feature|product/i.test(link.text)).slice(0, 8);
      for (const link of [...sameOrigin].sort((a, b) => Number(/features|pricing|product|demo|how|faq/i.test(b.href)) - Number(/features|pricing|product|demo|how|faq/i.test(a.href)))) {
        const target = new URL(link.href); target.hash = '';
        if (!visited.has(target.href) && !queue.includes(target.href) && queue.length < 20) queue.push(target.href);
      }
      const pageResult = { url: pageUrl, status: response?.status() || 0, title: clean(await page.title()), entrances, interactionsAttempted: 0 };
      pages.push(pageResult);
      const tried = new Set();
      for (let round = 0; round < 30 && actions.length < max_actions && pageResult.interactionsAttempted < 6; round++) {
        const controls = await controlsOn(page, start.origin);
        const candidates = controls.filter(control => control.visible).map(control => ({ ...control, reason: classifyInteraction(control) }));
        for (const control of candidates.filter(c => c.reason && c.reason !== 'already selected tab')) {
          const key = `${pageUrl}|${control.index}|${control.name}|${control.reason}`;
          if (skips.length < 80 && !skips.some(s => s.key === key)) skips.push({ key, page: pageUrl, control: clean(control.name) || control.tag.toLowerCase(), reason: control.reason });
        }
        const candidate = candidates.find(control => !control.reason && !tried.has(`${control.index}|${control.name}`));
        if (!candidate) break;
        tried.add(`${candidate.index}|${candidate.name}`);
        const marked = await markControl(page, candidate);
        if (marked.index < 0) { skips.push({ key: `${pageUrl}|${candidate.index}|unstable`, page: pageUrl, control: candidate.name, reason: 'Control disappeared before action.' }); continue; }
        const locator = marked.locator;
        const before = await snapshot(page, marked.index);
        const action = { page: pageUrl, viewport: viewportName, control: clean(candidate.name), type: candidate.role === 'tab' || candidate.tabContainer ? 'tab' : candidate.tag === 'SUMMARY' ? 'disclosure' : candidate.expanded !== null ? 'toggle' : 'button', before: { url: before.url, expanded: before.expanded, selected: before.selected, targetVisible: before.targetVisible, controlClass: before.controlClass, targetClass: before.targetClass, dialogs: before.dialogs } };
        pageResult.interactionsAttempted++;
        activeClick = true; blockedRequest = null;
        try {
          try { await confirmActionable(locator); }
          catch (error) { action.outcome = 'skipped'; action.reason = `Control was not actionable in this browser session: ${clean(error.message)}`; skips.push({ key: `${pageUrl}|${candidate.index}|not-actionable`, page: pageUrl, control: action.control, reason: action.reason }); actions.push(action); continue; }
          await locator.click({ timeout: 4000 });
          await page.waitForTimeout(700);
          let after = await snapshot(page, marked.index);
          let delta = change(before, after);
          if (!delta.changed && !blockedRequest) { await page.waitForTimeout(700); after = await snapshot(page, marked.index); delta = change(before, after); }
          action.after = { url: after.url, expanded: after.expanded, selected: after.selected, targetVisible: after.targetVisible, controlClass: after.controlClass, targetClass: after.targetClass, dialogs: after.dialogs };
          action.addedVisibleText = delta.addedText;
          action.outcome = blockedRequest ? 'skipped' : delta.changed ? 'state changed' : before.canvasCount && /video|play|preview|watch|3d|canvas/i.test(action.control) ? 'not observable' : 'no visible effect';
          if (blockedRequest) { action.reason = blockedRequest; skips.push({ key: `${pageUrl}|${candidate.index}|blocked`, page: pageUrl, control: action.control, reason: blockedRequest }); }
          if (action.outcome === 'no visible effect') {
            const replay = await replayNoEffect(browser, pageUrl, candidate, viewport, start, urlValidator);
            action.replay = replay;
            if (replay.status === 'no visible effect in fresh session') findings.push({ id: 'interaction-no-effect', severity: candidate.expanded !== null || candidate.role === 'tab' ? 'medium' : 'low', verdict: 'confirmed observable no-effect in two independent sessions', confidence: 'two completed clicks with matching before/after observations', page: pageUrl, viewport: viewportName, control: action.control,
              evidence: { first: action.before, firstAfter: action.after, replay }, impact: 'A visitor receives no observable feedback from a control that appears interactive.',
              suggestedFix: `Make “${action.control}” produce a visible result, or remove button semantics if it is decorative.`,
              acceptance: `Click “${action.control}” on desktop and mobile; the intended content or state becomes visible and keyboard users receive the state change.` });
            else action.outcome = 'unverified no-effect';
          }
          activeClick = false;
          if (new URL(page.url()).pathname !== new URL(pageUrl).pathname) await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
        } catch (error) {
          action.outcome = blockedRequest ? 'skipped' : 'interaction failed';
          action.error = blockedRequest || clean(String(error.message).replace(/\x1b\[[0-9;]*m/g, ''));
          if (blockedRequest) skips.push({ key: `${pageUrl}|${candidate.index}|blocked`, page: pageUrl, control: action.control, reason: blockedRequest });
          else skips.push({ key: `${pageUrl}|${candidate.index}|click-error`, page: pageUrl, control: action.control, reason: `Browser could not complete click; no product defect inferred: ${action.error}` });
          if (page.isClosed()) break;
        } finally { activeClick = false; }
        actions.push(action);
      }
    }
    for (const finding of findings) {
      const label = finding.control?.toLowerCase();
      finding.sourceHints = label ? sourceFiles.filter(file => file.content.toLowerCase().includes(label)).slice(0, 3).map(file => file.path) : [];
    }
    return { kind: 'public_interaction_exploration', source: start.href, viewport: viewportName, pages, actions, findings, skipped: skips.map(({ key, ...item }) => item),
      summary: { pagesVisited: pages.length, actionsAttempted: actions.length, noEffect: actions.filter(a => a.outcome === 'no visible effect').length, failed: actions.filter(a => a.outcome === 'interaction failed').length, skipped: skips.length },
      scope: 'Bounded public browser exploration. GET requests only; no forms, purchases, account creation, uploads, or authenticated workflows. Source hints are text matches, not proven ownership of a UI control. No-effect and browser-timeout results are low-confidence hypotheses, not proof of a broken feature.' };
  } finally { await context.close(); await browser.close(); }
}

export async function explorePublicInteractions({ url, max_pages = 3, max_actions = 12, viewports = ['desktop', 'mobile'] }, options = {}) {
  const settings = { urlValidator: safeUrl, allowHttpForTest: false, sourceFiles: [], ...options };
  const selected = [...new Set(viewports)].filter(value => value === 'desktop' || value === 'mobile');
  if (!selected.length) throw new Error('Choose desktop, mobile, or both viewports.');
  const all = [];
  let remaining = max_actions;
  for (const [index, name] of selected.entries()) {
    if (remaining <= 0) break;
    const allowance = Math.max(1, Math.floor(remaining / (selected.length - index)));
    const viewport = name === 'mobile' ? { width: 390, height: 844 } : { width: 1280, height: 800 };
    const report = await exploreOnce({ url, max_pages, max_actions: allowance }, settings, name, viewport);
    all.push(report);
    remaining -= report.actions.length;
  }
  return { kind: 'public_interaction_exploration', source: url, viewports: all, pages: all.flatMap(x => x.pages.map(page => ({ ...page, viewport: x.viewport }))),
    actions: all.flatMap(x => x.actions), findings: all.flatMap(x => x.findings), skipped: all.flatMap(x => x.skipped.map(skip => ({ ...skip, viewport: x.viewport }))),
    summary: { pagesVisited: all.reduce((sum, x) => sum + x.pages.length, 0), actionsAttempted: all.reduce((sum, x) => sum + x.actions.length, 0), confirmedNoEffect: all.reduce((sum, x) => sum + x.findings.filter(f => f.id === 'interaction-no-effect').length, 0), failed: all.reduce((sum, x) => sum + x.summary.failed, 0), skipped: all.reduce((sum, x) => sum + x.summary.skipped, 0) },
    scope: 'GET-only public desktop and mobile pass. Only no-effect observations reproduced in an independent browser session become findings. Unactionable controls and browser click failures are skipped; private workflows remain unverified.' };
}
