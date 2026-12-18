---
title: "Amazon Aurora MySQL 데이터베이스 클러스터 그룹의 라우팅과 데이터 이동"
title_en: "Routing and data movement in Amazon Aurora MySQL database cluster groups"
layout: report
report_src: /docs/techblog/database/amazon-aurora-mysql-database-cluster-groups-report.html
date: 2026-12-18
category: Database
tags: ["Amazon Aurora", "Aurora MySQL", "Database cluster groups", "Sharding", "Multi-tenant"]
icon: database
minutes: 10
excerpt: "Amazon Aurora MySQL 데이터베이스 클러스터 그룹(프리뷰)을 도쿄 리전에서 테스트했습니다. 접속 주소 하나로 테넌트가 있는 클러스터에 문장이 전달되고 테넌트를 다른 클러스터로 옮기는 동안 쓰기가 실패한 구간은 0.4초였습니다. 하지만 두 클러스터에 걸친 문장은 거부되고 장애 조치의 오류 구간은 직접 접속할 때보다 길었습니다."
excerpt_en: "I tested Amazon Aurora MySQL database cluster groups (preview) in the Tokyo Region. One address reaches the cluster that holds a tenant, and writes failed for 0.4 s while a tenant moved to another cluster. But statements across two clusters are refused, and the error interval of a failover was longer than on a direct connection."
---
