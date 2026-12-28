# Developer Publishing Studio 사전 조사

- 조사일: 2026-12-28
- 목적: 유사 서비스와 사용자 후기를 근거로 무엇을 만들고 무엇을 만들지 않을지 정한다.
- 설계: [design.md](design.md)

## 1. 결론

**Developer Publishing Studio는 만들 가치가 있다.** 작성부터 배포 확인까지 한 번에 처리하는, 이 블로그 전용의 가벼운 편집기로 만든다.

1. **통합된 도구가 없다.** 실제 테마 미리보기, 본문 이미지의 이름·참조 관리, 내부·외부 링크 검증, 배포 반영 확인을 GitHub Pages 블로그에서 한 번에 해 주는 도구는 조사 범위에서 찾지 못했다.
2. **지금 쓰는 VS Code는 글쓰기에 과하다.** 블로그 편집에 필요한 것보다 기능과 확장이 많아 무겁다는 것이 사용자 본인의 판단이다. 두 구성의 메모리는 아직 재지 않았으며, 측정 계획은 설계 9장에 있다.
3. **가장 가까운 대안은 [Astro Editor](https://github.com/dannysmith/astro-editor)다.** frontmatter 폼, 이미지 붙여넣기, Git 커밋·푸시를 이미 제공하므로, 글쓰기 화면만 필요하다면 이것을 쓰는 편이 빠르다. 다만 앱 안의 미리보기를 만들지 않기로 했고, 링크 검증과 배포 확인까지 통합하려는 목적에는 맞지 않는다.
4. **가장 비슷한 제품은 Markstage다.** 실제 페이지 위에서 편집하고 발행 전에 링크와 alt를 검사한다. 다만 자체 서버와 nginx를 전제로 하고 아직 pre-release라 GitHub Pages 개인 블로그에는 맞지 않는다.

따라서 범용 편집기와 기능 수로 경쟁하지 않는다. **이 블로그의 글을 쓰고 발행하는 데 필요한 기능만** 갖춘다.

## 2. 조사 방법과 한계

| 근거 수준 | 뜻 |
|---|---|
| **A** | 원문(GitHub 저장소·이슈·토론)을 직접 읽음. 인용문은 모두 A다. |
| **B** | 웹 검색 결과에 나온 요약만 확인하고 원문은 열지 못함. 방향 참고용. |
| **C** | 이 저장소의 사본에서 직접 실행해 확인. |

- 조사 환경의 네트워크 제한으로 Hacker News, Reddit, velog, VS Code Marketplace 리뷰, 각 제품의 공식 사이트 원문은 열지 못했다. **후기는 GitHub에 글을 남기는 개발자 쪽으로 치우쳐 있다.**
- 이슈는 불편한 사람이 쓰는 글이므로 건수가 만족도를 뜻하지는 않는다.
- 별 수와 버전은 조사일 기준이다. "미확인"은 기능이 없다는 뜻이 아니라 읽은 문서에서 찾지 못했다는 뜻이다.
- 가격은 원문을 확인하지 못해 비교에서 뺐다.

## 3. 비교 요약

| | Astro Editor | goastro | Markstage | Front Matter | Sveltia CMS | Pages CMS |
|---|---|---|---|---|---|---|
| 형태 | 데스크톱 앱 | 로컬 웹 | 자체 서버 웹 | VS Code 확장 | 정적 웹 관리자 | 호스팅·자체 서버 웹 |
| 최신 버전 | 1.2.2 (2026-12-04) | 0.1.0 (2026-11) | 0.15.2, pre-release | 10.14.0 | 5.26.0 | 3.9.2 |
| 별 | 515 | 10 | 16 | 2.6k | 3.2k | 4.4k |
| 라이선스 | AGPL-3.0 | MIT | Elastic 2.0 | MIT | MIT | MIT |
| 실제 테마 미리보기 | ✕ 앱 안에는 만들지 않기로 함 | ○ 저장된 파일 기준 | ○ 페이지 위 편집 | ○ VS Code 안 | △ 템플릿을 따로 작성 | ✕ 요청 이슈 열려 있음 |
| 이미지 넣기 | ○ 붙여넣기·끌어놓기 | ✕ 경로만 | ○ | ○ | ○ | ○ |
| 이미지 이름 지정 | ✕ 설정 추가 거절 | ✕ | 미확인 | 미확인 | 미확인 | 미확인 |
| 링크 검증 | 미확인 | 미확인 | ○ | 미확인 | 미확인 | 미확인 |
| Git 발행 | ○ 실험 기능 | ✕ | ○ | 미확인 | ○ | ○ |
| 배포 반영 확인 | ✕ 범위 밖 | ✕ | ○ 자체 서버 배포 | 미확인 | 미확인 | 미확인 |
| 네이티브 Windows | ○ | 미검증 (WSL만) | 문서에 없음 | ○ | 브라우저 | 브라우저 |

근거(A): 각 저장소의 README·태그·이슈. 링크는 4장에 있다.

이 블로그가 쓰는 `[[위키링크]]`, 접이식 콜아웃, `image-grid`, `cardlink`를 지원한다고 명시한 편집기는 없었다. goastro는 자신이 다루지 못하는 블록을 원문 그대로 보호한다고 문서화했다.

## 4. 서비스별 분석

### 4.1 Astro Editor — 가장 강한 대안

**장점**
- `content.config.ts`의 스키마로 frontmatter 폼을 만들고, 수정한 필드만 바꿔 나머지 서식과 주석을 보존한다.
- v1.2에서 이미지 붙여넣기와 Git 탭(현재 글과 이미지만 커밋)이 추가됐다. 개발이 활발하다.

**단점**
- 영어 맞춤법만 지원하며, 사이트 테마로 렌더링하지 않는다.
- 관리자가 앱 안의 미리보기를 명시적으로 배제했다. ["**Not doing:** a preview pane or live scroll sync inside AE."](https://github.com/dannysmith/astro-editor/issues/360) (2026-11-25)
- 글과 같은 폴더에 이미지를 두는 방식은 [사용자 요청](https://github.com/dannysmith/astro-editor/issues/427)(2026-12-24)으로 이제 추가될 예정이다. 이 블로그의 이미지 규칙이 바로 이 방식이다. 같은 이슈에서 이미지 파일명 규칙 설정은 "I'm **not** going to add config for the file renaming"(2026-12-27)이라고 답했다.
- 읽을 수 없는 frontmatter가 있으면 [파일 전체를 덮어쓰는 버그](https://github.com/dannysmith/astro-editor/issues/388)가 있었다(2026-11-16 수정).

### 4.2 goastro — 안전한 저장의 본보기

**장점**
- 저장 전 diff, 백업, 외부 변경 감지를 제공하고, 바꾸지 않은 블록은 [바이트 단위로 보존](https://github.com/kashaziz/goastro/blob/main/docs/mdx-safety.md)한다.
- [dev 서버를 찾아 재사용하거나 직접 띄운다](https://github.com/kashaziz/goastro/blob/main/docs/preview-and-dev-servers.md).

**단점**
- "Images are paths only." 이미지 파일을 다루지 않고, 표와 코드 블록은 시각 편집에서 보호된다.
- 발행·배포·Git을 하지 않는다. 커밋이 5개인 초기 프로젝트라 사용자 후기를 찾지 못했다.

### 4.3 Markstage — 목표가 가장 비슷한 제품

**장점**
- 사이트 디자인 위에서 편집하고, [발행 시트가 링크·alt·모바일 화면을 검사](https://github.com/spcaeo/markstage)한다. 배포가 실패하면 되돌린다.

**단점**
- [배포 문서](https://github.com/spcaeo/markstage/blob/main/docs/DEPLOY.md)는 서버와 nginx를 전제로 하며 GitHub Pages 절차가 없다.
- 팀 권한·릴리스·다국어까지 포함해 1인 블로그에는 크다. pre-release이고 독립적인 사용자 후기는 찾지 못했다.

### 4.4 Front Matter CMS — 지금 환경과 가장 가까운 확장

**장점**
- VS Code 안에서 콘텐츠·미디어 관리와 미리보기를 제공한다. 긍정적으로 평가한 블로그 글이 여럿 있다(B: [navendu.me](https://navendu.me/posts/cms-ide/), [maciekpalmowski.dev](https://maciekpalmowski.dev/blog/front-matter-cms-a-bit-different-approach-to-content-management/)).

**단점**
- [2026년 우선순위 공지](https://github.com/estruyf/vscode-front-matter)에서 유지보수는 계속하지만 큰 변화는 제한적이라고 밝혔다.
- 사용자 보고: 마크다운에 포커스하면 slug가 지워진다. ["it tends to erase the slug, resulting in the file being modified."](https://github.com/estruyf/vscode-front-matter/issues/813) (2024-05-24, 재현 자료가 없어 종료)
- 사용자 보고: [CPU 100% 점유](https://github.com/estruyf/vscode-front-matter/issues/728) (2024-01, 추가 응답이 없어 종료)

### 4.5 Git 기반 웹 CMS — Sveltia, Pages CMS, Keystatic, Decap

**공통 장점**: 설치 없이 브라우저에서 쓰고 저장하면 커밋된다. 비개발자나 모바일 사용에 유리하다.

**공통 단점**: 폼 중심이고, 저장소의 전용 문법·포맷터·검증 스크립트를 알지 못한다.

| 도구 | 후기와 상태 |
|---|---|
| Sveltia | [2026-11-26 정식 출시](https://github.com/sveltia/sveltia-cms/discussions/1194). "fills the very gap in CMS landscape I only dreamt about"([2026-09](https://github.com/sveltia/sveltia-cms/discussions/957)). 로컬 편집은 File System Access API에 의존해 [Firefox를 지원하지 않는다](https://github.com/sveltia/sveltia-cms/issues/38). 관리자는 1명이다. |
| Pages CMS | 감사 글이 상위 이슈일 만큼 호의적이다. [미리보기 요청](https://github.com/pagescms/pagescms/issues/190)은 2025-03부터 열려 있고, 2026-10에도 더 단순한 1단계 구현을 바라는 댓글이 달렸다. |
| Keystatic | 정적 사이트에서 관리자 화면을 쓰려면 서버가 필요하다. "This could have been avoided if keystatic was provided as a separate process"([2024-01](https://github.com/Thinkmill/keystatic/discussions/826)). [Astro 6 지원](https://github.com/Thinkmill/keystatic/issues/1515)에는 요청부터 약 10주가 걸렸다. README는 여전히 실험 단계라고 밝힌다. |
| Decap | 별 19.5k로 가장 크지만 [UX 개선 이슈](https://github.com/decaporg/decap-cms/issues/2557)가 2019년부터 열려 있다. |

### 4.6 Obsidian 발행 플러그인 — Enveloppe

**장점**: 위키링크를 변환해 GitHub에 올리고 PR 생성·병합까지 자동화한다.

**단점**
- 원본과 발행본이 둘로 나뉜다. README도 변환된 파일을 Obsidian에서 열지 말라고 경고한다.
- 과거 사용자 보고: ["it seems to delete the images from my repository, and doesn't upload the ones from Obsidian."](https://github.com/Enveloppe/obsidian-enveloppe/issues/7) (2022-06, 당일 수정)

### 4.7 블로그 플랫폼 — velog (B)

- velog로 돌아간 이유는 [글쓰기 편의와 생산성](https://velog.io/@guswlsdl0121/Velog%EB%A1%9C-%EB%8F%8C%EC%95%84%EC%98%A8-%EC%9D%B4%EC%9C%A0-feat.-NotionToMedium)이었다.
- 떠난 이유는 [디자인 자유도와 기능 부족](https://otzslayer.github.io/%EC%9E%A1%EB%8B%B4/2021/10/11/move-from-velog.html)이었다. 이 글은 처음 velog를 택한 이유로 GitHub 블로그의 작성·커밋 과정이 번거로웠다는 점을 들었다.
- 시사점: GitHub 블로그를 유지하려면 **커밋·푸시 과정의 마찰을 줄이는 것**이 실질적인 가치다.

### 4.8 참고 부품

- **TOAST UI Editor**: [2026-11-15 보관 처리](https://github.com/nhn/tui.editor)되어 새 프로젝트에 쓰지 않는다.
- **lychee**: 403을 정상으로 볼지를 두고 [기본값을 바꿨다가 되돌렸다](https://github.com/lycheeverse/lychee/issues/1157). 외부 링크 결과를 성공·실패 둘로만 나누면 안 된다는 근거다. 이 블로그의 `check-links.mjs`는 이미 결과를 여러 등급으로 나눈다.

## 5. 후기에서 얻은 교훈

| 반복된 불편 | 근거 | Studio에 반영할 점 |
|---|---|---|
| 도구가 원본을 망가뜨림 | Astro Editor #388, Front Matter #813, Enveloppe #7 | 원문 보존이 1순위. 외부 변경 감지, 스냅샷, 저장 전후 불변 조건 테스트 |
| 최종 모습을 볼 수 없음 | Pages CMS #190, Sveltia #51, Astro Editor #360 | 별도 렌더러 없이 실제 Astro 개발 서버를 그대로 보여 줌 |
| 이미지 규칙이 프로젝트와 안 맞음 | Astro Editor #427, Front Matter #445 | 글 옆 저장, 이름 입력, 참조를 함께 갱신하는 이름 변경 |
| 관리자 UI가 사이트 배포에 섞임 | Keystatic #826 | Studio를 사이트 빌드와 완전히 분리 |
| 프레임워크 업그레이드에 뒤처짐 | Keystatic #1515 | Astro 내부 API 대신 CLI·파일·HTTP에만 의존 |
| 링크 검사의 오탐 | lychee #1157 | 404·410만 차단, 나머지는 경고 |

## 6. 이 블로그의 현재 상태 (C)

| 항목 | 확인 결과 |
|---|---|
| 글 | 공개 6개, 초안 1개, UI 점검용 4개 |
| 본문 이미지 이름 | 10개 모두 `image-1.png`, `스크린샷 2026-08-20 150056.png`, `adadada.png`처럼 내용을 알 수 없는 이름 |
| 로컬 검사 시간 | `content:check` 0.4초, `npm test` 0.8초, `build` 3.4초, `astro check` 6.9초 |
| 실제 배포 시간 | 최근 10회 모두 성공, 2분 51초~4분 58초 (A: [Actions](https://github.com/guseoh/guseoh.github.io/actions/workflows/deploy.yml)) |

최근 배포가 모두 성공했으므로 "CI 실패를 줄인다"는 것만으로는 만들 이유가 되지 않는다. 대신 조사 중에 **현재 검증이 놓치는 문제**를 찾았다.

### 6.1 개발 서버가 글 수정을 반영하지 않음

`src/content.config.ts`의 `**/[!_]*.md`에서 `[!_]`는 Astro의 변경 감시(picomatch 4.0.7)에서 부정으로 해석되지 않는다. 글을 저장해도 개발 서버가 다시 읽지 않는다. 사본에서 `**/[^_]*.md`로 바꾸자 저장 후 약 0.7초 만에 반영됐고, 빌드되는 HTML 34개의 목록은 같았다.

### 6.2 끊어진 위키링크가 본문이 빈 페이지로 발행됨

문서에는 빌드가 실패한다고 되어 있다. 하지만 공개 상태의 시험 글에 `[[없는 글]]`을 넣고 캐시 없이 `npm run build`를 실행하면 **종료 코드가 0이고, 생성된 페이지의 본문이 비어 있다.** Astro의 glob 로더가 렌더링 오류를 기록만 하고 계속 진행하기 때문이다. 현재 공개 글에는 위키링크가 없어 실제 피해는 확인되지 않았다. 스모크·E2E 테스트가 이를 잡는지는 확인하지 않았다.

### 6.3 내부 링크와 앵커를 검사하지 않음

`check-links.mjs`는 `http(s)` URL만 검사한다. `/blog/none/`처럼 없는 내부 주소를 넣어도 빌드, `content:check`, `links:check`가 모두 알려 주지 않았다. 괄호가 든 URL은 `)` 앞에서 잘린다.

### 6.4 로컬과 CI의 기준이 다름

참조되지 않는 이미지는 로컬 빌드에서 경고지만 CI에서는 실패다. `IMAGE_AUDIT_STRICT=1`을 주면 로컬에서도 같은 기준이 된다.
