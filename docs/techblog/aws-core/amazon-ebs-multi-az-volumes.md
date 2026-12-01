---
title: "Amazon EBS Multi-AZ Volumes"
title_en: "Amazon EBS Multi-AZ Volumes"
layout: report
report_src: /docs/techblog/aws-core/amazon-ebs-multi-az-volumes-report.html
date: 2026-12-01
category: AWS Core
tags: ["Amazon EBS", "Multi-AZ", "gp3", "io2", "Failover", "fio"]
icon: s3
minutes: 10
excerpt: "Amazon EBS Multi-AZ 볼륨을 서울 리전에서 직접 테스트했습니다. AZ 간 블록 복제를 EBS에 맡기는 대신 쓰기 지연과 두 배 요금을 내는 구조이고 페일오버를 호출하면 쓰기는 1.7초 멈췄으며 확인 응답을 받은 쓰기는 유실되지 않았습니다."
excerpt_en: "I tested Amazon EBS Multi-AZ volumes in the Seoul Region. They hand cross-AZ block replication to EBS in exchange for added write latency and twice the price; a failover call stopped writes for 1.7 seconds, and no acknowledged write was lost."
---
