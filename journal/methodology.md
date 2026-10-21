The archive stores measurements with their engine, hardware, configuration and evidence. Results are operator records, not independent replication.

## Generation and sampling

The speed summaries use greedy temperature-0 generation, a 512-token cap and the median of three trials. They are supplied summaries; original per-trial speed logs were not located. The timestamp on these records is the archive date, not a claimed execution time.

Thinking is recorded separately from the generation cap. A missing or null thinking field means unknown, not disabled. The styles01 classics run used thinking enabled, temperature 0 and a 1,024-token cap. The harness context was 16,384 tokens. Coding and ARC results from that cap are excluded while the 8,192-token runs are pending.

## Ranking

Composite is the equal-weight mean of GSM8K flexible, MATH500 math_verify and IFEval prompt-strict, on the 0–100 scale. All three are required. Classics uses GSM8K and IFEval; Math uses MATH500. Speed averages the three workload medians, separately from accuracy. Latest results are selected per task within a model, engine, hardware and verification group. Configuration may differ across tasks: inspect each raw run before comparing. The displayed n is the sum of task sample counts, not a composite confidence interval.

## HLE and long context

HLE is a planned checkpointed, text-only evaluation over 2,158 questions. No completed HLE score is available. A checkpoint is not a final score.

The needle record reports a single successful recall at 194,871 tokens, depth 60%, with 100.6 seconds elapsed. The configured lane was 262K. This is one probe, not a general claim of long-context accuracy. Its generation cap and temperature were not recorded in the log.

## Provenance

Verified means checked by the operator against the available record. Measured denotes a supplied measurement without the original trial-level artifact. Community denotes an external keyed upload; estimated is not measured. The public JSON includes configurations and evidence links. Unknown model license, parameter count and native context remain unknown.
