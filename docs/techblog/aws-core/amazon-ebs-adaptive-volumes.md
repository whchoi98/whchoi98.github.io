---
title: "Amazon EBS Adaptive Volumes"
title_en: "Amazon EBS Adaptive Volumes"
layout: report
report_src: /docs/techblog/aws-core/amazon-ebs-adaptive-volumes-report.html
date: 2026-12-06
category: AWS Core
tags: ["Amazon EBS", "Adaptive Volumes", "gp3a", "io2a", "TRIM", "Elastic Volumes", "Cost Optimization"]
icon: s3
minutes: 10
excerpt: "볼륨을 크게 만들어 두어도 기록한 데이터만큼만 스토리지 요금을 내는 Amazon EBS Adaptive Volumes(gp3a, io2a)를 서울 리전에서 직접 테스트했습니다. 유형만 바꿔서는 요금이 내려가지 않는 상황과 요금이 실제로 내려가는 볼륨의 조건을 정리했습니다."
excerpt_en: "I tested Amazon EBS Adaptive Volumes (gp3a, io2a), which charge storage only for the data written however large the volume is, in the Seoul Region. The post covers the situations where changing the type alone does not lower the bill and the conditions under which a volume's bill does go down."
---
