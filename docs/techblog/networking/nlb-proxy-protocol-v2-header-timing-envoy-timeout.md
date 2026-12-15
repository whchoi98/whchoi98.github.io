---
title: "NLB TCP 리스너의 프록시 프로토콜 v2 헤더 전달 시점과 Envoy 연결 종료"
title_en: "NLB TCP listeners, PROXY protocol v2 header timing and Envoy connection resets"
layout: report
report_src: /docs/techblog/networking/nlb-proxy-protocol-v2-header-timing-envoy-timeout-report.html
date: 2026-12-16
category: Networking
tags: ["Network Load Balancer", "PROXY protocol v2", "Envoy", "Istio", "Amazon EKS", "Client IP preservation", "TLS listener"]
icon: vpc
minutes: 10
excerpt: "Network Load Balancer(NLB)와 프록시 프로토콜 v2를 사용하는 Envoy 게이트웨이에서 연결 후 15초 넘게 대기한 첫 요청이 connection reset으로 끝나는 원인을 재현했습니다. Envoy의 제한 시간 연장, 클라이언트 IP 보존, TLS 리스너를 같은 리스너에 하나씩 적용해 방법마다 해결되는 범위와 남는 제약을 확인했습니다."
excerpt_en: "I reproduced why, on an Envoy gateway that uses PROXY protocol v2 behind a Network Load Balancer (NLB), the first request of a client that waited more than 15 seconds after connecting ends in a connection reset. I then applied a longer Envoy timeout, client IP preservation and a TLS listener to the same listener, one at a time, and checked what each one fixes and what limits remain."
---
