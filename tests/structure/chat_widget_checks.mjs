// Offline checks of the chat window's functions that need no page.
// The block between /* chat:begin */ and /* chat:end */ of assets/js/main.js runs in a context without
// `document` and `window`; the checks call the global BlogChat it leaves behind.
// Output: one line per check, "PASS|<name>" or "FAIL|<name>|<reason>". Read by test-chat-widget.sh.

import { createHash, webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const lines = [];
const pass = (name) => lines.push(`PASS|${name}`);
const fail = (name, reason) => lines.push(`FAIL|${name}|${String(reason).replace(/[|\n]/g, " ")}`);

/** Runs one check: every assertion of it has to hold. */
async function check(name, body) {
  const problems = [];
  const expect = (ok, what) => { if (!ok) problems.push(what); };
  try {
    await body(expect);
  } catch (error) {
    problems.push(`threw ${error && error.message ? error.message : error}`);
  }
  if (problems.length === 0) pass(name); else fail(name, problems.join("; "));
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const source = readFileSync(new URL("../../assets/js/main.js", import.meta.url), "utf8");
const begin = source.indexOf("/* chat:begin */");
const end = source.indexOf("/* chat:end */");

let chat = null;
await check("the chat block runs without a document", (expect) => {
  expect(begin >= 0 && end > begin, "the markers /* chat:begin */ and /* chat:end */ are not in main.js");
  if (!(begin >= 0 && end > begin)) return;
  const context = vm.createContext({ crypto: webcrypto, TextEncoder, URL });
  vm.runInContext(source.slice(begin, end), context, { filename: "main.js (chat block)" });
  chat = context.BlogChat ?? null;
  expect(chat !== null && typeof chat === "object", "BlogChat is not defined after the block ran");
});

if (chat === null) {
  process.stdout.write(lines.join("\n") + "\n");
  process.exit(0);
}

const KEYS = [
  "title", "intro", "newChat", "close", "placeholder", "send", "stop", "sources",
  "statusSearch", "statusRead", "statusList", "noticeAi", "noticeRecord", "unverified", "uncited",
  "errRate", "errBudget", "errDisabled", "errInvalid", "errRefusal", "errServer",
  "copy", "copied",   // the copy button of a code block (not in the plan's table)
];

const item = (n) => ({ n, id: `post-a#s${n}-0`, post: "글 제목", chapter: `챕터 ${n}`, date: "2026-12-01", url: `https://whchoi98.github.io/docs/techblog/aiml/post-a/#s${n}` });

/** A storage that keeps values in memory, like sessionStorage. */
function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => { values.set(key, String(value)); },
    removeItem: (key) => { values.delete(key); },
  };
}

await check("clip and utf8Length", (expect) => {
  expect(chat.clip("가".repeat(1200), 1000).length === 1000, "clip does not cut to 1000");
  expect(chat.clip("짧은 글", 1000) === "짧은 글", "clip changes a short text");
  expect(chat.clip("😀😀😀", 3) === "😀", "clip leaves half of a surrogate pair");
  expect(chat.utf8Length("가a") === 4, `utf8Length("가a") is ${chat.utf8Length("가a")}`);
});

await check("toRequest keeps the newest eight and starts with a user message", (expect) => {
  const messages = [];
  for (let i = 0; i < 11; i += 1) messages.push({ role: i % 2 === 0 ? "user" : "assistant", content: `메시지 ${i}` });
  const request = chat.toRequest(messages, "ko", null);
  expect(request.lang === "ko", `lang is ${request.lang}`);
  expect(request.messages.length <= 8 && request.messages.length >= 1, `${request.messages.length} messages`);
  expect(request.messages[0].role === "user", "the first message is not a user message");
  expect(request.messages[request.messages.length - 1].content === "메시지 10", "the last question is not the newest one");
  expect(same(chat.toRequest([{ role: "user", content: "q" }], "en", null), { lang: "en", messages: [{ role: "user", content: "q" }] }), "one question is not sent as it is");
});

await check("toRequest fits 14,000 bytes", (expect) => {
  const messages = [];
  for (let i = 0; i < 9; i += 1) messages.push({ role: i % 2 === 0 ? "user" : "assistant", content: String(i) + "가".repeat(999) });
  const request = chat.toRequest(messages, "ko", null);
  const bytes = chat.utf8Length(JSON.stringify(request));
  expect(bytes <= 14000, `${bytes} bytes`);
  expect(request.messages[request.messages.length - 1].content === messages[8].content, "the last question is gone");
  expect(request.messages[0].role === "user", "the first message is not a user message");
});

await check("toRequest clips assistant text and sends five source ids", (expect) => {
  const answer = { role: "assistant", content: "나".repeat(1500), sources: [1, 2, 3, 4, 5, 6, 7].map(item) };
  const request = chat.toRequest([{ role: "user", content: "q1" }, answer, { role: "user", content: "q2" }], "ko", null);
  const sent = request.messages[1];
  expect(sent.role === "assistant" && sent.content.length === 1000, `assistant text has ${sent.content ? sent.content.length : "no"} characters`);
  expect(same(sent.sources, [1, 2, 3, 4, 5].map((n) => item(n).id)), `sources are ${JSON.stringify(sent.sources)}`);
  expect(answer.content.length === 1500 && answer.sources.length === 7, "toRequest changed the message it was given");
});

await check("toRequest drops failed answers and omits a null page", (expect) => {
  const messages = [
    { role: "user", content: "q1" }, { role: "assistant", content: "절반만 온 답", sources: [], error: "server" },
    { role: "user", content: "q2" }, { role: "assistant", content: "   ", sources: [] },
    { role: "user", content: "q3" },
  ];
  const request = chat.toRequest(messages, "ko", null);
  expect(request.messages.every((m) => m.role === "user"), "a failed or empty answer was sent");
  expect(request.messages.length === 3, `${request.messages.length} messages`);
  expect(!("page" in request), "page is in the request although it is null");
  expect(chat.toRequest(messages, "ko", "my-post").page === "my-post", "page is not in the request");
  expect(!JSON.stringify(request).includes("error"), "the error field was sent");
});

await check("toRequest does not send a refused question again", (expect) => {
  const refusedEmpty = [
    { role: "user", content: "q1" }, { role: "assistant", content: "a1", sources: [], error: null },
    { role: "user", content: "거절된 질문" }, { role: "assistant", content: "", sources: [], error: "refusal" },
    { role: "user", content: "q3" },
  ];
  const sent = chat.toRequest(refusedEmpty, "ko", null).messages;
  expect(same(sent.map((m) => m.content), ["q1", "a1", "q3"]), `after a refusal without text: ${JSON.stringify(sent.map((m) => m.content))}`);
  const refusedWithText = [
    { role: "user", content: "거절된 질문" }, { role: "assistant", content: "오다가 끊긴 글", sources: [], error: "refusal" },
    { role: "user", content: "q2" },
  ];
  expect(same(chat.toRequest(refusedWithText, "ko", null).messages, [{ role: "user", content: "q2" }]), "a refusal that came after some text keeps its question");
  // A question whose answer failed on the server side or was stopped stays: it is context for the next one.
  const failed = [{ role: "user", content: "q1" }, { role: "assistant", content: "", sources: [], error: "server" }, { role: "user", content: "q2" }];
  expect(same(chat.toRequest(failed, "ko", null).messages.map((m) => m.content), ["q1", "q2"]), "the question of a server error was dropped");
  // Two questions in a row (the answer to the first was stopped before any text): only the refused one goes.
  const twoQuestions = [
    { role: "user", content: "qA" }, { role: "user", content: "거절된 질문" },
    { role: "assistant", content: "", sources: [], error: "refusal" }, { role: "user", content: "qC" },
  ];
  expect(same(chat.toRequest(twoQuestions, "ko", null).messages.map((m) => m.content), ["qA", "qC"]), "more than the refused question was dropped");
});

await check("parseSse returns complete events and the rest", (expect) => {
  const out = chat.parseSse('data: {"type":"text","text":"a"}\n\ndata: {"type":"te');
  expect(out.events.length === 1 && out.events[0].type === "text" && out.events[0].text === "a", `events are ${JSON.stringify(out.events)}`);
  expect(out.rest === 'data: {"type":"te', `rest is ${JSON.stringify(out.rest)}`);
  const whole = 'data: {"type":"text","text":"가나"}\n\ndata: {"type":"done","cached":false,"cited":true,"unverified":[]}\n\n';
  for (let cut = 1; cut < whole.length; cut += 1) {
    const first = chat.parseSse(whole.slice(0, cut));
    const second = chat.parseSse(first.rest + whole.slice(cut));
    const events = [...first.events, ...second.events];
    if (events.length !== 2 || events[0].text !== "가나" || events[1].type !== "done" || second.rest !== "") {
      expect(false, `cut at ${cut} gives ${JSON.stringify(events)} and rest ${JSON.stringify(second.rest)}`);
      break;
    }
  }
});

await check("parseSse handles CRLF and skips bad lines", (expect) => {
  const out = chat.parseSse('data: {"type":"reset"}\r\n\r\ndata: {bad\n\n: comment\n\ndata: 7\n\ndata: {"type":"text","text":"b"}\n\n');
  expect(same(out.events.map((e) => e.type), ["reset", "text"]), `events are ${JSON.stringify(out.events)}`);
  expect(out.rest === "", `rest is ${JSON.stringify(out.rest)}`);
  const crlf = chat.parseSse('data: {"type":"reset"}\r\n\r\n');
  expect(crlf.events.length === 1 && crlf.rest === "", `an event that ends in CRLF CRLF is not read at once: ${JSON.stringify(crlf)}`);
  const half = chat.parseSse('data: {"type":"reset"}\r\n\r');
  expect(half.events.length === 0 && half.rest === 'data: {"type":"reset"}\r\n\r', `an event whose blank line is cut in half was read: ${JSON.stringify(half)}`);
});

await check("applyEvent builds an answer", (expect) => {
  let answer = chat.emptyAnswer();
  expect(same(answer, { text: "", status: null, sources: [], done: false, cached: false, cited: false, unverified: [], error: null }), `emptyAnswer is ${JSON.stringify(answer)}`);
  answer = chat.applyEvent(answer, { type: "status", tool: "search_posts", query: "NLB" });
  expect(answer.status !== null && answer.status.tool === "search_posts" && answer.status.query === "NLB", `status is ${JSON.stringify(answer.status)}`);
  answer = chat.applyEvent(answer, { type: "text", text: "가" });
  answer = chat.applyEvent(answer, { type: "text", text: "나" });
  answer = chat.applyEvent(answer, { type: "sources", items: [item(1)] });
  answer = chat.applyEvent(answer, { type: "unknown", text: "x" });
  answer = chat.applyEvent(answer, { type: "done", cached: true, cited: true, unverified: ["12초"] });
  expect(answer.text === "가나", `text is ${answer.text}`);
  expect(answer.status === null, "status is still set after the text");
  expect(answer.sources.length === 1 && answer.sources[0].n === 1, `sources are ${JSON.stringify(answer.sources)}`);
  expect(answer.done === true && answer.cached === true && answer.cited === true, "done, cached or cited is not set");
  expect(same(answer.unverified, ["12초"]), `unverified is ${JSON.stringify(answer.unverified)}`);
  expect(answer.error === null, "error is set");
});

await check("applyEvent reset clears the text", (expect) => {
  let answer = chat.applyEvent(chat.emptyAnswer(), { type: "text", text: "찾아보겠습니다." });
  answer = chat.applyEvent(answer, { type: "reset" });
  expect(answer.text === "" && answer.status === null, `text is ${JSON.stringify(answer.text)}`);
});

await check("applyEvent error", (expect) => {
  let answer = chat.applyEvent(chat.emptyAnswer(), { type: "text", text: "절반" });
  answer = chat.applyEvent(answer, { type: "error", code: "rate" });
  expect(answer.error === "rate", `error is ${JSON.stringify(answer.error)}`);
  expect(answer.done === true, "done is not set");
  expect(answer.text === "절반", "the text before the error is gone");
  expect(chat.applyEvent(chat.emptyAnswer(), { type: "error" }).error === "server", "an error without a code is not a server error");
});

await check("applyEvent does not mutate its input", (expect) => {
  const before = chat.applyEvent(chat.emptyAnswer(), { type: "text", text: "가" });
  const copy = JSON.stringify(before);
  for (const event of [{ type: "text", text: "나" }, { type: "reset" }, { type: "status", tool: "list_posts" }, { type: "sources", items: [item(1)] },
    { type: "done", cached: false, cited: false, unverified: ["1"] }, { type: "error", code: "server" }]) {
    const after = chat.applyEvent(before, event);
    expect(after !== before, `${event.type} returned the same object`);
  }
  expect(JSON.stringify(before) === copy, "the answer given to applyEvent changed");
});

await check("renderAnswer escapes markup", (expect) => {
  const html = chat.renderAnswer('<img src=x onerror=alert(1)> 그리고 <script>alert(2)</script> & "따옴표"', [], "src-1");
  expect(!html.includes("<img") && !html.includes("<script"), `markup came through: ${html}`);
  expect(html.includes("&lt;img") && html.includes("&lt;script&gt;") && html.includes("&amp;"), `the text is not escaped: ${html}`);
  const fenced = chat.renderAnswer("```\n<b onclick=x>굵게</b>\n```", [], "src-1");
  expect(!fenced.includes("<b ") && fenced.includes("&lt;b onclick=x&gt;"), `markup in a code block came through: ${fenced}`);
  expect(chat.escapeHtml(`<a href="x" title='y'>&`) === "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;", `escapeHtml gives ${chat.escapeHtml(`<a href="x" title='y'>&`)}`);
});

await check("renderAnswer does not make links from the text", (expect) => {
  const html = chat.renderAnswer("[x](javascript:alert(1)) 과 https://example.com 과 <a href=\"https://example.com\">링크</a>\n\n# 제목", [], "src-1");
  expect(!html.includes("<a"), `a link was made: ${html}`);
  expect(html.includes("[x](javascript:alert(1))") && html.includes("# 제목"), `the markdown link or heading was changed: ${html}`);
});

await check("renderAnswer formats bold, code, lists and code blocks", (expect) => {
  const text = [
    "**굵은 글**과 `inline **x**` 코드", "",
    "- 하나", "- 둘", "",
    "1. 첫째", "2. 둘째", "",
    "```bash", "kubectl get **a** `b`", "- not a list", "```", "",
    "“글의 문장” [1] 끝",
  ].join("\n");
  const html = chat.renderAnswer(text, [], "src-1");
  expect(html.includes("<strong>굵은 글</strong>"), `no <strong>: ${html}`);
  expect(html.includes("<code>inline **x**</code>"), `inline code is missing or was formatted inside: ${html}`);
  expect(/<ul><li>하나<\/li><li>둘<\/li><\/ul>/.test(html), `no <ul><li>: ${html}`);
  expect(/<ol><li>첫째<\/li><li>둘째<\/li><\/ol>/.test(html), `no <ol><li>: ${html}`);
  expect(html.includes("<pre><code>kubectl get **a** `b`\n- not a list</code></pre>"), `the code block is missing or was formatted inside: ${html}`);
  expect(html.includes("<p>“글의 문장” [1] 끝</p>"), `the last paragraph is ${html}`);
  const open = chat.renderAnswer("설명\n\n```\naws s3 ls", [], "src-1");
  expect(open.includes("<pre><code>aws s3 ls</code></pre>"), `a code block still being written is not shown as code: ${open}`);
});

await check("renderAnswer links only known source numbers", (expect) => {
  const html = chat.renderAnswer("사실 하나 [1] 사실 둘 [2] 그리고 `[1]`", [1], "src-3");
  expect(html.includes('<sup><a href="#src-3-1">1</a></sup>'), `no link for [1]: ${html}`);
  expect(html.includes("[2]") && !html.includes("#src-3-2"), `[2] became a link: ${html}`);
  expect(html.includes("<code>[1]</code>"), `[1] inside code became a link: ${html}`);
  expect((html.match(/<a /g) || []).length === 1, `links: ${html}`);
});

await check("sourceHref accepts only the blog's post paths", (expect) => {
  expect(chat.sourceHref("https://whchoi98.github.io/docs/techblog/aiml/x/#s3") === "/docs/techblog/aiml/x/#s3", `got ${chat.sourceHref("https://whchoi98.github.io/docs/techblog/aiml/x/#s3")}`);
  expect(chat.sourceHref("https://whchoi98.github.io/docs/techblog/aiml/x/") === "/docs/techblog/aiml/x/", "a post address without a chapter is refused");
  for (const bad of [
    "https://evil.example/docs/techblog/a/b/", "https://whchoi98.github.io.evil.example/docs/techblog/a/b/",
    "https://whchoi98.github.io@evil.example/docs/techblog/a/b/", "http://whchoi98.github.io/docs/techblog/a/b/",
    "javascript:alert(1)", "https://whchoi98.github.io/assets/x", "https://whchoi98.github.io/docs/techblog/../../assets/x",
    "/docs/techblog/a/b/", "", null, undefined, 7,
  ]) {
    expect(chat.sourceHref(bad) === null, `${JSON.stringify(bad)} gives ${JSON.stringify(chat.sourceHref(bad))}`);
  }
});

await check("pageSlug", (expect) => {
  expect(chat.pageSlug("/docs/techblog/aiml/my-post/") === "my-post", `got ${chat.pageSlug("/docs/techblog/aiml/my-post/")}`);
  for (const other of ["/", "/docs/techblog/aiml/", "/about/", "/docs/techblog/", "/docs/workshop/a/b/", "/docs/techblog/aiml/My_Post/"]) {
    expect(chat.pageSlug(other) === null, `${other} gives ${JSON.stringify(chat.pageSlug(other))}`);
  }
});

await check("sha256Hex", async (expect) => {
  expect(await chat.sha256Hex("abc") === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", `sha256Hex("abc") is ${await chat.sha256Hex("abc")}`);
  const body = JSON.stringify({ lang: "ko", messages: [{ role: "user", content: "노드 풀마다 WARM_IP_TARGET을 다르게 설정하는 방법은?" }] });
  expect(await chat.sha256Hex(body) === createHash("sha256").update(Buffer.from(body, "utf8")).digest("hex"), "the hash of a Korean body is not the hash of its UTF-8 bytes");
});

await check("label has both languages for every key", (expect) => {
  for (const key of KEYS) {
    const ko = chat.label(key, "ko");
    const en = chat.label(key, "en");
    expect(typeof ko === "string" && ko !== "" && ko !== key, `${key} has no Korean text`);
    expect(typeof en === "string" && en !== "" && en !== key, `${key} has no English text`);
    expect(ko !== en, `${key} is the same in both languages`);
  }
  expect(chat.label("no-such-key", "ko") === "no-such-key", "an unknown key does not come back as it is");
  expect(chat.label("title", "fr") === chat.label("title", "ko"), "another language does not fall back to Korean");
  expect(chat.label("title", "ko") === "블로그에 질문하기" && chat.label("title", "en") === "Ask this blog", "the title is not the agreed text");
});

await check("the recording notice does not claim that nothing is stored", (expect) => {
  for (const lang of ["ko", "en"]) {
    for (const key of ["noticeRecord", "noticeAi", "intro"]) {
      const text = chat.label(key, lang);
      for (const claim of ["저장하지 않", "저장되지 않", "기록하지 않", "not stored", "not saved", "not recorded"]) {
        expect(!text.toLowerCase().includes(claim), `${key} (${lang}) says "${claim}"`);
      }
    }
  }
  expect(chat.label("noticeRecord", "ko").includes("기록됩니다") && chat.label("noticeRecord", "en").includes("recorded"), "the notice does not say that questions are recorded");
});

await check("loadState survives a broken or missing storage", (expect) => {
  const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("quota"); }, removeItem() { throw new Error("blocked"); } };
  expect(same(chat.loadState(throwing), []), "a storage that throws does not give []");
  expect(same(chat.loadState(null), []) && same(chat.loadState(undefined), []), "a missing storage does not give []");
  const broken = memoryStorage();
  broken.setItem("whchoi98-blog-chat", '{"v":1,"messages":[{"role"');
  expect(same(chat.loadState(broken), []), "broken JSON does not give []");
  const other = memoryStorage();
  other.setItem("whchoi98-blog-chat", JSON.stringify({ v: 2, messages: [{ role: "user", content: "q" }] }));
  expect(same(chat.loadState(other), []), "another version does not give []");
  const odd = memoryStorage();
  odd.setItem("whchoi98-blog-chat", JSON.stringify({ v: 1, messages: [null, 7, { role: "system", content: "x" }, { role: "user", content: 3 },
    { role: "assistant", content: "답", sources: "none", unverified: 5 }, { role: "user", content: "질문" }] }));
  const loaded = chat.loadState(odd);
  expect(loaded.length === 2 && loaded[0].role === "assistant" && loaded[1].content === "질문", `odd messages give ${JSON.stringify(loaded)}`);
  expect(Array.isArray(loaded[0].sources) && loaded[0].sources.length === 0 && Array.isArray(loaded[0].unverified), "a loaded answer has no usable sources or unverified list");
  let threw = false;
  try { chat.saveState(throwing, [{ role: "user", content: "q" }]); chat.saveState(null, []); } catch { threw = true; }
  expect(!threw, "saveState throws when the storage does");
});

await check("saveState keeps the newest forty", (expect) => {
  const storage = memoryStorage();
  const messages = [];
  for (let i = 0; i < 45; i += 1) messages.push(i % 2 === 0 ? { role: "user", content: `q${i}` } : { role: "assistant", content: `a${i}`, sources: [item(1)], cited: true, unverified: [], error: null });
  chat.saveState(storage, messages);
  const loaded = chat.loadState(storage);
  expect(loaded.length === 40, `${loaded.length} messages came back`);
  expect(loaded[39].content === "q44" && loaded[0].content === "a5", "the newest forty are not the ones kept");
  expect(JSON.parse(storage.getItem("whchoi98-blog-chat")).v === 1, "the stored value has no version");
  expect(loaded[0].sources.length === 1 && loaded[0].sources[0].url === item(1).url, "the sources of an answer are not kept");
  chat.saveState(storage, []);
  expect(same(chat.loadState(storage), []), "an empty conversation is not stored as empty");
});

// ---------- a style that can be checked without a page ----------

/** WCAG contrast ratio of two #rrggbb colors. */
function contrast(a, b) {
  const luminance = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

await check("the notices under the input are readable in both themes", (expect) => {
  // The two notices (an AI wrote the answer; questions are recorded) are the smallest text of the window.
  const css = readFileSync(new URL("../../assets/css/main.css", import.meta.url), "utf8");
  /** The declarations of the first rule that starts a line with `selector {`. */
  const rule = (selector) => {
    const at = css.indexOf(`\n${selector} {`);
    return at === -1 ? "" : css.slice(at, css.indexOf("}", at));
  };
  const variableOf = (declarations, property) => {
    const m = new RegExp(`[{;\\s]${property}:\\s*var\\((--t-[a-z0-9-]+)\\)`).exec(declarations);
    return m ? m[1] : null;
  };
  const text = variableOf(rule(".chat-foot"), "color");
  const surface = variableOf(rule(".chat-panel"), "background");
  expect(text !== null && surface !== null, `.chat-foot color: ${text}, .chat-panel background: ${surface}`);
  if (text === null || surface === null) return;
  for (const [theme, selector] of [["light", ":root"], ["dark", "html.dark"]]) {
    const colors = rule(selector);
    const value = (name) => { const m = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(colors); return m ? m[1] : null; };
    const fg = value(text);
    const bg = value(surface);
    expect(fg !== null && bg !== null, `${theme}: ${text} or ${surface} is not a #rrggbb value`);
    if (fg === null || bg === null) continue;
    const ratio = contrast(fg, bg);
    expect(ratio >= 4.5, `${theme}: ${text} on ${surface} is ${ratio.toFixed(2)}:1, under 4.5:1`);
  }
});

process.stdout.write(lines.join("\n") + "\n");
