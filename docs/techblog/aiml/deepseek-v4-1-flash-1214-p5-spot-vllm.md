---
title: "DeepSeek-V4.1-Flash-1214를 H100과 B300 Spot 노드에서 서빙하는 방법과 결과"
title_en: "Serving DeepSeek-V4.1-Flash-1214 on H100 and B300 Spot nodes: method and results"
layout: report
report_src: /docs/techblog/aiml/deepseek-v4-1-flash-1214-p5-spot-vllm-report.html
date: 2026-12-16
category: AIML
tags: ["DeepSeek-V4.1-Flash", "vLLM", "Amazon EKS", "Karpenter", "Spot", "DSpark", "B300", "Claude Code"]
icon: bedrock
minutes: 16
excerpt: "DeepSeek-V4.1-Flash-1214는 100만 토큰 컨텍스트의 오픈웨이트(OpenWeight) 모델이고 H100 GPU 8장을 장착한 Spot 노드 1 대에서 직접 서빙할 수 있습니다. Amazon S3와 Amazon ECR에 파일을 두고 Amazon EKS에서 vLLM으로 올리는 절차, 인스턴스 종료 뒤의 복구, 같은 절차로 올린 B300 GPU 8장 노드의 처리량과 토큰당 비용을 다룹니다. 모델 카드가 밝힌 기능을 두 노드에서 항목별로 확인한 결과도 함께 다룹니다."
excerpt_en: "DeepSeek-V4.1-Flash-1214 is an open-weight model with a 1M-token context, and one Spot node with 8 H100 GPUs can serve it. This post covers the procedure on Amazon EKS with vLLM and the files kept in Amazon S3 and Amazon ECR, recovery after the instance is terminated, and the throughput and cost per token of a node with 8 B300 GPUs brought up by the same procedure. It also covers an item-by-item check of the features on the model card on both nodes."
---
