---
title: "EKS 멀티 클러스터 Istio 2부: Multi-Primary와 Primary-Remote의 선택"
title_en: "Multi-cluster Istio on EKS, Part 2: Multi-Primary or Primary-Remote"
layout: report
report_src: /docs/techblog/networking/eks-multicluster-istio-multi-primary-primary-remote-report.html
date: 2026-12-31
category: Networking
tags: ["Amazon EKS", "Istio", "Service Mesh", "Multi-Primary", "Primary-Remote", "Multi-cluster", "Networking"]
icon: eks
minutes: 8
excerpt: "여러 EKS 클러스터를 하나의 Istio 메시로 묶을 때 istiod를 클러스터마다 두는 구조와 한 곳에만 두는 구조를 비교했습니다. istiod가 멈췄을 때 다른 클러스터가 받는 영향과 계정이 다른 클러스터의 준비물을 정리했습니다."
excerpt_en: "A comparison of two ways to join EKS clusters into one Istio mesh: istiod in every cluster, or istiod in only one place. It covers what happens to other clusters when istiod stops and what to prepare for clusters in different accounts."
---
