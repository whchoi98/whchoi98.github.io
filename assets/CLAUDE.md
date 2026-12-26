# Assets Module

## Role

사이트 크롬의 스타일, 동작, 아이콘. 빌드 도구 없이 vanilla CSS/JS 단일 파일로 유지한다.

## Key Files

| 경로 | 역할 |
|------|------|
| `css/main.css` | 전체 스타일 단일 파일. `:root` CSS 변수 + `html.dark` 오버라이드로 다크/라이트 테마 구현 |
| `js/main.js` | 테마 토글(`data-theme-pick`), 언어 토글(`data-lang-pick`, `html.lang-en`), 홈 검색, 태그 필터, 글 목차, 조회수(`[data-views]` - GoatCounter public counter JSON, 실패 시 hidden 유지), 블로그에 질문하기 창(파일 끝의 `chat:begin` 블록). localStorage 키: `whchoi98-blog-theme`, `whchoi98-blog-lang` |
| `icons/*.svg` | 카테고리 아이콘 (bedrock, lambda, vpc, eks, cloudwatch, database, analytics, step-functions, s3, ecs). `_config.yml` blog_categories의 `icon` 값과 파일명이 일치해야 한다 |
| `reports/` | 사이트 크롬과 무관한 리포트 정적 자산 |

## Rules

- 색상은 반드시 CSS 변수로 정의한다. 하드코딩 색상은 라이트/다크 테마 중 한쪽을 깨뜨린다 (커밋 178b028의 교훈)
- JS는 IIFE + `"use strict"`, 프레임워크/외부 라이브러리 도입 금지
- 언어 전환은 `langchange` CustomEvent를 발행한다 - 언어 의존 컴포넌트는 이 이벤트를 구독할 것
- 새 카테고리 추가 시: `icons/`에 SVG 추가 + `_config.yml` blog_categories에 등록 (파일명 = icon 값)
- 리포트 HTML 내부 스타일은 이 모듈 소관이 아니다 (자립형 문서는 자체 CSS를 내장, techblogs 스킬 규약을 따름)

## 블로그에 질문하기 (챗 창)

글의 내용으로 답하는 창이다. 답은 `_config.yml`의 `chat.endpoint`에 있는 서버가 만들고 이 모듈은 버튼과 창만 가진다.

- 코드는 `js/main.js` 끝의 `/* chat:begin */`과 `/* chat:end */` 사이 블록 하나다. 앞부분은 페이지 없이 동작하는 함수들이고 전역 `BlogChat`으로 내보낸다: 요청 만들기(`toRequest`), 스트림 읽기(`parseSse`, `applyEvent`), 답 표시(`renderAnswer`), 출처 주소 검사(`sourceHref`), 대화 저장(`loadState`, `saveState`). 뒷부분이 버튼과 창을 만드는 DOM 코드다
- 설정은 `_layouts/default.html`이 출력한 `#chat-config` JSON에서 읽는다. `enabled`가 `false`이면 주소에 `?chat=preview`가 있을 때만 버튼을 만든다
- 답의 글은 `renderAnswer`를 거쳐서만 화면에 나온다. 글 전체를 먼저 이스케이프한 뒤 굵은 글씨, 코드, 목록, 코드 블록, 출처 번호만 요소로 바꾼다. 블록에서 `innerHTML`을 사용하는 곳은 이 결과를 넣는 한 곳이다
- 답의 글에서 링크를 만들지 않는다. 글에 든 markdown 링크와 주소는 글자 그대로 둔다. 페이지로 가는 링크는 서버가 보낸 출처 목록에서만 만들고, 주소가 이 블로그의 `/docs/techblog/` 아래일 때만 사이트 안의 경로로 연결한다 (`sourceHref`). 답 안의 출처 번호(`[1]`)는 그 답의 출처 항목으로 가는 창 안의 앵커(`#chat-src-…`)이고 페이지의 주소를 바꾸지 않는다
- 버튼을 누르기 전에는 서버로 요청을 보내지 않는다. 첫 요청은 창을 처음 열 때의 `GET /health`다
- 모델이 거절한 답(`error: "refusal"`)과 그 질문은 다음 요청의 대화 기록에서 뺀다 (`toRequest`). 화면에는 그대로 남는다
- 창이 열려 있는 동안 포커스는 창 안에 둔다. 포커스가 창 밖으로 나가면 Escape로 창을 닫을 수 없다. 대화를 다시 그려 포커스가 있던 요소가 없어지면 입력란으로 옮기고 좁은 화면에서는 화면 키보드가 답을 가리지 않게 보내기 버튼으로 옮긴다 (`keepFocus`). 서버가 질문을 받지 않는 상태가 되면 닫기 버튼으로 옮긴다 (`applyOff`)
- 저장소에 적는 서버 주소는 `chat.endpoint` 하나다. 코드에 다른 주소를 쓰지 않는다
- 대화는 탭의 `sessionStorage`(키 `whchoi98-blog-chat`)에만 둔다. `localStorage`와 쿠키를 사용하지 않는다
- 스타일은 `css/main.css` 끝의 "블로그에 질문하기" 섹션이다. 색은 CSS 변수만 사용하고 답의 코드 블록은 글의 코드와 같은 터미널 창(`.term-box`)이다. 옆 강조 막대와 알약 모양 배지를 사용하지 않는다
- 폭이 640px 이하이거나 높이가 480px 이하인 화면(가로로 든 휴대폰)에서는 창이 화면 아래에 붙는 시트가 된다. 높이가 480px 이하이면 시트가 화면 전체 높이를 사용한다. 스크립트의 `NARROW`와 CSS의 미디어 쿼리가 같은 조건이어야 한다
- 입력란 아래 안내 문구의 색은 `--t-text2`다. 두 테마에서 창 바탕과의 대비가 4.5:1 이상이어야 하고 테스트가 이 값을 계산한다
- 버튼이 있는 페이지에는 `body.chat-ready`가 붙고 푸터가 버튼 자리를 비운다 (1278px 이하에서 오른쪽 84px, 640px 이하에서 아래 76px)
- 테스트는 `tests/structure/test-chat-widget.sh`다. 함수는 `tests/structure/chat_widget_checks.mjs`가 블록만 잘라 `node:vm`에서 실행하고, 위 규칙(`innerHTML`, 저장 위치, 색, 서버 주소, 버튼을 누르기 전의 요청)은 블록의 글자를 검사한다. 버튼과 창을 만드는 뒷부분은 `tests/structure/chat_widget_dom_checks.mjs`가 페이지를 대신하는 객체 위에서 실행해 버튼을 누르기 전의 요청, 요청의 내용, 출처 링크, 포커스의 위치를 검사한다 (`CHAT_MAIN_JS`로 다른 사본을 지정할 수 있다)
