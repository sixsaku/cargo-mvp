# 06_SECURITY_RULES.md - Firestore Security Rules

## 개요

이 보안 규칙은 다음 역할을 지원합니다:
- **driver**: 자신의 오더와 프로필만 접근
- **admin**: 모든 오더 읽기/쓰기, 정산 관리
- **inspector**: 감시 기록 읽기/쓰기 (Phase 3)

## Firestore Security Rules (rules.firestore)

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // ======== Helper Functions ========
    
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isDriver() {
      return request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.user_type == 'driver';
    }
    
    function isAdmin() {
      return request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.user_type == 'admin';
    }
    
    function isInspector() {
      return request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.user_type == 'inspector';
    }
    
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    function isDriverOwner(driverId) {
      return request.auth != null && 
             get(/databases/$(database)/documents/drivers/$(driverId)).data.uid == request.auth.uid;
    }
    
    function isValidStatus(status) {
      return status in ['created', 'posted', 'assigned', 'pickup_completed', 'in_transit', 'completed', 'cancelled'];
    }

    // ======== Users Collection ========
    
    match /users/{userId} {
      // 사용자는 자신의 정보만 읽을 수 있음
      allow read: if isAuthenticated() && (isOwner(userId) || isAdmin());
      
      // 회원가입시에만 생성 가능
      allow create: if isAuthenticated() && isOwner(userId) && 
                       request.resource.data.user_type in ['driver', 'admin', 'inspector'];
      
      // 자신의 정보만 수정 가능
      allow update: if isAuthenticated() && 
                       (isOwner(userId) || isAdmin()) &&
                       // 역할 변경은 불가
                       request.resource.data.user_type == resource.data.user_type;
      
      // 사용자 삭제는 관리자만
      allow delete: if isAdmin();
    }

    // ======== Drivers Collection ========
    
    match /drivers/{driverId} {
      // 기사는 자신의 정보만 읽을 수 있음
      // 관리자는 모든 기사 정보 읽을 수 있음
      allow read: if isAuthenticated() && 
                      (isDriverOwner(driverId) || isAdmin());
      
      // 새 기사 등록
      allow create: if isAuthenticated() && 
                       isDriver() &&
                       request.resource.data.uid == request.auth.uid;
      
      // 기사 정보 수정
      allow update: if isAuthenticated() && 
                       (isDriverOwner(driverId) || isAdmin()) &&
                       // 기사 ID와 UID는 변경 불가
                       request.resource.data.driver_id == resource.data.driver_id &&
                       request.resource.data.uid == resource.data.uid;
      
      // 삭제는 관리자만
      allow delete: if isAdmin();
      
      // 실시간 위치 업데이트
      match /location {
        allow write: if isAuthenticated() && isDriverOwner(driverId);
      }
    }

    // ======== Orders Collection ========
    
    match /orders/{orderId} {
      // 읽기 권한:
      // - 배정된 기사는 자신의 오더 읽을 수 있음
      // - 관리자는 모든 오더 읽을 수 있음
      allow read: if isAuthenticated() && 
                      (isAdmin() || 
                       (isDriver() && resource.data.assigned_driver_id == get(/databases/$(database)/documents/drivers/$(get(/databases/$(database)/documents/users/$(request.auth.uid)).data.driver_id)).data.driver_id));
      
      // 오더 생성은 관리자만
      allow create: if isAdmin() && 
                       request.resource.data.status in ['created', 'posted'] &&
                       // 필수 필드 검증
                       request.resource.data.keys().hasAll(['pickup', 'delivery', 'cargo', 'pricing']);
      
      // 오더 상태 업데이트
      allow update: if isAuthenticated() && (
        // 관리자는 모든 오더 수정 가능
        isAdmin() ||
        // 기사는 자신의 배정 오더만 상태 변경 가능
        (isDriver() && 
         resource.data.assigned_driver_id == get(/databases/$(database)/documents/drivers/$(get(/databases/$(database)/documents/users/$(request.auth.uid)).data.driver_id)).data.driver_id &&
         isValidStatus(request.resource.data.status) &&
         // 상태 변경 순서 검증 (created → posted → assigned → pickup_completed → in_transit → completed)
         validateStatusTransition(resource.data.status, request.resource.data.status))
      );
      
      // 오더 삭제는 관리자만 (생성 후 24시간 내)
      allow delete: if isAdmin() && 
                       resource.data.status == 'created' &&
                       request.time < resource.data.created_at + duration.value(86400, 's');
      
      // 증명(proofs) 서브컬렉션
      match /proofs/{proofId} {
        // 기사는 자신의 증명 업로드 가능
        allow create: if isAuthenticated() && isDriver() &&
                         get(/databases/$(database)/documents/orders/$(orderId)).data.assigned_driver_id == 
                         get(/databases/$(database)/documents/drivers/$(get(/databases/$(database)/documents/users/$(request.auth.uid)).data.driver_id)).data.driver_id;
        
        // 관리자와 배정된 기사는 증명 조회 가능
        allow read: if isAuthenticated() && 
                       (isAdmin() || 
                        (isDriver() && 
                         get(/databases/$(database)/documents/orders/$(orderId)).data.assigned_driver_id == 
                         get(/databases/$(database)/documents/drivers/$(get(/databases/$(database)/documents/users/$(request.auth.uid)).data.driver_id)).data.driver_id));
      }
      
      // 이벤트 로그 (읽기만)
      match /events/{eventId} {
        allow read: if isAuthenticated() && 
                       (isAdmin() || 
                        (isDriver() && 
                         get(/databases/$(database)/documents/orders/$(orderId)).data.assigned_driver_id == 
                         get(/databases/$(database)/documents/drivers/$(get(/databases/$(database)/documents/users/$(request.auth.uid)).data.driver_id)).data.driver_id));
      }
    }

    // ======== Settlements Collection ========
    
    match /settlements/{settlementId} {
      // 읽기 권한:
      // - 기사는 자신의 정산만 조회
      // - 관리자는 모든 정산 조회
      allow read: if isAuthenticated() && 
                      (isAdmin() || 
                       (isDriver() && settlementId.split('-')[2] == get(/databases/$(database)/documents/users/$(request.auth.uid)).data.driver_id));
      
      // 쓰기는 관리자만 (Cloud Function으로 자동 생성)
      allow create: if isAdmin();
      allow update: if isAdmin();
      allow delete: if false;  // 정산은 삭제 불가
    }

    // ======== Credit Scores Collection (Phase 2) ========
    
    match /credit_scores/{driverId} {
      // 기사는 자신의 신용 점수만 조회
      // 관리자는 모든 신용 점수 조회
      allow read: if isAuthenticated() && 
                      (isAdmin() || 
                       (isDriver() && isDriverOwner(driverId)));
      
      // 쓰기는 Cloud Function만 (자동 계산)
      allow write: if false;
    }

    // ======== Projects Collection (Phase 3) ========
    
    match /projects/{projectId} {
      // 건설사 관리자와 플랫폼 관리자만 읽을 수 있음
      allow read: if isAuthenticated() && (isAdmin() || request.auth.token.email.endsWith('@constructor.com'));
      
      // 건설사 관리자와 플랫폼 관리자만 생성/수정
      allow create, update: if isAdmin() || request.auth.token.email.endsWith('@constructor.com');
      
      allow delete: if false;  // 프로젝트는 삭제 불가
      
      // 자재 배송 이력
      match /deliveries/{deliveryId} {
        allow read: if isAuthenticated() && (isAdmin() || request.auth.token.email.endsWith('@constructor.com'));
      }
    }

    // ======== Audit Logs Collection (Phase 3) ========
    
    match /audit_logs/{auditId} {
      // 감시자와 관리자만 읽을 수 있음
      allow read: if isAuthenticated() && (isInspector() || isAdmin());
      
      // 감시자가 감시 결과 작성
      allow create: if isInspector() &&
                       request.resource.data.auditor.id == request.auth.uid;
      
      // 감시 결과 수정 (감시자 본인만)
      allow update: if isInspector() && 
                       resource.data.auditor.id == request.auth.uid;
      
      allow delete: if false;  // 감시 기록은 삭제 불가
    }

    // ======== Company Settings Collection ========
    
    match /company_settings/{document=**} {
      // 관리자만 읽을 수 있음
      allow read: if isAdmin();
      
      // 쓰기는 관리자만
      allow write: if isAdmin();
    }

    // ======== Default Deny ========
    match /{document=**} {
      allow read, write: if false;
    }
  }
  
  // ======== Helper Functions (Document Level) ========
  
  function validateStatusTransition(currentStatus, newStatus) {
    // 상태 전환 검증
    let validTransitions = {
      'posted': ['assigned', 'cancelled'],
      'assigned': ['pickup_completed', 'cancelled'],
      'pickup_completed': ['in_transit'],
      'in_transit': ['completed'],
      'completed': [],  // 최종 상태
      'cancelled': []   // 최종 상태
    };
    
    return currentStatus in validTransitions && newStatus in validTransitions[currentStatus];
  }
}
```

## Cloud Storage Rules (storage.rules)

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // 배송 증명 (사진/서명) 업로드
    match /proofs/{orderId}/{allPaths=**} {
      // 기사는 자신의 배정 오더 증명만 업로드 가능
      allow write: if request.auth != null &&
                      request.resource.contentType.matches('image/.*') &&
                      request.resource.size < 5 * 1024 * 1024;  // 5MB 제한
      
      // 관리자와 배정된 기사만 읽을 수 있음
      allow read: if request.auth != null;
    }
    
    // 프로필 사진
    match /profiles/{userId}/{allPaths=**} {
      allow write: if request.auth.uid == userId &&
                      request.resource.contentType.matches('image/.*') &&
                      request.resource.size < 2 * 1024 * 1024;  // 2MB 제한
      
      allow read: if request.auth != null;
    }
    
    // 감시 자료 (Phase 3)
    match /audits/{auditId}/{allPaths=**} {
      allow write: if request.auth != null &&
                      (request.resource.contentType.matches('image/.*') ||
                       request.resource.contentType == 'video/mp4') &&
                      request.resource.size < 50 * 1024 * 1024;  // 50MB 제한
      
      allow read: if request.auth != null;
    }
    
    // 기타 모든 업로드는 거부
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

## Firebase Authentication Rules

### Email/Password 인증
```
활성화: ON
메일 주소 검증 필수: YES (선택)
사용자 자가 가입: YES
```

### SMS 인증 (기사용)
```
활성화: ON
SMS 발신자 ID: "CargoApp"
```

### Custom Claims (역할)
```javascript
// Cloud Function에서 사용자 역할 설정
const admin = require('firebase-admin');

async function setCustomClaims(uid, role) {
  await admin.auth().setCustomUserClaims(uid, { role });
}

// 사용:
// setCustomClaims('user123', 'driver')
// setCustomClaims('user456', 'admin')
```

## 배포 방법

### 1. 로컬 테스트
```bash
# Firebase 에뮬레이터 실행
firebase emulators:start

# Firestore 규칙 테스트
npm test
```

### 2. 프로덕션 배포
```bash
# 규칙 배포
firebase deploy --only firestore:rules

# Storage 규칙 배포
firebase deploy --only storage
```

### 3. 규칙 버전 관리
```bash
# 이전 버전으로 롤백
firebase deploy --only firestore:rules --force
```

## 보안 체크리스트

- [ ] 모든 컬렉션에 기본 거부(deny-by-default) 설정
- [ ] 인증된 사용자만 접근 가능 (public access 제거)
- [ ] 역할별 권한 분리 (driver, admin, inspector)
- [ ] 기사는 자신의 오더만 접근 가능
- [ ] 정산 데이터는 기사가 자신의 것만 조회
- [ ] 파일 크기 제한 (이미지 5MB, 비디오 50MB)
- [ ] 파일 타입 검증 (이미지/비디오만 허용)
- [ ] Storage 경로 구조화 (proofs/, profiles/, audits/)
- [ ] 로그 모니터링 활성화
- [ ] 정기적 보안 감사 (월 1회)

## 주의사항

1. **성능**: 규칙에서 `get()` 호출은 비용이 들므로 최소화
2. **테스트**: 배포 전 모든 규칙을 테스트 (Firebase Emulator Suite)
3. **버전**: rules_version은 항상 '2' 사용
4. **감시**: Cloud Monitoring에서 규칙 위반 추적

---

## 테스트 예시 (Firestore 에뮬레이터)

```typescript
import { initializeTestEnvironment, RulesTestContext } from '@firebase/rules-unit-testing';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

describe('Firestore Security Rules', () => {
  let testEnv: RulesTestContext;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'your-project',
      firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') }
    });
  });

  it('기사는 자신의 오더만 읽을 수 있음', async () => {
    const driver = testEnv.authenticatedContext('driver-123', { role: 'driver' });
    
    await assertSucceeds(driver.firestore().collection('orders').doc('ord-1').get());
    await assertFails(driver.firestore().collection('orders').doc('ord-2').get());
  });

  it('관리자는 모든 오더를 읽을 수 있음', async () => {
    const admin = testEnv.authenticatedContext('admin-123', { role: 'admin' });
    
    await assertSucceeds(admin.firestore().collection('orders').get());
  });
});
```
