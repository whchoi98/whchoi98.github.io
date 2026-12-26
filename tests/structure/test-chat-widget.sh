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

# --- Functions that need no page ---
# stderr is kept: a syntax error in the chat block shows up below as unexpected output.
if command -v node >/dev/null 2>&1; then
    CHAT_WIDGET_STATUS=0
    CHAT_WIDGET_CHECKS=$(node tests/structure/chat_widget_checks.mjs 2>&1) || CHAT_WIDGET_STATUS=$?
    assert_eq "chat_widget_checks.mjs ran to the end" "0" "$CHAT_WIDGET_STATUS"
    [ -n "$CHAT_WIDGET_CHECKS" ] || fail "chat_widget_checks.mjs produced results" "no output"
    while IFS='|' read -r status desc reason; do
        case "$status" in
            PASS) pass "chat window: $desc" ;;
            FAIL) fail "chat window: $desc" "$reason" ;;
            "") ;;
            *) fail "chat window: unexpected output" "$status $desc $reason" ;;
        esac
    done <<< "$CHAT_WIDGET_CHECKS"
else
    skip "chat window checks" "node is not installed"
fi

# --- Button, window, focus and requests ---
# The second half of the chat block runs against a stand-in for the page that records every way of sending
# a request: nothing is added while the chat is off, nothing is sent before the button is pressed, only a
# source of this blog becomes a link, closing stops the answer, and focus stays in the window.
if command -v node >/dev/null 2>&1; then
    CHAT_DOM_STATUS=0
    CHAT_DOM_CHECKS=$(node tests/structure/chat_widget_dom_checks.mjs 2>&1) || CHAT_DOM_STATUS=$?
    assert_eq "chat_widget_dom_checks.mjs ran to the end" "0" "$CHAT_DOM_STATUS"
    [ -n "$CHAT_DOM_CHECKS" ] || fail "chat_widget_dom_checks.mjs produced results" "no output"
    while IFS='|' read -r status desc reason; do
        case "$status" in
            PASS) pass "chat window page: $desc" ;;
            FAIL) fail "chat window page: $desc" "$reason" ;;
            "") ;;
            *) fail "chat window page: unexpected output" "$status $desc $reason" ;;
        esac
    done <<< "$CHAT_DOM_CHECKS"
else
    skip "chat window page checks" "node is not installed"
fi

# --- Window behaviour ---
MAIN_JS=$(cat assets/js/main.js)
assert_contains "chat block markers" "$MAIN_JS" "/\* chat:begin \*/"
assert_contains "chat block end marker" "$MAIN_JS" "/\* chat:end \*/"
assert_contains "the preview switch" "$MAIN_JS" "chat=preview"
assert_contains "the body hash header" "$MAIN_JS" "x-amz-content-sha256"
assert_contains "requests carry no cookie" "$MAIN_JS" 'credentials: "omit"'
assert_contains "the stream is decoded across chunks" "$MAIN_JS" "stream: true"
assert_contains "composition input does not send" "$MAIN_JS" "isComposing"
CHAT_BLOCK=$(sed -n '/\/\* chat:begin \*\//,/\/\* chat:end \*\//p' assets/js/main.js)
# The answer text is the only thing written as HTML, and only through renderAnswer, which escapes it first.
INNER_COUNT=$(printf '%s' "$CHAT_BLOCK" | grep -c 'innerHTML\|outerHTML\|insertAdjacentHTML\|document\.write' || true)
RENDER_COUNT=$(printf '%s' "$CHAT_BLOCK" | grep -c 'innerHTML = BlogChat.renderAnswer\|innerHTML = ""' || true)
assert_eq "innerHTML is used only for rendered answers" "$INNER_COUNT" "$RENDER_COUNT"
[ "$RENDER_COUNT" -ge 1 ] && pass "the answer is drawn through renderAnswer" || fail "the answer is drawn through renderAnswer" "no innerHTML = BlogChat.renderAnswer line"
if grep -qE 'localStorage|document\.cookie|eval\(|new Function' <<< "$CHAT_BLOCK"; then
    fail "the chat block keeps nothing beyond the tab" "localStorage, a cookie or eval was found"
else
    pass "the chat block keeps nothing beyond the tab"
fi
# Nothing is sent before the reader presses the button: every fetch sits inside a function that the panel calls.
FETCH_TOP=$(printf '%s' "$CHAT_BLOCK" | grep -nE '^  (var [a-zA-Z]+ = )?fetch\(' || true)
[ -z "$FETCH_TOP" ] && pass "no request at the top level of the chat block" || fail "no request at the top level of the chat block" "$FETCH_TOP"

# --- Styles ---
CHAT_CSS=$(sed -n '/블로그에 질문하기/,$p' assets/css/main.css)
assert_contains "main.css styles the chat button" "$CHAT_CSS" ".chat-fab"
assert_contains "main.css styles the chat panel" "$CHAT_CSS" ".chat-panel"
assert_contains "the chat follows reduced motion" "$CHAT_CSS" "prefers-reduced-motion"
assert_contains "the chat is hidden in print" "$CHAT_CSS" "@media print"
if grep -qE '#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(' <<< "$CHAT_CSS"; then
    fail "chat colors come from CSS variables" "a literal color was found in the chat section"
else
    pass "chat colors come from CSS variables"
fi
if grep -qE 'border-(left|right)(-width)?:\s*[2-9]px|border-radius:\s*(999|9999)px' <<< "$CHAT_CSS"; then
    fail "no side accent bar or pill badge in the chat" "a thick side border or a pill radius was found"
else
    pass "no side accent bar or pill badge in the chat"
fi
# A panel that sets its own display would stay on screen when it is hidden.
assert_contains "a hidden panel is not displayed" "$CHAT_CSS" '.chat-panel\[hidden\]'
# The log never scrolls sideways; a long line of code scrolls inside its own block.
assert_contains "the log does not scroll sideways" "$CHAT_CSS" "overflow-x: hidden"
assert_contains "long words wrap in the log" "$CHAT_CSS" "overflow-wrap: anywhere"
# Code in an answer looks like the code of a post: a terminal window with a copy button (the site's .term-box).
assert_contains "code blocks in an answer are terminal windows" "$CHAT_BLOCK" 'term-box'
assert_contains "code blocks in an answer have a copy button" "$CHAT_BLOCK" 'term-copy'
grep -qF '.article pre, .chat-text pre {' assets/css/main.css \
    && pass "an answer's code block shares the post's code style" \
    || fail "an answer's code block shares the post's code style" ".chat-text pre is not on the .article pre rule"
# At the end of a page the button must not lie over a link of the footer: the page says the button is there
# and the footer leaves room for it, to the right on wide screens and below on narrow ones.
assert_contains "the page says the chat button is there" "$CHAT_BLOCK" 'classList.add("chat-ready")'
assert_contains "the footer leaves room for the chat button" "$CHAT_CSS" 'body.chat-ready .footer-row { padding-right: 84px; }'
assert_contains "on a narrow screen the footer leaves room below" "$CHAT_CSS" 'body.chat-ready .footer-row { padding-right: 18px; padding-bottom: 76px; }'
# A phone held sideways is wide but low. It gets the same sheet as a narrow screen and the sheet takes the
# whole height; the script uses the same condition (the screen keyboard, where focus goes).
assert_contains "a low screen gets the sheet layout" "$CHAT_CSS" '@media (max-width: 640px), (max-height: 480px) {'
assert_contains "on a low screen the sheet takes the whole height" "$CHAT_CSS" '@media (max-height: 480px) {'
assert_contains "the script knows a low screen" "$CHAT_BLOCK" 'var NARROW = "(max-width: 640px), (max-height: 480px)";'
