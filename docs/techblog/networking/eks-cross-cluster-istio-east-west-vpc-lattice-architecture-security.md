---
title: "EKS 클러스터 간 호출 1부: Istio east-west와 VPC Lattice의 구조와 보안"
title_en: "Calls between EKS clusters, Part 1: architecture and security of Istio east-west and VPC Lattice"
layout: report
report_src: /docs/techblog/networking/eks-cross-cluster-istio-east-west-vpc-lattice-architecture-security-report.html
date: 2026-12-24
category: Networking
tags: ["Amazon EKS", "Istio", "Amazon VPC Lattice", "Service Mesh", "mTLS", "IAM", "SigV4", "NLB", "Gateway API"]
icon: vpc
minutes: 10
excerpt: "두 EKS 클러스터 사이의 호출을 Istio east-west gateway와 Amazon VPC Lattice로 각각 구성하고 암호화가 끝나는 위치, 호출자를 확인하는 방법, 거부 동작을 테스트했습니다. 앱을 그대로 둘 수 있는지, 두 VPC를 서로 연결할 수 있는지에 따라 먼저 검토할 방식을 정리했습니다."
excerpt_en: "I set up calls between two EKS clusters with the Istio east-west gateway and with Amazon VPC Lattice, and tested where encryption ends, how the caller is verified, and what gets denied. The post sorts out which option to look at first, depending on whether the app can stay unchanged and whether the two VPCs can be connected."
---
