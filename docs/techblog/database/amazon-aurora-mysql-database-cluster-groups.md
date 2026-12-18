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
excerpt: "Amazon Aurora MySQL 데이터베이스 클러스터 그룹(프리뷰)을 도쿄 리전에서 테스트했습니다. 그룹은 확장에 필요한 라우팅, 데이터 이동, 같은 시점의 복원을 더하지만 멤버 클러스터는 독립된 클러스터여서 운영의 기본 단위는 개별 클러스터입니다. 테넌트를 다른 클러스터로 옮기는 동안 쓰기가 실패한 구간은 0.4초였고 두 클러스터에 걸친 SQL 문은 거부됐습니다."
excerpt_en: "I tested Amazon Aurora MySQL database cluster groups (preview) in the Tokyo Region. The group adds the routing, data movement and same-point-in-time restore that scaling out needs, but each member stays an independent cluster, so the unit of operations is the individual cluster. Writes failed for 0.4 s while a tenant moved to another cluster, and statements across two clusters were refused."
---
