---
title: "Amazon ElastiCache Distributed KV Caching"
title_en: "Amazon ElastiCache Distributed KV Caching"
layout: report
report_src: /docs/techblog/database/elasticache-distributed-kv-caching-report.html
date: 2026-11-23
category: Database
tags: ["Amazon ElastiCache", "Valkey", "KV cache", "LMCache", "vLLM", "EFA"]
icon: database
minutes: 10
excerpt: "Amazon ElastiCache의 distributed KV caching은 LLM 서버 한 대가 프롬프트를 읽어 만든 계산 결과(KV)를 다른 서버들이 함께 사용하게 하는 공유 캐시입니다. 도쿄 리전의 GPU 서버 2대로 직접 테스트해 보니 긴 프롬프트와 메모리를 넘는 멀티턴 부하에서 첫 토큰까지의 시간과 처리량이 좋아졌지만 요청당 비용은 올랐고 계산으로는 GPU 서버 4대에서 8대부터 내려갑니다."
excerpt_en: "Amazon ElastiCache distributed KV caching is a shared cache that lets the result (the KV) one LLM server builds from a prompt be used by the other servers. I tested it with two GPU servers in the Tokyo Region: time to first token and throughput improved for long prompts and multi-turn loads that outgrow memory, but the cost per request rose, and by calculation it falls from 4 to 8 GPU servers."
---
