---
title: "ALB와 NLB 액세스 로그의 legacy 방식과 CloudWatch Logs 방식"
title_en: "Legacy and CloudWatch Logs delivery of ALB and NLB access logs"
layout: report
report_src: /docs/techblog/networking/alb-nlb-access-logs-legacy-vs-cloudwatch-logs-report.html
date: 2026-12-08
category: Networking
tags: ["Elastic Load Balancing", "Application Load Balancer", "Network Load Balancer", "Amazon CloudWatch Logs", "Amazon S3", "Amazon Athena", "Apache Parquet"]
icon: vpc
minutes: 10
excerpt: "ALB와 NLB의 액세스 로그를 legacy 속성과 CloudWatch Logs 전송으로 함께 S3에 쌓아 비교했습니다. S3에만 쌓는다면 남는 기록은 같고 옮길 이유는 형식, 버킷 조건, 경로, 받는 곳의 수에서 생깁니다."
excerpt_en: "ALB and NLB access logs were stored in S3 through the legacy attributes and through CloudWatch Logs deliveries at the same time. For S3 alone the records are the same, and the reasons to move are the format, the bucket conditions, the path and the number of destinations."
---
