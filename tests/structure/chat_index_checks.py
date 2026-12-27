#!/usr/bin/env python3
"""Offline checks for scripts/build_chat_index.py.

Prints one line per check: `PASS|<description>` or `FAIL|<description>|<reason>`.
tests/structure/test-chat-index.sh turns those lines into test results.

The fixture site is tests/fixtures/chat-index: one post on the current report template,
one on the older template (no `ul.facts`, a chapter in Korean only) and a listing page.
"""
import sys

sys.dont_write_bytecode = True  # the checks import a script: leave no __pycache__ in scripts/

import importlib.util  # noqa: E402
import json  # noqa: E402
import pathlib  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
FIX = ROOT / "tests" / "fixtures" / "chat-index"
POSTS = FIX / "docs" / "techblog" / "aiml"
SCRIPT = ROOT / "scripts" / "build_chat_index.py"


def report(desc, ok, reason=""):
    print(("PASS|%s" % desc) if ok else ("FAIL|%s|%s" % (desc, reason)))


def check(desc, ok, reason=""):
    """One result line. `ok` and `reason` may be callables: an exception is a failure, not a crash."""
    try:
        result = ok() if callable(ok) else ok
        why = reason() if callable(reason) else reason
        report(desc, result is True, why or "got %r" % (result,))
    except Exception as exc:
        report(desc, False, "%s: %s" % (type(exc).__name__, exc))


def load_script():
    spec = importlib.util.spec_from_file_location("build_chat_index", str(SCRIPT))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


try:
    mod = load_script()
except Exception as exc:  # the script is missing or does not import
    report("build_chat_index.py imports", False, "%s: %s" % (type(exc).__name__, exc))
    sys.exit(0)
report("build_chat_index.py imports", True)

check("constants", lambda: mod.CHUNK_CHARS == 3000 and mod.INDEX_VERSION == 1)

# ---------- front matter ----------

check("front matter reads a JSON-style list", lambda: mod.front_matter(POSTS / "sample-post.md")["tags"] == ["A", "B"])
check("front matter strips the quotes of a string",
      lambda: mod.front_matter(POSTS / "sample-post.md")["title"] == "새 템플릿의 글"
      and mod.front_matter(POSTS / "sample-post.md")["date"] == "2026-12-01")
check("front matter of a listing page", lambda: mod.front_matter(POSTS / "index.md")["layout"] == "listing")
check("a file without front matter gives an empty dict",
      lambda: mod.front_matter(POSTS / "sample-post-report.html") == {})

# ---------- report parser ----------

try:
    new = mod.parse_report((POSTS / "sample-post-report.html").read_text(encoding="utf-8"))
    old = mod.parse_report((POSTS / "old-post-report.html").read_text(encoding="utf-8"))
    report("the fixture reports parse", True)
except Exception as exc:
    new = old = None
    report("the fixture reports parse", False, "%s: %s" % (type(exc).__name__, exc))


def ko(n):
    return new["sections"]["ko"][n]


check("head has the thesis and both facts",
      lambda: "요약 문단" in new["head"]["ko"] and new["head"]["ko"].count("\n") >= 2)
check("thesis line breaks become a paragraph break",
      lambda: "새 템플릿의 요약 문단입니다.\n\n요약의 둘째 문단입니다.\n\n요점 하나: 첫째 요점입니다." in new["head"]["ko"])
check("head starts with the test basis of the masthead",
      lambda: new["head"]["ko"].startswith("직접 테스트: 서울 리전, 설정마다 3회\n\n새 템플릿의 요약 문단입니다.")
      and new["head"]["en"].startswith("Tested first-hand: the Seoul Region, 3 runs per setting\n\nThe thesis"))
check("head ends with the notes about the post from the footer",
      lambda: new["head"]["ko"].endswith("요점 둘: 둘째 요점입니다.\n\n2026년 12월 1일에 서울 리전에서 확인했습니다.\n\n설정마다 3회 실행했습니다.")
      and new["head"]["en"].endswith("Checked on December 1, 2026 in the Seoul Region.\n\nEach setting was run 3 times."))
check("head is split by language",
      lambda: "The thesis of the new template." in new["head"]["en"] and "요약" not in new["head"]["en"]
      and "The thesis" not in new["head"]["ko"])
check("head without ul.facts is the thesis only", lambda: old["head"]["ko"] == "이전 템플릿의 요약 문단")
check("sections are keyed by integer and sorted numerically", lambda: sorted(new["sections"]["ko"]) == [1, 2, 10])
check("chapter heading is separate from the main text",
      lambda: ko(2)["heading"] == "1. 둘째 챕터의 제목" and "둘째 챕터의 제목" not in ko(2)["main"])
check("main text excludes folded boxes", lambda: "상자 안의 문장" not in ko(2)["main"])
check("main text continues after the boxes", lambda: ko(2)["main"].endswith("상자 뒤의 문단입니다."))
check("boxes keep title and text",
      lambda: ko(2)["boxes"][0]["title"] == "명령과 출력" and ko(2)["boxes"][0]["text"].startswith("상자 안의 문장입니다."))
check("box title keeps inline code text", lambda: ko(2)["boxes"][1]["title"] == "전체 결과 table")
check("table rows are flattened", lambda: "항목 | 값" in ko(2)["main"] and "a | 1" in ko(2)["main"])
check("table caption is the line before the rows", lambda: "표 1. 표의 캡션입니다\n항목 | 값\na | 1\nb | 2" in ko(2)["main"])
check("code keeps line breaks, indentation and decoded entities once",
      lambda: "line1\n    <div> && x" in ko(2)["boxes"][0]["text"])
check("code in the main text keeps its line breaks",
      lambda: "kubectl get nodes\n  --watch" in old["sections"]["ko"][1]["main"])
check("figure alt and caption are included", lambda: "그림 설명" in ko(2)["main"] and "그림 1." in ko(2)["main"])
check("lede is part of the main text", lambda: ko(2)["main"].startswith("한 줄 요지"))
check("blocks are separated by one blank line",
      lambda: "작은 제목\n\n목록의 첫 항목\n\n목록의 둘째 항목" in ko(1)["main"])
check("whitespace outside code is collapsed",
      lambda: ko(1)["main"].startswith("배경 문단입니다. 공백이 여러 개인 문장입니다.\n\naws s3 ls 명령과 링크가 있는 문단입니다."))
check("sources, toc, theme bar and copy button are excluded",
      lambda: all(w not in json.dumps(new, ensure_ascii=False) for w in ("참고 자료 항목", "목차 항목", "테마 버튼", "복사")))
check("masthead meta, snippet label, style and script are excluded",
      lambda: all(w not in json.dumps(new, ensure_ascii=False)
                  for w in ("머리의 고지 문장", "게시 2026-12-01", "fixturelang", "스타일 글", "스크립트 글")))
check("the heading and the author list of the footer are excluded",
      lambda: all(w not in json.dumps(new, ensure_ascii=False) for w in ("이 글에 대하여", "About this post", "바닥글 항목", "a footer entry")))
check("a superscript is written with a caret and a reference number is left out",
      lambda: ko(1)["main"].endswith("단위는 10^15번입니다. 인용 번호 뒤의 문장입니다."), lambda: repr(ko(1)["main"][-60:]))
check("a superscript in a table cell is written with a caret", lambda: "\nb | 2\nc | 2^30" in ko(2)["main"])
check("the parser also returns the blocks of each passage",
      lambda: "\n\n".join(ko(1)["blocks"]) == ko(1)["main"] and len(ko(1)["blocks"]) == 6
      and "\n\n".join(ko(2)["boxes"][0]["blocks"]) == ko(2)["boxes"][0]["text"]
      and "\n\n".join(new["head_blocks"]["en"]) == new["head"]["en"] and len(new["head_blocks"]["ko"]) == 6)
check("english boxes are parsed separately", lambda: len(new["sections"]["en"][2]["boxes"]) == 1)
check("a chapter in one language only is kept",
      lambda: sorted(old["sections"]["ko"]) == [1, 2] and sorted(old["sections"]["en"]) == [1])

# ---------- splitting long text ----------

PARAS = "\n\n".join("가" * 500 for _ in range(14))
check("long text splits at paragraph boundaries",
      lambda: all(len(p) <= 3000 for p in mod.split_long(PARAS)) and "\n\n".join(mod.split_long(PARAS)) == PARAS)
check("paragraphs are packed up to the limit", lambda: [len(p) for p in mod.split_long(PARAS)] == [2508, 2508, 2006])
ONE = "x" * 4000
check("a paragraph without breaks is cut by length",
      lambda: [len(p) for p in mod.split_long(ONE)] == [3000, 1000] and "".join(mod.split_long(ONE)) == ONE)
LINES = "\n".join("y" * 900 for _ in range(5))
check("a long block splits at line boundaries",
      lambda: all(len(p) <= 3000 for p in mod.split_long(LINES)) and "\n".join(mod.split_long(LINES)) == LINES)
check("short text is one part", lambda: mod.split_long("짧은 글") == ["짧은 글"])
check("empty text gives no part", lambda: mod.split_long("") == [])
check("the limit is an argument", lambda: mod.split_long("ab\n\ncd", limit=2) == ["ab", "cd"])

# ---------- cutting both languages at the same blocks ----------

import html  # noqa: E402
import re  # noqa: E402

KO_BLOCKS = ["문단 %02d %s" % (n, "가" * 394) for n in range(10)]       # 400 characters each
EN_BLOCKS = ["Paragraph %02d %s" % (n, "a" * 687) for n in range(10)]  # 700 characters each


def numbers(text, word):
    return re.findall(word + r" (\d\d)", text)


def pair(ko_blocks, en_blocks, **kw):
    return mod.split_pair({"ko": ko_blocks, "en": en_blocks}, **kw)


check("both languages are cut at the same blocks",
      lambda: [numbers(p["ko"], "문단") for p in pair(KO_BLOCKS, EN_BLOCKS)[0]]
      == [numbers(p["en"], "Paragraph") for p in pair(KO_BLOCKS, EN_BLOCKS)[0]]
      == [["00", "01", "02", "03"], ["04", "05", "06", "07"], ["08", "09"]])
check("the longer language decides where a part ends, and no part is over the limit",
      lambda: all(len(p[lang]) <= 3000 for p in pair(KO_BLOCKS, EN_BLOCKS)[0] for lang in ("ko", "en"))
      and [len(p["en"]) for p in pair(KO_BLOCKS, EN_BLOCKS)[0]] == [2806, 2806, 1402])
check("the parts joined give the text back in each language",
      lambda: "\n\n".join(p["ko"] for p in pair(KO_BLOCKS, EN_BLOCKS)[0]) == "\n\n".join(KO_BLOCKS)
      and "\n\n".join(p["en"] for p in pair(KO_BLOCKS, EN_BLOCKS)[0]) == "\n\n".join(EN_BLOCKS))
check("blocks cut at the same places are reported as aligned", lambda: pair(KO_BLOCKS, EN_BLOCKS)[1] is True)
check("a passage that fits is one part", lambda: pair(["가", "나"], ["a", "b"]) == ([{"ko": "가\n\n나", "en": "a\n\nb"}], True))
check("a block that is too long is cut on its own and the neighbours stay whole",
      lambda: [(len(p["ko"]), len(p["en"])) for p in pair(["앞", "x" * 3500, "뒤"], ["before", "x" * 3500, "after"])[0]]
      == [(1, 6), (3000, 3000), (500, 500), (1, 5)])
check("a block with a blank line inside is not cut when it fits",
      lambda: pair(["가" * 1600, "a\n\nb" + "나" * 1500], ["x", "y"])[0]
      == [{"ko": "가" * 1600, "en": "x"}, {"ko": "a\n\nb" + "나" * 1500, "en": "y"}])
check("a different number of blocks is cut per language and paired by order",
      lambda: [(len(p["ko"]), len(p["en"])) for p in pair(["가" * 2000, "나" * 2000], ["short"])[0]] == [(2000, 5), (2000, 0)]
      and pair(["가" * 2000, "나" * 2000], ["short"])[1] is False)
check("a different number of blocks that fits is still one part and counts as aligned",
      lambda: pair(["가", "나"], ["a"]) == ([{"ko": "가\n\n나", "en": "a"}], True))
check("a passage in one language only keeps its parts",
      lambda: [(len(p["ko"]), p["en"]) for p in pair(["가" * 2000, "나" * 2000], [])[0]] == [(2000, ""), (2000, "")]
      and pair(["가" * 2000, "나" * 2000], [])[1] is True)
KO_TABLE = "\n".join("행 %02d | %s" % (n, "가" * 90) for n in range(40))    # one block of 40 rows
EN_TABLE = "\n".join("Row %02d | %s" % (n, "a" * 150) for n in range(40))
check("a long table is cut after the same rows in both languages",
      lambda: [numbers(p["ko"], "행") for p in pair(["앞", KO_TABLE], ["before", EN_TABLE])[0]]
      == [numbers(p["en"], "Row") for p in pair(["앞", KO_TABLE], ["before", EN_TABLE])[0]]
      and len(pair(["앞", KO_TABLE], ["before", EN_TABLE])[0]) == 4 and pair(["앞", KO_TABLE], ["before", EN_TABLE])[1] is True,
      lambda: repr([(numbers(p["ko"], "행")[:1], numbers(p["en"], "Row")[:1]) for p in pair(["앞", KO_TABLE], ["before", EN_TABLE])[0]]))
check("a long block with paragraphs inside is cut after the same paragraph, when only one language is too long",
      lambda: [(len(p["ko"]), len(p["en"])) for p in pair(["\n\n".join(["가" * 900] * 3)], ["\n\n".join(["a" * 1400] * 3)])[0]]
      == [(1802, 2802), (900, 1400)])
check("a long block that cannot be cut at the same place leaves a part in one language, and says so",
      lambda: [(len(p["ko"]), len(p["en"])) for p in pair(["가" * 2000], ["a" * 3200])[0]] == [(2000, 3000), (0, 200)]
      and pair(["가" * 2000], ["a" * 3200])[1] is False)
check("no blocks give no part", lambda: pair([], []) == ([], True))
check("the limit of a pair is an argument", lambda: pair(["ab", "cd"], ["x", "y"], limit=3)[0] == [{"ko": "ab", "en": "x"}, {"ko": "cd", "en": "y"}])

# ---------- index assembly ----------

import contextlib  # noqa: E402
import datetime  # noqa: E402
import io  # noqa: E402
import shutil  # noqa: E402
import tempfile  # noqa: E402

NOW = datetime.datetime(2026, 12, 26, 9, 0, 0, tzinfo=datetime.timezone.utc)
GONE_MD = ('---\ntitle: "리포트 파일이 없는 글"\ntitle_en: "A post without its report file"\nlayout: report\n'
           'report_src: /docs/techblog/aiml/gone-post-report.html\ndate: 2026-12-11\ncategory: AIML\ntags: ["E"]\n'
           'excerpt: "요약"\nexcerpt_en: "Summary"\n---\n')
LONG_MD = ('---\ntitle: "긴 글"\ntitle_en: "A long post"\nlayout: report\n'
           'report_src: /docs/techblog/aiml/long-post-report.html\ndate: 2026-12-20\ncategory: AIML\ntags: []\n'
           'excerpt: "요약"\nexcerpt_en: "Summary"\n---\n')


def long_report():
    """A report whose only chapter is 10 paragraphs (400 characters in Korean, 700 in English) with a box of 4."""
    def paragraphs(word, letter, size, count):
        return "".join("<p>%s %02d %s</p>\n" % (word, n, letter * (size - len(word) - 4)) for n in range(count))
    return ('<body><header class="masthead"><p class="thesis"><span class="l-ko">긴 글의 요약</span>'
            '<span class="l-en">The thesis of the long post</span></p></header>\n'
            '<section class="sec" id="ko-s1"><header class="sec-head"><h2>긴 챕터</h2></header><div class="prose">\n'
            + paragraphs("문단", "가", 400, 10) +
            '<details class="more"><summary><span>긴 상자</span></summary><div class="more-body prose">\n'
            + paragraphs("문단", "나", 600, 4) + '</div></details>\n</div></section>\n'
            '<section class="sec" id="en-s1"><header class="sec-head"><h2>A long chapter</h2></header><div class="prose">\n'
            + paragraphs("Paragraph", "a", 700, 10) +
            '<details class="more"><summary><span>A long box</span></summary><div class="more-body prose">\n'
            + paragraphs("Paragraph", "b", 1000, 4) + '</div></details>\n</div></section>\n</body>\n')


UNEVEN_MD = LONG_MD.replace("long-post", "uneven-post").replace("2026-12-20", "2026-12-19")


def uneven_report():
    """A report whose only chapter is 6 paragraphs of 1,000 characters in Korean and one short paragraph in English."""
    paragraphs = "".join("<p>%s</p>\n" % ("가" * 1000) for _ in range(6))
    box = "".join("<p>%s</p>\n" % ("나" * 1000) for _ in range(4))
    return ('<body><header class="masthead"><p class="thesis"><span class="l-ko">긴 글의 요약</span>'
            '<span class="l-en">The thesis of the long post</span></p></header>\n'
            '<section class="sec" id="ko-s1"><header class="sec-head"><h2>긴 챕터</h2></header><div class="prose">\n'
            + paragraphs +
            '<details class="more"><summary><span>긴 상자</span></summary><div class="more-body prose">\n'
            + box + '</div></details>\n</div></section>\n'
            '<section class="sec" id="en-s1"><header class="sec-head"><h2>A long chapter</h2></header><div class="prose">\n'
            '<p>One short paragraph.</p>\n'
            '<details class="more"><summary><span>A long box</span></summary><div class="more-body prose">\n'
            '<p>One short sentence.</p>\n</div></details>\n</div></section>\n</body>\n')


def site_copy(tmp, name, broken=False, long=False, uneven=False):
    """A copy of the fixture site, optionally with a report without chapters, a post without its report or a long post."""
    site = pathlib.Path(tmp) / name
    shutil.copytree(str(FIX), str(site))
    posts = site / "docs" / "techblog" / "aiml"
    if broken:
        for filename in ("broken-post.md", "broken-post-report.html"):
            shutil.copy(str(FIX / "broken" / filename), str(posts / filename))
        (posts / "gone-post.md").write_text(GONE_MD, encoding="utf-8")
    if long:
        (posts / "long-post.md").write_text(LONG_MD, encoding="utf-8")
        (posts / "long-post-report.html").write_text(long_report(), encoding="utf-8")
    if uneven:
        (posts / "uneven-post.md").write_text(UNEVEN_MD, encoding="utf-8")
        (posts / "uneven-post-report.html").write_text(uneven_report(), encoding="utf-8")
    return site


def run_main(args):
    """main() with its output captured: (exit code, stdout, stderr)."""
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = mod.main(args)
    return code, out.getvalue(), err.getvalue()


def chunk(index, chunk_id):
    return [c for c in index["chunks"] if c["id"] == chunk_id][0]


try:
    index, problems = mod.build_index(FIX, now=NOW)
    ids = [c["id"] for c in index["chunks"]]
    report("the fixture site builds", True)
except Exception as exc:
    index = problems = ids = None
    report("the fixture site builds", False, "%s: %s" % (type(exc).__name__, exc))

check("listing pages are not posts", lambda: [p["slug"] for p in index["posts"]] == ["sample-post", "old-post"])
check("post fields",
      lambda: index["posts"][0]["url"] == "/docs/techblog/aiml/sample-post/" and index["posts"][0]["category"] == "aiml"
      and index["posts"][0]["date"] == "2026-12-01" and index["posts"][0]["tags"] == ["A", "B"])
check("post title and excerpt in both languages",
      lambda: index["posts"][0]["title"] == {"ko": "새 템플릿의 글", "en": "A post on the new template"}
      and index["posts"][0]["excerpt"] == {"ko": "새 템플릿 글의 요약입니다.", "en": "The summary of the post on the new template."})
check("a post has only the fields of the format",
      lambda: sorted(index["posts"][0]) == ["category", "date", "excerpt", "slug", "tags", "title", "url"])
check("version and built_at", lambda: index["version"] == 1 and index["built_at"] == "2026-12-26T09:00:00Z")
check("the keys are in the order the server reads",
      lambda: list(index) == ["version", "built_at", "content_hash", "posts", "chunks"])
check("chunk ids",
      lambda: ids[:5] == ["sample-post#s0", "sample-post#s1", "sample-post#s2", "sample-post#s2.b1", "sample-post#s2.b2"])
check("chunks follow the posts, then the chapters, with boxes after the main text",
      lambda: ids == ["sample-post#s0", "sample-post#s1", "sample-post#s2", "sample-post#s2.b1", "sample-post#s2.b2",
                      "sample-post#s10", "old-post#s0", "old-post#s1", "old-post#s2"])
check("ids are unique", lambda: len(ids) == len(set(ids)))
check("head chunk",
      lambda: index["chunks"][0]["sec"] == 0 and index["chunks"][0]["kind"] == "main" and index["chunks"][0]["box"] is None
      and index["chunks"][0]["heading"] == {"ko": "", "en": ""} and index["chunks"][0]["text"]["en"].startswith("Tested first-hand: the Seoul Region, 3 runs per setting\n\nThe thesis"))
check("chunk fields",
      lambda: list(index["chunks"][2]) == ["id", "post", "sec", "kind", "heading", "box", "text"]
      and index["chunks"][2]["post"] == 0 and index["chunks"][2]["sec"] == 2 and index["chunks"][2]["kind"] == "main"
      and index["chunks"][2]["heading"] == {"ko": "1. 둘째 챕터의 제목", "en": "1. The title of the second chapter"}
      and chunk(index, "old-post#s1")["post"] == 1)
check("box chunk", lambda: index["chunks"][3]["kind"] == "box" and index["chunks"][3]["sec"] == 2
      and index["chunks"][3]["heading"]["ko"] == "1. 둘째 챕터의 제목")
check("box title is paired by order", lambda: index["chunks"][3]["box"] == {"ko": "명령과 출력", "en": "Commands and output"})
check("a box missing in english keeps the korean text",
      lambda: index["chunks"][4]["text"]["en"] == "" and index["chunks"][4]["text"]["ko"] != ""
      and index["chunks"][4]["box"] == {"ko": "전체 결과 table", "en": ""})
check("a box count that differs is a warning",
      lambda: any(l == "WARN" and s == "sample-post" and "2" in m for l, s, m in problems))
check("a korean-only chapter is kept with a warning",
      lambda: "old-post#s2" in ids and chunk(index, "old-post#s2")["text"]["en"] == ""
      and any(l == "WARN" and s == "old-post" for l, s, _ in problems))
check("the fixture site has no error", lambda: not [p for p in problems if p[0] == "ERROR"])
check("content_hash is a sha256 hex digest",
      lambda: len(index["content_hash"]) == 64 and all(ch in "0123456789abcdef" for ch in index["content_hash"]))
check("content_hash ignores built_at",
      lambda: (lambda again: again["content_hash"] == index["content_hash"] and again["built_at"] != index["built_at"])(
          mod.build_index(FIX, now=datetime.datetime(2027, 1, 1, tzinfo=datetime.timezone.utc))[0]))

with tempfile.TemporaryDirectory() as tmp:
    site = site_copy(tmp, "broken", broken=True)
    try:
        idx2, prob2 = mod.build_index(site, now=NOW)
    except Exception as exc:
        idx2 = prob2 = None
        report("a site with a broken post builds", False, "%s: %s" % (type(exc).__name__, exc))
    check("a broken report is skipped in build mode",
          lambda: "broken-post" not in [p["slug"] for p in idx2["posts"]]
          and any(l == "ERROR" and s == "broken-post" for l, s, _ in prob2))
    check("a post without its report file is skipped with an error",
          lambda: "gone-post" not in [p["slug"] for p in idx2["posts"]]
          and any(l == "ERROR" and s == "gone-post" for l, s, _ in prob2))
    check("post numbers skip the broken posts",
          lambda: [p["slug"] for p in idx2["posts"]] == ["sample-post", "old-post"]
          and chunk(idx2, "old-post#s1")["post"] == 1 and idx2["content_hash"] == index["content_hash"])
    check("content_hash changes with the text",
          lambda: mod.build_index(site_copy(tmp, "long-hash", long=True), now=NOW)[0]["content_hash"] != index["content_hash"])
    out_file = site / "assets" / "chat" / "index.json"
    built = [None]
    check("build mode exits 0 and writes the file",
          lambda: built.__setitem__(0, run_main(["--root", str(site), "--out", "assets/chat/index.json"])) is None
          and built[0][0] == 0 and json.loads(out_file.read_text(encoding="utf-8"))["version"] == 1)
    check("the file starts with version and built_at",
          lambda: '"built_at":"' in out_file.read_text(encoding="utf-8")[:200]
          and out_file.read_text(encoding="utf-8").startswith('{"version":1,"built_at":"'))
    check("the file is compact UTF-8 with a final newline",
          lambda: out_file.read_text(encoding="utf-8").endswith("}\n") and "새 템플릿의 글" in out_file.read_text(encoding="utf-8")
          and '": ' not in out_file.read_text(encoding="utf-8")[:400])
    check("the last line of stdout is the summary",
          lambda: built[0][1].strip().splitlines()[-1]
          == "posts=2 chunks=9 bytes=%d errors=2 warnings=2" % len(out_file.read_bytes()),
          lambda: repr(built[0][1]))
    check("problems go to stderr, one per line",
          lambda: "ERROR broken-post: " in built[0][2] and "ERROR gone-post: " in built[0][2] and "WARN old-post: " in built[0][2]
          and "ERROR" not in built[0][1])

    site2 = site_copy(tmp, "check", broken=True)
    check("--check exits 1 on an error and writes nothing",
          lambda: run_main(["--root", str(site2), "--check"])[0] == 1 and not (site2 / "assets" / "chat" / "index.json").exists())
    site3 = site_copy(tmp, "clean")
    check("--check exits 0 without an error and writes nothing",
          lambda: run_main(["--root", str(site3), "--check"])[0] == 0 and not (site3 / "assets" / "chat" / "index.json").exists())
    empty = pathlib.Path(tmp) / "empty"
    empty.mkdir()
    check("an empty site exits 1 without a file",
          lambda: run_main(["--root", str(empty), "--out", "assets/chat/index.json"])[0] == 1
          and not (empty / "assets" / "chat" / "index.json").exists())

    try:
        idx4, prob4 = mod.build_index(site_copy(tmp, "long", long=True), now=NOW)
        ids4 = [c["id"] for c in idx4["chunks"] if c["id"].startswith("long-post")]
    except Exception as exc:
        idx4 = prob4 = ids4 = None
        report("a site with a long post builds", False, "%s: %s" % (type(exc).__name__, exc))
    check("the newest post is first", lambda: [p["slug"] for p in idx4["posts"]] == ["long-post", "sample-post", "old-post"])
    check("a long chapter and a long box are split into numbered parts",
          lambda: ids4 == ["long-post#s0", "long-post#s1", "long-post#s1.p2", "long-post#s1.p3",
                           "long-post#s1.b1", "long-post#s1.b1.p2"], lambda: repr(ids4))
    check("every part holds the same paragraphs in both languages",
          lambda: all(numbers(c["text"]["ko"], "문단") == numbers(c["text"]["en"], "Paragraph") != []
                      for c in idx4["chunks"] if c["id"].startswith("long-post#s1")),
          lambda: repr([(c["id"], numbers(c["text"]["ko"], "문단"), numbers(c["text"]["en"], "Paragraph"))
                        for c in idx4["chunks"] if c["id"].startswith("long-post#s1")]))
    check("a part of a box keeps the box title",
          lambda: chunk(idx4, "long-post#s1.b1.p2")["box"] == {"ko": "긴 상자", "en": "A long box"}
          and numbers(chunk(idx4, "long-post#s1.b1.p2")["text"]["ko"], "문단") == ["02", "03"])
    check("parts cut at the same blocks give no warning", lambda: not [p for p in prob4 if p[1] == "long-post"])

    try:
        idx5, prob5 = mod.build_index(site_copy(tmp, "uneven", uneven=True), now=NOW)
        ids5 = [c["id"] for c in idx5["chunks"] if c["id"].startswith("uneven-post")]
    except Exception as exc:
        idx5 = prob5 = ids5 = None
        report("a site with an uneven post builds", False, "%s: %s" % (type(exc).__name__, exc))
    check("a chapter whose languages have a different number of blocks is cut per language",
          lambda: ids5 == ["uneven-post#s0", "uneven-post#s1", "uneven-post#s1.p2", "uneven-post#s1.p3",
                           "uneven-post#s1.b1", "uneven-post#s1.b1.p2"], lambda: repr(ids5))
    check("its parts are paired by order and the shorter language is empty",
          lambda: chunk(idx5, "uneven-post#s1")["text"]["en"] == "One short paragraph."
          and chunk(idx5, "uneven-post#s1.p2")["text"]["en"] == "" and len(chunk(idx5, "uneven-post#s1.p2")["text"]["ko"]) == 2002)
    check("and the chapter and the box are reported with a warning each",
          lambda: [(l, "blocks" in m) for l, s, m in prob5 if s == "uneven-post"] == [("WARN", True), ("WARN", True)],
          lambda: repr([p for p in prob5 if p[1] == "uneven-post"]))

# ---------- the posts of this repository ----------

try:
    real, real_problems = mod.build_index(ROOT)
    report("the repository builds", True)
except Exception as exc:
    real = real_problems = None
    report("the repository builds", False, "%s: %s" % (type(exc).__name__, exc))

reports = sorted(ROOT.glob("docs/techblog/*/*-report.html"))
check("every report is indexed", lambda: len(real["posts"]) == len(reports) and len(reports) > 0,
      lambda: "%d posts, %d reports" % (len(real["posts"]), len(reports)))
check("no report fails to parse", lambda: not [p for p in real_problems if p[0] == "ERROR"],
      lambda: str([p for p in real_problems if p[0] == "ERROR"][:3]))


def by_post():
    grouped = {}
    for c in real["chunks"]:
        grouped.setdefault(c["post"], []).append(c)
    return grouped


def uneven():
    """The posts whose chapters with main text differ between the two languages."""
    return [real["posts"][i]["slug"] for i, cs in by_post().items()
            if {c["sec"] for c in cs if c["kind"] == "main" and c["text"]["ko"]}
            != {c["sec"] for c in cs if c["kind"] == "main" and c["text"]["en"]}]


check("every post has a chapter chunk",
      lambda: all(any(c["sec"] >= 1 for c in by_post().get(i, [])) for i in range(len(real["posts"]))))
check("every post has a summary chunk in both languages",
      lambda: all(any(c["sec"] == 0 and c["text"]["ko"] and c["text"]["en"] for c in by_post().get(i, []))
                  for i in range(len(real["posts"]))))
check("both languages have the same chapters", lambda: not uneven(), lambda: ", ".join(uneven()[:5]))
def one_language_only():
    """The chunks without text in one language."""
    return [c["id"] for c in real["chunks"] if not (c["text"]["ko"].strip() and c["text"]["en"].strip())]


def basis_missing():
    """The posts whose masthead states a test basis that the summary chunk does not hold."""
    missing = []
    for number, post in enumerate(real["posts"]):
        page = (ROOT / post["url"].strip("/")).parent.joinpath(post["slug"] + "-report.html").read_text(encoding="utf-8")
        found = re.search(r'<span class="wide basis"[^>]*><span class="l-ko">(.*?)</span><span class="l-en">', page, re.S)
        if not found:
            continue
        basis = re.sub(r"\s+", "", html.unescape(re.sub(r"<[^>]+>", "", found.group(1))))
        head = "".join(c["text"]["ko"] for c in by_post()[number] if c["sec"] == 0)
        if basis not in re.sub(r"\s+", "", head):
            missing.append(post["slug"])
    return missing


check("every chunk has text in both languages", lambda: not one_language_only(),
      lambda: "%d chunks, the first: %s" % (len(one_language_only()), ", ".join(one_language_only()[:3])))
check("no post gives a warning", lambda: not [p for p in real_problems if p[0] == "WARN"],
      lambda: str([p for p in real_problems if p[0] == "WARN"][:3]))
check("the summary chunk holds the test basis of the masthead", lambda: not basis_missing(),
      lambda: "%d posts, the first: %s" % (len(basis_missing()), ", ".join(basis_missing()[:3])))
check("no chunk is longer than the limit",
      lambda: all(len(c["text"][lang]) <= 3000 for c in real["chunks"] for lang in ("ko", "en")))
check("no markup is left in the text",
      lambda: not [c["id"] for c in real["chunks"] if "<section" in c["text"]["ko"] or "</div>" in c["text"]["ko"]],
      lambda: str([c["id"] for c in real["chunks"] if "<section" in c["text"]["ko"] or "</div>" in c["text"]["ko"]][:5]))
check("chunk ids are unique across the repository",
      lambda: len({c["id"] for c in real["chunks"]}) == len(real["chunks"]))
