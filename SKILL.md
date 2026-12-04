---
name: split-plan
description: Plan a task too big for one short session as a plan folder - a README with the rules, the shared result formats, a parts table, a status checklist and a handoff, plus one short part file per session. Each part runs in its own fresh session and writes its results into shared files, so every session starts small with no loss of quality. Use this when the person asks to plan a big task (an audit, a multi-file feature, a migration, research across many sources), says "split this into parts", "plan this so each part runs in a new session", "keep the context small" or "write a handoff", or when a session is getting long and the work should continue in a new one. Also use it when a session is asked to continue or resume part N of an existing plan, to run every part of a plan one after another until it is done ("run all the parts", "keep going until the plan is done"), or to change a plan that is already under way. Not for work one session can finish, such as a bug fix or a one-file change.
license: MIT
compatibility: Works with any agent that supports Agent Skills. Node 18 or newer to validate a plan folder.
---

# Split plan

A long session pays for its whole history on every step, and once the history gets too long
the agent has to summarize or compact it, which loses detail. This skill replaces the long
conversation with a plan folder. Each session starts from files, reads only what its part
needs, writes its results back into files, and stops. Quality holds because every session
gets a short, verified brief instead of a long and lossy history.

There are three roles:

- **The planner** (sections 1 to 7) gathers facts, cuts the work into parts and writes the
  plan folder. It does not do the parts.
- **The runner** (section 8) is a fresh session that picks up one part, does it, records the
  result and stops.
- **The advisor** (section 10) is the session the person talks to. When it can start
  sessions, it starts each part in a new session, checks the result from the files and moves
  on until the plan is done, so to the person it feels like one session. Usually the planner
  becomes the advisor once the plan is written.

Section 9 is for any role when the plan has to change.

Skip this skill for work one session can finish comfortably (a bug fix, one file, a short
answer). A plan with one or two parts costs more to write than it saves.

## Fit this skill to your environment

This skill names capabilities, never one agent's tools. Check once what you have and follow
the matching column. Mention a missing capability only when it changes what the person gets.

| The skill needs | When you have it | When you do not |
|---|---|---|
| Writing files in the project | Write the plan folder directly. | Print each file in full with its path and ask the person to save them. Keep the formats exact so a later session can still read them. |
| Running a command (Node 18 or newer) | Run `node <skill dir>/scripts/validate_plan.js <plan folder>` after writing or changing a plan. | Check the folder by hand against section 6 and say in the reply that it was not validated. |
| Starting a new session with a brief | Advisor mode (section 10): start each part in its own new session yourself. | Manual mode: give the one-line start message in a code block for the person to paste into a new session. If you can only propose a session the person must accept, propose one for the next part only. |
| Being told when a session you started ends a turn | In advisor mode, wait for that notice, then check the part and move on. | Start the part, then ask the person to say "next" when it finishes, and check it then. Never poll it or guess its result. |
| Sending a follow-up to a session you started | Send a failed check or the person's answer to the part's session, which still has the context. | Start the same part again in a new session and put the failed check or the answer in its brief. The plan files hold the state, so nothing is lost. |
| Asking a question and waiting | Ask before cutting parts when scope or base is unclear: which branch, which repository, what is out of scope. | Take the most likely reading, record it as a dated Decision marked "assumed", and list it under Open questions in Handoff. |
| Reading the live source (version control, the ticket or issue tracker, the database or service a fact comes from) | Verify each fact there before writing it, and record where and when. | Ask the person to paste it, or write it under Known facts as "unverified" so the part that needs it checks it first. |

`<skill dir>` is the folder holding this `SKILL.md` (for example `.agents/skills/split-plan`
or `.claude/skills/split-plan`). Resolve it once and use the full path.

## Where the plan goes

Use the project's own plan folder when it has one (the project instructions file may name
it, or look for an existing `docs/plan/`, `plans/` or similar). Otherwise use
`docs/plan/<task-id>/`, where `<task-id>` is the ticket key or a short slug such as
`multi-currency`. One folder per task:

```
docs/plan/<task-id>/
  README.md                 rules, base, formats, parts, status, decisions, handoff
  part-01-<slug>.md         one file per session
  part-02-<slug>.md
  <results>.md              shared result files the parts fill in
```

Part files are numbered with two digits so they sort in run order.

## 1. Gather and verify facts

Every later session trusts the plan without re-checking it, so a wrong fact in the plan is
copied into every part. Spend the effort here.

- **Read the whole request.** The ticket, every comment oldest to newest, linked documents.
  Later comments often overrule the description; note what was superseded.
- **Verify against the live source**, not a local copy. Fetch first, then read the branch
  that is actually deployed or being worked on. Example: a security audit plan read a local
  branch that was weeks behind and concluded a sanitizing library was missing. Every part
  would have chased a finding that did not exist. Reading the freshly fetched remote branch
  showed the library had been merged two days earlier.
- **Record where and when** for each fact: `path:line`, the commit id, the date you read it.
  A later session can then tell whether the fact may have drifted.
- **Fill the base**: repositories, branches, commit ids, environments, the date. This is what
  every part reads from, so it must be one unambiguous place.
- **Mark what you could not verify** as unverified and hand it to the first part that needs
  it, instead of guessing.
- **Ask now.** Questions about scope are cheap before the parts exist and expensive after.
  Record each answer as a dated Decision.

## 2. Cut the parts

A part is one coherent output that one session can finish and review: a filled column in a
results table, a set of files, one section of a document, one migration with its tests.

- **Order by dependency.** Each part may use only the results of earlier parts. Number them
  in run order (1, 2, 3); the runner never jumps ahead.
- **Split rather than overload.** When a part has more than about eight steps, reads more
  than a handful of large files, or produces two unrelated outputs, cut it in two. Two short
  sessions cost less than one that runs out of room halfway.
- **Mark a clean stop point** in any part that may need two sessions: a named place (for
  example "after the rows for modules A to M are written") where the work can stop and the
  next session can resume without redoing anything.
- **Put checks last.** A part that confirms, reviews or tests the earlier results goes at the
  end, so it sees everything.
- **Aim for 3 to 12 parts.** More than that usually means the parts are too small to be
  worth a session each; merge neighbours with the same inputs.

`references/sizing.md` has the signs of a part that is too big and a worked example.

## 3. Write the README

Start from `assets/readme-template.md`. The README is the one file every session reads, so
it holds everything that is true for all parts and nothing that only one part needs. Keep
these headings, in this order:

1. **Title and goal line**: `# <task-id> <short title>`, then one or two sentences on what
   the whole plan delivers and what it does not (for example "findings only, fixes are
   separate tickets").
2. **How to start a part**: the one-line start message in a code block, with a literal `N`
   where the part goes (`Continue <task-id> part N from <plan folder>/README.md.`), then
   what the session does with it (read README, read its part file and only the files it
   lists, do the steps, write results, tick Status, rewrite Handoff, stop and start its last
   message with the end report line from section 8, step 7). When an advisor will run the
   plan, say so above the line.
3. **Base**: a table of repositories, branches, commit ids and dates from section 1, plus
   anything a session must never read (a stale local branch, an old export).
4. **Rules for every part**: the constraints every session obeys: read-only or not, which
   environments it may touch, data it must not print, commands it must not run, how to quote
   code. Short bullets. This is how a fresh session learns the house rules without the
   original conversation.
5. **Shared result files**: a table of each file, the parts that write it and what it holds,
   then the exact row or entry format for each (section 5). Write "None" with the reason
   when the output is the code itself.
6. **Parts**: a table with Part, File and Output columns (add a Source column when parts map
   to ticket steps). When two parts can run at the same time (no shared files, neither
   needs the other's result), say so in one line under the table; otherwise an advisor runs
   them one at a time.
7. **Status**: one checkbox per part (`- [ ] Part 2 data model`), in the same order as the
   Parts table, plus a first ticked line for the plan itself. A finished part is ticked with
   its date: `- [x] Part 2 data model (2026-01-17)`.
8. **Decisions**: `D1 (<date>): <decision>. Reason: <why>.` One line each, never renumbered.
9. **Handoff**: Done, Left, Decisions, Files, Open questions. Each runner replaces this
   section when it ends.

## 4. Write the part files

Start from `assets/part-template.md`. A part file is the whole brief for one fresh session,
so it must make sense to a reader that has seen only the README. Keep these headings, in this
order:

1. **Goal**: one or two sentences on the output and what is deliberately left to later parts.
2. **Read first**: the README plus only the files this part needs (earlier result files,
   specific source files). A short list is the point: every extra file is context the
   session pays for.
3. **Known facts**: what the planner or an earlier part already verified, each with
   `path:line` or a commit id and a date. "None yet." is a valid entry. This saves the
   session from rediscovering facts and tells it what to re-check if the base moved.
4. **Steps**: a numbered list, in order, each step a concrete action with the command or
   search to run when there is one. Mark the clean stop point if the part has one.
5. **Done when**: checkable conditions (counts match, every row has a value, tests pass),
   not "looks complete".
6. **Review before ending**: a short spot check (re-read a few results against the source),
   then tick the part in README Status and rewrite README Handoff.

## 5. Shared result files

Results go into files, never only into the chat. The chat disappears with the session; the
files are what the next session starts from.

- **Fix the format in the README** before any part writes to the file: the columns of a
  table row, or the fields of an entry, with a one-line meaning for each. Parts written by
  different sessions then match, and a later part can fill in a column an earlier part left
  empty.
- **Give stable ids** (R01, R02 or F01, F02). Once given, an id never changes and is never
  reused, even when an entry turns out to be wrong; mark it dropped with the reason instead.
  Other files and later parts refer to those ids.
- **One entry per root cause** where it applies: when several rows share one cause, they
  share one entry and point to it.
- **Write as you go.** A session that writes its results at the end loses all of them if it
  stops early; one that writes each row as it finds it loses nothing.

## 6. Validate

Run `node <skill dir>/scripts/validate_plan.js <plan folder>`. It checks that the README and
every part file have the required headings, that the Parts table, the part files and the
Status checklist agree, that Steps and Done when are not empty, that Handoff has its fields,
that the start message is present, and that no file uses an em-dash. Fix the plan until it
prints `OK`.

Without a shell, check the same list by hand.

## 7. Hand over

- Give the person the one-line start message for part 1, for example:

  ```
  Continue multi-currency part 1 from docs/plan/multi-currency/README.md.
  ```

- When you can start sessions yourself, become the advisor (section 10) and start part 1
  in a new session, unless the person asked to run the parts themselves. If you are not
  told when that session ends, ask the person to say "next" when it has finished.
- When you can only propose a session that the person must accept, propose exactly one, for
  part 1, with that line as its brief. Do not start or propose several parts at once: a
  later part may need an earlier result.
- Never do part 1 in this session. That would carry the whole planning conversation into
  the first part and defeat the purpose. Without advisor mode, stop here.

## 8. Running a part

For a fresh session given the one-line start message. `references/running-a-part.md` has the
checklist and examples of a good and a bad Handoff.

1. **Read the README**, Handoff first: it says what the last session finished, left or
   decided, and may change what this part does. If Status shows an earlier part unticked,
   say so and ask whether to finish it first instead of skipping ahead, unless the README
   marks the two parts as able to run at the same time.
2. **Read the part file and only the files under Read first.** Resist reading earlier
   sessions' transcripts or unrelated files; the plan is designed so you do not need them.
3. **Check the base** when the part touches source: fetch, compare with the Base table, and
   note any drift in the results instead of silently using a different base.
4. **Do the steps in order**, writing results into the shared files as you go, in the fixed
   format. If a step turns out wrong or impossible, do not improvise a different plan: record
   what you found, add a Decision if the person agrees, and continue with what still holds.
5. **Check Done when.** State plainly whether the part is done or partly done, and what is
   left.
6. **Review**: run the spot checks, tick the part in Status (only when Done when holds),
   and rewrite Handoff with Done, Left, Decisions, Files and Open questions.
7. **Stop.** Never start the next part yourself, in this session or a new one, even when
   there is room left. Start your last message with one line, `Part <id> done: <one fact>`
   or `Part <id> blocked: <reason>`, so whoever reads it can act without reading the rest.
   When an advisor started you (your brief says not to start or offer the next part), that
   line is all it needs. Otherwise also give the start line for the next part, or offer one
   session for it; after the last part, say the plan is done and what is left for the person.

When an advisor started you and you need the person's answer, do not wait or guess: stop
with `Part <id> blocked: <the question>`. The advisor asks the person and sends you the
answer.

If the session gets long before the part is done, stop at the clean stop point (or the end
of the current step), write Handoff with "stopped after step N" and what remains, leave the
part unticked, and end with `Part <id> blocked: stopped after step N, continue this part in
a new session`. Give the start line to continue the same part.

## 9. Changing the plan

Plans change: a part finds something that needs its own part, or a part turns out to be
unnecessary.

- **Never renumber finished parts.** Results, ids and Handoff notes refer to part numbers.
- **Insert with a letter**: a new part between 3 and 4 is `3b`, file `part-03b-<slug>.md`,
  with a row in the Parts table and a checkbox in Status at that position. The next one
  after it is `3c`. Only the file name pads the number (`03b`); the Parts table, Status,
  the start message and the end report line all say `3b`.
- **Drop a part by marking it**, not by deleting it: tick it in Status with "dropped" and the
  reason, and keep the file.
- **Record every change in Decisions** with the date and why, so the next session
  understands the plan it is reading.
- **Validate again** after any change.

## 10. Advisor mode: run the whole plan

The advisor is the session the person talks to. It starts every part in a new session,
checks each one from the files and moves on, until the plan is done. The person sees one
conversation with a line of progress per part; each part still gets a fresh, small session.
`references/advisor.md` has the loop as a checklist, a sample brief, sample progress lines
and the pause list.

**When to use it.** It needs two capabilities: starting a new session with a brief, and
being told when that session ends a turn (see "Fit this skill to your environment").

- Both: advisor mode, as below.
- Can start sessions but is not told when they end: start each part the same way, then ask
  the person to say "next" when it has finished, and check it then.
- Cannot start sessions: manual mode. Give the one-line start message per part.

**The loop.** After the plan is written and prints `OK` from the validator:

1. **Start part N** in a fresh session with a short brief: the one-line start message, "do
   the part, stop when Done when holds, do not start or offer the next part", the plan's
   write limits (folders it may write, commands it must not run), and the end report line
   it must start its last message with.
2. **Wait for the end notice.** Never poll the session and never guess its result. Until the
   notice comes, the part is running, whatever it looks like. If its last message does not
   start with the end report line, the part has not finished: when that message asks a
   question, treat it as blocked; otherwise send one follow-up asking it to finish or to
   report blocked.
3. **Check the part from the files, not from its report.** A report says what the session
   believes; the files say what is true. Check that the part is ticked in Status, Handoff is
   rewritten for this part, every file the Parts table names as output exists and is not
   empty (for an output described in words, the files Handoff lists), the validator still
   prints `OK` on the plan folder, and one or two facts the part wrote hold up against
   their source.
4. **Passed:** tell the person in one line, `Part N done: <one fact>. Starting part N+1.`,
   then start part N+1.
5. **Not passed:** send a follow-up to the same session, which still has the context, saying
   exactly which check failed. If it fails a second time, pause.
6. **Last part passed:** give a short summary of the whole plan: what was delivered, where,
   and what is left for the person (pushes, approvals, follow-up tasks).

**Pause and ask** one question, then resume on the answer (send it to the part's session if
the part is not finished, otherwise start the next part), when:

- a part needs the person: an approval, a commit or push, a write to an outside system, a
  step only they can run, a login or a console check;
- a part ends with `Part <id> blocked`, except "stopped after step N, continue this part in
  a new session": then start the same part again in a new session without asking;
- a Handoff lists Open questions other than "none";
- a part reports something urgent, for example a critical security finding;
- a part fails its check twice;
- the plan itself must change (section 9).

**Keep the advisor small.** Never do a part's work yourself, not even a quick fix after a
failed check: send it back to the part's session. Read only what a check needs (Status,
Handoff, the named outputs, the one or two facts you spot check), never a part's whole
transcript. That is what keeps your own context small across a long plan. If your own
session still gets long, stop after a part passes; Status and Handoff hold all the state,
so a new advisor can take over from the README alone.

**One part at a time.** Run parts at the same time only when the README marks them
independent: no shared files, and neither needs the other's result. The default is one at
a time, in the order of the Parts table. Parts running at the same time still both edit
README Status and Handoff, so tell each in its brief to re-read the README just before
writing and to add its own lines to Handoff instead of replacing the other part's.

**End report.** Every part session starts its last message with `Part <id> done: <one fact>`
or `Part <id> blocked: <reason>` (section 8, step 7). Act on that line, then check the files.

**Host limits.** Some hosts cap how many sessions or automatic continuations run with no
message from the person. When the chain stops for that reason, say so in one line, with the
part you were about to start, and continue when the person says "continue".
