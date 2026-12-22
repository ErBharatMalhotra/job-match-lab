# Low and high effort review

Two read-only CLI runs used the same prompt, repository and requested model
gpt-6-luna. The requested efforts were low and high. The JSON event streams
reported completed usage. They did not independently confirm the effective
model or effort settings.

| Requested effort | Input tokens | Output tokens | Reasoning tokens |
| --- | ---: | ---: | ---: |
| Low | 35,439 | 367 | 73 |
| High | 35,722 | 470 | 119 |

Both reviews identified the scope of the coverage proof, equal cost ties and
the conditional nature of the next step. The high effort review also suggested
fractional costs and overlapping skills in exhaustive checks. Forty seeded
cases with 17 skills passed the independent enumeration. The checks cover
synthetic inputs and do not establish human usefulness.

Run `node scripts/validate-planner-independent.mjs` to reproduce the check.
The comparison has one run per setting and cannot establish a general
quality advantage. Reasoning tokens are included in output usage.
