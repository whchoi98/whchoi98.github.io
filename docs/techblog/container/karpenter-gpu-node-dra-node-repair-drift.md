---
title: "Karpenter 1.15 GPU 노드 운영 2부: DRA, 노드 수리, drift"
title_en: "Operating GPU nodes with Karpenter 1.15, Part 2: DRA, node repair, and drift"
layout: report
report_src: /docs/techblog/container/karpenter-gpu-node-dra-node-repair-drift-report.html
date: 2026-12-22
category: Container
tags: ["Karpenter", "Amazon EKS", "GPU", "DRA", "Node Auto Repair", "ODCR", "Drift", "DCGM"]
icon: eks
minutes: 10
excerpt: "Karpenter 1.15에서 DRA 요청, GPU 오류 수리, drift가 GPU 노드를 새로 만들거나 교체하는 과정을 오레곤 리전의 Amazon EKS에서 테스트했습니다. 예약 용량만 쓰는 NodePool에서 예약을 모두 사용하면 수리와 drift 교체가 시작되지 않았습니다. 기능 게이트를 활성화한 뒤의 동작과 중단 시간도 정리했습니다."
excerpt_en: "I tested on Amazon EKS in the Oregon Region how DRA requests, GPU error repair, and drift create or replace GPU nodes under Karpenter 1.15. In a NodePool that uses only reserved capacity, neither repair nor drift replacement started once the reservation was fully used. The post also covers the behavior and the interruption time after the feature gates were enabled."
---
