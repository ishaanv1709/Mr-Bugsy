# Repair four event processors

Each .mjs module exports synchronous run(input). Repair them independently using Node 24 standard libraries. Keep the interfaces and filenames. Each call starts fresh. Return exactly the specified JSON structure (object key order irrelevant). Inputs satisfy the stated structural constraints. You need not validate malformed data. No external state or I/O.

## Shared ingestion contract

Every input includes events, an array of tuples [id,t,op,...arguments]. IDs and other names are case-sensitive nonempty ASCII strings. Times and other numbers are nonnegative safe integers, with all arithmetic within safe integer range. Amounts, durations and quantities are positive unless specified. Sort events by ascending t with ties in original input order. Keep only the first event per id in that order, even on rejection or conflicting payload. Process retained events sequentially. Every output includes log, an array of [id,status] in processing order, one entry per retained event. Success is "ok" unless specified. Rejection changes nothing. Within each operation check failures in the listed order. Sort names in ascending ASCII order everywhere a name sort is specified. Below, tuple signatures start at op. All intervals are half open.

## ledger.mjs - receivables

Input {events}. Single customer, integer cents.

* ["bill",invoice,due,cents] creates an invoice with absolute due time (possibly in the past). Reject "exists" if invoice already issued.
* ["pay",cents] records a payment named by its event id.
* ["refund",payment,cents] returns part of that payment. Reject "missing" for unknown payment, "excess" if greater than remaining unrefunded amount. Consume that payment's unallocated credit first, then unwind its current allocations newest first, partially if needed. This reopens invoice balances.

After every accepted event, allocate available credit automatically. Visit payments in processing order, filling open invoices by earliest due then invoice name. Future due dates are eligible. Existing allocations stay put until unwound. Each new allocation is a separate chronological piece even if the same pair has prior pieces.
Return {log,invoices,payments}. invoices contains [invoice,outstanding] by name including settled invoices. payments contains [payment,unallocated,[[invoice,cents],...]] in payment processing order including fully refunded payments. Combine current pieces per invoice in each payment's report, omit zero allocations and sort inner pairs by invoice name.

## scheduling.mjs - room calendar

Input {rooms,events}. rooms is an array of unique room names. All times are absolute minutes. Requests are named by their original book event id.

* ["book",room,start,end] with start < end. Reject "room" if unknown, "past" if start < t. Confirm if no overlap with confirmed bookings in that room. Otherwise add to waitlist with status "waiting".
* ["cancel",request] removes a confirmed or waiting request. Reject "missing" if inactive or unknown, "started" if confirmed and start <= t.
* ["move",request,room,start,end] with start < end. Reject "missing" if inactive or unknown, "started" if confirmed and start <= t, "room" if unknown, "past" if start < t, "busy" if target overlaps another confirmed booking. On success replace the request in place as confirmed, even from waiting. A failed move preserves the original position and interval.

Before each retained event discard confirmed bookings ending <= t and waiting requests starting < t. Then scan waiting requests in original booking order, promoting every one that fits, skipping blocked entries. Repeat that scan after each successful cancel or move. Promotions generate no log entry. Stop at the last event.
Return {log,confirmed,waiting}. Both lists contain [request,room,start,end] in original booking order.

## inventory.mjs - multi-warehouse fulfillment

Input {stock,events}. stock is an array of [warehouse,sku,quantity] with unique warehouse/sku pairs and quantity possibly zero. This fixes the supported pairs.

* ["order",warehouse,lines] where lines is a nonempty array of [sku,quantity], possibly repeated. Reject "unsupported" if any pair is absent. Reserve all lines together using the event id as order name. If insufficient free units queue the entire order with "queued". No partial holds for queued orders.
* ["receive",warehouse,sku,quantity] adds free units. Reject "unsupported" for absent pair.
* ["ship",order,sku,quantity] consumes held units permanently. Reject "missing" if order inactive or unknown, "queued" if still queued, "excess" if greater than remaining held for that sku (zero if absent). Remove order when empty.
* ["cancel",order] rejects "missing" if inactive or unknown. Otherwise remove it and release any unshipped holds.

After each successful receive or cancel scan queued orders in processing order. Reserve every order that now fits, skipping blocked orders. No additional log entries. New orders may also bypass blocked ones.
Return {log,free,orders}. free contains [warehouse,sku,freeQuantity] for every supported pair in original stock order. orders includes active orders in original order creation sequence as [order,warehouse,state,lines] with state "held" or "queued". Report remaining positive quantities summed by sku and sorted by sku name.

## usage.mjs - metered billing

Input {period,base,first,low,high,events}. period is a positive duration. Windows numbered k >= 0 span [k*period,(k+1)*period). Each has base included units plus unused base from the immediately preceding window. Spend carry first. Carry expires after one window, so a skipped empty window passes its own full base forward. Window 0 has no carry. Additional units cost low cents each for the first first units, high cents each thereafter. base, first and rates may be zero.

* ["use",at,units] records usage named by event id at absolute service time at. Reject "future" if at > t, "closed" if its window is closed.
* ["adjust",use,delta] changes a known use by signed integer delta. Reject "missing" for unknown use, "closed" for closed service window, "negative" if resulting units < 0. Zero-unit records remain adjustable.
* ["close",k] permanently closes through window k inclusive. Reject "closed" if already closed, "open" if that window has not ended at t. Time alone never closes a window.

Return {log,windows}. Report every window from 0 through the one containing the final retained event time, inclusive (empty array when no events). Each row is [k,closed,units,carryIn,carryOut,cents] with boolean closed and total adjusted service units. Recompute all affected carry and charges after corrections. The final window index is at most 10000.

