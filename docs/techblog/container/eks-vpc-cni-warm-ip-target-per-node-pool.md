---
title: "Amazon VPC CNI의 노드풀별 WARM_IP_TARGET 설정"
title_en: "Per-node-pool WARM_IP_TARGET settings in the Amazon VPC CNI"
layout: report
report_src: /docs/techblog/container/eks-vpc-cni-warm-ip-target-per-node-pool-report.html
date: 2026-12-08
category: Container
tags: ["Amazon EKS", "Amazon VPC CNI", "WARM_IP_TARGET", "Security Groups for Pods", "Karpenter", "DaemonSet", "Enhanced Subnet Discovery", "Custom Networking"]
icon: eks
minutes: 10
excerpt: "Amazon VPC CNI가 노드마다 미리 받아 두는 주소의 양은 클러스터에 값 하나로 정해져 작은 서브넷의 노드풀과 Pod가 한꺼번에 늘어나는 노드풀을 함께 맞추지 못합니다. aws-node DaemonSet을 노드풀별로 나누는 구성과 Pod 주소를 별도 서브넷에서 받는 구성을 직접 테스트했고 각 구성에서 이슈가 발생하는 조건과 add-on 업그레이드 절차를 정리했습니다."
excerpt_en: "The number of addresses the Amazon VPC CNI reserves on each node is one value per cluster, so it cannot fit a node pool in a small subnet and a node pool with Pod bursts at once. I tested splitting the aws-node DaemonSet per node pool and taking Pod addresses from a separate subnet, and wrote down the conditions that break each setup and the steps for an add-on upgrade."
---
