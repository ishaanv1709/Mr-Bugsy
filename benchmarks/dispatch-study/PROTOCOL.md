# First complete submission latency

After the accuracy tie on shipping, test a different question. Can the same model deliver equally correct repairs sooner with a purpose-built tool? Use frozen solver 2479318 with unchanged repair.mjs, CONTRACT.md and calculator. Independent authors supply two new paired batches after this protocol. Each batch has 30–48 synthetic services, at least three working controls, 140–220 examples per service and at least 100 unseen shipments per service. Identical data per arm on a batch. Never merge with the original accuracy trial.

Random arm order drawn with independent random keys per batch before data generation. Waves run one agent for each batch in parallel.

| Wave | East | West |
| --- | --- | --- |
| 1 | Bugsy | fast-check |
| 2 | plain | Bugsy |
| 3 | fast-check | Vitest |
| 4 | Vitest | plain |

Fresh same-model contexts, Node 24, same machine, custom scripting allowed. Same package versions and restrictions as the shipping trial. Clock begins on data and task release by the local runner, after agent startup. Use one explicit final submission only. External runner records and archives first submission, with 240 seconds from release. No feedback or retries. Invalid, incomplete or late submission scores as starter and 240 seconds for timing. Also assign 240 seconds for a submission with any hidden mismatch. Repeat only pre-scoring infrastructure failures. Freeze saved entries and timestamps before scoring.

For a speed win require all hidden quotes correct in every Bugsy submission, zero regressions and at least 20% less elapsed time than each competitor on EACH batch. Report every paired margin and raw duration, including timeouts. Separately report fully repaired contracts and exact outputs, including ties and losses. Equal accuracy remains a tie regardless of timing. No generalization beyond these two synthetic batches. Sessions are not independent customer trials. Load, inference speed, scripting strategy, scheduling, and tool overhead contribute to measured time. No statistical significance claim.
