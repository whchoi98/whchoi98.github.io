---
title: "Claude Code와 Codex의 MCP Tool Search"
title_en: "MCP Tool Search in Claude Code and Codex"
layout: report
report_src: /docs/techblog/aiml/claude-code-codex-mcp-tool-search-report.html
date: 2026-11-28
category: AIML
tags: ["Claude Code", "Codex", "MCP", "Tool Search", "Context Window", "Token Economics"]
icon: bedrock
minutes: 12
excerpt: "MCP 서버 6개를 연결한 Claude Code와 Codex에서 개별 도구 정의가 첫 요청에 실리는 조건을 요청 로그로 확인했습니다. 검색을 사용할 때와 정의를 미리 보낼 때의 입력 토큰을 비교했고 캐시와 필수 연결 설정에 따라 stdio 서버가 언제 시작하는지도 확인했습니다."
excerpt_en: "With six MCP servers configured, request logs from Claude Code and Codex show when individual tool definitions reach the first request and what search saves over direct loading in input tokens. A separate check shows when a cached stdio server actually starts."
---
