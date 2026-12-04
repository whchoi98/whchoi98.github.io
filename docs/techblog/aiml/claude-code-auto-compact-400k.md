---
title: "Claude Code auto-compact 400K 기본값의 비용 효율"
title_en: "Cost efficiency of the 400K auto-compact default in Claude Code"
layout: report
report_src: /docs/techblog/aiml/claude-code-auto-compact-400k-report.html
date: 2026-12-04
category: AIML
tags: ["Claude Code", "Auto-compact", "Compaction", "Context Window", "Prompt Caching", "Token Economics"]
icon: bedrock
minutes: 12
excerpt: "Claude Code v2.1.334부터 대화를 요약으로 바꾸기 시작하는 크기가 1M에서 약 400K 토큰으로 내려왔습니다. 같은 작업을 두 크기로 직접 테스트해 세션의 비용, compaction 한 번의 비용, 요약 뒤에 잃는 내용을 확인하고 모델별 절감 폭을 계산한 결과입니다."
excerpt_en: "Since v2.1.334, Claude Code starts replacing a conversation with a summary near 400K tokens instead of 1M. I ran the same task under both sizes and checked the session cost, the cost of one compaction and what is lost after the summary, then calculated the saving per model."
---
