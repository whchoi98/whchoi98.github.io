---
title: "AWS Lambda GPU 함수의 시작과 동시성"
title_en: "Start-up and concurrency of AWS Lambda GPU functions"
layout: report
report_src: /docs/techblog/aws-core/lambda-gpu-functions-seoul-test-report.html
date: 2026-11-21
category: AWS Core
tags: ["AWS Lambda", "Lambda Managed Instances", "GPU", "vLLM", "LLM inference"]
icon: lambda
minutes: 10
excerpt: "AWS Lambda GPU 함수를 서울 리전에 배포해 시작 시간과 동시 처리량을 직접 테스트해 보았습니다. 함수가 준비되는 몇 분 동안 처리되지 못한 호출은 대기하지 않고 오류를 받았고 준비를 마친 함수는 동시 요청이 많을수록 토큰당 비용이 내려갔습니다. 어떤 작업에 맞고 어떤 설정에서 시작하는지를 정리했습니다."
excerpt_en: "I deployed AWS Lambda GPU functions in the Seoul Region and tested start-up time and concurrent throughput myself. For the minutes a function needs to get ready, calls that could not be served got an error with no wait, and once it was ready, the more requests ran together, the lower the cost per token. The post lists which work it fits and which settings to start from."
---
