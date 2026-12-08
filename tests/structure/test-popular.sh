#!/bin/bash
# Popular posts on the home page: the build-time script, the workflow step and the home layout.
# The script is checked offline (tests/structure/popular_checks.py replaces the HTTP opener).

# --- Script ---
assert_file_exists "fetch_popular.py exists" "scripts/fetch_popular.py"
# Parsed without writing a __pycache__ folder into scripts/.
python3 -B -c 'import ast, sys; ast.parse(open(sys.argv[1], encoding="utf-8").read())' scripts/fetch_popular.py 2>/dev/null \
    && pass "fetch_popular.py parses" || fail "fetch_popular.py parses" "python3 could not parse the file"

POPULAR_CHECKS=$(python3 -B tests/structure/popular_checks.py 2>&1) || true
if [ -z "$POPULAR_CHECKS" ]; then
    fail "popular_checks.py produced results" "no output"
fi
while IFS='|' read -r status desc reason; do
    case "$status" in
        PASS) pass "popular: $desc" ;;
        FAIL) fail "popular: $desc" "$reason" ;;
        "") ;;
        *) fail "popular: unexpected output" "$status $desc $reason" ;;
    esac
done <<< "$POPULAR_CHECKS"

# --- Workflow: the counts are read before the Jekyll build, once a day without a push ---
WORKFLOW=".github/workflows/pages-deploy.yml"
grep -qE '^\s+schedule:' "$WORKFLOW" \
    && pass "workflow has a schedule trigger" || fail "workflow has a schedule trigger" "no schedule: in $WORKFLOW"
grep -qF "python3 scripts/fetch_popular.py" "$WORKFLOW" \
    && pass "workflow runs fetch_popular.py" || fail "workflow runs fetch_popular.py" "step not found in $WORKFLOW"
FETCH_LINE=$(grep -nF "python3 scripts/fetch_popular.py" "$WORKFLOW" | head -1 | cut -d: -f1 || true)
BUILD_LINE=$(grep -nF "bundle exec jekyll build" "$WORKFLOW" | head -1 | cut -d: -f1 || true)
if [ -n "$FETCH_LINE" ] && [ -n "$BUILD_LINE" ] && [ "$FETCH_LINE" -lt "$BUILD_LINE" ]; then
    pass "workflow reads the counts before the Jekyll build"
else
    fail "workflow reads the counts before the Jekyll build" "fetch line '$FETCH_LINE', build line '$BUILD_LINE'"
fi
# A problem with the counter must never stop a deployment.
grep -A3 -F "python3 scripts/fetch_popular.py" "$WORKFLOW" | grep -qF "continue-on-error: true" \
    && pass "a failed count step does not stop the deployment" \
    || fail "a failed count step does not stop the deployment" "continue-on-error: true not set on the step"

# --- Generated data stays out of the repository ---
grep -qxF "_data/popular.json" .gitignore \
    && pass ".gitignore lists _data/popular.json" || fail ".gitignore lists _data/popular.json" "line not found"

# --- Home layout ---
HOME_LAYOUT=$(cat _layouts/home.html)
assert_contains "home reads site.data.popular" "$HOME_LAYOUT" "site.data.popular"
assert_contains "home has the popular section" "$HOME_LAYOUT" 'class="popular-section"'
POPULAR_LINE=$(grep -n 'class="popular-section"' _layouts/home.html | head -1 | cut -d: -f1 || true)
TOP_LINE=$(grep -n 'class="home-top"' _layouts/home.html | head -1 | cut -d: -f1 || true)
ALL_LINE=$(grep -n 'id="all-posts"' _layouts/home.html | head -1 | cut -d: -f1 || true)
if [ -n "$POPULAR_LINE" ] && [ -n "$TOP_LINE" ] && [ -n "$ALL_LINE" ] && [ "$TOP_LINE" -lt "$POPULAR_LINE" ] && [ "$POPULAR_LINE" -lt "$ALL_LINE" ]; then
    pass "popular section sits between the newest posts and all posts"
else
    fail "popular section sits between the newest posts and all posts" "lines: top '$TOP_LINE', popular '$POPULAR_LINE', all '$ALL_LINE'"
fi
# The pager (assets/js/main.js setupPager) takes every .post-list: the popular list must not be one.
grep -q 'class="[^"]*post-list[^"]*popular\|class="[^"]*popular[^"]*post-list' _layouts/home.html \
    && fail "popular list is not a paged .post-list" "popular list carries the post-list class" \
    || pass "popular list is not a paged .post-list"
grep -qF ".popular-list" assets/css/main.css \
    && pass "main.css styles the popular list" || fail "main.css styles the popular list" ".popular-list not found"
