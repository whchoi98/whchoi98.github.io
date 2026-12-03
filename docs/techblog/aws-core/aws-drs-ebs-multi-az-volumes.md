---
title: "AWS Elastic Disaster Recovery의 EBS Multi-AZ Volumes 지원"
title_en: "EBS Multi-AZ Volumes support in AWS Elastic Disaster Recovery"
layout: report
report_src: /docs/techblog/aws-core/aws-drs-ebs-multi-az-volumes-report.html
date: 2026-12-02
category: AWS Core
tags: ["AWS Elastic Disaster Recovery", "Amazon EBS", "Multi-AZ", "Disaster Recovery", "Failover", "VPC Peering"]
icon: s3
minutes: 12
excerpt: "EBS Multi-AZ 볼륨으로 AZ를 옮긴 인스턴스를 AWS Elastic Disaster Recovery가 같은 소스 서버로 계속 복제하는지 서울과 도쿄 리전에서 직접 테스트했습니다. 복제 경로는 공인 IP와 VPC 피어링 두 가지로 구성했습니다. 복제는 자동으로 이어졌지만 전환 뒤 새 복구 시점이 생기기까지 2분에서 8분이 걸렸습니다."
excerpt_en: "I tested, with the Seoul and Tokyo Regions, whether AWS Elastic Disaster Recovery keeps replicating the same source server after an instance moves to another AZ on EBS Multi-AZ volumes. The replication path was set up twice, with a public IP and with VPC peering. Replication continued by itself, but a new recovery point took 2 to 8 minutes to appear after the switch."
---
