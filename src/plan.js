import {reviewSecurity} from './security/review.js';
import {reviewFde} from './fde.js';
import {reviewProduct} from './product.js';

export function launchPlan(input, resources = []) {
  const security = reviewSecurity(input);
  const operations = reviewFde(input);
  const product = reviewProduct(input);
  const ownership = security.findings.filter(f => f.owasp.includes('API1:2023'));
  const boundaries = resources.map(resource => ({
    resource,
    sourceLeads: ownership.filter(f => f.evidence.location.toLowerCase().includes(resource.toLowerCase().replace(/s$/, ''))).map(f=>f.evidence.location),
    status: 'not executed',
    expectations: ['Owner can read the disposable record and see its unique marker.',
      'Other customer and anonymous visitor receive a denial without the marker.',
      'Check list, detail, search, export and attached files separately.'],
    action: 'Trace membership from session to storage. Require scope on reads and writes.',
    next: 'Use check_access_matrix only with explicit staging permission and disposable actors. Compare the same cases after repair.'
  }));
  const outcome = input.journeys.find(j=>!/^(sign ?up|login|register|sign in)$/i.test(j)) || 'complete the first task';
  const activation = input.audiences.map(audience => ({
    audience, suggestedCopy: 'For '+audience+' • '+outcome+' with a guided example',
    steps: ['Start from the homepage as a new visitor and locate the '+audience+' path.',
      'Use sample data to '+outcome+'. Record the first point of confusion.',
      'Leave and return. Check that the result persists and a next action is visible.'],
    measure: 'Record unaided completions / attempts, median time to saved result and first blocked step.',
    status:'not executed'
  }));
  return {boundaries, activation, security:security.attackPaths.slice(0,5),
    operations:operations.controls.filter(c=>c.priority==='high' && c.status==='not verified').slice(0,6),
    product:product.opportunities.slice(0,4),
    unknowns:['Runtime authorization, customer behavior and recovery time require independent evidence.',
      'Filename matches are leads only. Shared middleware, policies and external controls may be outside this sample.']};
}
