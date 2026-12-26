#!/bin/bash
# Chat window ("블로그에 질문하기"): the settings in the site config, the JSON the default layout prints,
# the chat block of assets/js/main.js and its styles in assets/css/main.css.
# The functions that need no page are checked offline by tests/structure/chat_widget_checks.mjs.

# --- Settings and layout ---
CONFIG=$(cat _config.yml)
assert_contains "config has the chat block" "$CONFIG" "chat:"
assert_contains "config names the chat endpoint" "$CONFIG" 'endpoint: "https://blog-chat.whchoi.net"'
grep -A1 -E '^chat:' _config.yml | grep -qE '^\s+enabled: (true|false)$' \
    && pass "chat.enabled is a boolean" || fail "chat.enabled is a boolean" "enabled line not found under chat:"
DEFAULT_LAYOUT=$(cat _layouts/default.html)
assert_contains "default layout passes the chat settings" "$DEFAULT_LAYOUT" 'id="chat-config"'
assert_contains "default layout prints nothing without an endpoint" "$DEFAULT_LAYOUT" '{% if site.chat.endpoint %}'
CONFIG_LINE=$(grep -n 'id="chat-config"' _layouts/default.html | head -1 | cut -d: -f1 || true)
MAIN_LINE=$(grep -n '/assets/js/main.js' _layouts/default.html | head -1 | cut -d: -f1 || true)
if [ -n "$CONFIG_LINE" ] && [ -n "$MAIN_LINE" ] && [ "$CONFIG_LINE" -lt "$MAIN_LINE" ]; then
    pass "chat settings come before main.js"
else
    fail "chat settings come before main.js" "config line '$CONFIG_LINE', main.js line '$MAIN_LINE'"
fi
# Only the public name of the server may appear in this repository.
if grep -rnE 'cloudfront\.net|lambda-url\.|amazonaws\.com' _config.yml _layouts/default.html assets/js/main.js >/dev/null 2>&1; then
    fail "no server address other than the public name" "an AWS address was found"
else
    pass "no server address other than the public name"
fi
