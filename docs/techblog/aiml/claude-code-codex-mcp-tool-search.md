---
title: "Claude Code와 Codex의 MCP Tool Search"
title_en: "MCP Tool Search in Claude Code and Codex"
layout: report
report_src: /docs/techblog/aiml/claude-code-codex-mcp-tool-search-report.html
date: 2026-11-28
category: AIML
tags: ["Claude Code", "Codex", "MCP", "Tool Search", "Context Window", "Token Economics"]
icon: bedrock
minutes: 10
excerpt: "MCP Tool Search는 MCP 도구의 정의를 필요할 때 불러오는 기능입니다. Claude Code(Opus 5.5)와 Codex(GPT-6.2 Astra)를 xhigh로 실행해 도구 187개의 정의를 처음부터 보낼 때와 검색할 때의 입력 토큰을 비교했습니다. 같은 질문을 조건마다 두 번씩 실행했고 도구 호출과 서버 시작 시점을 따로 확인했습니다."
excerpt_en: "MCP Tool Search loads MCP tool definitions when they are needed. Two runs per search condition with Claude Code on Opus 5.5 and Codex on GPT-6.2 Astra, both at xhigh, show how 187 tool definitions affect the first request and a full time lookup. A separate test checks when stdio servers actually start."
---
