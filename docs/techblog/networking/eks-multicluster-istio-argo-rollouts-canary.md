---
title: "EKS 멀티 클러스터 Istio 3부: 다른 클러스터의 호출에 적용하는 카나리"
title_en: "Multi-cluster Istio on EKS, Part 3: canaries for calls from other clusters"
layout: report
report_src: /docs/techblog/networking/eks-multicluster-istio-argo-rollouts-canary-report.html
date: 2027-01-01
category: Networking
tags: ["Amazon EKS", "Istio", "Argo Rollouts", "Canary", "Service Mesh", "Amazon VPC Lattice", "Multi-cluster"]
icon: eks
minutes: 10
excerpt: "여러 EKS 클러스터를 하나의 Istio 메시로 묶으면 Argo Rollouts의 카나리 비율이 다른 클러스터의 호출에는 적용되지 않습니다. 비율을 적용하는 네 가지 방법을 비교하고 상황별 선택과 세 편의 총평을 정리했습니다."
excerpt_en: "When several EKS clusters join one Istio mesh, the canary weights of Argo Rollouts do not apply to calls from other clusters. This post compares four ways to apply them, says which one to choose when, and closes the series with an overall verdict."
---
