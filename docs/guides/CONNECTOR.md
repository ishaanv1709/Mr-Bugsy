# Mr Bugsy over Streamable HTTP

Use https://saas-audit-mcp-demo.vercel.app/api/mcp in a remote MCP client. See [the app instructions](https://saas-audit-mcp-demo.vercel.app/docs/#connector).

The public endpoint accepts non-sensitive text and policy settings. It does not run user code, read folders, fetch arbitrary URLs or edit files. The four tools are replay_course_demo, replay_ticket_demo, review_product_copy and simulate_recovery. The ticket replay runs the same booking functions as the site. Its browser evidence is recorded separately.

## Course demo

Run `node scripts/course-review.mjs original repaired` with BUGSY_PACKAGE set as below for the folder-only FDE and product reviews. Run `node scripts/course-proof.mjs before after` to check the hosted mock pages with supplied acceptance criteria. The folder reviews did not identify the three seeded issues. Regenerate the connector after updating the traces.

## Reproduce

Install the repository lockfile with npm ci on Node 24. Set BUGSY_PACKAGE to the installed saas-audit-mcp 0.24.0 package directory. With Playwright Chromium installed, run:

    node scripts/ticket-proof.mjs before after

This uses the MCP client to launch the full stdio server against the public fictional demo only. The original journey must confirm the observed result before the desired value times out. The repaired version must show the desired result. Assertions and prepared fixes were supplied by the developer.

## Build and verify

    node scripts/build-connector.mjs public-demo
    node scripts/verify-connector.mjs public-demo/api/mcp.js

Build from the repository root before deploying the website folder. The build includes the demo functions, both browser traces, product and recovery models, and MCP SDK. Regenerate the API bundle every time these change. The optional output argument is the website staging directory. For a live check run:

    node scripts/verify-connector.mjs https://saas-audit-mcp-demo.vercel.app/api/mcp
