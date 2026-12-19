---
title: "게이트웨이가 AZ 두 곳에만 있을 때 NLB 쏠림을 줄이는 선택지"
title_en: "Options that reduce NLB zonal skew when gateways run in two AZs only"
layout: report
report_src: /docs/techblog/networking/nlb-az-skew-gateway-placement-dns-cache-zonal-asg-report.html
date: 2026-12-11
category: Networking
tags: ["Network Load Balancer", "Elastic Load Balancing", "Route 53 Resolver", "Spring Cloud Gateway", "dnsmasq", "Amazon EC2 Auto Scaling"]
icon: vpc
minutes: 10
excerpt: "게이트웨이는 AZ 두 곳에만 있고 NLB와 대상은 AZ 네 곳을 사용하는 구성에서 느린 AZ로 몰리는 요청을 줄이는 변경을 서울 리전에서 비교했습니다. 로컬 DNS 캐시 시간을 줄이자 느린 요청이 81.7%에서 90.4%로 늘었고 roundRobinSelection과 교차 영역 활성화가 쏠림을 줄였습니다."
excerpt_en: "A comparison in the Seoul Region of the changes that reduce the requests piling onto a slow AZ when the gateways run in two AZs only and the NLB and its targets use four. A shorter local DNS cache time raised the slow requests from 81.7% to 90.4%, and roundRobinSelection and cross-zone load balancing reduced the skew."
---
