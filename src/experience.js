import {interfaceReview} from './interface-review.js'
import {measurePage,layoutFindings} from './journey-evidence.js'
import { chromium } from 'playwright';
import { safeUrl } from '../core.js';
import { browserExecutable } from '../browser.js';
import AxeBuilder from '@axe-core/playwright';

const getText = value => String(value || '').trim().slice(0, 100);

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

export async function inspectPublicExperience({ url, max_pages = 6, capture_screenshot = false }, { urlValidator = safeUrl, allowHttpForTest = false } = {}) {
  const start = await canonicalStart(url, urlValidator);
  if (start.protocol !== 'https:' && !allowHttpForTest) throw new Error('Use a public HTTPS site.');
  const executablePath = browserExecutable();
  if (!executablePath) throw new Error('No Chrome or Edge browser found. Set MCP_BROWSER_PATH.');
  const browser = await chromium.launch({ executablePath, headless: true, timeout: 15000 });
  const context = await browser.newContext({ serviceWorkers: 'block', ignoreHTTPSErrors: false });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const pages = [], visited = new Set(), queue = [start.href], errors = [];
  let screenshot = null;
  try {
    await page.route('**/*', async route => {
      const request = route.request();
      try {
        const target = new URL(request.url());
        if (request.method() !== 'GET' || (request.isNavigationRequest() && target.origin !== start.origin)) return route.abort();
        await urlValidator(target.href);
        return route.continue();
      } catch { return route.abort(); }
    });
    page.on('pageerror', error => { if (errors.length < 20) errors.push(getText(error.message)); });
    while (queue.length && pages.length < max_pages) {
      const next = queue.shift();
      if (visited.has(next)) continue;
      visited.add(next);
      const began = Date.now();
      try {
        const response = await page.goto(next, { waitUntil: 'domcontentloaded', timeout: 15000 });
        const detail = await page.evaluate(() => {
          const name = el => (el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.textContent || '').trim();
          const inputs = [...document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"]),select,textarea')];
          const links = [...document.querySelectorAll('a[href]')].map(a => ({ href: a.href, text: name(a).slice(0, 100) }));
          return {
            distantErrors: inputs.filter(el => {
              if (el.getAttribute('aria-invalid') !== 'true' || !el.getClientRects().length) return false;
              const ids = el.getAttribute('aria-errormessage') || el.getAttribute('aria-describedby') || '';
              const messages = ids.split(/\s+/).map(id => document.getElementById(id)).filter(node => node?.innerText?.trim() && node.getClientRects().length);
              const field = el.getBoundingClientRect();
              return messages.length > 0 && messages.every(node => {
                const box = node.getBoundingClientRect();
                return Math.max(field.top - box.bottom, box.top - field.bottom, field.left - box.right, box.left - field.right) > 96;
              });
            }).length,
            title: document.title, h1Count: document.querySelectorAll('h1').length,
            description: !!document.querySelector('meta[name="description"]'),
            language: document.documentElement.lang || null,
            missingControlNames: [...document.querySelectorAll('button,a[href]')].filter(el => !name(el) && !el.querySelector('img[alt]')).length,
            missingInputLabels: inputs.filter(el => !el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')).length,
            imagesMissingAlt: [...document.querySelectorAll('img')].filter(img => !img.hasAttribute('alt')).length,
            links,
          };
        });
        const issues=interfaceReview(await page.evaluate(()=>document.body?.outerHTML.slice(0,160000)??''),page.url())
        const ownLinks = detail.links.filter(link => {
          try { const u = new URL(link.href); return u.origin === start.origin && /^https?:$/.test(u.protocol); } catch { return false; }
        });
        for (const link of ownLinks) {
          const target = new URL(link.href); target.hash = '';
          if (!visited.has(target.href) && !queue.includes(target.href) && queue.length < 20) queue.push(target.href);
        }
        const ctas = ownLinks.filter(link => /try|start|sign.?up|demo|download|book|create|join/i.test(link.text)).slice(0, 8);
        pages.push({ url: page.url(), httpStatus: response?.status() || 0, durationMs: Date.now() - began,
          title: getText(detail.title), h1Count: detail.h1Count, hasDescription: detail.description, language: detail.language,
          missingControlNames: detail.missingControlNames, missingInputLabels: detail.missingInputLabels, distantErrors: detail.distantErrors,
          imagesMissingAlt: detail.imagesMissingAlt, internalLinks: ownLinks.length, ctas, interfaceIssues:issues });
        const layouts=[await page.evaluate(measurePage)]
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(200);
        layouts.push(await page.evaluate(measurePage))
        pages.at(-1).layouts=layouts
        const mobile = await page.evaluate(() => {
          const overflow = Math.max(0, document.documentElement.scrollWidth - innerWidth);
          const culprit = [...document.body.querySelectorAll('*')].find(el => { const box = el.getBoundingClientRect(); return box.width > innerWidth + 4 || box.right > innerWidth + 4; });
          return { horizontalOverflowPx: overflow, viewportDeclared: !!document.querySelector('meta[name="viewport"]'),
            overflowElement: culprit ? { tag: culprit.tagName.toLowerCase(), id: culprit.id || null, className: typeof culprit.className === 'string' ? culprit.className.slice(0, 100) : null, width: Math.round(culprit.getBoundingClientRect().width), right: Math.round(culprit.getBoundingClientRect().right) } : null };
        });
        pages.at(-1).mobile = mobile;
        try {
          const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
          pages.at(-1).accessibility = { rulesRun: axe.passes.length + axe.violations.length, violations: axe.violations.slice(0, 12).map(rule => ({ id: rule.id, impact: rule.impact, help: rule.help, helpUrl: rule.helpUrl,
            nodes: rule.nodes.slice(0, 3).map(node => ({ target: node.target, summary: getText(node.failureSummary) })) })) };
        } catch (error) { pages.at(-1).accessibility = { error: getText(error.message) }; }
        if (pages.length === 1 && capture_screenshot) screenshot = (await page.screenshot({ type: 'png' })).toString('base64');
        await page.setViewportSize({ width: 1280, height: 800 });
      } catch (error) {
        pages.push({ url: next, httpStatus: 0, durationMs: Date.now() - began, error: getText(error.message) });
      }
    }
    const findings = [];
    for (const entry of pages) {
      findings.push(...layoutFindings(entry.layouts??[],entry.url))
      if(entry.distantErrors)findings.push({id:'distant-error',severity:'medium',verdict:'measured spacing, review layout',page:entry.url,evidence:entry.distantErrors+' invalid fields had all linked messages over 96 CSS pixels away.',impact:'A user may miss the reason a field needs attention.',action:'Place the validation message beside its field.',acceptance:'Trigger validation and read the message alongside the invalid input.'})
      for(const c of entry.interfaceIssues||[])findings.push({id:c.id,severity:c.rank>=80?'high':'medium',verdict:'hypothesis from rendered markup',page:entry.url,evidence:c.evidence,impact:c.title,action:c.detail,acceptance:c.acceptance})
      if (entry.httpStatus >= 400) findings.push({ id: 'broken-page', severity: 'high', verdict: 'observed once; reproduce before treating as confirmed', page: entry.url, evidence: `HTTP ${entry.httpStatus}`, impact: 'A linked page did not load successfully in this browser session.', action: 'Repair the linked page or remove the link.', acceptance: 'The link returns a successful document response in two fresh sessions.' });
      if (entry.missingControlNames) findings.push({ id: 'unnamed-controls', severity: 'medium', verdict: 'confirmed rendered DOM observation', page: entry.url, evidence: `${entry.missingControlNames} controls lacked an accessible name`, impact: 'Some controls cannot be identified by assistive technology.', action: 'Give each actionable control a visible or accessible name.', acceptance: 'Rendered controls expose accessible names in desktop and mobile browsers.' });
      if (entry.missingInputLabels) findings.push({ id: 'unlabeled-inputs', severity: 'medium', verdict: 'confirmed rendered DOM observation', page: entry.url, evidence: `${entry.missingInputLabels} inputs lacked an associated label`, impact: 'Some inputs cannot be identified by assistive technology.', action: 'Associate visible labels or accessible names with every input.', acceptance: 'Every rendered input has an associated visible or accessible label.' });
      if (entry.imagesMissingAlt) findings.push({ id: 'images-missing-alt', severity: 'low', verdict: 'confirmed rendered DOM observation; image purpose unverified', page: entry.url, evidence: `${entry.imagesMissingAlt} images lacked alt attributes`, impact: 'Informative images may lack an equivalent description.', action: 'Give informative images useful alt text and decorative images empty alt text.', acceptance: 'Every rendered image has an appropriate alt attribute.' });
      if (entry.httpStatus > 0 && entry.httpStatus < 400 && entry.h1Count === 0) findings.push({ id: 'missing-h1', severity: 'low', verdict: 'confirmed rendered DOM observation', page: entry.url, evidence: 'No H1 found in rendered page', impact: 'The page lacks a primary heading for structure and orientation.', action: 'Add one clear primary heading for the page.', acceptance: 'The rendered page contains a meaningful H1.' });
      if (entry.mobile?.horizontalOverflowPx > 0) findings.push({ id: 'mobile-overflow', severity: 'medium', verdict: 'confirmed overflow measurement; user impact requires review', page: entry.url, evidence: `${entry.mobile.horizontalOverflowPx}px horizontal overflow at 390px viewport; first wide element: ${JSON.stringify(entry.mobile.overflowElement)}`, impact: 'Content may require unexpected sideways scrolling; inspect whether the overflow is intentional.', action: 'Keep primary content and controls inside the viewport unless horizontal scrolling is an explicit feature.', acceptance: 'At 390px, primary controls remain reachable without unintended horizontal scrolling.' });
      for (const rule of entry.accessibility?.violations || []) findings.push({ id: `axe-${rule.id}`, severity: rule.impact === 'critical' ? 'high' : rule.impact === 'serious' ? 'medium' : 'low', verdict: 'confirmed automated accessibility rule match; context review recommended', page: entry.url,
        evidence: { rule: rule.id, target: rule.nodes[0]?.target || [], failure: rule.nodes[0]?.summary || '', reference: rule.helpUrl }, impact: rule.help,
        action: `Repair the ${rule.id} rule at the listed target and rerun the accessible browser check.`, acceptance: `The ${rule.id} rule no longer reports this target on a fresh mobile render.` });
    }
    return { kind: 'public_experience_inspection', source: start.href, pages, findings, browserErrors: errors,
      coverage: { visitedPages: pages.length, maxPages: max_pages, mobileViewport: '390×844 on every visited page', interaction: 'GET-only navigation; forms and authenticated flows not executed' },
      limitations: ['Automated axe-core rules catch only a subset of accessibility barriers; manual and user testing remain necessary.', 'Response timing from one browser session is not a load or Core Web Vitals measurement.'], screenshot };
  } finally { await context.close(); await browser.close(); }
}
