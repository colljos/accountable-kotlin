# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Review the findings, corrections, and checks that caught or missed issues using the review record and change history. If review findings are unavailable, say so instead of inferring them.
2. Verify each finding against the final tree and classify it as fixed, open, or unverified. Check behavior-level test coverage, and verify deliverables at their exact requested paths (not only as internal tool artifacts); inspect documentation and artifacts for stale content, draft text, and runner metadata.
3. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a repeatable check can catch it, add that check instead.
4. Remove anything out of date.
5. Improve this file so the next round makes a better change. Keep this as the last step.
