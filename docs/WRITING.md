# 글 작성 가이드

새 글은 템플릿에서 시작하고, 형식은 포맷터에 맡깁니다.

```bash
npm run new -- jpa/fetch-join "페치 조인은 왜 필요할까?"   # 초안 만들기
npm run dev                                                # 미리보기
npm run format -- jpa/fetch-join                           # 형식 정리(경로 생략 시 전체)
npm run content:check                                      # 규칙 검사(CI와 같음)
```

## 작성 규칙

- 제목 번호, 목록 종류, YAML 키 순서와 코드 언어는 자동 강제하지 않습니다.
- `npm run format -- jpa/fetch-join`은 제목·표 주위 간격, 연속 빈 줄과 끝 줄바꿈을 정리합니다. 강조/목록 표기는 Markdown AST가 같고 들여쓰기 폭이 유지되는 경우에만 통일합니다. 안전하지 않은 변경은 건너뜁니다.
- YAML과 중첩 코드·HTML·인용문은 보존합니다. 의미 있는 Markdown 강제 줄바꿈도 보존합니다.
- 저장 시 자동 포맷과 자동 수정(`source.fixAll`, Prettier, markdownlint fix)은 사용하지 않습니다. 전용 확장의 `Ctrl+Alt+L`(현재 편집 버퍼) 또는 VS Code의 `Blog: format current post` 작업, CLI를 직접 실행하세요. 단축키 설치와 전체 매핑은 [Obsidian 호환 안내](OBSIDIAN-COMPATIBILITY.md#obsidian-단축키)를 참고하세요.
- CI는 글 형식과 메타데이터, 링크·이미지 품질을 검사합니다.
- 이미지는 게시글과 같은 폴더에 두고 VS Code 내장 붙여넣기(`Ctrl+V`)나 드래그 앤 드롭으로 첨부할 수 있습니다. 일반 Markdown 이미지는 `alt`를 반드시 입력하고, 크기·캡션이 필요하면 `![[파일.png|설명|350]]` 문법을 사용합니다.

## frontmatter

| 항목 | 필수 | 설명 |
|---|---|---|
| `title` | ✓ | 카테고리 접두사(`[JPA]` 등) 없이 씁니다. |
| `description` | ✓ | 글이 답하는 질문이나 범위를 한두 문장으로 씁니다. 목록과 검색, 공유 미리보기에 쓰입니다. 초안에서는 비워 둘 수 있습니다. |
| `date` | ✓ | 최초 작성일(`YYYY-MM-DD`). |
| `category` | ✓ | 주제. 같은 폴더의 글과 맞춥니다(`npm run new`가 자동으로 채움). |
| `tags` | ✓ | 일반 YAML 목록(2칸 또는 4칸 등 유효한 들여쓰기). 초안에서는 `[]`로 비워 둘 수 있습니다. |
| `draft` | | 발행 전까지 `true`. 발행할 때 줄을 지웁니다. |
| `summary` | | 본문 위 "이 글에서 다루는 것" 상자. 2~5줄 목록. |
| `series`, `chapter` | | `src/data/series.json`에 등록된 시리즈 id와 읽기 순서(1부터). 둘은 함께 씁니다. |
| `testedWith` | | 실제로 확인한 환경만(`Spring Boot: "3.5"` 형식). 본문 위 검증 환경 카드로 보입니다. |
| `lastVerified` | | 내용과 링크를 다시 검증한 날. |
| `updated` | | 내용을 실제로 고친 날. |
| `cover` | | 목록 썸네일. 없으면 본문의 첫 이미지를 씁니다. |
| `slug` | | 파일 경로와 다른 URL이 꼭 필요할 때만. |
| `aliases` | | 예전 공개 URL(`/blog/.../`)이 있을 때만. |
| `commentKey` | | 기존 댓글을 이어야 하는 특별한 경우에만. |

URL과 댓글 식별자는 파일 경로로 정해집니다(`jpa/persistence-context.md` → `/blog/jpa/persistence-context/`). 발행한 뒤에는 파일을 옮기거나 이름을 바꾸지 않습니다.

## 본문 구성

- 기술적 설명은 확인된 코드, 테스트, 설정, 로그, 공식 자료를 근거로 작성합니다.
- 제목 번호와 `정리`, `참고 자료` 장은 선택입니다. 작은 단계에는 `######`도 사용할 수 있습니다.
- 출처는 필요할 때 명확하게 표시하고 후속 글 예고는 피합니다.
- 언어 없는 코드 펜스도 허용합니다. 기존 파일명, 강조 줄, 코드 탭용 메타 문법은 유지합니다.

## 편의 문법

| 문법 | 결과 |
|---|---|
| `[[글 제목]]`, `[[jpa/persistence-context\|표시 이름]]`, `[[글 제목#소제목]]` | 다른 글로 가는 링크. 연결할 수 없으면 `npm run build`가 실패합니다. 초안은 경고만 표시합니다. |
| `[글](/blog/jpa/persistence-context/#소제목)`, `[소제목](#소제목)` | 주소로 거는 링크. 없는 글, 초안인 글, 없는 소제목으로 가면 `npm run content:check`가 실패합니다. 위키링크의 소제목도 확인합니다. |
| `![[파일.png]]`, `![[파일.png\|350]]`, `![[파일.png\|설명\|350]]` | 이미지, 크기, 선택 캡션. 같은 폴더 또는 고유 경로/파일 이름을 사용합니다. |
| `본문[^1]` + `[^1]: 설명` | 각주. 본문에서 마우스를 올리면 내용이 보입니다. |
| `> [!NOTE]`, `> [!TIP]`, `> [!WARNING]` | 콜아웃 상자. |
| 인접 코드 블록에 같은 `tabGroup="setup"`, 다른 `tabTitle="Java"` | 코드 탭. 변경 전후는 `diffState="before"`/`"after"`. |

이미지 대체 텍스트(또는 title)에 붙이는 옵션:

- `{light-bg}`: 투명 배경 도식을 다크 모드에서 밝은 바탕 위에 표시.
- `{full-width}`: 넓은 도식을 본문보다 넓게 표시.
- `{dark-src=경로}`: 다크 모드 전용 원본.
- `{no-dark-filter}`: 원본 색 유지.
- `{no-lightbox}`: 확대 보기 제외.

Image Grid, 카드 링크, Mermaid와 전체 플러그인별 호환 범위는 [Obsidian 호환 안내](OBSIDIAN-COMPATIBILITY.md)를 확인하세요.
