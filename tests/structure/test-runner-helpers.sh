#!/bin/bash
# Tests for the assert helpers of tests/run-all.sh.
#
# A helper must give the same verdict however long the text is and wherever the match is. Piping the text
# into `grep -q` under `pipefail` does not: grep leaves at the first match, the writer is ended by SIGPIPE
# (status 141) and the whole pipe counts as failed. A "contains" check then fails although the text is
# there, and a "must not match" check passes although the pattern matched.

LONG_TEXT="needle-at-the-start
$(head -c 300000 /dev/zero | tr '\0' 'x')"

assert_contains "a match at the start of a long text is found" "$LONG_TEXT" "needle-at-the-start"
assert_grep_match "a pattern at the start of a long text matches" 'needle-at-\w+' "$LONG_TEXT"

# The no-match helper is run in a subshell so that its verdict does not count in this run.
VERDICT=$(assert_grep_no_match "probe" 'needle-at-\w+' "$LONG_TEXT")
assert_contains "the no-match helper reports a pattern at the start of a long text" "$VERDICT" "matched (expected no match)"
VERDICT=$(assert_grep_no_match "probe" 'not-in-the-text' "$LONG_TEXT")
assert_contains "the no-match helper passes a long text without the pattern" "$VERDICT" "✓"
unset LONG_TEXT VERDICT
