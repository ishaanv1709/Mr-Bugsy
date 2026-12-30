# Seven prelaunch reviews mapped to Mr Bugsy

Use this alongside the [60-control guide](../../LAUNCH-CONTROLS.md) and [sample report](../../examples/launch-report.json). For each ID the guide gives a suggested change, an acceptance check, the failure count to collect and the related evidence signals. The report shows actual sample locations, caller outcomes and missing evidence separately.

**Scope.** This is a topic map of public captions and speech. Automated transcription may mishear words. The fifth recording continued beyond the two-minute web transcript, so its remaining audio was transcribed separately. The sixth uses music, with the substantive checklist in its written caption. Screen-only details and gated prompts, PDFs and advertised audit packs were not independently verified. No legal or penalty claims are adopted. No attacks or live load tests were performed.

## 1. [Prelaunch security questions](https://www.instagram.com/reel/DgKnbO4yduO/)

| Concern | Control IDs |
| --- | --- |
| Admin access and default signup role | admin-access, input-schema |
| Object ownership | record-ownership |
| Browser credentials | client-secrets |
| Trusted prices and valid quantities | price-integrity, order-quantity |
| Payment confirmation and fulfillment | payment-confirmation, order-idempotency |
| Coupon limits | coupon-budget |
| One-time code and second-factor lifecycle | one-time-codes, account-recovery |
| AI instructions and privileges | model-authority, mcp-permissions |
| Display safety and uploaded content | display-encoding, file-safety |
| Credentials committed to a repository | repository-hygiene, signing-key |
| Database query parameters | query-binding |
| Token verification | token-lifetime, signing-key |
| Request limits | traffic-budget, login-limits |
| Row access policies | row-policies |
| Password reset grants | reset-lifecycle |

## 2. [Engineering fundamentals](https://www.instagram.com/reel/DfOzouQMDPU/)

| Concern | Control IDs |
| --- | --- |
| Authentication, authorization and limits | password-storage, session-renewal, record-ownership, traffic-budget |
| API integrations and client state | integration-timeouts, state-recovery |
| Redis or other caches and database indexes | cache-isolation, database-capacity |
| Load balancing, scaling and hosting | capacity-model, hosting-limits, deploy-recovery |
| System design, containers and services | service-boundaries, build-pipeline, deploy-recovery |
| Release tests and monitoring | build-pipeline, monitoring, audit-trail |
| Queues, background processing and WebSockets | worker-recovery, live-channels |
| AI agents, MCP, vector retrieval and model tuning | model-authority, mcp-permissions, retrieval-isolation, training-data |

Infrastructure and model behavior require evidence from the actual environment. The checks address engineering outcomes without requiring particular products or architectures.

## 3. [Privacy and marketing](https://www.instagram.com/reel/DgKmUPTTV4p/)

| Concern | Control IDs |
| --- | --- |
| Age-related policy and guardian flow | age-and-consent |
| Third-party fonts | font-privacy |
| Recording, masking and withdrawal | replay-privacy |
| Marketing preferences | marketing-opt-out |

Obtain jurisdiction-specific policy guidance before setting acceptance criteria. A passing example cannot certify compliance.

## 4. [Client secrets and data boundaries](https://www.instagram.com/reel/DfCgk_OM1cI/)

| Concern | Control IDs |
| --- | --- |
| Paid service keys in frontend builds | client-secrets, spend-guard |
| Database access policies | row-policies, database-role |
| Per-order authorization | record-ownership |

Distinguish a public client identifier from a privileged credential. Authentication alone cannot establish the permissions on a given record.

## 5. [AI project lifecycle](https://www.instagram.com/reel/DfuHwbZyZPw/)

| Concern | Control IDs |
| --- | --- |
| Secrets in prompts, browser code, repositories and build history | client-secrets, repository-hygiene, database-secret |
| Quotas, alerts and credential retirement | spend-guard, signing-key |
| Imported repositories, plugins, templates and instructions | untrusted-templates, mcp-permissions, change-approval |
| Battery, polling and repeated work | idle-polling, traffic-budget |
| Duplicate implementations and stale deployments | retired-builds, deploy-recovery |
| Exposed tables, admin boundaries and limits | row-policies, record-ownership, admin-access, login-limits |

## 6. [Twenty backend controls](https://www.instagram.com/reel/DhFvSKgz6oy/)

| Caption order | Control IDs in order |
| --- | --- |
| 1–5 | password-storage, login-limits, signing-key, token-lifetime, record-ownership |
| 6–10 | input-schema, query-binding, body-budget, origin-policy, response-fields |
| 11–15 | database-secret, database-role, data-protection, session-renewal, refresh-lifecycle |
| 16–20 | production-debug, error-boundary, browser-headers, dependency-health, audit-trail |

## 7. [Scaling before launch](https://www.instagram.com/reel/DeUKA1puHlu/)

| Concern | Control IDs |
| --- | --- |
| Index and query budget | database-capacity |
| Cache strategy and invalidation | cache-isolation |
| Synthetic capacity and saturation checks | capacity-model, traffic-budget |
| Hosting constraints and rollout | hosting-limits, deploy-recovery |

Use fake clocks, synthetic data and isolated test doubles. No traffic is generated by the measurement comparison. Real capacity and headroom remain unknown until independently measured.

## What qualifies as fixed?

An existing source signal points to related code. A missing signal proves nothing. A reported failure stays visible. A matching recheck after an earlier mismatch is labeled corrected in the supplied retest. It does not verify that the MCP changed the application. Confirm the approved diff, identify the deployed revision and repeat the same case before closing it. For website-only reviews request a permitted checkout when implementation evidence matters.
