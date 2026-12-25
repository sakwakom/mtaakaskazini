# Lessons Log

**Purpose.** This is the append-only record of how the playbook grows. Every
production bug, near-miss, review finding, or new pattern discovered
produces one dated entry here. The playbook proper (`playbook-full.md`)
stays stable and authoritative; this log is where growth is visible and
traceable across chat threads.

**Append-only.** Never edit or delete a past entry. If an entry is later
found to be wrong, add a new entry that references it and corrects it. The
log is a history, not a draft.

**Chat-only note.** Because the AI's memory does not carry across threads,
paste any new entries from this log at the start of the next thread (after
the pointer). The full log does not need to be pasted every thread — only
the entries added since the last thread.

---

## Entry format

```
### YYYY-MM-DD · [category] · [one-line summary]

**Context:** What happened, where, under what conditions. Enough that a
reader who was not there can understand the situation.

**Root cause:** The specific failure mode, stated in general terms (no
project-specific names — the lesson must travel to any project).

**Rule emerged:** The rule ID(s) added or amended in the playbook, with the
one-line rule statement. If no rule was warranted, say why and what was done
instead (a test, a config change, a docs note).

**Test added:** The file path of the test that would have caught this, and a
one-line description of what it asserts.

**Status:** open / fixed / monitoring.
```

Categories: `bug` · `near-miss` · `review-finding` · `pattern` ·
`rule-amended` · `rule-retired`.

---

## When to add an entry

Add an entry whenever ANY of these happen:

- A production bug reaches users.
- A bug is caught in review or testing that would have reached production.
- A security, performance, or data-integrity issue is found in review.
- A new pattern is discovered that should become a rule.
- An existing rule is amended or retired.

Then follow the playbook's self-update protocol: add the rule (with a test)
to `playbook-full.md`, add a row to the rule index, add a checklist item,
and log the change in the playbook's change log.

**A new rule without a test is a TODO, not a rule.** Add the test or do not
add the rule.

---

## Entries

### 2026-12-10 · pattern · Initial blueprint established

**Context:** The playbook was authored as a universal greenfield-build
blueprint — 90 numbered rules (R-01 to R-90) plus 5 ledger rules (L-1 to
L-5), covering the data layer, domain modeling, state machines,
monetization, security, auth lifecycle, access control, ledger,
reliability, messaging, scale, API design, deployment, anti-abuse,
operations, client, privacy, disaster recovery, testing strategy, and
repository structure.

**Root cause:** None — this is the founding entry. The rules are
preventive, distilled from a broad set of failure modes (monetization logic
that lets customers extend access without payment; state machines bypassed
by generic PATCH endpoints; seed/sync processes that fabricate outcomes;
stats endpoints that scan full tables into memory; in-memory idempotency
that fails across instances; audit trails that record only method/path;
mocked test suites that pass while real defects hide; runtime data
committed to source control; and more). Each is restated as a
forward-looking imperative with a runnable test.

**Rule emerged:** R-01 through R-90 and L-1 through L-5. See the rule index
of the playbook for the full list.

**Test added:** Every rule ships with a `Test:` block in the playbook. The
meta-test asserts that no rule section lacks a `Test:` block.

**Status:** fixed.

---

> **Example entry below — illustrative, not a real event.** It shows the
> bug-capture pattern so you can see the shape an entry takes when a real
> incident occurs. Replace it (or delete it) once you log your first real
> entry.

### 2026-01-15 · near-miss · Stats endpoint scanned full table into memory

**Context:** During code review, a dashboard stats endpoint was found to
load all rows of a growing table into application memory to compute a count
and a sum, with no time-window constraint. The table was at ~50k rows in
staging and growing ~3k/week.

**Root cause:** Aggregation performed in application code instead of in SQL,
with no pagination or time-window bound. A full-table scan into memory is
fast on small data and invisible in dev, then degrades to OOM or multi-second
latency in production as the table grows — a classic "works in dev, fails in
prod" failure mode.

**Rule emerged:** No new rule — the playbook's existing rule against
scanning full tables into memory (aggregate in SQL with a bounded window)
already covers this. The near-miss is logged here to make the pattern
visible and to add a regression test that pins it.

**Test added:** `tests/rules/stats-bounded-window.test.ts` — seeds 10k rows
and asserts (a) the stats query includes a `WHERE` time-window clause, (b)
the endpoint returns in < 50 ms, and (c) no `SELECT *` without a `LIMIT`
appears in the query plan.

**Status:** fixed.

---

<!-- Append new entries below this line, newest at the bottom. -->
<!-- Remember: append-only. Never edit a past entry. -->
