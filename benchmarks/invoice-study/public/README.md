# Restore metered invoice rates

A billing migration left some catalog values stale. Restore the single configuration that best reproduces the original invoices. There is no billing service or original implementation to query.

* `rates.json` is the starting catalog of 54 meters. Some rows are correct. Some have one or more incorrect fields.
* `history.json` contains 1,620 invoices. Each has a `lines` array of 6 to 15 distinct meters with their nonnegative integer `units`, and an integer `total` in cents. Every meter ID matches the catalog.

For each invoice line, look up its meter by `id` and calculate

    line_cents = price * ceil(max(0, units - included) / block)

Add the line amounts to obtain the invoice subtotal. The allowance applies separately to each line. No tax, discount schedule, or shared allowance applies. All invoices use the same underlying rates. Roughly 5–10% of historical totals also include a signed credit or debit that was omitted from the export. There are no flags or known adjustment amounts. Avoid forcing every historical invoice to balance at the expense of clean ones.

Submit a single JSON array in `rates.json` with the same IDs, each appearing once in any order. Each object must contain exactly these fields.

| Field | Allowed values |
| --- | --- |
| id | Original string |
| price | Integer from 1 to 500 cents per started block |
| included | Integer from 0 to 300 free units |
| block | One of 1, 5, 10, 20, 25, 50, 100 units |

Evaluation counts exact invoice totals in cents on unseen invoices with no adjustments. Cases include new combinations, individual meters and usage near allowance and block boundaries. Only the submitted catalog is evaluated.
