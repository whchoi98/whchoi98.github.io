#!/usr/bin/env python3
"""Write _data/popular.json: the posts with the most views, for the home page.

Usage: python3 scripts/fetch_popular.py   (run from anywhere; the deploy workflow runs it before `jekyll build`)

The counts come from the GoatCounter public counter, the same endpoint assets/js/main.js
calls for the view count on a post page. The home layout shows the list when the file
exists and hides the section when it does not. The file is generated and not committed.

A count that cannot be read never fails the build: the script warns, writes nothing and
exits 0. An incomplete set of counts would rank the posts wrongly, so the file is only
written when every post returned a count.
"""
import argparse
import concurrent.futures
import datetime
import json
import os
import pathlib
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

POST_LAYOUTS = ("post", "report")   # the layouts _layouts/home.html lists as posts
DEFAULT_LAYOUT = "post"             # _config.yml defaults for docs/techblog
KST = datetime.timezone(datetime.timedelta(hours=9))
USER_AGENT = "blog-popular-fetch/1.0"


def site_code(root):
    """The GoatCounter site code from _config.yml (`goatcounter: <code>`), or None."""
    text = (pathlib.Path(root) / "_config.yml").read_text(encoding="utf-8")
    match = re.search(r"^goatcounter:\s*([A-Za-z0-9_-]+)", text, flags=re.M)
    return match.group(1) if match else None


def front_matter(path):
    """The one-line `key: value` pairs of a page's front matter. Lists and nested values are skipped."""
    lines = pathlib.Path(path).read_text(encoding="utf-8").splitlines()
    if not lines or lines[0].strip() != "---":
        return {}
    data = {}
    for line in lines[1:]:
        if line.strip() == "---":
            break
        match = re.match(r"^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$", line)
        if match:
            data[match.group(1)] = match.group(2).strip().strip("\"'")
    return data


def collect_posts(root):
    """Every post under docs/techblog as {"url", "date"}. The URL follows `permalink: pretty`."""
    root = pathlib.Path(root)
    posts = []
    for path in sorted((root / "docs" / "techblog").rglob("*.md")):
        meta = front_matter(path)
        if meta.get("layout", DEFAULT_LAYOUT) not in POST_LAYOUTS:
            continue
        if meta.get("permalink"):
            url = meta["permalink"]
        else:
            rel = path.relative_to(root).with_suffix("")
            if rel.name == "index":
                rel = rel.parent
            url = "/" + rel.as_posix() + "/"
        posts.append({"url": url, "date": meta.get("date", "")[:10]})
    return posts


def parse_count(text):
    """The counter gives the count as text with a thousands separator: keep the digits."""
    digits = re.sub(r"\D", "", str(text))
    return int(digits) if digits else 0


def fetch_count(base, url, opener=urllib.request.urlopen, sleep=time.sleep, tries=3):
    """The view count of one post path, or None when it could not be read.

    404 is the counter's answer for a path nobody has opened yet, so it counts as 0.
    Any other failure is retried, with a longer wait each time.
    """
    address = base + "/counter/" + urllib.parse.quote(url, safe="") + ".json"
    request = urllib.request.Request(address, headers={"User-Agent": USER_AGENT})
    for attempt in range(tries):
        try:
            with opener(request, timeout=15) as response:
                return parse_count(json.loads(response.read().decode("utf-8")).get("count", ""))
        except urllib.error.HTTPError as error:
            if error.code == 404:
                return 0
        except (OSError, ValueError, AttributeError):
            pass
        if attempt < tries - 1:
            sleep(attempt + 1)
    return None


def rank(posts, counts, top):
    """The top posts by count. A tie goes to the newer post; a post with no views is left out."""
    seen = [p for p in posts if counts.get(p["url"], 0) > 0]
    seen.sort(key=lambda p: p["url"])
    seen.sort(key=lambda p: p["date"], reverse=True)
    seen.sort(key=lambda p: counts[p["url"]], reverse=True)
    return [{"url": p["url"], "count": counts[p["url"]], "count_text": format(counts[p["url"]], ",")}
            for p in seen[:top]]


def warn(message):
    """A warning on stderr, and an annotation on the run page when GitHub Actions runs the script."""
    if os.environ.get("GITHUB_ACTIONS") == "true":
        print("::warning title=Popular posts::" + message)
    print("WARN: " + message, file=sys.stderr)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--root", default=str(pathlib.Path(__file__).resolve().parents[1]), help="site root")
    parser.add_argument("--out", help="output file (default: <root>/_data/popular.json)")
    parser.add_argument("--top", type=int, default=5, help="how many posts to list")
    parser.add_argument("--workers", type=int, default=4, help="requests sent at the same time")
    parser.add_argument("--counts", help="read the counts from this JSON file ({url: count}) and skip the network")
    args = parser.parse_args(argv)

    root = pathlib.Path(args.root)
    out = pathlib.Path(args.out) if args.out else root / "_data" / "popular.json"
    posts = collect_posts(root)
    if not posts:
        warn("no posts found under docs/techblog; the popular list is left as it is")
        return 0

    if args.counts:
        given = json.loads(pathlib.Path(args.counts).read_text(encoding="utf-8"))
        counts = {p["url"]: given.get(p["url"]) for p in posts}
    else:
        code = site_code(root)
        if not code:
            warn("no goatcounter code in _config.yml; the popular list is left as it is")
            return 0
        base = "https://%s.goatcounter.com" % code
        # One request per post takes about a second each: a few at a time keeps the build short.
        urls = [post["url"] for post in posts]
        with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
            counts = dict(zip(urls, pool.map(lambda url: fetch_count(base, url), urls)))

    failed = sorted(url for url, count in counts.items() if count is None)
    if failed:
        warn("%d of %d counts could not be read (first: %s); the popular list is left as it is"
             % (len(failed), len(posts), failed[0]))
        return 0

    ranked = rank(posts, counts, args.top)
    if not ranked:
        warn("no post has a view yet; the popular list is left as it is")
        return 0

    data = {
        "updated": datetime.datetime.now(KST).strftime("%Y-%m-%d"),
        "basis": "total",
        "posts": ranked,
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    temp = out.with_name(out.name + ".tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(out)
    print("popular: %d posts counted, top %d written to %s" % (len(posts), len(ranked), out))
    for item in ranked:
        print("  %6s  %s" % (item["count_text"], item["url"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
