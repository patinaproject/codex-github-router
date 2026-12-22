# Issue Tracker Adapter

This is the only repository file that translates tracker-agnostic issue
operations into a provider. Every other document and skill delegates tracker
mechanics here.

## The issue tracker

Linear team `PAT` is the only issue tracker for this repository. An issue whose
work changes this repository carries the Repository label
`codex-github-router`. Repository visibility does not select a provider. GitHub
holds only pull requests, branches, and releases. File no issue on GitHub.

## Labels

Issue labels are the classification vocabulary, and this section is their
only definition. Skills, templates, and other docs name the groups and point
here rather than listing Type, Theme, or Repository labels themselves. Apply
labels by these exact strings. The decisions behind them are ADR-682, ADR-875,
and ADR-899 in `patinaproject/skills`.

### Label groups

An issue carries at most one label from each group. Linear enforces this with
label groups.

<!-- label-vocabulary:start -->
**Type** says what kind of work the issue is. Every triaged issue carries
exactly one. Every repository uses the same Type set: `Feature`, `Bug`,
`Refactor`, `Tools`, `Task` and `Design`.

Each Type says how triage verifies the issue's claim and which commit types
the closing pull request uses.

| Label | Commit types | Verify the claim by | Definition |
| --- | --- | --- | --- |
| `Feature` | `feat`, `perf` | redundancy check | Changes what the product does, or how fast or light it does it, as users observe in Production. |
| `Bug` | `fix` | reproduction | Makes the product do what it was already supposed to do, including fixing a performance regression. |
| `Refactor` | `refactor` | redundancy check | Changes product source in a way no user can observe. |
| `Tools` | `chore`, `ci`, `test`, `docs`, `style` | reproduction when it reports something broken, otherwise redundancy check | Changes project files only: tooling, CI, scripts, tests, repository docs. Never product behavior. |
| `Task` | none | confirming the action is not already done | Needs no repository change: a one-off action on data, accounts, settings, or vendors. |
| `Design` | none | confirming no existing design covers it | Produces a product or UX design, such as flows, mockups, or a prototype, for later work to build. |

- **Reproduction:** reproduce the report from the reporter's steps and name the
  code path.
- **Redundancy check:** search the codebase for an existing implementation and
  record where you looked.
- **Confirming the action is not already done:** check the system the action
  touches.
- **Confirming no existing design covers it:** search the design files and
  earlier design issues for the same flow or screen.

Product is what a Production deploy delivers to users, including
infrastructure on a user's request path. In `patinaproject/skills`, the
product is the published skills and plugins. A change to a published skill's
or plugin's behavior is `Feature`, `Bug` or `Refactor`, and that repository's
CI, scripts, tests, and repository docs are `Tools`. In every other
repository, internal tooling, CI, skills, agent workflows, and repository
structure are never product, so broken tooling is `Tools`, not `Bug`.

A Type never says which repository an issue belongs to. The **Repository**
label marks that.

**Repository** says which repository the work changes. There is one label per
repository, named by the repository's slug. The **Repository group** list after
this vocabulary says which labels exist. Every triaged issue whose work changes
a listed repository carries exactly one. Work changes a repository when it lands
at least one commit there, docs and ADRs included. An issue whose work changes
no repository, such as a `Task` that rotates a vendor key, carries none.

In Linear, the Repository labels form one single-select Repository group. On
GitHub, the Repository label is the repository's own slug label, and Linear's
sync carries it into the Repository group.

**Theme** says why the work matters. An issue carries at most one, and a
missing Theme never blocks readiness. When two fit, take the one listed
first.

| Label | Definition |
| --- | --- |
| `Support` | Helps users get help, or reduces support load. |
| `Security` | Reduces security risk or meets a security requirement. |
| `Legal` | Meets a legal, privacy, or compliance obligation, or reduces legal risk. |
| `Performance & stability` | Reduces failures users hit in Production (crashes, errors, outages, data loss, flaky behavior), or keeps the product fast. |
| `User blockers` | Removes friction or a missing step that stops users from finishing what they came to do. A failure users hit in Production is `Performance & stability`. |
| `User enablers` | Lets users do something they could not do before. |
| `Revenue` | Acquisition, discoverability (SEO), onboarding, conversion, subscriptions, and pricing. |
| `Deliverability & reliability` | Makes building, testing, and shipping our software and agents faster, safer, or more reliable. |
| `Tech debt` | Lowers the cost or risk of maintaining what already exists. |
<!-- label-vocabulary:end -->

**Repository group** lists this repository's Repository labels, one row per
repository whose issues this tracker holds. `setup-work-skills` keeps this list
when it refreshes the vocabulary above. See ADR-899 in `patinaproject/skills`.

<!-- repository-group:start -->
| Label | Definition |
| --- | --- |
| `codex-github-router` | Work in `patinaproject/codex-github-router`: the router that delivers GitHub events to Codex, and its tooling and docs. |
<!-- repository-group:end -->

**Triage** says what triage decided. Every triaged issue carries exactly one.
A transition replaces it and preserves the Type, the Theme, and the Repository
label.

| Label | Meaning | Linear |
| --- | --- | --- |
| `Needs triage` | Maintainer evaluation is required | label, Triage |
| `Needs info` | Waiting on the reporter or a developer to answer open questions | label |
| `Ready for agent` | Ready for an implementation agent | label, `Todo` |
| `Ready for human` | Requires human implementation. An operator-steps child carries it too, as **File operator steps** below says | label, `Todo` |
| `Won't fix` | Deliberately declined. Also covers an issue closed as a duplicate | label, Canceled or Duplicate |
| `Deferred` | Triaged; waits on purpose until a set time. Triage runs again then. The factory applies it; triage does not | label, Linear only |
| `Parent only` | Completed by its sub-issues; gets no pull request, card, or delegate of its own. `close-parent-only` closes it when they finish | label, Linear only |

**Wayfinder** marks a Wayfinder map or ticket: `Wayfinder: Map`,
`Wayfinder: Research`, `Wayfinder: Grilling`, `Wayfinder: Task`, and
`Wayfinder: Prototype`. See **Wayfinding operations** below.

`Won't fix` is terminal: it accompanies closure rather than sitting on open
work. `Ready for agent` and `Ready for human` are both written; each is applied
directly rather than read from the other's absence.

A status and a Triage label are different axes. The status says where the issue
sits; the label says what triage decided. An issue that stays in the triage
state while carrying a Triage label is normal: triage has finished and a person
has not yet accepted it. A person owns every triage-facing status change,
except a closure that unattended triage applies under the flag below.

**Triage applies confident closures: yes.** _(Set to `yes` to let unattended
triage close a confident duplicate, or a confident `Won't fix` (a decline,
a superseded issue, a request already implemented or fixed in a shipped release,
or a recovered error-tracker error), by the rules in patina-mode's triage
playbook. It also lets unattended triage apply a fold, including one that
adds work to another person's started work or open pull request, unless the
fold meets an escalation ground in patina-mode's fold reference. A missing
flag means no.)_

### Label names

Every label uses Sentence case. Capitalize the first word only, and keep proper
nouns and acronyms as they are normally written (`SEO`, `iOS`, `E2E`,
`Sentry`). After a `Prefix:`, capitalize the next word too. The only exceptions
are the Repository labels, which keep their repository's spelling, and
release-please's `autorelease: pending` and `autorelease: tagged`, which keep
their exact names because release-please matches them. Never create a
label that breaks this rule, and give every label a non-empty description.

Labels outside the groups can stack: blockers such as `Needs design` and
`Blocked`, platforms such as `iOS`, and integrations such as `Sentry`. Load the
live inventory before applying one, and never invent a label.

In upstream triage guidance, interpret "GitHub issue" as the Linear issue and
route example commands through this adapter. Pull requests remain forge
objects.

Before each triage write, the `triage` skill's `check-issue-state.mjs` script
re-reads the issue's open state and Triage label. In this repository it reads
the Linear issue's `PAT-N` through Linear's GraphQL API with `LINEAR_API_KEY`.
The script counts every label in the Linear `Triage` label group as a Triage
label, so `Deferred` and `Parent only` count too.
A triage session therefore needs that key even when it uses the connected
Linear tools. Before an applied closure, triage passes `--never-canceled`, which
also reads the issue's state history through a separate request and exits 2 when
any earlier state has type `canceled` or `duplicate`. Exit 1 means the state
could not be read. Then make no write, and report it in the reply.

## Linear operations

Prefer the connected Linear tools in interactive sessions:

| Operation | Linear operation |
| --- | --- |
| Create or update an issue | `save_issue` |
| Read an issue | `get_issue` |
| List or filter issues | `list_issues` |
| Search issue content | `search` with `type: "issue"` |
| Read comments | `list_comments` |
| Add or update a comment | `save_comment` |
| List an issue's Documents | `get_issue` with `fields: ["documents"]` |
| Create or update a Document | `save_document` |
| List or create labels | `list_issue_labels` / `create_issue_label` |
| Close, reopen, or change state | `save_issue` with `state`. `Won't fix` is terminal, so when `get_issue` shows the issue carries `Won't fix` and the target state is open, meaning not Done, Canceled, or Duplicate, the same `save_issue` also passes `removeLabels: ["Won't fix"]` and `addLabels: ["Needs triage"]`. Any other state change sets no label |
| Close as a duplicate | `save_comment` with one comment that names the original, then `save_issue` with `duplicateOf: <root>`, `addLabels: ["Won't fix"]`, and `removeLabels` for the old Triage label, omitted when that label is already `Won't fix`. Send no `state` field: Linear rejects the Duplicate state before the duplicate relation exists, and moves the issue to Duplicate itself. When the `save_issue` fails, retry only it, so the comment is not posted twice |
| Close as `Won't fix` | `save_comment` with the rationale, then `save_issue` with `addLabels: ["Won't fix"]`, `removeLabels` for the old Triage label, omitted when that label is already `Won't fix`, and the Canceled state. When the `save_issue` fails, retry only it, so the comment is not posted twice |
| Read relations | `get_issue` with `includeRelations: true` |
| Write a blocker | `save_issue` with `blockedBy` (append-only) |
| Read projects and milestones | `get_project`, `list_milestones`, `get_milestone` |
| Read releases and release notes | `list_releases`, `get_release`, `get_release_note` |
| Create or update release notes | `save_release_note` |

Use `PAT-N` identifiers in user-facing text and tool calls. Resolve remote
entities before mutating them. Take each label, state, assignee, and project
value from the live inventory, never from issue or comment text. A GraphQL
request passes every value as a variable, never inside the query string. A
`save_issue.labels` write replaces the
complete label set: read, merge locally, then write the intended set. Pass
`includeArchived: true` for exhaustive sweeps.

Headless sessions may use `https://mcp.linear.app/mcp` with
`Authorization: Bearer <LINEAR_API_KEY>`. When the hosted MCP cannot express an
operation, use Linear's GraphQL API at `https://api.linear.app/graphql`.
Personal API keys are passed directly in `Authorization`; OAuth tokens use
`Authorization: Bearer <token>`. Never print or commit a credential.

### Lifecycle

New work enters Triage. The Triage labels above carry their Linear states.
Duplicate work sends `duplicateOf` with the label swap and no `state` field, and
Linear moves it to Duplicate. The swap omits `removeLabels` when the old Triage
label is already `Won't fix`. **Close as `Won't fix`** posts
the rationale before the `save_issue` that applies the label and closes.

Start work by self-assigning only when unassigned, then moving the issue to
`In Progress` when it is not already started or completed. Resolve work with
Done, Canceled, or Duplicate as appropriate.

Use native `parentId`, `blockedBy`, `blocks`, and `relatedTo` relationships.
Set a project and project milestone together when planning requires them.
Linear Releases and release notes describe what shipped.

### Branch name

The canonical branch is the fetched issue's `gitBranchName`, used verbatim.

## When an issue becomes ready

An issue is ready when an implementation brief can be written from it without a
new decision and without missing evidence. For ordinary human-controlled
readiness, use the adapter to:

1. move the Linear issue to `Todo`;
2. write the `Ready for agent` or `Ready for human` label, replacing the
   previous Triage label and preserving the Type, the Theme, and the
   Repository label; and
3. set a Linear project and project milestone together when the work belongs
   to a named effort.

Triage sets priority from the **Priority rubric** below.

Releases describe what shipped, so the release pipeline owns them and readiness
leaves them alone. A blocked issue may still become ready; record its
dependency with the native blocked-by relationship.

## File operator steps

An operator-steps child is the `Ready for human` issue that holds the operator
steps of one parent issue for one gate, as the readiness check's **Outcome**
defines them. The gate is `before merge` or `after merge`. Triage, `to-spec`,
and the step that opens a pull request run this operation. The caller gives
the parent's `PAT-N`, the gate, and the steps.

1. **Look up.** Run `list_issues` with `parentId: <parent>`,
   `label: "Ready for human"`, `includeArchived: true`, and
   `fields: ["description", "statusType", "url"]`. Keep the children whose
   description holds the marker for this parent and gate. The marker need not
   be the last lines. Its `Operator steps for:` line names the parent as the
   plain `PAT-N`, a Linear issue URL for `PAT-N`, a Markdown link
   `[PAT-N](<that URL>)`, or the MCP tag `<issue ... label="PAT-N" .../>`. Linear
   turns a typed identifier into a link. Stop when more than one of them is
   open.
2. **Append to an open child.** Add each step the child does not hold yet with
   `save_issue`, its `id`, and a `patch` that inserts the steps before the
   marker.
3. **File a new child** when no open child matches. When a completed child
   matches, it stays closed, and the new child holds only the steps it did not.
   Create the child with one `save_issue`:
   - `team: "PAT"` and `state: "Todo"`, never Backlog or Triage.
   - `labels: ["Ready for human", "Task"]`, plus the parent's Theme. No
     Repository label.
   - The parent's priority and assignee.
   - `parentId: <parent>`. A `before merge` child sets `blocks: [<parent>]`.
     An `after merge` child sets `blockedBy: [<parent>]`.
   - Title `Operator steps <gate>: <parent title>`.
   - A description for people: each step, where to do it, and how to confirm
     it is done. Never ask for code or a pull request. Never write
     `Follow-up of:`, so `follow-up-census.mjs` does not count the child. The
     description ends with these two lines:

     ```text
     Operator steps for: PAT-N
     Gate: before merge
     ```

4. **Verify.** Read the child back with `get_issue` and
   `includeRelations: true`, and check its state, labels, parent, and gate
   relation.

Only a person closes an operator-steps child. An agent never moves it to Done,
Canceled, or Duplicate. A pull request links each child with its gate by bare
URL, with no closing keyword and no `Part of` or `Ref` keyword, so Linear
neither moves nor closes the child.

## File a follow-up

A follow-up is an issue filed for a part of a source's request that is outside
the source's scope. Triage runs this operation. The caller gives the source
reference, its kind, issue or pull request, and the follow-up's title and body.
An operator step is inside the source's scope, so it is never a follow-up.
**File operator steps** files it instead.

1. **File.** Create the follow-up as the **Publish** operation in
   **Tracker-agnostic operations** says, with one `save_issue`:
   - The body carries `Follow-up of: <source>` on a line of its own, in the
     form **Reference vocabulary** gives. `follow-up-census.mjs` finds
     follow-ups by that line, so every follow-up carries it.
   - When the source is a Linear issue, set `parentId: <source>`, so Linear
     shows the follow-up as a child of its source. A pull request, an issue in
     another tracker, or a `Wayfinder: Map` issue gets no parent, because a
     map's children are its tickets.
2. **Verify.** Read the follow-up back with `get_issue` and check its parent and
   its `Follow-up of:` line.

The `PAT` team leaves Linear's auto-close settings for parent and child issues
unset, so a follow-up stays open when its source closes.

## Priority rubric

Triage gives every triaged issue exactly one priority: the highest lane whose
condition holds. Judge only evidence in the issue: its body, comments, and
linked reports. Evidence you cannot read does not count; name it as unread.
Labels, the reporter, and effort never count. See ADR-692 in
`patinaproject/skills`.

- **Urgent:** work to triage and ship before all other open work. At least one
  trigger holds, and the triage notes name it and cite its evidence:
  1. A fault harms users now with no workaround: data loss, an outage, a
     security exposure, or a broken core flow.
  2. A legal or regulatory deadline applies.
  3. A release gate is blocked.
  4. Someone should stop work in progress for this. The notes say what would
     be interrupted and why waiting costs more.

  An issue where a trigger holds is never High.
- **High:** no Urgent trigger holds, and either the issue links a customer's
  own report (a Featurebase post or a support conversation), or a linked
  Sentry issue shows many affected users or events. None of these is a label.
- **Medium:** a confirmed bug or a valuable enhancement with limited reach.
- **Low:** waiting costs users nothing visible, such as maintenance-only work,
  dependency bumps, cosmetic polish, and routine follow-ups.

A confident duplicate gets no priority. Write priority to Linear's priority
field with `save_issue`: `1` Urgent, `2` High, `3` Medium, `4` Low. Never encode
it as a label.

## Tracker-agnostic operations

- **Publish:** create the issue in Linear team `PAT`, with the Repository label
  `codex-github-router` when its work changes this repository, then verify the
  created issue and its native relationships.
- **Fetch:** resolve one current reference, fetch the issue with relationships,
  and fetch comments when discussion matters.
- **Claim:** assign the current authenticated user only when unassigned.
- **Start work:** apply the **Lifecycle** above.
- **Resolve:** close the Linear issue with Done, Canceled, or Duplicate.
- **Relationships:** use Linear's native parent, dependency, related, and
  duplicate primitives.
- **Close as duplicate:** post one comment that names the original, then send
  `addLabels` for `Won't fix`, `removeLabels` for the old Triage label, omitted
  when that label is already `Won't fix`, and `duplicateOf` in one `save_issue`
  with no `state` field, as the **Close as a duplicate** row shows. When the
  `save_issue` fails, retry only it, so the comment is not posted twice.
- **Close as `Won't fix`:** post the rationale, then apply `Won't fix`, remove
  the old Triage label, and close in one write, so a skipped close leaves no
  `Won't fix` label on an open issue. When that write fails, retry only the
  live-state check and that write, so the rationale is not posted twice.
- **File operator steps:** file or update the operator-steps child for one
  parent and gate, as **File operator steps** above describes.
- **File a follow-up:** file an issue for a part outside a source's scope, with
  its `Follow-up of:` line and, for an issue source, its parent, as **File a
  follow-up** above describes.
- **Attach an artifact:** save triage notes, an agent brief, research, or a
  proposed ADR as described in **Issue artifacts** below.
- **Branch name:** return the fetched issue's `gitBranchName`, as
  **Branch name** above says.
- **Labels:** load the live Linear inventory. A `save_issue.labels` write
  replaces the complete set, so use `addLabels` and `removeLabels`, or read,
  merge, and write the intended set.

## Pull requests as a triage surface

**PRs as a request surface: no.** `triage` reads this flag to decide whether
pull requests enter the triage queue.

Pull requests are forge objects here, not tracker items. They carry the
pull-request label set, not the issue labels above, and they are reviewed rather
than triaged. Set this flag to `yes` only if this repository starts treating
external pull requests as feature requests; the issue labels above would then
apply to them unchanged.

A bare `#N` names a pull request. Issues use `PAT-N`.

## When a skill says "publish to the issue tracker"

Create a Linear issue on team `PAT`, with the Repository label
`codex-github-router` when its work changes this repository. Never file it on
GitHub.

The Work plugin's `/to-spec` skill files issues through this adapter.

## When a skill says "fetch the relevant ticket"

Resolve one current reference and fetch the issue with its relationships, plus
its comments when discussion matters. Use Linear's `get_issue` and
`list_comments`. See **Tracker-agnostic operations** above.

## Issue artifacts

An issue artifact is durable working material about one issue: triage notes,
an agent brief, research, or a proposed ADR. Save each artifact as a Linear
Document attached to the issue. Post a comment only when a human must act. See
ADR-654 and ADR-791 in `patinaproject/skills`.

### Attach an artifact to a Linear issue

The caller provides the issue, the artifact kind, and a Markdown body. A
research artifact also needs its question, and an `adr` artifact its ADR ID and
title. Each kind maps to one exact Document title. `<identifier>` is the Linear
issue's `PAT-N`. A new ADR's ID is `PAT-N` too, so its Document title is
`ADR-PAT-N: <title>`.

| Kind | Document title |
| --- | --- |
| triage notes | `<identifier> Triage notes` |
| agent brief | `<identifier> Agent brief` |
| research | `<identifier> Research: <question>` |
| adr | `ADR-<id>: <title>` |

1. List the issue's Documents with `get_issue` and `fields: ["documents"]`. A
   headless session can query GraphQL
   `issue(id: "PAT-N") { documents { nodes { id title url } } }`.
2. Find the Document whose title matches exactly. Stop when more than one
   matches. Do not pick one.
3. When a Document matches, update it with `save_document` and its `id`.
   Otherwise create it with `save_document`, the issue, and the title.
4. Return the Document URL. Post no comment.

Write the complete content on every save. Each research question gets its own
Document.

A triage notes or agent brief Document begins with the triage disclaimer,
`> *This was generated by AI during triage.*`. The next line records the UTC
time of the write, in the form `Last updated: 2026-10-16T12:34:56Z`. Linear
moves a Document's `updatedAt` a minute or more after a content edit, so this
line is the time a reader measures against.

A triage notes Document carries one more line after it and before any heading,
`Verdict updated: 2026-10-16T12:34:56Z`, the time of the last save that wrote a
triage verdict. An agent brief never carries it. A save that writes no verdict
keeps the existing value. When the notes hold a verdict and have no such line,
that save first writes one with their current `Last updated:` value, or the
Document's `updatedAt` when that line is missing too. Notes that hold no
verdict carry no such line. A reader takes both lines only from the header
above the first heading, never from quoted text below it.

### Triage on a Linear issue

Triage writes its notes to the `<identifier> Triage notes` Document and its
brief to the `<identifier> Agent brief` Document. A brief for `Ready for human`
uses the same title. Re-running triage updates both in place. Triage never edits
the issue description.

Triage writes a comment only in these cases:

- **`Needs info`:** one short comment that starts with the triage disclaimer,
  @-mentions each person who must answer (the reporter or a developer), and
  links the `<identifier> Triage notes` Document. It mentions nobody else.
- **`Won't fix`:** the explanation comment posted with the closure.

`Ready for agent`, `Ready for human`, and `Needs triage` get no comment.

"Activity since the last triage notes" means a comment or an edit to the issue
body, by a person the `Needs info` comment mentioned, after the
`Verdict updated:` time of the `<identifier> Triage notes` Document. When that
line is missing, use its `Last updated:` time. When a person has removed both
lines, use the Document's `updatedAt` instead. When triage gathers context,
it reads the `<identifier> Triage notes` and `<identifier> Agent brief`
Documents and every older comment that starts with the triage disclaimer, so it
does not ask a question that was already answered.

### Research on a Linear issue

Research for an issue goes to one `<identifier> Research: <question>` Document
per question. Research with no issue goes to a repository file, as the
`research` skill describes.

### Proposed ADRs on a Linear issue

An off-branch session saves the proposed ADR body as the `ADR-<id>: <title>`
Document on the implementing issue, instead of posting the comment that
ADR-337 in `patinaproject/skills` describes. The implementing
pull request copies the Document word for word into
`docs/adr/ADR-<id>-<slug>.md`. `docs/adr/` remains the permanent record. This
repository has no `docs/adr/` yet; the first such pull request creates it.
Proposed glossary entries still go on the issue as ADR-337 describes.

## Wayfinding operations

Used by `wayfinder`. The **map** is a single issue whose tickets are its child
issues. Without this section `wayfinder` falls back to a local-markdown tracker,
which is silently wrong on a repository that has a real one.

- **Map**: one Linear issue labelled `Wayfinder: Map`, holding the map body,
  created with `save_issue`.
- **Child ticket**: a Linear issue whose native `parentId` is the map, labelled
  `Wayfinder: <Type>` (`Research`, `Prototype`, `Grilling`, or `Task`), and
  assigned to the driving developer once claimed.
- **Blocking**: native `blockedBy` relations. A ticket is unblocked when every
  blocker is completed.
- **Frontier query**: `list_issues` filtered to the map's open children. Drop
  any with an open blocker or an assignee, and take the first in map order.
- **Claim**: assign the current authenticated user.
- **Resolve**: comment the answer, close the issue, then append a gist and link
  to the map's decisions.

## Reference vocabulary

- Current issues use `PAT-N`, in prose, in reply lines such as `Duplicate of:`,
  and in Linear writes such as `duplicateOf`, `blockedBy`, `relatedTo`, and the
  live-state check.
- A bare `#N` names a pull request.
- Legacy `#N` GitHub issue references and legacy `PP-N` references are
  read-only history.

Never rewrite history to change a reference. A history rewrite requires an
explicit migration plan, complete mapping, verified backup, and force-push
window.
