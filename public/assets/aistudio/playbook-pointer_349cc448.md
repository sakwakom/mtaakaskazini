# Playbook Pointer — chat-only / free-plan workflow

> **How to use this file.** There is no filesystem the AI can read on a
> chat-only plan, so **you** are the loader. **Paste the entire block below
> as your first message in every new chat thread.** Then add one line
> describing your project, e.g. *"I'm building a SaaS billing dashboard on
> Next.js + Postgres."* That paste replaces the auto-load mechanism a repo
> tool would give you.
>
> **Do not paste the full playbook every thread** — it is large and will
> blow your context window and get skimmed. Pull only the section you need
> from `playbook-full.md` when a decision actually requires it (step 2
> below). The pointer alone covers the catastrophic cases.

---

## Paste block (everything below this line, every new thread)

I work against a build playbook. Here are the always-in-effect invariants.
Follow them on every turn. When a decision needs more detail, I will paste
the relevant rule from the full playbook; follow the rule's **Test**, not
just the prose.

**Before writing any feature, rule, or migration**, I will paste the
relevant section from the full playbook (build order, the rule for the
task, and the pre-launch checklist). If I have not pasted it and the task
touches money, access, identity, or state transitions, ask me to paste it
before writing code.

**Always-in-effect invariants (hold on every turn):**

1. **State in the database, never process memory.** No global stores, no
   module-level mutable arrays, no in-memory idempotency maps. (R-01)
2. **Persistence is honest.** Write functions return `{ ok, error }`. A
   success response reflects what actually happened — never return success
   for work not done. No empty `catch {}`. (R-03)
3. **Mutations are atomic.** State transitions use a conditional update
   (`UPDATE ... WHERE status='pending'`) and check the affected row count.
   Counters increment via `x = x + 1`, not read-then-write. (R-04)
4. **No fabricated data.** Seed/sync/import never invents outcomes or
   values. Missing data stays missing and is flagged. (R-14)
5. **Secrets from env, never in source.** App refuses to boot if a required
   secret is missing. No fallback literals. (R-27)
6. **Passwords hashed** with scrypt / bcrypt (cost ≥ 12) / argon2id,
   per-user salt. (R-28)
7. **Every mutating route** is CSRF-protected, authenticated, status-checked,
   capability-checked, and row-level-scoped — in that order, inside the
   try/catch. (R-46)
8. **Money in integer minor units.** No float math, no rounding mid-flow. (L-3)
9. **Idempotency keys** on every retriable mutating endpoint, DB-backed,
   inside the transaction. (R-50)
10. **Every outbound call has a timeout.** Retries bounded (≤ 3), exponential
    backoff + jitter, 4xx not retried. (R-47, R-48)

**When a bug or near-miss happens**, I will (a) append a dated entry to my
local `lessons-log.md` (context → root cause → rule emerged → test added),
(b) add a failing test that would have caught it then make it pass, and
(c) at the start of the next thread, paste the new log entries so you
carry them forward. If you spot a violation of an invariant above while
working, stop and tell me which rule you are about to break before
proceeding.

**Rule format.** Every rule in the full playbook is: `Rule` (MUST / MUST
NOT) + `Why` (the failure mode) + `Test` (runnable code that fails when the
rule is broken). A rule without a test is a TODO, not a rule.

---

## End of paste block

## On-demand pulling (you do this, not the AI)

When a decision comes up the pointer doesn't cover — e.g. *should the stats
endpoint aggregate in SQL or in app code*, *how should the submit flow
respond*, *is this PATCH generic or state-machine-bounded* — open
`playbook-full.md`, find the rule, and paste just that rule's block (Rule +
Why + Test) into the chat. Rule IDs are short (`R-49`) and survive context
better than prose; quote the ID back when the AI proposes something that
breaks it: *"R-49 says aggregate in SQL with a bounded window — redo it."*

## Thread-to-thread continuity

- **Pointer**: paste every thread (step above).
- **New lessons**: paste the new `lessons-log.md` entries at the start of
  the next thread, after the pointer.
- **Active rule context**: if mid-thread you move to a new area (e.g. from
  auth to billing), paste that area's rules then.

The AI's memory does not carry across threads on a free plan. You carry it.
