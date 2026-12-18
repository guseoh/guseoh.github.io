# Obsidian 호환 작성 환경

VS Code에서 Markdown을 작성하고 Astro로 최종 미리보기한다. 기존 블로그의 URL·댓글·검색·카테고리·메타데이터는 유지한다. Vault의 `.obsidian` 폴더를 블로그에 복사하거나 Electron 플러그인을 웹에서 실행하지 않는다.

## 일상 작성

1. `npm ci` (최초 한 번 또는 lockfile 변경 후).
2. `npm run new -- java/optional "Optional은 언제 사용하는가?"`로 발행용 메타데이터가 있는 초안 생성.
3. VS Code에서 글 작성. 권장 확장 설치는 선택이다.
4. `Blog: preview` 또는 `npm run dev`로 실제 브라우저 미리보기. 호환 검증 글은 개발 서버의 `/blog/ui-preview/04-obsidian/`에서만 보인다.
5. `Blog: format current post`, `Blog: content check` 작업을 실행하고 초안의 `draft: true`를 제거하여 발행한다.

기본 VS Code Markdown 미리보기는 CSS 근사치이며 Astro 플러그인까지 실행하지 않는다. 미리보기의 정본은 Astro이다.

## 작성 및 렌더링 문법

~~~markdown
## 번호 없는 제목

###### 작은 단계 제목

> [!more]- 상세 설명
> 접힌 내용

> [!tip]+ 제목
> 펼친 내용

![[diagram.svg|설명|350]]

```image-grid
columns: 2
gap: 8
![[image1.svg|첫 도식|350]]
![[image2.svg|두 번째 도식|350]]
```

```cardlink
url: https://dev.java/
title: Java 공식 자료
host: dev.java
description: Java 개발자 문서
```

```mermaid
flowchart LR
  A[요청] --> B[응답]
```
~~~

`[[글 제목]]`, 제목 별칭, 소제목 링크, 각주, 일반 Markdown 및 기존 `::link-mention`도 지원한다. Image Grid는 Vault에 패치된 v1.1.0의 문법(선택 caption/width, columns/gap)을 사용한다. 파일은 블로그 콘텐츠 디렉터리에 두어야 하며 Vault의 다른 파일을 자동 공개하지 않는다. 카드 메타데이터를 저장한 YAML만 사용하고 외부 사이트에서 런타임으로 정보를 가져오지 않는다. Mermaid는 다이어그램이 있는 글에서만 로드하며 오류가 있으면 원본 코드를 유지한다. 보안상 설정 덮어쓰기 지시문을 포함한 다이어그램은 원본을 표시한다.

## 플러그인 대응 범위

| Vault 플러그인 | VS Code / Astro 대응 |
| --- | --- |
| Obsidian Linter | 수동 포맷 작업. 제목 번호, YAML 정렬, 강제 코드 언어, 표 열 정렬은 비활성 그대로. 안전한 경우 강조/목록 통일, 순서 번호 및 빈 줄 정리. YAML·코드·인용문 보존을 우선하므로 모든 Linter 세부 규칙과 동일하지는 않음. |
| Templater | `npm run new`, 기본 본문 템플릿, details/more/코드 스니펫. Vault의 JS 템플릿 실행은 하지 않음. |
| Callout Integrator | 일반 콜아웃, 기본 5종, Obsidian 별칭의 의미별 매핑, 접기/펼치기. |
| Image Grid, Image Captions | 위 문법, 선택 캡션/폭, 반응형 그리드, 기존 이미지 확대. |
| Auto Card Link Enhanced, Link Mention | 저장된 카드 YAML과 기존 링크 카드 렌더링. 자동 URL 붙여넣기·메타데이터 수집은 미지원. |
| Mermaid Tools / Mermaid Lens | Mermaid 코드 및 브라우저 렌더링. 편집기 렌즈의 세부 UI는 미지원. |
| Auto SVG Attachments, Excalidraw | SVG/PNG를 콘텐츠 폴더로 내보내서 위키 이미지로 참조. 자동 저장 훅 및 .excalidraw.md 렌더링은 미지원. VS Code 권장 Excalidraw 확장을 선택적으로 사용. |
| Obsidian Style Settings | 확인한 CSS 기본값으로 본문·표·코드·more 스타일 이식. Obsidian 전용 변수 패널 또는 로컬 override는 미지원. |
| Obsidian Outliner, Editing Toolbar, Typography as You Type, URL Into Selection, Better Live Preview Image | VS Code Markdown 편집/스니펫/권장 확장으로 대체. 동일한 플러그인 UI와 키보드 동작까지 복제하지 않음. |
| Obsidian Git | VS Code의 Git 소스 제어. |
| Dataview, Hover Reveal, Obsidian HTML Plugin, Scroll Line | Vault 의존 데이터 조회·임의 스크립트·편집기 UI는 실행하지 않음. 공개할 결과는 정적 Markdown 또는 안전한 이미지로 기록. |

## 디자인 기준

`guseoh/cs`의 `.obsidian/snippets/obsidian-readability-style-settings.css`, `table-style.css`, `more-callout.css` 기본값을 기준으로 본문에 한정해 이식했다. 다크 코드는 Vault 팔레트의 Shiki 테마를 적용하되 IntelliJ와 Obsidian의 토큰 분석 방식 차이 때문에 동일 픽셀 색상은 보장하지 않는다. 어두운 코드 주석 색은 WCAG 본문 대비를 확보하기 위해 원본보다 밝게 조정했다. 밝은 테마와 사이트 레이아웃은 유지한다.

## 검증

`npm run content:check`, `npm run check`, `npm test`, `npm run build`에서 호환 문법/기존 글 계약/이미지 검증을 수행한다. `npm run test:obsidian-browser`는 Playwright Chromium으로 개발 서버에서 이미지 크기, 접기, 카드, Mermaid 및 좁은 화면을 검사한다. UI Preview 글은 실제 건드린 문법을 개발 서버에서 검사할 수 있으며 운영에 발행되지 않는다.
