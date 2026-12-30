# Incremental regression protection

[Paired agent repairs and follow-up](../../benchmarks/blind-repair/README.md) kept first-pass coding results separate from regression detection. First-pass repairs tied. Adding the generated guards to the same unaided tests raised detection from 91/120 to 114/120 across three suites, each run against the same 40 synthetic changes. No alerts across 24 neutral checks.

# Frozen feature changes

Before changing the detector at e2014d3, a separate AI critic supplied [22 synthetic feature changes](../../benchmarks/feature-holdout.json) from six domains using the public vocabulary without inspecting the implementation. We scored newly applicable obligations, subtracting the prior revision from the new one. Five cases should add no obligations. [First run](../../benchmarks/feature-outcomes.json) found 10 of 18 required additions and missed 8. It correctly excluded 44 of 46 negative labels with 2 false alarms and no unlabeled predictions. Precision was 83.3% and recall 55.6% on the labeled subset. All inputs were supported JavaScript strings. Unsupported frameworks and unlisted requirements are outside this measurement. This is synthetic evidence. Reproduce with the original detector and scripts/feature-holdout.mjs in a clean copy without the output file.

## After the frozen study

[Tuned run](../../benchmarks/feature-tuned.json) recovered 13/18 additions with zero false alarms on the 46 labeled negatives. Five additions remained missed. Four were already suggested on the earlier revision, so a set difference did not surface them again. This is regression coverage. It does not replace the original first run.

## Repair comparison

[Run the frozen cases](../../benchmarks/repair-comparison) with node benchmarks/repair-comparison/check.mjs. Three separate agents received the same invoice-payment and booking functions, signatures and requirements. One worked unaided, one performed a general QA self-review and one received Mr Bugsy's six suggested rules. They could read the starter and write their own solution, without seeing the 14 assertions. The initial code passed 4/14. All three repairs passed 14/14. This tied result shows no advantage on these small tasks. It is one run per arm without a competing commercial product or timing controls.

## Local performance sample

Node 24 on Windows, six in-process investigations each over identical small exported JS handlers in different files. At 10 files the first call took 22 ms and the next five took 2 to 4 ms. At 200 files the first call took 35 ms and the next five took 11 to 26 ms. The parser caps full syntax analysis at 180 files. These measurements exclude server startup, browser and network costs.

# Controlled fixture benchmark

Run `npm run benchmark:fixtures` from the source checkout. It evaluates seven small, labeled source fixtures across security, FDE, and product engineering and writes `benchmarks/fixture-results-0.8.0.json`.

Current result is 7/7 fixture expectations matched, zero expected signals missed, zero specified false signals. This is a small developer-authored corpus. It does not estimate real-world precision, recall, exploitability, browser reliability, or recommendation usefulness. The earlier public launch sample used an older package and was paused; it does not validate v0.7.1.

The historical v0.6.0 full local test suite also passed 25/25 tests with Edge available, including the four browser fixture tests. This verifies fixture behavior on this machine; it is not an independent customer or scanner-accuracy study.

The fixture runner performs no network requests or attack activity. Its expected outcomes are intentionally limited so a green result is not misread as broad scanner accuracy.

## Independent AI labels

Two AI reviewers created 46 synthetic cases without reading the detector implementation. Before tuning, 33 labels matched, 9 false positives appeared and 4 signals were missed. After tuning all 46 matched. Compare independent-baseline.json with independent-results.json. Use npm run benchmark:independent to reproduce the regression run and npm run benchmark:holdout for the separate 32-case evaluation. Each label covers one specified check. Unrelated findings are unscored. No user outcomes or third-party systems were tested.

The fresh 32-case holdout matched 21 labels before further tuning, with 10 misses and one false positive. Product and FDE each matched six of ten. Security matched nine of twelve. See [first results](../../benchmarks/holdout-first-run.json) and [subsequent regression run](../../benchmarks/holdout-results.json). Both sets now inform the code and cannot estimate performance on new apps.

## Investigation cases

A separate AI critic authored 24 balanced and mixed synthetic examples without inspecting the implementation. The [blind run](../../benchmarks/investigation-first-run.json) matched 11 of 24, including errors from marketing copy and missed tool registrations. After tuning, [24 of 24](../../benchmarks/investigation-results.json) matched. Run `npm run benchmark:investigation`. These cases now measure regressions only. No independent customer accuracy estimate is available.

## Multi-file applications

An independent AI critic received only the label format and a brief to create synthetic applications. It prepared [12 projects, 30 files and 60 labels](../../benchmarks/fresh-apps.json) without inspecting the implementation or prior benchmarks. Each project has five labels including negative examples. The runner writes inert source strings into temporary folders. It calls review_saas_product over MCP with each folder and its brief, which can help identify the domain. It never executes the projects. A delivery label scores whether any premature-delivery candidate was reported. Source locations are evaluated separately.

| Build | Matched | Missed positives | False positives | Unscored | All five matched |
| --- | ---: | ---: | ---: | ---: | ---: |
| [0.7.0 first run](../../benchmarks/fresh-apps-0.7.0.json) | 41 | 9 | 0 | 10 | 3/12 |
| [0.7.1 after tuning](../../benchmarks/fresh-apps-0.7.1.json) | 60 | 0 | 0 | 0 | 12/12 |

The original reader skipped Java and C# files. We left all ten labels from the two incomplete apps unscored. Among 50 scored labels, the original version matched 21 of 30 positives and 20 of 20 negatives. It missed both scored premature delivery messages and both registered agent tools. Matching the 60 labels after revising the code measures regression coverage only. The labels check individual classifications, without measuring unrelated output or actual user benefit.

Run npm run benchmark:apps on the current version. The [frozen replay](https://github.com/ishaanv1709/Mr-Bugsy/actions/workflows/benchmark.yml) verifies the original GitHub archive hash, runs the same input against 0.7.0 and compares every observation, including unscored rows, with the published baseline.
