# Controlled fixture benchmark

Run `npm run benchmark:fixtures` from the source checkout. It evaluates seven small, labeled source fixtures across security, FDE, and product engineering and writes `benchmarks/fixture-results-0.7.0.json`.

Current result is 7/7 fixture expectations matched, zero expected signals missed, zero specified false signals. This is a small developer-authored corpus. It does not estimate real-world precision, recall, exploitability, browser reliability, or recommendation usefulness. The earlier public launch sample used an older package and was paused; it does not validate v0.7.0.

The historical v0.6.0 full local test suite also passed 25/25 tests with Edge available, including the four browser fixture tests. This verifies fixture behavior on this machine; it is not an independent customer or scanner-accuracy study.

The fixture runner performs no network requests or attack activity. Its expected outcomes are intentionally limited so a green result is not misread as broad scanner accuracy.

## Independent AI labels

Two AI reviewers created 46 synthetic cases without reading the detector implementation. Before tuning, 33 labels matched, 9 false positives appeared and 4 signals were missed. After tuning all 46 matched. Compare independent-baseline.json with independent-results.json. Use npm run benchmark:independent to reproduce the regression run and npm run benchmark:holdout for the separate 32-case evaluation. Each label covers one specified check. Unrelated findings are unscored. No user outcomes or third-party systems were tested.

The fresh 32-case holdout matched 21 labels before further tuning, with 10 misses and one false positive. Product and FDE each matched six of ten. Security matched nine of twelve. See [first results](benchmarks/holdout-first-run.json) and [subsequent regression run](benchmarks/holdout-results.json). Both sets now inform the code and cannot estimate performance on new apps.

## Investigation cases

A separate AI critic authored 24 balanced and mixed synthetic examples without inspecting the implementation. The [blind run](benchmarks/investigation-first-run.json) matched 11 of 24, including errors from marketing copy and missed tool registrations. After tuning, [24 of 24](benchmarks/investigation-results.json) matched. Run `npm run benchmark:investigation`. These cases now measure regressions only. No independent customer accuracy estimate is available.
