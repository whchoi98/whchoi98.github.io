---
title: "Claude Managed Agents for Amazon Bedrock 소개: 구조, 장점, 활용 방안"
title_en: "Claude Managed Agents for Amazon Bedrock: architecture, benefits and use cases"
layout: report
report_src: /docs/techblog/aiml/claude-managed-agents-amazon-bedrock-architecture-benefits-use-cases-report.html
date: 2026-12-14
category: AIML
tags: ["Amazon Bedrock", "Claude Managed Agents", "Amazon Bedrock AgentCore", "AgentCore Runtime", "AgentCore Gateway", "Web Search Tool"]
icon: bedrock
minutes: 10
excerpt: "Claude Managed Agents for Amazon Bedrock은 에이전트를 Amazon Bedrock이 대신 실행해 주고 도구는 내 계정에서 실행하는 프리뷰 기능입니다. 모델 호출과 도구 실행을 반복하는 에이전트 루프와 대화 기록 저장소를 만들지 않아도 되지만 승인을 전하는 순서, 사용자별 기억의 경계, 검색 규칙은 앱이 구현해야 했습니다. 서울 리전의 데모 앱으로 직접 테스트해 보았습니다."
excerpt_en: "Claude Managed Agents for Amazon Bedrock is a preview feature in which Amazon Bedrock runs the agent for me and tools run in my account. The agent loop that repeats model calls and tool runs and a history store do not have to be built, but the app had to build the approval order, the boundary of each user's memory and the search rules. Tested first-hand with a demo app in the Seoul Region."
---
