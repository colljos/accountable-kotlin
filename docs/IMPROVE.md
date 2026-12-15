# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Review the findings, corrections, and checks that caught or missed issues. Draw on the reviewer's reports, the branch's commit messages (`git log main..HEAD`), the hand checks in `docs/STATUS.md`, and any issue found outside review and the automated tests, such as a Supabase advisor or a run on a real Postgres. For each issue found outside review and the tests, name the check that would have caught it. If review findings are unavailable, for example because the reports were only in a session that has ended, say so instead of inferring them.
2. Verify each finding against the final tree and classify it as fixed, open, or unverified. A finding the person chose not to fix is open: say it was their choice, and don't raise it again this round. Check behavior-level test coverage, and verify deliverables at their exact requested paths (not only as internal tool artifacts); inspect documentation and artifacts for stale content, draft text, and runner metadata. Check `git diff --stat main...HEAD` for files the change didn't mean to change, such as files a test run rewrites.
3. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a repeatable check can catch it, add that check instead. If the check needs a change to the product or its tests, suggest it to the person instead of making it.
4. Remove anything out of date.
5. Improve this file so the next round makes a better change. Keep this as the last step.
