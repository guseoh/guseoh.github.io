# Repository Agent Guidelines

이 저장소는 Astro 기반 개인 기술 블로그(`https://guseoh.github.io/`)이며, Obsidian Vault(`guseoh/cs`)와 호환되는 Markdown 작성 규칙을 사용한다.

## 게시글 작성 및 수정 원칙

1. **원문 보존 우선**: 기존 게시글을 불필요하게 일괄 수정하지 않는다. 작성자가 선택한 제목 번호 유무, YAML frontmatter 키 순서, 목록 기호, 언어 없는 코드 펜스, `######` 소단계 제목, 의미 있는 두 칸 강제 줄바꿈(`  `)을 임의로 변경하지 않는다.
2. **강제 섹션 금지**: `정리`, `참고 자료` 섹션이나 제목 번호를 강제로 추가하지 않는다.
3. **단일 포맷터 원칙**: Markdown 포맷팅은 `npm run format -- <경로>`(`scripts/format-posts.mjs`)만 사용한다. Prettier나 markdownlint 자동 수정(`source.fixAll`)으로 Markdown을 재포맷하지 않는다.
4. **이미지 규칙**:
   - 이미지는 게시글과 같은 디렉터리(`src/content/blog/<카테고리>/`)에 둔다.
   - 일반 Markdown 이미지 문법을 사용할 때는 비어 있지 않은 `alt`가 필수다(`npm run content:check` 검사 대상).
   - Obsidian 위키 이미지(`![[file.png]]`, `![[file.png|설명|350]]`)와 `image-grid` 문법을 지원한다.
5. **URL·댓글 계약 보존**: 이미 발행된 글의 파일 경로와 `slug`를 임의로 변경하지 않는다.
6. **근거 기반 기술 서술**: 코드, 테스트, 설정, 로그, 공식 문서를 근거로 작성하며 후속 글 예고 문구와 비공식 위키 출처(`wikipedia.org`, `namu.wiki`, `wikidocs.net`)를 피한다.

## VS Code 워크스페이스 설정 원칙

- `.vscode/settings.json`은 `[markdown]`에 대해 자동 포맷/자동 수정을 차단하고(`editor.defaultFormatter: null`, `editor.formatOnSave/Paste/Type: false`, `source.fixAll: "never"`), 사용자 전역 설정을 건드리지 않는다.
- 로컬 확장 `tools/vscode-obsidian-shortcuts`의 단축키는 블로그 Markdown에서만 활성화한다. 사용자 전역 keybindings.json을 변경하지 않는다. Vault 단축키 변경 시 확장 매핑과 테스트·문서를 함께 갱신한다.
- `.prettierignore`로 `**/*.md`를 Prettier 대상에서 제외하고, JS/TS/Astro/CSS/JSON 포맷팅은 유지한다.
- `.markdownlint.jsonc`는 진단 전용이며 Obsidian Linter(`guseoh/cs/.obsidian/plugins/obsidian-linter/data.json`)와 충돌하는 규칙만 조정한다.

## 필수 검증 명령

변경 범위에 맞춰 아래 명령을 실행하고 통과를 확인한다.

```bash
npm run content:check
npm run check
npm run scripts:check
npm test
npm run build
npm run test:obsidian-browser
npm run test:e2e
```

상세 규칙은 [docs/WRITING.md](docs/WRITING.md)와 [docs/OBSIDIAN-COMPATIBILITY.md](docs/OBSIDIAN-COMPATIBILITY.md)를 참고한다.
