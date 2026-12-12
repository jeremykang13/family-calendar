# Firebase 연결 방법 (M0)

> **상태: 연결 완료 (2026-12-12).** 프로젝트 `family-calendar-234ce`, Firestore `(default)` 서울(asia-northeast3), Standard 버전, Spark 요금제, 프로덕션 모드 + `firestore.rules` 게시, 웹 앱 `family-calendar-web` 등록, `firebase-config.js`에 설정값 반영. 아래는 같은 작업을 다시 하거나 다른 프로젝트로 옮길 때의 절차이다.

지금 앱은 **체험 모드**(이 기기 브라우저에만 저장)로 동작한다. 아내와 남편이 같은 링크로 함께 쓰려면 Firebase(Firestore)를 한 번 연결해야 한다. 무료 요금제(Spark)로 충분하다.

## 1. Firebase 프로젝트 만들기

1. https://console.firebase.google.com 에 Google 계정으로 로그인 → **프로젝트 추가** (이름 예: `family-calendar`, 애널리틱스는 꺼도 됨).
2. 왼쪽 메뉴 **빌드 → Firestore Database → 데이터베이스 만들기**
   - 위치: `asia-northeast3 (서울)` 권장
   - 모드: **프로덕션 모드**로 시작 (규칙은 아래 3번에서 바꾼다)

## 2. 웹 앱 등록과 설정값 복사

1. 프로젝트 개요 화면의 **`</>` (웹)** 아이콘 → 앱 닉네임 입력 → **앱 등록** (Hosting은 설정하지 않아도 됨).
2. 화면에 나오는 `firebaseConfig = { ... }` 값을 복사한다.
3. `firebase-config.js`의 `export const firebaseConfig = null;` 을 복사한 객체로 바꾼다. 이 값은 공개되어도 되는 값이다.

## 3. 보안 규칙 적용

Firestore Database → **규칙** 탭에 `firestore.rules` 파일 내용을 그대로 붙여넣고 **게시**한다. 가족 코드를 아는 사람만 `families/{가족코드}/` 아래 데이터를 읽고 쓸 수 있고, `families` 전체 목록은 조회할 수 없다.

## 4. 확인

1. 앱을 열면 상단의 "체험 모드" 안내가 사라진다.
2. 설정 → **링크 복사** 로 링크를 아내(또는 남편)에게 보낸다.
3. 두 기기에서 같은 링크를 열어, 한쪽 입력이 다른 쪽에 바로 보이는지 확인한다.
4. Firebase 콘솔 Firestore 데이터에 `families/{코드}/entries` 가 생겼는지 본다.

## 주의

- 링크를 아는 사람은 누구나 편집할 수 있다. 외부에 공유하지 않는다. 유출되면 설정의 **링크 재발급**을 쓴다.
- 체험 모드에서 쌓은 데이터는 자동으로 옮겨지지 않는다. 필요하면 체험 모드에서 설정 → **내보내기**로 파일을 받고, Firebase 연결 후 같은 링크에서 **불러오기** 한다.
- 연결 후 검증한 것: 쓰기·읽기, 재발급(복사 후 옛 데이터 삭제), 보안 규칙. 아직 안 한 것: 두 기기 간 동기화, 오프라인 재연결.
