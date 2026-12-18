# Obsidian 호환 작성 환경 — 1차

VS Code에서 작성하고 Astro에서 최종 미리보기한다. 기존 발행 규칙은 아직 변경하지 않는다.

## 확인된 Linter 설정

원본: guseoh/cs `.obsidian/plugins/obsidian-linter/data.json`.

- 제목은 줄 시작에 배치하고 앞뒤 빈 줄을 둔다.
- 강조 및 비순서 목록 기호는 문서 내 일관성을 유지한다.
- 순서 목록은 오름차순 숫자와 마침표를 사용한다.
- 표 앞뒤 빈 줄, 목록 기호 뒤 공백, 연속 빈 줄 정리, 파일 끝 줄바꿈, 후행 공백 정리가 활성화되어 있다.
- YAML 키 정렬, 제목 계층 강제, 코드 언어 자동 삽입, 표 열 정렬, 탭 변환은 비활성화되어 있다.
- 저장 시 자동 lint는 비활성화되어 있으므로 VS Code Markdown 자동 포맷도 우선 비활성화한다.

## 사용법

권장 확장을 검토하여 설치하고 Markdown에서 `java`, `callout`, `more`, `mermaid`, `wikiimg` 스니펫을 사용한다. `Blog: preview` 작업으로 실제 Astro 화면을 확인한다. 기본 Markdown 미리보기 CSS는 근사치이며 확장 문법 지원을 보장하지 않는다.

## 미완료

`more` 및 Mermaid 스니펫은 입력 보조이며 실제 Astro 렌더링 호환성은 아직 검증되지 않았다. 기존 포맷터 및 CI와 Linter의 충돌 해소, 실제 플러그인 문법 분석, 본문 CSS 및 Shiki 이식, 회귀 테스트가 후속 작업이다. 기존 게시글과 배포 설정은 변경하지 않는다.

