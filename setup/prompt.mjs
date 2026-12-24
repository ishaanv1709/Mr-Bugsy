export const folder=`Mr Bugsy, is the project we were just working on ready for customers? Review my saved changes and tell me what to fix first.

Identify the project first. Use the project I named, otherwise use the latest project we built or discussed in this chat. Check the last relevant files edited or inspected and the project directory used for them. Ignore the chat title, unrelated downloads and file timestamps. The workspace may be a drive or a different project containing this one. If one project is clear, use it without asking for a path. If several are plausible, ask me to choose by name before reviewing.

Start with Mr Bugsy’s review_saas_product tool. If hidden, look for it under saas-audit-mcp or saas_audit_mcp. Use workflow "release", source_type "folder" and the exact project folder as source. Include active_file with a saved source file from that work when available. Never scan the entire drive. Start the report with the project name and path returned by the tool. Stop if the target is wrong.

Review the customer experience
• Product
  Can someone get from signup to their first useful result? Compare the promises in the app with the steps a new user can actually take.
• Reliability
  What happens if a job fails halfway or a request runs twice? Look for evidence of recovery and accurate status messages.
• Security and privacy
  Which customer data and access rules have supporting tests or records? What still needs proof?

Follow up on the results
Use plan.calls as your checklist. Call each tool marked “call next” once with the supplied arguments. Check that the results refer to the same revision. Never repeat a completed stage. Explain which optional suggestions would add evidence and what permission they need. List what ran and what was skipped. If a required result is missing or revisions disagree, mark the review incomplete and tell me how to resolve it. If the first call fails, stop here.

Use behavior.map and agentReview to pick a customer journey. Challenge one assumption with a new example. Report the expected and observed result separately. Show me what you would run before asking permission. For an approved offline browser check use behavior_run with approved true and the exact revision. Running listed functions in Docker needs separate permission for functions true. Never approve your own examples. Offer to save only expectations I confirm in bugsy.behavior.json.

Then read the relevant files to cross-check the report. Trace one promised action from the screen to the code that saves the result. Compare the success message with what has actually finished. Label anything you find yourself separately from Mr Bugsy’s findings.

Give me a release recommendation in plain English. Group repeated patterns across findings and additionalFindings. Show a representative example and list the affected locations. Separate direct source observations from behavior that still needs a test. Rank issues by customer impact. For each, show expected vs. actual behavior, the file and line when available, the smallest fix and a retest with a clear pass condition. Keep unverified concerns separate. Missing evidence alone is not a defect.

Ask before running project code, using external services or making edits. After an approved fix, review once using the last review_baseline for this project. Show new, returning, unchanged and no longer observed issues. If the result is unchanged, stop and suggest a different test. Never repeat a fix or start another review automatically.`
