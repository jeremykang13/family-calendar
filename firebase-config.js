// Firebase 웹 앱 설정. M0(Firebase 프로젝트 만들기) 후 아래 null을 설정 객체로 바꾼다.
// 이 값들은 공개되어도 되는 값이다. 데이터 보호는 firestore.rules와 가족 코드가 맡는다.
// null이면 이 기기에만 저장하는 체험 모드로 동작한다. 절차는 docs/firebase-setup.md 참고.
//
// 예)
// export const firebaseConfig = {
//   apiKey: '...',
//   authDomain: '....firebaseapp.com',
//   projectId: '...',
//   storageBucket: '....appspot.com',
//   messagingSenderId: '...',
//   appId: '...',
// };

export const firebaseConfig = {
  apiKey: 'AIzaSyDTe7E6H47yS16Vvn3N0N5cWn_ouNjUq-c',
  authDomain: 'family-calendar-234ce.firebaseapp.com',
  projectId: 'family-calendar-234ce',
  storageBucket: 'family-calendar-234ce.firebasestorage.app',
  messagingSenderId: '941809994697',
  appId: '1:941809994697:web:7a28d7683cbfc52250b618',
};
