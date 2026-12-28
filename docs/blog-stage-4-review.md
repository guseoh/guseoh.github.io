# Stage 4 — 질문 중심 기술 콘텐츠 탐색

- 기준일: 2026-12-29 (KST)
- 선행: [Stage 3 검토](blog-stage-3-review.md), [전체 개선 로드맵](blog-improvement-roadmap.md)
- 기준 Blog main: `ac547c5a3366c0312ee5554e69e4c5a9081dea0c`
- [Blog #158](https://github.com/guseoh/guseoh.github.io/pull/158) — CI 검증 후 `ca4e6dd2b19c1fd46f99a10878b81398ae20a2fc`로 squash 병합. 사용자 승인에 따른 개선 PR 병합 및 실제 게시글 발행 보류 원칙 유지.

## 1. 구현 결정

카테고리 상세를 독자의 실제 궁금증에서 시작하는 작은 주제 허브로 개선한다. 기존 카테고리, 시리즈, 태그, 글 카드, 관련 글과 다음 글을 그대로 사용한다. 별도 탐색 라우트·콘텐츠 스키마·의존성을 추가하지 않고 공개 글의 slug, 파일, 메타데이터나 댓글 식별자를 바꾸지 않는다.

| 영역 | 선별한 질문 | 기존 공개 글 slug |
| --- | --- | --- |
| JPA | 엔티티의 변경을 JPA는 어떻게 알아낼까? | `jpa/persistence-context` |
| JPA | 객체 참조를 데이터베이스의 외래 키로 어떻게 매핑할까? | `jpa/relationship-mapping` |
| Spring Security | 인증과 인가는 어떤 차이가 있을까? | `security/basic1` |
| Spring Security | 로그인 후 다음 요청에서도 사용자를 어떻게 기억할까? | `security/basic2` |
| Spring Security | 보안 처리를 Controller마다 직접 구현하면 어떤 문제가 생길까? | `security/basic3` |

- `src/data/category-questions.json`의 순서로 핵심 질문을 편집자가 관리한다. 공개 글 6편 중 5편을 두 영역에 선별했다.
- 해당 글은 카테고리 목록에서 한 번만 노출된다. 선별되지 않은 글은 기존 작성일 내림차순으로 별도 표시한다.
- 모든 글이 선별되면 나머지 글 섹션을 만들지 않는다. 질문 설정이 없는 DB 등은 기존 최신순 목록만 보인다. Java/Spring MVC/Network/System Design 등의 실제 공개 글이 없으므로 빈 허브 및 미래 계획 링크를 만들지 않았다.
- `전체 글 최신 작성순으로 보기`는 Stage 3의 카테고리 조건 및 작성순 정렬 기능을 사용한다. 카테고리 목록에서 카테고리 상세, 공개 글까지 두 번의 선택으로 도달한다.
- `src/utils/categoryQuestions.ts`와 정적 경로 생성 시 검증으로 잘못된 구조, 빈 질문 그룹, 중복 카테고리·질문·대상, 없는/비공개/검증용/별칭 slug, 소속 카테고리 불일치를 차단한다. 공개 글을 비공개로 돌리거나 분류를 변경하면 선별 설정도 함께 유지해야 한다.
- 관리 방법은 `docs/WRITING.md`에 명시했다. 글 유형 메타데이터나 새 시리즈는 도입하지 않았다.

## 2. 검증 결과

| 검증 | 결과 |
| --- | --- |
| 질문 검증/선별 순서/정렬/중복 방지 단위 테스트 | 5/5 통과 |
| Astro 타입 검사 | 0 오류, 0 경고, 기존 hint 2건 |
| 콘텐츠 검사 | 11편 검사, 기존 UI fixture heading 경고 1건, 차단 없음 |
| 스크립트 구문 검사 | 59개 성공 |
| Clean 빌드 | 31페이지, 실제 공개 글 6편, 이미지 10/10, 미사용 이미지 0 |
| 실제 Chromium | JPA 2문항, Security 3문항, DB 1편 최신순 대체 목록, 390px 가로 overflow 없음, 관련 글 및 최신순 전체 조회 정상 |
| 혼합 목록 격리 검증 | JPA에 임시 글 2편을 추가한 빌드에서 기존 핵심 질문 2개 고정 순서, 나머지 임시 글 2개 작성일 내림차순, 총 4편 중복 없음. 제거·clean 재빌드 후 공개 글 6편 복원 및 fixture 경로 미생성 확인 |
| 게시글/검색/RSS/SEO | 실제 게시글 파일 변경 없음, 기존 permalink 및 댓글 식별자 유지. Stage 3과 clean 빌드의 search-index.json, rss.xml, sitemap.xml 세 파일 SHA-256 동일 |
| 최종 PR CI | Validate와 vscode-shortcuts 성공, 브라우저·접근성 76/76, Lighthouse CI, 스모크 15경로 성공 |
| GitHub Pages | [배포 52328038080](https://github.com/guseoh/guseoh.github.io/actions/runs/52328038080) 성공, 배포 후 스모크 16경로 성공. 게시글 변경 감지 없음 및 Discord 발행 알림 생략 확인. 실제 운영 사이트의 JPA·Spring Security 핵심 질문과 DB 최신순 목록도 브라우저에서 직접 확인 | 
| Studio 교차 계약 | 병합된 Blog 커밋을 직접 체크아웃한 Ubuntu 계약 테스트 9/9 성공 |

로컬 loopback preview 접근 제약으로 로컬 검증은 프로덕션 정적 산출물을 실제 Chromium에 Playwright routing으로 응답하는 방법을 사용했다. GitHub Actions에서는 기존 실제 preview, 브라우저/접근성, Lighthouse 및 스모크 검사를 그대로 시행했다. 최초 PR의 [CI 52326878052](https://github.com/guseoh/guseoh.github.io/actions/runs/52326878052)에서 Playwright의 JSON import attribute 오류가 발견됐다. 테스트에서 `readFileSync`와 `JSON.parse`로 JSON을 읽도록 수정한 후 최종 [CI 52327306595](https://github.com/guseoh/guseoh.github.io/actions/runs/52327306595)가 성공했다. 운영 코드의 JSON 정적 import는 Astro 빌드에서 그대로 사용하는 것이 정상이다.

Studio 코드 변경 없이 [계약 검사 재실행](https://github.com/guseoh/developer-publishing-studio/actions/runs/52294464674/job/161839797532)으로 최신 Blog main과 호환을 확인했다. 기존 로컬 블로그 및 Studio 작업 트리와 초안을 변경하지 않았다.

## 3. 완료 기준 및 남은 사항

- 대표 질문에서 공개 글로 두 번 이내 탐색, 두 실제 콘텐츠 영역, 중복 방지 및 빈 섹션 방지: 검증 완료.
- permalink·댓글 키·RSS·SEO 유지: 소스 및 clean 산출물 기준 검증 완료.
- 수동 질문 큐레이션은 소규모 개인 블로그에 맞춘 선택이다. 글이 축적될수록 적절한 질문·대상 선정과 유효성 유지 필요. 실제 사용자 탐색 성공률이나 체류 시간이 개선됐다는 측정값은 아직 없다.
- Stage 5: Studio 기존 발행 전 임시 build 결과를 실제 페이지로 확인하고 정확한 검증 대상과 승인을 연결하는 방안 검토. 미공개 초안의 외부 접근 금지 및 종료/취소 시 정리 테스트 필수. 실제 글 공개 발행 및 CI 재검증 생략은 하지 않는다.
