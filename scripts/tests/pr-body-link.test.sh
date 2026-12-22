#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
workflow="$repo_root/.github/workflows/pull-request.yml"
check_script=$(mktemp)
trap 'rm -f "$check_script"' EXIT

awk '
  $0 == "      - name: Check for linked issue in PR body" { in_step = 1; next }
  in_step && $0 == "      - name: Compare title `!` with breaking-change markers" { exit }
  in_step && /^        run: \|$/ { in_run = 1; next }
  in_run {
    sub(/^          /, "")
    print
  }
' "$workflow" > "$check_script"

if [ ! -s "$check_script" ]; then
  printf 'not ok - failed to extract PR body check from workflow\n'
  exit 1
fi

pass() {
  local name=$1
  local body=$2

  if ! output=$(PR_BODY=$body bash "$check_script" 2>&1); then
    printf 'not ok - %s\n%s\n' "$name" "$output"
    exit 1
  fi
}

fail() {
  local name=$1
  local body=$2

  if output=$(PR_BODY=$body bash "$check_script" 2>&1); then
    printf 'not ok - %s\nexpected failure, got success:\n%s\n' "$name" "$output"
    exit 1
  fi
}

pass "closing keyword" "Closes PAT-1"
pass "fixes keyword" "Fixes PAT-12"
pass "resolves keyword" "Resolves PAT-123"
pass "Markdown link to Linear issue" "Closes [PAT-9233](https://linear.app/patinaproject/issue/PAT-9233/add-the-issue-tracker-adapter)"
pass "Markdown link with angle-bracket URL" "Fixes [PAT-9233](<https://linear.app/patinaproject/issue/PAT-9233>)"
pass "nested list issue link" $'- Parent\n    - Closes PAT-1'
pass "closing reference after a pull request mention" $'Follows #17.\n\nCloses PAT-1'

fail "empty body" ""
fail "bare issue reference" "PAT-1"
fail "legacy GitHub issue reference" "Closes #1"
fail "cross-repository GitHub issue reference" "Resolves patinaproject/codex-github-router#123"
fail "non-closing phrase" "Related to PAT-1"
fail "zero-numbered issue" "Closes PAT-0"
fail "link to another workspace" "Closes [PAT-1](https://linear.app/other/issue/PAT-1)"
fail "inline code is ignored" 'This mentions `Closes PAT-1` only in inline code.'
fail "double backtick inline code is ignored" 'This mentions ``Closes PAT-1`` only in inline code.'
fail "fenced code is ignored" $'```\nCloses PAT-1\n```'
fail "tilde fenced code is ignored" $'~~~\nCloses PAT-1\n~~~'
fail "mixed fences stay inside opening fence" $'~~~\n```\nCloses PAT-1\n~~~'
fail "long backtick fence ignores shorter inner fence" $'````\n```\nCloses PAT-1\n````'
fail "long tilde fence ignores shorter inner fence" $'~~~~\n~~~\nCloses PAT-1\n~~~~'
fail "fence closer with text stays inside fence" $'~~~\n~~~ not closing\nCloses PAT-1\n~~~'
fail "fence closer indented four spaces stays inside fence" $'```\n    ```\nCloses PAT-1\n```'
pass "HTML comment markers inside fence do not remove valid link" $'```\n<!--\n```\nCloses PAT-1\n-->'
fail "indented code is ignored" "    Closes PAT-1"
fail "blockquote is ignored" "> Closes PAT-1"
fail "lazy blockquote continuation is ignored" $'> context\nCloses PAT-1'
fail "strikethrough is ignored" "~~Closes PAT-1~~"
fail "HTML comment is ignored" "<!-- Closes PAT-1 -->"
fail "multiline HTML comment is ignored" $'<!--\nCloses PAT-1\n-->'
fail "multiline inline code is ignored" $'`\nCloses PAT-1\n`'
fail "multiline double backtick inline code is ignored" $'``\nCloses PAT-1\n``'

printf 'ok - PR body Linear issue link checks passed\n'
