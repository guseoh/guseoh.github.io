# Stage 5 — 발행 전 실제 페이지 최종 미리보기

- 기준일: 2026-12-29 (KST)
- 선행: [Stage 4 검토](blog-stage-4-review.md), [전체 개선 로드맵](blog-improvement-roadmap.md)
- 기준 Blog main: `ca4e6dd2b19c1fd46f99a10878b81398ae20a2fc`
- 기준 Studio main: `0baa250cdaad957afe885152c6ce16065797b60a`
- 변경: [Studio #14](https://github.com/guseoh/developer-publishing-studio/pull/14)의 소스·README·테스트 14개 파일. 최종 검증 head `5c65cc86558bd86f44656de1e3d391eec6132ae2`에서 `30a2bb43fe2e806318a176c3938287a3450a9b1a`로 squash 병합했고 Studio main SHA 일치 확인. Blog 코드·콘텐츠·공개 배포는 변경하지 않았다.

## 1. 결정과 구현

| 영역 | 선택 |
| --- | --- |
| 빌드 | 기존 `Publisher`가 만든 최신 원격 기준과 발행 대상 blobs의 Git tree, 기존 check/verify 경로를 재사용. 추가 빌드나 상시 Astro 개발 서버를 도입하지 않는다. |
| 산출물 | 검증이 성공하면 임시 worktree의 `dist`만 Studio 데이터 폴더의 별도 review 디렉터리로 옮긴다. worktree와 node_modules junction은 기존 안전한 정리 과정을 거쳐 제거. 대상 페이지가 없으면 검토/발행을 차단한다. |
| UI | 기존 발행 검토 창의 비교/파일 목록을 유지하며 실제 페이지 미리보기 링크, 확인 tree 앞 12자리 및 로컬/외부 요청 차단 안내를 추가한다. 기본 브라우저에서 실제 사이트의 화면 크기와 테마를 변경할 수 있다. 작성 중 본문 렌더러는 수정하지 않는다. |
| 접근 보호 | review마다 127.0.0.1 임의 포트의 별도 읽기 전용 서버. 32바이트 랜덤 launch capability, host/origin 검증, HttpOnly/SameSite=Strict 쿠키, Fetch Metadata 차단, no-store/no-referrer, 외부 요청의 CSP 차단. 정적 파일 확장자와 실제 경로를 검증, 디렉터리 밖/심볼릭 링크 이탈/상위 경로/API/쓰기 요청을 차단한다. URL 비밀값은 기록 파일에 영속화하지 않는다. |
| 승인 | preview마다 고유 승인 ID, 전체 Git tree SHA, 수명 정보를 생성. 해당 ID 및 tree의 검토만 승인할 수 있다. 로컬 발행 파일 blob과 최신 origin/main 기준을 재확인한 뒤 정확한 tree로 커밋한다. 승인 전 변경 또는 GitHub 검사 후 자동 병합 직전 기준 변경 시 재확인을 요구한다. |
| 정리 | 승인·취소·재검사·프로젝트 전환·Studio 종료·30분 만료 시 서버 연결과 산출물 정리. crash 후 같은 블로그를 열면 Studio가 생성한 이름의 남은 preview 폴더 정리. 이전 검토 승인 ID 폐기. 승인 확인 도중 종료되면 과거 PR 커밋의 재전송을 유도하는 resumable push 상태를 남기지 않는다. |
| CI | 검토와 로컬 build는 사전 확인일 뿐이며 기존 PR/CI/배포/확인 경로와 검사를 유지한다. CI 재검증 생략 없음. |

### 운영상 경계

- 실제 공개 HTML/CSS/JS와 로컬 이미지/폰트를 제공하되, 외부 댓글/분석/외부 이미지 등 외부 로딩은 의도적으로 차단한다. 댓글이 로딩 중 상태로 남을 수 있다. 외부 링크를 사용자가 직접 여는 동작은 막지 않는다. 미리보기는 신뢰한 블로그 빌드의 로컬 검토 수단이며 악의적인 로컬 프로세스나 신뢰한 프로젝트의 임의 스크립트 실행을 격리하는 샌드박스가 아니다.
- 브라우저 탭을 닫는 것만으로는 검토를 취소하지 않는다. 검토 중 다시 열 수 있도록 30분 수명까지 유지하며 Studio의 명시적 취소/승인/종료에서 즉시 정리한다. 비정상 프로세스 종료 후에는 다음 프로젝트 열기에서 잔존 파일을 정리한다.
- 미리보기 열기는 선택이다. UI는 사용자가 실제로 화면을 읽었는지 강제하거나 증명하지 않는다. 승인 API는 활성 검토의 정확한 ID/tree를 요구한다.
- 자동 병합 전 origin/main 확인과 예상 head SHA 병합을 사용하지만 GitHub API의 원자적 base SHA 조건을 제공하지 않으므로 확인과 병합 요청 사이 원격 기준이 바뀌는 극단적인 경쟁 상황까지 완전히 배제하지는 못한다. 엄격한 원자적 보장은 branch protection의 최신 기준 필수 조건/merge queue 등 별도 운영 설정 검토가 필요하다. 수동 GitHub 병합은 사용자가 PR을 재확인해야 한다.
- 별도 서버는 Studio 프로세스 내에서 실제 검토가 있을 때만 생성된다. 기존 평상시 본문 미리보기 자원 경로는 변경하지 않았다.

## 2. 실제 로컬 빌드 검증 (Windows)

Stage 4의 실제 clean 빌드 JPA 글을 신규 loopback 서버에서 Chromium으로 열었다. 1440×900 light, 390×844 dark에서 실제 HTML/CSS, 테마 전환 및 가로 문서 overflow 없음 확인.

추가로 격리 Blog에 검증용 한 편을 임시로 만들고 실제 Astro 프로덕션 빌드를 수행했다. 해당 글의 Mermaid (Request→Response), Java/SQL 코드 탭 전환(aria-selected), 각주 hover, 밝은 배경의 기존 로컬 이미지 로드, 넓은 표, 내부 글 링크를 실제 Chromium에서 확인했다. 두 화면 크기 및 두 테마에서 도식/탭/각주/표/이미지 존재, 가로 overflow 0, 브라우저 pageerror 0, 외부 네트워크로 라우팅된 요청 0건이었다. 브라우저 외부 경로는 안전을 위해 테스트에서 발견 시 차단하도록 구성했다. 검증용 글을 제거하고 clean 31페이지(게시글 6편) 재빌드. 검색 인덱스 SHA-256이 Stage 4와 동일함을 확인했다.

임시 검증 글의 모바일 긴 표에서 매우 좁은 열의 텍스트가 여러 줄로 잘게 줄바꿈되는 기존 UI 특성을 관찰했다. 이번 단계에서는 원본 사이트 UI를 바꾸지 않았으며 Stage 7의 모바일 장문 가독성 개선 후보로 기록한다.

### 자원 관찰

동일한 실제 빌드 파일을 사용하는 로컬 Windows의 독립 Node 테스트 프로세스 관찰(단일 측정, 전체 Studio/브라우저 프로세스 합계의 벤치마크는 아님):

- 서버 시작 약 33ms, 시작 직전 RSS 105,922,560 bytes → 직후 106,205,184 bytes (약 +0.27 MiB).
- Chromium을 통한 페이지/자산 조회 후 테스트 Node RSS 122,667,008 bytes (시작 전 대비 약 +15.97 MiB, Playwright 드라이버 및 Node 할당 포함).
- 검증용 7편 빌드 dist 7,096,013 bytes(약 6.77 MiB). 기존 build를 이동해 유지하므로 중복 build를 실행하지 않고 검토 종료 후 정리된다.
- 브라우저 프로세스 자체의 메모리와 OS 캐시, 향후 대규모 블로그의 자원 사용량까지 대표하는 수치는 아니다.

일반 편집 경로도 동일한 공개 JPA 글을 실제 Studio 서버의 인증된 `/api/render` 호출로 열어 Windows에서 이전 main 소스와 변경 소스를 교차하여 각각 3회 실행했다. 각 프로세스에서 첫 렌더+연속 2회 렌더 후 1초 대기하며 Studio 부모 Node 프로세스 RSS 측정(브라우저 및 Renderer 하위 프로세스 RSS 제외).

| 지표 | 이전 | Stage 5 |
| --- | ---: | ---: |
| RSS 원시 bytes (3회) | 75,403,264 / 91,873,280 / 91,013,120 | 93,483,008 / 94,355,456 / 93,614,080 |
| RSS 중앙값 MiB | 86.80 | 89.28 |
| 첫 렌더 중앙값 ms | 3,792 | 3,779 |
| 반복 렌더 중앙값 ms (6회) | 137.5 | 103 |
| HTML 크기 bytes (모든 실행) | 17,635 | 17,635 |

부모 프로세스 기준 약 +2.48 MiB(+2.9%)이며 첫 렌더 시간의 뚜렷한 증가가 없었다. 3회 실험 및 Windows 로컬 실행의 변동이 있으므로 반복 렌더의 개선율을 인과적으로 주장하지 않는다. 기존 렌더러 소스, 명령, 프런트엔드 실시간 미리보기 경로는 변경하지 않았다.

## 3. 검증

- 로컬 Studio 타입 검사, Vite 프로덕션 빌드, loopback 서버 단위 테스트 인증/Host·Origin/경로 순회/읽기 전용/대상 미존재/종료 성공. 로컬 Windows 샌드박스는 junction 생성 및 Git 로컬 원격 전송 제한 때문에 해당 통합 테스트는 GitHub Actions에서 재검증했다.
- 새 단위/계약/브라우저 테스트에 읽기 보호, symlink 탈출, 실제 미리보기 팝업·본문, 승인 nonce 결합, 글/기준 브랜치 변경 및 재검토, 누락 페이지, 만료·취소·종료, 저장 파일에서 capability 제외, 승인 확인 도중 종료 시 재전송 금지를 포함한다.
- 최초 [CI 52331830768](https://github.com/guseoh/developer-publishing-studio/actions/runs/52331830768) 6개 job 성공. Ubuntu 143 tests 전부 성공, Windows 142 pass/기존 symlink test 1 skip (신규 미리보기 junction 검증 성공); browser 48, Blog contract 양 OS 각각 9, Windows app 3 모두 성공. 시작/종료 경합 보강 및 중단 후 오래된 commit 재전송 방지 테스트가 추가된 최종 [PR CI 52332549847](https://github.com/guseoh/developer-publishing-studio/actions/runs/52332549847)은 Ubuntu 144/144, Windows 143 pass/기존 test 1 skip, browser 48/48, 양 OS Blog contract 각각 9/9, Windows app 3/3로 여섯 job 전부 성공. 기존 Stage 4 Blog main SHA를 실제 체크아웃한 계약 테스트임을 확인했다. 정확한 head에서 병합 후 [main CI 52333094872](https://github.com/guseoh/developer-publishing-studio/actions/runs/52333094872)도 여섯 job 전부 성공했다.
- 실제 사용자 초안 및 로컬 작업 트리는 변경하지 않았고 공개 게시글 발행을 수행하지 않았다.

## 4. 다음 단계

Stage 6 방문자/유입/검색 노출 관측. 도구 및 개인정보 범위 합의 이후 시작한다. Stage 7 모바일 장문 가독성에는 이번 격리 테스트에서 관찰한 좁은 표 열 줄바꿈도 측정 대상으로 포함한다.
