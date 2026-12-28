# Stage 1 — 기존 발행·보안·테스트 검토 결과

- 기준일: 2026-12-28 (KST)
- 상태: **검토 완료, 정상화 미완료**. 운영에 영향을 주는 병합·게시글 공개·PR 종료는 하지 않았다.
- 선행: [단계별 개선 실행 계획](blog-improvement-roadmap.md)
- 검토한 Blog main: `b2b946acf265502334f6848cbce75c96339aa512`
- 검토한 Studio main: `b86ef3572aabd071cc2478d13eb074ac86484c75`

## 1. PR 및 검증 결과

| 대상 | 확인 결과 | 후속 조치 |
|---|---|---|
| [Blog #147](https://github.com/guseoh/guseoh.github.io/pull/147) | open. PR의 변경된 lockfile과 현 main의 blob SHA가 동일(`118df233563bc55cdc8b5d15d020feb258249409`). main에 `svgo.css-select: ^7.0.0` override도 존재. | 중복 PR로 닫는 것을 권고. 별도 병합 불필요. |
| [Blog #154](https://github.com/guseoh/guseoh.github.io/pull/154) | main에 병합됨. 최신 [배포 workflow](https://github.com/guseoh/guseoh.github.io/actions/runs/52273645022)의 감사·콘텐츠 검사·타입 검사·단위·E2E 61개·접근성·Lighthouse·빌드·배포 후 smoke 성공. | 동일 수정 재구현 불필요. |
| [Blog #152](https://github.com/guseoh/guseoh.github.io/pull/152) | open. test2.md의 [Validate 실패](https://github.com/guseoh/guseoh.github.io/actions/runs/52245612932) 원인은 고정 글 수 6개 기대 vs 7개 실제. 보안·콘텐츠 검사는 성공. | 테스트 글을 공개하지 않도록 사용자 승인 후 종료 권고. |
| [Studio #11](https://github.com/guseoh/developer-publishing-studio/pull/11) | main에 병합됨. [최신 main CI](https://github.com/guseoh/developer-publishing-studio/actions/runs/52273656344)는 6개 job 중 5개 성공, Windows 단위 1개 실패. | 아래의 테스트 보완과 최신 CI 재검증 필요. |
| Studio와 Blog 계약 | 최신 Studio CI Ubuntu contract job이 실제 최신 Blog SHA `b2b946a`를 체크아웃하여 9개 테스트 통과. Windows contract job도 성공. | 구조적 연동 증거이며 실제 글 발행 성공의 증거는 아님. |

### 보안 검사

2026-12-28 Blog main의 [validate 로그](https://github.com/guseoh/guseoh.github.io/actions/runs/52273645022/job/161656481384)에 나온 production audit은 moderate 5, high 0, critical 0이다. 전체 의존성 감사의 high 16, critical 0은 개발 도구 관련 기존 경고로 남아 있다. 감사 통과가 전체 무취약 상태라는 의미는 아니다. 이 개발 도구 개선은 별도 변경·회귀 검증을 거쳐야 한다.

### 홈 글 수 테스트

#154가 `tests/e2e/navigation.spec.ts`의 6편/2편 고정 기대를 화면상의 `data-count`, `data-limit`, 실제 보이는 글 수로 바꾼 것을 확인했다. 기존 글 추가로 인한 실패를 해소하는 타당한 변경이다. PR 작성자가 공개 글 두 편(JPA 포함)을 추가한 임시 사본에서 E2E 61개 통과를 보고했으며 최신 main의 CI 61개 통과도 독립 확인했다. 단, 화면의 메타데이터 자체가 잘못된 경우에는 잡지 못하므로 공개 글 메타데이터를 독립 근거로 검증하는 회귀 시나리오가 있으면 좋다. 현 단계에서는 UI 재구현보다 실제 글 발행의 E2E 증거를 우선한다.

## 2. Studio #11의 코드 검토

- `PostStore`: 마지막 Studio 저장 내용(bytes/hash)을 메모리에 보존하고 외부 변경 및 정상 종료 시 스냅샷을 강제 저장하는 변경. 기존 2분 간격에 따른 직전 저장 유실을 개선. 강제 종료 및 스냅샷 기록 자체의 실패는 별도 실사용 검증 사항이다.
- `DocumentSession`: 외부 변경을 사용자에게 알리고, Studio 자체의 서로 겹치지 않는 변경을 합치며 겹치면 충돌 상태에서 사용자 결정을 요구. 단일 연속 변경 영역 중심 병합이며 복잡한 충돌 해석은 자동으로 가정하지 않는다.
- `Publisher`: 초안 표시 해제를 push 이후에서 merge 이후 tidy 단계로 이동. 실패 시 초안 유지. 실패 기록 정리 시 원격 PR HEAD를 Studio push SHA와 비교하여 외부 커밋을 감지하고 PR을 닫을지 판단. 브랜치 삭제는 예상 SHA 조건을 사용한다. 조회 이후 PR 종료 사이 경쟁 조건 및 중단·재시작은 추가 검증 대상이다.
- GitHub 검사 실패 원인으로 job 단계 이름을 추가 표시. 단위 테스트에 외부 변경 보존, 정상 종료, 자체 변경 병합/충돌, 실패한 초안 유지, PR 취소, 다른 커밋 감지 등이 추가되었다.

PR의 변경과 관련 test를 직접 확인했다. 새로 발생한 Windows 실패는 아래에 정리한다.

## 3. Windows 단위 테스트 실패 및 최소 수정안

### 관찰된 사실

[실패한 job](https://github.com/guseoh/developer-publishing-studio/actions/runs/52273656344/job/161656516436)은 `tests/unit/live-marks.test.ts`의 "쓰지 않는 줄의 기호를 숨긴다"에서 Markdown 목록 기호 두 개의 렌더링을 기대했으나 원문 표시를 반환했다. 전체 134개 중 132개 통과, 1개 실패, 1개 skip이다. 이 테스트와 제품 모듈 `src/web/live-marks.ts`는 #11에서 수정된 파일이 아니다.

실제 Windows 로컬의 같은 main SHA 및 Node 22.24.0에서 확인했다. 대상 테스트 파일 및 관련 제품 소스/의존성 파일에 HEAD 대비 변경은 확인되지 않았다.

1. 원래 독립 테스트 3개를 실행하면 모두 통과했다. 원래 CI 실패의 정확한 시간 조건을 재현한 것은 아니다.
2. 설치된 CodeMirror의 `ensureSyntaxTree()`는 parser context를 진행하고 tree를 반환하지만 기존 immutable EditorState의 `syntaxTree(state)`가 갱신되었다는 의미는 아님을 소스로 확인했다.
3. 긴 문서를 이용한 별도 로컬 실험: 전체 48,000자, 기존 상태 트리 3,002자, ensure 결과 48,000자, 이후 기존 상태 트리 여전히 3,002자. 빈 transaction 적용 후 새 상태 트리 48,000자.
4. 긴 목록 1,200묶음(2,400개 bullet) 회귀 시나리오를 원래 테스트 helper에 추가해 실행했을 때 **57개만 표시되어 실패**. 후보 수정 후에는 2,400개 모두 표시되어 관련 4개 테스트 전부 통과했다.

따라서 불완전한 트리의 테스트 사용이 실제로 재현 가능한 결함임은 확인했다. 이 결함이 짧은 목록의 CI 실패를 설명하는 유력 원인이지만, 동일 runner에서 재실행하거나 수정 CI를 검증하기 전에는 단정하지 않는다.

### 후보 변경 (테스트 파일만, 제품 동작 및 timeout 정책 변경 없음)

`tests/unit/live-marks.test.ts`의 import에서 `syntaxTree` 추가, helper의 state를 let으로 선언하고 아래처럼 파싱 완료 및 상태 반영을 명시한다.

```ts
import { ensureSyntaxTree, syntaxTree } from "@codemirror/language";

// visible() 내부
let state = EditorState.create({ doc, extensions: baseExtensions, selection: { anchor: cursor ?? 0 } });
const tree = ensureSyntaxTree(state, doc.length, 5000);
assert.ok(tree, "문서 전체를 파싱하지 못했습니다.");
state = state.update({}).state;
assert.equal(syntaxTree(state).length, doc.length);
```

아래 회귀 테스트를 추가한다.

```ts
test("긴 문서도 파싱이 끝난 상태로 목록 기호를 검증한다", () => {
  const item = "- 가\n  * 나\n1. 다\n\n";
  assert.equal(visible(item.repeat(1200)).match(/•/g)?.length, 2400);
});
```

로컬 원본 checkout을 수정하지 않고 입력 스트림으로 위 후보를 실행해 4개 통과를 확인했다. Studio GitHub 연결의 Actions job 재실행 및 별도 브랜치 생성은 403(Resource not accessible by integration)으로 각각 거부되었다. 따라서 Studio에는 아직 변경 코드/PR을 등록하지 않았고 최신 main CI도 실패 상태이다.

## 4. Stage 1 종료 조건 및 Stage 2 준비

| 조건 | 상태 |
|---|---|
| Blog 최신 main의 production high/critical 0 및 CI/배포 검증 | 완료 |
| #154 필수 수정 확인 | 완료 |
| #11 발행/복구 코드의 병합 확인 및 두 저장소 contract 확인 | 완료 |
| Studio Windows CI 정상화 | 미완료 — 수정 등록, CI/타입 검사 및 전체 검증 필요 |
| #147 중복 PR 및 #152 테스트 게시글 PR 처리 | 권고만 기록, 사용자 결정 대기 |
| 실제 글 2편의 발행 검증 | Stage 2, 승인된 글로만 시행 |

Stage 2로 정상 진입하기 전에 Studio 최신 CI를 녹색으로 복구한다. #152를 병합해 검증하는 대신 사용자가 승인한 실제 기술 글 두 편을 사용한다. 이 기록은 계획 문서의 과거 조회 상태를 보존하면서 최신 상태를 보충한다.
