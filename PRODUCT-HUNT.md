# Mr Bugsy · Product Hunt launch kit

## Listing

**Name**

Mr Bugsy

**Tagline**

Pre-launch checks for vibe-coded apps

**Description**

You told your AI how your app should work. You probably didn’t tell it what happens when two customers book the last seat, a payment succeeds but an order fails, or someone requests their data be deleted.
Mr Bugsy acts as your product engineer, forward-deployed engineer (FDE) and software security reviewer inside Codex and Claude Code. It helps uncover issues you never thought about, flag gaps in compliance evidence and verify fixes before you ship.

Free, open source and runs locally.

| Field | Entry |
| --- | --- |
| Website | https://mr-bugsy.vercel.app/?utm_source=producthunt&utm_medium=referral&utm_campaign=launch |
| Launch tags | Developer Tools, Open Source, Artificial Intelligence |
| Pricing | Free |
| Role | I made this |
| Maker | Ishaan |
| Open source | Yes, MIT |
| Repository | https://github.com/ishaanv1709/Mr-Bugsy |
| Demo | https://mr-bugsy.vercel.app/demo/ |
| Docs | https://mr-bugsy.vercel.app/docs/ |
| Feature request | https://mr-bugsy.vercel.app/feature-request/ |
| Feedback | https://mr-bugsy.vercel.app/about/#feedback |
| Release | https://github.com/ishaanv1709/Mr-Bugsy/releases/tag/v1.0.1 |
| Installer | https://mr-bugsy.vercel.app/mr-bugsy-setup-1.0.1.tgz |
| MCP archive | https://mr-bugsy.vercel.app/saas-audit-mcp-1.0.1.tgz |
| Promo code | Leave blank |

## First maker comment

Hey Product Hunt 👋

Apparently, building a SaaS today requires you to be a product engineer, a forward-deployed engineer, a security reviewer, a designer, a marketer and somehow also a human who sleeps.

I’m Ishaan, and I built Mr Bugsy because I was getting pretty good at building apps and increasingly uncomfortable with shipping them.

AI made building ridiculously easy. But who’s checking what happens when…

• Two people book the last seat at the exact same time?
• A payment goes through, the order fails and the customer taps “Pay” again?
• Someone leaves a team but can still open a shared file?
• Your homepage promises team collaboration, but the first person to sign up can’t find “Invite”?
• A visitor rejects analytics cookies, but your tracking scripts load anyway?
• A customer asks you to delete their data under GDPR and you realize you have no record of what was deleted or what’s still sitting in backups?

And then there’s the entire list of things you didn’t even know you were supposed to check.

That’s where Mr Bugsy comes in.

It brings product engineering, reliability and security reviews directly into Codex and Claude Code. Ask it what you missed. It shows you what it found, the evidence behind it, a suggested fix and how to retest it. For compliance questions, it flags gaps in your evidence so you know what still needs a closer look.

One installation. 26 tools. Free and open source.

We’re still improving it every day, and I’d genuinely love to build this alongside the people who use it.

What’s one thing your first users caught that you wish someone had checked before launch?

Tell me here or request a feature 👇
https://mr-bugsy.vercel.app/feature-request/

## Gallery order and alt text

1. **What did your AI miss?** Mr Bugsy looks out across a pastel skyline with a magnifying glass.
2. **One prompt. Three reviews.** A release question branches into product engineering, forward-deployed engineering and security.
3. **She paid. Still locked out.** The Fieldlight sample checkout says the course is ready while Maya’s first lesson remains locked.
4. **Who can read that file?** A laptop shows a sample review distinguishing visible workspace controls from proof of private access.
5. **Same checkout. Three fixes.** Before and after the sample fixes, compare the receipt, course access and saved email preference.
6. **Install once. Ask in chat.** The installation command connects the MCP to Codex or Claude Code. Sources include a local folder, a public GitHub repository or a public website.

## Media

Use Logo.png for the square icon and the six numbered gallery PNGs in order. Preview.jpg is the contact sheet.

| Video | Role | English captions |
| --- | --- | --- |
| Mr-Bugsy-35s.mp4 | Main walkthrough | Mr-Bugsy-35s.srt |
| Mr-Bugsy-22s.mp4 | Short introduction | Mr-Bugsy-22s.srt |

Both cuts use animated mockups and synthetic narration. Use the longer cut first if the editor accepts only one video. The interactive demo is available at [mr-bugsy.vercel.app/demo](https://mr-bugsy.vercel.app/demo/).

## Demo walkthrough

1. Open https://mr-bugsy.vercel.app/demo/ and keep weekly tips unchecked.
2. Buy the simulated course and compare the receipt with the locked lesson and the saved preference.
3. Choose “Apply sample fixes & replay.” The same order now grants access after retry. Confirm weekly tips are off and open lesson one.
4. Download the demo report. Three mismatches became zero on this example.

## Notes for launch-day answers

- **What changed in 1.0.1?** Mr Bugsy maps application flows, proposes examples and can replay isolated controls and selected functions with permission. Save approved expectations and compare the next revision. Setup, docs and the MCP prompt library share the same folder prompt.
- **How do I install it?** Run `npx -y https://mr-bugsy.vercel.app/mr-bugsy-setup-1.0.1.tgz` once. Choose your app, reopen it and use the complete prompt in the docs.
- **Will my app be uploaded?** The MCP runs locally. Agent providers may process returned evidence. A public GitHub or website review requires network access.
- **Does it fix everything?** It suggests fixes and can apply supported configuration changes with approval. Use your coding agent for broader edits, then ask for a retest.
- **Does a clean review certify my app?** No. Results depend on the source and checks that actually ran. Production behavior, legal requirements and unverified access rules may still need human review.
- **How do I try it?** Start with the interactive demo or follow the quick start with Node.js 24. Use the full review prompt from the docs for a project. The gallery and film use shorter illustrative prompts.

[Product Hunt submission guide](https://help.producthunt.com/en/articles/17834537-4-build-your-product-page)
