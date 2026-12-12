# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 명령

빌드·린트 없음(순수 ES 모듈). 테스트는 Node 내장 러너만 쓴다.

```bash
npm test                              # 순수 로직 테스트 전체 (node --test tests/)
node --test tests/recurrence.test.js  # 파일 하나
node --test --test-name-pattern="skipDate" tests/   # 테스트 이름으로 하나
python -m http.server 8765            # 이 폴더에서 실행 → http://127.0.0.1:8765/index.html
```

`file://`로 열면 ES 모듈이 막히므로 정적 서버가 필요하다. `package.json`은 `"type":"module"`과 test 스크립트만을 위한 것이다.

## 문서

| 파일 | 역할 |
|---|---|
| `업무지시서.md` | **기준 문서.** 범위·화면·데이터 구조·결정 이유. 충돌하면 이 문서가 우선 |
| `work_order.md`, `reference_research.md` | 다른 에이전트가 쓴 디자인 지시서·레퍼런스 조사 (`업무지시서.md`에 통합됨) |
| `docs/superpowers/plans/` | 구현 계획 |
| `docs/firebase-setup.md` | Firebase 연결 절차(M0) |

## 구조 (여러 파일을 읽어야 보이는 큰 그림)

- **저장소 어댑터가 핵심 경계다.** `js/store/index.js`가 `firebase-config.js`를 보고 고른다: `null`이면 `local.js`(localStorage + 탭 간 BroadcastChannel, "체험 모드"), 값이 있으면 `firestore.js`(CDN SDK를 동적 import). 둘은 같은 인터페이스(`subscribe/save/remove/exportAll/importAll/migrateTo/onSaveState`)를 구현하고, 컬렉션 이름과 백업 형식 검증은 `dump.js`가 공유한다. 화면 코드는 어댑터를 모른다.
- **링크 기반 공동 편집, 로그인 없음.** 주소 `#<가족코드>`(24자 랜덤)가 곧 접근 권한이다. 데이터는 `families/{코드}/{컬렉션}/{id}`. `firestore.rules`가 하위만 허용하고 `families` 목록 조회는 막는다. **가족 코드는 저장소·로그·문서·백업 파일에 넣지 않는다**(테스트가 백업 파일에 코드가 없는지 확인). 링크 유출 대비는 설정의 "링크 재발급"(`migrateTo`: 새 코드에 다 쓴 뒤에만 옛 데이터 삭제).
- **`js/lib/`는 DOM과 무관한 순수 함수이고 테스트가 있다.** 날짜(월요일 시작, ISO 주 키 `2026-W50`), 반복 펼치기, 달성률·영양소 집계, 활동 문구, 회고 가시성, 입력 검증. 로직을 바꾸면 여기에 테스트를 먼저 쓴다. UI(`js/ui/`)는 브라우저에서 직접 확인한다.
- **데이터 모델.** 5영역 중 구매를 뺀 4개(`home/private/meal/outing`)는 `entries`에 `type`으로 구분하고, 구매는 날짜가 없어도 되는 별도 `shopping` 컬렉션이다. `buildItems()`가 둘을 화면용 Item으로 합친다. 반복 일정(`repeat.weekdays/until`)은 규칙만 저장하고 펼치며, **완료는 날짜별 `doneDates[]`, 하루 삭제는 `skipDates[]`** 로 기록한다. 회고는 사람마다 한 문서 `{키}_{wife|husband}`이고, "상대 글 숨김"은 화면상의 배려일 뿐 보안이 아니다.
- **`js/app.js`가 상태·구독·렌더를 소유한다.** 화면은 `render(ctx)` 함수(`ctx.save/remove/go/openSheet/rerender`)이고, 모든 저장은 `ctx.save`를 거쳐 작성자·수정시각을 찍고 필요하면 `activity` 기록을 남긴다("최근 변경"은 이 기록에서 상대 것만 골라 보여준다). 데이터 변경에 의한 재렌더는 **입력 칸에 포커스가 있으면 건너뛴다**(회고 입력이 원격 갱신에 지워지지 않게). 사용자 조작(`rerender(true)`)은 항상 다시 그린다.
- 디자인 값은 `css/tokens.css` 한 곳에 모은다. 영역 색은 막대·점에만 쓰고 글자는 항상 `--text`(대비 4.5:1)이며, 색은 항상 아이콘과 함께 쓴다.

## 작업 규칙

- UI 문구는 모두 한국어, 모바일 우선(360px, 본문 16px 이상, 터치 대상 44px 이상). 사용자 입력은 `textContent`/텍스트 노드로만 넣는다(`innerHTML` 금지).
- **Firebase 연결됨**(`firebase-config.js`, 프로젝트 `family-calendar-234ce`, Firestore 서울 리전, Spark 요금제). 쓰기·읽기·재발급(`migrateTo`)과 보안 규칙(코드를 알면 허용, `families` 목록·짧은 코드·다른 경로는 거부)을 실제로 확인했다. 아직 확인 안 한 것: 서로 다른 두 기기 간 동기화, 오프라인에서 쓴 뒤 재연결, `importAll`의 클라우드 동작. 로컬 개발 중에도 이 설정이면 실제 Firestore에 쓰므로 시험 데이터는 직접 지운다. 체험 모드(localStorage)로 돌리려면 `firebaseConfig`를 `null`로 바꾼다.
- 이 폴더는 아직 git 저장소가 아니다. 배포 시 독립 저장소로 만든다(무료 Pages는 공개 저장소만 지원하므로 데이터·코드·개인정보를 저장소에 넣지 않는다).
- 범위 밖: 로그인, 알림, 수유·수면 기록, 사진 업로드, 여러 가족·여러 아이. 2단계 후보(식단→구매 연결, 야외 위시리스트 전용 화면, 주간 요약, 다크 모드, 알림)는 요청 전에 만들지 않는다.
