# ⏰ 한국 시간 (KST) 처리 가이드

이 문서는 프로젝트에서 시간대(Timezone)를 어떻게 처리하는지 설명합니다.

---

## 🌍 왜 시간대가 중요한가?

### 문제 상황
```javascript
// ❌ 문제: 서버는 UTC 시간을 저장
created_at: 2025-01-15 06:30:00 (UTC)

// 사용자가 보는 시간
한국: 2025-01-15 15:30:00 (KST = UTC+9)
미국: 2025-01-15 01:30:00 (EST = UTC-5)

// 혼란 발생!
// - "오전 6시 30분에 주문?" (실제로는 오후 3시 30분)
// - 날짜가 다르게 보일 수도 있음
```

### 해결 방법
우리 프로젝트는 **이중 저장 방식**을 사용합니다:

1. **UTC 시간** (`created_at`, `updated_at`) - 정렬/필터링용
2. **KST 문자열** (`created_at_kst`, `updated_at_kst`) - 화면 표시용

---

## 📊 데이터 구조

### Firestore에 저장되는 필드

```typescript
{
  // 다른 주문 정보...

  // UTC 시간 (Firestore Timestamp)
  created_at: Timestamp(2025-01-15T06:30:00Z),
  updated_at: Timestamp(2025-01-15T06:30:00Z),

  // 한국 시간 (문자열)
  created_at_kst: "2025. 01. 15. 오후 3:30:00",
  updated_at_kst: "2025. 01. 15. 오후 3:30:00"
}
```

### 왜 이렇게 저장하나?

| 필드 | 타입 | 목적 | 이유 |
|------|------|------|------|
| `created_at` | Timestamp | 정렬, 필터링 | Firestore는 Timestamp로 정렬이 빠름 |
| `created_at_kst` | String | 화면 표시 | 시간대 변환 없이 바로 표시 가능 |

---

## 💻 구현 방법

### 1. 주문 생성 시 (create.tsx)

```typescript
// 한국 시간 생성
const now = new Date();
const kstDate = new Date(now.getTime() + (9 * 60 * 60 * 1000)); // UTC에 9시간 추가
const kstString = kstDate.toLocaleString('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const orderData = {
  // ... 다른 필드들
  created_at: serverTimestamp(),  // UTC 시간
  created_at_kst: kstString,      // "2025. 01. 15. 오후 3:30:00"
  updated_at: serverTimestamp(),
  updated_at_kst: kstString,
};
```

**핵심 코드 설명:**
```typescript
// 1. 현재 시간
const now = new Date();

// 2. UTC에 9시간 추가 (밀리초 단위)
const kstDate = new Date(now.getTime() + (9 * 60 * 60 * 1000));
//                                         9시간 * 60분 * 60초 * 1000ms

// 3. 한국 형식으로 문자열 변환
const kstString = kstDate.toLocaleString('ko-KR', {
  timeZone: 'Asia/Seoul',  // 한국 시간대 명시
});
```

---

### 2. 주문 목록 표시 (index.tsx)

```typescript
// Firestore에서 데이터를 읽을 때
const ordersData = snapshot.docs.map((doc) => {
  const data = doc.data();

  // 한국 시간 표시
  let createdAtStr = '방금 전';

  if (data.created_at_kst) {
    // ✅ 새 주문 - KST 문자열 바로 사용
    createdAtStr = data.created_at_kst;
  } else if (data.created_at) {
    // ✅ 기존 주문 - UTC를 KST로 변환
    const date = data.created_at.toDate();
    createdAtStr = date.toLocaleString('ko-KR', {
      timeZone: 'Asia/Seoul',
    });
  }

  return {
    id: doc.id,
    created_at: createdAtStr,  // "2025. 01. 15. 오후 3:30:00"
    // ... 다른 필드들
  };
});
```

**왜 if-else를 사용하나?**
- 이미 저장된 기존 주문은 `created_at_kst`가 없을 수 있음
- 하위 호환성을 위해 `created_at` Timestamp도 처리

---

### 3. 주문 상세 표시 ([id].tsx)

```typescript
// 시간 포맷팅 함수
const formatTimestamp = (timestamp: any, kstString?: string): string => {
  // 1순위: KST 문자열
  if (kstString) return kstString;

  // 2순위: Timestamp를 KST로 변환
  if (!timestamp) return '-';
  const date = timestamp.toDate();
  return date.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
  });
};

// 사용
<InfoRow
  label="생성 시간"
  value={formatTimestamp(order.created_at, order.created_at_kst)}
/>
```

---

### 4. 주문 상태 변경 시 ([id].tsx)

```typescript
const handleStatusChange = async (newStatus) => {
  // 한국 시간 생성
  const now = new Date();
  const kstDate = new Date(now.getTime() + (9 * 60 * 60 * 1000));
  const kstString = kstDate.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
  });

  // Firestore 업데이트
  await updateDoc(doc(db, 'orders', order.id), {
    status: newStatus,
    updated_at: serverTimestamp(),   // UTC
    updated_at_kst: kstString,       // KST
  });

  // 로컬 상태도 업데이트
  setOrder({
    ...order,
    status: newStatus,
    updated_at_kst: kstString,
  });
};
```

---

## 🔍 시간 변환 방법 비교

### 방법 1: UTC + 9시간 (우리가 사용)

```typescript
const now = new Date();
const kstDate = new Date(now.getTime() + (9 * 60 * 60 * 1000));
```

**장점:**
- 간단하고 빠름
- 외부 라이브러리 불필요

**단점:**
- 서머타임(DST) 고려 안됨 (한국은 DST 없음)

---

### 방법 2: toLocaleString (백업용)

```typescript
const date = timestamp.toDate();
const kstString = date.toLocaleString('ko-KR', {
  timeZone: 'Asia/Seoul',
});
```

**장점:**
- 브라우저가 자동으로 시간대 변환
- 서머타임 자동 처리

**단점:**
- 형식이 브라우저마다 다를 수 있음

---

### 방법 3: 외부 라이브러리 (미사용)

```typescript
// moment-timezone, date-fns-tz, dayjs 등
import moment from 'moment-timezone';
const kstTime = moment(utcTime).tz('Asia/Seoul');
```

**장점:**
- 가장 강력하고 유연함
- 복잡한 시간 계산 가능

**단점:**
- 번들 크기 증가
- 우리 프로젝트에는 과도함

---

## ⚠️ 주의사항

### 1. serverTimestamp() vs new Date()

```typescript
// ❌ 나쁜 방법
created_at: new Date()

// 이유:
// - 사용자 기기 시간이 틀릴 수 있음
// - "시간 여행" 공격 가능 (기기 시간 조작)

// ✅ 좋은 방법
created_at: serverTimestamp()

// 이유:
// - Firebase 서버 시간 (항상 정확)
// - 조작 불가능
```

### 2. 날짜 경계선 문제

```typescript
// UTC: 2025-01-15 23:30:00
// KST: 2025-01-16 08:30:00

// 날짜가 다름! 필터링할 때 주의
```

**해결책:**
- 정렬/필터링은 항상 `created_at` (UTC) 사용
- 화면 표시만 `created_at_kst` 사용

### 3. 기존 데이터 호환성

```typescript
// 기존 주문에는 created_at_kst가 없음
// 반드시 fallback 처리

if (data.created_at_kst) {
  // 새 데이터
  return data.created_at_kst;
} else if (data.created_at) {
  // 기존 데이터 - 변환 필요
  return convertToKST(data.created_at);
}
```

---

## 📅 시간 형식 예시

### 한국어 형식

```typescript
toLocaleString('ko-KR')
// 출력: "2025. 01. 15. 오후 3:30:00"
```

### 커스텀 형식

```typescript
toLocaleString('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',      // 2025
  month: '2-digit',     // 01
  day: '2-digit',       // 15
  hour: '2-digit',      // 15
  minute: '2-digit',    // 30
  second: '2-digit',    // 00
  hour12: false,        // 24시간 형식
})
// 출력: "2025. 01. 15. 15:30:00"
```

---

## 🎯 베스트 프랙티스

### ✅ DO (해야 할 것)

1. **저장**: UTC와 KST 둘 다 저장
```typescript
created_at: serverTimestamp(),
created_at_kst: kstString,
```

2. **정렬**: UTC 기준으로 정렬
```typescript
orderBy('created_at', 'desc')
```

3. **표시**: KST 문자열 우선 사용
```typescript
displayTime = data.created_at_kst || convertToKST(data.created_at)
```

4. **하위 호환성**: 기존 데이터 처리
```typescript
if (data.created_at_kst) { ... }
else if (data.created_at) { ... }
```

---

### ❌ DON'T (하지 말아야 할 것)

1. **클라이언트 시간 저장 금지**
```typescript
// ❌ 절대 금지
created_at: new Date()
```

2. **하드코딩된 시간대 금지**
```typescript
// ❌ 나쁜 방법
const kstTime = utcTime + (9 * 60 * 60 * 1000); // 9시간 하드코딩

// ✅ 좋은 방법
const kstTime = new Date(utcTime.getTime() + (9 * 60 * 60 * 1000));
// 또는
toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })
```

3. **문자열로만 저장 금지**
```typescript
// ❌ 나쁜 방법
created_at: "2025-01-15 15:30:00"  // 정렬 불가능

// ✅ 좋은 방법
created_at: serverTimestamp(),      // 정렬 가능
created_at_kst: "2025. 01. 15. 오후 3:30:00"  // 표시용
```

---

## 🔧 트러블슈팅

### 문제 1: 시간이 9시간 빠름

**원인**: KST 변환을 안 함

**해결**:
```typescript
// ❌ 문제
const time = data.created_at.toDate();
// UTC 시간이 그대로 표시됨

// ✅ 해결
const time = data.created_at_kst ||
             data.created_at.toDate().toLocaleString('ko-KR', {
               timeZone: 'Asia/Seoul'
             });
```

---

### 문제 2: 날짜가 하루 차이남

**원인**: UTC와 KST의 날짜 경계선 차이

**예시**:
```
UTC: 2025-01-15 23:30:00 (1월 15일)
KST: 2025-01-16 08:30:00 (1월 16일)
```

**해결**:
- 필터링/정렬은 UTC 기준
- 표시만 KST 사용

---

### 문제 3: 기존 주문 시간이 안 보임

**원인**: `created_at_kst` 필드가 없음

**해결**:
```typescript
// Fallback 처리
const time = data.created_at_kst ||
             convertToKST(data.created_at) ||
             '시간 정보 없음';
```

---

## 📚 참고 자료

- JavaScript Date: https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Date
- Intl.DateTimeFormat: https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat
- Firestore Timestamp: https://firebase.google.com/docs/reference/js/firestore_.timestamp

---

## 🌐 다국어 지원 (미래)

현재는 한국어만 지원하지만, 나중에 다국어를 지원한다면:

```typescript
// 사용자 언어/시간대 감지
const userLocale = navigator.language;  // 'ko-KR', 'en-US', etc.
const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

// 동적 시간 표시
const localTime = utcTime.toLocaleString(userLocale, {
  timeZone: userTimezone,
});
```

---

**요약:**
- ✅ UTC 시간 (serverTimestamp) - 정렬/필터링
- ✅ KST 문자열 - 화면 표시
- ✅ 하위 호환성 처리
- ✅ 명확한 시간대 표시 (UI에 "한국 시간 KST" 명시)
