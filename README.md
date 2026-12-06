# ContractPilot

**Turn API contract violations into independently verified fixes.**

ContractPilot is an action-first Codegeist 2026 project. The intended product connects Jira context, approved OpenAPI contracts, and authorized source repositories to produce test-backed pull requests. The final product is **not implemented yet**.

## Milestone 1 — deterministic contract verification

This pull request implements a small, dependency-free OpenAPI **response** checker and a repeatable synthetic baseline/after-fix benchmark. It deliberately performs no AI generation or repository writes.

```bash
npm run check
```

Requires Node.js 22+. The check runs unit tests and then a JSON-emitting benchmark; either can fail CI. Three independent cases intentionally violate (1) a response status code, (2) a required field, and (3) a field type; each has a known corrected handler. An UNKNOWN result cannot pass the benchmark.

**Supported subset:** OpenAPI 3.x operations with exact response status, `application/json` schema, object/array/scalar types, required fields, nested properties, and enum. Unsupported schema constructs such as `$ref`, `allOf`, `oneOf`, `anyOf`, nullable and complex constraints return UNKNOWN. The MVP does not verify all OpenAPI semantics, headers, request bodies, security rules, or live HTTP behavior.

The example handlers are trusted in-process fixtures, **not an arbitrary repository execution engine**. Benchmark passing does not demonstrate real-world repair accuracy.

## Next milestones

1. Exercise a real, explicitly authorized example API project in an isolated runner.
2. Generate a regression test and fix proposal with AI, keeping the oracle independent of the agent.
3. Create GitHub pull requests with verified evidence and human approval.
4. Integrate a bounded Rovo/Forge workflow triggered from Jira, then prepare a recorded benchmark-driven demonstration.

See [architecture and safety decisions](docs/DECISIONS.md).

## Contribution workflow

All changes go through feature branches and pull requests. Never commit features directly to main.

## Milestone 2 — live HTTP verification

Run `npm run benchmark:http` to start a trusted local payment API on an ephemeral loopback port and perform an actual HTTP POST. The benchmark compares a deliberately broken implementation (200), a checked-in corrected implementation (201 with `paymentId`), and a negative control (201 without `paymentId`). It records response status, content type and SHA-256 evidence, and uses the same OpenAPI verifier for all three.

`npm run check` now includes both the original synthetic benchmark and the new HTTP benchmark. Read [Milestone 2 boundaries](docs/MILESTONE_2.md): **no AI-generated fix, external repo execution, or untrusted code sandbox is claimed yet.**

## Milestone 3 — controlled test-and-patch loop

The new `npm run benchmark:repair` command stages a **checked-in payment API source file**, verifies it over real HTTP inside a network-disabled Docker container, applies an exact-source-hash-guarded **hand-reviewed patch**, and runs the same oracle against the modified source in another container.

Run `npm run check` for the existing unit and HTTP tests, and `npm run benchmark:repair` separately on a machine with Docker and the `node:22-alpine` image. GitHub Actions runs both jobs.

**Not yet supported:** AI-generated patches, arbitrary or hostile repositories, production-grade isolation, GitHub PR creation by the app, or Jira/Rovo. See [Milestone 3 security notes](docs/MILESTONE_3.md).

## Repair proposal boundary (Milestone 4, partial)

A model callback can now propose a single-line replacement of the approved example API source. The host controls the source hash, file destination, and oracle; a proposed change is returned as **AWAITING_HUMAN_APPROVAL** and is never executed or committed by the agent. Invalid, hallucinated, multiline and out-of-scope proposal forms are rejected.

This is an interface with mocked model responses in tests, **not yet a live AI integration**. The same PR also corrects an M3 worker staging syntax bug discovered after PR #3 was merged despite its Docker CI failure. See [Milestone 4](docs/MILESTONE_4.md).

## Milestone 5 — live model proposal adapter (opt-in)

A provider adapter now supports the OpenAI Responses API. It may request **one exact source-line replacement** for the checked-in example payment API, using contract-failure evidence. The model cannot select a file, change the verification oracle, run code or commit a patch.

To request a real model proposal locally, configure `OPENAI_API_KEY`, `CONTRACTPILOT_MODEL`, and `CONTRACTPILOT_SEND_DEMO_SOURCE=yes`, then run `npm run propose:live`. This sends the **example source** to the configured provider. Do not set this flag for confidential projects. No API key or live model call is required for CI.

A successful request returns `AWAITING_HUMAN_APPROVAL` and `verification: NOT_RUN`; it is **not** evidence of an independently validated repair. The automated tests use a mocked provider response, not a real model. See [M5 scope and controls](docs/MILESTONE_5.md).

## Milestone 6 — approved model proposal verification

The new approval gate reconstitutes a model proposal from the exact trusted source revision, checks the candidate SHA-256 against an **explicitly approved** value, then runs both baseline and candidate in the existing restricted example Docker worker. The independent OpenAPI oracle must see the expected baseline violation and a passing candidate; otherwise the result is REJECTED.

`npm run benchmark:approved` exercises this loop in CI with a **mocked model reply and simulated approval**. To try a real provider, run `npm run propose:live > proposal.json`, inspect the proposed code, and then set `CONTRACTPILOT_APPROVE_EXECUTION=yes` plus `CONTRACTPILOT_APPROVED_CANDIDATE_SHA256` before `npm run verify:approved`. Both commands are limited to the checked-in demo example. See [M6 instructions and security limitations](docs/MILESTONE_6.md).

**Not yet implemented:** real-model success benchmark, hardened execution for arbitrary repositories, automated PR creation, or Atlassian Forge/Rovo integration.

## Milestone 7 — Atlassian Forge and Rovo entry point

The `forge/` subproject implements an actual Jira issue-context panel and a read-only Rovo agent action that retrieve Jira issue data through the invoking user's permissions. This establishes a native Atlassian workflow surface without overstating what is complete. Offline normalization unit tests run in GitHub Actions.

**Not yet connected:** GitHub repository mapping, live Forge installation, model-generated patch execution, or publishing verified repair evidence to Jira. The separate Docker evaluator remains the independently checked engine. Read [Forge setup and limits](forge/README.md).

## Milestone 8 — independently verified GitHub PR handoff

After an operator explicitly reviews and approves an exact proposal candidate digest, `npm run publish:demo-pr` can verify the original failure and approved correction in the existing restricted Docker demo worker, then create a **new GitHub feature branch and pull request** containing only the checked-in example payment API change plus a verification evidence JSON file.

This command requires `CONTRACTPILOT_PUBLISH_PR=yes`, `CONTRACTPILOT_APPROVE_EXECUTION=yes`, an approved SHA-256, `proposal.json`, local Docker, GitHub CLI, and authenticated Git/GitHub access. It cannot publish or auto-merge without that explicit operator setup. **CI exercises only unit guards and syntax checks, not GitHub PR creation.** Read [M8 operation and security boundaries](docs/MILESTONE_8.md). The Forge/Rovo to worker action remains unconnected.
