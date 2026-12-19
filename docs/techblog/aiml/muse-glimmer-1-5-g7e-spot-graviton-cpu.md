---
title: "Muse Glimmer 1.5 1부: G7e Spot GPU와 Graviton CPU 서빙 방법과 결과"
title_en: "Muse Glimmer 1.5, Part 1: Serving on a G7e Spot GPU and a Graviton CPU, method and results"
layout: report
report_src: /docs/techblog/aiml/muse-glimmer-1-5-g7e-spot-graviton-cpu-report.html
date: 2026-12-19
category: AIML
tags: ["Muse Glimmer 1.5", "SGLang", "vLLM", "llama.cpp", "Amazon EKS", "Karpenter", "Spot", "Graviton", "NVFP4"]
icon: bedrock
minutes: 10
excerpt: "Muse Glimmer 1.5는 4비트로 줄인 파일이 GPU용과 CPU용으로 함께 공개된 오픈웨이트(OpenWeight) 언어 모델입니다. GPU가 1장인 Spot 노드와 GPU가 없는 CPU 노드에 올려 직접 테스트해 보았고 GPU가 없는 쪽이 비용을 줄이는 선택이 되지 못했습니다. 설치 방법과 어느 조건에서 어느 경로를 선택하는지를 정리했습니다."
excerpt_en: "Muse Glimmer 1.5 is an open-weight language model released with files reduced to 4 bits for GPUs and for CPUs. I tested it on a Spot node with one GPU and on a CPU node with no GPU, and the path with no GPU did not turn out to be the way to cut the cost. The post covers the installation method and which path to choose under which condition."
---
