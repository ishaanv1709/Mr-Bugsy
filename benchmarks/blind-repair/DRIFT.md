# Preregistration for incremental regression protection

The original paired repair comparison reached the ceiling in both arms. It remains a tie. This follow-up measures a narrower question. Given a trusted working release, can a tool add significant new protection to an existing unaided agent's tests with no further agent edits?

Take each of the same three unaided regression suites unchanged. Run each with the working reference and capture synthetic event sequences. Use the same local reference to record the behavior of generated variations for later comparison. Never use the judge's hidden cases or any modified implementation for generation. Freeze all generated test files and the generator before examining the drift judge's variants.

A separate critic receives only the public business requirements and trusted modules. It creates independent behavioral changes and neutral controls. Compare each original suite alone with that exact suite plus its generated characterization tests. Count an assertion failure as detection. Report infrastructure errors separately. Verify known-good reference and neutral refactors. No edits or retries based on missed hidden cases.

A substantial boost requires at least ten percentage points higher pooled detection, improvement on at least two of three suites, all original repairs preserved, and no new false alarms on the reference or neutral variants. Report per-suite counts, distinct changes and runtime. Use every frozen case. This is an incremental test of adding Mr Bugsy after an unaided agent, not a second measurement of first-pass coding correctness. An approved reference and representative inputs are required. Recording existing behavior cannot determine if that behavior was right.
