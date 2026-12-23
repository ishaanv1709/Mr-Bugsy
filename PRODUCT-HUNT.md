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
| Feedback | https://mr-bugsy.vercel.app/about/#feedback |
| Release | https://github.com/ishaanv1709/Mr-Bugsy/releases/tag/v0.29.0 |
| Installer | https://mr-bugsy.vercel.app/mr-bugsy-setup-0.29.0.tgz |
| MCP archive | https://mr-bugsy.vercel.app/saas-audit-mcp-0.29.0.tgz |
| Promo code | Leave blank |

## First maker comment

Hey Product Hunt 👋 I’m Ishaan, the maker of Mr Bugsy.

I kept running into the same thing. I could build an app pretty quickly, and it worked every time I tried it. Then I’d hand it to someone else and realize how much I’d taken for granted.

I knew where to click. I knew when to wait and when to retry. They didn’t.

I built Mr Bugsy so I could ask my coding agent one question before shipping. What am I missing that a customer will notice?

One detail I care about is what happens after the fix. If a failing test disappears, the next run can look perfect. Mr Bugsy can compare the cases in your saved test reports and tell you when one is missing. That’s a lot more useful to me than another green checkmark.

If you have a minute, try the demo. Buy the sample course, leave weekly emails unchecked, and see if you can start lesson one. Then apply the sample fixes and try again. No signup or real payment needed.

I’d love to hear this from other builders. What’s one thing your first users caught that you never thought to test?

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

- **What changed in 0.29.0?** The local review traces missing translations into customer journeys and flags changed screenshot comparisons in Playwright reports. Browser reviews compare desktop and mobile layouts. Reliability checks distinguish one-off memory spikes from sustained growth when measurements are available.
- **How do I install it?** Run `npx -y https://mr-bugsy.vercel.app/mr-bugsy-setup-0.29.0.tgz` once. Choose your app, reopen it and use the complete prompt in the docs.
- **Will my app be uploaded?** The MCP runs locally. Agent providers may process returned evidence. A public GitHub or website review requires network access.
- **Does it fix everything?** It suggests fixes and can apply supported configuration changes with approval. Use your coding agent for broader edits, then ask for a retest.
- **Does a clean review certify my app?** No. Results depend on the source and checks that actually ran. Production behavior, legal requirements and unverified access rules may still need human review.
- **How do I try it?** Start with the interactive demo or follow the quick start with Node.js 24. Use the full review prompt from the docs for a project. The gallery and film use shorter illustrative prompts.

[Product Hunt submission guide](https://help.producthunt.com/en/articles/17834537-4-build-your-product-page)
