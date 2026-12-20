import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname,join } from 'node:path';
import { filesFromFolder } from '../core.js';
import { launchPlan } from '../src/plan.js';
import { analyze } from '../src/analyze.js';
import { reviewSecurity } from '../src/security/review.js';
import { reviewFde } from '../src/fde.js';
import { reviewProduct } from '../src/product.js';

const here=dirname(fileURLToPath(import.meta.url));
const files=await filesFromFolder(join(here,'demo-app'));
const input={pages:[],files,sourceType:'folder',description:'An invoicing SaaS for freelancers and agencies',audiences:['freelancers','agencies'],journeys:['sign up','create invoice','invite teammate','upgrade plan']};
const combined=analyze({...input,mode:'folder'});
combined.launchPlan=launchPlan(input,['invoice']);
const report={version:'0.6.2',fixture:'examples/demo-app',scope:'Read-only source fixture; no user or attacker activity.',combined,security:reviewSecurity(input),fde:reviewFde(input),product:reviewProduct(input)};
await writeFile(join(here,'sample-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(`Wrote three-lens sample report with ${combined.summary.findings} combined findings.`);
