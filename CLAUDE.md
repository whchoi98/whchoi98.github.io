# Project Context

## Overview

whchoi98.github.io - AWS Solutions Architect의 기술 블로그 겸 워크샵 포털.
Jekyll 4.3 커스텀 테마 정적 사이트로, GitHub Actions를 통해 GitHub Pages에 배포된다.
기술 게시물(techblogs 스킬이 만든 한영 리포트 HTML)과 핸즈온 워크샵 문서(50여 개)를 제공한다.

## Tech Stack

- **Jekyll 4.3** (Ruby 3.2+, bundler) - 정적 사이트 생성기, kramdown(GFM) + rouge
- **Liquid** - 레이아웃/인클루드 템플릿 (`_layouts/`, `_includes/`)
- **Vanilla JS / CSS** - 빌드 도구 없음. `assets/js/main.js`(테마/언어 토글, 검색, 태그 필터), `assets/css/main.css`(CSS 변수 기반 다크/라이트 테마)
- **Plugins** - jekyll-seo-tag, jekyll-sitemap, jekyll-feed
- **CI/CD** - GitHub Actions `.github/workflows/pages-deploy.yml` → GitHub Pages

## Project Structure

```
_config.yml       - 사이트 설정, blog_categories 메타, exclude 목록(내부 문서 제외)
_layouts/         - 레이아웃 8종: default, home, post, report, tags, listing, about, doc
_includes/        - topbar.html (상단 네비게이션 + 테마/언어 토글)
assets/
  css/main.css    - 전체 스타일 (CSS 변수 테마)
  js/main.js      - 테마/언어 토글, 홈 검색, 태그 필터, 목차, 블로그에 질문하기 창(chat:begin 블록)
  icons/          - 카테고리 SVG 아이콘 (bedrock, eks, lambda 등)
  fonts/          - 리포트가 쓰는 글꼴 (NanumSquare_ac, D2Coding woff2, NOTICE.txt)
docs/
  techblog/<카테고리>/  - 게시물 md + 리포트 HTML + 그림 폴더(<slug>-assets)
  workshop/       - 워크샵 문서 (50여 개, doc 레이아웃)
docs/decisions/   - ADR (빌드 제외)
docs/runbooks/    - 운영 런북 (빌드 제외)
docs/reference/   - 구현 레퍼런스 문서 (빌드 제외)
index.md          - 홈 (home 레이아웃)
tags.md, about.md - 태그 필터 / 소개 페이지
.claude/          - settings.json, hooks/, skills/, commands/, agents/
scripts/          - setup.sh, install-hooks.sh, fetch_popular.py(홈의 인기 글 순위), build_chat_index.py(블로그 챗의 색인) (빌드 제외)
tests/            - 구조/훅 테스트 (빌드 제외)
tools/prompts/    - 프롬프트 자산 (빌드 제외)
ccw-hands-on-lab/ - Claude Code Workshop 핸즈온 랩 (자립형 HTML 아카이브)
```

## Conventions

### 게시물 (report 패턴)
- 새 게시물 = `docs/techblog/<카테고리>/<slug>.md` (front matter만) + `<slug>-report.html` (한영 리포트) + `<slug>-assets/` (그림). 세 가지 모두 `my-plugins:techblogs` 스킬이 작업 폴더에서 빌드해 배치한다. 리포트 HTML을 직접 고치지 않는다
- md front matter: `layout: report`, `report_src: /docs/techblog/.../<slug>-report.html`, `title`/`title_en`, `date`, `category`, `tags`, `icon`, `minutes`, `excerpt`/`excerpt_en`, 새 글은 `rail: true`(따라오는 목차, 스킬이 쓴다)
- report 레이아웃은 리포트 HTML을 iframe으로 격리 렌더링한다 (사이트 CSS와 문서 CSS 충돌 방지). 리포트의 `.page`, `.theme-bar`, `data-theme`, `data-lang`, 저장 키 `techblogs-theme`와 `techblogs-lang`에 의존한다
- 리포트 HTML은 한국어와 영어를 한 파일에 담는다. `<link rel="canonical">`은 게시물 URL을 가리키고, 다른 곳에 먼저 게시한 글을 옮겨 실은 경우에는 원문 URL을 가리킨다
- 리포트의 디자인(나눔스퀘어, D2Coding, 최대 1440px 한 컬럼)은 스킬의 템플릿이 정한다. 글꼴 파일은 `assets/fonts/`에서 받는다
- 글 목록(홈, 카테고리, 태그)은 `date` 최신순으로 5개씩 보이고 "더 보기"로 5개씩 펼친다 (`assets/js/main.js` setupPager)
- 구 형식 게시물(자립형 HTML + archify archmap)은 2026-11-15에 모두 제거했다. 게시물은 글쓴이가 AWS 기술 블로그에 먼저 게시한 글을 옮겨 실은 것이며 `date`는 원문 게시일이다

### 이중 언어 (KO/EN)
- 사이트 크롬은 `.l-ko`/`.l-en` 스팬 + `html.lang-en` 클래스 토글로 전환 (`assets/js/main.js`)
- 리포트 HTML은 문서 내부에 KO/EN 페이지를 모두 내장한다
- 한/영 정보 동등성 유지: 제목, 발췌, 본문 모두 양 언어 제공

### 블로그에 질문하기 (챗 창)
- 설정은 `_config.yml`의 `chat`이다. `enabled`가 `false`이면 주소에 `?chat=preview`를 붙인 때에만 버튼이 보인다. 끄려면 `enabled`를 `false`로 바꾸고 배포한다
- `_layouts/default.html`이 설정을 `#chat-config` JSON으로 출력하고 `assets/js/main.js`의 `/* chat:begin */` 블록이 버튼과 창을 만든다. 구조와 규칙은 `assets/CLAUDE.md`의 "블로그에 질문하기"에 있다
- 지킬 규칙: 답의 글에서 링크를 만들지 않는다 (링크는 서버가 보낸 출처 목록에서만 만든다). 버튼을 누르기 전에는 서버로 요청을 보내지 않는다. 저장소에 적는 서버 주소는 `chat.endpoint` 하나다
- 이 저장소에는 색인(`scripts/build_chat_index.py`)과 창만 있다. 답을 만드는 서버의 코드는 이 저장소에 없다
- 테스트: `bash tests/run-all.sh chat-widget` (`tests/structure/test-chat-widget.sh`)

### 가독성 헌장 (요지)
- 한 문단 하나의 주장. 짧은 문장. 사실 보존 우선, 수사 최소화
- 수치는 표/비교 블록으로. 근거 없는 단정 금지 (n=1 주장은 헤지)
- 본문은 경어체(~합니다), 코드/명령/고유명사는 원문 유지

### 코드블록
- 리포트 HTML 내 코드블록은 언어 이름과 복사 버튼이 있는 코드 상자를 쓴다

### Git
- **`git add -A` 금지** - 항상 파일을 명시적으로 지정해 스테이징한다
- 커밋 메시지는 Conventional Commits (feat:, fix:, docs:)
- main 브랜치 push가 곧 배포다 (GitHub Actions → Pages). push 전 로컬 빌드 검증 필수
- 배포 워크플로는 매일 03:20(KST)에도 실행되어 main을 다시 빌드한다 (홈의 인기 글 순위 갱신). 새 내용은 push로만 게시된다

## Key Commands

```bash
# 로컬 빌드 (검증)
PATH="$HOME/.local/share/gem/ruby/3.2.0/bin:$PATH" bundle exec jekyll build -d _site

# 로컬 서버 (미리보기)
PATH="$HOME/.local/share/gem/ruby/3.2.0/bin:$PATH" bundle exec jekyll serve

# 의존 패키지 설치 (처음 한 번, vendor/bundle에 설치)
PATH="$HOME/.local/share/gem/ruby/3.2.0/bin:$PATH" bundle config set --local path vendor/bundle && bundle install

# 리포트 검사 (my-plugins:techblogs 스킬의 스크립트. TECHBLOGS는 그 스킬 폴더, ERROR 시 exit 1)
python3 "$TECHBLOGS/scripts/check_post.py" docs/techblog/<카테고리>/<slug>-report.html --blog .

# 랩 오프라인 ZIP 생성 (배포 워크플로가 jekyll build 전에 실행; 로컬 빌드 검증 전에도 실행, 산출물은 gitignore)
bash scripts/build-lab-zip.sh

# 홈의 인기 글 순위 생성 (배포 워크플로가 jekyll build 전에 실행; 산출물 _data/popular.json은 gitignore, 없으면 홈이 인기 글 영역을 숨김)
python3 scripts/fetch_popular.py

# 블로그 챗의 색인 생성 (배포 워크플로가 jekyll build 전에 실행; docs/techblog의 리포트를 챕터 단위 조각으로 나눠 assets/chat/index.json 생성. 산출물은 gitignore, 이 단계가 실패해도 배포는 계속됨)
python3 scripts/build_chat_index.py
# 파일을 만들지 않고 검사만 실행 (색인하지 못한 글이 있으면 exit 1)
python3 scripts/build_chat_index.py --check

# 하네스 테스트
bash tests/run-all.sh
# 챗 창 테스트만 실행 (함수 검사는 Node.js로 실행하고, Node.js가 없으면 건너뛴다)
bash tests/run-all.sh chat-widget

# 배포 = main push (GitHub Actions가 빌드/배포)
git push origin main
```

---

## Auto-Sync Rules

Rules below are applied automatically after Plan mode exit and on major code changes.

### Post-Plan Mode Actions
After exiting Plan mode (`/plan`), before starting implementation:

1. **Architecture decision made** -> Update `docs/architecture.md`
2. **Technical choice/trade-off made** -> Create `docs/decisions/ADR-NNN-title.md`
3. **New module added** -> Create `CLAUDE.md` in that module directory
4. **Operational procedure defined** -> Create runbook in `docs/runbooks/`
5. **Changes needed in this file** -> Update relevant sections above

### Code Change Sync Rules
- New category under `docs/techblog/` -> Update `_config.yml` blog_categories and `docs/CLAUDE.md`
- Layout added/changed in `_layouts/` -> Update `_layouts/CLAUDE.md`
- CSS/JS/icon convention changed -> Update `assets/CLAUDE.md`
- Publishing convention changed -> Update `docs/CLAUDE.md` and this file's Conventions
- Build/deploy pipeline changed -> Update `docs/architecture.md` Build & Deploy section

### ADR Numbering
Find the highest number in `docs/decisions/ADR-*.md` and increment by 1.
Format: `ADR-NNN-concise-title.md`

## Implementation References

<!-- AUTO-MANAGED:references -->
- [Security / 보안 구현 상세](docs/reference/security.md) - 시크릿 스캔, 공개 범위 규칙, deny 목록
<!-- /AUTO-MANAGED:references -->
