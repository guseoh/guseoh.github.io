# Obsidian 호환 작성 환경

VS Code에서 Markdown을 작성하고 Astro로 최종 미리보기한다. 기존 블로그의 URL·댓글·검색·카테고리·메타데이터는 유지한다. Vault의 `.obsidian` 폴더를 블로그에 복사하거나 Electron 플러그인을 웹에서 실행하지 않는다.

## 일상 작성 흐름

1. `npm ci` (최초 한 번 또는 lockfile 변경 후).
2. `npm run new -- java/optional "Optional은 언제 사용하는가?"` 또는 VS Code 작업 `Blog: new post`로 초안 생성.
3. VS Code에서 글 작성. 스니펫(`frontmatter`, `more`, `callout`, `java`, `wikiimg-cap`, `imagegrid`, `cardlink`, `mermaid` 등)과 내장 이미지 붙여넣기(`Ctrl+V`)를 활용한다.
4. 빠른 구조 확인은 VS Code 기본 Markdown 미리보기(`.vscode/markdown-preview.css` 적용), 최종 렌더링 확인은 `Blog: preview`(`npm run dev`)로 브라우저에서 확인한다. 호환 검증 글은 개발 서버의 `/blog/ui-preview/04-obsidian/`에서만 보인다.
5. `Blog: format current post`, `Blog: content check` (또는 `Blog: full verify`) 작업을 실행하고 초안의 `draft: true`를 제거하여 발행한다.

## VS Code 확장 프로그램 구성

하나의 역할에 하나의 도구만 책임지도록 구성을 분리한다. `.vscode/extensions.json`은 저장소 권장 구성만 제안하며 사용자의 전역 확장을 삭제하거나 비활성화하지 않는다.

| 확장 프로그램 | 분류 | 역할 및 충돌 분석 |
| --- | --- | --- |
| `yzhang.markdown-all-in-one` | **권장** | 단축키(`Ctrl+B`/`Ctrl+I`), 목록 자동 연속, 순서 번호 자동 갱신. 저장 시 TOC 자동 수정(`toc.updateOnSave`)과 표 정렬(`tableFormatter.enabled`)은 `.vscode/settings.json`에서 비활성화해 충돌을 차단했다. |
| `bierner.markdown-mermaid` | **권장** | VS Code 기본 Markdown 미리보기 안에서 Mermaid 다이어그램만 가볍게 렌더링한다. 기본 미리보기 엔진이나 CSS를 덮어쓰지 않는다. |
| `astro-build.astro-vscode` | **권장** | Astro 컴포넌트·설정 파일 편집 지원. Markdown 작성 규칙과 충돌 없음. |
| `davidanson.vscode-markdownlint` | **선택** | 실시간 진단 전용. 저장 시 자동 수정(`source.fixAll.markdownlint`)은 차단했고, `.markdownlint.jsonc`에서 Obsidian Linter와 충돌하는 규칙(`MD001`, `MD013`, `MD024`, `MD026`, `MD031`, `MD033`, `MD040`, `MD041`, `MD051`, `MD060`)을 조정했다. |
| `pomdtr.excalidraw-editor` | **선택** | `.excalidraw`/`.excalidraw.svg` 편집이 필요할 때만 설치. 일상 글쓰기 필수 항목은 아니다. |
| `esbenp.prettier-vscode` | **범위 분리** | JS/TS/CSS/JSON 포맷팅은 유지하되, Markdown은 `.prettierignore`(`**/*.md`)와 `[markdown]` 설정으로 완전히 제외해 `format-posts.mjs` 및 Obsidian Linter와의 충돌을 방지한다. |
| `shd101wyy.markdown-preview-enhanced` | **비권장** | 기본값 `hideDefaultVSCodeMarkdownPreviewButtons: true`가 VS Code 기본 미리보기 버튼을 숨겨 `.vscode/markdown-preview.css` 사용을 방해하고, `imageFolderPath: "/assets"` 및 `useGitHubStylePipedLink: false`가 블로그·Obsidian 규칙과 충돌한다. 전역 설치 사용자를 위해 `.vscode/settings.json`에 안전 우회 설정을 함께 두었다. |
| `mushan.vscode-paste-image` | **비권장** | 2019년 이후 유지보수가 중단되었으며, 기본 `![](file.png)` 삽입은 빈 `alt`로 인해 `npm run content:check` CI를 실패시킨다. VS Code 내장 이미지 붙여넣기로 대체한다. 전역 설치 사용자를 위해 `.vscode/settings.json`에서 `![[${imageFilePath}]]` 패턴으로 안전 보정했다. |

## 워크스페이스 설정의 역할

- **자동 수정 충돌 방지 (`.vscode/settings.json`)**: `[markdown]` 언어 범위에서 `editor.defaultFormatter: null`, `editor.formatOnSave/Paste/Type: false`, `editor.codeActionsOnSave`의 `source.fixAll` 및 `source.fixAll.markdownlint`를 `"never"`, `files.trimTrailingWhitespace: false`로 고정해 두 칸 강제 줄바꿈(`  `)과 원문을 보존한다.
- **Prettier 분리 (`.prettierignore`)**: 비권장 설정 키(`prettier.disableLanguages`) 대신 공식 `.prettierignore`에 `**/*.md`를 지정해 Markdown만 제외한다.
- **markdownlint 정비 (`.markdownlint.jsonc`)**: Vault의 `.obsidian/plugins/obsidian-linter/data.json`과 `scripts/format-posts.mjs` 기준에 맞춰 충돌 규칙만 조정하고 유효한 구조 진단(`MD009`, `MD012`, `MD022`, `MD025`, `MD029`, `MD046`, `MD047`, `MD058`)은 유지한다.
- **맞춤법 검사 조정**: Vault의 `"spellcheck": false` 기준에 맞춰 Markdown 파일에서만 `cSpell.enabledFileTypes.markdown: false`를 적용한다.

## 이미지 첨부 방법

별도 확장 없이 VS Code 내장 이미지 붙여넣기(`Ctrl+V`)와 파일 드래그 앤 드롭을 사용한다.

- **저장 경로**: `src/content/blog/**` 아래 글에 붙여넣으면 현재 글과 같은 폴더(`${documentDirName}/${fileName}`)에 저장된다.
- **중복 방지**: `markdown.copyFiles.overwriteBehavior: "nameIncrementally"`로 같은 이름이 있으면 `image-1.png`처럼 자동 증분된다.
- **대체 텍스트 및 위키 문법**: 일반 Markdown 이미지 `![설명](image.png)`는 `alt`를 반드시 채워야 하며, 캡션·크기가 필요하면 `![[image.png|설명|350]]` 또는 `image-grid` 블록으로 작성한다. SVG도 같은 폴더에 두고 동일하게 참조한다.
- **검증**: `npm run build`의 `audit-images.mjs`가 누락 이미지, 미사용 고아 이미지, WebP 최적화를 자동 검사한다.

## 미리보기 역할 분리

- **VS Code 기본 미리보기**: 빠른 글쓰기, 제목·문단 간격, 표, 코드 블록, 이미지, `bierner.markdown-mermaid`를 통한 Mermaid 구조 확인용이다. `.vscode/markdown-preview.css`가 적용된다.
- **Astro 개발 서버 (`Blog: preview` / `npm run dev`)**: 최종 렌더링의 정본이다. WikiLink, 이미지 크기·캡션, Image Grid, 접이식 Callout, Card Link, Mermaid, Light/Dark Mode, 블로그 전체 레이아웃을 검증한다.

## 스니펫과 VS Code Tasks

`.vscode/markdown.code-snippets` 주요 접두사:

- 메타·구조: `frontmatter`, `footnote`, `refs`, `details`
- 콜아웃: `callout`, `callout-fold`, `more`
- 코드·다이어그램: `java`, `sql`, `http`, `json`, `bash`, `pwsh`, `mermaid`
- 링크·이미지: `wikilink`, `wikiimg`, `wikiimg-cap`, `imagegrid`, `cardlink`

`.vscode/tasks.json` 작업:

- `Blog: preview` (`npm run dev`)
- `Blog: new post` (경로·제목 입력 프롬프트 후 초안 생성)
- `Blog: format current post` / `Blog: format all posts`
- `Blog: content check` / `Blog: full verify` (`content:check` → `check` → `test` → `build`)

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
| Obsidian Linter | 수동 포맷 작업(`npm run format`). 제목 번호, YAML 정렬, 강제 코드 언어, 표 열 정렬은 비활성 그대로. 안전한 경우 강조/목록 통일, 순서 번호 및 빈 줄 정리. YAML·코드·인용문 보존을 우선하므로 모든 Linter 세부 규칙과 동일하지는 않음. |
| Templater | `npm run new`, `Blog: new post`, 기본 본문 템플릿, 스니펫. Vault의 JS 템플릿 실행은 하지 않음. |
| Callout Integrator | 일반 콜아웃, 기본 5종, Obsidian 별칭의 의미별 매핑, 접기/펼치기. |
| Image Grid, Image Captions | 위 문법, 선택 캡션/폭, 반응형 그리드, 기존 이미지 확대. |
| Auto Card Link Enhanced, Link Mention | 저장된 카드 YAML과 기존 링크 카드 렌더링. 자동 URL 붙여넣기·메타데이터 수집은 미지원. |
| Mermaid Tools / Mermaid Lens | Mermaid 코드 및 브라우저 렌더링. VS Code 기본 미리보기는 `bierner.markdown-mermaid`로 보조. |
| Auto SVG Attachments, Excalidraw | VS Code 내장 붙여넣기·드래그 앤 드롭으로 같은 폴더에 저장 후 위키 이미지로 참조. `.excalidraw.md` 자동 렌더링은 미지원이며 필요 시 `pomdtr.excalidraw-editor`를 선택 사용. |
| Obsidian Style Settings | 확인한 CSS 기본값으로 본문·표·코드·more 스타일 이식. Obsidian 전용 변수 패널 또는 로컬 override는 미지원. |
| Obsidian Outliner, Editing Toolbar, Typography as You Type, URL Into Selection, Better Live Preview Image | VS Code 내장 기능(`pasteUrlAsFormattedLink`), 스니펫, `markdown-all-in-one`으로 실용 범위 대체. |
| Obsidian Git | VS Code의 Git 소스 제어. |
| Dataview, Hover Reveal, Obsidian HTML Plugin, Scroll Line | Vault 의존 데이터 조회·임의 스크립트·편집기 UI는 실행하지 않음. 공개할 결과는 정적 Markdown 또는 안전한 이미지로 기록. |

## 디자인 기준

`guseoh/cs`의 `.obsidian/snippets/obsidian-readability-style-settings.css`, `table-style.css`, `more-callout.css` 기본값을 기준으로 본문에 한정해 이식했다. 다크 코드는 Vault 팔레트의 Shiki 테마를 적용하되 IntelliJ와 Obsidian의 토큰 분석 방식 차이 때문에 동일 픽셀 색상은 보장하지 않는다. 어두운 코드 주석 색은 WCAG 본문 대비를 확보하기 위해 원본보다 밝게 조정했다. 밝은 테마와 사이트 레이아웃은 유지한다.

## 문제 해결 및 제약 사항

- **저장 시 Markdown이 바뀌는 경우**: 사용자 전역 설정에 `editor.formatOnSave`나 `editor.codeActionsOnSave`가 켜져 있더라도 워크스페이스 `.vscode/settings.json`이 `[markdown]`에 대해 이를 덮어쓴다. 다중 루트 워크스페이스로 열었다면 블로그 폴더를 루트로 열었는지 확인한다.
- **VS Code 기본 미리보기 버튼이 보이지 않는 경우**: `markdown-preview-enhanced`가 전역 설치되어 있으면 기본 버튼을 숨길 수 있다. `.vscode/settings.json`의 `markdown-preview-enhanced.hideDefaultVSCodeMarkdownPreviewButtons: false`가 적용되도록 창을 다시 로드(`Developer: Reload Window`)한다.
- **이미지 붙여넣기 후 `content:check`가 실패하는 경우**: `![](file.png)`처럼 `alt`가 비어 있으면 CI가 실패한다. `![설명](file.png)`로 채우거나 `![[file.png]]` 문법을 사용한다.
- **미지원 기능**: Obsidian 전용 플러그인 UI, Dataview 동적 쿼리, 자동 URL 메타데이터 크롤링, `.excalidraw.md` 직접 렌더링은 지원하지 않는다.

## 검증

`npm run content:check`, `npm run check`, `npm run scripts:check`, `npm test`, `npm run build`에서 호환 문법·원문 보존·워크스페이스 설정 계약·이미지 검증을 수행한다. `npm run test:obsidian-browser`는 Playwright Chromium으로 개발 서버에서 이미지 크기, 접기, 카드, Mermaid 및 좁은 화면을 검사하고, `npm run test:e2e`로 전체 블로그 회귀와 접근성을 검증한다.
