---
title: "Karpenter 새 노드와 Istio 사이드카 시작 순서"
title_en: "Istio sidecar start order on new Karpenter nodes"
layout: report
report_src: /docs/techblog/container/karpenter-new-node-istio-sidecar-startup-order-report.html
date: 2026-12-06
category: Container
tags: ["Amazon EKS", "Karpenter", "Istio", "Cilium", "Native Sidecar", "Startup Taint", "Istio CNI"]
icon: eks
minutes: 10
excerpt: "빌드 Pod가 Istio 사이드카보다 먼저 시작해 생기는 실패는 노드 taint로 막지 못했고 native sidecar와 hold 설정에서 없어졌습니다. Karpenter가 만든 새 노드에서 직접 테스트했고 istio-cni 구성에 필요한 Istio용 startup taint도 함께 확인했습니다."
excerpt_en: "Node taints could not prevent the failure of a build Pod that starts before the Istio sidecar, and the native sidecar and the hold setting removed it. I tested this on new nodes launched by Karpenter and also confirmed the Istio startup taint that an istio-cni setup needs."
---
