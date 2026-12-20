# Mr Bugsy repair kit
## Recover shipping terms from quoted prices

Run **mr-bugsy-repair carriers demo**. Three synthetic contracts include one working control. Two need changes. In the third, four proposals agree on 160 quotes. The solver returns a shipment where two proposals charge $10.97 and $18.02. Add the approved price to the original quotes and rerun. The choice changes the minimum. More than one fit can still remain.

    mr-bugsy-repair carriers rates.json checks.json
    mr-bugsy-repair verify-carriers rates.json bugsy-carriers-XXXXXX/candidate.json checks.json

Replace the directory with the one printed by the first command. It writes a candidate and report in a new local folder. The optional validation file never enters estimation. The second command checks the saved terms against validation only and exits nonzero on mismatches, altered examples or overlapping shipments. It reports the worst missed shipment per contract, previously correct quotes lost, and total absolute error in cents.

For MCP, call **prepare_repair** with a brief and a single **carrier** object from [this array](examples/carriers.json). Use synthetic data only. Each object has a distinct string id, terms and quotes. A quote has shipment and expected (integer cents). [Checks](examples/carrier-check.json) contain just id and quotes. CLI limits are 100 contracts, 2,000 quotes each and 16 MiB per file. MCP accepts 240 quotes in one contract.

Include at least eight no-fee quotes covering all zones. Sample the tier transition, minimum, individual fees, mixed parcels and dimensional weights. The search eliminates impossible rounding and weight combinations, estimates tier prices and fits fees. It keeps working terms intact. An incomplete search or missing data may leave a row pending. The search stops at 128 distinct fits or a bounded candidate check budget. A single proposal does not establish uniqueness. No taxes, discounts, negotiated exceptions or live carrier requests are modeled.

Each shipment has {packages:[{grams,cm3}],zone,remote,residential}. There are 1–12 packages. Each mass and volume is an integer from 1 to 1,000,000. Zone is 0, 1, 2 or 3. Flags are booleans. See src/carrier-rate.js for the authoritative forward rule, exporting units(terms,shipment) and quote(terms,shipment).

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


## Repair calculations from examples

Use `mr-bugsy-repair formulas demo` on a synthetic catalog or `mr-bugsy-repair formulas catalog.json validation.json` on your own reviewed examples. The second file is optional. Mr Bugsy reads both as JSON, searches only the training examples and checks the resulting proposal separately. It never executes the formula text as JavaScript. [Example catalog](examples/formula/catalog.json) and [validation format](examples/formula/validation.json).

In an MCP client, ask `prepare_repair` with this argument.

~~~json
{"brief":"Recover the original fee rounding rule","formulas":[{"id":"fee","formula":"Math.ceil(x / 10)","examples":[{"input":{"x":13},"expected":1},{"input":{"x":22},"expected":2},{"input":{"x":34},"expected":3},{"input":{"x":40},"expected":4}]}]}
~~~

Two interpretations agree on all four prices. At x = 35, rounding down gives 3 and rounding to nearest gives 4. The result asks for that missing example. Check that the input is valid, add an approved answer to examples, then repeat. Alternative search is bounded. Missing questions do not establish uniqueness.

The CLI creates a separate review directory with the candidate catalog, proposed changes, distinguishing questions and detailed report. An unchanged row already matches the examples. A candidate requires at least three distinct inputs and an exact fit. A pending row keeps the original. A partial proposal in the report is diagnostic only. Validation is independent of selection, so a failed validation is visible in the report and requires review before using the candidate.

Use only numeric fields with consistent keys. Supported operations include arithmetic, comparisons, conditionals, min, max, floor, ceil, round and abs. Numeric equality follows JavaScript. The MCP accepts up to five formulas with 3–60 examples each. The CLI accepts up to 100 per file, 500 examples per row and 4 MiB per file. Synthetic data only.

For CI or final review, run `mr-bugsy-repair verify-formulas catalog.json candidate.json validation.json`. This evaluates exactly the submitted formulas. It makes no changes and runs no repair search. It returns nonzero on mismatches, altered metadata, missing IDs, duplicate validation inputs within a calculation or overlap with training. A passing result covers these inputs only. A separate reviewer should supply validation examples before seeing the proposal.

## Work with column aliases

1. Run `mr-bugsy-repair labels catalog.json` in a local folder. It creates a separate folder with masked.json and mapping.json. Keep the mapping local.
2. Review the masked data, then use `mr-bugsy-repair formulas path/to/masked.json` or pass the labeled examples to your agent. Save proposed changes in the same masked order.
3. Run `mr-bugsy-repair labels catalog.json path/to/mapping.json path/to/candidate.json`. The result is a separate restored.json with the original IDs, field names and order. The command rejects changed IDs or examples. Review the formulas and verify their behavior before adopting changes.

This replaces names and shuffles rows and columns. It keeps all numeric records, constants and business logic visible. It does not anonymize customer data. Use only approved synthetic data. The CLI accepts up to 100 rows in the format above, using plain decimal literals and ASCII identifiers. Aliases are randomized each time, so keep the matching mapping file.

## Estimate rates without an old billing service

Run `mr-bugsy-repair invoices demo` or `mr-bugsy-repair invoices rates.json history.json holdout.json`. The optional third file contains independent examples and is first read after fitting. The command creates a new folder with candidate.json and report.json. Compare estimates and examine historical discrepancies, pending rows and holdout regressions. Never apply estimates directly to live billing.

Use only local synthetic records with no personal data. [Example files and constraints](benchmarks/invoice-study/public/README.md). Each line charges an integer price in cents per started block above a per-line allowance. Ranges are 1 to 500 cents, 0 to 300 included units, and blocks of 1, 5, 10, 20, 25, 50 or 100. Mixed pricing periods, unmodeled discounts, taxes and repeated meters per invoice are unsupported. The search starts near existing settings, then widens the range and downweights large residuals. It can settle on a local optimum. Pending flags catch low support and some ambiguous boundaries. No flag guarantees a unique answer.

In MCP, pass a brief and `billing: {rates, history}` to `prepare_repair`. Limit the request to 12 meters and 3–150 synthetic invoices. Use the CLI for larger samples. The [trial report](https://github.com/ishaanv1709/Mr-Bugsy/blob/main/REPAIR-TRIALS.md) separates agent results and shipped replay.

## Recover eligibility rules

Run `mr-bugsy-repair showcase` to reproduce four repairs and replay both generated test suites on Node 24+. It creates four new local directories.

For your own trusted synthetic fixtures, copy the [example format](examples/policy) and run `mr-bugsy-repair recover --approved-local-fixture schema.json rules.json approved.mjs 400`. The optional final number limits distinct inputs. The approved module must export a deterministic synchronous run(input) returning matching labels in catalog order. The worker checks the collected answers a second time for consistency. The original files stay unchanged.

Each label must correspond to one rule, with stable predicate keys. Conditions combine with AND. Categories use a set of allowed values and integer intervals include both ends. All combinations must be valid. The planner finds qualifying inputs, then combines compatible checks so a single example can resolve boundaries for multiple labels. Inspect changed fields, unresolved labels and conflicting examples in report.json before accepting candidate.json. Replay with the printed command. A passing replay only checks collected examples. Missing labels, exceptions, overlapping alternatives for the same label, changed keys and noncontiguous ranges require manual review.

For a data-only session, call `prepare_repair` with a brief and a policy object containing schema, rules, budget and an empty observations array. Return each requested input with its approved label array as a pair in observations. Resubmit all pairs on each turn. The server retains no session state. For larger batches use the CLI.

## Recover behavior after a rewrite

Try `mr-bugsy-repair reconcile demo` with Node 24+. Two sample invoices agree. Mr Bugsy changes the inputs, finds invoices that disagree, tries local edits and writes a separate candidate with a standalone test suite. Review the files, then run the printed replay command. Keep the new code only if the old behavior was intentional.

**From an MCP client**, ask `prepare_repair` to compare JSON captures. Use a brief and a captures array like this.

~~~json
{"brief":"Bill in ten-seat packs above five free seats","captures":[{"input":{"seats":6,"price":90,"credit":0},"approved":{"packs":1,"due":90,"paid":false},"current":{"packs":0,"due":0,"paid":true}}]}
~~~

The comparison groups mismatches by output paths, identifies the shortest supplied example in each group, and returns regression source for the complete set. No modules execute in the MCP server.

**From a reviewed local fixture directory**, run `mr-bugsy-repair reconcile --approved-local-fixture current.mjs approved.mjs seeds.json normalize.mjs`. See [the included example](examples/reconcile). Each module must be self-contained, deterministic JavaScript with a named synchronous `export function run(input)` returning plain JSON. Use an array of 1–100 small JSON objects as seeds. The optional fourth file maps a generated input to a valid one or returns null to skip it. Without it, all generated shapes must be valid. Review generated cases for business validity.

The process tries 2,400 deterministic seed variations, including combined histories, changed numbers and reordered events. It ranks local operator changes and retests leading candidates on the entire generated set. Only changes that gain exact matches and retain all current passes can advance. It can miss interacting edits. It reduces remaining examples by removing array entries when the same output differences persist. It reports up to 30 groups. The generated folder contains candidate.mjs, regression.mjs and report.json with hashes and evidence. A completed analysis can still have unresolved failures. Replay exits nonzero on a mismatch.

Use trusted offline synthetic data only. A time-limited Node child runs the local comparison. The VM is no security boundary. Review the generated suite and candidate before executing them. Inputs and approved outputs are written locally. Files are limited to 64 KiB each, and unsupported code, exceptions or timeouts may prevent a comparison. Sample agreement cannot establish equivalence across all inputs.

Run `node bin/repair.mjs plan README.md` with your spec to get line-linked testing suggestions. The MCP alternative is prepare_repair with brief set to the specification text.

The builder turns your JSON traces into a standalone Node file. It works with local synchronous modules exporting run(input) and an input.events array of tuples. Include only trusted synthetic inputs. The generator never executes them. Write traces.json then use `node bin/repair.mjs build traces.json regression.mjs`. Run `node regression.mjs` after reviewing all imported files. You can append ordinary Node assertions to the generated file. No runtime dependency on Mr Bugsy is needed.

Example for a made-up counter

```json
[{"module":"counter.mjs","name":"reject removal from empty counter",
  "input":{"events":[["r",3,"remove"],["i",3,"add"]]},
  "expect":{"count":1,"log":[["r","missing"],["i","ok"]]},
  "checkpoints":[[1,{"count":0}]],
  "relations":["timeOrder","firstWins","orderedLog","prefixLog","deterministic","atomicRejection"],
  "rejections":["missing"]}]
```

The same traces array can be sent directly to prepare_repair with brief. Each expect is a partial object match with exact arrays. Add checkpoints as [input prefix length, expectation] pairs. Specify expectations from the contract, never by copying the current implementation's results. Favor distinctive values, different input and report order, interacting operations and boundary transitions. Cover each independent rule with a discriminating assertion. Keep your own tests if the format doesn't fit.

Opt in to each relation only when the business contract promises it.

- timeOrder reorders unequal timestamps while preserving ties.
- firstWins duplicates a tuple and inserts a conflicting payload using its ID and time. Requires any such duplicate to be admissible and ignored.
- orderedLog expects one log tuple per distinct ID in stable chronological order.
- prefixLog checks that later events cannot rewrite earlier log entries.
- deterministic reruns on a fresh copy.
- atomicRejection checks that named rejected operations at the same timestamp do not change output state other than log.

The input idIndex and timeIndex default to 0 and 1. The output logKey defaults to log. Perturbations inspect at most the first 24 positions of a trace. Runtime is bounded by the number of variants and the cost of the supplied handler. Passing these tests does not prove every possible sequence.

## Check the checks

With Node 24+, run only on reviewed, isolated synthetic code with no network or external dependency requirements. In a folder containing a passing regression.mjs and its adjacent module, run

    mr-bugsy-repair measure --approved-local-fixture regression.mjs counter.mjs

The CLI copies only the named files to a temporary folder, requires a passing baseline, then changes one business comparison or arithmetic operator per run. Only an assertion mismatch counts as caught. Other crashes and timeouts remain unknown. Surviving edits can be equivalent. Confirm a real change in behavior before writing a new assertion. The CLI reports the file, line and exact edit. Runs are limited to 100 edits and about 90 seconds. This is a local development tool, not an isolation boundary for untrusted code. No MCP call can invoke the runner.

## Protect an approved release

Use a reviewed, passing set of synthetic tests with known-good behavior. The input contract is a synchronous named run(input) export in adjacent .mjs files. Inputs contain events as [id, time, operation, ...arguments] tuples, with string IDs and nonnegative integer timestamps. Use only if your handler accepts reordered events, repeats, missing references and changed quantities. Outputs must be deterministic JSON objects. No external files, clocks, real data or network calls.

    mr-bugsy-repair protect --approved-local-fixture regression.mjs orders.mjs
    node bugsy-guard.mjs

The command uses Node 24+ to observe your existing tests in a temporary copy. It exercises altered ordering, retries, conflicting IDs, clock boundaries, changed quantities and missing steps against the accepted version. It saves a standalone bugsy-guard.mjs containing the synthetic inputs and expected output digests. It checks reproducibility before saving and refuses to overwrite an existing guard. Keep this file unchanged when reviewing a new build. Run your existing tests and the guard side by side.

A mismatch means behavior changed. Check the failing trace against the requirement before deciding whether to fix the code or update the guard. Blindly approving outputs can lock in existing mistakes. The first 200 eligible calls per module are sampled, at most 48 seeds and 1,600 cases per module. The local process restrictions do not make untrusted code safe.

## Reproduce the comparison

    mr-bugsy-repair demo

This runs the bundled synthetic comparison on Node 24+, verifies the frozen artifacts and compares results with the published data. See the [protocol and limitations](https://github.com/ishaanv1709/Mr-Bugsy/tree/main/benchmarks/blind-repair).
