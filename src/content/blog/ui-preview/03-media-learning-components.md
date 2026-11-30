---
title: "상세 글 UI 검증: 이미지·도식·접기"
description: "일반 이미지와 전체 너비 이미지, 캡션, 라이트박스, 텍스트 개념도와 접기 요소를 점검하는 임시 테스트 글입니다."
date: 2026-10-26
slug: "ui-preview/media-learning-components"
category: "UI Preview"
tags:
    - Learning
aliases:
    - "/blog/ui-preview/03-media-learning-components/"
draft: false
---

> [!IMPORTANT]
> 이 문서는 **임시 UI 점검용 글**입니다. 아래 이미지는 기존 게시글에 들어 있는 파일을 재사용하며, 새로운 기술적 주장을 검증하거나 발행하기 위한 내용이 아닙니다.

## 1. 일반 이미지의 크기와 캡션

첫 번째 이미지는 검은 글자가 있는 투명 배경 도식입니다. 다크 모드에서는 `{light-bg}`로 밝은 캔버스를 유지하고, `{no-dark-filter}`로 색상 변형을 막습니다. 데스크톱에서 무조건 확대되지 않고 좁은 화면에서는 비율을 유지하는지 살펴봅니다. 클릭과 `Enter` 키로 라이트박스를 열고 닫는 동작도 테스트할 수 있습니다.

![Spring Security 인증 흐름을 보여 주는 기존 게시글의 이미지 {light-bg} {no-dark-filter}](../security/adadada.png "caption: 기존 Spring Security 글의 이미지를 재사용한 기본 이미지 표시 테스트")

### 1.1 원본 색상 유지와 확대 제외

아래 이미지는 `{no-dark-filter}` 옵션을 적용해 다크 모드에서도 원본 색상이 변하지 않도록 합니다. 동시에 `{no-lightbox}`를 적용해 클릭할 수 있는 이미지와 클릭하지 않는 이미지를 구분합니다.

![원본 색상 유지와 확대 제외 상태를 확인할 테스트 이미지 {no-dark-filter} {no-lightbox}](../jpa/image.png "caption: 원본 색상 유지 및 라이트박스 제외 표시 테스트")

## 2. 명시적인 전체 너비 이미지

일반 이미지와 달리 아래 이미지는 `{full-width}`를 사용했습니다. 가로로 긴 이미지일 때 본문의 가용 폭을 사용하는지 확인할 수 있습니다. 실제 이미지의 너비가 작더라도 전체 너비 지시가 우선되는지 여부도 테스트 대상입니다.

![기존 JPA 스냅샷 다이어그램 전체 너비 표시 {full-width} {no-dark-filter}](../security/image-1.png "caption: full-width와 caption 조합 테스트")

> [!NOTE]
> 이미지가 흐리게 보인다면 원본 파일의 해상도 문제인지, CSS로 강제로 확대되어 발생한 현상인지 구분해야 합니다. 라이트박스를 열었을 때 별도 배경, 원본 비율, 닫기 버튼의 초점 이동도 확인합니다.

## 3. 텍스트 개념도

`diagram` 언어로 작성한 블록은 코드와 구별되는 개념도 스타일로 표시되고, 복사 버튼은 그대로 동작해야 합니다.

```diagram
Client
  → Security Filter
  → 인증되었는가?
      예 → Controller
      아니오 → 거부
```

## 4. 접기 요소

<details>
<summary>상세 설명 펼치기</summary>

이 부분은 펼치기 전후의 카드 높이 변화와 키보드 탐색을 확인하기 위한 설명입니다. 다른 섹션의 위치가 튀거나 목차가 엉뚱한 항목을 선택하지 않아야 합니다.

</details>

## 5. 정리

- 일반 이미지는 원본 비율과 최대 너비를 유지하며 과도하게 확대되지 않아야 합니다.
- 명시적인 전체 너비 이미지는 본문 가용 폭을 쓰되 모바일 가로 넘침을 만들지 않아야 합니다.
- 라이트박스와 텍스트 개념도는 다크 모드에서도 가독성과 조작성을 유지해야 합니다.
- 접기 요소는 기본 Markdown 본문과 다른 시각적 계층을 만들더라도 과도하게 강조되지 않아야 합니다.

## 6. 참고 자료

- [기존 Spring Security 인증과 인가 글](/blog/security/basic1/)
- [기존 JPA 영속성 컨텍스트 글](/blog/jpa/persistence-context/)
