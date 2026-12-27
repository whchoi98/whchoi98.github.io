// Offline checks of the chat window's second half: the button, the window, its focus and its requests.
// The block between /* chat:begin */ and /* chat:end */ of assets/js/main.js runs in a vm context with a
// small stand-in for the page (elements, focus, storage) and a recorder for everything that could send a
// request (fetch, sendBeacon, XMLHttpRequest, WebSocket, EventSource, Image).
// The stand-in is not a browser: it has no layout and no styles, and its focus follows two rules only
// (an element that leaves the page loses focus at once; a disabled or hidden one loses it when the
// browser next settles, here `settle()`).
// CHAT_MAIN_JS names another copy of main.js to check (used to try the checks against a changed copy).
// Output: one line per check, "PASS|<name>" or "FAIL|<name>|<reason>". Read by test-chat-widget.sh.

import { createHash, webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const lines = [];
const pass = (name) => lines.push(`PASS|${name}`);
const fail = (name, reason) => lines.push(`FAIL|${name}|${String(reason).replace(/[|\n]/g, " ")}`);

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

const mainPath = process.env.CHAT_MAIN_JS || new URL("../../assets/js/main.js", import.meta.url);
const source = readFileSync(mainPath, "utf8");
const begin = source.indexOf("/* chat:begin */");
const end = source.indexOf("/* chat:end */");
if (!(begin >= 0 && end > begin)) {
  process.stdout.write("FAIL|the chat block is in main.js|the markers /* chat:begin */ and /* chat:end */ were not found\n");
  process.exit(0);
}
const block = source.slice(begin, end);

const ENDPOINT = "https://chat.invalid";
const STORE_KEY = "whchoi98-blog-chat";
const POST_PATH = "/docs/techblog/networking/some-post/";
const sha256 = (text) => createHash("sha256").update(text, "utf8").digest("hex");
const bytes = (text) => new TextEncoder().encode(text);
const sse = (event) => `data: ${JSON.stringify(event)}\n\n`;

// ---------- the stand-in for the page ----------

function matches(el, selector) {
  return selector.split(",").some((part) => {
    const m = /^([a-z0-9]*)(?:\.([a-z0-9-]+))?(?:\[([a-z-]+)\])?$/i.exec(part.trim());
    if (!m) throw new Error(`selector not supported by the stand-in: ${part}`);
    if (m[1] && el.tag !== m[1].toLowerCase()) return false;
    if (m[2] && !el.classList.contains(m[2])) return false;
    if (m[3] && !el.hasAttribute(m[3])) return false;
    return true;
  });
}

class El {
  constructor(doc, tag) {
    this.doc = doc; this.tag = String(tag).toLowerCase(); this.tagName = this.tag.toUpperCase();
    this.children = []; this.parentNode = null; this.attrs = {}; this.listeners = {}; this.style = {};
    this.className = ""; this.id = ""; this.value = ""; this.hidden = false; this.disabled = false;
    this.text = ""; this.html = null; this.scrollTop = 0; this.scrollHeight = 0; this.clientHeight = 0;
  }
  get classList() {
    const el = this;
    const list = () => el.className.split(/\s+/).filter(Boolean);
    return {
      contains: (c) => list().includes(c),
      add: (c) => { if (!list().includes(c)) el.className = list().concat(c).join(" "); },
      remove: (c) => { el.className = list().filter((x) => x !== c).join(" "); },
    };
  }
  get firstChild() { return this.children[0] ?? null; }
  get textContent() {
    if (this.children.length) return this.children.map((c) => c.textContent).join("");
    return this.html !== null ? this.html.replace(/<[^>]*>/g, "") : this.text;
  }
  set textContent(value) { this.clear(); this.html = null; this.text = String(value); }
  get innerHTML() { return this.html ?? ""; }
  set innerHTML(value) { this.clear(); this.text = ""; this.html = String(value); }
  clear() {
    this.children.forEach((c) => { c.parentNode = null; });
    this.children = [];
    this.doc.dropLostFocus();
  }
  detach() {
    if (!this.parentNode) return;
    this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
    this.parentNode = null;
  }
  appendChild(child) { child.detach(); child.parentNode = this; this.children.push(child); return child; }
  insertBefore(child, before) {
    child.detach();
    child.parentNode = this;
    const at = this.children.indexOf(before);
    if (at === -1) this.children.push(child); else this.children.splice(at, 0, child);
    return child;
  }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return name in this.attrs ? this.attrs[name] : null; }
  hasAttribute(name) { return name in this.attrs; }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  contains(node) { for (let n = node; n; n = n.parentNode) if (n === this) return true; return false; }
  attached() { return this.doc.body.contains(this); }
  visible() { for (let n = this; n; n = n.parentNode) if (n.hidden) return false; return this.attached(); }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll(selector) { return this.all().filter((el) => matches(el, selector)); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  closest(selector) { for (let n = this; n; n = n.parentNode) if (matches(n, selector)) return n; return null; }
  getClientRects() { return this.visible() ? [{}] : []; }
  scrollIntoView() {}
  focus() { if (!this.disabled && this.visible()) this.doc.activeElement = this; }
  /** Sends an event up from this element, as a click or a key press in a page does. */
  fire(type, props = {}) {
    const event = { type, target: this, button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...props };
    for (let n = this; n; n = n.parentNode) (n.listeners[type] ?? []).slice().forEach((fn) => fn(event));
    return event;
  }
}

function memoryStorage(seed) {
  const data = new Map(seed ? [[STORE_KEY, seed]] : []);
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => { data.set(k, String(v)); }, removeItem: (k) => { data.delete(k); } };
}

/** A /chat answer whose pieces the check sends one by one. */
function stream() {
  const queue = [];
  let waiting = null;
  const feed = (item) => { queue.push(item); if (waiting) { const go = waiting; waiting = null; go(); } };
  return {
    cancelled: false,
    push(data) { feed({ done: false, value: typeof data === "string" ? bytes(data) : data }); },
    end() { feed({ done: true, value: undefined }); },
    response() {
      const self = this;
      return {
        status: 200, ok: true, text: () => Promise.resolve(""),
        body: { getReader: () => ({
          read: () => new Promise((resolve) => { const next = () => { if (queue.length) resolve(queue.shift()); else waiting = next; }; next(); }),
          cancel: () => { self.cancelled = true; return Promise.resolve(); },
        }) },
      };
    },
  };
}

/**
 * Loads the chat block into a new page.
 * options: enabled, endpoint, search, pathname, stored (a conversation in the tab's storage), narrow,
 * serverOn (what /health answers), configText (the settings element as text; null = no element), samples.
 */
function boot(options = {}) {
  const net = [];        // everything that left the page: { api, url, init }
  const frames = [];
  const answers = [];    // one stream per /chat request, in order
  const doc = {
    listeners: {},
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
    fire(type) { (this.listeners[type] ?? []).slice().forEach((fn) => fn({ type })); },
    createElement: (tag) => new El(doc, tag),
    createElementNS: (ns, tag) => new El(doc, tag),
    getElementById(id) { return [...this.head, ...this.body.all()].find((el) => el.id === id) ?? null; },
    /** Focus cannot stay on an element that is no longer in the page. */
    dropLostFocus() { if (this.activeElement !== this.body && !this.activeElement.attached()) this.activeElement = this.body; },
    /** What a browser does when it next settles: focus leaves a disabled or hidden element. */
    settle() {
      this.dropLostFocus();
      if (this.activeElement !== this.body && (this.activeElement.disabled || !this.activeElement.visible())) this.activeElement = this.body;
    },
  };
  doc.body = new El(doc, "body");
  doc.documentElement = new El(doc, "html");
  doc.activeElement = doc.body;
  doc.head = [];
  const settings = {
    enabled: options.enabled !== false, endpoint: options.endpoint ?? ENDPOINT,
    samples: options.samples ?? [{ ko: "샘플 질문 하나", en: "A sample question" }],
    sample_page: { ko: "이 글의 요점은?", en: "What is the point of this post?" },
  };
  const configText = options.configText === undefined ? JSON.stringify(settings) : options.configText;
  if (configText !== null) {
    const node = new El(doc, "script");
    node.id = "chat-config";
    node.text = configText;
    doc.head.push(node);
  }
  const record = (api) => (url, init) => { net.push({ api, url: String(url), init }); };
  const sandbox = {
    document: doc,
    location: { search: options.search ?? "", pathname: options.pathname ?? "/", hash: "" },
    crypto: webcrypto, TextEncoder, TextDecoder, URL, AbortController, setTimeout, clearTimeout, console,
    sessionStorage: memoryStorage(options.stored ? JSON.stringify({ v: 1, messages: options.stored }) : null),
    matchMedia: () => ({ matches: options.narrow === true }),
    innerHeight: 800,
    requestAnimationFrame(fn) { frames.push(fn); return frames.length; },
    cancelAnimationFrame(id) { frames[id - 1] = null; },
    HashChangeEvent: class {}, dispatchEvent() {},
    navigator: { sendBeacon(url) { record("sendBeacon")(url); return true; } },
    XMLHttpRequest: class { open(method, url) { record("XMLHttpRequest")(url); } setRequestHeader() {} send() {} },
    WebSocket: class { constructor(url) { record("WebSocket")(url); } },
    EventSource: class { constructor(url) { record("EventSource")(url); } },
    Image: class { set src(url) { record("Image")(url); } },
    fetch(url, init) {
      record("fetch")(url, init);
      if (String(url).endsWith("/health")) {
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ enabled: options.serverOn !== false }) });
      }
      const answer = stream();
      answers.push(answer);
      return Promise.resolve(answer.response());
    },
  };
  sandbox.window = sandbox;
  vm.runInContext(block, vm.createContext(sandbox), { filename: "main.js (chat block)" });

  const page = {
    doc, net, answers, body: doc.body,
    q: (selector) => doc.body.querySelector(selector),
    qa: (selector) => doc.body.querySelectorAll(selector),
    fab: () => doc.body.querySelector(".chat-fab"),
    panel: () => doc.body.querySelector(".chat-panel"),
    flush() { frames.splice(0).forEach((fn) => { if (fn) fn(); }); },
    /** Lets promises and timers of the page run, then draws. */
    async idle() {
      for (let i = 0; i < 4; i += 1) { await new Promise((resolve) => setTimeout(resolve, 0)); page.flush(); }
      doc.settle();
    },
    async until(what, cond, ms = 2000) {
      const stopAt = Date.now() + ms;
      for (;;) {
        page.flush();
        if (cond()) { await page.idle(); return; }
        if (Date.now() > stopAt) throw new Error(`timed out waiting for ${what}`);
        await new Promise((resolve) => setTimeout(resolve, 2));
      }
    },
    chats: () => net.filter((r) => r.url.endsWith("/chat")),
    async open() { page.fab().fire("click"); await page.idle(); },
    /** Types a question and presses Enter; resolves when its request has left. */
    async ask(text) {
      const before = page.chats().length;
      const input = page.q(".chat-input");
      input.value = text;
      input.fire("keydown", { key: "Enter", shiftKey: false, isComposing: false, keyCode: 13 });
      await page.until("the /chat request", () => page.chats().length === before + 1);
      return answers[answers.length - 1];
    },
    lastText() { const all = page.qa(".chat-text"); return all.length ? all[all.length - 1].textContent : ""; },
  };
  return page;
}

const blogSource = (n) => ({ n, id: `some-post#s${n}`, post: "어떤 글", chapter: `${n}장`, date: "2026-12-16", url: `https://whchoi98.github.io${POST_PATH}#s${n}` });

// ---------- the chat is not there until it is switched on ----------

await check("nothing is added and nothing is sent while the chat is off", (expect) => {
  const page = boot({ enabled: false });
  expect(page.body.children.length === 0, `${page.body.children.length} elements were added to the page`);
  expect(!page.body.classList.contains("chat-ready"), "the page is marked as having the button");
  expect(page.net.length === 0, `sent: ${page.net.map((r) => `${r.api} ${r.url}`).join(", ")}`);
});

await check("a page without usable settings stays as it is", (expect) => {
  const cases = { "no settings element": null, "settings that are not JSON": "{enabled:", "an empty endpoint": '{"enabled":true,"endpoint":""}', "an endpoint that is not text": '{"enabled":true,"endpoint":5}', "settings that are null": "null" };
  Object.entries(cases).forEach(([name, configText]) => {
    const page = boot({ configText });
    expect(page.body.children.length === 0 && page.net.length === 0 && !page.body.classList.contains("chat-ready"), `${name}: the page changed or a request left`);
  });
});

await check("?chat=preview shows the button while the chat is off, and only that value", (expect) => {
  const preview = boot({ enabled: false, search: "?chat=preview" });
  expect(preview.fab() !== null, "no button with ?chat=preview");
  expect(preview.net.length === 0, "a request left before the button was pressed");
  expect(boot({ enabled: false, search: "?x=1&chat=preview" }).fab() !== null, "no button when chat=preview is the second parameter");
  expect(boot({ enabled: false, search: "?chat=previews" }).fab() === null, "?chat=previews shows the button");
  expect(boot({ enabled: false, search: "?nochat=preview" }).fab() === null, "?nochat=preview shows the button");
});

// ---------- nothing is sent before the reader presses the button ----------

await check("the button is added and nothing is sent before it is pressed", async (expect) => {
  const stored = [{ role: "user", content: "앞의 질문" }, { role: "assistant", content: "앞의 답", sources: [blogSource(1)], cited: true, unverified: [], error: null, stopped: false }];
  const page = boot({ stored, pathname: POST_PATH });
  await page.idle();
  expect(page.body.children.length === 1 && page.fab() !== null, `the page got ${page.body.children.length} elements, expected the button alone`);
  expect(page.body.classList.contains("chat-ready"), "the page is not marked as having the button");
  expect(page.panel() === null, "the window was built before the button was pressed");
  page.doc.fire("langchange");
  page.fab().fire("keydown", { key: "Escape" });
  page.fab().focus();
  await page.idle();
  expect(page.panel() === null, "the window was built without a press");
  expect(page.net.length === 0, `sent before the press: ${page.net.map((r) => `${r.api} ${r.url}`).join(", ")}`);
});

await check("pressing the button opens the window and asks the server once whether it answers", async (expect) => {
  const stored = [{ role: "user", content: "앞의 질문" }, { role: "assistant", content: "앞의 답", sources: [], cited: false, unverified: [], error: null, stopped: false }];
  const page = boot({ stored });
  await page.open();
  const panel = page.panel();
  expect(panel !== null && panel.hidden === false, "the window is not open after the press");
  expect(page.fab().getAttribute("aria-expanded") === "true" && page.body.classList.contains("chat-open"), "the button and the page do not say the window is open");
  expect(page.net.length === 1 && page.net[0].api === "fetch" && page.net[0].url === `${ENDPOINT}/health`, `requests after the press: ${page.net.map((r) => `${r.api} ${r.url}`).join(", ")}`);
  expect(page.net[0].init && page.net[0].init.credentials === "omit", "the /health request may carry a cookie");
  expect(page.qa(".chat-user").length === 1 && page.qa(".chat-bot").length === 1, "the conversation of the tab is not drawn");
  expect(panel.contains(page.doc.activeElement), "focus is not in the window after it opened");
  page.fab().fire("click");
  await page.idle();
  expect(panel.hidden === true && page.fab().getAttribute("aria-expanded") === "false", "a second press does not close the window");
  await page.open();
  expect(panel.hidden === false && page.net.length === 1, "opening the window again asked the server again");
});

// ---------- what a question sends ----------

await check("a question is sent once, without a cookie, with the hash of its body", async (expect) => {
  const page = boot({ pathname: POST_PATH });
  await page.open();
  await page.ask("질문입니다");
  const sent = page.chats();
  expect(sent.length === 1 && sent[0].url === `${ENDPOINT}/chat`, `${sent.length} /chat requests`);
  const init = sent[0].init ?? {};
  expect(init.method === "POST" && init.credentials === "omit", `method ${init.method}, credentials ${init.credentials}`);
  expect(init.headers && init.headers["x-amz-content-sha256"] === sha256(String(init.body)), "the hash header is not the SHA-256 of the body");
  expect(init.headers && init.headers["content-type"] === "application/json", "the body is not sent as JSON");
  expect(init.signal && init.signal.aborted === false, "the request cannot be stopped");
  const body = JSON.parse(String(init.body));
  expect(JSON.stringify(body) === JSON.stringify({ lang: "ko", messages: [{ role: "user", content: "질문입니다" }], page: "some-post" }), `body ${init.body}`);
  expect(page.net.length === 2, `requests in all: ${page.net.map((r) => `${r.api} ${r.url}`).join(", ")}`);
});

await check("only a source of this blog becomes a link", async (expect) => {
  const page = boot();
  await page.open();
  const answer = await page.ask("출처를 보여 줘");
  const items = [
    blogSource(1),
    { ...blogSource(2), url: "javascript:alert(1)" },
    { ...blogSource(3), url: "https://evil.example/docs/techblog/networking/some-post/" },
    { ...blogSource(4), url: "https://whchoi98.github.io/about/" },
  ];
  answer.push(sse({ type: "text", text: "답입니다. [1] [2] <img src=x onerror=alert(1)> [링크](javascript:alert(2))" }) + sse({ type: "sources", items }) + sse({ type: "done", cached: false, cited: true, unverified: [] }));
  answer.end();
  await page.until("the end of the answer", () => page.q(".chat-log").getAttribute("aria-busy") === "false");
  const listed = page.q(".chat-sources").querySelectorAll("li");
  expect(listed.length === 4, `${listed.length} sources are listed`);
  const links = page.panel().querySelectorAll("a");
  expect(links.length === 1 && links[0].getAttribute("href") === `${POST_PATH}#s1`, `links in the window: ${links.map((a) => a.getAttribute("href")).join(", ")}`);
  expect(listed[1].textContent.includes("어떤 글") && listed[1].querySelector("a") === null, "a source with a javascript: address is a link or lost its text");
  const html = page.q(".chat-text").innerHTML;
  const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  expect(hrefs.length === 2 && hrefs.every((h) => /^#chat-src-\d+-[12]$/.test(h)), `links in the answer text: ${hrefs.join(", ")}`);
  expect(!/<img|<a [^>]*javascript/i.test(html), "the answer text holds a tag the server sent");
});

await check("a character split across two pieces of the stream is drawn whole", async (expect) => {
  const page = boot();
  await page.open();
  const answer = await page.ask("한글");
  const whole = bytes(sse({ type: "text", text: "가나다라" }));
  const cut = whole.indexOf(bytes("나")[0]) + 1;   // inside the three bytes of 나
  answer.push(whole.slice(0, cut));
  await page.idle();
  answer.push(whole.slice(cut));
  answer.push(sse({ type: "done", cached: false, cited: false, unverified: [] }));
  answer.end();
  await page.until("the end of the answer", () => page.q(".chat-log").getAttribute("aria-busy") === "false");
  expect(page.lastText() === "가나다라", `drawn: ${JSON.stringify(page.lastText())}`);
});

// ---------- closing and the keyboard ----------

await check("Escape closes the window, stops the answer, and a late piece is not drawn", async (expect) => {
  const page = boot();
  await page.open();
  const answer = await page.ask("긴 답을 줘");
  answer.push(sse({ type: "text", text: "먼저 온 글" }));
  await page.until("the first text", () => page.lastText() === "먼저 온 글");
  const signal = page.chats()[0].init.signal;
  page.q(".chat-input").fire("keydown", { key: "Escape" });
  await page.idle();
  expect(page.panel().hidden === true, "Escape did not close the window");
  expect(signal.aborted === true, "closing the window did not stop the request");
  expect(page.doc.activeElement === page.fab(), "focus did not go back to the button");
  answer.push(sse({ type: "text", text: " 늦게 온 글" }) + sse({ type: "done", cached: false, cited: true, unverified: [] }));
  answer.end();
  await page.idle();
  await page.open();
  page.doc.fire("langchange");   // draws the whole conversation again
  await page.idle();
  expect(page.lastText() === "먼저 온 글", `after the stop the window shows ${JSON.stringify(page.lastText())}`);
  expect(page.q(".chat-log").getAttribute("aria-busy") === "false" && page.q(".chat-send").textContent === "보내기", "the window still waits for the stopped answer");
});

await check("focus stays in the window after a sample question", async (expect) => {
  const page = boot();
  await page.open();
  const sample = page.q(".chat-sample");
  expect(sample !== null, "no sample question is shown");
  if (sample === null) return;
  sample.focus();
  sample.fire("click");
  await page.until("the /chat request", () => page.chats().length === 1);
  expect(page.panel().contains(page.doc.activeElement), `focus is on <${page.doc.activeElement.tag}> outside the window`);
  page.doc.activeElement.fire("keydown", { key: "Escape" });
  await page.idle();
  expect(page.panel().hidden === true, "Escape does not close the window after a sample question");
});

await check("on a narrow screen a sample question does not put focus in the input", async (expect) => {
  const page = boot({ narrow: true });
  await page.open();
  const sample = page.q(".chat-sample");
  sample.focus();
  sample.fire("click");
  await page.until("the /chat request", () => page.chats().length === 1);
  expect(page.doc.activeElement === page.q(".chat-send"), `focus is on <${page.doc.activeElement.tag} class="${page.doc.activeElement.className}">, expected the send button (the input would open the screen keyboard over the answer)`);
});

await check("focus stays in the window when the conversation is drawn again", async (expect) => {
  const stored = [{ role: "user", content: "앞의 질문" }, { role: "assistant", content: "앞의 답 [1]", sources: [blogSource(1)], cited: true, unverified: [], error: null, stopped: false }];
  const page = boot({ stored });
  await page.open();
  const link = page.q(".chat-sources").querySelector("a");
  expect(link !== null, "the stored answer has no source link");
  if (link === null) return;
  link.focus();
  page.doc.fire("langchange");
  await page.idle();
  expect(page.panel().contains(page.doc.activeElement), `focus is on <${page.doc.activeElement.tag}> outside the window after the redraw`);
  // The same with no conversation yet: the sample questions are drawn again in the other language.
  const empty = boot();
  await empty.open();
  empty.q(".chat-sample").focus();
  empty.doc.fire("langchange");
  await empty.idle();
  expect(empty.panel().contains(empty.doc.activeElement), `with no conversation, focus is on <${empty.doc.activeElement.tag}> outside the window after the redraw`);
});

await check("when the server takes no questions, focus moves to the close button", async (expect) => {
  const page = boot({ serverOn: false });
  await page.open();
  await page.until("the answer of /health", () => page.q(".chat-input").disabled === true);
  expect(page.q(".chat-off").hidden === false, "the window does not say that questions are turned off");
  expect(page.doc.activeElement === page.q(".chat-close"), `focus is on <${page.doc.activeElement.tag} class="${page.doc.activeElement.className}">, expected the close button`);
  page.doc.activeElement.fire("keydown", { key: "Escape" });
  await page.idle();
  expect(page.panel().hidden === true, "Escape does not close the window while questions are turned off");
  expect(page.chats().length === 0, "a question was sent while questions are turned off");
});

process.stdout.write(lines.join("\n") + "\n");
