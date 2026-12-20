#!/usr/bin/env node
process.argv.push('--approved-local-fixture');
await import('../replay/replay.mjs');
