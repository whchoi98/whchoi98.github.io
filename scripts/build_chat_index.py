#!/usr/bin/env python3
"""Write assets/chat/index.json: the posts cut into chapter-sized passages, for the blog chat.

Usage: python3 scripts/build_chat_index.py [--root DIR] [--out FILE] [--check]
       (run from anywhere; the deploy workflow runs it before `jekyll build`)

The chat server answers questions from this file. Each post under docs/techblog with
`layout: report` gives one passage for its summary (the test basis of the masthead, the thesis,
the key facts and the notes about the post in the footer), one for the main text of each chapter
and one for each folded box, in Korean and in English. A passage longer than CHUNK_CHARS is cut
between blocks, after the same block in both languages, so a part holds the same paragraphs in
Korean and in English.

The file is generated and not committed. A post that cannot be read is left out and reported;
`--check` writes nothing and exits 1 when any post was left out.

Python 3.9, standard library only: the deploy workflow has no install step for this script.
"""
import argparse
import datetime
import hashlib
import json
import pathlib
import re
import sys
from html.parser import HTMLParser

CHUNK_CHARS = 3000   # the longest passage, in characters
INDEX_VERSION = 1    # the format the chat server reads
LANGS = ("ko", "en")
POST_FIELDS = ("slug", "url", "category", "date", "tags", "title", "excerpt")   # what the index keeps of a post

VOID_TAGS = frozenset(("area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
                       "param", "source", "track", "wbr"))
SKIP_TAGS = frozenset(("script", "style", "nav", "button"))
SKIP_CLASSES = frozenset(("theme-bar", "snippet-bar"))   # page controls; the label and copy button of a code box
BLOCK_TAGS = frozenset(("p", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "div",
                        "dl", "dt", "dd", "header", "footer", "thead", "tbody", "tfoot", "summary"))
SECTION_ID = re.compile(r"^(ko|en)-s(\d+)$")
WHITESPACE = re.compile(r"\s+")
SPACES = re.compile(r" {2,}")
BLANK_LINES = re.compile(r"\n{3,}")


def front_matter(path):
    """The one-line `key: value` pairs of a page's front matter. A value that starts with `[` is a list."""
    lines = pathlib.Path(path).read_text(encoding="utf-8").splitlines()
    if not lines or lines[0].strip() != "---":
        return {}
    data = {}
    for line in lines[1:]:
        if line.strip() == "---":
            break
        match = re.match(r"^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$", line)
        if match:
            data[match.group(1)] = _front_matter_value(match.group(2).strip())
    return data


def _front_matter_value(value):
    if value.startswith("["):
        try:
            return json.loads(value)
        except ValueError:   # a YAML flow list that is not JSON: [a, b]
            return [item.strip().strip("\"'") for item in value.strip("[]").split(",") if item.strip()]
    if len(value) >= 2 and value[0] == value[-1] == '"':
        try:
            return json.loads(value)   # reads the escapes of a double-quoted string
        except ValueError:
            return value[1:-1]
    if len(value) >= 2 and value[0] == value[-1] == "'":
        return value[1:-1].replace("''", "'")
    return value


def _inline(text):
    """Text on one line: every run of whitespace is one space."""
    return WHITESPACE.sub(" ", text).strip()


class ReportParser(HTMLParser):
    """Reads a report page into the summary blocks of the masthead and the blocks of each chapter.

    A block is a paragraph, a list item, a small heading, a table (one row per line, the caption
    first), a code box (verbatim) or a figure (alt text and caption). `stack` holds the open
    elements with the role each one plays, so that a closing tag ends the right region.
    """

    def __init__(self):
        HTMLParser.__init__(self, convert_charrefs=True)   # entities are decoded once, by the parser
        self.head = {"ko": [], "en": []}
        self.sections = {"ko": {}, "en": {}}
        self.stack = []          # (tag, role) of every open element
        self.skip = False        # inside an excluded element
        self.buf = []            # the inline text of the block being read
        self.in_head = 0         # inside span.basis, p.thesis, ul.facts or a paragraph of the footer
        self.in_foot = False     # inside footer.foot
        self.lang = None         # the language span of the masthead being read
        self.sec = None          # the chapter being read
        self.in_sec_head = False
        self.box = None          # the folded box being read
        self.table = None        # the rows of the table being read
        self.row = None
        self.cell = None
        self.pre = None          # the text of the code box being read
        self.fig = None          # the lines of the figure being read
        self.last_table = None   # (blocks, index) of the table a caption may follow

    # ----- where text goes -----

    def sink(self):
        if self.box is not None:
            return self.box["blocks"]
        if self.sec is not None:
            return self.sec["blocks"]
        if self.lang is not None:
            return self.head[self.lang]
        return None

    def take(self):
        """The text read since the last block ended, with its line breaks kept and its spaces tidied."""
        text = "".join(self.buf)
        self.buf = []
        lines = [SPACES.sub(" ", line).strip() for line in text.split("\n")]
        return BLANK_LINES.sub("\n\n", "\n".join(lines)).strip("\n")

    def flush(self):
        text = self.take()
        sink = self.sink()
        if text and sink is not None:
            sink.append(text)

    # ----- parser events -----

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in VOID_TAGS:
            self.void(tag, attrs)
        else:
            self.stack.append((tag, self.open(tag, attrs, (attrs.get("class") or "").split())))

    def handle_endtag(self, tag):
        if tag in VOID_TAGS:
            return
        for depth in range(len(self.stack) - 1, -1, -1):
            if self.stack[depth][0] == tag:
                break
        else:
            return   # a closing tag without an opening one
        while len(self.stack) > depth:   # also closes what was left open inside it
            self.shut(self.stack.pop()[1])

    def handle_data(self, data):
        if self.skip:
            return
        if self.pre is not None:
            self.pre.append(data)
        elif self.cell is not None:
            self.cell.append(data)
        elif self.table is None and (self.sec is not None or self.lang is not None):
            self.buf.append(WHITESPACE.sub(" ", data))

    def void(self, tag, attrs):
        if self.skip:
            return
        if tag == "br":
            if self.pre is not None:
                self.pre.append("\n")
            elif self.cell is not None:
                self.cell.append(" ")
            elif self.sec is not None or self.lang is not None:
                self.buf.append("\n")
        elif tag == "img" and self.fig is not None:
            alt = _inline(attrs.get("alt") or "")
            if alt:
                self.fig.append(alt)
        elif tag == "hr":
            self.flush()

    def open(self, tag, attrs, classes):
        """The role of an element that opens, or None for inline markup."""
        if self.skip:
            return None
        if tag == "sup":
            if "cite" in classes:   # a reference number: the list it points to is not in the index
                self.skip = True    # no flush: the sentence goes on after it
                return "skip"
            self.handle_data("^")   # 10<sup>15</sup> is 10^15, not 1015
            return None
        if tag in SKIP_TAGS or SKIP_CLASSES.intersection(classes) or (tag == "section" and attrs.get("id") == "sources"):
            self.flush()
            self.skip = True
            return "skip"
        if self.pre is not None or self.cell is not None:
            return None   # markup inside code or a table cell: only its text is kept
        if self.sec is None:
            return self.open_outside_chapter(tag, attrs, classes)
        if tag == "details" and self.box is None:
            self.flush()
            self.box = {"title": "", "blocks": []}
            return "box"
        if tag == "summary" and self.box is not None and not self.box["title"]:
            self.flush()
            return "box-title"
        if tag == "header" and "sec-head" in classes:
            self.flush()
            self.in_sec_head = True
            return "sec-head"
        if tag == "h2" and self.in_sec_head:
            self.flush()
            return "heading"
        if tag == "table":
            self.flush()
            self.table = []
            return "table"
        if tag == "tr" and self.table is not None:
            self.row = []
            return "row"
        if tag in ("td", "th") and self.row is not None:
            self.cell = []
            return "cell"
        if tag == "pre":
            self.flush()
            self.pre = []
            return "pre"
        if tag == "figure":
            self.flush()
            self.fig = []
            return "figure"
        if tag == "figcaption" and self.fig is not None:
            self.flush()
            return "figcaption"
        if tag == "p" and "cap" in classes:
            self.flush()
            return "caption"
        if tag in BLOCK_TAGS:
            self.flush()
            return "block"
        return None

    def open_outside_chapter(self, tag, attrs, classes):
        if tag == "section":
            match = SECTION_ID.match(attrs.get("id") or "")
            if match:
                self.flush()
                self.sec = {"heading": "", "blocks": [], "boxes": []}
                self.sections[match.group(1)][int(match.group(2))] = self.sec
                return "section"
        elif ((tag == "p" and "thesis" in classes) or (tag == "ul" and "facts" in classes)
              or (tag == "span" and "basis" in classes) or (tag == "p" and self.in_foot)):
            self.in_head += 1
            return "head"
        elif tag == "footer" and "foot" in classes:
            self.in_foot = True   # its paragraphs state how the post was tested; its heading and author list are left out
            return "foot"
        elif tag == "span" and self.in_head and self.lang is None and ("l-ko" in classes or "l-en" in classes):
            self.lang = "ko" if "l-ko" in classes else "en"
            return "lang"
        return None

    def shut(self, role):
        """Ends the region an element opened."""
        if role is None:
            return
        if role == "skip":
            self.skip = False
        elif role == "block":
            self.flush()
        elif role == "lang":
            self.flush()
            self.lang = None
        elif role == "head":
            self.in_head -= 1
        elif role == "foot":
            self.in_foot = False
        elif role == "section":
            self.flush()
            self.sec = None
            self.box = None
            self.last_table = None
        elif role == "sec-head":
            self.flush()
            self.in_sec_head = False
        elif role == "heading":
            self.sec["heading"] = _inline(self.take())
        elif role == "box":
            self.flush()
            self.sec["boxes"].append({"title": self.box["title"], "text": "\n\n".join(self.box["blocks"]),
                                      "blocks": self.box["blocks"]})
            self.box = None
        elif role == "box-title":
            self.box["title"] = _inline(self.take())
        elif role == "cell":
            self.row.append(_inline("".join(self.cell)))
            self.cell = None
        elif role == "row":
            if any(self.row):
                self.table.append(" | ".join(self.row))
            self.row = None
        elif role == "table":
            rows, self.table = self.table, None
            if rows:
                sink = self.sink()
                sink.append("\n".join(rows))
                self.last_table = (sink, len(sink) - 1)
        elif role == "caption":
            text = self.take()
            sink = self.sink()
            follows_table = (self.last_table is not None and self.last_table[0] is sink
                             and self.last_table[1] == len(sink) - 1)
            if text and follows_table:
                sink[-1] = text + "\n" + sink[-1]   # the caption is the first line of its table
            elif text:
                sink.append(text)
            self.last_table = None
        elif role == "pre":
            code, self.pre = "".join(self.pre).strip("\n"), None
            if code.strip():
                self.sink().append(code)
        elif role == "figcaption":
            text = self.take()
            if text:
                self.fig.append(text)
        elif role == "figure":
            self.take()
            lines, self.fig = self.fig, None
            if lines:
                self.sink().append("\n".join(lines))


def parse_report(html):
    """A report page as {"head", "head_blocks", "sections": {lang: {N: {"heading", "main", "blocks", "boxes"}}}}.

    `head[lang]` and `main` are the blocks joined by a blank line; `head_blocks[lang]`, `blocks` and a box's
    `blocks` are the same text as a list, which is what a long passage is cut along.
    """
    parser = ReportParser()
    parser.feed(html)
    parser.close()
    sections = {}
    for lang in LANGS:
        sections[lang] = {}
        for number, sec in parser.sections[lang].items():
            sections[lang][number] = {"heading": sec["heading"], "main": "\n\n".join(sec["blocks"]),
                                      "blocks": sec["blocks"], "boxes": sec["boxes"]}
    return {"head": {lang: "\n\n".join(parser.head[lang]) for lang in LANGS},
            "head_blocks": {lang: parser.head[lang] for lang in LANGS}, "sections": sections}


def _pack(pieces, separator, limit, cut):
    """Joins pieces in order into parts of at most `limit` characters. `cut` divides a piece that is too long."""
    parts = []
    current = None
    for piece in pieces:
        candidate = piece if current is None else current + separator + piece
        if len(candidate) <= limit:
            current = candidate
            continue
        if current is not None:
            parts.append(current)
            current = None
        if len(piece) <= limit:
            current = piece
        else:
            parts.extend(cut(piece))
    if current is not None:
        parts.append(current)
    return parts


def split_long(text, limit=CHUNK_CHARS):
    """Text as parts of at most `limit` characters: cut between paragraphs, then between lines, then by length."""
    if not text.strip():
        return []

    def by_length(line):
        return [line[start:start + limit] for start in range(0, len(line), limit)]

    def by_lines(paragraph):
        return _pack(paragraph.split("\n"), "\n", limit, by_length)

    return [part for part in _pack(text.split("\n\n"), "\n\n", limit, by_lines) if part.strip()]


def _pack_pair(pieces, separator, limit, cut):
    """_pack for both languages in step: a part ends after the same piece in Korean and in English.

    `pieces` is {lang: [piece, ...]} with the same number of pieces. A part is at most `limit` characters in
    each language. `cut` divides a pair of pieces of which one is too long.
    """
    parts = []
    current = None
    for position in range(len(pieces[LANGS[0]])):
        piece = {lang: pieces[lang][position] for lang in LANGS}
        candidate = piece if current is None else {lang: current[lang] + separator + piece[lang] for lang in LANGS}
        if all(len(candidate[lang]) <= limit for lang in LANGS):
            current = candidate
            continue
        if current is not None:
            parts.append(current)
            current = None
        if all(len(piece[lang]) <= limit for lang in LANGS):
            current = piece
        else:
            parts.extend(cut(piece))
    if current is not None:
        parts.append(current)
    return parts


def split_pair(blocks, limit=CHUNK_CHARS):
    """The parts of a passage in both languages, as ([{lang: text}, ...], aligned).

    `blocks` is {lang: [block, ...]}. With the same number of blocks in both languages every part ends after
    the same block, so a part holds the same paragraphs in Korean and in English. A block that is too long is
    cut inside, at the same paragraphs or lines when both languages have the same number of them. Otherwise
    each language is cut on its own and the parts are paired by order. `aligned` is False when that pairing
    put different text side by side: the caller reports it.
    """
    def by_order(parts):
        return [{lang: parts[lang][position] if position < len(parts[lang]) else "" for lang in LANGS}
                for position in range(max(len(parts[lang]) for lang in LANGS))]

    def separately(piece):
        return by_order({lang: split_long(piece[lang], limit) for lang in LANGS})

    def inside(piece):
        for separator in ("\n\n", "\n"):
            inner = {lang: piece[lang].split(separator) for lang in LANGS}
            if len(inner[LANGS[0]]) > 1 and len({len(inner[lang]) for lang in LANGS}) == 1:
                return _pack_pair(inner, separator, limit, inside if separator == "\n\n" else separately)
        return separately(piece)

    counts = [len(blocks[lang]) for lang in LANGS]
    if len(set(counts)) == 1:
        parts = _pack_pair(blocks, "\n\n", limit, inside)
        same_blocks = True
    else:
        parts = separately({lang: "\n\n".join(blocks[lang]) for lang in LANGS})
        same_blocks = len(parts) <= 1
    parts = [part for part in parts if any(part[lang].strip() for lang in LANGS)]
    one_language = min(counts) == 0   # a passage that exists in one language only is reported by the caller
    lopsided = any(not part[lang].strip() for part in parts for lang in LANGS)
    return parts, one_language or (same_blocks and not lopsided)


def collect_posts(root):
    """Every report post under docs/techblog/<category>/, newest first. `report` is the path of its page."""
    root = pathlib.Path(root)
    posts = []
    for path in sorted((root / "docs" / "techblog").glob("*/*.md")):
        meta = front_matter(path)
        source = meta.get("report_src")
        if meta.get("layout") != "report" or not isinstance(source, str) or not source:
            continue   # a listing page, or a post that is not a report
        tags = meta.get("tags", [])
        posts.append({
            "slug": path.stem,
            "url": "/docs/techblog/%s/%s/" % (path.parent.name, path.stem),
            "category": path.parent.name,
            "date": str(meta.get("date", ""))[:10],
            "tags": [str(tag) for tag in tags] if isinstance(tags, list) else [str(tags)],
            "title": {"ko": str(meta.get("title", "")), "en": str(meta.get("title_en") or meta.get("title", ""))},
            "excerpt": {"ko": str(meta.get("excerpt", "")), "en": str(meta.get("excerpt_en", ""))},
            "report": root / source.lstrip("/"),
        })
    posts.sort(key=lambda post: post["slug"])
    posts.sort(key=lambda post: post["date"], reverse=True)   # stable: the same day stays in slug order
    return posts


def _post_chunks(slug, number, parsed, problems):
    """The passages of one post: the summary, then each chapter's main text followed by its folded boxes."""
    chunks = []

    def add(chunk_id, sec, kind, heading, box, blocks, what):
        parts, aligned = split_pair(blocks)
        if not aligned:
            problems.append(("WARN", slug, "%s has %d blocks in Korean and %d in English, or a long block that differs: "
                             "its parts do not hold the same text in both languages"
                             % (what, len(blocks["ko"]), len(blocks["en"]))))
        for position, text in enumerate(parts):
            chunks.append({
                "id": chunk_id if position == 0 else "%s.p%d" % (chunk_id, position + 1),
                "post": number, "sec": sec, "kind": kind, "heading": heading, "box": box, "text": text,
            })

    add("%s#s0" % slug, 0, "main", {lang: "" for lang in LANGS}, None, parsed["head_blocks"], "the summary")
    missing = {"heading": "", "blocks": [], "boxes": []}
    for sec in sorted(set(parsed["sections"]["ko"]) | set(parsed["sections"]["en"])):
        found = {lang: parsed["sections"][lang].get(sec) for lang in LANGS}
        both = all(found[lang] is not None for lang in LANGS)
        if not both:
            problems.append(("WARN", slug, "chapter %d is in %s only" % (sec, "Korean" if found["en"] is None else "English")))
        chapter = {lang: found[lang] or missing for lang in LANGS}
        heading = {lang: chapter[lang]["heading"] for lang in LANGS}
        add("%s#s%d" % (slug, sec), sec, "main", heading, None, {lang: chapter[lang]["blocks"] for lang in LANGS},
            "chapter %d" % sec)
        counts = {lang: len(chapter[lang]["boxes"]) for lang in LANGS}
        if both and counts["ko"] != counts["en"]:
            problems.append(("WARN", slug, "chapter %d has %d folded boxes in Korean and %d in English"
                             % (sec, counts["ko"], counts["en"])))
        for position in range(max(counts.values())):
            box = {lang: chapter[lang]["boxes"][position] if position < counts[lang] else {"title": "", "blocks": []}
                   for lang in LANGS}
            add("%s#s%d.b%d" % (slug, sec, position + 1), sec, "box", heading,
                {lang: box[lang]["title"] for lang in LANGS}, {lang: box[lang]["blocks"] for lang in LANGS},
                "box %d of chapter %d" % (position + 1, sec))
    return chunks


def build_index(root, now=None):
    """The index of the site at `root` and the problems met: [(level, slug, message)], level ERROR or WARN."""
    problems = []
    posts = []
    chunks = []
    for post in collect_posts(root):
        try:
            parsed = parse_report(post["report"].read_text(encoding="utf-8"))
        except Exception as exc:   # one unreadable post is left out and reported, the others are still indexed
            problems.append(("ERROR", post["slug"], "the report cannot be read (%s: %s)" % (type(exc).__name__, exc)))
            continue
        if not parsed["sections"]["ko"] and not parsed["sections"]["en"]:
            problems.append(("ERROR", post["slug"], "the report has no chapter"))
            continue
        chunks.extend(_post_chunks(post["slug"], len(posts), parsed, problems))
        posts.append({field: post[field] for field in POST_FIELDS})
    # built_at is left out of the hash: a daily rebuild of unchanged posts keeps the same hash
    content = json.dumps({"posts": posts, "chunks": chunks}, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    moment = now if now is not None else datetime.datetime.now(datetime.timezone.utc)
    if moment.tzinfo is not None:
        moment = moment.astimezone(datetime.timezone.utc)
    index = {   # the server reads built_at from the first bytes of the file: keep this key order
        "version": INDEX_VERSION,
        "built_at": moment.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "content_hash": hashlib.sha256(content.encode("utf-8")).hexdigest(),
        "posts": posts,
        "chunks": chunks,
    }
    return index, problems


def main(argv=None):
    parser = argparse.ArgumentParser(description="Build the chat index of the blog posts.")
    parser.add_argument("--root", default=str(pathlib.Path(__file__).resolve().parents[1]),
                        help="the site root (default: the repository of this script)")
    parser.add_argument("--out", default="assets/chat/index.json", help="the index file, relative to --root")
    parser.add_argument("--check", action="store_true",
                        help="write nothing; exit 1 when a post cannot be indexed")
    args = parser.parse_args(argv)
    root = pathlib.Path(args.root)
    index, problems = build_index(root)
    for level, slug, message in problems:
        print("%s %s: %s" % (level, slug, message), file=sys.stderr)
    errors = sum(1 for problem in problems if problem[0] == "ERROR")
    body = (json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
    summary = "posts=%d chunks=%d bytes=%d errors=%d warnings=%d" % (
        len(index["posts"]), len(index["chunks"]), len(body), errors, len(problems) - errors)
    if not index["posts"]:
        print("ERROR no post was indexed under %s" % (root / "docs" / "techblog"), file=sys.stderr)
        print(summary)
        return 1
    if args.check:
        print(summary)
        return 1 if errors else 0
    out = root / args.out
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(body)
    print(summary)
    return 0


if __name__ == "__main__":
    sys.exit(main())
