# Layouts Module

## Role

Jekyll Liquid 레이아웃. 모든 페이지의 HTML 골격과 사이트 크롬(테마/언어 토글, 네비게이션)을 담당한다.
`_config.yml`의 defaults가 경로별 기본 레이아웃을 지정한다 (docs/techblog → post, docs/workshop → doc).

## Key Files

| 파일 | 역할 |
|------|------|
| `default.html` | 최상위 골격. head(SEO, 폰트, 첫 페인트 전 테마/언어 확정 스크립트), footer, 챗 설정(`#chat-config`), main.js 로드. 다른 모든 레이아웃의 부모 |
| `home.html` | 홈. 히어로, 카테고리 카드 그리드, 검색 입력, 최신 글 목록, 인기 글(조회수 상위 5편) |
| `post.html` | 마크다운 본문 게시물. 목차, 이전/다음 글 네비게이션 |
| `report.html` | **게시물 표준 레이아웃.** front matter의 `report_src` 자립형 HTML을 iframe으로 격리 렌더링. 브레드크럼, 인쇄 버튼, 문서만 보기 링크, 이전/다음 글 |
| `tags.html` | 태그 필터 페이지 (`?tag=` 쿼리 지원) |
| `listing.html` | 카테고리 인덱스 (docs/techblog/<카테고리>/index.md가 사용) |
| `about.html` | 소개 페이지 |
| `doc.html` | 워크샵 문서. 사이드바 네비게이션 |

## Rules

- 레이아웃 텍스트는 `.l-ko`/`.l-en` 스팬 쌍으로 이중 언어를 제공한다 (html.lang-en 클래스로 전환)
- report.html의 iframe 격리를 깨지 말 것 - 리포트 HTML을 인라인 삽입하면 사이트 CSS와 충돌한다
- report.html은 글 주소 끝의 `#sN`(N은 챕터 번호, `#s0`은 리포트의 맨 위)을 읽어 iframe 안의 `ko-sN`이나 `en-sN` 위치로 바깥 창을 스크롤한다 (`chapterTarget`, `scrollToChapter`). 블로그 챗의 출처 링크와 색인(`scripts/build_chat_index.py`)의 조각 id가 이 형식을 사용하므로 리포트의 `section` id 규칙을 바꾸면 함께 고친다
- report.html은 front matter에 `rail: true`가 있는 글에서 따라오는 목차를 그린다. 리포트는 본문 높이 그대로인 iframe이라 안에서는 스크롤을 알 수 없으므로 리포트에는 자리만 두고(`?embed=rail`) 목차는 바깥의 `#report-rail`(넓은 화면의 오른쪽 칸)과 `#report-bar`(좁은 화면의 위쪽 한 줄)에 그린다. 리포트의 `.cols`, `.rail`, `.rail-box`, `.rail-links`와 `window.readingState`, `window.paintRail`을 사용하므로 `my-plugins:techblogs`의 템플릿에서 이 이름을 바꾸면 함께 고친다. `rail`이 없는 글은 이전과 같다
- default.html은 `_config.yml`의 `chat`을 `<script type="application/json" id="chat-config">`로 main.js 앞에 출력한다. 챗 창에 전달하는 값은 이 JSON뿐이고 레이아웃에 챗의 마크업을 두지 않는다 (버튼과 창은 `assets/js/main.js`의 `chat:begin` 블록이 만든다)
- 챗 버튼이 있는 페이지는 `body.chat-ready`가 붙고 푸터(`.footer-row`)가 버튼 자리를 비운다. 푸터의 구조를 바꾸면 페이지 끝에서 버튼이 푸터의 링크를 가리지 않는지 확인한다
- 스타일은 `assets/css/main.css`에만 추가. 레이아웃 내 인라인 `<style>` 금지 (default.html의 첫 페인트 스크립트는 예외적 허용)
- 게시물 순서는 `date` 내림차순 정렬 (`site.pages` 기반 - 이 사이트는 `_posts/` 컬렉션을 쓰지 않는다)
- 레이아웃 추가/변경 시 이 문서와 `docs/architecture.md`를 갱신한다

## 조회수 (GoatCounter)

- `default.html`이 `site.goatcounter` 설정 시 추적 스크립트(gc.zgo.at/count.js)를 로드한다 (localhost 자동 제외)
- `report.html`(브레드크럼)과 `post.html`(메타 라인)에 `[data-views]` 요소가 있고, `assets/js/main.js`가 public counter JSON을 조회해 채운다. 계정 미생성/비공개/실패 시 hidden 유지
- 홈의 인기 글 순위는 빌드 시점에 정한다. 배포 워크플로가 `jekyll build` 전에 `python3 scripts/fetch_popular.py`를 실행해 `_data/popular.json`(생성 파일, gitignore)을 만들고 `home.html`이 `site.data.popular`를 읽는다. 파일이 없거나 주소가 맞는 글이 없으면 영역을 내보내지 않는다
- 인기 글 목록에는 `post-list` 클래스를 붙이지 않는다 (`main.js` setupPager가 모든 `.post-list`에 "더 보기"를 붙인다)
