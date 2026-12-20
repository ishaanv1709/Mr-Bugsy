# Mr Bugsy repair kit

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
