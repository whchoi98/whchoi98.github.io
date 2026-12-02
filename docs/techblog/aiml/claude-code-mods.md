---
title: "Claude Code Mod의 기능과 활용 예시"
title_en: "Claude Code mods: features and examples"
layout: report
report_src: /docs/techblog/aiml/claude-code-mods-report.html
date: 2026-12-02
category: AIML
tags: ["Claude Code", "Mods", "Plugins", "Hooks", "Cross-session Messaging", "Model Routing"]
icon: bedrock
minutes: 10
excerpt: "Claude Code의 mod는 화면과 동작을 TypeScript 함수로 수정하는 플러그인입니다. 세션 사이에 계획과 결과를 주고받는 릴레이, 채팅 옆 대시보드, 요청별 모델 전환을 각각 mod로 만들어 Claude Code 2.1.333에서 직접 테스트했습니다."
excerpt_en: "A Claude Code mod is a plugin that changes how Claude Code looks and behaves with TypeScript functions. I built three of them, a relay that passes a plan and its result between sessions, a dashboard beside the chat, and per-request model routing, and tested each on Claude Code 2.1.333."
---
