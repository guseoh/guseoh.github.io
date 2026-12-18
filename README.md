<div align="center">

# devjune.dev

Java, Spring, JPA, HTTP, 네트워크와 인프라를 공부하며  
이해한 개념과 프로젝트에서 확인한 내용을 기록하는 개인 기술 블로그입니다.

**[🌐 Blog](https://guseoh.github.io/)**

</div>

<br />

## About

학습한 내용을 단순히 모아두기보다, 나중에 다시 읽었을 때  
**왜 그렇게 동작하는지 설명할 수 있는 기록**을 남기는 것을 목표로 합니다.

Java와 Spring 백엔드 개발을 중심으로 학습하고 있으며,  
JPA, Spring Security, HTTP·Network, Database, Infra 등으로 학습 범위를 확장하고 있습니다.

<br />

## Highlights

### 📖 Reading



본문 옆에 따라오는 목차, 시리즈 순서 배너, 코드 복사와 관련 글 추천으로  
긴 기술 글에서도 필요한 내용을 쉽게 찾을 수 있도록 구성했습니다.

### 🔎 Explore



어느 페이지에서나 Ctrl/⌘ + K로 제목·본문·코드를 검색하고,  
연도별 글 목록과 카테고리·태그·시리즈로 이전에 학습한 내용을 다시 찾을 수 있습니다.

### 🌓 Theme



시스템 설정을 따르는 Light / Dark Mode를 지원하고,  
두 모드 모두 같은 틸(teal) 강조색과 WCAG AA 대비 기준을 지킵니다.

<br />

## How it works

<p align="center">
  <img src="docs/images/readme/architecture.png"
       alt="devjune.dev architecture"
       width="640" />
</p>

글은 **Markdown**으로 작성하고 **Astro Content Collections**에서 관리합니다.

Astro가 콘텐츠를 정적 페이지로 생성하며,  
GitHub Actions에서 검증과 빌드를 수행한 뒤 **GitHub Pages**에 배포합니다.

댓글은 **giscus**로 이 저장소의 GitHub Discussions(Announcements 카테고리)와 연결합니다.

<br />

## Built with

### Core

![Astro](https://img.shields.io/badge/Astro-BC52EE?style=flat&logo=astro&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Markdown](https://img.shields.io/badge/Markdown-000000?style=flat&logo=markdown&logoColor=white)

### Delivery

![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat&logo=githubactions&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=flat&logo=githubpages&logoColor=white)

### Quality

![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat&logo=playwright&logoColor=white)
![Lighthouse](https://img.shields.io/badge/Lighthouse-F44B21?style=flat&logo=lighthouse&logoColor=white)
![axe](https://img.shields.io/badge/axe-670CFF?style=flat&logo=deque&logoColor=white)

### Integration

![giscus](https://img.shields.io/badge/giscus-181717?style=flat&logo=github&logoColor=white)
![RSS](https://img.shields.io/badge/RSS-F26522?style=flat&logo=rss&logoColor=white)

<br />

## Development

로컬 개발 서버를 실행합니다.

```bash
npm ci
npm run dev
```

새 글 초안 만들기(URL은 경로로 정해집니다):

```bash
npm run new -- jpa/fetch-join "페치 조인은 왜 필요할까?"
```

초안(`draft: true`)과 UI 점검용 글(`ui-preview/`)은 `npm run dev`에서만 보입니다.

VS Code에서 Obsidian과 호환되는 Markdown 문법으로 작성할 수 있습니다. 워크스페이스 설정(`.vscode/settings.json`, `.prettierignore`, `.markdownlint.jsonc`)으로 저장 시 자동 포맷·확장 충돌을 차단하고, 전용 포맷터(`npm run format`)가 제목 번호와 frontmatter를 보존한 채 안전한 기호·간격만 정리합니다. [작성 규칙](docs/WRITING.md) · [Obsidian 호환 및 VS Code 환경 안내](docs/OBSIDIAN-COMPATIBILITY.md) · [에이전트 지침](AGENTS.md).

```bash
npm run format -- jpa/fetch-join   # 경로를 빼면 전체 글
```

프로덕션 빌드:

```bash
npm run build
```

기본 검증:

```bash
npm run content:check
npm run check
npm test
npm run links:check
npm run build
```
