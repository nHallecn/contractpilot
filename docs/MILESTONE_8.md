# M8 — Human-approved verified demonstration PR publishing

This delivers a bounded GitHub PR publisher for a single *trusted, checked-in* payment API fixture. It does not accept arbitrary repositories, paths, shell commands, Docker images, or model-supplied issue keys.

## Operator workflow

1. Ensure PR #7 is merged and `main` is current. Run the existing optional `npm run propose:live > proposal.json` with explicit source-disclosure consent and a real model key.
2. Read `proposal.json` and review the **full proposed source**, not only the model summary.
3. Confirm the exact `candidateSha256`, then set `CONTRACTPILOT_APPROVED_CANDIDATE_SHA256` accordingly.
4. Set `CONTRACTPILOT_APPROVE_EXECUTION=yes` and `CONTRACTPILOT_PUBLISH_PR=yes`. Configure `GH_TOKEN` with repository branch and PR permissions in your local shell; do **not** add it to source or pass it to the container.
5. Optionally set `CONTRACTPILOT_JIRA_ISSUE_KEY=API-123` (a reference only; no live Jira issue verification).
6. Run `npm run publish:demo-pr` on a trusted Docker-equipped checkout with `gh` and `git` installed.

The publisher verifies the baseline FAIL and candidate PASS independently before creating a disposable git worktree, committing the exact approved single-file patch plus minimal verification evidence, pushing a feature branch and opening a GitHub pull request. It does not auto-merge.

## Critical limitations

- This is **not an autonomous production repository repair tool**: one fixed fixture, exact patch format, a local trusted execution context and explicit operator review.
- The model may supply malicious code; Docker in this repository is not a hardened hostile-code execution boundary. Only inspect and run the trusted demonstration case.
- A Rovo agent cannot launch this command. Jira issue references are labels, not proof of authorization or actual Jira linkage.
- CI uses unit tests with synthesized verified evidence and does not create a GitHub PR or call the model provider.
- PR branch creation and approval must be exercised by the operator to validate the actual GitHub write path; no external write is claimed until then.
- The remote `origin` is pinned to the intended repository. No secrets are embedded in generated PR evidence.
- The eventual deployable product requires a controlled remote execution service, installation tests, and a genuine Atlassian-to-worker authorization flow.

## Acceptance

- No missing approval, digest mismatch or failed oracle may result in a PR.
- The original API must FAIL with the expected status violation; the candidate must PASS.
- The PR must contain only the approved demo change and a reviewable JSON evidence artifact.
- The PR must remain unmerged until human review and GitHub CI success.
