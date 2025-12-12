# 📚 Firestore CRUD 완전 정복

이 문서는 admin-web 개발을 통해 배운 Firestore CRUD 작업을 정리합니다.

---

## 🎯 CRUD란?

**CRUD**는 데이터베이스의 4가지 기본 작업입니다:

| 작업 | 의미 | 예시 |
|------|------|------|
| **C**reate | 생성 | 새 주문 만들기 |
| **R**ead | 읽기 | 주문 목록 조회, 주문 상세 보기 |
| **U**pdate | 수정 | 주문 상태 변경 |
| **D**elete | 삭제 | 주문 삭제 |

---

## 📦 1. CREATE - 데이터 생성 (addDoc)

### 사용 위치
- 파일: `admin-web/src/pages/orders/create.tsx`
- 함수: `handleSubmit()`

### 코드 예시
```typescript
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const handleSubmit = async () => {
  // 저장할 데이터 준비
  const orderData = {
    pickup: {
      address: '서울시 강남구 테헤란로 123',
      contact_name: '김철수',
      contact_phone: '010-1234-5678',
    },
    delivery: {
      address: '경기도 성남시 분당구 판교역로 235',
      contact_name: '박영희',
      contact_phone: '010-9876-5432',
    },
    cargo: {
      description: '건축 자재',
      weight: 1500,
      volume: 2.5,
      vehicle_type: '2.5톤',
    },
    pricing: {
      base_amount: 60000,
      platform_fee_rate: 15,
      platform_fee: 9000,
      driver_earnings: 51000,
    },
    status: 'posted',
    created_at: serverTimestamp(),  // 서버 시간
  };

  // Firestore에 저장
  const docRef = await addDoc(collection(db, 'orders'), orderData);

  console.log('저장 완료! 문서 ID:', docRef.id);
};
```

### 핵심 개념
- `collection(db, 'orders')` - 'orders' 컬렉션에 접근
- `addDoc()` - 새 문서 추가 (ID는 자동 생성)
- `serverTimestamp()` - 서버 시간 기록 (중요!)
- `docRef.id` - 생성된 문서의 ID 확인

### 왜 serverTimestamp()를 사용하나?
```typescript
// ❌ 나쁜 방법 - 클라이언트 시간
created_at: new Date()  // 사용자 기기 시간 (부정확할 수 있음)

// ✅ 좋은 방법 - 서버 시간
created_at: serverTimestamp()  // Firebase 서버 시간 (항상 정확)
```

---

## 📖 2. READ - 데이터 읽기

### 2-1. 실시간 목록 조회 (onSnapshot)

#### 사용 위치
- 파일: `admin-web/src/pages/orders/index.tsx`
- 함수: `useEffect()`

#### 코드 예시
```typescript
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';

useEffect(() => {
  // 쿼리 생성: created_at 기준 내림차순 정렬
  const q = query(
    collection(db, 'orders'),
    orderBy('created_at', 'desc')  // 최신 주문이 위로
  );

  // 실시간 리스너 설정
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const ordersData = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    setOrders(ordersData);  // 상태 업데이트
  });

  // 컴포넌트 언마운트 시 리스너 해제
  return () => unsubscribe();
}, []);
```

#### 핵심 개념
- `onSnapshot()` - 실시간 리스너 (데이터 변경 시 자동 호출)
- `query()` - 데이터 필터링/정렬
- `orderBy()` - 정렬 기준 설정
- `unsubscribe()` - 리스너 해제 (메모리 누수 방지)

#### 실시간 업데이트 동작 방식
```
1. 페이지 로드 → onSnapshot 실행 → 현재 데이터 받음
2. Firestore에서 데이터 변경 발생 (추가/수정/삭제)
3. onSnapshot 자동 재실행 → 새 데이터 받음
4. 화면 자동 업데이트 ✨
```

### 2-2. 단일 문서 조회 (getDoc)

#### 사용 위치
- 파일: `admin-web/src/pages/orders/[id].tsx`
- 함수: `fetchOrder()`

#### 코드 예시
```typescript
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const fetchOrder = async (orderId: string) => {
  // 특정 문서 참조
  const orderDoc = await getDoc(doc(db, 'orders', orderId));

  if (!orderDoc.exists()) {
    console.log('주문을 찾을 수 없습니다');
    return null;
  }

  const orderData = {
    id: orderDoc.id,
    ...orderDoc.data(),
  };

  return orderData;
};
```

#### 핵심 개념
- `doc(db, 'orders', id)` - 특정 문서 참조
- `getDoc()` - 문서 한 번 읽기 (실시간 X)
- `exists()` - 문서 존재 여부 확인
- `data()` - 문서 데이터 가져오기

#### getDoc vs onSnapshot

| 구분 | getDoc | onSnapshot |
|------|--------|------------|
| 읽기 방식 | 한 번만 읽기 | 실시간 리스너 |
| 사용 시기 | 상세 페이지 | 목록 페이지 |
| 데이터 변경 시 | 다시 호출 필요 | 자동 업데이트 |
| 비용 | 1회 읽기 | 변경마다 과금 |

---

## ✏️ 3. UPDATE - 데이터 수정 (updateDoc)

### 사용 위치
- 파일: `admin-web/src/pages/orders/[id].tsx`
- 함수: `handleStatusChange()`

### 코드 예시
```typescript
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const handleStatusChange = async (orderId: string, newStatus: string) => {
  // 특정 필드만 업데이트
  await updateDoc(doc(db, 'orders', orderId), {
    status: newStatus,
    updated_at: serverTimestamp(),
  });

  console.log('상태 변경 완료!');
};
```

### 핵심 개념
- `updateDoc()` - 특정 필드만 수정 (전체 교체 X)
- 기존 데이터는 유지, 지정된 필드만 변경
- `updated_at` 필드로 수정 시간 기록

### updateDoc vs setDoc

```typescript
// updateDoc - 부분 수정 (추천)
await updateDoc(doc(db, 'orders', orderId), {
  status: 'completed',  // status만 변경, 다른 필드는 유지
});

// setDoc - 전체 교체 (위험!)
await setDoc(doc(db, 'orders', orderId), {
  status: 'completed',  // 다른 모든 필드 삭제됨!
});
```

---

## 🗑️ 4. DELETE - 데이터 삭제 (deleteDoc)

### 사용 위치
- 파일: `admin-web/src/pages/orders/[id].tsx`
- 함수: `handleDelete()`

### 코드 예시
```typescript
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const handleDelete = async (orderId: string) => {
  // 삭제 전 확인
  const confirmed = confirm('정말 삭제하시겠습니까?');
  if (!confirmed) return;

  // 문서 삭제
  await deleteDoc(doc(db, 'orders', orderId));

  console.log('삭제 완료!');
};
```

### 핵심 개념
- `deleteDoc()` - 문서 완전 삭제
- 삭제 후 복구 불가능
- **반드시 확인 절차 필요**

---

## 🔒 삭제 보안 규칙 구현

### 비즈니스 로직에 따른 삭제 제한

실제 프로젝트에서는 모든 데이터를 무조건 삭제하면 안 됩니다!

```typescript
const handleDelete = async () => {
  // ✅ 1단계: 비즈니스 규칙 확인
  const cannotDelete = ['assigned', 'in_transit', 'completed'];

  if (cannotDelete.includes(order.status)) {
    alert('이 상태의 주문은 삭제할 수 없습니다');
    return;  // 삭제 중단
  }

  // ✅ 2단계: 이중 확인
  const confirmed = confirm('정말로 삭제하시겠습니까?');
  if (!confirmed) return;

  const doubleConfirm = confirm('마지막 확인: 복구할 수 없습니다!');
  if (!doubleConfirm) return;

  // ✅ 3단계: 삭제 실행
  await deleteDoc(doc(db, 'orders', order.id));

  alert('삭제되었습니다');
  router.push('/orders');  // 목록으로 이동
};
```

### 삭제 가능 여부 UI 반영

```typescript
// 삭제 불가능한 상태일 때
{['assigned', 'in_transit', 'completed'].includes(order.status) ? (
  <p>이 상태의 주문은 삭제할 수 없습니다.</p>
) : (
  <button onClick={handleDelete}>🗑️ 주문 삭제</button>
)}
```

### 왜 이런 제한이 필요한가?

| 상태 | 삭제 가능 | 이유 |
|------|----------|------|
| `posted` (배정 대기) | ✅ | 아직 기사 배정 전 |
| `assigned` (배정 완료) | ❌ | 기사가 이미 배정됨 |
| `in_transit` (배송 중) | ❌ | 실제 배송이 진행 중 |
| `completed` (완료) | ❌ | 완료 기록 보존 필요 (정산, 이력) |
| `cancelled` (취소) | ✅ | 이미 취소된 주문 |

---

## 📊 CRUD 작업 비교표

| 작업 | Firestore 함수 | 실시간 업데이트 | 주요 용도 |
|------|---------------|---------------|----------|
| Create | `addDoc()` | ❌ | 주문 생성 |
| Read (단일) | `getDoc()` | ❌ | 상세 페이지 |
| Read (실시간) | `onSnapshot()` | ✅ | 목록 페이지 |
| Update | `updateDoc()` | ❌ | 상태 변경 |
| Delete | `deleteDoc()` | ❌ | 주문 삭제 |

---

## 🎓 학습 포인트 정리

### 1. 실시간 데이터의 힘
```typescript
// onSnapshot 사용 시:
// 1. 다른 사용자가 주문 생성 → 자동으로 내 화면에 표시
// 2. 다른 사용자가 주문 수정 → 자동으로 내 화면 업데이트
// 3. 다른 사용자가 주문 삭제 → 자동으로 내 화면에서 제거
```

### 2. 서버 타임스탬프의 중요성
```typescript
// ❌ 문제: 사용자 기기 시간이 틀릴 수 있음
created_at: new Date()

// ✅ 해결: 항상 정확한 서버 시간 사용
created_at: serverTimestamp()
```

### 3. 리스너 해제의 중요성
```typescript
useEffect(() => {
  const unsubscribe = onSnapshot(...);

  // 반드시 리스너 해제!
  return () => unsubscribe();
}, []);

// 해제하지 않으면:
// - 메모리 누수 발생
// - 페이지를 떠나도 계속 데이터 수신
// - 앱 성능 저하
```

### 4. 안전한 삭제 패턴
```typescript
// 1. 비즈니스 규칙 확인
if (cannotDelete.includes(status)) return;

// 2. 사용자 확인
const confirmed = confirm('정말 삭제?');
if (!confirmed) return;

// 3. 삭제 실행
await deleteDoc(...);

// 4. 피드백 & 이동
alert('삭제 완료');
router.push('/orders');
```

---

## 🔍 실제 프로젝트에 적용한 예시

### 주문 생성 플로우
```
사용자 입력 (create.tsx)
    ↓
폼 검증 (validateStep1, validateStep2)
    ↓
Firestore 저장 (addDoc)
    ↓
자동 ID 생성 (docRef.id)
    ↓
주문 목록으로 이동 (router.push)
    ↓
실시간 리스너가 자동 감지 (onSnapshot)
    ↓
새 주문이 목록에 자동 추가! ✨
```

### 주문 상태 변경 플로우
```
상태 변경 버튼 클릭 ([id].tsx)
    ↓
사용자 확인 (confirm)
    ↓
Firestore 업데이트 (updateDoc)
    ↓
로컬 상태 업데이트 (setOrder)
    ↓
UI 즉시 반영 ✨
```

### 주문 삭제 플로우
```
삭제 버튼 클릭 ([id].tsx)
    ↓
상태 확인 (cannotDelete)
    ↓
이중 확인 (confirm 2회)
    ↓
Firestore 삭제 (deleteDoc)
    ↓
주문 목록으로 이동 (router.push)
    ↓
실시간 리스너가 자동 감지
    ↓
삭제된 주문이 목록에서 자동 제거! ✨
```

---

## 💡 다음 단계로 넘어가기

CRUD의 기초를 마스터했다면 다음 단계로:

1. **복잡한 쿼리**
   - 여러 조건 필터링 (where)
   - 페이지네이션 (limit, startAfter)
   - 검색 기능

2. **배치 작업**
   - 여러 문서 한 번에 수정 (batch)
   - 트랜잭션 (transaction)

3. **보안 규칙**
   - Firestore Security Rules
   - 서버에서 권한 제어

4. **성능 최적화**
   - 인덱스 생성
   - 데이터 구조 최적화
   - 읽기 횟수 최소화

---

## 📚 참고 자료

- Firestore 공식 문서: https://firebase.google.com/docs/firestore
- CRUD 가이드: https://firebase.google.com/docs/firestore/manage-data/add-data
- 실시간 업데이트: https://firebase.google.com/docs/firestore/query-data/listen

---

**축하합니다! 🎉 이제 여러분은 Firestore CRUD의 기초를 완전히 마스터했습니다!**
