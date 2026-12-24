---
title: "EKS 클러스터 간 호출 2부: Istio east-west와 VPC Lattice의 성능, 장애, 비용"
title_en: "Calls between EKS clusters, Part 2: performance, failures, and cost of Istio east-west and VPC Lattice"
layout: report
report_src: /docs/techblog/networking/eks-cross-cluster-istio-east-west-vpc-lattice-performance-failure-cost-report.html
date: 2026-12-24
category: Networking
tags: ["Amazon EKS", "Istio", "Amazon VPC Lattice", "Service Mesh", "NLB", "Performance", "Resilience", "Cost", "Gateway API"]
icon: vpc
minutes: 10
excerpt: "1부에서 만든 두 EKS 클러스터에 같은 부하와 같은 장애를 주고 Istio east-west gateway와 Amazon VPC Lattice를 비교했습니다. 서버가 사라졌을 때 요청을 누가 옮기는지, 재시도와 timeout을 어디에서 처리하는지, 비용이 무엇에 따라 느는지로 상황별 선택 기준을 정리했습니다."
excerpt_en: "On the two EKS clusters from Part 1, I put the Istio east-west gateway and Amazon VPC Lattice under the same load and the same failures. The post sorts out the choice for each situation by who moves requests when servers disappear, where retries and timeouts are handled, and what makes the cost grow."
---
