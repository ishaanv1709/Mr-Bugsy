<p align="center">
  <img src="public-demo/brand.webp" width="128" alt="">
</p>
<h1 align="center">Mr Bugsy</h1>
<p align="center"><strong>Pre-launch checks for vibe-coded apps</strong></p>
<p align="center">
  <a href="https://www.producthunt.com/products/mr-bugsy"><img src="assets/product-hunt.svg" width="268" height="54" alt="View Mr Bugsy on Product Hunt"></a>
</p>
<p align="center">
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="https://mr-bugsy.vercel.app/demo/">Demo</a> &nbsp;·&nbsp;
  <a href="https://mr-bugsy.vercel.app/docs/">Docs</a> &nbsp;·&nbsp;
  <a href="https://mr-bugsy.vercel.app/">Website</a>
</p>

You tested checkout. The payment went through. **Did the customer get what they paid for?**

Mr Bugsy brings product, reliability and security reviews into **Codex and Claude Code**. It shows you what could go wrong for customers, what to fix first and how to verify the change.

It’s a free, open-source MCP server that runs locally. Start with a project folder, a public GitHub repo or a live website.

## What happens in a review

Mr Bugsy maps screens, handlers and background work, then suggests a customer journey worth testing. For example, if a price becomes an integer number of cents, what should happen to 1.005? The result matters only if that precision is allowed.

With approval, run isolated controls in Chromium or supported functions in offline Docker containers. Keep the expectations you approve in `bugsy.behavior.json` and check them after the next change. The report separates code references, proposed tests and executed examples.

## Quick start

Install [Node.js 24](https://nodejs.org/) with npm, then run this once in your project folder.

```sh
npx -y https://mr-bugsy.vercel.app/mr-bugsy-setup-1.0.1.tgz
```

Upgrading? Run the new command once and choose the same app. For an app-specific command, use the [setup guide](https://mr-bugsy.vercel.app/docs/#start).

<details>
<summary>Already downloaded the setup archive?</summary>

Open a terminal in the folder containing [the installer](https://mr-bugsy.vercel.app/mr-bugsy-setup-1.0.1.tgz). On Windows, macOS or Linux, run

```sh
npx -y --package="./mr-bugsy-setup-1.0.1.tgz" mr-bugsy-setup
```

Keep the quotes for paths with spaces. For Claude project setup, run from the project and replace the quoted path with the full installer path. npm needs internet access for dependencies. A bare archive path can open a file viewer on Windows. Wait for “setup complete” before reopening your app.

</details>

Choose **Codex**, **Claude Code** or **both**. Once setup confirms the connection, reopen your app and paste this into the conversation where you worked on the project.

> Mr Bugsy, review the latest project we worked on in this chat. Use its saved files to identify the project folder, even if a parent folder is open. Show the path first. Show me the biggest customer problem first, the evidence, the smallest fix and how to retest it. Tell me what you couldn’t verify. Ask before running project code, using external services or making changes.

[Full review prompt](https://mr-bugsy.vercel.app/docs/#full-review) · [Review a GitHub repo](https://mr-bugsy.vercel.app/docs/#github-repo) · [Review a live site](https://mr-bugsy.vercel.app/docs/#live-url)

<details>
<summary>Using Claude Code on desktop without the CLI?</summary>

Choose **4** during setup. This creates a project-specific `.mcp.json` with paths for your machine. Keep it out of version control. Reopen the project and approve the server if prompted.

</details>

## What can Mr Bugsy check?

### <img src="public-demo/map.svg" width="26" alt=""> &nbsp; Product Engineering

**You built for solo users and teams. Can a team actually get started?** Mr Bugsy compares your pitch with the paths a new user can take. It can flag a missing invite step, an empty screen with no next action or a signup link that leads nowhere.

### <img src="public-demo/terminal.svg" width="26" alt=""> &nbsp; Forward-Deployed Engineering (FDE)

**A background job stops halfway. What happens when it runs again?** Trace the work that was saved, model a retry and check whether the customer could get two confirmations or none at all.

### <img src="public-demo/lock.svg" width="26" alt=""> &nbsp; Security and privacy

**Can you show that one customer’s records stay private?** Mr Bugsy brings together evidence from existing access checks and flags privacy promises you still need to verify. It can help you prepare for a compliance review, but it can’t certify compliance.

## See a review in action

In [the Fieldlight demo](https://mr-bugsy.vercel.app/demo/), leave weekly tips unchecked and buy the $49 course. The simulated payment succeeds, but enrollment times out. Choose **Apply sample fixes & replay** to see what changes.

| What the learner sees | Before | After the fix |
| --- | --- | --- |
| Receipt while enrollment is pending | “Course ready” | “Preparing your course” |
| First lesson after recovery | Still locked | Unlocked on retry |
| Weekly tips left unchecked | On | Off |

The fix saves the enrollment request, waits for confirmed access before promising the course is ready, and respects the checkbox. You can inspect the [original browser run](public-demo/fieldlight/trace-before.json) and [retest](public-demo/fieldlight/trace-after.json).

## Keep going in the same chat

- **Two fixes pass the tests.** “Both pricing rules match my examples. Find a quantity where they charge different amounts.”
- **A change is ready.** “Compare this revision with the previous one. Show me the first customer outcome that changed.”
- **Time to ship?** “Retest the issue we just fixed. What’s resolved, what’s still open, and would you ship?”

[Browse prompts for all 26 tools](https://mr-bugsy.vercel.app/docs/#prompts) · [Technical reference](docs/reference.md) · [Guides and reports](docs/README.md)

<details>
<summary>What stays local, and what can Mr Bugsy change?</summary>

The MCP server runs on your machine. Your coding agent’s own data settings still apply. Reviewing a public repo or website requires network access. A website alone can’t establish what happens inside a private backend.

A folder review starts by reading files. You can approve supported configuration fixes and ask your agent to make other edits. Afterward, rerun the same review to compare the evidence. A skipped check stays unverified.

</details>

---

<p align="center">
  <a href="https://mr-bugsy.vercel.app/about/#feedback">Report an issue</a> &nbsp;·&nbsp;
  <a href="SECURITY.md">Security policy</a> &nbsp;·&nbsp;
  <a href="LICENSE">MIT license</a>
  <br><br>
  Made with ❤️ in India
</p>
