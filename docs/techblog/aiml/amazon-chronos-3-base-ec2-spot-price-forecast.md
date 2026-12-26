---
title: "Spot GPU에서 실행한 Chronos-3 Base의 EC2 가격 예측 정확도와 비용"
title_en: "Accuracy and cost of EC2 price forecasts from Chronos-3 Base on Spot GPUs"
layout: report
report_src: /docs/techblog/aiml/amazon-chronos-3-base-ec2-spot-price-forecast-report.html
date: 2026-12-26
category: AIML
tags: ["Chronos-3", "Time series forecasting", "Amazon EC2 Spot", "GPU", "Amazon EKS", "Karpenter"]
icon: bedrock
minutes: 10
excerpt: "오픈웨이트(OpenWeight) 시계열 모델 Chronos-3 Base를 추가 학습 없이 EC2 Spot 가격에 적용하고 실제 가격과 비교했습니다. 가격이 그대로라고 본 예측보다는 크게, 단순한 추세식보다는 조금 정확했으므로 추세식부터 비교하는 것을 권고합니다. 매시간 Spot GPU 노드를 만들고 지우는 구조와 실행 기록으로 확인한 비용, 활용하기 좋은 산업도 정리했습니다."
excerpt_en: "I applied Chronos-3 Base, an open-weight time series model, to EC2 Spot prices without further training and compared the forecasts with the actual prices. It was much more accurate than assuming no change and slightly more accurate than a simple trend formula, so I recommend comparing against a trend formula first. The post also covers an architecture that creates and removes a Spot GPU node every hour, its cost taken from the run records, and industries where the model fits."
---
