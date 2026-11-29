---
name: ship
description: Plan, implement, review and record a multi-file change with the architect, implementer and reviewer agents, with human approval at the plan and before commit. Use when the user says /ship or asks to build a feature that spans several files. Not for one-line fixes.
---

# Ship a change

Request: $ARGUMENTS

1. **Plan.** Run the `architect` agent with the request. If it reports an ADR conflict, show it to the user and stop.
2. **Approve the plan.** Show the plan to the user and ask for approval with AskUserQuestion. Apply any changes they ask for by sending them to the same architect. Do not continue without approval.
3. **Implement.** Run the `implementer` agent with the approved plan, verbatim.
4. **Review.** Run the `reviewer` agent with the approved plan and the implementer's report.
5. **Iterate.** On `FAIL`, send the findings verbatim to the same implementer with SendMessage, then review again with a fresh reviewer. Stop after 3 failed reviews and report the open findings to the user instead of continuing.
6. **Hand off.** On `PASS`, summarize the change and the check result for the user. Do not commit or push. That happens only when the user says so.
7. **Record.** Once the user accepts the change, send the architect the plan, the final diff summary and every reviewer finding, and ask it to record decisions and lessons.
