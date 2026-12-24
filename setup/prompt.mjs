export const folder=`Mr Bugsy, is the project I have open ready for customers? Review my saved changes and tell me what to fix first.

Start with Mr Bugsy’s review_saas_product tool. If hidden, look for it under saas-audit-mcp or saas_audit_mcp. Use workflow "release", source_type "folder" and the full path of this project as the source.

Review the customer experience
• Product
  Can someone get from signup to their first useful result? Compare the promises in the app with the steps a new user can actually take.
• Reliability
  What happens if a job fails halfway or a request runs twice? Look for evidence of recovery and accurate status messages.
• Security and privacy
  Which customer data and access rules have supporting tests or records? What still needs proof?

Follow up on the results
Run each tool marked “call next” with the same inputs. Check that the results refer to the same revision. List what ran and what was skipped. If a required result is missing or revisions disagree, mark the review incomplete and tell me how to resolve it. If the first call fails, stop here.

Then read the relevant files to cross-check the report. Trace one promised action from the screen to the code that saves the result. Compare the success message with what has actually finished. Label anything you find yourself separately from Mr Bugsy’s findings.

Give me a release recommendation in plain English. Rank issues by customer impact. For each, show expected vs. actual behavior, the file and line when available, the smallest fix and a retest with a clear pass condition. Keep unverified concerns separate. Missing evidence alone is not a defect.

Ask before running project code, using external services or making edits. After an approved fix, repeat the same review and compare the results.`
