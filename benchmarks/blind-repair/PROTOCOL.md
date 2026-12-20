# Preregistered repair comparison

The previous two pure function tasks scored 14/14 in every arm. That result stays published. This study tests the value of Mr Bugsy on new stateful feature work.

An independent AI critic designs four synthetic applications, their shared public specifications, private acceptance cases, reference solutions and behavioral mutations. Freeze the design before distributing any starter files. The implementation team must not read the private cases or reference before all solutions are frozen. Do not tune against failed hidden cases and repeat under the same label.

## Conditions

Use three independent pairs of fresh coding agents. Each agent handles all four tasks with the same model, public files, instructions, time limit of 12 minutes, Node runtime and permission to write and run their own tests on their isolated copy. No external research or other source files. Randomize the order within each pair. One arm has the Mr Bugsy repair kit and may use its generated recommendations and executable test builder. The other works unaided. No hidden feedback or repair retries after submission. Record failures and deviations, including any agent that cannot finish. Score identical deliverables, four named modules and a self-contained regression.mjs, in both arms.

## Measures

1. Correctness on independently authored hidden scenarios, averaged across runs. Compare both aggregate and per-task scores.
2. Regression protection. Replace one behavior at a time in the reference. A test suite receives credit only if it accepts the correct reference and fails on a mutated one. A crash unrelated to a behavioral assertion, timeout or missing dependency earns no credit. Score a suite that rejects the correct reference as zero. Report that count separately.
3. End-to-end protection. Count a detected mutation only for a task where that agent passed all hidden functional scenarios and its tests pass on its own solution and the reference. Divide by all scored mutations. Report raw counts alongside percentages.

A substantial lift means at least 10 percentage points on a primary measure (correctness or regression protection), with no more than a 2 point loss on the other, and an improvement on at least two pairs on the winning measure. Report ties and regressions. Do not substitute input volume, code length or test count for outcomes. This small study measures a bounded synthetic workflow and cannot establish broad market superiority.
