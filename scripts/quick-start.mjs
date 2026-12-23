const installer='https://mr-bugsy.vercel.app/mr-bugsy-setup-0.29.0.tgz'
const clients=[
  [1,'Codex Desktop','Open <b>PowerShell</b> on Windows or <b>Terminal</b> on Mac. Paste the command below and press Enter.','When you see “connected” or “already configured”, quit and reopen Codex. This also sets up the Codex CLI.'],
  [4,'Claude Code Desktop','Open your project in the <b>Code</b> tab of Claude Desktop. Open the project terminal, paste the command below and press Enter.','Reopen the same project and approve Mr Bugsy if prompted. This connects only this folder. Keep the generated <code>.mcp.json</code> out of Git because it contains local paths.'],
  [2,'Claude Code CLI','Open a terminal where the <code>claude</code> command works. Paste the command below and press Enter.','Once connected, start a new Claude Code session. Mr Bugsy is available across your projects.'],
  [3,'Codex + Claude Code CLI','To connect both apps, open a terminal where the <code>claude</code> command works. Paste the command below and press Enter.','Wait for both connections to finish, then restart Codex and Claude Code.']
]

const folder=`Mr Bugsy, is the project I have open ready for customers? Review my saved changes and tell me what to fix first.

Start with Mr Bugsy’s review_saas_product tool. If hidden, look for it under saas-audit-mcp or saas_audit_mcp. Use workflow "release", source_type "folder" and the full path of this project as the source.

Review the customer experience
• Product — Can someone get from signup to their first useful result? Compare the promises in the app with the steps a new user can actually take.
• Reliability — What happens if a job fails halfway or a request runs twice? Look for evidence of recovery and accurate status messages.
• Security and privacy — Which customer data and access rules have supporting tests or records? What still needs proof?

Follow up on the results
Run each tool marked “call next” with the same inputs. Check that the results refer to the same revision. List what ran and what was skipped. If a required result is missing or revisions disagree, mark the review incomplete and tell me how to resolve it. If the first call fails, stop here.

Then read the relevant files to cross-check the report. Trace one promised action from the screen to the code that saves the result. Compare the success message with what has actually finished. Label anything you find yourself separately from Mr Bugsy’s findings.

Give me a release recommendation in plain English. Rank issues by customer impact. For each, show expected vs. actual behavior, the file and line when available, the smallest fix and a retest with a clear pass condition. Keep unverified concerns separate. Missing evidence alone is not a defect.

Ask before running project code, using external services or making edits. After an approved fix, repeat the same review and compare the results.`

const github=`Mr Bugsy, review https://github.com/OWNER/REPO before I ship it. What could prevent a customer from getting the result this project promises?

Start with Mr Bugsy’s review_saas_product tool. If hidden, look for it under saas-audit-mcp or saas_audit_mcp. Use source_type "github" and the public repository URL as the source. Read only this repository. If the tool cannot retrieve it, stop, mark the review incomplete and tell me how to retry.

Compare the promises with the implementation
• Product — Follow the main workflow from the README to its screens and actions. Where could a new user get stuck?
• Reliability — Trace one important action through the UI, background work and final result. What happens on a timeout or retry?
• Security and privacy — Compare documented data handling and permissions with existing tests and policies.

If the product journey or recovery evidence is unclear, use review_product_engineering or review_fde for that gap with the same source. Keep conflicting results separate. Never combine different revisions into one verdict.

Show me what matters for release
Rank issues by customer impact. For each, compare expected and observed behavior, cite the file and line when available, suggest the smallest change and give a retest with a clear pass condition. Distinguish tests written from tests actually run.

List the tools, branch, commit and files covered when available. State what was skipped. Missing evidence alone is not a defect. Give one release recommendation limited to the revision reviewed.

Ask before installing dependencies, running code or editing files. Do not push changes. After an approved update, compare the two revisions and retest the affected workflow.`

const website=`Mr Bugsy, review https://example.com as a first-time visitor. Would I understand what this product does, trust it and know how to get started?

Start with Mr Bugsy’s review_saas_product tool. If hidden, look for it under saas-audit-mcp or saas_audit_mcp. Use source_type "website" and the homepage URL as the source. If the page cannot be loaded, stop, mark the review incomplete and tell me how to retry. Stay on public pages. Do not sign in, submit forms or make purchases.

Walk through the public experience
• Product — Who is the page for? Compare the headline, pricing, calls to action and onboarding instructions. Where does the next step become unclear?
• Reliability — Do the main links lead to the promised destination? If someone gets stuck, can they find a way to recover or contact support?
• Security and privacy — What do the public notices explain about data use, consent and deletion? Which claims need internal evidence?

If needed, use review_product_engineering for unclear journeys or review_fde for recovery evidence with the same URL. A visible link does not prove its destination works. If pages disagree, quote both and explain the difference.

Give me the most important improvement first. For each issue, include the exact page and wording, who it affects, a specific fix and how to check the result. Suggest replacement copy when the wording is the problem.

List the tools and pages actually reviewed. Keep assumptions separate. Mark signed-in behavior, backend processes and anything you couldn’t see as unknown. End with one recommendation for the public experience.`

const sources=[
  ['local-folder','Folder','Open your project in a new chat. Copy and send this prompt. <a href="#folder-report">See a sample report ↓</a>',folder,'full-review-prompt'],
  ['github-repo','GitHub','Replace <code>OWNER/REPO</code> with your public repository’s owner and name. For a private repo, open a local copy and choose Folder.',github,'github-review-prompt'],
  ['live-url','Live website','Replace <code>https://example.com</code> with your public homepage before sending.',website,'website-review-prompt']
]

export function quickStart(block){
 return `<section id="start"><h2>1. Get Node.js</h2>
<p>Already have Node.js 24? Skip to step 2. Otherwise, <a href="https://nodejs.org/">install Node.js 24</a> with the default settings.</p>
<h2>2. Connect your app</h2>
<label for="setup-app">Which app do you use?</label>
<select id="setup-app" aria-controls="setup-steps">${clients.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')}</select>
<div id="setup-steps" aria-live="polite">${clients.map(([id,label,before,after])=>`<div data-app="${id}"${id===1?'':' hidden'}><p>${before}</p>${block('npx -y '+installer+' '+id,label+' · Run once')}<p>${after}</p></div>`).join('')}</div>
</section>
<section id="sources"><h2 id="full-review">3. Ask for a full review</h2>
<div id="review-tabs" role="tablist" aria-label="Review source">${sources.map(([id,label],i)=>`<button type="button" role="tab" id="tab-${id}" aria-selected="${i===0}" aria-controls="${id}" tabindex="${i===0?0:-1}">${label}</button>`).join('')}</div>
${sources.map(([id,label,hint,prompt,codeId],i)=>`<article role="tabpanel" id="${id}" aria-labelledby="tab-${id}"${i?' hidden':''}><p>${hint}</p>${block(prompt,'Full review · '+label,codeId)}</article>`).join('')}
</section>
<script defer src="/quick-start.js"></script>`
}
