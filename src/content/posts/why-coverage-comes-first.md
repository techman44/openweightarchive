---
title: "What a partial benchmark can tell you"
description: "A stopped run still tells us about the cost and behaviour of a deployment. Its finished tasks may tell a different story from the full suite."
published: "2026-12-23"
category: "Methods"
author: "OpenWeightArchive"
---

An agent fixing a repository issue may read files, search the code, run a test and revise the same patch several times. Those requests cost time and tokens. The benchmark still grades one issue.

## Count the right things

On a 642-issue test, 32 saved grades give about 5% coverage. If every one of those issues passed, it would be tempting to display 100% next to the model. That percentage would describe just the completed group. The outstanding issues could come from different projects, use other languages or require longer sequences of tool calls.

We show the number resolved alongside the number graded and the planned total. A stopped result stays out of the ranking.

## Use the operational evidence

A partial run can reveal a high rate of truncation, an unexpectedly long delay before visible text or repeated cache misses. Check the reporting count next to each metric. A server that omits cache counters gives us no evidence for either hits or misses.

A gap between calls might reflect a tool run, a new sandbox or a verifier checking the last proposed patch. To understand a rented machine’s utilization, compare the request timeline with the hardware’s own telemetry.

## Preserve the protocol

Resume from a verified checkpoint with the original model and execution settings. If the weights, quantization or workflow changed, record a separate run and compare it alongside the first one.

[Read how we record and compare results](/methodology#independent).
