---
title: "Amazon Athena powered by DuckDB의 성능과 비용"
title_en: "Performance and Cost of Amazon Athena powered by DuckDB"
layout: report
report_src: /docs/techblog/data-analytics/amazon-athena-powered-by-duckdb-report.html
date: 2026-12-03
category: Data Analytics
tags: ["Amazon Athena", "DuckDB", "Athena engine version 3", "DPU", "TPC-H", "Parquet"]
icon: analytics
minutes: 15
excerpt: "DuckDB 엔진으로 옮기면 비용은 데이터 크기와 관계없이 줄고 속도는 데이터가 클 때 일부 쿼리에서만 빨라집니다. Amazon Athena의 두 엔진을 도쿄 리전에서 같은 테이블과 같은 SQL로 직접 비교한 결과입니다."
excerpt_en: "Moving to the DuckDB engine lowers the cost at every data size and makes only some queries faster, when the data is large. I compared the two Amazon Athena engines in the Tokyo Region with the same tables and the same SQL."
---
