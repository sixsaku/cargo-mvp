# 🔥 Firebase 설정 가이드

이 문서는 프로젝트에 Firebase를 연동하는 방법을 단계별로 설명합니다.

---

## 📋 1단계: Firebase 프로젝트 생성

### 1.1 Firebase Console 접속
- 웹사이트: https://console.firebase.google.com
- Google 계정으로 로그인

### 1.2 프로젝트 생성
1. **"프로젝트 추가"** 클릭
2. 프로젝트 이름 입력: `cargo-mvp` (원하는 이름)
3. Google Analytics: "지금은 사용 안함" 선택
4. **"프로젝트 만들기"** 클릭 (약 30초 소요)
5. **"계속"** 클릭

---

## 📱 2단계: 웹 앱 등록

### 2.1 앱 추가
1. 프로젝트 대시보드에서 **웹 아이콘(</> 모양)** 클릭
2. 앱 닉네임: `cargo-admin-web`
3. Firebase 호스팅: 체크하지 않음
4. **"앱 등록"** 클릭

### 2.2 Firebase Config 복사 ⭐ 중요!
다음과 같은 코드가 나타납니다. **반드시 복사해서 보관하세요!**

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "cargo-mvp.firebaseapp.com",
  projectId: "cargo-mvp",
  storageBucket: "cargo-mvp.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abc..."
};
```

5. **"콘솔로 이동"** 클릭

---

## 🔐 3단계: Authentication 활성화

### 3.1 Auth 설정
1. 왼쪽 메뉴: **"Build" → "Authentication"** 클릭
2. **"시작하기"** 클릭

### 3.2 이메일/비밀번호 로그인 활성화
1. **"Sign-in method"** 탭 클릭
2. **"이메일/비밀번호"** 클릭
3. **"사용 설정"** 토글 ON
4. **"저장"** 클릭

### 3.3 테스트 계정 생성
1. **"Users"** 탭 클릭
2. **"사용자 추가"** 클릭
3. 이메일: `admin@cargo.com`
4. 비밀번호: `admin123`
5. **"사용자 추가"** 클릭

---

## 💾 4단계: Firestore Database 활성화

### 4.1 Firestore 생성
1. 왼쪽 메뉴: **"Build" → "Firestore Database"** 클릭
2. **"데이터베이스 만들기"** 클릭

### 4.2 보안 규칙 선택
```
⚠️ 개발 초기이므로 "테스트 모드"를 선택합니다.
나중에 프로덕션 배포 시 규칙을 강화해야 합니다!
```

- **"테스트 모드에서 시작"** 선택
- **"다음"** 클릭

### 4.3 위치 선택
- **asia-northeast3 (서울)** 선택
- **"사용 설정"** 클릭 (약 1분 소요)

---

## 📷 5단계: Storage 활성화 (사진 업로드용)

### 5.1 Storage 설정
1. 왼쪽 메뉴: **"Build" → "Storage"** 클릭
2. **"시작하기"** 클릭
3. **"테스트 모드에서 시작"** 선택
4. **"다음"** 클릭
5. 위치: **asia-northeast3 (서울)**
6. **"완료"** 클릭

---

## ⚙️ 6단계: 프로젝트에 Firebase Config 적용

### 6.1 파일 수정: `admin-web/src/lib/firebase.ts`

**위치:** `admin-web/src/lib/firebase.ts`

**수정 전:**
```typescript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

**수정 후 (2단계에서 복사한 실제 값 입력):**
```typescript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX",  // 실제 값으로 교체
  authDomain: "cargo-mvp.firebaseapp.com",       // 실제 값으로 교체
  projectId: "cargo-mvp",                         // 실제 값으로 교체
  storageBucket: "cargo-mvp.appspot.com",        // 실제 값으로 교체
  messagingSenderId: "123456789012",             // 실제 값으로 교체
  appId: "1:123456789012:web:abcdefghijklmnop"  // 실제 값으로 교체
};
```

### 6.2 저장 후 개발 서버 재시작

```bash
# 터미널에서 Ctrl + C로 서버 종료 후
cd admin-web
npm run dev
```

---

## ✅ 7단계: 테스트

### 7.1 로그인 테스트
1. 브라우저에서 http://localhost:3000 접속
2. 자동으로 로그인 페이지로 이동
3. 로그인:
   - 이메일: `admin@cargo.com`
   - 비밀번호: `admin123`
4. **로그인 성공** → 대시보드로 이동

### 7.2 주문 생성 테스트
1. 대시보드에서 **"새 주문 만들기"** 클릭
2. 1단계: 위치 정보 입력
   ```
   픽업 주소: 서울시 강남구 테헤란로 123
   픽업 담당자: 김철수
   픽업 연락처: 010-1234-5678

   배송 주소: 경기도 성남시 분당구 판교역로 235
   배송 담당자: 박영희
   배송 연락처: 010-9876-5432
   ```
3. **"다음 단계"** 클릭
4. 2단계: 화물 및 가격 입력
   ```
   화물 설명: 건축 자재 (시멘트 50포대)
   무게: 1500kg
   부피: 2.5m³
   차량: 2.5톤
   기본 운임: 60000원
   ```
5. **"주문 생성"** 클릭
6. ✅ 주문 ID가 포함된 성공 메시지 확인

### 7.3 Firestore 확인
1. Firebase Console로 이동
2. **"Firestore Database"** 클릭
3. **"orders"** 컬렉션 확인
4. 방금 만든 주문 데이터 표시 확인 ✅

### 7.4 주문 목록 테스트
1. 웹 앱에서 **"주문 목록 보기"** 클릭
2. 방금 만든 주문이 테이블에 표시됨 ✅
3. **실시간 업데이트 테스트:**
   - Firebase Console에서 주문의 `status` 필드를 `assigned`로 변경
   - 웹 앱의 주문 목록이 **자동으로** 업데이트됨! 🎉

---

## 🎉 완료!

모든 단계가 성공했다면 Firebase 연동이 완료되었습니다!

### 작동하는 기능:
- ✅ 이메일/비밀번호 로그인 (Firebase Auth)
- ✅ 주문 생성 (Firestore에 저장)
- ✅ 주문 목록 실시간 조회 (Firestore 실시간 리스너)
- ✅ 자동 화면 업데이트

---

## 🔍 문제 해결

### 문제: "Firebase Config is not defined" 에러
**해결:** `firebase.ts` 파일의 config 값을 실제 값으로 교체했는지 확인

### 문제: "Missing or insufficient permissions" 에러
**해결:** Firestore를 "테스트 모드"로 시작했는지 확인

### 문제: 로그인 실패
**해결:**
1. Firebase Console > Authentication > Users에서 계정이 생성되었는지 확인
2. 이메일/비밀번호 로그인이 활성화되었는지 확인

### 문제: 주문이 목록에 표시 안됨
**해결:**
1. 브라우저 콘솔(F12)에서 에러 확인
2. Firestore에 실제로 데이터가 저장되었는지 확인
3. 개발 서버 재시작

---

## 📚 다음 단계

Firebase 연동이 완료되었으니 이제:

1. **Driver App 개발** - React Native로 기사 앱 만들기
2. **Cloud Functions** - 서버 로직 추가 (알림, 자동화 등)
3. **보안 규칙 강화** - 프로덕션 배포 준비
4. **실시간 위치 추적** - Google Maps API 연동

---

## 🔗 참고 자료

- Firebase 공식 문서: https://firebase.google.com/docs
- Firestore 가이드: https://firebase.google.com/docs/firestore
- Firebase Auth 가이드: https://firebase.google.com/docs/auth

---

**문의:** 문제가 발생하면 브라우저 콘솔(F12)과 터미널의 에러 메시지를 확인하세요!
