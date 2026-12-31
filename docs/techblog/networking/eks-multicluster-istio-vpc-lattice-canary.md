---
title: "NLB 없는 EKS 멀티 클러스터 Istio: VPC Lattice 기반 mTLS와 카나리 배포"
title_en: "Multi-cluster Istio on EKS without an NLB: mTLS and canary over VPC Lattice"
layout: report
report_src: /docs/techblog/networking/eks-multicluster-istio-vpc-lattice-canary-report.html
date: 2027-01-03
category: Networking
tags: ["Amazon EKS", "Istio", "Amazon VPC Lattice", "Amazon Route 53", "mTLS", "Canary", "Argo Rollouts", "Multi-cluster"]
icon: eks
minutes: 10
excerpt: "VPC Lattice를 TLS passthrough로 사용하면 east-west 게이트웨이와 NLB 없이 두 EKS 클러스터의 Istio 사이드카가 mTLS를 유지합니다. 이 경로를 만드는 설정, PHZ에 등록한 FQDN으로 서비스를 부르는 방법, 카나리 비율을 적용할 위치를 정리했습니다."
excerpt_en: "With VPC Lattice as a TLS passthrough, the Istio sidecars of two EKS clusters keep mTLS without an east-west gateway or an NLB. This post covers the configuration of that path, calls by FQDNs in a private hosted zone, and where to apply canary weights."
---
