# Stage 3 — 검색 정렬·검색 품질·확장성 검증

- 기준일: 2026-12-28 (KST)
- 선행: [Stage 2 검토](blog-stage-2-review.md), [전체 개선 로드맵](blog-improvement-roadmap.md)
- 기준 Blog main: `f9c636dd8aaac595d6acc80daffb6ab1cd95cfa1`. 사용자 승인에 따른 개선 PR 병합, 실제 게시글 발행 보류 정책 유지.
- [Blog #157](https://github.com/guseoh/guseoh.github.io/pull/157)의 13개 파일은 검색 코드·UI·테스트·평가 도구만 포함하고 기존 게시글, 이미지, URL, 인덱스 스키마에는 변경이 없다.

## 1. 구현

| 항목 | 결정과 구현 |
| --- | --- |
| 정렬 | 기본 관련도순, 검색어가 비어 있으면 최신 작성순. 명시적 최신 작성순/최근 수정순을 지원한다. 수정일이 없으면 작성일을 사용하고 결과에 적용된 날짜 종류를 표시한다. 동률은 작성일과 slug로 결정적 정렬. |
| URL | `q`, `category`, `tag`, `group`, `sort`를 보존하며 기본/잘못된 sort는 제거한다. 검색 조건을 적용한 일치 문서 집합만 정렬한다. |
| 관련도 | 기존 exact > partial 제목 우선순위를 유지하고 제목에 떨어져 있는 모든 토큰이 존재하는 tier를 추가한다. 공백 단위 distinct 토큰 AND를 문서 전체 필드(제목·설명·카테고리·시리즈·태그·본문·코드)에 적용한다. 기존 구문/단일 검색어 가중치 유지, 부분 커버리지 비례 점수. |
| 기술 용어 | 대소문자·연속 공백 정규화, 영어 클래스/메서드·애너테이션·구두점은 리터럴, 한국어는 부분 문자열 일치. 쿼리 토큰을 OR로 넓히지 않는다. |
| UI 및 접근성 | 검색 결과와 정렬 컨트롤을 한 줄에 배치(좁은 화면 줄바꿈). 전체 검색/빠른 검색이 같은 순위를 사용한다. 빠른 검색은 관련도 최대 6개 유지. 한글 IME 조합 중 렌더와 제출 방지. |
| 본문 이동 | 전체 구문 우선, 구문이 없다면 실제 포함된 가장 긴 토큰으로 heading/hash 또는 find URL을 선택한다. 떨어진 토큰을 잘못 결합한 find URL 방지. 실제 리터럴 강조 표시와 스니펫 선택. |
| 성능 | 순수 로직을 `src/utils/searchRanking.ts`로 분리. immutable 인덱스 항목의 정규화된 필드를 WeakMap에 보관해 반복 입력 비용 감소. 본문/코드의 공백 정규화는 인덱스 생성에서 이미 수행하며 전송 크기는 증가하지 않는다. |

## 2. 실제 공개 글 기반 검색 평가

`scripts/search-evaluation.json`에 32개 질문과 허용되는 관련 글 slug를 명시했다. 기존 main의 실제 공개 글 6편만 사용했으며 Stage 2 검증용 글, draft, UI fixture는 포함하지 않았다.

| 지표 | 기존 검색 | 개선 검색 |
| --- | ---: | ---: |
| 결과가 있어야 하는 질문 수 | 27 | 27 |
| Top 1에 적합한 글이 있는 질문 | 15/27 (55.6%) | 25/27 (92.6%) |
| Top 3에 적합한 글이 있는 질문 | 16/27 (59.3%) | 27/27 (100%) |
| 적합한 글 있음에도 결과 0건 | 11 | 0 |
| 결과가 없어야 하는 질문의 무결과 | 5/5 | 5/5 |

기존에 0건이었던 `JPA 플러시`, `JPA @ManyToOne`, `연관관계 지연 로딩`, `인증 인가`, `Flyway 체크섬`, `Hibernate Flyway` 등을 관련 글로 찾았다. `Flyway @ManyToOne`, `JPA JSESSIONID`처럼 서로 다른 문서에만 단어가 있는 검색 및 현재 공개 글이 없는 Kubernetes Ingress·Elasticsearch 역색인 등은 0건이다.

평가는 6편의 소규모 고정 코퍼스에 대해 사람이 정한 과업 기반 사례로, 일반적인 검색 정확도를 대표하는 독립 표본이 아니다. 향후 글이 늘면 평가 문항과 허용 결과를 함께 관리한다. 추가 탐색에서 `영속성 컨텍스트가`, `스프링 시큐리티`, 연속 공백 및 코드 식별자는 검색됐지만 띄어쓰기가 제거된 `영속성컨텍스트`, 오타 `Flyawy`는 0건이었다. 이번 단계에서 형태소 분석, 띄어쓰기 추론, 오타 교정/유의어까지 도입하지 않았다.

## 3. 성능 검증

로컬 Windows Node 22.24.0, 원본 공개 인덱스 6편. 실제 글을 순환 복제하고 고유 synthetic slug/title을 부여한 100/500편 데이터(실제 공개하지 않음)를 사용했다. 동일 JSON을 이전 ranker와 새 ranker에 적용했다. 각 크기에서 10회 JSON parse 및 cold query, 32개 질문을 10회 반복하고 소수점 세 자리 단위로 기록했다. gzip은 로컬 gzip 계산값이며 실제 GitHub Pages 전송 시간은 아니다.

| 글 수 | Raw / gzip bytes | 기존 warm 순위 계산 median / p95 (ms) | 개선 warm median / p95 (ms) | 기존 → 개선 cold median (ms) |
| ---: | --- | --- | --- | --- |
| 6 | 68,264 / 19,153 | 0.311 / 0.470 | 0.084 / 0.227 | 0.297 → 0.459 |
| 100 | 1,140,365 / 301,496 | 6.784 / 8.732 | 1.204 / 3.862 | 5.071 → 6.919 |
| 500 | 5,686,993 / 1,498,757 | 32.784 / 40.687 | 6.049 / 19.913 | 30.950 → 37.183 |

개선 버전 JSON 파싱 median은 6/100/500편 각각 0.338/6.425/26.561ms. cold는 새 JSON 객체에 `JPA @ManyToOne` 검색을 시작한 시점부터 순위 계산 완료까지로 첫 정규화 비용을 포함한다. 기존은 구문 검색, 개선은 AND 결과를 실제 반환하므로 동일 검색 문자열이라도 결과 수가 다르다. warm 500편 median은 약 81.5% 감소, cold median은 약 20% 증가했다.

브라우저 비용도 실제 시스템 Chromium에서 독립 context 3회 중앙값으로 비교했다. 로컬 샌드박스에서 loopback preview의 연결이 차단되어 두 프로덕션 빌드의 정적 파일과 동일한 JSON을 Playwright routing으로 직접 응답했다. 네트워크 지연이 없는 실험이며 navigation/DOM/120ms debounce/드라이버 비용을 포함한다. 첫 검색 `JPA`, 다음 검색 `EntityManager`는 양 버전의 공통 단일 토큰 과업으로 비교했다.

| 글 수 | 초기 목록 렌더 (기존 → 개선 ms) | 첫 검색 (기존 → 개선 ms) | 다음 검색 (기존 → 개선 ms) |
| ---: | --- | --- | --- |
| 6 | 638.0 → 776.2 | 264.8 → 430.4 | 184.9 → 174.0 |
| 100 | 891.9 → 934.0 | 547.1 → 324.5 | 290.8 → 260.8 |
| 500 | 2013.9 → 2166.3 | 1645.7 → 735.7 | 596.7 → 606.4 |

순위 계산 개선과 화면 렌더 시간이 같은 비율로 개선되지는 않는다. 6편에서는 최초 조회가 기존보다 느렸으며 3회 중앙값의 변동과 cold 정규화 비용을 감안해야 한다. 500편에서 초기 목록 2.2초, 1.5MB gzip의 합성 인덱스는 현재 방식의 확장 위험을 보여준다. 현재 실제 6편 인덱스는 66.7KiB raw/18.7KiB gzip이며 신규 엔진과 서버를 추가할 근거가 아직 없다. 실제 글이 100편 내외로 쌓이거나 초기 목록/반응 시간이 사용을 방해하면 결과 페이지네이션·렌더 비용을 먼저 측정/개선하고 Pagefind 등 대안을 비교한다. 합성 데이터의 문서 길이 및 압축률은 미래 실제 글의 분포를 보장하지 않는다.

재실행: `npm run build`, `npm run search:evaluate`. 이전 순위 모듈 및 상세 JSON 저장 경로를 선택 인수로 지정할 수 있다(`node --experimental-strip-types scripts/evaluate-search.mjs dist/search-index.json <baseline-ranking-module> <report.json>`). 이전 순위 계산은 기준 커밋의 `src/utils/search.ts`에서 검색 순수 함수만 분리하여 동일 입력으로 실행했다. 브라우저 벤치 도구 `node --experimental-strip-types scripts/benchmark-search-browser.mjs dist/search-index.json http://127.0.0.1:4321 [baseline-preview-url]`는 두 loopback preview를 미리 띄워야 한다. 본 실험의 로컬 정적 routing은 샌드박스 대체로만 사용했다.

## 4. 검증·병합

- 순수 단위 테스트 6/6, Astro 진단 0 error/0 warning/기존 hint 2건, JavaScript 도구 구문 검사 성공.
- 콘텐츠/포맷·태그·스타일 검사: 기존 UI fixture heading 경고 1건, 차단 0건. 실제 공개 글 6편·31페이지 빌드 성공, 이미지 10/10, 미사용 0개.
- 실제 Chromium에서 데스크톱/390px 모바일 정렬 컨트롤·날짜·결과를 캡처하고 가로 overflow 없음 확인. 다중 검색 `JPA @ManyToOne`의 상세 글 이동 후 `.post-search-hit`가 실제 `JPA에서는 @ManyToOne으로 표현한다.` 문단에 적용됨을 확인했다.
- 원격 최초 [CI 52297694470](https://github.com/guseoh/guseoh.github.io/actions/runs/52297694470)는 67/68 browser 통과, 새 필터 검사에서 결과 태그 목록의 동일 aria-label과 select를 혼동했다. 테스트를 정확한 combobox role로 한정했다(제품 코드 변경 없음).
- 최종 PR head `fc34684eab20ba91e6f32ad6dfbb7f496407cf8c`의 [CI 52298132196](https://github.com/guseoh/guseoh.github.io/actions/runs/52298132196) validate/vscode-shortcuts 모두 성공. 전체 테스트, 실제 Obsidian browser, browser/accessibility E2E 68/68, Lighthouse, 스모크 15 route 모두 통과. 원격 검증으로 로컬 loopback 연결 제한을 보완했다.
- diff와 PR head/base SHA 확인 후 squash 병합: `ac547c5a3366c0312ee5554e69e4c5a9081dea0c`. [main 배포 CI 52298580690](https://github.com/guseoh/guseoh.github.io/actions/runs/52298580690)는 변경 감지·검증·프로덕션 빌드·GitHub Pages 배포 모두 성공. 게시글 변경 파일이 없어 Discord 게시글 배포 알림을 생략했으며 실제 새 게시글 공개 발행은 없다.

## 5. 종료 기준

Stage 3 기능, 실제 코퍼스 검색 품질, 합성 확장 성능 및 회귀 검사 완료. 코드 배포 완료. 기존과 개선 후 공개 6편 인덱스(격리 fixture 제외)의 직렬화 SHA-256이 동일함을 확인했다(`22ae38f58338ee9bdf4778b1d27278f3eb50c2030cc0e5626792babf19593cc8`). 원본 로컬 Blog `b2b946a`의 기존 미커밋 파일 목록과 Studio `b86ef35`는 그대로 보존했다. 실제 공개 글 발행, 기존 로컬 미커밋 작업 동기화, Stage 4 확장은 본 작업 대상이 아니다.
