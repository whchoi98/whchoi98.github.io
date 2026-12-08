#!/usr/bin/env python3
"""Offline checks for scripts/fetch_popular.py. No network: the HTTP opener is replaced.

Prints one line per check: `PASS|<description>` or `FAIL|<description>|<reason>`.
tests/structure/test-popular.sh turns those lines into test results.
"""
import contextlib
import io
import json
import pathlib
import re
import sys
import tempfile
import urllib.error

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))


def report(desc, ok, reason=""):
    print(("PASS|%s" % desc) if ok else ("FAIL|%s|%s" % (desc, reason)))


try:
    import fetch_popular as fp
except Exception as exc:  # the script is missing or does not import
    report("fetch_popular.py imports", False, repr(exc))
    sys.exit(0)
report("fetch_popular.py imports", True)


def check(desc, fn):
    try:
        result = fn()
        report(desc, result is True, "got %r" % (result,))
    except Exception as exc:
        report(desc, False, repr(exc))


def make_site(tmp):
    """A small site tree: two posts, one post with a permalink, a listing page and a workshop page."""
    root = pathlib.Path(tmp)
    files = {
        "_config.yml": 'title: t\ngoatcounter: demo-code   # comment\n',
        "docs/techblog/aiml/a.md": '---\ntitle: "A"\nlayout: report\ndate: 2026-11-01\n---\n',
        "docs/techblog/aiml/b.md": "---\ntitle: B\ndate: 2026-11-20\n---\n",
        "docs/techblog/aiml/index.md": "---\nlayout: listing\n---\n",
        "docs/techblog/net/c.md": '---\nlayout: report\npermalink: "/custom/c/"\ndate: 2026-10-05\n---\n',
        "docs/workshop/w.md": "---\nlayout: doc\n---\n",
    }
    for rel, text in files.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    return root


A, B, C = "/docs/techblog/aiml/a/", "/docs/techblog/aiml/b/", "/custom/c/"


class FakeResponse(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


def http_error(code):
    return urllib.error.HTTPError("http://x", code, "err", {}, io.BytesIO(b'{"count":"0"}'))


def opener_with(replies, seen):
    """Each call takes the next reply: bytes are a 200 body, an exception is raised."""
    queue = list(replies)

    def opener(request, timeout=None):
        seen.append(request.full_url)
        reply = queue.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return FakeResponse(reply)

    return opener


# --- site code and post discovery ---
with tempfile.TemporaryDirectory() as tmp:
    site = make_site(tmp)
    check("site code is read from _config.yml", lambda: fp.site_code(site) == "demo-code")
    posts = fp.collect_posts(site)
    urls = sorted(p["url"] for p in posts)
    check("posts are found by layout, listing and workshop pages are left out",
          lambda: urls == sorted([A, B, C]) or urls)
    check("a post without a layout counts as a post (the _config.yml default)",
          lambda: B in urls)
    check("a permalink in the front matter wins over the path", lambda: C in urls)
    check("the date is read from the front matter",
          lambda: {p["url"]: p["date"] for p in posts}[A] == "2026-11-01")

# --- counter text ---
check("count text: plain digits", lambda: fp.parse_count("234") == 234)
check("count text: thin space as the thousands separator", lambda: fp.parse_count("1 234") == 1234)
check("count text: comma as the thousands separator", lambda: fp.parse_count("1,234") == 1234)
check("count text: empty means zero", lambda: fp.parse_count("") == 0)

# --- one request ---
no_sleep = lambda seconds: None


def fetch(replies):
    seen = []
    value = fp.fetch_count("https://demo.example", A, opener=opener_with(replies, seen), sleep=no_sleep)
    return value, seen


check("fetch: 200 returns the count", lambda: fetch([b'{"count_unique":"7", "count":"12"}'])[0] == 12)
check("fetch: the request path is the encoded post path",
      lambda: fetch([b'{"count":"1"}'])[1] == ["https://demo.example/counter/%2Fdocs%2Ftechblog%2Faiml%2Fa%2F.json"])
check("fetch: 404 means a post nobody has opened yet", lambda: fetch([http_error(404)])[0] == 0)
check("fetch: a server error is retried", lambda: fetch([http_error(500), b'{"count":"5"}'])[0] == 5)
check("fetch: three failures give up", lambda: fetch([http_error(500), http_error(429), OSError("down")]) == (
    None, ["https://demo.example/counter/%2Fdocs%2Ftechblog%2Faiml%2Fa%2F.json"] * 3))
check("fetch: a body that is not JSON is a failure",
      lambda: fetch([b"<html>", b"<html>", b"<html>"])[0] is None)

# --- ranking ---
POSTS = [
    {"url": "/p/old/", "date": "2026-01-01"},
    {"url": "/p/new/", "date": "2026-06-01"},
    {"url": "/p/top/", "date": "2026-03-01"},
    {"url": "/p/zero/", "date": "2026-07-01"},
    {"url": "/p/low/", "date": "2026-02-01"},
]
COUNTS = {"/p/old/": 50, "/p/new/": 50, "/p/top/": 1234, "/p/zero/": 0, "/p/low/": 3}
check("rank: most views first, a tie goes to the newer post, no views is left out",
      lambda: [r["url"] for r in fp.rank(POSTS, COUNTS, 5)] == ["/p/top/", "/p/new/", "/p/old/", "/p/low/"])
check("rank: only the top N", lambda: [r["url"] for r in fp.rank(POSTS, COUNTS, 2)] == ["/p/top/", "/p/new/"])
check("rank: the count is also given as text with separators",
      lambda: fp.rank(POSTS, COUNTS, 1)[0] == {"url": "/p/top/", "count": 1234, "count_text": "1,234"})


# --- the whole run, with counts from a file instead of the network ---
def run(counts, existing=None, top="5"):
    with tempfile.TemporaryDirectory() as tmp:
        site = make_site(tmp)
        out = site / "_data" / "popular.json"
        if existing is not None:
            out.parent.mkdir(parents=True)
            out.write_text(existing, encoding="utf-8")
        counts_file = site / "counts.json"
        counts_file.write_text(json.dumps(counts), encoding="utf-8")
        # The script reports on stdout and warns on stderr: keep both out of the PASS and FAIL lines.
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            code = fp.main(["--root", str(site), "--counts", str(counts_file), "--top", top])
        text = out.read_text(encoding="utf-8") if out.exists() else None
        return code, text


def good_run():
    code, text = run({A: 10, B: 30, C: 20})
    data = json.loads(text)
    return (code == 0
            and [p["url"] for p in data["posts"]] == [B, C, A]
            and data["basis"] == "total"
            and re.fullmatch(r"\d{4}-\d{2}-\d{2}", data["updated"]) is not None)


check("run: writes _data/popular.json with the ranking, the basis and the date", good_run)
check("run: --top limits the list", lambda: len(json.loads(run({A: 10, B: 30, C: 20}, top="2")[1])["posts"]) == 2)
check("run: a failed count writes nothing and still exits 0", lambda: run({A: 10, B: None, C: 20}) == (0, None))
check("run: a missing count is a failure too", lambda: run({A: 10, C: 20}) == (0, None))
check("run: a failed count keeps the file that was there", lambda: run({A: 10, B: None, C: 20}, existing="KEEP") == (0, "KEEP"))
check("run: no views at all writes nothing", lambda: run({A: 0, B: 0, C: 0}) == (0, None))
