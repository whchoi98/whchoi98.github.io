---
title: "EKS 멀티 클러스터 Istio 1부: VPC CIDR 중복의 영향과 해결"
title_en: "Multi-cluster Istio on EKS, Part 1: overlapping VPC CIDRs and how to fix them"
layout: report
report_src: /docs/techblog/networking/eks-multicluster-istio-overlapping-vpc-cidr-report.html
date: 2026-12-30
category: Networking
tags: ["Amazon EKS", "Istio", "Service Mesh", "AWS Transit Gateway", "NAT", "Multi-cluster", "Networking"]
icon: eks
minutes: 7
excerpt: "VPC CIDR가 같은 EKS 클러스터도 Transit Gateway의 1:1 NAT로 하나의 Istio 메시로 묶을 수 있습니다. NAT만으로는 메시가 동작하지 않는 이유와 게이트웨이, EKS API의 주소를 등록하는 방법을 직접 구성해 확인했습니다."
excerpt_en: "EKS clusters with the same VPC CIDR can join one Istio mesh through 1:1 NAT on Transit Gateway. I built it to find out why NAT alone does not make the mesh work and how to register the addresses of the gateway and the EKS API."
---
