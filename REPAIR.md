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
