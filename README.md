<p align="center"><img src="assets/banner.png" alt="Mr Bugsy. Review your SaaS before you ship." width="100%"></p>

**Mr Bugsy** is a free, open-source MCP server for Codex and Claude Code. It runs locally and reviews your app for product, reliability and security issues before you ship.

What if checkout succeeds but the customer still can’t access what they bought? [Try the interactive demo](https://mr-bugsy.vercel.app/demo/).

## Install once

With Node.js 24 and npm installed, run this in your project folder.

```sh
npx -y https://mr-bugsy.vercel.app/mr-bugsy-setup-0.29.0.tgz
```

Choose Codex, Claude Code or both. Reopen your app and start a new chat in your project.

## Ask for a review

> Mr Bugsy, review this project before launch. Show me the biggest customer problem first, the evidence, the smallest fix and how to retest it. Tell me what you couldn’t verify. Ask before running code or making changes.

You can also review a [public GitHub repo or live website](https://mr-bugsy.vercel.app/docs/#sources).

[Full review prompt](https://mr-bugsy.vercel.app/docs/#full-review) · [Docs](https://mr-bugsy.vercel.app/docs/) · [Technical reference](docs/reference.md) · [Report an issue](https://mr-bugsy.vercel.app/about/#feedback) · [MIT license](LICENSE)
