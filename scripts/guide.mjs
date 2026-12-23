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
 review_product_engineering:'Review audience fit, onboarding and first use.',
 review_fde:'Review reliability, delivery and recovery plans.',
 review_security:'Organize security evidence and verification requirements.',
 review_business_rules:'Connect expected behavior to project references and examples.',
 inspect_public_experience:'Review public pages and the paths between them.',
 explore_public_interactions:'Review visible interactions in a browser.',
 audit_public_launch:'Combine public launch observations into a report.',
 run_staging_journey:'Run a defined user journey in staging.',
 review_audience_journey:'Compare the paths different audiences take to a useful result.',
 simulate_recovery:'Model interruptions and recovery for key operations.',
 probe_staging_resilience:'Staging reliability measurements.',
 check_tenant_isolation:'Customer separation checks.',
 check_access_matrix:'Role and permission checks.',
 inspect_public_security:'Browser protection review.',
 review_dependency_risk:'Dependency advisory review.',
 map_customer_data:'Customer data inventory.',
 map_agent_authority:'Agent permissions and approval inventory.',
 prepare_repair:'Compare proposed changes and identify examples that distinguish them.',
 generate_regression_tests:'Generate regression test material for a local project.',
 prove_fixture_improvement:'Compare before and after results on a synthetic fixture.',
 compare_audit_reports:'Compare two reports for changes and missing evidence.',
 decide_release:'Combine a review and available test evidence into a release recommendation.',
 record_release:'Save release metadata locally.',
 release_history:'Read or compare saved releases.',
 forget_release_history:'Delete saved release history after confirmation.'
}

export function inventory(tools){
 return '<details><summary>List all '+Object.keys(tools).length+' tools</summary><dl>'+Object.entries(tools).map(([name,description])=>'<dt><code style="overflow-wrap:anywhere" data-tool="'+name+'">'+name+'</code></dt><dd style="margin: 0 0 1em">'+description+'</dd>').join('')+'</dl></details>'
}

const requests=[
 ['Hosted · First review','Replay the Mr Bugsy course demo with weekly tips off. What did the learner see after paying? Compare the receipt, course access and saved preference before and after recovery. Separate simulated results from recorded evidence.'],
 ['Hosted · Find the drop-off','Use Mr Bugsy to compare this week with last week. Counts are visits, signup, setup, activation and return, in order. This week [100, 80, 35, 30, 18]. Last week [100, 75, 60, 45, 25]. Where did the most people drop out? Give one experiment to test the cause.'],
 ['Hosted · Find the missing pricing example','Use Mr Bugsy to compare floor and nearest rounding for one credit per ten units from 30 to 40. Both plans charge 3 at 30 and 4 at 40. Find a case where the bill differs. Ask me which price is correct before generating a regression test.'],
 ['Hosted · Check a delayed order','Mr Bugsy, the screen says completed, the provider reports pending and two effects were recorded for one order. Explain the mismatch. Model the customer messages if retries are enabled with a checkpoint but no deduplication, receipt check or stale event protection.'],
 ['Hosted · Check a release decision','Use Mr Bugsy to compare two reports. Before, activation passed and fulfillment failed. Now activation passes and fulfillment is unknown. Can we ship? Explain which evidence is missing and give one acceptance criterion.'],
 ['Local · Make a first impression','Use Mr Bugsy on the open folder. Our customers are freelancers and agencies. Identify what each expects, the first useful action and where the interface stops helping. Cite evidence, suggest exact copy and separate observed behavior from assumptions.'],
 ['Local · Investigate a support ticket','Use Mr Bugsy to review this project. A customer paid but never received access. Trace the handoff from payment to fulfillment. Show where confirmation comes from, what happens on retry and the smallest change worth testing. Ask before running tests or editing files.'],
 ['Local · Review the release','Use Mr Bugsy to summarize this release for a founder. Cover customer experience, service recovery and privacy requirements. Give one decision, the evidence behind it, unresolved questions and the first fix to prioritize. Label untested behavior unknown.'],
 ['Local · Compare after a fix','Use Mr Bugsy to compare the original report with the latest one. List confirmed improvements, regressions and lost evidence separately. Show which results came from the same checks. Ask before recording the release locally.']
]
export function promptGuide(block){
 return '<section id="prompts"><h2>Ask in your own words</h2><p>Start a chat in the app you connected. Pick a prompt for your setup and replace the example details. Your agent chooses the tools. No commands between tasks.</p>'+requests.map(([title,prompt])=>'<details><summary>'+title+'</summary>'+block(prompt,'Copy into chat')+'</details>').join('')+'<h3>Keep the conversation going</h3>'+block('Show the evidence for the first issue. What did you observe, what did you infer and what still needs testing? Give me one change and a measurable way to check it.','Follow up')+'</section>'
}
