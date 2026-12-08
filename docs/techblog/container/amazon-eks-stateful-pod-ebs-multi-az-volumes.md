---
title: "Amazon EKS의 Stateful 파드와 EBS Multi-AZ Volumes"
title_en: "Stateful pods on Amazon EKS with EBS Multi-AZ Volumes"
layout: report
report_src: /docs/techblog/container/amazon-eks-stateful-pod-ebs-multi-az-volumes-report.html
date: 2026-12-03
category: Container
tags: ["Amazon EKS", "Amazon EBS", "Multi-AZ", "EBS CSI Driver", "StatefulSet", "Karpenter", "Failover"]
icon: eks
minutes: 6
excerpt: "EBS Multi-AZ 볼륨을 쓰는 Stateful 파드가 다른 AZ로 이동해 다시 서비스할 수 있는지 Amazon EKS에서 PostgreSQL로 직접 테스트했습니다. EBS CSI 드라이버가 페일오버를 대신 호출해 계획한 마이그레이션은 12초에서 23초 만에 끝났습니다. 노드가 응답하지 않는 경우에는 운영자가 그 노드를 포기한다고 알려야 파드가 이동했습니다."
excerpt_en: "I tested on Amazon EKS, with PostgreSQL, whether a stateful pod on an EBS Multi-AZ volume can move to another AZ and serve again. The EBS CSI driver calls the failover for you, and a planned move took 12 to 23 seconds. When the node stopped responding, the pod moved only after the operator declared the node gone."
---
