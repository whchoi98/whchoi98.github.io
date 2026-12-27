#!/bin/bash
# Chat index: the build-time script that cuts the posts into passages, the workflow step and the ignore rule.
# The script is checked offline (tests/structure/chat_index_checks.py), on a fixture site and on the posts
# of this repository: every report must parse and both languages must have the same chapters.

# --- Script ---
assert_file_exists "build_chat_index.py exists" "scripts/build_chat_index.py"
# Parsed without writing a __pycache__ folder into scripts/.
python3 -B -c 'import ast, sys; ast.parse(open(sys.argv[1], encoding="utf-8").read())' scripts/build_chat_index.py 2>/dev/null \
    && pass "build_chat_index.py parses" || fail "build_chat_index.py parses" "python3 could not parse the file"

# stderr is kept: a traceback from the checks shows up below as unexpected output.
CHAT_INDEX_STATUS=0
CHAT_INDEX_CHECKS=$(python3 -B tests/structure/chat_index_checks.py 2>&1) || CHAT_INDEX_STATUS=$?
assert_eq "chat_index_checks.py ran to the end" "0" "$CHAT_INDEX_STATUS"
[ -n "$CHAT_INDEX_CHECKS" ] || fail "chat_index_checks.py produced results" "no output"
while IFS='|' read -r status desc reason; do
    case "$status" in
        PASS) pass "chat index: $desc" ;;
        FAIL) fail "chat index: $desc" "$reason" ;;
        "") ;;
        *) fail "chat index: unexpected output" "$status $desc $reason" ;;
    esac
done <<< "$CHAT_INDEX_CHECKS"

# --- Workflow ---
WORKFLOW=".github/workflows/pages-deploy.yml"
INDEX_LINE=$(grep -nF "python3 scripts/build_chat_index.py" "$WORKFLOW" | head -1 | cut -d: -f1 || true)
BUILD_LINE=$(grep -nF "bundle exec jekyll build" "$WORKFLOW" | head -1 | cut -d: -f1 || true)
if [ -n "$INDEX_LINE" ] && [ -n "$BUILD_LINE" ] && [ "$INDEX_LINE" -lt "$BUILD_LINE" ]; then
    pass "workflow builds the chat index before the Jekyll build"
else
    fail "workflow builds the chat index before the Jekyll build" "index line '$INDEX_LINE', build line '$BUILD_LINE'"
fi
# The index is an extra: a post that cannot be parsed must not stop the blog from deploying.
grep -A3 -F "python3 scripts/build_chat_index.py" "$WORKFLOW" | grep -qF "continue-on-error: true" \
    && pass "a failed index step does not stop the deployment" \
    || fail "a failed index step does not stop the deployment" "continue-on-error: true not set on the step"

# --- Generated file ---
grep -qxF "assets/chat/index.json" .gitignore \
    && pass ".gitignore lists assets/chat/index.json" || fail ".gitignore lists assets/chat/index.json" "line not found"
if git ls-files --error-unmatch assets/chat/index.json >/dev/null 2>&1; then
    fail "the index file is not tracked" "assets/chat/index.json is in the git index"
else
    pass "the index file is not tracked"
fi

# --- Chapter links ---
# A post address that ends in #sN opens at chapter N: the chat lists its sources with such links.
REPORT_LAYOUT=$(cat _layouts/report.html)
assert_contains "report layout reads the chapter hash" "$REPORT_LAYOUT" 'location.hash'
assert_contains "report layout follows hash changes" "$REPORT_LAYOUT" '"hashchange"'
assert_contains "report layout maps #sN to the language section" "$REPORT_LAYOUT" 'function chapterTarget(hash)'
