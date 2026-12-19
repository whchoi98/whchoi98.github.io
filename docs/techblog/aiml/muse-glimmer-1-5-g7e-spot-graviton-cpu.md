---
title: "Muse Glimmer 1.5의 G7e Spot GPU와 Graviton CPU 서빙 방법과 결과"
title_en: "Serving Muse Glimmer 1.5 on a G7e Spot GPU and a Graviton CPU: method and results"
layout: report
report_src: /docs/techblog/aiml/muse-glimmer-1-5-g7e-spot-graviton-cpu-report.html
date: 2026-12-19
category: AIML
tags: ["Muse Glimmer 1.5", "SGLang", "vLLM", "llama.cpp", "Amazon EKS", "Karpenter", "Spot", "Graviton", "NVFP4"]
icon: bedrock
minutes: 10
excerpt: "Muse Glimmer 1.5는 4비트 파일이 GPU용 NVFP4와 CPU용 GGUF 형식으로 함께 공개된 오픈웨이트(OpenWeight) 모델입니다. 오레곤 리전의 g7e.2xlarge Spot 노드에서 SGLang과 vLLM으로, 서울 리전의 c8g.12xlarge 온디맨드 노드에서 llama.cpp로 서빙한 절차와 결과를 다룹니다. 시작 시간, 동시 요청별 속도, 100만 토큰 입력, 토큰당 비용을 같은 기준으로 비교하고 경로별 사용 사례를 정리했습니다."
excerpt_en: "Muse Glimmer 1.5 is an open-weight model released with 4-bit files in the NVFP4 format for GPUs and the GGUF format for CPUs. This post covers the procedure and results of serving it with SGLang and vLLM on a g7e.2xlarge Spot node in the Oregon Region and with llama.cpp on a c8g.12xlarge On-Demand node in the Seoul Region. It compares startup time, speed by concurrency, a 1M-token input and cost per token on the same criteria, and lists the use cases of each path."
---
