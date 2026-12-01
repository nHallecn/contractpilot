# ContractPilot Forge integration (M7)

This is the first **Atlassian-native** entry point. It adds a read-only Jira issue-context panel and a Rovo agent action to retrieve factual issue context. They share validation and normalization, using Jira REST with the invoking user's permissions.

The agent **does not** run API contract tests, propose repository changes, create a GitHub PR, or trigger the standalone Docker worker. The product remains incomplete until those actions are integrated and independently verified.

## Registration and installation

Run from the `forge/` directory:

```bash
npm install
npm test
npm install -g @forge/cli
forge login
forge register
forge lint
forge deploy
forge install
```

`forge register` replaces the placeholder app ID in `manifest.yml`. An Atlassian Jira Cloud development site and enabled Rovo access are required. The Forge deployment **has not been verified**; this initial PR only adds source and offline pure-unit tests.

Open an issue and expand the ContractPilot issue context. In Rovo chat, find the ContractPilot agent and ask it to inspect an issue key. Confirm both paths return the same summary/status from Jira, and that issues inaccessible to the current user are rejected.

## Privacy and safety

No source files or credentials are sent from Forge. The Rovo action accepts an issue locator but Jira REST enforces access; no destructive scopes or commands exist. Descriptions are limited to 3,000 characters. Do not put secrets into Jira descriptions.

## Next

Tie a user-approved repository mapping and an independently verified contract report to a Jira issue. Only a hardened remote worker—not a Forge runtime or Rovo prompt—may execute patch candidates.
