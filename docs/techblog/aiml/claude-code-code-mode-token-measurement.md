---
title: "Claude Code의 Code Mode 기능 기반의 토큰 절감"
title_en: "Token savings with the Code Mode feature in Claude Code"
layout: report
report_src: /docs/techblog/aiml/claude-code-code-mode-token-measurement-report.html
date: 2026-11-16
category: AIML
tags: ["Claude Code", "Code Mode", "MCP", "Prompt Caching", "Token Economics"]
icon: bedrock
minutes: 10
excerpt: "Code Mode는 Claude가 JavaScript를 작성해 여러 도구 호출을 코드 하나로 묶어 실행하는 Claude Code의 실험 기능입니다. Code Mode를 끈 세션과 켠 세션을 직접 비교해 보니 기본 도구 작업은 총 토큰이 42% 줄었고 MCP 도구 작업은 오히려 늘었습니다. 활성화 방법, Amazon Bedrock과 OpenTelemetry 제약, 측정 방법도 정리했습니다."
excerpt_en: "Code Mode is an experimental feature of Claude Code in which Claude writes JavaScript that packs several tool calls into one piece of code. I compared sessions with Code Mode off and on: tasks on built-in tools used 42% fewer total tokens, and tasks on MCP tools used more. The post also covers how to enable it, the Amazon Bedrock and OpenTelemetry limits, and the measurement method."
---
