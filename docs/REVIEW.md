# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches the spec:** the code matches `docs/spec.md` and the area files in `docs/specs/` for every area the change touches; flag any code that the specification does not describe. If the change alters the product, it updates `docs/spec.md` and each affected area file in the same change, and the index in `docs/spec.md` lists every area file, including any the change adds.
- **Matches the standards:** the change follows `docs/STANDARDS.md`.
- **Matches the change plan:** the change follows `docs/changes/<branch name>/plan.md`.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
