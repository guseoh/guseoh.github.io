# Stage 2 — 작성·저장·복구·격리 발행 검증

- 기준일: 2026-12-28 (KST)
- 선행: [Stage 1 검토](blog-stage-1-review.md), [전체 로드맵](blog-improvement-roadmap.md)
- 사용자 결정: 실제 공개 발행은 보류하고 격리 환경에서 검증한다. 검사 통과한 개선 PR은 main에 병합한다. 동일 글의 카테고리와 같은 태그는 사전 검사에서 차단하며 다른 카테고리에서 해당 태그를 쓰는 것은 허용한다.
- 초기 기준 Blog main `b2b946acf265502334f6848cbce75c96339aa512`, Studio main `b86ef3572aabd071cc2478d13eb074ac86484c75`.

## 1. Stage 1 정상화

- [Blog #147](https://github.com/guseoh/guseoh.github.io/pull/147)과 [Blog #152](https://github.com/guseoh/guseoh.github.io/pull/152)를 병합하지 않고 종료했다. 기존 브랜치는 삭제하지 않았다. test2를 공개하지 않았다.
- [Studio #12](https://github.com/guseoh/developer-publishing-studio/pull/12): CodeMirror 파싱이 끝났지만 EditorState가 이전 tree를 참조할 수 있는 테스트 helper를 수정했다. 긴 목록 2,400개 회귀 테스트를 추가했으며 제품 코드를 변경하지 않았다. PR head `88b2974`의 [CI 52291027633](https://github.com/guseoh/developer-publishing-studio/actions/runs/52291027633) 6/6 job 성공.
- #12를 squash 병합하여 Studio main `901a87a9515e2c1feddad9f00f20b7f096743c22`에 반영했다. [main CI 52292351921](https://github.com/guseoh/developer-publishing-studio/actions/runs/52292351921)의 최초 실행도 6/6 job 성공. Stage 1의 기존 Windows 실패 및 두 PR 정리가 완료되었다.

## 2. 검증 환경 및 변경 보호

실제 Windows 환경에서 두 저장소의 커밋된 소스와 설치된 의존성을 별도 작업 디렉터리에 복사했다. 원본 로컬 블로그에는 사용자 미커밋 수정/초안/이미지가 있었으므로 원본을 수정하거나 push하지 않았다. Studio 원본 checkout의 main도 로컬에서 수정하지 않았다. Chrome은 시스템 설치본을 사용했고, 브라우저와 테스트 서버는 로컬 격리 환경에서만 동작했다.

| 구분 | 결과 |
|---|---|
| Studio CodeMirror 수정 회귀 테스트 | 4/4 통과 |
| Studio 타입 검사·프로덕션 빌드 | 성공 |
| Studio Git 전송 비의존 단위 검사 | 117개 실행: 116 성공, 1 skip, 0 실패 |
| Studio 로컬 작성 브라우저 검사 | 21/21 통과 (한글 IME, 자동 저장, 비저장 복구, 외부 변경, 재시작, 종료, 미리보기) |
| Studio 로컬 작성 편의·이미지·탭 브라우저 검사 | 21/21 통과: 비발행 browser E2E 합계 42/42 |
| 실제 Blog 계약 | 기존 계약 1~7 통과 (바이트 보존, 한 줄 수정, 검사, 포맷, 스니펫, frontmatter, 렌더). 전체 계약의 symlink 및 Git 원격 fixture는 로컬 샌드박스가 차단했으나 Studio #12 PR 및 main 최초 CI 6/6이 가짜 원격 발행을 포함한 전체 단위/브라우저/Blog 계약/Windows 앱을 통과했다. |
| Blog 계약 직접 실행 | 격리 사본 내부에서 fixture를 생성/정리하는 방식으로 기존 계약을 실행하여 check/verify/format/newPost/render 성공. 정식 계약 fixture는 PR에서 별도 검증. |

첫 로컬 전체 단위 검사는 fixture의 Git 셸 전송 차단으로 실패했으며, 로컬 전체 계약의 junction 생성도 EPERM이었다. 제품 결함과 실행 환경 한계를 구분했다. 시스템 Chrome으로 실행한 비발행 E2E 42개는 성공하였다. Windows 앱의 실제 UI 자동화는 원격 CI 근거로 판단하였다.

## 3. 두 편의 격리 작성·발행 검증

초안 원문은 Studio의 실제 newPost 명령과 PostStore로 만들었으며, 검증 대상만 로컬 사본에서 draft를 해제했다. 실제 원격 저장소로 글/이미지를 push하지 않았다.

| 검증 글 | 구성 |
|---|---|
| `jpa/stage2-fixture-1.md` | JPA 카테고리, EntityManager 태그, Java 코드와 기존 이미지 |
| `security/stage2-fixture-2.md` | Spring Security 카테고리, JPA 태그, 표·Mermaid·위키링크·각주. 최초 JPA 카테고리에서 작성한 격리 글을 정책 확인용으로 이동. |

실제 API 및 검증 결과:

- 두 편 모두 초안 생성, 포맷, 저장·재조회 및 HTML 미리보기 성공.
- 직전 Studio 저장 내용과 외부 파일 변경을 서로 보존, hash 충돌 발생, 기존 저장본을 스냅샷에서 복구했다.
- 깨진 위키링크를 검사에서 block하고 수정 후 차단 0건을 확인했다.
- 실제 블로그 이미지 이름 변경으로 4개 글의 5개 참조를 함께 정정하고, 원래 이름으로 복원 후 기존 콘텐츠 및 데이터 24개 파일이 바이트 단위로 동일했다.
- `studio-verify`에 두 글의 실제 경로를 전달했고 콘텐츠/포맷 검사 및 프로덕션 빌드 성공. 정적 페이지 34개 생성, 공개 후보 글 6→8, 둘의 HTML URL 및 검색 인덱스 존재, 실제 이미지 감사 10/10(미사용 0). 기존 UI 시험용 글의 heading warning 1건은 남아 있으며 신규 글 차단 사항은 0건이다.
- 브라우저 탐색 10/10 통과. 홈 실제 글 수와 JPA 필터, 태그 페이지, 모바일 메뉴, 검색 접근, 시리즈·상세 글·기존 URL 확인. Windows의 preview teardown 제한은 별도 loopback preview 프로세스로 시작/종료하여 결과를 확정했다.

## 4. 실제 발견 및 개선: 카테고리/태그 검사 불일치

### 문제
초기 두 글의 JPA 카테고리에 JPA 태그를 붙이면 Blog의 `studio-check`와 `studio-verify`가 성공했지만 navigation E2E는 `/tags/jpa/`가 없다고 가정해 실패했다. 태그가 이미 유효한 메타데이터로 등록되어 있고 다른 카테고리에서는 필요한 경우가 있으므로 태그 페이지 자체를 없애는 방식은 부적합하다.

### 확정 정책 및 구현

- 같은 글의 카테고리와 정규화된 태그가 동일하거나 해당 카테고리를 가리키는 태그 별칭이면 사전 검사에서 차단한다.
- 다른 카테고리의 JPA 태그는 정상 허용한다. 다른 카테고리나 이미 발행된 글·URL을 변경하지 않는다.
- runtime의 태그 slug resolver를 `src/utils/taxonomySlug.ts`의 공통 함수로 분리하여 사이트·검사·E2E가 동일한 정규화 및 alias 의미를 사용하도록 한다.
- `studio-check`는 새 taxonomy block line과 원인을 반환하고, Studio의 기존 검사 계약을 유지한다.
- 기존 고정 태그 부재 E2E를 실제 공개 검색 인덱스와 태그 페이지 집합의 일치 및 미등록 분류 404 확인으로 변경한다.
- 작성 규칙(`docs/WRITING.md`), 순수 분류 단위 및 Blog-Studio 계약 테스트를 보강했다.
- 검증용 게시글 두 편과 이미지 등 콘텐츠 파일은 PR 비교 결과에 포함하지 않았다.

검증: 동일 JPA 태그 두 건에 대한 실제 taxonomy block 2개, 다른 카테고리 JPA 태그 허용, 정규화/별칭/동일 이름의 경계 단위 사례 통과, 수정된 두 글의 34페이지 빌드 및 10개 탐색 E2E 성공. 로컬 Astro 진단 0 error/0 warning/기존 hint 2건.

[Blog #156](https://github.com/guseoh/guseoh.github.io/pull/156)의 변경은 콘텐츠 검사·분류 공통 함수·탐색/계약 테스트·작성 문서 7개 파일만 포함한다. 최초 원격 CI에서는 추가 모듈이 계약 fixture 복사에 포함되지 않아 실패했고 이를 보완했다. 앞선 head `0b677d3`의 [CI 52292410987](https://github.com/guseoh/guseoh.github.io/actions/runs/52292410987)이 성공한 후 정확히 같은 별칭 표기와 관련된 경계 사례를 보강했다.


### 원격 검증 및 병합 상태

- Blog #156 최종 head `565ed36342e6e2c1df78f8b7b67fd9202b56fc9d`의 [CI 52292938631](https://github.com/guseoh/guseoh.github.io/actions/runs/52292938631)은 validate·vscode-shortcuts 모두 성공. 7개 코드/문서/테스트 파일만 변경되었음을 확인했다.
- 사용자 승인 후 squash 병합 완료: Blog main `f9c636dd8aaac595d6acc80daffb6ab1cd95cfa1`. [main 배포 CI 52293502983](https://github.com/guseoh/guseoh.github.io/actions/runs/52293502983)는 변경 감지·검증·프로덕션 빌드·GitHub Pages 배포 모두 성공. 게시글 변경 파일이 없어 Discord 게시글 배포 알림은 생략됐다.
- 최신 Blog main과의 통합 확인을 위해 Studio main의 [CI 52292351921](https://github.com/guseoh/developer-publishing-studio/actions/runs/52292351921) Windows Blog contract job을 재실행했다. 9건 중 8건 통과, 실제 검사·빌드·격리 발행의 정상 경로 1건 실패. 기존 fixture의 `jpa/studio-publish.md`가 `tags: [JPA]`를 넣어 새 taxonomy block에 의해 차단되는 것이 원인이었다.
- [Studio #13](https://github.com/guseoh/developer-publishing-studio/pull/13)에서는 `tests/blog/contract.test.ts`의 정상 발행용 태그 한 줄만 `EntityManager`로 변경했다. 프로덕션 로직 및 블로그 콘텐츠 변경 없이 새 정책을 그대로 유지한다. PR head `9689eec62d1a9b6b0b7c9c995651eac4c6204b76`의 [CI 52294093235](https://github.com/guseoh/developer-publishing-studio/actions/runs/52294093235) 6/6 job 성공, Windows 및 Ubuntu 각각 최신 Blog `f9c636d`의 계약 9/9 통과를 로그로 확인했다.
- Studio #13 squash 병합 완료: Studio main `0baa250cdaad957afe885152c6ce16065797b60a`. [main CI 52294464674](https://github.com/guseoh/developer-publishing-studio/actions/runs/52294464674)에서 동일 Blog 커밋을 대상으로 Windows·Ubuntu 각각 계약 9/9 통과. 브라우저·Windows 앱 및 양 OS 단위 검사도 성공하여 총 6/6 job 성공.

## 5. 종료 기준 및 보류 범위

- Stage 1 정상화: 완료.
- Stage 2 **사용자가 승인한 격리 검증 범위**: 작성/저장/충돌/복구/이미지 참조/포맷/콘텐츠 검사/렌더/로컬 정적 빌드/탐색 및 발행 계약 검증을 완료했다.
- 실제 GitHub에 기술 글 두 편을 공개하는 것은 요청에 따라 보류한다. 실제 글의 원격 PR·병합·공개 배포·사용자 로컬 동기화는 검증용 가짜 원격의 성공으로 대신 완료 처리하지 않는다.
- 원격 배포는 코드 자체의 개선만 대상이며 시범 글은 포함하지 않는다. Studio 앱도 별도 릴리스/로컬 설치를 자동 변경하지 않았다. 최종 확인에서 원본 Blog `b2b946a`, Studio `b86ef35` checkout과 원본 미커밋 파일 목록을 그대로 유지했다.
- Stage 2에서 제시했던 추가 편의 기능(미발행 상태, 휴지통, 기타 경고)은 이번 검증에서 실제 필요를 입증하지 않았으므로 무조건 구현하지 않는다.
- Stage 3의 검색 정렬·품질 개선은 다음 작업 대상이며 본 단계에서는 시작하지 않았다.
