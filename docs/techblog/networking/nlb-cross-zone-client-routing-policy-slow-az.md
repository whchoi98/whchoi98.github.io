---
title: "한 AZ가 느려질 때 NLB 교차 영역과 클라이언트 라우팅 정책의 동작"
title_en: "NLB cross-zone load balancing and client routing policy when one AZ slows down"
layout: report
report_src: /docs/techblog/networking/nlb-cross-zone-client-routing-policy-slow-az-report.html
date: 2026-12-10
category: Networking
tags: ["Network Load Balancer", "Elastic Load Balancing", "Route 53 Resolver", "ARC zonal shift", "Spring Cloud Gateway"]
icon: vpc
minutes: 10
excerpt: "AZ 하나의 백엔드가 느려졌을 때 NLB의 교차 영역 속성과 클라이언트 라우팅 정책이 느려지는 요청의 범위를 어떻게 바꾸는지 서울 리전에서 재현했습니다. 대상 8대 가운데 2대가 느려졌을 때 설정에 따라 요청의 84.0%가 느려지기도 하고 같은 AZ의 클라이언트만 영향을 받기도 했습니다."
excerpt_en: "A reproduction in the Seoul Region of how NLB cross-zone load balancing and the client routing policy change the share of requests that slow down when the backend in one AZ becomes slow. With 2 of the 8 targets slowed, 84.0% of the requests slowed down under one setting and only the clients in the same AZ were affected under another."
---
