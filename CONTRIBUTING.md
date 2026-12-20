# Contributing

Use Node 20 or later. Run npm ci, npm test, npm run doctor and npm run benchmark:independent. Browser fixtures need Edge or Chrome. Record skips separately.

For a review rule, submit one synthetic positive, one plausible negative and the precise evidence the user should see. Keep original benchmark labels intact. Use a new corpus for blind evaluations and publish results before tuning. Include Windows and Unix paths where relevant.

For a bug, include the release, OS, Node version, exact tool and redacted synthetic input, expected outcome, actual outcome and a minimal test. Never include private data. See SECURITY.md for sensitive issues.
