---
title: "NVIDIA GPU 구조로 읽는 Amazon EC2 GPU 인스턴스"
title_en: "Reading Amazon EC2 GPU instances through NVIDIA GPU architecture"
layout: report
report_src: /docs/techblog/aiml/nvidia-gpu-architecture-and-ec2-gpu-instances-report.html
date: 2026-12-15
category: AIML
tags: ["NVIDIA GPU", "Amazon EC2", "P instances", "G instances", "NVLink", "Elastic Fabric Adapter", "Capacity Blocks for ML", "Amazon FSx for Lustre"]
icon: bedrock
minutes: 7
excerpt: "Amazon EC2 GPU 인스턴스의 스펙 표를 NVIDIA GPU의 구조에서 출발해 읽는 방법을 정리했습니다. GPU 한 장의 메모리, 인스턴스 안의 GPU 연결, 인스턴스 사이의 네트워크 가운데 내 워크로드의 속도를 정하는 항목을 선택하게 됩니다."
excerpt_en: "A way to read the spec table of Amazon EC2 GPU instances, starting from the structure of an NVIDIA GPU. It shows which of three things sets the speed of your workload: the memory of one GPU, the GPU link inside an instance, or the network between instances."
---
