The two engine arms use the same DS-1017 weights on two DGX Sparks. The operator supplied median-of-three greedy, 512-token speed summaries for the MiaAI kit and styles01 vLLM + TensorFlash.

## Recorded medians

- Code: 38.2 tok/s on the kit; 91.2 tok/s on styles01, about 2.4 times the throughput.
- Prose: 23.9 tok/s on the kit; 49.5 tok/s on styles01.
- Structured: 49.2 tok/s on the kit; 102.0 tok/s on styles01.

## Limits of the comparison

This is an engine-arm comparison, not a model-weight improvement. Original per-trial speed logs were not located, so the published evidence is the operator summary. The kit thinking setting, image tag and context configuration were not recorded. The styles01 arm records thinking enabled and the v2 image. These differences prevent a tightly controlled attribution of the speed gain to one implementation change.

The benchmark database keeps the two arms separate. No missing kit accuracy results are inferred from the styles01 scores.
