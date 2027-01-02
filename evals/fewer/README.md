# Fewer calls, against today's way

For [decision 283](../../docs/decisions/283-one-call-two-at-most.md). Nothing here was asked of the real AI yet.

- `cases.jsonl`: 52 sentences with a life around each, written by somebody who had seen neither the code nor the instructions. 22 everyday choices, 12 heavy ones that do not say so, 8 that only sound heavy, 10 questions about the past. Invented people only. **A set is used once.**
- `run.mjs`: plays each through the app in today's way and the new ones, and writes what the readers get. `rehearse` costs nothing. What decides stands at its head.
- `kinds.mjs`: older choices for which the job that finds danger has a saved answer, put to the one reader.

Then two readers who know nothing of each other (`.claude/agents/blind-reader.md`).
