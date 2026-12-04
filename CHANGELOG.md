# Changelog

Every user-visible change to the split-plan skill and its installer is recorded here.

Format, checked by `.github/scripts/changelog-section.js --check`:

- One `## [X.Y.Z] - YYYY-MM-DD` section per released version, newest first. The version matches `package.json` `version`.
- Inside a section, `### Features` and `### Fixes` with one `- ` line per change. Leave out a subsection that would be empty.
- Changes merged before their version is chosen go under `## [Unreleased]` at the top. To release, rename it to the new version and date, and set the same version in `package.json`.

The release workflow uses the body of the version's section, without its `##` heading, as the GitHub release description.

## [0.1.0] - 2026-12-04

### Features

- `SKILL.md`: plan a task too big for one short session as a plan folder, a README with the rules, shared result formats, a parts table, a status checklist and a handoff, plus one short part file per session.
- Facts are gathered and verified against the live source before they go into the plan, so no later session builds on a stale fact.
- Running a part: read the README, the part file and only the files it lists, do the steps in order, write results to files, tick Status, rewrite Handoff and stop.
- Changing a plan under way: finished parts keep their numbers, new parts are inserted as `03b`, and every change is recorded in Decisions.
- Advisor mode: when the agent can start new sessions and is told when they end, the session the person talks to starts every part, checks each result from the files and moves on until the plan is done, pausing only for approvals, blocked parts or open questions. Manual mode gives a one-line start message per part instead.
- Small context cost: the description is under 400 characters, and `SKILL.md` is a short router that sends each role to one reference file (`planning.md`, `running-a-part.md`, `advisor.md`, `changing-a-plan.md`), so a part session reads only the runner checklist.
- A "Fit this skill to your environment" table with a fallback for every capability, so the skill works in any agent that reads Agent Skills.
- Templates for the plan README and the part file, and references on sizing a part, running a part and the advisor loop.
- `scripts/validate_plan.js`: checks a plan folder against the templates (required headings, Parts table, part files and Status agree, filled Steps and Done when, Handoff fields, the start line, no Decision id used twice, no em-dash characters). Node 18 or newer, no dependencies.
- `examples/sample-plan/`: a made-up 5-part plan with part 1 finished, shipped with the skill so every install can be verified with the validator.
- npx installer `@shibbirweb/split-plan`: pick one or more agents (Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode) and project or user scope, or pass `--agents`, `--scope` and `--yes`. `--dry-run` and `--force` are supported, and nothing is written until every target passes its check.
