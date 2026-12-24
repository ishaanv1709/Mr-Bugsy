export const hosted={
 replay_course_demo:'Replay a simulated course purchase and compare access before and after recovery.',
 replay_ticket_demo:'See how a repeated ticket order affects the charge and confirmation.',
 review_product_copy:'Compare public copy with the needs of named audiences.',
 review_product_engineering:'Calculate drop-off across five stages of one cohort.',
 review_audience_journey:'Compare reported steps for each audience across two runs.',
 review_fde:'Compare a customer message with provider status and the number of effects.',
 simulate_recovery:'Model a retry policy across eight service failures.',
 rehearse_recovery:'Compare modeled customer messages and retry effects before and after recovery.',
 review_business_rules:'Check a numeric pricing rule against approved examples.',
 prepare_repair:'Find an input where two proposed pricing rules disagree.',
 generate_regression_tests:'Generate a Node test file from numeric examples. Running it is a separate local step.',
 review_saas_product:'Prioritize anonymous pass, fail and unknown outcomes.',
 compare_audit_reports:'Compare two sets of reported results and flag lost evidence.',
 decide_release:'Recommend whether to hold a release based on supplied outcomes.'
}
export const local={
 review_saas_product:'Review a project and prioritize customer impact across product, reliability and security.',
 review_product_engineering:'Compare the product promise with audience needs, onboarding steps and empty states. Suggest a clearer route to the first useful result.',
 review_fde:'Review operational signals such as automated tests, background jobs, retries, monitoring and rollback. Flag missing evidence and suggest acceptance checks.',
 review_security:'Organize defensive controls and existing evidence by framework. A mapping alone cannot certify compliance.',
 review_business_rules:'Connect expected behavior to project references and examples.',
 inspect_public_experience:'Review public pages and the paths between them.',
 explore_public_interactions:'Compare the visible page before and after a browser interaction. A timeout alone does not prove a broken control.',
 audit_public_launch:'Combine public launch observations into a report.',
 run_staging_journey:'Run a defined user journey in staging.',
 review_audience_journey:'Compare the paths different audiences take to a useful result.',
 simulate_recovery:'Model retries, stale events and interrupted operations in memory. Results describe a simulated policy, not the running application.',
 probe_staging_resilience:'Summarize response times and outcomes for a limited staging sample. The result applies only to the measured period.',
 check_tenant_isolation:'Report whether customer separation expectations were met in the covered test cases. Unchecked data flows remain unknown.',
 check_access_matrix:'Compare expected permissions with recorded outcomes by role. Highlight where sign-off is still required.',
 inspect_public_security:'Summarize browser-facing policies and their scope. Public-page evidence cannot establish how the backend handles private records.',
 review_dependency_risk:'Report npm advisory results and available updates for a local lockfile. Package names and versions go to the registry during a lookup.',
 map_customer_data:'Group customer resources and their ownership references. Treat inferred relationships as candidates for review.',
 map_agent_authority:'Summarize registered actions and approval requirements. This inventory does not change what an agent can do.',
 prepare_repair:'Compare proposed changes and identify examples that distinguish them.',
 generate_regression_tests:'Generate regression test material for a local project.',
 prove_fixture_improvement:'Compare before and after results on a synthetic fixture.',
 compare_audit_reports:'Compare two reports for changes and missing evidence.',
 decide_release:'Combine a review and available test evidence into a release recommendation.',
 record_release:'Create a local release checkpoint from the current review and associated evidence for future comparisons.',
 release_history:'Compare saved checkpoints to see which issues returned and which results still have evidence.',
 forget_release_history:'Remove saved release history for the selected project after explicit confirmation. This does not undo project changes.'
}

const requests={
 "review_saas_product": [
  "First review",
  "What should we fix first?",
  "Review the last project we worked on in this chat for launch. Identify its folder from a recent project file and show the path first. Give me one priority, who it affects, evidence, the smallest change and how to retest. Cover product experience, reliability and privacy. Ask before running code or editing."
 ],
 "review_product_engineering": [
  "Product",
  "Can both audiences get started?",
  "Our audience includes individuals and teams. Compare the promises each sees with their first useful action. Show missing steps and suggest a specific empty state or button label."
 ],
 "review_fde": [
  "Reliability",
  "What happens when work stops halfway?",
  "Trace the main workflow from request to saved result. Explain recovery after an interruption, how a retry avoids repeating work and how support can tell what happened. Separate source signals from tested behavior."
 ],
 "review_security": [
  "Privacy & controls",
  "What does our existing evidence cover?",
  "Organize our existing security review and approved test reports by control. Explain what was verified, what is out of scope and who should sign off. Use existing evidence only."
 ],
 "review_business_rules": [
  "Product",
  "What does the product promise?",
  "Use this project and the product brief to list business rules in ordinary language. Connect each rule to a source reference and a concrete acceptance example. Ask about ambiguous requirements."
 ],
 "inspect_public_experience": [
  "Product",
  "How does the first visit feel?",
  "Review the public onboarding pages of my website at [URL]. Where is the first meaningful action? Show confusing labels and missing instructions. Stay on public pages and do not submit forms."
 ],
 "explore_public_interactions": [
  "Product",
  "Do the controls do what they say?",
  "On my demo site [URL], follow the help and onboarding navigation. Describe which visible controls change the screen. Separate timeouts from confirmed problems. Avoid actions that save or send data."
 ],
 "audit_public_launch": [
  "First review",
  "Is my homepage ready?",
  "Review the launch experience at my public site [URL]. Summarize the first impression, navigation and path to first value. Include evidence and mark what cannot be judged from public pages."
 ],
 "run_staging_journey": [
  "Product",
  "Can a new user finish setup?",
  "Help me define a staging walkthrough from the welcome screen to a first saved draft using disposable data. Show the actions for approval before running them. Report the first step where reality differs from the plan."
 ],
 "review_audience_journey": [
  "Product",
  "Where do different users get stuck?",
  "Compare the onboarding journeys of a solo user and a team lead. Agree on each goal with me before any browser run. Show the first blocked step and one change to test for each audience."
 ],
 "simulate_recovery": [
  "Reliability",
  "What if a worker stops?",
  "Model a worker that saves progress and retries but cannot tell whether it already completed the work. Compare the modeled outcome with a policy that deduplicates retries and waits for confirmation."
 ],
 "probe_staging_resilience": [
  "Reliability",
  "How reliable was staging?",
  "Summarize our existing staging reliability measurements against the team’s service goals. Explain what sample size and latency can tell us. Use saved results only."
 ],
 "check_tenant_isolation": [
  "Privacy & controls",
  "What does the isolation report prove?",
  "Summarize the approved customer separation report for a founder. Identify the revision and scope covered. Mark untested areas unknown. Use existing reports only and omit customer details."
 ],
 "check_access_matrix": [
  "Privacy & controls",
  "Which permissions have sign-off?",
  "Turn the existing permission review into a role-by-role summary. Separate approved behavior, open policy decisions and missing sign-off. Do not access any accounts."
 ],
 "inspect_public_security": [
  "Privacy & controls",
  "How current is the browser review?",
  "Explain our existing browser policy report and its date in plain language. State which release it applies to and which evidence needs renewal. Do not contact a site."
 ],
 "review_dependency_risk": [
  "Privacy & controls",
  "Which maintenance work is scheduled?",
  "Summarize our approved dependency maintenance report. Group updates by owner and compatibility testing required. Use existing records only and avoid external lookups."
 ],
 "map_customer_data": [
  "Privacy & controls",
  "Who owns each data lifecycle?",
  "Turn our approved data inventory into a lifecycle summary. Include purpose, retention, deletion and owner. Use categories only and leave out individual records."
 ],
 "map_agent_authority": [
  "Privacy & controls",
  "What needs human approval?",
  "Summarize the documented approval policy for our AI assistant. Group actions by what is automatic, what needs a human and what is prohibited. Do not invoke any actions."
 ],
 "prepare_repair": [
  "Fix & retest",
  "Which fix matches our intent?",
  "Compare two proposed rounding rules for one credit per ten units. Both give 3 at 30 and 4 at 40. Find an input that separates rounding down from rounding to nearest. Ask me which result is intended before any change."
 ],
 "generate_regression_tests": [
  "Fix & retest",
  "How do we keep this fixed?",
  "Create a regression test plan from the business rules I approved. Include boundary values, expected outcomes and missing inputs. Show me the proposed tests before writing or executing anything."
 ],
 "prove_fixture_improvement": [
  "Fix & retest",
  "Show me a before-and-after run",
  "Explain the bundled synthetic example. Ask before running it locally, then compare the original and repaired behavior. Clearly separate sample results from claims about my project."
 ],
 "compare_audit_reports": [
  "Fix & retest",
  "Did the fix introduce a regression?",
  "Compare the previous and current reports. Separate newly observed issues, improvements, persistent failures and checks that disappeared. Never call an omitted check a fix."
 ],
 "decide_release": [
  "Releases",
  "Can we ship this revision?",
  "Use the current review and matching test evidence to recommend ship, hold or verify further. Give the most important reason first and tell me what would change the recommendation."
 ],
 "record_release": [
  "Releases",
  "Save a baseline",
  "Show me which metadata would be saved for this release. Wait for my approval before recording it locally. Keep customer data out of the record."
 ],
 "release_history": [
  "Releases",
  "What changed since last release?",
  "Compare the latest two saved releases for this project. Explain what got better, what regressed and which evidence is missing. If there are fewer than two, say so."
 ],
 "forget_release_history": [
  "Releases",
  "Manage saved history",
  "Show which local release history belongs to this project and explain the scope of deletion. Wait for explicit confirmation before clearing anything."
 ]
}
export const shortRequests=Object.fromEntries(Object.entries(requests).map(([name,[,label,text]])=>{
 const records=['check_tenant_isolation','check_access_matrix','inspect_public_security','review_dependency_risk','review_security','map_agent_authority','map_customer_data','probe_staging_resilience'].includes(name)
 const intro=records?'Mr Bugsy, use existing records only for this question. Do not run active checks. ':'Mr Bugsy, use '+name+' for this request when its prerequisites are met. '
 const message=intro+text+(records?' If evidence is missing, say what is needed.':' Ask before running code, contacting a service, saving or changing anything.')
 return [name,{label,message}]
}))
export function promptGuide(block){
 if(Object.keys(requests).length!==26||Object.keys(local).some(key=>!requests[key]))throw Error('Missing quick-start prompt')
 const groups=[...new Set(Object.values(requests).map(row=>row[0]))]
 const rows=groups.map(group=>'<div class="prompt-group"><h3>'+group+'</h3>'+Object.entries(requests).filter(([,row])=>row[0]===group).map(([name,[,label,text]])=>
 '<details data-tool="'+name+'" id="tool-'+name+'"><summary>'+label+'</summary><p><code>'+name+'</code></p><p>'+local[name]+'</p>'+block(shortRequests[name].message,'Ask in chat')+'</details>').join('')+'</div>').join('')
 return '<section id="prompts"><div class="kicker">Quick start · Prompt library</div><h2>What do you want to do?</h2><p>Choose a question and copy it into chat. Each entry describes the related tool. Your agent decides which tools to call. Some questions only need existing records.</p><label for="prompt-search">Search all 26 tools and examples</label><input type="search" id="prompt-search" placeholder="Try onboarding, recovery or release"><small id="prompt-count" aria-live="polite">26 examples</small>'+rows+'</section>'
}
