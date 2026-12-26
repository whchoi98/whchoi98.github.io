/* whchoi98.github.io - 테마 토글 / 글 목록 5개씩 보기 / 홈 검색 / 태그 필터 / 글 목차 */
(function () {
  "use strict";

  /* ---------- 테마 ---------- */
  document.querySelectorAll("[data-theme-pick]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var t = btn.getAttribute("data-theme-pick");
      document.documentElement.classList.toggle("dark", t === "dark");
      try { localStorage.setItem("whchoi98-blog-theme", t); } catch (e) {}
    });
  });

  /* ---------- 언어 (한/EN) ---------- */
  document.querySelectorAll("[data-lang-pick]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var l = btn.getAttribute("data-lang-pick");
      document.documentElement.classList.toggle("lang-en", l === "en");
      try { localStorage.setItem("whchoi98-blog-lang", l); } catch (e) {}
      var search = document.getElementById("home-search");
      if (search) search.placeholder = l === "en" ? "Search - title, tags" : "검색 - 제목, 태그";
      document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: l } }));
    });
  });
  if (document.documentElement.classList.contains("lang-en")) {
    var s0 = document.getElementById("home-search");
    if (s0) s0.placeholder = "Search - title, tags";
  }

  function isEn() { return document.documentElement.classList.contains("lang-en"); }

  /* ---------- 글 목록 5개씩 보기 ----------
     모든 .post-list 는 최신순으로 PAGE 개만 보이고, "더 보기"가 PAGE 개씩 더 펼친다.
     검색이나 태그 필터가 바뀌면 repage()로 처음 PAGE 개부터 다시 센다. */
  var PAGE = 5;
  var pagers = [];
  function setupPager(listEl) {
    var cards = Array.prototype.slice.call(listEl.querySelectorAll(".post-card"));
    if (!cards.length) return;
    var limit = PAGE;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "more-btn";
    listEl.parentNode.insertBefore(btn, listEl.nextSibling);
    function render() {
      var visible = cards.filter(function (c) { return !c.hidden; });
      cards.forEach(function (c) { c.classList.remove("paged-out"); });
      visible.forEach(function (c, i) { c.classList.toggle("paged-out", i >= limit); });
      var rest = Math.max(0, visible.length - limit);
      var next = Math.min(PAGE, rest);
      btn.hidden = rest === 0;
      btn.textContent = isEn()
        ? "Show " + next + " more (" + rest + " left)"
        : "더 보기 " + next + "편 (남은 글 " + rest + "편)";
    }
    btn.addEventListener("click", function () { limit += PAGE; render(); });
    document.addEventListener("langchange", render);
    pagers.push({ el: listEl, reset: function () { limit = PAGE; render(); } });
    render();
  }
  function repage(listEl) {
    pagers.forEach(function (p) { if (p.el === listEl) p.reset(); });
  }
  Array.prototype.forEach.call(document.querySelectorAll(".post-list"), setupPager);

  /* ---------- 홈 검색 ---------- */
  var search = document.getElementById("home-search");
  var list = document.getElementById("post-list");
  if (search && list) {
    var cards = Array.prototype.slice.call(list.querySelectorAll(".post-card"));
    var label = document.getElementById("result-label");
    var empty = document.getElementById("no-results");
    var total = window.POST_COUNT || cards.length;
    var applySearch = function () {
      var q = search.value.trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (c) {
        var hit = !q || (c.getAttribute("data-search") || "").toLowerCase().indexOf(q) !== -1;
        c.hidden = !hit;
        if (hit) shown++;
      });
      if (label) {
        label.textContent = isEn()
          ? (q ? shown + " results" : "All " + total + " posts, newest first")
          : (q ? shown + "편 검색됨" : "전체 " + total + "편, 최신순");
      }
      if (empty) empty.hidden = !(q && shown === 0);
      repage(list);
    };
    search.addEventListener("input", applySearch);
    document.addEventListener("langchange", applySearch);
    applySearch();
  }

  /* ---------- 태그 필터 ---------- */
  var chipRow = document.getElementById("tag-chips");
  var tagList = document.getElementById("tag-list");
  if (chipRow && tagList) {
    var tagCards = Array.prototype.slice.call(tagList.querySelectorAll(".post-card"));
    var counts = {};
    tagCards.forEach(function (c) {
      (c.getAttribute("data-tags") || "").split("|").forEach(function (t) {
        if (t) counts[t] = (counts[t] || 0) + 1;
      });
    });
    var names = Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a] || a.localeCompare(b);
    });
    var heading = document.getElementById("tag-heading");
    var current = null;

    function apply(tag) {
      current = tag;
      var shown = 0;
      tagCards.forEach(function (c) {
        var tags = (c.getAttribute("data-tags") || "").split("|");
        var hit = !tag || tags.indexOf(tag) !== -1;
        c.hidden = !hit;
        if (hit) shown++;
      });
      var en = document.documentElement.classList.contains("lang-en");
      if (heading) {
        heading.textContent = en
          ? (tag ? shown + ' posts tagged "' + tag + '"' : "All " + tagCards.length + " posts, " + names.length + " tags")
          : (tag ? '"' + tag + '" 태그의 글 ' + shown + "편" : "전체 " + tagCards.length + "편, " + names.length + "개 태그");
      }
      chipRow.querySelectorAll(".chip-lg").forEach(function (b) {
        b.classList.toggle("active", (b.getAttribute("data-tag") || null) === tag);
      });
      repage(tagList);
      try {
        var url = tag ? "?tag=" + encodeURIComponent(tag) : location.pathname;
        history.replaceState(null, "", url);
      } catch (e) {}
    }

    function chip(labelText, tag) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip-lg";
      b.textContent = labelText;
      if (tag) b.setAttribute("data-tag", tag);
      b.addEventListener("click", function () { apply(tag); });
      return b;
    }

    chipRow.appendChild(chip("전체 " + tagCards.length, null));
    names.forEach(function (n) { chipRow.appendChild(chip(n + " " + counts[n], n)); });

    tagList.querySelectorAll(".chip-btn").forEach(function (b) {
      b.addEventListener("click", function () { apply(b.getAttribute("data-tag")); });
    });

    var q = new URLSearchParams(location.search).get("tag");
    apply(q && counts[q] ? q : null);

    document.addEventListener("langchange", function () {
      var first = chipRow.querySelector(".chip-lg");
      if (first) first.textContent = (document.documentElement.classList.contains("lang-en") ? "All " : "전체 ") + tagCards.length;
      apply(current);
    });
  }

  /* ---------- Mac 터미널 코드블록 (article 내 pre 장식 + 복사) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll(".article pre"), function (pre) {
    if (pre.closest(".term-box")) return;
    var code = pre.querySelector("code") || pre;
    var box = document.createElement("div");
    box.className = "term-box";
    var head = document.createElement("div");
    head.className = "term-head";
    var dots = document.createElement("span");
    dots.className = "mac-dots";
    dots.setAttribute("aria-hidden", "true");
    for (var di = 0; di < 3; di++) dots.appendChild(document.createElement("i"));
    var spacer = document.createElement("span");
    spacer.className = "term-spacer";
    head.appendChild(dots);
    head.appendChild(spacer);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "term-copy";
    function label(base) {
      var en = document.documentElement.classList.contains("lang-en");
      return en ? (base === "idle" ? "Copy" : "Copied") : (base === "idle" ? "복사" : "복사됨");
    }
    btn.textContent = label("idle");
    document.addEventListener("langchange", function () { if (!btn.classList.contains("copied")) btn.textContent = label("idle"); });
    btn.addEventListener("click", function () {
      var t = code.textContent;
      function done() {
        btn.textContent = label("done");
        btn.classList.add("copied");
        setTimeout(function () { btn.textContent = label("idle"); btn.classList.remove("copied"); }, 1600);
      }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(fallback);
      else fallback();
    });
    head.appendChild(btn);
    pre.parentNode.insertBefore(box, pre);
    box.appendChild(head);
    box.appendChild(pre);
  });

  /* ---------- 조회수 (GoatCounter public counter) - 개별 페이지 + 사이트 전체(TOTAL) ---------- */
  function goatCount(el, path) {
    var code = el.getAttribute("data-goat-code");
    fetch("https://" + code + ".goatcounter.com/counter/" + encodeURIComponent(path) + ".json")
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var n = parseInt(String(d.count || "").replace(/[\s\u2009\u202f]/g, ""), 10);
        if (!isFinite(n) || n < 1) return;
        var txt = n.toLocaleString("en-US");
        Array.prototype.forEach.call(el.querySelectorAll("[data-views-n]"), function (b) {
          b.textContent = txt;
        });
        el.hidden = false;
      })
      .catch(function () { /* 계정 미생성/미공개/네트워크 실패 시 숨김 유지 */ });
  }
  var vc = document.querySelector("[data-views]");
  if (vc) goatCount(vc, location.pathname);
  var vt = document.querySelector("[data-views-total]");
  if (vt) goatCount(vt, "TOTAL");

  /* ---------- 글 목차 (h2 스크롤 스파이) ---------- */
  var article = document.getElementById("article");
  var tocAside = document.getElementById("toc-aside");
  var tocNav = document.getElementById("toc-nav");
  if (article && tocAside && tocNav) {
    var heads = Array.prototype.slice.call(article.querySelectorAll("h2"));
    heads = heads.filter(function (h) { return h.id; });
    if (heads.length >= 2) {
      tocAside.hidden = false;
      var links = heads.map(function (h) {
        var a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.textContent;
        tocNav.appendChild(a);
        return a;
      });
      var raf = null;
      function onScroll() {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = null;
          var active = 0;
          heads.forEach(function (h, i) {
            if (h.getBoundingClientRect().top <= 130) active = i;
          });
          links.forEach(function (a, i) { a.classList.toggle("active", i === active); });
        });
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
  }
})();

/* chat:begin */
/* ---------- 블로그에 질문하기 (챗 창) ----------
   앞부분은 화면 없이 동작하는 함수다 (요청 만들기, 스트림 읽기, 답 표시, 주소 검사).
   tests/structure/chat_widget_checks.mjs가 이 블록만 떼어 document 없이 실행한다.
   뒷부분은 버튼을 추가하고, 버튼을 처음 누를 때 창을 만든다. 그 전에는 서버에 아무 요청도 보내지 않는다. */
(function () {
  "use strict";

  var STORE_KEY = "whchoi98-blog-chat";
  var BLOG_ORIGIN = "https://whchoi98.github.io";
  var POST_PATH = "/docs/techblog/";
  var MAX_CHARS = 1000;         // 질문 하나, 서버에 다시 보내는 답 하나의 글자 수
  var MAX_MESSAGES = 8;         // 서버에 보내는 최근 메시지 수
  var MAX_BODY_BYTES = 14000;   // 요청 본문의 크기 (서버의 한도는 16,000바이트)
  var MAX_SOURCE_IDS = 5;       // 앞선 답의 출처 id 수
  var MAX_STORED = 40;          // 탭에 남겨 두는 메시지 수

  /* 화면의 문구: [한국어, 영어] */
  var LABELS = {
    title: ["블로그에 질문하기", "Ask this blog"],
    intro: ["이 블로그의 글 내용으로 답합니다.", "Answers come from the posts on this blog."],
    newChat: ["새 대화", "New chat"],
    close: ["닫기", "Close"],
    placeholder: ["질문을 입력하세요", "Type a question"],
    send: ["보내기", "Send"],
    stop: ["중지", "Stop"],
    sources: ["출처", "Sources"],
    statusSearch: ["글을 찾는 중", "Searching the posts"],
    statusRead: ["챕터를 읽는 중", "Reading a chapter"],
    statusList: ["글 목록을 확인하는 중", "Checking the post list"],
    noticeAi: ["AI가 생성한 답이며 AWS의 공식 입장이 아닙니다. 수치는 출처 글에서 확인해 주세요.",
      "Answers are generated by AI and are not an official AWS position. Please check numbers in the source posts."],
    noticeRecord: ["질문과 답은 품질 점검을 위해 운영자의 AWS 계정에 기록됩니다. 개인정보를 입력하지 마세요.",
      "Questions and answers are recorded in the operator's AWS account for quality checks. Do not enter personal information."],
    unverified: ["이 답의 수치 일부를 출처에서 확인하지 못했습니다.", "Some numbers in this answer could not be confirmed in the sources."],
    uncited: ["이 답에는 출처가 없습니다.", "This answer has no source."],
    errRate: ["짧은 시간에 질문이 많았습니다. 10분 뒤에 다시 시도해 주세요.", "Too many questions in a short time. Please try again in 10 minutes."],
    errBudget: ["오늘의 사용 한도에 도달했습니다. 내일 다시 이용해 주세요.", "Today's usage limit has been reached. Please come back tomorrow."],
    errDisabled: ["지금은 질문을 받지 않습니다.", "Questions are turned off for now."],
    errInvalid: ["질문을 처리하지 못했습니다. 1,000자 이내로 줄여 다시 보내 주세요.",
      "The question could not be processed. Please shorten it to 1,000 characters and send it again."],
    errRefusal: ["이 질문에는 답할 수 없습니다.", "I can't answer this question."],
    errServer: ["답을 가져오지 못했습니다. 잠시 뒤에 다시 시도해 주세요.", "The answer could not be loaded. Please try again shortly."]
  };

  function label(key, lang) {
    var pair = Object.prototype.hasOwnProperty.call(LABELS, key) ? LABELS[key] : null;
    return pair ? pair[lang === "en" ? 1 : 0] : key;
  }

  /* 앞의 max자. 이모지처럼 두 단위로 된 글자의 절반을 끝에 남기지 않는다 */
  function clip(text, max) {
    text = String(text);
    if (text.length <= max) return text;
    var last = text.charCodeAt(max - 1);
    return text.slice(0, last >= 0xd800 && last <= 0xdbff ? max - 1 : max);
  }

  function utf8Length(text) {
    return new TextEncoder().encode(String(text)).length;
  }

  function strings(list) {
    return Array.isArray(list) ? list.filter(function (s) { return typeof s === "string"; }) : [];
  }

  /* 서버가 보낸 출처 목록에서 형식이 맞는 항목만 남긴다 */
  function cleanSources(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.forEach(function (s) {
      if (!s || typeof s !== "object" || typeof s.n !== "number" || typeof s.id !== "string") return;
      out.push({
        n: s.n, id: s.id,
        post: typeof s.post === "string" ? s.post : "",
        chapter: typeof s.chapter === "string" ? s.chapter : "",
        date: typeof s.date === "string" ? s.date : "",
        url: typeof s.url === "string" ? s.url : ""
      });
    });
    return out;
  }

  /* 화면의 메시지 목록에서 형식이 맞는 것만 남긴다 (저장할 때와 읽을 때 쓴다) */
  function cleanMessages(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.forEach(function (m) {
      if (!m || typeof m !== "object" || typeof m.content !== "string") return;
      if (m.role === "user") {
        out.push({ role: "user", content: m.content });
      } else if (m.role === "assistant") {
        out.push({
          role: "assistant", content: m.content, sources: cleanSources(m.sources),
          cited: m.cited === true, unverified: strings(m.unverified),
          error: typeof m.error === "string" && m.error ? m.error : null,
          stopped: m.stopped === true
        });
      }
    });
    return out;
  }

  /* 서버에 보낼 요청. 오류로 끝난 답과 빈 답은 빼고, 최근 8개에서 본문이 14,000바이트 이하가 될 때까지 앞에서부터 뺀다 */
  function toRequest(messages, lang, page) {
    var kept = [];
    (Array.isArray(messages) ? messages : []).forEach(function (m) {
      if (!m || typeof m.content !== "string") return;
      var content = clip(m.content.trim(), MAX_CHARS);
      if (content === "") return;
      if (m.role === "user") {
        kept.push({ role: "user", content: content });
      } else if (m.role === "assistant" && !m.error) {
        var sent = { role: "assistant", content: content };
        var ids = cleanSources(m.sources).map(function (s) { return s.id; })
          .filter(function (id) { return id !== "" && id.length <= 200; }).slice(0, MAX_SOURCE_IDS);
        if (ids.length) sent.sources = ids;
        kept.push(sent);
      }
    });
    kept = kept.slice(-MAX_MESSAGES);
    function build() {
      var request = { lang: lang === "en" ? "en" : "ko", messages: kept };
      if (page) request.page = page;
      return request;
    }
    while (kept.length > 1 && utf8Length(JSON.stringify(build())) > MAX_BODY_BYTES) kept.shift();
    while (kept.length > 1 && kept[0].role === "assistant") kept.shift();
    return build();
  }

  /* 스트림의 글에서 빈 줄로 끝난 이벤트만 읽고 나머지를 돌려준다. 조각의 경계에 걸린 이벤트는 다음 조각과 함께 읽힌다 */
  function parseSse(buffer) {
    var events = [];
    var rest = String(buffer);
    for (;;) {
      var gap = /\r?\n\r?\n/.exec(rest);
      if (!gap) break;
      var block = rest.slice(0, gap.index);
      rest = rest.slice(gap.index + gap[0].length);
      block.split(/\r?\n/).forEach(function (line) {
        if (line.indexOf("data: ") !== 0) return;
        try {
          var event = JSON.parse(line.slice(6));
          if (event && typeof event === "object" && typeof event.type === "string") events.push(event);
        } catch (e) { /* JSON이 아닌 줄은 건너뛴다 */ }
      });
    }
    return { events: events, rest: rest };
  }

  function emptyAnswer() {
    return { text: "", status: null, sources: [], done: false, cached: false, cited: false, unverified: [], error: null };
  }

  /* 이벤트 하나를 적용한 새 답. 받은 객체는 바꾸지 않는다 */
  function applyEvent(answer, event) {
    var next = {};
    Object.keys(answer).forEach(function (key) { next[key] = answer[key]; });
    if (!event || typeof event !== "object") return next;
    if (event.type === "text") {
      if (typeof event.text === "string") { next.text = answer.text + event.text; next.status = null; }
    } else if (event.type === "reset") {
      next.text = ""; next.status = null;
    } else if (event.type === "status") {
      next.status = { tool: typeof event.tool === "string" ? event.tool : "", query: typeof event.query === "string" ? event.query : "" };
    } else if (event.type === "sources") {
      next.sources = cleanSources(event.items);
    } else if (event.type === "done") {
      next.done = true; next.status = null;
      next.cached = event.cached === true; next.cited = event.cited === true; next.unverified = strings(event.unverified);
    } else if (event.type === "error") {
      next.error = typeof event.code === "string" && event.code ? event.code : "server";
      next.done = true; next.status = null;
    }
    return next;
  }

  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* 한 줄 안의 표시: 인라인 코드, 굵은 글씨, 출처 번호. 코드 안의 글은 그대로 둔다 */
  function renderInline(escaped, numbers, anchor) {
    return escaped.split(/(`[^`\n]+`)/).map(function (part, i) {
      if (i % 2 === 1) return "<code>" + part.slice(1, -1) + "</code>";
      return part
        .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\[(\d{1,3})\]/g, function (all, digits) {
          var n = Number(digits);
          return numbers.indexOf(n) === -1 ? all : '<sup><a href="#' + anchor + "-" + n + '">' + n + "</a></sup>";
        });
    }).join("");
  }

  /* 답의 글을 HTML로 바꾼다. 먼저 전체를 이스케이프하고 굵은 글씨, 코드, 목록, 코드 블록만 표시한다.
     글에 든 링크와 제목 표시는 바꾸지 않는다. [n]은 numbers에 있는 번호일 때만 출처 목록으로 가는 링크다 */
  function renderAnswer(text, numbers, anchor) {
    numbers = Array.isArray(numbers) ? numbers : [];
    anchor = escapeHtml(anchor || "");
    var lines = escapeHtml(text).split(/\r?\n/);
    var html = [];
    var para = [];
    var list = null;
    function inline(t) { return renderInline(t, numbers, anchor); }
    function flushPara() {
      if (para.length) html.push("<p>" + para.map(inline).join("<br>") + "</p>");
      para = [];
    }
    function flushList() {
      if (list) {
        var open = list.tag === "ol" && list.start !== 1 ? '<ol start="' + list.start + '">' : "<" + list.tag + ">";
        html.push(open + list.items.map(function (t) { return "<li>" + inline(t) + "</li>"; }).join("") + "</" + list.tag + ">");
      }
      list = null;
    }
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (/^\s*```/.test(line)) {
        flushPara(); flushList();
        var code = [];
        i += 1;
        while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) { code.push(lines[i]); i += 1; }
        i += 1;   /* 닫는 줄. 아직 오지 않았으면 끝까지가 코드다 */
        html.push("<pre><code>" + code.join("\n") + "</code></pre>");
        continue;
      }
      var ul = /^\s*[-*]\s+(.*)$/.exec(line);
      var ol = ul ? null : /^\s*(\d{1,3})[.)]\s+(.*)$/.exec(line);
      if (ul || ol) {
        flushPara();
        var tag = ul ? "ul" : "ol";
        if (list && list.tag !== tag) flushList();
        if (!list) list = { tag: tag, start: ol ? Number(ol[1]) : 1, items: [] };
        list.items.push(ul ? ul[1] : ol[2]);
      } else if (line.trim() === "") {
        flushPara(); flushList();
      } else {
        flushList();
        para.push(line);
      }
      i += 1;
    }
    flushPara(); flushList();
    return html.join("");
  }

  /* 출처의 주소가 이 블로그의 글이면 사이트 안의 경로와 챕터 해시를, 아니면 null을 돌려준다 */
  function sourceHref(url) {
    if (typeof url !== "string" || url === "") return null;
    var parsed;
    try { parsed = new URL(url); } catch (e) { return null; }
    if (parsed.origin !== BLOG_ORIGIN || parsed.pathname.indexOf(POST_PATH) !== 0) return null;
    return parsed.pathname + (/^#s\d{1,3}$/.test(parsed.hash) ? parsed.hash : "");
  }

  /* 글 페이지(/docs/techblog/<분류>/<slug>/)의 slug. 다른 페이지는 null */
  function pageSlug(pathname) {
    var m = /^\/docs\/techblog\/[^\/]+\/([a-z0-9][a-z0-9-]{0,199})\/?$/.exec(String(pathname));
    return m ? m[1] : null;
  }

  /* UTF-8 바이트의 SHA-256. 서버 앞의 CloudFront가 요청 본문의 해시를 이 값과 비교한다 */
  function sha256Hex(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text))).then(function (buffer) {
      return Array.prototype.map.call(new Uint8Array(buffer), function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("");
    });
  }

  /* 탭에 남긴 대화. 저장소를 쓸 수 없거나 값이 손상됐으면 빈 대화다 */
  function loadState(storage) {
    try {
      var saved = JSON.parse(storage.getItem(STORE_KEY));
      if (!saved || saved.v !== 1) return [];
      return cleanMessages(saved.messages).slice(-MAX_STORED);
    } catch (e) {
      return [];
    }
  }

  function saveState(storage, messages) {
    try {
      storage.setItem(STORE_KEY, JSON.stringify({ v: 1, messages: cleanMessages(messages).slice(-MAX_STORED) }));
    } catch (e) { /* 저장하지 못해도 메모리의 대화로 계속한다 */ }
  }

  var BlogChat = {
    clip: clip, utf8Length: utf8Length, toRequest: toRequest, parseSse: parseSse,
    applyEvent: applyEvent, emptyAnswer: emptyAnswer, escapeHtml: escapeHtml, renderAnswer: renderAnswer,
    sourceHref: sourceHref, pageSlug: pageSlug, sha256Hex: sha256Hex, label: label,
    loadState: loadState, saveState: saveState
  };
  (typeof window !== "undefined" ? window : globalThis).BlogChat = BlogChat;

  if (typeof document === "undefined") return;
})();
/* chat:end */
