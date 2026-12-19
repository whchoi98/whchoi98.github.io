---
title: "Amazon Aurora 클러스터의 VPC 이동과 중단 시간"
title_en: "The interruption when an Amazon Aurora cluster moves to another VPC"
layout: report
report_src: /docs/techblog/database/aurora-move-cluster-to-different-vpc-report.html
date: 2026-11-22
category: Database
tags: ["Amazon Aurora", "Aurora PostgreSQL", "Aurora MySQL", "Amazon VPC", "ModifyDBCluster"]
icon: database
minutes: 10
excerpt: "Amazon Aurora 클러스터를 새로 만들지 않고 다른 VPC로 옮기는 기능을 서울 리전에서 직접 테스트해 보았습니다. 엔드포인트 이름은 그대로지만 연결이 오류 없이 끊겨 타임아웃이 없는 클라이언트는 963초 동안 멈췄습니다. 이동 전후에 확인할 설정과 할 일을 정리했습니다."
excerpt_en: "I tested the Amazon Aurora feature that moves a cluster to a different VPC without creating a new one, in the Seoul Region. The endpoint names stay, but connections are cut without an error and a client without timeouts stalled for 963 s. The post lists the settings to check and what to do before and after a move."
---
