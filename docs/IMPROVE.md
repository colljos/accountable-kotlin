# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Review what went wrong on this change: the review's findings, what was corrected, and what the checks caught or missed.
2. Verify each finding against the final tree. For missing or stale files, check that the deliverable exists at its exact requested path (not only as an internal tool artifact) and is free of draft or runner metadata; tests may not cover documentation.
3. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a repeatable check can catch it, add that check instead.
4. Remove anything out of date.
5. Improve this file so the next round makes a better change. Keep this as the last step.
