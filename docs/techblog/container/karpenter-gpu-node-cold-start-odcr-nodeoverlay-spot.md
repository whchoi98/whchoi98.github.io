---
title: "Karpenter 1.15 GPU 노드 운영 1부: 콜드 스타트, 예약 용량, Spot 중단"
title_en: "Operating GPU nodes with Karpenter 1.15, Part 1: Cold start, reserved capacity, and Spot interruption"
layout: report
report_src: /docs/techblog/container/karpenter-gpu-node-cold-start-odcr-nodeoverlay-spot-report.html
date: 2026-12-21
category: Container
tags: ["Karpenter", "Amazon EKS", "GPU", "FastImagePull", "ODCR", "NodeOverlay", "Spot", "AWS FIS"]
icon: eks
minutes: 10
excerpt: "Karpenter 1.15로 GPU 노드를 확보하는 과정을 콜드 스타트, 예약 용량, NodeOverlay 가격 조정, Spot 중단으로 나누어 직접 테스트했습니다. 디스크 성능을 높이고 FastImagePull을 활성화하면 콜드 스타트가 절반 이하로 줄었습니다. 예약 용량과 Spot을 사용할 때 미리 정해 둘 조건도 정리했습니다."
excerpt_en: "I tested how Karpenter 1.15 gets GPU nodes in four steps: cold start, reserved capacity, NodeOverlay price adjustment, and Spot interruption. With higher disk performance and FastImagePull enabled, the cold start fell to less than half. The post also lists the conditions to settle in advance when you use reserved capacity and Spot."
---
