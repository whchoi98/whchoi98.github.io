---
title: "Elastic Load Balancing for Envoy"
title_en: "Elastic Load Balancing for Envoy"
layout: report
report_src: /docs/techblog/networking/elastic-load-balancing-for-envoy-report.html
date: 2026-11-26
category: Networking
tags: ["Elastic Load Balancing", "Envoy", "Envoy Gateway", "Gateway API", "Amazon EKS", "AWS WAF"]
icon: vpc
minutes: 10
excerpt: "Envoy 프록시를 AWS가 운영하는 ELB for Envoy를 도쿄 리전의 Amazon EKS 클러스터에서 테스트했습니다. Envoy Gateway는 클러스터에 남아 있어 이 파드가 멈춘 동안 백엔드가 교체되면 요청이 실패했습니다. 지연 시간은 평균 1.7ms 늘었고 부하를 유지하는 동안 4,568만 건을 오류 없이 처리했습니다."
excerpt_en: "I tested ELB for Envoy, where AWS runs the Envoy proxies, with an Amazon EKS cluster in the Tokyo Region. Envoy Gateway stays in the cluster, and requests failed when backends were replaced while it was down. Latency grew by 1.7 ms on average, and the proxy served 45.7 million requests without an error while the load was held."
---
