---
title: "Route 53 AZ-affinity routing과 Amazon EKS의 AZ 로컬리티"
title_en: "Route 53 AZ-affinity routing and AZ locality on Amazon EKS"
layout: report
report_src: /docs/techblog/networking/route-53-az-affinity-routing-eks-az-locality-report.html
date: 2026-12-06
category: Networking
tags: ["Amazon Route 53", "Amazon EKS", "Network Load Balancer", "Istio", "Valkey GLIDE", "Amazon ElastiCache", "AZ Affinity", "Failover"]
icon: vpc
minutes: 10
excerpt: "Amazon EKS에서 요청이 한 가용 영역 안에서 끝나는지 직접 테스트했습니다. Route 53 AZ-affinity routing, NLB cross-zone 비활성화, Istio 로컬리티, Valkey GLIDE의 AZ affinity를 차례로 적용했습니다. 구간마다 같은 AZ를 선택하게 하는 설정과 그 설정이 어긋나는 조건, AZ의 구성 요소가 빠졌을 때 다른 AZ로 넘어가는 시간을 정리했습니다."
excerpt_en: "I tested whether a request stays inside one Availability Zone on Amazon EKS. I applied Route 53 AZ-affinity routing, NLB cross-zone off, Istio locality and the AZ affinity of Valkey GLIDE one after another. The post covers the setting that keeps each segment in the same AZ, the conditions that break it, and how long a request takes to move to another AZ when a component of its AZ is gone."
---
