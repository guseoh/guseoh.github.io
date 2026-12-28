# 기술 블로그 제품 비교 조사 및 개선 우선순위

- 조사일: 2026-12-28 (KST)
- 상태: 조사 완료 / 개선안 제안(미승인)
- 대상: [devjune.dev](https://guseoh.github.io/) 및 [Developer Publishing Studio](https://github.com/guseoh/developer-publishing-studio)
- 코드 기준: 블로그 [3167fff](https://github.com/guseoh/guseoh.github.io/tree/3167fff8e15b07b4cefcccab688902557c08e331), Velog [e390d42](https://github.com/velog-io/velog-web/tree/e390d4234febf83b3d31a1bfc86e54f26bdc6625), Studio [348ebcf](https://github.com/guseoh/developer-publishing-studio/tree/348ebcf07d04708967c6f8d515679f3d5bd38378)
- 기존 조사: [Studio 사전 조사](studio/research.md), [설계](studio/design.md). 이 문서는 편집기 후보 평가를 반복하지 않고 공개 블로그와 작성·발행 흐름을 함께 비교한다.

## 1. 결론

개인 기술 블로그의 경쟁력을 대규모 커뮤니티 플랫폼과 같은 기능 수로 평가하지 않는다. 목표는 Java/Spring/DB 등의 기술 지식을 질문 단위로 쌓고, 독자가 다시 찾기 쉽고, 작성자가 실제 검증 근거를 보존하며, 신뢰할 수 있는 발행 경로를 통해 꾸준히 글을 생산하는 것이다.

**현행 Astro SSG + GitHub Pages + Markdown 원본 + 독립 Studio를 유지한다.** Velog의 새 SSR 서버 및 데이터베이스 아키텍처는 사용 목적이 다르다. 가져올 것은 UI 전체나 기술 스택이 아니라 저장 복구, 미리보기의 일치, 검색 결과의 최신성, 통계의 비용 대비 가치, 사고 방지라는 설계 원칙이다.

## 2. Velog 2026 업데이트

[운영자 회고](https://velog.io/@velopert/2026-log)와 새 [README](https://github.com/velog-io/velog-web/blob/e390d4234febf83b3d31a1bfc86e54f26bdc6625/README.md), [아키텍처 문서](https://github.com/velog-io/velog-web/blob/e390d4234febf83b3d31a1bfc86e54f26bdc6625/docs/architecture.md), [스택](https://github.com/velog-io/velog-web/blob/e390d4234febf83b3d31a1bfc86e54f26bdc6625/docs/stack.md)을 확인했다.

| 변화 | 근거와 의미 | 우리 블로그 적용 |
|---|---|---|
| React Router 기반 자체 SSR에서 TanStack Start/Router, React, Bun 중심으로 변경 | 운영자가 기존 기술 부채로 신규 기능 작업이 어려웠다고 설명. 웹 저장소와 별도 v3 API 경계 존재 | Astro 교체가 아니라 기능 경계, 단일 규칙, 테스트 계약 유지 |
| 에디터 성능과 양쪽 스크롤 | CodeMirror, Worker, 긴 글 구간 재사용(Wasm), 공통 Markdown 렌더러. 실제 코드의 대기열은 이전 결과를 억제 | Studio도 공통 렌더러와 최신 입력 대기열이 있음. 긴 글에서 지연을 재고 필요할 때 이후 최적화 |
| 로컬·원격 초안 복구 | [useWriteDraft.ts](https://github.com/velog-io/velog-web/blob/e390d4234febf83b3d31a1bfc86e54f26bdc6625/src/features/write/useWriteDraft.ts): 로컬 우선 저장, 800ms 지연, 원격 저장 실패 안내, 명시적 복구 및 발행 글 임시저장 분리 | Studio의 저장 상태·충돌 감지·스냅샷 유지, 크래시 직전 미저장 버퍼와 재시작 복구를 검증 |
| 통계 | 운영자 설명상 원시 조회 데이터 약 150GB 적재와 요청 시 계산 비용 문제를 일별 집계로 바꿈; GA API 동시 호출/비용 이슈도 경험 | 저비용 외부 집계형 분석 도구부터. 단일 개인 블로그에 자체 DB/Redis 집계 불필요 |
| 카테고리 및 탐색 | 운영자는 회고록을 모으기 위해 자동 카테고리 기능을 도입했다고 밝힘 | 명시적 분류와 질문 중심 글 묶음 유지. 자동 분류 모델 도입은 보류 |
| 목차 | [PostToc.tsx](https://github.com/velog-io/velog-web/blob/e390d4234febf83b3d31a1bfc86e54f26bdc6625/src/features/post/PostToc.tsx): 작은 진행률 표시, 접고 펴기, 현재 헤딩, 키보드·포커스 | 기존 데스크톱/모바일 TOC가 이미 존재. 중간 너비·긴 글에서만 탐색 개선 검토 |
| 공개 Markdown 응답 | 문서에 .md 또는 Accept: text/markdown 경로가 명시됨 | 기존 GitHub 원문 링크 우선. 필요성이 확인되면 공개 글만 정적 .md export 검토. 개인 초안·fixture·비공개 파일 제외 |
| 봇·캐시·배포 | 익명 HTML 공유 캐시의 세션 제외, Turnstile/요청 제한을 캐시 전에 적용. 운영자는 봇 비용 증가와 의도보다 빠른 AI 배포를 회고 | 서버 운영을 따라 하지 않음. PR 검증, 승인된 정확한 SHA, 배포 확인, 실패·롤백 경로 유지 |

운영자 회고의 수치와 경험은 본인 보고이며 내부 DB나 서비스 운영 데이터를 독립적으로 검증한 것이 아니다. 새 에디터 형태는 향후 계획이지 현재 제공된 기능으로 간주하지 않는다.

### 최신 사용자 신호

- [velog-web 이슈 #9](https://github.com/velog-io/velog-web/issues/9) (2026-12-28): 오래된 글과 최근 글이 함께 노출되어 버전 민감한 내용을 찾기 어렵다고 보고하며 검색 관련도순/최신순 전환을 요청한다. 조사 당시 open, 댓글 0개이므로 요구 규모와 구현 여부는 확정할 수 없다.
- 운영자 회고의 댓글에서는 화면 개선과 통계 기능을 반기는 반응이 확인된다. 적은 댓글을 만족도 통계로 해석하지 않는다.

## 3. 현재 프로젝트의 코드 확인

### 구현된 독자 기능

| 영역 | 확인된 소스/계약 | 평가 |
|---|---|---|
| 홈/글 목록 | [홈](https://github.com/guseoh/guseoh.github.io/blob/3167fff8e15b07b4cefcccab688902557c08e331/src/pages/index.astro), [PostCard](https://github.com/guseoh/guseoh.github.io/blob/3167fff8e15b07b4cefcccab688902557c08e331/src/components/PostCard.astro), 연도별 목록, 12편 페이지네이션 | 별도 갤러리형 개편 없이 내용 중심 목록 유지 |
| 검색 | [search.ts](https://github.com/guseoh/guseoh.github.io/blob/3167fff8e15b07b4cefcccab688902557c08e331/src/utils/search.ts), [검색 스크립트](https://github.com/guseoh/guseoh.github.io/blob/3167fff8e15b07b4cefcccab688902557c08e331/src/scripts/search.ts), 검색 인덱스 라우트 | 제목/본문/코드/태그 가중치와 해당 단락 이동, Ctrl+K, 최근 검색어, 필터 이미 있음. 검색어 입력 시 문자열 포함 기반 가중치 정렬, 날짜는 동점 처리에 쓰임. 별도 최신순 선택과 다중 토큰 검색 개선 여지 |
| 읽기 | [상세 라우트](https://github.com/guseoh/guseoh.github.io/blob/3167fff8e15b07b4cefcccab688902557c08e331/src/pages/blog/%5B...slug%5D.astro), PostToc, PostDocNav, PostReadingProgress | 3열 문서형 탐색, 반응형 TOC, 진행률, 코드 복사/탭, 이미지 확대, 각주 등 이미 있음. UI를 통째로 복제할 이유 없음 |
| 재탐색 | [relatedPosts.ts](https://github.com/guseoh/guseoh.github.io/blob/3167fff8e15b07b4cefcccab688902557c08e331/src/utils/relatedPosts.ts), 카테고리/태그/시리즈 | 공통 태그와 카테고리 기반 추천; 시리즈 및 인접 글 중복 제외. 내용이 늘 때 편집된 핵심 주제 모음 추가 고려 |
| 신뢰성 | [콘텐츠 스키마](https://github.com/guseoh/guseoh.github.io/blob/3167fff8e15b07b4cefcccab688902557c08e331/src/content.config.ts), 작성일/수정일/검증일/검증 환경, stale 안내, 오류 제보, alias/댓글 키 | 신뢰 가능한 기술 글에 유리. 단, 필드가 있다고 실제 검증이 항상 이루어졌다는 뜻은 아님 |
| 배포/SEO | RSS, sitemap, OG, canonical, JSON-LD, 배포 메타와 smoke, Lighthouse·Playwright 설정 | [현재 기준 main 배포 run](https://github.com/guseoh/guseoh.github.io/actions/runs/52255187286) 성공. 성능과 접근성 실측은 이번 조사에서 재실행하지 않음 |
| 댓글 | giscus 지연 로딩 및 실패 시 GitHub 링크 대체·재시도 | 유지. 별도 계정/댓글 DB는 불필요 |
| 통계 | [site.ts](https://github.com/guseoh/guseoh.github.io/blob/3167fff8e15b07b4cefcccab688902557c08e331/src/config/site.ts), BaseLayout | GoatCounter와 Google/Naver 소유권 검증 설정이 있으나 현재 빈 값. 코드상 비활성으로 판단. 공개 운영 통계는 확인되지 않음 |

### 작성·발행 기능

블로그의 설계 문서 첫머리는 Studio 미구현 상태라고 되어 있지만, 별도 [Studio 저장소 README](https://github.com/guseoh/developer-publishing-studio/blob/348ebcf07d04708967c6f8d515679f3d5bd38378/README.md) 및 소스에서는 이미 그 이후 작업이 확인된다.

- [document-session.ts](https://github.com/guseoh/developer-publishing-studio/blob/348ebcf07d04708967c6f8d515679f3d5bd38378/src/web/document-session.ts), [posts.ts](https://github.com/guseoh/developer-publishing-studio/blob/348ebcf07d04708967c6f8d515679f3d5bd38378/src/server/posts.ts), [snapshots.ts](https://github.com/guseoh/developer-publishing-studio/blob/348ebcf07d04708967c6f8d515679f3d5bd38378/src/server/snapshots.ts): 1초 후 저장, 해시 비교·충돌, 원문 형식 복원 및 원자적 쓰기, 최대 50개 스냅샷 정책.
- [PreviewPane.tsx](https://github.com/guseoh/developer-publishing-studio/blob/348ebcf07d04708967c6f8d515679f3d5bd38378/src/web/PreviewPane.tsx), [renderer.ts](https://github.com/guseoh/developer-publishing-studio/blob/348ebcf07d04708967c6f8d515679f3d5bd38378/src/server/renderer.ts): 블로그 render 프로세스 재사용, 스크롤 동기화, 대기 중 최신 항목 우선 처리. README상 Mermaid는 코드로 보이며 페이지 전체 UI는 미리보기 범위가 아니다.
- [publish.ts](https://github.com/guseoh/developer-publishing-studio/blob/348ebcf07d04708967c6f8d515679f3d5bd38378/src/server/publish.ts): 검증·발행 상태 및 재시작 처리가 존재한다. 이미지는 참조 갱신과 휴지통 정책을 갖는다. 실사용 Windows 환경과 실제 발행 성공을 이번에 직접 실행하지 않았다.
- 현행 블로그 main에는 studio.config.json 및 검사/렌더/검증 명령과 계약 테스트가 존재한다. 이전 연구의 개발 서버 glob 문제는 현재 content.config.ts에서 교정되어 있고, 빈 본문 발행 차단과 링크 검사 코드도 존재한다.
- [열린 PR #154](https://github.com/guseoh/guseoh.github.io/pull/154) (홈 글 수 고정 테스트 변경), [#152](https://github.com/guseoh/guseoh.github.io/pull/152) (테스트 글 발행 시도), [#147](https://github.com/guseoh/guseoh.github.io/pull/147) (의존성 보안 경고 대응)를 조사 시 확인했다. 열린 PR은 아직 main 반영/실사용 성공 증거가 아니다. 별도 중복 PR을 만들지 말고 기존 변경 상태를 먼저 확인한다.

## 4. 유사 서비스와 이용 경험

서비스 자체 기능(공식 문서 또는 코드), 실제 작성자의 개인 경험, 조사자의 해석을 구분했다.

| 대상 | 강점 | 보고된 불편 및 제약 | 참고할 방향 |
|---|---|---|---|
| Velog (국내 개발자 커뮤니티) | 한국어 기술글 탐색, Markdown 편집·발행이 쉽고 새 목차·통계가 있음 | ONEZIN(2026-03-05): 예전 분류/목록·미리보기 차이 불편; 박창준(2025-10-11): 스팸·광고 글 때문에 탐색 어려움. 모두 2026-12 업데이트 전 경험 | 명시적 분류, 최신성 검색, 긴 글 읽기. 유입 피드/소셜 기능은 자체 구현하지 않음 |
| Zenn (일본, 개발자 게시 플랫폼) | GitHub 연동·로컬 CLI, Articles/Books, 2026-08 개인 PR 초안 배포, 2026-06 리스트 그룹, 2026-05 의미 검색 | JNishihata(2026-12-09)는 Markdown·Git 관리와 push 기반 배포를 실제 소개; 글 작성에 서비스 연동·CLI 준비가 필요하고 한국어 독자를 위한 직접 확장 효과는 확인되지 않음 | PR 기반 발행과 그룹화. 우리의 기존 Studio를 활용. 의미 검색은 정확 일치 검색을 먼저 검증한 뒤 판단 |
| DEV Community | 개발자 커뮤니티 노출, RSS import + canonical 원문 지정 | 2025년 이사 후기: 커뮤니티는 유용했으나 자신만의 도메인/작성 경험과 통계에 대한 통제 욕구. 2026-03 후기는 인기 작성자 편중 체감. 추천 결과 전반을 대표하지는 않음 | RSS와 canonical 유지. 독자 유입은 외부 채널에 맡길 수 있으나 Studio의 동시 발행 제외 결정은 유지 |
| Hashnode | 개발자용 편집기, 시리즈, 태그, 이미지 CDN, 분석 기능. 2026-06 Pro에 커스텀 도메인, GitHub 백업, API, 예약 발행 등 | Derlin(2026년 상반기): 세션 종료를 인식하지 못해 작성분 유실, 당시 GitHub 백업 접근 문제. 기능은 이후 바뀌었으므로 현재 동일 장애가 있다고 단정하지 않음 | 로컬 Markdown과 검증 가능한 저장/배포 상태. 도메인·이미지·URL 소유권에 집중 |
| 자체 블로그(Scribbly, JULOG 등) | 사용자가 직접 UI, 분류, 글 작성 방식을 통제. Scribbly는 WYSIWYG·자동저장·검색 분류를 구축. JULOG는 Notion CMS로 작성 부담 완화 | 직접 구축 유지 비용; JULOG 작성자는 MDX → Git push → 배포 과정을 반복하는 피로를 호소. Scribbly의 제작자 설명은 성능 실측/독립 후기와 다름 | 커뮤니티 대신 개인 지식 탐색 및 생산성. Markdown 원본을 가진 Studio가 유리. 콘텐츠 발표량을 줄이는 개발은 중단 |

### 출처 (직접 확인한 공개 원문)

1. [Velog 운영자 회고](https://velog.io/@velopert/2026-log)
2. [ONEZIN — 벨로그에서 깃허브 블로그로 넘어온 이유](https://onezin.me/move-out/) (2026-03-05)
3. [박창준 — 개인 블로그를 만들면서 배운 것들](https://www.changjun.dev/posts/--2892acd72313803388fdd4e7df89df1e) (2025-10-11)
4. [Scribbly의 개발 배경](https://blog.jongchoi.com/post/0-blog-project-indroduce) (2025-06-06)
5. [JULOG 제작기](https://blog.jongung.com/blog/tistory-to-julog) (2025-10-08)
6. [Zenn 공식 What's New](https://info.zenn.dev/?tab=Announcement) 및 [JNishihata의 Zenn CLI 적용](https://zenn.dev/jnishihata/articles/0729cf7657229a) (2026-12-09)
7. [DEV RSS import 개선 안내](https://dev.to/devteam/revamped-rss-feed-imports-3j1e), [작성자의 RSS 파이프라인 사례](https://dev.to/elcapitan/how-i-built-a-low-friction-blog-pipeline-1lof), [DEV→Hashnode 이동 후기](https://dev.to/mohdsajjadzakirr/why-im-moving-from-devto-to-hashnode-350k), [DEV 탐색 편중에 대한 작성자 경험](https://dev.to/olaproeis/is-devto-a-community-or-a-club-im-leaving-but-first-let-me-explain-37ah)
8. [Hashnode Pro 공식 공지](https://hashnode.com/changelog/2026-06-11-introducing-hashnode-pro), [Derlin 이사 후기](https://blog.derlin.ch/why-and-how-i-left-hashnode/)

후기는 자발적인 개인 경험이며, 이사한 사람의 불만이 과대표집될 수 있다. 내부 사용자 조사, 객관적 만족도/시장 점유율, 전환율은 확인하지 않았다. 출처의 시점 이후 제품이 바뀌었을 수 있다.

## 5. 우선순위 및 검증 기준

| 우선순위 | 작업 | 가치/비용 | 완료 기준 |
|---|---|---|---|
| P0 | 발행 안정화 및 원문 보존(Studio) | 매우 높음/중. 새 편집기 재개발 금지 | 기술 글 2편을 실제 Windows Studio에서 작성·저장·발행. CI head와 승인 SHA 일치 및 deploy-meta와 공개 URL 확인. 강제 종료, 한글 IME, 외부 파일 변경, 실패 후 재개, 이미지 이름 변경/다른 수정 보호 확인. 글 유실 0 |
| P0 | 기존 보안·테스트 PR 확인 | 높음/낮음~중. 중복 구현 방지 | #147·#154 등 현재 상태 및 정확한 변경 재검토, 검증 후 별도로 처리. 조사 시점의 열린 상태를 완료로 기록하지 않음 |
| P1 | 검색 정렬 및 최신성 표시 | 높음/낮음. Velog 최신 이슈와 일치 | 관련도순 기본, 일치 결과 안에서 최신 작성/수정순 전환(정렬 기준 명확히 표시), URL query 보존, 검색·필터 결합, 접근성/E2E 확인. 필요 시 검증일 필터를 후속 적용 |
| P1 | 검색 품질 테스트 | 높음/낮음~중 | Spring Transaction, 영속성 컨텍스트, ResponseEntity, 복합 단어/태그/코드 등 실제 어휘로 20개 이상 검색 사례, 결과 상위 3개 적합도 및 0건·오탐 기록. 제목·코드 정확 일치 유지하면서 다중 토큰 AND 및 필요한 부분 일치 도입. 100~500편 규모의 인덱스 전송량·입력 지연 측정 후 필요 시 Pagefind 등 비교 |
| P1 | 질문 중심 주제 허브 | 높음/낮음 | 기존 categories/tags 사용. Java/JPA/HTTP/DB/System Design 등의 핵심 질문과 글 링크, 실험/설계/원리 글을 선택적으로 연결. 순서 강제 없이 시리즈는 필요한 곳만. 별도 지식 그래프나 자동 분류 없음 |
| P1 | 최종 미리보기 QA | 높음/중 | 공통 renderer 유지. 특히 Mermaid/코드 탭/각주/이미지 확대·다크 모드·반응형처럼 Studio 본문 미리보기와 실제 페이지가 다른 영역에서 발행 전 최종 HTML 확인 경로 마련. 임시 로컬 빌드/preview 활용; 외부 공개 초안 배포는 하지 않음 |
| P2 | 최소 통계/검색 노출 | 중~높음/낮음 | GoatCounter 기존 연결 활성화 여부 검토, Google/Naver 검색 소유권 설정 확인. 수집 항목과 개인정보/보존 정책 확인 후 방문·유입·상위 글·검색 노출을 측정. 조회 수 인기순 UI나 자체 이벤트 DB 불필요. 분석 도구와 별개로 4주 기준선 수집 |
| P2 | 모바일 긴 글 읽기 개선 | 중/중 | 360/390/768/1024/1440px와 긴 글에서 실제 탐색 측정. 중간 폭 목차 다시 열기/현재 구간 표시 및 가로 오버플로 확인. 필요하면 펼침 목차나 작은 진행률 표시. 기존 레이아웃/키보드/접근성 유지 |
| P2 | 브라우저 내 읽던 글 북마크·이어 읽기 | 중/낮음~중 | 로컬 스토리지, 선택적 복원, slug/heading 유효성, 초기 진입 과도한 스크롤 방지, 삭제·초기화 경로. 계정/서버 불필요. 실제 수요를 먼저 확인 |
| P3 | 공개 원문 다운로드 및 RSS 확장 | 낮음~중/중 | 공개 글만 내보내고 draft/fixture 보호·정상 relative image 링크·canonical·라이선스 경계를 검증. 외부 동시 발행은 Studio의 기존 제외 범위 유지; 원할 때 별도 실험 승인 후 수행 |
| 보류 | Next.js/TanStack 전환, WYSIWYG 본격 재작성, 자체 분석 DB, 팔로우·추천 알고리즘·트렌딩 피드, AI 자동 글쓰기/분류, 그래프·개인화 | 비용 높음/실제 수요 미확인 | 독자/저자 문제와 측정 증거가 생길 때만 재검토. 플랫폼 외관 복제 금지 |

### 실행 순서

1. 새 기능 작성 전에 현재 Studio 및 기존 열린 PR의 실제 검증을 끝낸다. 기존 글 원문, URL·댓글 키 및 Obsidian 문법 계약 보존.
2. 이미 구현된 검색에 최신성 기준 및 검색 품질 회귀 사례를 추가한다. 주제 허브는 실제 공개 글을 쓰면서 구축한다.
3. 운영 데이터/피드백을 4주간 모으면서 모바일·미리보기 개선의 우선순위를 확정한다.
4. 더 큰 확장은 실제 독자 문제와 게시글 증가, 성능 측정으로 필요성이 확인된 경우에만 검토한다.

### 검증 방법과 한계

본 조사는 GitHub 소스와 공개 서비스 문서·사용자 작성 후기의 정적 비교다. 현재 main 기준 코드·구성 및 성공한 원격 배포 작업을 확인했지만 세 프로젝트를 직접 빌드, 브라우저 E2E 실행, 실제 Studio 발행, 사용자 인터뷰 또는 성능 실측하지 않았다. 공개 사이트는 이번 웹 조회 도구에서 접근 실패했으므로 실제 현재 화면의 불편함으로 단정하지 않는다. 목표 검증 기준과 우선순위는 분석자의 제안이며 사용자 확정 결정이 아니다. 기존 설계의 설정, 코드, 결정 및 열린 PR을 변경하거나 병합하지 않는다.
