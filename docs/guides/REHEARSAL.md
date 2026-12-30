# Release rehearsal

[Open the browser demo](https://saas-audit-mcp-demo.vercel.app/demo/#rehearse). Pick a fault, step through recovery, run the disposable invoice comparison and decide a missing example. Download the evidence as JSON. The text and recovery behavior are synthetic. No staging site, payment provider or mailbox is contacted.

Ask your coding agent to **review this project for launch, rehearse recovery, show the first mismatch and build an activation plan for each audience. After edits, repeat the review with the prior snapshot. Ask before running staging journeys.**

## One review

Call review_saas_product with source_type, source, audiences and a product description. Set rehearse to true to include the eight synthetic recovery comparisons. CLI users can run:

    mr-bugsy-review --demo --rehearse
    mr-bugsy-review . --brief "Invite team members and send invoices" --audiences freelancers,agencies --rehearse
    mr-bugsy-review . --previous ./bugsy-release-XXXXXX/report.json

Use the same brief and audiences on repeat reviews. For the MCP, pass founder.snapshot into previous_snapshot. The surface index hashes supported files, reuses unchanged entries and lists new obligations in changed files. The rest of the review still runs. Signals disappearing from the sample do not verify fixes. Compare activation changes under founder.evidencePlan.followUp. Actions include a proposed change, an acceptance outcome and an ID. A coding agent can use them to propose edits and request approval. The review never edits an application.

Each audience gets four steps covering a benefit, action, destination and first meaningful outcome. Supply goals with an audience and goal to specify an outcome. Route and permission signals are hints. A missing route can be an external rewrite or an incomplete sample. Validate eligibility and empty states using separate test users.

## Supply evidence and compare alternatives

These optional fields can accompany review_saas_product. Use synthetic labels and existing test outcomes. Do not include credentials or real customer information.

    {
      "ownership":{"aOwn":true,"bOwn":true,"aOther":false,"bOther":null},
      "receipts":[{"id":"delivery-01","visible":"completed","provider":"pending","effects":2}],
      "role_policies":{
        "roles":["viewer","owner"],"resources":["invoice"],"actions":["read","export"],
        "policies":[
          {"name":"A","allow":["owner/invoice/read"]},
          {"name":"B","allow":["owner/invoice/read","viewer/invoice/export"]}
        ],
        "approved":[{"key":"owner/invoice/read","allowed":true}]
      }
    }

Each ownership boolean means the marker was visible. Use null for an unobserved cross-customer outcome. Without both successful own-record checks the comparison returns UNKNOWN. These values remain user-supplied evidence. For an offline comparison with two rendered evidence screenshots call prove_fixture_improvement with approved_local_fixture and ownership both true. Only the bundled in-memory invoice implementations are exercised. No staging provisioning, live cross-account checks or write claims are included in this proof.

The role comparison enumerates a declared default-deny matrix. It retains candidates consistent with approved examples and asks the question with the smallest worst-case remaining group. For product or reliability, use choices instead of role_policies:

    {"choices":{"cases":[{"id":"pending","question":"What should the customer see while the receipt is delayed?"}],"candidates":[{"name":"first","results":{"pending":"Sent"}},{"name":"second","results":{"pending":"Pending"}}],"answers":{}}}

Repeat with the approved answer. Unknown results stay unknown. The tool compares supplied candidate outcomes, without executing arbitrary implementations.

## Recovery and browser replay

Use simulate_recovery with a policy to test your declared checkpoint, retry, deduplication, receipt and stale-event handling against a reference policy. Every modeled operation receives a double submit, a retry after an effect with a lost receipt, and two independent operations. The visible states describe the model. Import receipt observations to check what your own application reported.

Use review_audience_journey on an explicitly authorized disposable staging environment. Provide url, authorized true, audience, goal, steps, optional capture_screenshot and optional also containing up to four more audience/goal/steps groups. Each journey opens an isolated browser. All use the same approved origin. Include a goal assertion. Pass the returned snapshot to previous_journeys with the same steps after an approved edit. This repeats interactions, including any form submissions. Confirm all operations are safe to repeat. The batch returns only changed or new journeys, missing IDs and the next snapshot. A stop is a reproduction lead, not evidence of abandonment. Names come from browser accessibility snapshots when available. Screenshots mask input controls, but visible text may still contain sensitive information. Use disposable data.

## Approval boundary

Append --freeze to the MCP server command to request per-call human approval for every Mr Bugsy tool. This includes reads. Clients must support form elicitation through the SDK request context and present the approval to a human. Unsupported clients, missing decisions and expired approvals fail closed. Use a trusted client that displays the actual arguments. A client can misrepresent a human response. Never rely on this as the only authorization layer.

For your own trusted Node host, import gateTools from saas-audit-mcp/src/approval.js. Wrap a registry of single-payload functions and supply a trusted asynchronous human approval callback. Return the unchanged request on approval and null otherwise. Only expose the wrapped call path. Each approval covers one tool, one payload, one context and one expiring request ID. audit() omits arguments. Static discovery samples tool registrations and suggests scope. It cannot intercept another MCP server or tools invoked outside the wrapper.
