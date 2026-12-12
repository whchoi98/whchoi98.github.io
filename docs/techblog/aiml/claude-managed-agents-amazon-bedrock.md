---
title: "Claude Managed Agents for Amazon Bedrock의 구조와 세션 동작"
title_en: "Structure and session behavior of Claude Managed Agents for Amazon Bedrock"
layout: report
report_src: /docs/techblog/aiml/claude-managed-agents-amazon-bedrock-report.html
date: 2026-12-12
category: AIML
tags: ["Amazon Bedrock", "Claude Managed Agents", "Amazon Bedrock AgentCore", "AgentCore Runtime", "Amazon S3", "AWS IAM", "Strands Agents", "Amazon Bedrock Managed Agents"]
icon: bedrock
minutes: 10
excerpt: "Amazon Bedrock이 에이전트 루프를 실행하고 도구는 내 계정의 AgentCore Runtime에서 실행하는 Claude Managed Agents 프리뷰를 서울 리전에서 직접 테스트해 보았습니다. 에이전트 서버는 필요 없지만 도구의 권한, 세션 사이의 격리, 유휴 15분 뒤에 비는 작업 폴더는 직접 설계해야 합니다."
excerpt_en: "The Claude Managed Agents preview, in which Amazon Bedrock runs the agent loop and tools run on AgentCore Runtime in my account, was tested first-hand in the Seoul Region. No agent server is needed, but tool permissions, isolation between sessions and a workspace that is empty after 15 idle minutes are still yours to design."
---
