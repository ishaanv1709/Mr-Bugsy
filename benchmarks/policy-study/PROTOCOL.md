# Metered policy recovery

Second independent, offline first-submission study. This tests configuration repair when calls to an approved evaluator are scarce. No pooling with earlier trials. Freeze before seeing private cases. No retuning or retries after scoring.

One fresh coding agent per arm on the same three catalogs. Five minutes per agent across all three, at most 1,000 distinct approved evaluations per domain across the session (repeat accesses cached). Agents may freely simulate against their own proposed rules. Same model, TASK.md, starter files and oracle access. Tools must be used on the task. No shared solutions. Enforce deadlines by last modification time per file, use starter if late, missing or invalid. Infrastructure failures only may be restarted before results with a fresh agent. Access separation by instruction. One observation per workflow.

- Plain Node with built-ins and custom scripts.
- Node plus fast-check 4.3.0.
- Node plus Vitest 4.0.18.
- Node plus Mr Bugsy policy recovery.

Primary outcome is total exact scenarios on the independent hidden judge. All labels and order must match. Report per-domain wins, losses and ties, and regressions relative to the starter. Require a strict total win against each of the other workflows with no more regressions than any other to declare success. Report the earlier trial even if every agent ties. No claim of general superiority or user outcomes.
