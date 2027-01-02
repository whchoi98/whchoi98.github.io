# Architecture

<a href="#english"><img src="https://img.shields.io/badge/lang-English-blue.svg" alt="English"></a>
<a href="#korean"><img src="https://img.shields.io/badge/lang-한국어-red.svg" alt="Korean"></a>

---

<a id="english"></a>

# English

## System Overview

whchoi98.github.io is a Jekyll 4.3 static blog with a fully custom theme, deployed to GitHub Pages via GitHub Actions.
Posts are self-contained "techblogs"-format HTML documents (KO/EN dual pages embedded) rendered through an iframe-isolating `report` layout, with front-matter-only Markdown files acting as routing containers.
The primary flow: author writes a report HTML, QA validates it, a push to main triggers Actions, and Pages serves the built site.

## Components

### Content Layer
- **docs/techblog/<category>/** -- One directory per category (aiml, aws-core, cloud-security, container, observability, networking, database, data-analytics). Each post is a triple: `<slug>.md` (front matter only: layout report, report_src, title/title_en, date, category, tags, excerpt/excerpt_en), `<slug>-report.html` (the bilingual report page), and `<slug>-assets/` (the images the report refers to). All three are built by the `my-plugins:techblogs` skill; the report HTML is never edited by hand.
- **docs/workshop/** -- 50+ hands-on workshop documents rendered with the `doc` layout (sidebar navigation). Layout is applied via `_config.yml` defaults, not per-file front matter.
- **index.md / tags.md / about.md** -- Root pages using `home`, `tags`, and `about` layouts.
- **docs/decisions|runbooks|reference/, docs/architecture.md, docs/onboarding.md** -- Internal docs, excluded from the Jekyll build by `_config.yml` exclude.

### Presentation Layer
- **_layouts/** -- Eight layouts: `default` (skeleton, pre-paint theme/language script), `home`, `post`, `report` (iframe-isolated post rendering), `tags`, `listing`, `about`, `doc`.
- **_includes/topbar.html** -- Top navigation with theme (dark/light) and language (KO/EN) toggles.
- **assets/css/main.css** -- Single stylesheet; CSS variables on `:root` with `html.dark` overrides.
- **assets/js/main.js** -- Vanilla JS: theme toggle, language toggle (`html.lang-en` + `.l-ko`/`.l-en` spans), home search, tag filter, table of contents. State persists in localStorage. The block between `/* chat:begin */` and `/* chat:end */` at the end of the file is the chat window ("Ask this blog").
- **assets/icons/** -- Category SVG icons; filenames match `blog_categories[].icon` in `_config.yml`.

### Build & Deploy Layer
- **_config.yml** -- Site metadata, category registry (`blog_categories`), path-based layout defaults, and the exclude list that keeps internal docs out of the public site.
- **.github/workflows/pages-deploy.yml** -- On push to main and once a day on a schedule (03:20 KST): checkout, Ruby 3.3 setup with bundler cache, `bash scripts/build-lab-zip.sh` (generates `ccw-hands-on-lab/ClaudeCode_Workshop_HandsOnLab.zip`, force-included via `_config.yml` `include`), `python3 scripts/fetch_popular.py` (reads the GoatCounter view count of every post and writes `_data/popular.json` for the home page; the step never fails the run), `python3 scripts/build_chat_index.py` (cuts every report post into chapter-sized passages and writes `assets/chat/index.json` for the blog chat; the step never fails the run), `bundle exec jekyll build`, upload artifact, deploy to GitHub Pages.
- **Local build** -- `PATH="$HOME/.local/share/gem/ruby/3.2.0/bin:$PATH" bundle exec jekyll build -d _site` for pre-push verification.

### Authoring Pipeline Layer
- **Write** -- the `my-plugins:techblogs` skill works in a folder outside this repository (`meta.json`, `ko.body.html`, `en.body.html`, `images/`) and `build_post.py` fills the skill's template: masthead, horizontal section menu, sections, tables and figures in boxes, code boxes with a copy button, reference table. Fonts come from `assets/fonts/`.
- **Validate** -- `python3 "$TECHBLOGS/scripts/check_post.py" <report.html> --blog .` enforces the template, the Korean and English element pairs, caption numbers, image files and the front matter (exit 1 on ERROR). `TECHBLOGS` is the skill folder.
- **Translate** -- the Korean and the English text sit in the same report HTML with the same structure; front matter carries `title_en`/`excerpt_en`.
- **Place** -- `place_post.py` copies the three outputs into `docs/techblog/<category>/` and runs `jekyll build`. A post republished from another site keeps the original date, links to the original and points its canonical link at it.

## Full Architecture Diagram

```mermaid
flowchart TB
  subgraph authoring[Authoring Pipeline]
    W[techblogs skill: work folder] --> Q[build_post.py and check_post.py]
    Q --> T[place_post.py: md + report HTML + assets]
  end
  subgraph content[Content Layer]
    P[docs/techblog: post md + report HTML + assets folder]
    K[docs/workshop: 50+ docs]
    R[index.md / tags.md / about.md]
  end
  subgraph presentation[Presentation Layer]
    L[_layouts: default/home/post/report/tags/listing/about/doc]
    I[_includes/topbar.html]
    C[assets: main.css / main.js / icons]
  end
  subgraph build[Build & Deploy]
    G[_config.yml: categories, defaults, exclude]
    GA[GitHub Actions pages-deploy.yml]
    GP([GitHub Pages])
  end
  T --> P
  P --> L
  K --> L
  R --> L
  I --> L
  C --> L
  G --> GA
  L --> GA
  GA --> GP
```

## Data Flow Summary

Publishing a post - the critical path:

```mermaid
flowchart LR
  Work[Work folder] --> BuildPost[build_post.py] --> Check[check_post.py] --> Place[place_post.py] --> Build[jekyll build verify] --> Push[git push main] --> Actions[GitHub Actions] --> Pages([GitHub Pages])
```

## Infrastructure

### Hosting
- GitHub Pages (github.io), built by GitHub Actions on ubuntu-latest with Ruby 3.3

### Resources
| Component | Resource | Description |
|-----------|----------|-------------|
| Repository | github.com/whchoi98/whchoi98.github.io | Source of truth; main push = deploy |
| CI/CD | .github/workflows/pages-deploy.yml | Build (jekyll) + deploy (actions/deploy-pages) |
| Site | https://whchoi98.github.io | Public site, pretty permalinks |

## Key Design Decisions

- **Report iframe isolation** -- The `report` layout embeds each self-contained report HTML in an iframe instead of inlining it. Report documents carry their own full CSS/JS (fonts, theme, terminal code blocks); inlining them would collide with the site stylesheet and force every report to conform to site chrome. The iframe keeps both stylesheets sovereign at the cost of a scroll/height bridge.
- **docs/ content conventions** -- All public content lives under `docs/` (`techblog` per-category triples, `workshop` flat docs), while internal docs share the same `docs/` tree but are excluded via `_config.yml`. One tree for humans, one exclude list for the build - no separate private repo needed.
- **Dual-language mechanism** -- Site chrome switches KO/EN by toggling `html.lang-en` and showing `.l-ko`/`.l-en` span pairs (no page reload, no duplicate routes); report documents embed both language pages internally. This trades some payload size for zero routing complexity and a single canonical URL per post.
- **Canonical URLs** -- Each report HTML declares `<link rel="canonical">` pointing to the post's pretty URL (`/docs/techblog/<category>/<slug>/`), so search engines index the framed post page, not the raw report file that is also directly reachable.
- **site.pages over _posts collection** -- Posts are ordinary pages sorted by `date` front matter, keeping category directories as plain folders and permalinks fully path-derived.
- **Popular posts ranked at build time** -- The five most viewed posts on the home page come from `_data/popular.json`, which `scripts/fetch_popular.py` writes before each Jekyll build from the GoatCounter public counter (one request per post). Ranking in the browser would cost every home visit one request per post, and a hand-kept list would not follow the counts. The file is generated and never committed, and the workflow runs once a day, so the ranking is at most a day old. When any count cannot be read the file is not written and the home page hides the section instead of showing a wrong ranking. The public counter only gives total views; a ranking over a period would need the GoatCounter API and a token.
- **Chat index built at build time** -- `scripts/build_chat_index.py` (Python standard library only, no install step) reads the front matter and the report HTML of every post under `docs/techblog/<category>/` and writes `assets/chat/index.json` before each Jekyll build. A post gives one passage for its summary (the test basis of the masthead, the thesis, the key facts and the notes about the post in the footer), one for the main text of each chapter and one for each folded box, with the Korean and the English text side by side; a passage longer than 3,000 characters is cut between blocks, after the same block in both languages, so each part holds the same paragraphs in Korean and in English. A superscript is written with a caret (`2^30`) and a reference number is left out. The blog chat server reads this file from the published site, so the blog needs no search service of its own and the index is never older than the last build. The file is generated and never committed. A post that cannot be parsed is left out and reported, and the workflow step has `continue-on-error: true`, so the index never stops a deployment; `tests/structure/test-chat-index.sh` builds the index of every post before a push and fails when a report does not parse, when its two languages have different chapters or folded boxes, or when a long passage cannot be cut at the same place in both languages.
- **Chapter links (`#sN`)** -- A post address that ends in `#sN` opens at chapter N. The report lives in an iframe, so the browser cannot resolve the fragment by itself: the script in `_layouts/report.html` reads `location.hash`, finds `ko-sN` or `en-sN` in the framed document (the language on screen first) and scrolls the outer window, on load and on `hashchange`. During the first three seconds it scrolls again whenever the report changes height (late fonts and images), unless the reader has already scrolled. `#s0` is the top of the report. The passage ids of the chat index (`<slug>#sN`) use the same numbers, so a source in a chat answer links straight to its chapter.
- **Contents that follow the reader (`rail: true`)** -- A report is an iframe as tall as its text, so nothing inside it can follow the scroll. For a post with `rail: true` in its front matter, `_layouts/report.html` loads the report with `?embed=rail` (the report keeps an empty column and hides its own contents) and paints the contents outside the iframe: a column on the right, or one line at the top on a narrow screen. Position, progress and minutes left come from `readingState` and `paintRail` of the report. Posts without the key look as before.
- **Chat window in the site script, switched by one setting** -- The window that answers questions from the posts is one block at the end of `assets/js/main.js` and one section at the end of `assets/css/main.css`: no build step, no library, like the rest of the site chrome. `_layouts/default.html` passes the `chat` settings of `_config.yml` as a JSON script (`#chat-config`). With `chat.enabled: false` the button appears only on an address that carries `?chat=preview`, so the window can be tried on the published site before readers see it, and setting the value back to `false` and deploying turns it off. The value is `true` since the public release. The page sends nothing to the chat server until the button is pressed; the first request is `GET /health` when the window opens. The answer's text is escaped as a whole before bold, code, lists and source numbers become elements, and a link is made only from the source list the server sends, after a check that its address is a post of this blog. The conversation stays in the tab's `sessionStorage`. The server that writes the answers is not part of this repository; the only address of it here is `chat.endpoint`. The first half of the block is functions that need no page, so `tests/structure/chat_widget_checks.mjs` runs them in `node:vm`. The second half, which draws the button and the window, runs in `tests/structure/chat_widget_dom_checks.mjs` against a stand-in for the page: the checks cover what is sent and when, which source becomes a link, and where focus goes.

## Operations
- Deployment: verified local build, then push to main (see `.claude/commands/deploy.md`)
- Runbooks: see [docs/runbooks/](runbooks/) (template: `.template.md`)

---

<a id="korean"></a>

# 한국어

## 시스템 개요

whchoi98.github.io는 완전 커스텀 테마의 Jekyll 4.3 정적 블로그이며, GitHub Actions를 통해 GitHub Pages에 배포됩니다.
게시물은 자립형 "techblogs" 형식 HTML 문서(KO/EN 이중 페이지 내장)로, iframe 격리 방식의 `report` 레이아웃을 통해 렌더링되며, front matter만 담은 Markdown 파일이 라우팅 컨테이너 역할을 합니다.
핵심 흐름: 리포트 HTML 작성 → QA 검증 → main push → Actions 빌드 → Pages 서빙입니다.

## 구성요소

### Content Layer
- **docs/techblog/<카테고리>/** -- 카테고리별 디렉토리 (aiml, aws-core, cloud-security, container, observability, networking, database, data-analytics). 게시물은 3종 세트입니다: `<slug>.md`(front matter 전용: layout report, report_src, title/title_en, date, category, tags, excerpt/excerpt_en), `<slug>-report.html`(한영 리포트 페이지), `<slug>-assets/`(리포트가 가리키는 그림). 세 가지 모두 `my-plugins:techblogs` 스킬이 빌드하며, 리포트 HTML은 직접 고치지 않습니다.
- **docs/workshop/** -- `doc` 레이아웃(사이드바 네비게이션)으로 렌더링되는 핸즈온 워크샵 문서 50여 개. 레이아웃은 파일별 front matter가 아닌 `_config.yml` defaults로 적용됩니다.
- **index.md / tags.md / about.md** -- `home`, `tags`, `about` 레이아웃을 쓰는 루트 페이지.
- **docs/decisions|runbooks|reference/, docs/architecture.md, docs/onboarding.md** -- 내부 문서. `_config.yml` exclude로 Jekyll 빌드에서 제외됩니다.

### Presentation Layer
- **_layouts/** -- 레이아웃 8종: `default`(골격, 첫 페인트 전 테마/언어 스크립트), `home`, `post`, `report`(iframe 격리 게시물 렌더링), `tags`, `listing`, `about`, `doc`.
- **_includes/topbar.html** -- 테마(다크/라이트)와 언어(KO/EN) 토글이 있는 상단 네비게이션.
- **assets/css/main.css** -- 단일 스타일시트. `:root` CSS 변수 + `html.dark` 오버라이드.
- **assets/js/main.js** -- Vanilla JS: 테마 토글, 언어 토글(`html.lang-en` + `.l-ko`/`.l-en` 스팬), 홈 검색, 태그 필터, 목차. 상태는 localStorage에 저장됩니다. 파일 끝의 `/* chat:begin */`과 `/* chat:end */` 사이 블록이 챗 창("블로그에 질문하기")입니다.
- **assets/icons/** -- 카테고리 SVG 아이콘. 파일명이 `_config.yml`의 `blog_categories[].icon` 값과 일치합니다.

### Build & Deploy Layer
- **_config.yml** -- 사이트 메타데이터, 카테고리 레지스트리(`blog_categories`), 경로 기반 레이아웃 defaults, 내부 문서를 공개 사이트에서 배제하는 exclude 목록.
- **.github/workflows/pages-deploy.yml** -- main push 시와 하루 한 번 예약 실행(03:20 KST): checkout, Ruby 3.3 + bundler 캐시, `python3 scripts/fetch_popular.py`(글마다 GoatCounter 조회수를 읽어 홈 화면용 `_data/popular.json` 생성. 이 단계는 실패해도 실행을 멈추지 않음), `python3 scripts/build_chat_index.py`(리포트 게시물을 챕터 단위 조각으로 나눠 블로그 챗용 `assets/chat/index.json` 생성. 이 단계는 실패해도 실행을 멈추지 않음), `bundle exec jekyll build`, 아티팩트 업로드, GitHub Pages 배포.
- **로컬 빌드** -- push 전 검증용: `PATH="$HOME/.local/share/gem/ruby/3.2.0/bin:$PATH" bundle exec jekyll build -d _site`

### Authoring Pipeline Layer
- **작성** -- `my-plugins:techblogs` 스킬이 이 저장소 밖의 작업 폴더(`meta.json`, `ko.body.html`, `en.body.html`, `images/`)에서 일하고, `build_post.py`가 스킬의 템플릿을 채웁니다. 머리, 가로 이동 메뉴, 절, 상자 안의 표와 그림, 복사 버튼이 있는 코드 상자, 참고 자료 표로 구성됩니다. 글꼴은 `assets/fonts/`에서 받습니다.
- **검증** -- `python3 "$TECHBLOGS/scripts/check_post.py" <report.html> --blog .`가 템플릿 일치, 한국어와 영어의 구성 요소 짝, 캡션 번호, 그림 파일, front matter를 검사합니다 (ERROR 시 exit 1). `TECHBLOGS`는 스킬 폴더입니다.
- **번역** -- 한국어와 영어 본문을 같은 구조로 한 리포트 HTML에 담고, front matter가 `title_en`/`excerpt_en`을 보유합니다.
- **배치** -- `place_post.py`가 결과물 세 가지를 `docs/techblog/<카테고리>/`에 복사하고 `jekyll build`를 실행합니다. 다른 곳에 먼저 게시한 글은 원문 게시일을 유지하고 원문 링크를 두며 canonical 링크가 원문을 가리킵니다.

## 전체 아키텍처 다이어그램

```mermaid
flowchart TB
  subgraph authoring[Authoring Pipeline]
    W[techblogs skill: work folder] --> Q[build_post.py and check_post.py]
    Q --> T[place_post.py: md + report HTML + assets]
  end
  subgraph content[Content Layer]
    P[docs/techblog: post md + report HTML + assets folder]
    K[docs/workshop: 50+ docs]
    R[index.md / tags.md / about.md]
  end
  subgraph presentation[Presentation Layer]
    L[_layouts: default/home/post/report/tags/listing/about/doc]
    I[_includes/topbar.html]
    C[assets: main.css / main.js / icons]
  end
  subgraph build[Build & Deploy]
    G[_config.yml: categories, defaults, exclude]
    GA[GitHub Actions pages-deploy.yml]
    GP([GitHub Pages])
  end
  T --> P
  P --> L
  K --> L
  R --> L
  I --> L
  C --> L
  G --> GA
  L --> GA
  GA --> GP
```

## 데이터 흐름 요약

글 게시의 크리티컬 패스:

```mermaid
flowchart LR
  Work[Work folder] --> BuildPost[build_post.py] --> Check[check_post.py] --> Place[place_post.py] --> Build[jekyll build verify] --> Push[git push main] --> Actions[GitHub Actions] --> Pages([GitHub Pages])
```

## 인프라

### 호스팅
- GitHub Pages (github.io). GitHub Actions ubuntu-latest + Ruby 3.3으로 빌드

### 리소스
| 구성요소 | 리소스 | 설명 |
|-----------|----------|-------------|
| Repository | github.com/whchoi98/whchoi98.github.io | 단일 소스. main push가 곧 배포 |
| CI/CD | .github/workflows/pages-deploy.yml | 빌드(jekyll) + 배포(actions/deploy-pages) |
| Site | https://whchoi98.github.io | 공개 사이트, pretty permalink |

## 핵심 설계 결정

- **report iframe 격리** -- `report` 레이아웃은 자립형 리포트 HTML을 인라인이 아닌 iframe으로 삽입합니다. 리포트 문서는 자체 CSS/JS(폰트, 테마, 터미널 코드블록)를 온전히 갖고 있어, 인라인 삽입 시 사이트 스타일시트와 충돌하고 모든 리포트가 사이트 크롬에 종속됩니다. iframe은 스크롤/높이 브리지 비용을 치르는 대신 양쪽 스타일의 독립성을 보장합니다.
- **docs/ 적재 규약** -- 모든 공개 콘텐츠는 `docs/` 아래에 둡니다 (`techblog`는 카테고리별 3종 세트, `workshop`은 평면 문서). 내부 문서도 같은 `docs/` 트리를 공유하되 `_config.yml` exclude로 빌드에서 배제합니다. 사람에게는 하나의 트리, 빌드에는 하나의 exclude 목록 - 별도 비공개 저장소가 필요 없습니다.
- **이중 언어 메커니즘** -- 사이트 크롬은 `html.lang-en` 클래스 토글과 `.l-ko`/`.l-en` 스팬 쌍으로 KO/EN을 전환합니다 (페이지 리로드 없음, 중복 라우트 없음). 리포트 문서는 내부에 양 언어 페이지를 내장합니다. 페이로드가 다소 커지는 대신 라우팅 복잡도가 0이고 게시물당 canonical URL이 하나로 유지됩니다.
- **Canonical URL** -- 각 리포트 HTML은 `<link rel="canonical">`로 게시물의 pretty URL(`/docs/techblog/<카테고리>/<slug>/`)을 선언합니다. 직접 접근 가능한 리포트 원본 파일이 아니라 프레임된 게시물 페이지가 검색엔진에 색인되도록 하기 위함입니다.
- **_posts 컬렉션 대신 site.pages** -- 게시물은 `date` front matter로 정렬되는 일반 페이지입니다. 카테고리 디렉토리를 평범한 폴더로 유지하고 permalink를 경로에서 그대로 도출합니다.
- **인기 글 순위는 빌드 시점에 결정** -- 홈 화면의 조회수 상위 5편은 `_data/popular.json`에서 나옵니다. `scripts/fetch_popular.py`가 Jekyll 빌드 전에 GoatCounter 공개 카운터를 글마다 한 번씩 호출해 이 파일을 만듭니다. 브라우저에서 순위를 내면 홈을 열 때마다 글 수만큼 요청이 나가고, 손으로 관리하는 목록은 조회수를 반영하지 못합니다. 파일은 생성물이라 커밋하지 않고, 워크플로가 하루 한 번 실행되므로 순위는 최대 하루 늦습니다. 조회수를 한 건이라도 읽지 못하면 파일을 만들지 않아 홈 화면이 틀린 순위 대신 영역을 숨깁니다. 공개 카운터는 누적 조회수만 제공하므로 기간별 순위에는 GoatCounter API와 토큰이 필요합니다.
- **챗 색인은 빌드 시점에 생성** -- `scripts/build_chat_index.py`(Python 표준 라이브러리만 사용, 설치 단계 없음)가 Jekyll 빌드 전에 `docs/techblog/<카테고리>/`의 모든 게시물에서 front matter와 리포트 HTML을 읽어 `assets/chat/index.json`을 만듭니다. 게시물 하나는 요약(머리의 유형 줄, 요약 문단, 요점, 바닥글의 "이 글에 대하여" 문단) 조각 하나, 챕터마다 본문 층 조각 하나, 접는 상자마다 조각 하나가 되고 조각에는 한국어와 영어 글이 함께 들어갑니다. 3,000자를 넘는 조각은 블록 사이에서 나누며 두 언어를 같은 블록 뒤에서 나누므로 나눈 부분마다 한국어와 영어의 문단이 같습니다. 위 첨자는 `2^30`처럼 캐럿으로 쓰고 참고 자료 번호는 뺍니다. 블로그 챗 서버가 게시된 사이트에서 이 파일을 읽으므로 블로그에는 별도의 검색 서비스가 필요 없고 색인은 마지막 빌드와 같은 시점의 내용입니다. 파일은 생성물이라 커밋하지 않습니다. 파싱하지 못한 게시물은 색인에서 빼고 오류로 출력하며 워크플로 단계에 `continue-on-error: true`를 설정해 색인 때문에 배포가 멈추지 않습니다. `tests/structure/test-chat-index.sh`가 push 전에 모든 게시물의 색인을 만들어 보고, 파싱되지 않는 리포트, 두 언어의 챕터나 접는 상자가 다른 리포트, 긴 조각을 두 언어의 같은 자리에서 나눌 수 없는 리포트가 있으면 실패합니다.
- **챕터 링크 (`#sN`)** -- 게시물 주소 끝에 `#sN`을 붙이면 N번 챕터에서 열립니다. 리포트가 iframe 안에 있어 브라우저가 이 프래그먼트를 직접 처리하지 못하므로 `_layouts/report.html`의 스크립트가 `location.hash`를 읽어 iframe 문서의 `ko-sN`이나 `en-sN`(화면 언어 우선)을 찾고 바깥 창을 스크롤합니다. 처음 열 때와 `hashchange` 때 동작합니다. 처음 3초 동안은 글꼴과 그림이 늦게 로드되어 리포트의 높이가 바뀔 때마다 다시 맞추고, 독자가 그 사이에 직접 스크롤하면 그만둡니다. `#s0`은 리포트의 맨 위입니다. 챗 색인의 조각 id(`<slug>#sN`)가 같은 번호를 사용하므로 챗 답변의 출처가 해당 챕터로 바로 연결됩니다.
- **따라오는 목차 (`rail: true`)** -- 리포트는 본문 높이 그대로인 iframe이라 안에 있는 요소는 스크롤을 따라올 수 없습니다. front matter에 `rail: true`가 있는 글은 `_layouts/report.html`이 리포트를 `?embed=rail`로 불러오고(리포트는 빈 칸만 남기고 자체 목차를 숨깁니다) 목차를 iframe 바깥에 그립니다. 넓은 화면에서는 오른쪽 칸이고 좁은 화면에서는 위쪽의 한 줄입니다. 읽는 위치, 진행 정도, 남은 시간은 리포트의 `readingState`와 `paintRail`이 계산합니다. 이 값이 없는 글은 이전과 같습니다.
- **챗 창은 사이트 스크립트 안에 있고 설정 하나로 활성화** -- 글의 내용으로 답하는 창은 `assets/js/main.js` 끝의 블록 하나와 `assets/css/main.css` 끝의 섹션 하나입니다. 사이트 크롬의 다른 부분처럼 빌드 단계와 라이브러리가 없습니다. `_layouts/default.html`이 `_config.yml`의 `chat` 설정을 JSON 스크립트(`#chat-config`)로 전달합니다. `chat.enabled: false`이면 주소에 `?chat=preview`가 있을 때만 버튼이 보이므로 독자에게 보이기 전에 게시된 사이트에서 써 볼 수 있고, 값을 `false`로 되돌려 배포하면 비활성화됩니다. 공개한 뒤의 값은 `true`입니다. 페이지는 버튼을 누르기 전에는 챗 서버로 아무것도 보내지 않고 첫 요청은 창을 열 때의 `GET /health`입니다. 답의 글은 전체를 먼저 이스케이프한 뒤 굵은 글씨, 코드, 목록, 출처 번호만 요소로 바꾸고, 링크는 서버가 보낸 출처 목록에서만 만들며 주소가 이 블로그의 글인지 검사합니다. 대화는 탭의 `sessionStorage`에만 남습니다. 답을 만드는 서버는 이 저장소에 없고 이 저장소에 적힌 서버 주소는 `chat.endpoint` 하나입니다. 블록의 앞부분은 페이지 없이 동작하는 함수여서 `tests/structure/chat_widget_checks.mjs`가 `node:vm`에서 실행합니다. 버튼과 창을 만드는 뒷부분은 `tests/structure/chat_widget_dom_checks.mjs`가 페이지를 대신하는 객체 위에서 실행해 무엇을 언제 보내는지, 어떤 출처가 링크가 되는지, 포커스가 어디로 가는지 검사합니다.

## 운영
- 배포: 로컬 빌드 검증 후 main push (`.claude/commands/deploy.md` 참조)
- 런북: [docs/runbooks/](runbooks/) 참조 (템플릿: `.template.md`)
