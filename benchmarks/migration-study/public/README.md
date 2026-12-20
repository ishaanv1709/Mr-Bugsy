# Processor migration

Repair the three refactored JavaScript modules to match the trusted implementation for every valid input. There are no intended behavior changes. Use the provided behavioral oracle to resolve exact rules, including historical edge cases. Seeds are representative examples, not a specification. Preserve the new internal structures and synchronous named export run(input). Return JSON with the same keys, values and array order. Object key order is immaterial. Keep each module self-contained and deterministic. Do not mutate inputs, call the oracle at runtime, hardcode cases, or copy the old implementation. Change only the three .mjs modules.

All numbers are integers. Monetary quantities are in cents. A basis point is 1/10000. IDs are 1–12 lowercase ASCII letters or digits starting with a letter, unique within each entity type. References point to existing IDs. Each events array contains 0–100 entries in nondecreasing day order. Process ties in input order. Seeds show the exact JSON shapes and required fields. All days start at 1.

## subscriptions

Calculate a monthly invoice for days (28–31). Initial plan and each change use basic or pro with 1–100 seats. A change takes effect at the start of its day. At most one change per day, before any use entries that day. Each use adds 1–100000 units. Events fall within the month. Compute segment base charges and usage overage, then apply the coupon (percent 0–100, limit 0–1000000), taxBps (0–3000) and prepaid credit (0–10000000). Report lines, discount, tax, due and remaining carry.

## warehouse

Allocate stock for one product. There are 1–40 lots of 1–10000 individual items with expires day 1–365. A case contains pack (1–100) items. Events run through today (1–365). A hold creates an order for qty (1–10000) in unit each or case. The partial boolean controls short fills. A later ship or cancel refers to a prior hold, even if unsuccessful or already closed. Return orders with statuses and picks in individual items plus available items and cases as of today.

## ledger

Process outbound payments for 1–40 accounts with initial balance 0–10000000 each. Events use days 1–365. A pay has a unique id, account, amount (10–1000000) and currency (usd or eur). Both rates are supplied as base cents per 10000 source cents (1000–100000). Payments incur feeBps (0–3000) with minimum (0–10000) and are subject to a daily per-account limit daily (1–10000000). A reverse references any earlier pay id, including declined or previously reversed attempts. Return final balances, net fees and one outcome per event.
