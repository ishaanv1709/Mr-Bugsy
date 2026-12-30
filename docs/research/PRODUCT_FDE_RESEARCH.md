# Product and FDE research notes

These public discussions informed review questions, not claims about any audited product. Reddit posts are anecdotes with selection bias. X search returned no usable results during this pass, so no X claims are included.

## Product patterns

- A founder discussion describes the blank first screen after signup as a common point of confusion; the MCP now asks whether a new account has a useful first action or example. [Reddit onboarding discussion](https://www.reddit.com/r/SaaS/comments/1t4mszu/i_mapped_where_b2b_saas_products_lose_users_and/)
- Other founders recommend defining one first-value event and tracing the exact step where people stop. The MCP now returns an activation plan, while marking completion rates unobserved. [Reddit drop-off discussion](https://www.reddit.com/r/SaaS/comments/1u9f7gh/how_you_guys_assess_drop_off/)
- Users describe setup that cannot be resumed, unclear plan limits, and broken pricing paths as friction. The MCP now checks for progress recovery, plan terms, cancellation/export signals, and sampled entry-route status. [Reddit signup discussion](https://www.reddit.com/r/SaaS/comments/1xlv6xw/what_makes_you_abandon_a_saas_signup_or_free/)
- A low-conversion discussion illustrates why the review should ask whether people reached a meaningful result before suggesting copy or price changes. The MCP reports this as an opportunity to verify, not a measured conversion defect. [Reddit conversion discussion](https://www.reddit.com/r/SaaS/comments/1wc23vq/i_am_facing_conversion_problem_on_my_saas/)

## FDE and operations patterns

- Founders describe business flows failing while the homepage remains up. The MCP now checks for synthetic signup/checkout monitoring and alerts. [Reddit founder operations discussion](https://www.reddit.com/r/SaaS/comments/1ajdtoc/its_so_painful_to_be_a_saas_founder/)
- Integration failures can be silent: webhooks stop arriving or a tenant token expires without a global outage. The MCP now checks for integration-lag signals and per-tenant diagnostics. [Reddit API monitoring discussion](https://www.reddit.com/r/SaaS/comments/1xm35c3/technical_founders_what_do_you_actually_use_to/)
- A deployment discussion emphasizes backward-compatible migrations and actual backup restore tests. The MCP now checks for expand/contract rollout evidence and restore drills. [Reddit deployment discussion](https://www.reddit.com/r/devops/comments/1yn1jgh/best_practices_for_deployment/)
- An operations discussion highlights alert routing to a real owner rather than logs alone. The FDE review already checks incident ownership; its new controls add post-deploy smoke and critical journey checks. [Reddit monitoring discussion](https://www.reddit.com/r/SaaS/comments/1ym4bks/mondays_outages_got_me_thinking_if_your_small/)

The review remains read-only. A source signal is not proof of a working control, and a missing signal is not proof of a defect.
