# Restore the carrier contracts from approved quotes

An export has incorrect settings in several independent shipping contracts. Some contracts still work. Only public data and the supplied forward calculator are available. Repair terms in place. Each file contains an array of {id,terms,quotes}. Each quote has {shipment,expected}, with expected a clean integer-cent total. Preserve IDs, order, structure and every example. Change any values of terms within the supported model. No lookups or external files in the answer.

Each shipment has {packages:[{grams,cm3}],zone,remote,residential}. There are 1–12 packages. Each mass and volume is an integer from 1 to 1,000,000. Zone is 0, 1, 2 or 3. Flags are booleans. See carrier-rate.mjs for the authoritative forward rule, exporting units(terms,shipment) and quote(terms,shipment).

All monetary fields and counters are integers. Allowed contract settings follow.

| Key | Range |
| --- | --- |
| divisor | 3000, 4000, 5000, 6000 or 7000 |
| step | 100, 250, 500 or 1000 grams |
| pool | Boolean. Round the combined chargeable mass if true, each piece otherwise |
| included | 0 to 5 free steps |
| threshold | 8 to 40 steps. The higher tier starts at threshold + 1 |
| first, extra | Each 1 to 500 cents per step |
| zones | Array of four independent starting prices, 0 to 5000 each |
| minimum | 0 to 5000 cents before fees |
| remote, residential | Each 0 to 3000 cents |
| fuelBps | 0 to 3500 basis points |
| fuelOnFees | Boolean |
| rounding | One of round, floor or ceil |

A valid restoration reproduces amounts, including unseen combinations. Equivalent configurations are fine. Aim to keep still-working terms unchanged.
