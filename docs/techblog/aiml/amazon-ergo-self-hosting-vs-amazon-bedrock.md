---
title: "Amazon Ergo를 AWS GPU에 직접 올리는 방법과 Amazon Bedrock과의 비교"
title_en: "Serving Amazon Ergo on your own AWS GPUs, and how it compares with Amazon Bedrock"
layout: report
report_src: /docs/techblog/aiml/amazon-ergo-self-hosting-vs-amazon-bedrock-report.html
date: 2026-12-05
category: AIML
tags: ["Amazon Ergo", "Amazon Bedrock", "SGLang", "Amazon EKS", "Karpenter", "DSpark"]
icon: bedrock
minutes: 10
excerpt: "Amazon Ergo는 오픈웨이트(OpenWeight)를 같은 리전의 Amazon S3에 한 번 올려 두면 매니페스트를 적용하고 약 10분 뒤에 AWS GPU에서 직접 서빙을 시작합니다. 오리건 리전의 B200 Spot 노드 한 대에 올리는 절차와 Spot 회수에 대비하는 방법, Bedrock과 비교한 한국어 평가, 속도, 토큰당 비용을 다룹니다."
excerpt_en: "Amazon Ergo starts serving on AWS GPUs about 10 minutes after you apply the manifests, once its weights are in Amazon S3 in the same Region. This post covers the procedure on one B200 Spot node in the Oregon Region, how to prepare for a Spot interruption, and Korean benchmarks, speed and cost per token compared with Bedrock."
---
