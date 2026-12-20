# Five-minute first-use trial

Try Mr Bugsy on a local project you own. We want to know whether you find one useful, verifiable issue or improvement in five minutes, including setup time. A stalled install, confusing suggestion or clean review is useful feedback too.

## Start the clock

Use an existing Codex or Claude Code installation and Node 20+ with npm. Choose a folder you can review in your coding agent. Its provider may process returned source evidence. Leave out production data and secrets. If you have used Mr Bugsy before, please report the experience as a repeat visit.

Start a timer before running **one** of these commands. This registers the server in your client. On first use, npm downloads the public archive and dependencies.

### Codex

```sh
codex mcp add saas-audit-mcp -- npx -y --package=https://saas-audit-mcp-demo.vercel.app/saas-audit-mcp-0.8.0.tgz saas-audit-mcp
```

### Claude Code

```sh
claude mcp add --scope user --transport stdio saas-audit-mcp -- npx -y --package=https://saas-audit-mcp-demo.vercel.app/saas-audit-mcp-0.8.0.tgz saas-audit-mcp
```

Start a new session with the project folder open. If the server does not appear, restart your client. Record any help you need. If Windows asks what to use to open a script, cancel the prompt and report the setup failure.

## Review your own project

Replace the bracketed text and send this to your coding agent.

> Use Mr Bugsy's review_saas_product on this local folder only. My product helps [audiences] do [first meaningful task]. Customers own [record type]. One business rule is [rule]. Give me one actionable recommendation, the exact source evidence, what is uncertain and a local acceptance test. If nothing is supported, say so. Do not edit files, execute project code, look up dependencies, use a website or contact staging.

Record the elapsed time when the first review returns. Check the cited line yourself. Does the advice apply to the current implementation? Record the time when you first confirm something useful. If five minutes pass, record what you achieved by then, even if you keep going. An unsupported lead does not count as a useful result.

## Share a redacted result

[Report a first attempt or setup problem](https://github.com/ishaanv1709/saas-audit-mcp/issues/new?template=trial.yml). GitHub issues are public and associated with your account. The aggregate study is optional. Never upload source, findings containing sensitive details, paths, logs, screenshots, tokens or customer data.

If you later implement a recommendation, rerun the same review and separately verify the original behavior. You can update your original issue with a non-sensitive outcome. Please distinguish a disappearing source signal from a passing behavior test.

## Try a sample instead

For the [offline invoice demo](https://saas-audit-mcp-demo.vercel.app/demo/), use a local Chrome, Edge or Playwright Chromium installation and ask the agent to call `prove_fixture_improvement` with `approved_local_fixture` set to true. Report this as a sample run. No project of your own is needed for the sample.

## Remove the registration

Run only the command corresponding to your client if you created a new registration during this trial.

```sh
codex mcp remove saas-audit-mcp
claude mcp remove --scope user saas-audit-mcp
```

## How we count results

Count one consenting first attempt per independent founder reviewing their own project. Include failed installs in the denominator. Keep automated checks, repeated attempts, sample runs, assisted sessions and team estimates separate. The initial target is four of five founders confirming a useful result without help within five minutes. Track corrections, accepted recommendations, implemented changes and repeat use separately. A small volunteer sample cannot estimate overall detection accuracy.

The [trial intake workflow](https://github.com/ishaanv1709/saas-audit-mcp/actions/workflows/trials.yml) refreshes a count of consenting self-reports when issues change. It counts the earliest eligible submission per GitHub account. The repository owner, sample runs, automated evaluations and repeat visits are excluded. A person must still review the evidence before drawing conclusions.
