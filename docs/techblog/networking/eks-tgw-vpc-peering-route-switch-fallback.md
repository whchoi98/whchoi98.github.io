---
title: "VPC 간 연결 TGW, VPC Peering 실시간 마이그레이션의 트래픽 영향도"
title_en: "Inter-VPC traffic impact of live migration between TGW and VPC peering"
layout: report
rail: true
report_src: /docs/techblog/networking/eks-tgw-vpc-peering-route-switch-fallback-report.html
date: 2026-12-29
category: Networking
tags: ["Amazon EKS", "Amazon VPC", "AWS Transit Gateway", "VPC Peering", "NAT Gateway", "Networking", "Cost", "Resilience"]
icon: vpc
minutes: 8
excerpt: "VPC 3개의 EKS 클러스터를 AWS Transit Gateway와 VPC Peering으로 모두 연결하고 프라이빗 서브넷의 라우팅만 바꿔 트래픽을 옮겼다가 되돌렸습니다. TGW로 돌아갈 때 문제가 생기는 조건, 손실 없이 되돌리는 방법, CloudFormation과 CDK와 Terraform으로 전환할 때 주의할 코드, 비용이 실제로 줄어드는 조건을 정리했습니다."
excerpt_en: "I connected the EKS clusters of three VPCs through both AWS Transit Gateway and VPC peering, then moved the traffic and moved it back by changing only the routes of the private subnets. The post covers when going back to the TGW causes trouble, how to go back without loss, which code to avoid when CloudFormation, CDK, or Terraform makes the switch, and when the cost really drops."
---
