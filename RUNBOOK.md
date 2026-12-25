# Omnidash — runbook

## Current environment

Stage 1A checked public sources from a cloud environment. Windows 11 is the intended development host. Only documentation has been committed so far. This is the full Omnidash development repository; application source code, tests, versioned configuration, build and deployment assets will be tracked here as development proceeds. No verified runtime, dependency versions, container, credentials, test commands, deployment target or local checkout exist yet. Do not interpret planned Python/TypeScript/Docker choices as functioning software.

## Initial orientation

Inspect the repository and read [HANDOVER.md](HANDOVER.md) and [AGENTS.md](AGENTS.md). Once implementing on a local machine, inspect the actual branch/working tree before writing or pulling; never overwrite the human's uncommitted changes.

To obtain the Omnidash repository on a machine with Git, if desired:

```sh
git clone https://github.com/christhornton555/omnidash.git
cd omnidash
git status --short --branch
git log -1 --oneline
```

These are standard Git commands, not a tested local installation. If a checkout already exists, inspect it instead of cloning anew.

## Runtime, tests and recovery (pending Stage 1)

Record exact supported prerequisite versions, dependency install/start/stop commands, local entry URL, test commands, safe configuration examples and container workflow only once verified. Document which tests use offline fixtures and which exercise live upstream services. Configuration must keep real credentials outside Git, never in client-side bundles. Establish bounded cache retention and graceful data-source failures, with no automatic external deployments.

Before claiming a release works, verify the committed revision and actual running artefact, and record the result in the handover. Keep reproducible instructions here, not duplicated inside chat prompts.
