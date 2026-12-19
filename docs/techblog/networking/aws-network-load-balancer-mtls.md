---
title: "AWS Network Load Balancer mTLS"
title_en: "AWS Network Load Balancer mTLS"
layout: report
report_src: /docs/techblog/networking/aws-network-load-balancer-mtls-report.html
date: 2026-11-23
category: Networking
tags: ["Network Load Balancer", "mTLS", "Elastic Load Balancing", "Trust store", "X.509", "SPIFFE"]
icon: vpc
minutes: 9
excerpt: "Network Load Balancer의 mTLS를 서울 리전에서 클라이언트 인증서 48종으로 직접 테스트했습니다. 인증서를 폐기해도 이미 맺은 연결은 유지됐고 거부 사유는 액세스 로그에만 남아서 검증용 프록시를 대체하기 전에 확인할 항목을 정리했습니다."
excerpt_en: "I tested mTLS on Network Load Balancer in the Seoul Region with 48 kinds of client certificates. Connections that were already open stayed open after their certificate was revoked and the reason for a rejection appeared only in the access logs, so the post lists what to check before the NLB replaces a verifying proxy."
---
