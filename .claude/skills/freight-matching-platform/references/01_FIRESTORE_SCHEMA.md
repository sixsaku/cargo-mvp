# 🚚 Freight Matching Platform Specification
## 벤치마크: 전국24시콜화물 + 차별화 기능

---

## Part 1: Firestore 스키마 (데이터 구조)

### 📊 "Firestore 스키마"란?

```
쉽게 말해서: 데이터베이스가 "어떤 정보를 어떻게 저장할 것인가" 하는 설계도

비유:
  엑셀 스프레드시트를 생각하면 됨
  - 행(row) = 하나의 문서
  - 열(column) = 필드(정보의 항목)
  
예:
  배송 테이블:
  | id    | 출발지 | 도착지 | 운임  | 상태 |
  |-------|--------|--------|--------|--------|
  | ord-1 | 서울   | 경기   | 50000  | posted |
  | ord-2 | 인천   | 서울   | 60000  | assigned |
```

---

### 📋 컬렉션 1: `/users` (사용자 정보)

```javascript
/users/{uid}
{
  // 기본 정보
  uid: "u-12345",                    // Firebase Auth UID
  phone: "010-1234-5678",
  name: "김기사",
  email: "kim@example.com",
  user_type: "driver" | "admin",     // 역할 구분
  
  // 계좌 정보 (정산용)
  bank_name: "국민은행",
  account_number: "123-456-789",
  account_holder: "김기사",
  
  // 메타데이터
  created_at: timestamp("2025-12-01"),
  updated_at: timestamp("2025-12-10"),
  status: "active" | "suspended" | "deactivated",
  
  // 우위 기능 1️⃣: 프로필 검증 (신뢰도)
  verification: {
    drivers_license_verified: true,
    vehicle_registered: true,
    insurance_valid: true,
    background_check_passed: true,
    verification_score: 95,          // 0-100 점수
  },
  
  // 우위 기능 2️⃣: 평가 시스템
  ratings: {
    average_rating: 4.8,
    total_reviews: 45,
    punctuality_score: 4.9,          // 시간 준수
    safety_score: 4.7,               // 안전 운전
    customer_service_score: 4.8,
  }
}
```

---

### 📋 컬렉션 2: `/drivers` (기사 정보 - 전용)

```javascript
/drivers/{driver_id}
{
  // 기본 정보
  driver_id: "drv-12345",
  uid: "u-12345",                    // users 테이블 참조
  name: "김기사",
  phone: "010-1234-5678",
  
  // 차량 정보
  vehicle: {
    type: "1.5톤" | "2.5톤" | "5톤" | "11톤",
    plate_number: "서울123가4567",
    registration_date: date("2020-01-15"),
    insurance_expiry: date("2026-12-31"),
    tonnage: 1.5,
    dimensions: { length: 4.5, width: 2.0, height: 1.8 },
    
    // 우위 기능: 차량 상태 추적
    last_inspection_date: date("2025-11-20"),
    inspection_status: "pass" | "fail",
  },
  
  // 서비스 지역
  preferred_zones: ["강남", "서초", "송파"],  // 선호 지역
  serviceable_zones: ["서울", "경기"],         // 가능 지역
  
  // 가용 시간
  operating_hours: {
    mon_to_fri: { start: "06:00", end: "22:00" },
    saturday: { start: "07:00", end: "20:00" },
    sunday: { start: "08:00", end: "18:00" },
    accepts_24h_orders: true,
  },
  
  // 우위 기능 1️⃣: 자동 배차 조건
  auto_matching_preferences: {
    min_distance: 10,                 // km
    max_distance: 200,
    min_amount: 40000,                // 최소 운임
    max_jobs_per_day: 10,
    preferred_cargo_types: ["일반화물", "건설자재"],
  },
  
  // 우위 기능 2️⃣: 실시간 위치
  current_location: {
    lat: 37.4979,
    lng: 126.8629,
    last_updated: timestamp("2025-12-10T14:30:00Z"),
    is_online: true,
  },
  
  // 통계
  stats: {
    total_deliveries: 450,
    total_earnings: 18500000,         // 전체 수익
    completion_rate: 98.5,            // %
    average_daily_earnings: 250000,
    total_distance_traveled: 45000,   // km
  }
}
```

---

### 📋 컬렉션 3: `/orders` (배송 오더)

```javascript
/orders/{order_id}
{
  // 기본 정보
  order_id: "ord-20251210-001",
  status: "created" | "posted" | "assigned" | 
          "pickup_completed" | "in_transit" | "completed" | "cancelled",
  
  // 요청자 정보
  created_by_admin_id: "adm-001",
  created_at: timestamp("2025-12-10T10:00:00Z"),
  
  // 위치 정보
  pickup: {
    address: "서울시 강남구 테헤란로 123",
    lat: 37.4979,
    lng: 126.8629,
    contact_name: "박화주",
    contact_phone: "010-9999-8888",
    pickup_deadline: timestamp("2025-12-10T12:00:00Z"),
  },
  
  delivery: {
    address: "경기도 성남시 분당구 판교로 100",
    lat: 37.3987,
    lng: 127.1050,
    contact_name: "이수령",
    contact_phone: "010-7777-6666",
    delivery_deadline: timestamp("2025-12-10T16:00:00Z"),
  },
  
  // 화물 정보
  cargo: {
    description: "건설자재 (모래, 시멘트)",
    weight: 2.0,                      // 톤
    volume: 8,                        // m³
    required_vehicle_type: "2.5톤",
    special_requirements: ["지게차 필요", "덮개 필요"],
    fragility: "normal" | "fragile",
  },
  
  // 운임 정보
  pricing: {
    base_amount: 60000,
    platform_fee_percentage: 10,       // 수수료율: 10%
    platform_fee: 6000,
    driver_earnings: 54000,
    total_amount: 60000,
    
    // 우위 기능: 동적 가격 조정
    surge_multiplier: 1.0,             // 성수기/한산기 조정
    distance_adjustment: 1000,         // 거리별 추가 운임
    
    payment_method: "card" | "transfer" | "cash",
    payment_status: "pending" | "completed" | "failed",
  },
  
  // 할당 정보
  assigned_driver_id: "drv-12345" | null,
  assigned_at: timestamp("2025-12-10T10:15:00Z") | null,
  
  // 우위 기능 1️⃣: 경쟁 입찰 (여러 기사가 입찰)
  bids: [
    {
      driver_id: "drv-12345",
      bid_amount: 55000,
      bid_at: timestamp("2025-12-10T10:10:00Z"),
      status: "pending" | "accepted" | "rejected",
    },
    {
      driver_id: "drv-67890",
      bid_amount: 54000,
      bid_at: timestamp("2025-12-10T10:12:00Z"),
      status: "pending",
    }
  ],
  
  // 실시간 추적
  tracking: {
    current_location: { lat: 37.4800, lng: 126.8500 },
    last_updated: timestamp("2025-12-10T11:30:00Z"),
    estimated_pickup_time: timestamp("2025-12-10T11:50:00Z"),
    estimated_delivery_time: timestamp("2025-12-10T14:30:00Z"),
  },
  
  // 상태 변경 로그
  events: [
    {
      event_id: "evt-1",
      timestamp: timestamp("2025-12-10T10:00:00Z"),
      status: "created",
      notes: "관리자가 오더 생성",
    },
    {
      event_id: "evt-2",
      timestamp: timestamp("2025-12-10T10:05:00Z"),
      status: "posted",
      notes: "배차 시작",
    },
    {
      event_id: "evt-3",
      timestamp: timestamp("2025-12-10T10:15:00Z"),
      status: "assigned",
      notes: "기사 김기사 할당",
      assigned_driver_id: "drv-12345",
    }
  ],
  
  // 우위 기능 2️⃣: 배송 증명 (여러 장)
  proofs: {
    pickup_photo_urls: [
      "gs://bucket/proof/ord-123/pickup-1.jpg",
      "gs://bucket/proof/ord-123/pickup-2.jpg",
    ],
    pickup_signature_url: "gs://bucket/proof/ord-123/signature.jpg",
    pickup_completed_at: timestamp("2025-12-10T11:45:00Z"),
    
    delivery_photo_urls: [
      "gs://bucket/proof/ord-123/delivery-1.jpg",
      "gs://bucket/proof/ord-123/delivery-2.jpg",
    ],
    delivery_signature_url: "gs://bucket/proof/ord-123/signature-delivery.jpg",
    delivery_completed_at: timestamp("2025-12-10T14:20:00Z"),
    delivery_recipient_name: "이수령",
  },
  
  // 우위 기능 3️⃣: 분쟁 관리
  dispute: {
    is_disputed: false,
    dispute_reason: "품질 손상" | "지연 배송" | "기사 불성실",
    dispute_description: "화물이 손상되어 도착",
    raised_by: "customer" | "driver",
    raised_at: timestamp("2025-12-10T14:30:00Z"),
    resolution: "pending" | "settled" | "refunded",
  },
  
  // 메모
  notes: "시멘트 조심히 다룰 것, 2층 계단으로 올릴 것",
  admin_notes: "긴급 배송, 우선순위 높음",
  
  // 메타데이터
  updated_at: timestamp("2025-12-10T11:30:00Z"),
}
```

---

### 📋 컬렉션 4: `/settlements` (정산 정보)

```javascript
/settlements/{settlement_id}
{
  settlement_id: "set-202512-drv-12345",
  driver_id: "drv-12345",
  
  // 정산 기간
  settlement_period: {
    start_date: date("2025-12-01"),
    end_date: date("2025-12-31"),
    settlement_date: date("2026-01-05"),
  },
  
  // 수익 정산
  summary: {
    total_deliveries: 25,
    total_earnings: 1500000,
    total_platform_fees: 150000,
    total_driver_payout: 1350000,
    average_earnings_per_delivery: 60000,
  },
  
  // 우위 기능 1️⃣: 상세 명세서
  line_items: [
    {
      order_id: "ord-1",
      driver_earnings: 54000,
      platform_fee: 6000,
      settlement_amount: 54000,
    },
    // ... 25개 오더
  ],
  
  // 우위 기능 2️⃣: 세금/부가세 계산
  tax_info: {
    gross_amount: 1500000,
    vat_rate: 0.1,
    vat_amount: 150000,
    net_amount: 1350000,
    tax_id: "123-45-67890",
    tax_invoice_number: "20251205-001",
  },
  
  // 우위 기능 3️⃣: Fast Pay (빠른 정산)
  fast_pay: {
    is_fast_pay: false,
    fast_pay_rate: 0.03,              // 3% 수수료로 1주일 안에 정산
    fast_pay_amount: 1309500,         // Fast Pay 신청 시 차감
  },
  
  // 지급 정보
  payment: {
    status: "pending" | "completed" | "failed",
    bank_name: "국민은행",
    account_number: "123-456-789",
    payment_date: date("2026-01-05"),
    payment_amount: 1350000,
    transaction_id: "txn-123456",
  },
  
  // 우위 기능 4️⃣: 정산 분석
  analytics: {
    highest_earning_delivery: 75000,
    lowest_earning_delivery: 45000,
    average_delivery_distance: 35,    // km
    best_day: "2025-12-15",
    best_day_earnings: 180000,
    peak_hours: ["09:00-11:00", "14:00-16:00"],
  },
}
```

---

### 📋 컬렉션 5: `/company_settings` (회사 설정)

```javascript
/company_settings/{key}
{
  // 수수료 설정
  commission: {
    default_rate: 0.1,               // 기본 10%
    by_vehicle_type: {
      "1.5톤": 0.09,
      "2.5톤": 0.10,
      "5톤": 0.10,
      "11톤": 0.12,
    },
    by_cargo_type: {
      "일반화물": 0.10,
      "건설자재": 0.12,
      "위험물": 0.15,
    },
  },
  
  // 가격 설정
  pricing: {
    base_price_per_km: 1000,
    min_order_amount: 30000,
    surge_enabled: true,
    surge_multiplier_peak: 1.2,       // 성수기 20% UP
  },
  
  // 우위 기능: 인센티브 설정
  incentives: {
    early_completion_bonus: 5000,     // 조기 완료 시 5000원 보너스
    perfect_rating_bonus: {
      threshold: 4.9,                 // 4.9 이상 평점
      bonus_per_delivery: 2000,
    },
    referral_bonus: 50000,            // 추천 보너스
  },
}
```

---

## Part 2: REST API 엔드포인트

### 📱 "API 엔드포인트"란?

```
쉽게 말해서: 앱과 서버가 대화하는 "전화번호" 같은 것

비유:
  음식점에 전화하는 것처럼:
  - "치킨 2마리 배달해주세요" (요청) 
  - "30분 후 배달됩니다" (응답)
  
API:
  - POST /orders (새 오더 생성해달라)
  - GET /orders (내 오더 목록 보여달라)
  - PUT /orders/123 (이 오더 상태 바꿔달라)
```

---

### 🔌 오더 관련 API

#### 1️⃣ 관리자: 오더 생성

```
엔드포인트: POST /orders
설명: 관리자 웹에서 새로운 배송 오더를 생성

요청 (Request):
{
  "pickup_address": "서울시 강남구 테헤란로 123",
  "pickup_lat": 37.4979,
  "pickup_lng": 126.8629,
  "pickup_contact_name": "박화주",
  "pickup_contact_phone": "010-9999-8888",
  "pickup_deadline": "2025-12-10T12:00:00Z",
  
  "delivery_address": "경기도 성남시 분당구 판교로 100",
  "delivery_lat": 37.3987,
  "delivery_lng": 127.1050,
  "delivery_contact_name": "이수령",
  "delivery_contact_phone": "010-7777-6666",
  "delivery_deadline": "2025-12-10T16:00:00Z",
  
  "cargo_description": "건설자재 (모래, 시멘트)",
  "cargo_weight": 2.0,
  "cargo_volume": 8,
  "required_vehicle_type": "2.5톤",
  "special_requirements": ["지게차 필요"],
  
  "base_amount": 60000,
  "payment_method": "transfer"
}

응답 (Response):
{
  "order_id": "ord-20251210-001",
  "status": "created",
  "created_at": "2025-12-10T10:00:00Z",
  "platform_fee": 6000,
  "driver_earnings": 54000,
  "total_amount": 60000
}

상태 코드:
  201 Created (성공)
  400 Bad Request (입력 오류)
  401 Unauthorized (인증 실패)
```

#### 2️⃣ 기사: 오더 목록 조회

```
엔드포인트: GET /orders/available
설명: 기사가 수락 가능한 오더 목록을 조회

쿼리 매개변수:
  ?status=posted
  &vehicle_type=2.5톤
  &location_lat=37.4979
  &location_lng=126.8629
  &max_distance=50
  &sort=nearest (가까운 순) | earnings (운임 높은 순)

응답:
{
  "orders": [
    {
      "order_id": "ord-1",
      "cargo_description": "건설자재",
      "required_vehicle_type": "2.5톤",
      "base_amount": 60000,
      "pickup_address": "서울 강남구...",
      "delivery_address": "경기 성남시...",
      "distance_from_you": 12,  // km
      "estimated_pickup_time": "11:50",
      "rating": 4.8,            // 우위 기능: 화주 평점 표시
      "match_score": 95,        // 우위 기능: AI 추천도
    },
    // ... 더 많은 오더
  ],
  "total_count": 5
}

상태 코드:
  200 OK (성공)
  401 Unauthorized
```

#### 3️⃣ 기사: 오더 수락 (경쟁 입찰)

```
엔드포인트: POST /orders/{order_id}/bid
설명: 기사가 오더에 입찰 (우위 기능: 여러 기사가 입찰 가능)

요청:
{
  "driver_id": "drv-12345",
  "bid_amount": 55000  // 기사가 제시하는 운임 (기본값 하한선 이상)
}

응답:
{
  "bid_id": "bid-1",
  "status": "pending",
  "bid_amount": 55000,
  "bid_at": "2025-12-10T10:10:00Z",
  "order_id": "ord-1"
}

상태 코드:
  201 Created
  400 Bad Request (입찰 조건 위반)
```

#### 4️⃣ 기사: 오더 수락 확정 (관리자 선택)

```
엔드포인트: POST /orders/{order_id}/assign
설명: 관리자가 여러 입찰 중 하나를 선택해서 기사를 할당

요청:
{
  "driver_id": "drv-12345",
  "accepted_amount": 55000
}

응답:
{
  "order_id": "ord-1",
  "status": "assigned",
  "assigned_driver_id": "drv-12345",
  "assigned_at": "2025-12-10T10:15:00Z",
  "driver_earnings": 55000,
  "platform_fee": 5000  // 기본 10% 적용
}

트리거:
  → Cloud Functions 실행
  → 기사 기기에 FCM 푸시: "배송 할당됨! 운임: 55,000원"
```

#### 5️⃣ 기사: 상태 업데이트

```
엔드포인트: PUT /orders/{order_id}/status
설명: 기사가 배송 상태를 업데이트

요청:
{
  "status": "pickup_completed",
  "notes": "픽업 완료, 화물 확인됨"
}

응답:
{
  "order_id": "ord-1",
  "status": "pickup_completed",
  "updated_at": "2025-12-10T11:45:00Z"
}

상태 단계:
  assigned → pickup_completed → in_transit → completed

각 단계마다:
  → 관리자에게 FCM 푸시
  → /orders/{id}/events에 이벤트 기록
```

#### 6️⃣ 기사: 배송 증빙 업로드

```
엔드포인트: POST /orders/{order_id}/proofs
설명: 배송 증명 사진 및 서명 업로드 (우위 기능)

요청:
  Content-Type: multipart/form-data
  
  - pickup_photo: [image 파일]
  - pickup_signature: [image 파일]
  - delivery_photo: [image 파일]
  - delivery_signature: [image 파일]
  - recipient_name: "이수령"

응답:
{
  "proof_id": "proof-1",
  "pickup_photo_url": "gs://bucket/proof/ord-1/pickup.jpg",
  "delivery_photo_url": "gs://bucket/proof/ord-1/delivery.jpg",
  "uploaded_at": "2025-12-10T14:20:00Z"
}

저장 위치:
  Google Cloud Storage (자동 생성):
  gs://bucket/proofs/{order_id}/{type}-{timestamp}.jpg
```

---

### 💰 정산 관련 API

#### 7️⃣ 기사: 월간 정산 조회

```
엔드포인트: GET /drivers/{driver_id}/settlements/{month}
설명: 기사가 월간 정산 내역을 조회

쿼리:
  ?month=202512 (2025년 12월)
  &detailed=true (상세 명세 포함)

응답:
{
  "settlement_id": "set-202512-drv-12345",
  "period": {
    "start_date": "2025-12-01",
    "end_date": "2025-12-31",
    "settlement_date": "2026-01-05"
  },
  "summary": {
    "total_deliveries": 25,
    "total_earnings": 1500000,
    "total_platform_fees": 150000,
    "driver_payout": 1350000,
    "average_per_delivery": 60000
  },
  "tax_info": {              // 우위 기능: 세금 정보
    "gross_amount": 1500000,
    "vat_amount": 150000,
    "net_amount": 1350000,
    "tax_invoice_number": "20251205-001"
  },
  "payment": {
    "status": "completed",
    "payment_date": "2026-01-05",
    "payment_amount": 1350000
  },
  "analytics": {             // 우위 기능: 분석 데이터
    "best_day_earnings": 180000,
    "peak_hours": ["09:00-11:00"],
    "average_distance": 35
  },
  "line_items": [            // 상세 명세 (25개)
    {
      "order_id": "ord-1",
      "driver_earnings": 54000,
      "platform_fee": 6000
    }
  ]
}
```

#### 8️⃣ 기사: Fast Pay (빠른 정산) 신청

```
엔드포인트: POST /drivers/{driver_id}/fast-pay
설명: 기사가 1주일 내 빠른 정산을 신청 (우위 기능)

요청:
{
  "settlement_id": "set-202512-drv-12345",
  "accept_fee": true  // 3% 수수료 동의
}

응답:
{
  "fast_pay_id": "fp-1",
  "status": "approved",
  "scheduled_payment_date": "2025-12-17",
  "payout_amount": 1309500,  // 1,350,000 - 3% 수수료
  "fee_amount": 40500
}

메커니즘:
  → 기존 정산 후 1-5일 내에 지급하는 대신
  → Fast Pay 신청 시 3% 수수료를 떼고 1-3일 내 지급
```

---

### 👤 기사 관련 API

#### 9️⃣ 기사: 프로필 조회 및 수정

```
엔드포인트: GET /drivers/{driver_id}
           PUT /drivers/{driver_id}

GET 응답:
{
  "driver_id": "drv-12345",
  "name": "김기사",
  "phone": "010-1234-5678",
  "vehicle": {
    "type": "2.5톤",
    "plate_number": "서울123가4567",
    "tonnage": 2.5
  },
  "preferred_zones": ["강남", "서초"],
  "auto_matching_preferences": {    // 우위 기능
    "min_distance": 10,
    "max_distance": 200,
    "min_amount": 40000
  },
  "current_location": {             // 우위 기능: 실시간 위치
    "lat": 37.4979,
    "lng": 126.8629,
    "last_updated": "2025-12-10T14:30:00Z",
    "is_online": true
  },
  "ratings": {                       // 우위 기능: 평가
    "average_rating": 4.8,
    "total_reviews": 45,
    "punctuality_score": 4.9
  },
  "stats": {
    "total_deliveries": 450,
    "completion_rate": 98.5,
    "total_earnings": 18500000
  }
}

PUT 요청:
{
  "preferred_zones": ["강남", "서초", "송파"],
  "auto_matching_preferences": {
    "min_distance": 10,
    "max_amount": 100000
  },
  "vehicle": {
    "plate_number": "서울456나1234"
  }
}
```

#### 🔟 기사: 실시간 위치 업데이트 (우위 기능)

```
엔드포인트: POST /drivers/{driver_id}/location
설명: 기사의 실시간 위치를 업데이트

요청 (주기적으로, 예: 1분마다):
{
  "lat": 37.4979,
  "lng": 126.8629,
  "accuracy": 10,     // GPS 정확도
  "speed": 45         // km/h
}

응답:
{
  "status": "location_updated",
  "timestamp": "2025-12-10T14:30:00Z"
}

활용:
  → 할당된 오더의 실시간 추적
  → 지도에서 기사 위치 표시
  → ETA (예상 도착 시간) 계산
```

---

### 📊 통계/분석 API (우위 기능)

#### 1️⃣1️⃣ 기사: 수입 대시보드

```
엔드포인트: GET /drivers/{driver_id}/dashboard
설명: 기사가 실시간 수입을 확인

응답:
{
  "today": {
    "deliveries_completed": 5,
    "earnings": 300000,
    "avg_per_delivery": 60000,
    "estimated_time_left": "3시간"
  },
  "this_week": {
    "deliveries": 25,
    "earnings": 1500000,
    "avg_per_day": 300000
  },
  "this_month": {
    "deliveries": 95,
    "earnings": 5700000,
    "avg_per_day": 190000,
    "estimated_final_earnings": 5950000
  },
  "insights": [            // 우위 기능: AI 인사이트
    "금요일 오후 1-3시가 최고 수익 시간입니다",
    "강남 지역에서 평균 70,000원 수익이 나옵니다",
    "평점 4.9 유지 중입니다 - 훌륭합니다!"
  ]
}
```

#### 1️⃣2️⃣ 관리자: 오더 통계

```
엔드포인트: GET /orders/analytics
설명: 관리자가 전체 오더 통계를 조회

쿼리:
  ?start_date=2025-12-01
  &end_date=2025-12-31
  &group_by=daily|weekly|monthly

응답:
{
  "total_orders": 125,
  "completed_orders": 120,
  "completion_rate": 96,
  "total_revenue": 7500000,
  "platform_fees": 750000,
  "daily_breakdown": [
    {
      "date": "2025-12-01",
      "orders": 5,
      "revenue": 300000,
      "top_driver": "drv-12345"
    }
  ],
  "peak_hours": ["09:00-11:00", "14:00-16:00"],
  "most_popular_route": "강남→성남"
}
```

---

## Part 3: React Native & Next.js 화면

### 📱 "화면 (Screen/Page)"란?

```
쉽게 말해서: 앱이나 웹에서 사용자가 보는 화면

비유:
  책의 페이지처럼, 각 화면이 특정 기능을 담당함
  
예:
  기사 앱:
    1. 로그인 화면
    2. 오더 목록 화면
    3. 오더 상세 화면
    4. 상태 업데이트 화면
    
  관리자 웹:
    1. 로그인 페이지
    2. 오더 등록 페이지
    3. 오더 목록 페이지
    4. 정산 보기 페이지
```

---

### 📱 Driver App (기사 앱) - React Native

#### 화면 1️⃣: LoginScreen (로그인)

```
목적: 기사가 앱에 로그인

구성 요소:
  ┌─────────────────────┐
  │   🚚 배송매칭앱     │
  │                     │
  │  전화번호           │
  │  [010-1234-5678]    │
  │  인증받기           │  ← 문자 인증
  │  또는 이메일 로그인 │
  │                     │
  │  로그인             │
  └─────────────────────┘

기능:
  ✅ 전화번호 입력 + SMS 인증
  ✅ 이메일/비밀번호 로그인
  ✅ 회원가입 링크
  ✅ Firebase Auth 연동

우위 기능:
  - 생체 인식 로그인 (지문/얼굴)
  - SNS 로그인 (카카오, 네이버)
```

#### 화면 2️⃣: OrderListScreen (오더 목록)

```
목적: 기사가 수락 가능한 오더를 보기

구성:
  ┌─────────────────────┐
  │ 🔍 필터 & 정렬      │  ← 거리순, 운임순
  ├─────────────────────┤
  │ 🔴 [거리 3km]       │
  │ 강남 → 서초          │
  │ 운임: 50,000원       │
  │ 픽업: 11:30까지     │
  │ ⭐ 4.8 (화주평점)    │  ← 우위: 화주 평점
  │ 입찰하기 | 상세보기 │
  ├─────────────────────┤
  │ 🔴 [거리 12km]      │
  │ 강남 → 성남          │
  │ 운임: 60,000원       │
  │ ...                 │
  └─────────────────────┘

기능:
  ✅ 오더 목록 (status=posted)
  ✅ 거리순 / 운임순 정렬
  ✅ 지역별 필터링
  ✅ 실시간 스크롤 새로고침

우위 기능:
  - 화주의 평점 표시
  - AI 추천도 (Match Score)
  - 지도에서 위치 표시
  - 실시간 입찰 현황 (몇 명이 입찰했는지)
```

#### 화면 3️⃣: OrderDetailScreen (오더 상세)

```
목적: 특정 오더의 상세 정보를 보기

구성:
  ┌─────────────────────┐
  │ 오더 ID: #001       │
  ├─────────────────────┤
  │ 📍 픽업             │
  │ 서울 강남구 테헤란로│
  │ 박화주 010-9999-8888
  │                     │
  │ 📍 배송             │
  │ 경기 성남시 판교로  │
  │ 이수령 010-7777-6666
  ├─────────────────────┤
  │ 화물: 건설자재      │
  │ 무게: 2.0톤         │
  │ 필요: 지게차        │
  ├─────────────────────┤
  │ 운임: 60,000원      │
  │ 수수료: 6,000원     │
  │ 실수령: 54,000원 ✓  │
  ├─────────────────────┤
  │ 입찰 (내 가격 제시) │  ← 우위: 입찰 기능
  │ 수락 (정가 수락)    │
  └─────────────────────┘

기능:
  ✅ 위치 정보 (지도 표시)
  ✅ 화물 상세
  ✅ 운임 명세 (수수료 투명)
  ✅ 입찰 또는 수락

우위 기능:
  - 화주의 평점 & 리뷰
  - 예상 픽업/배송 시간
  - 지도 경로 표시
  - 입찰 가격 제시 UI
```

#### 화면 4️⃣: MyOrdersScreen (나의 배송)

```
목적: 기사가 할당받은 배송 상태를 관리

탭 1: 현재 배송
  ┌─────────────────────┐
  │ 🟠 배송 중          │
  │ ord-001             │
  │ 강남 → 성남 (진행 중)
  │ 예상 도착: 14:30    │
  ├─────────────────────┤
  │ 📍 현재 위치        │
  │ [지도]              │
  │ 강남대로 교차로     │
  │ 8.5km 남았습니다    │
  ├─────────────────────┤
  │ [픽업 완료]  [배송완료]
  └─────────────────────┘

탭 2: 오늘 완료
  ┌─────────────────────┐
  │ ✅ ord-001          │
  │ 오전 11:45 배송완료 │
  │ 사진 O | 서명 O     │
  │ 운임: 50,000원      │
  │                     │
  │ ✅ ord-002          │
  │ 오후 13:20 배송완료 │
  │ 사진 O | 서명 O     │
  │ 운임: 55,000원      │
  └─────────────────────┘

기능:
  ✅ 현재 배송 상세
  ✅ 실시간 지도 추적
  ✅ 상태 업데이트 버튼
  ✅ 완료된 배송 기록

우위 기능:
  - 실시간 위치 추적
  - ETA 자동 계산
  - 배송 인증 (사진 + 서명)
  - 증명서 저장
```

#### 화면 5️⃣: StatusUpdateScreen (상태 업데이트)

```
목적: 배송의 4단계 상태를 업데이트

단계별 UI:
  1️⃣ 픽업 준비 상태
     ┌──────────────────┐
     │ 픽업 장소 도착?  │
     │                  │
     │ [픽업 완료]      │  ← 버튼 클릭
     └──────────────────┘

  2️⃣ 배송 진행 중
     ┌──────────────────┐
     │ 배송 진행 중...  │
     │ 배송지 도착      │
     │                  │
     │ [배송 완료]      │  ← 버튼 클릭
     └──────────────────┘

  3️⃣ 배송 완료
     ┌──────────────────┐
     │ 배송 증명 업로드 │
     │                  │
     │ 📷 사진 선택     │
     │ 📷 사진 선택     │
     │ ✍️  서명         │
     │                  │
     │ [완료 확인]      │  ← 최종 버튼
     └──────────────────┘

기능:
  ✅ 4단계 상태 버튼
  ✅ 사진 촬영/선택
  ✅ 전자 서명
  ✅ 메모 작성

우위 기능:
  - 다중 사진 업로드
  - GPS 위치 자동 기록
  - 배송 시간 자동 기록
  - 서명 패드
```

#### 화면 6️⃣: ProofUploadScreen (증명서 업로드)

```
목적: 배송 증명 (사진 + 서명) 업로드

UI:
  ┌────────────────────┐
  │ 배송 증명 업로드   │
  ├────────────────────┤
  │ 📷 픽업 사진       │
  │ [카메라] [갤러리]  │
  │ [미리보기]         │
  │                    │
  │ 📷 배송 사진       │
  │ [카메라] [갤러리]  │
  │ [미리보기]         │
  │                    │
  │ ✍️ 수령자 서명     │
  │ [서명 그리기]      │
  │ [초기화] [완료]    │
  │                    │
  │ 수령자 성명        │
  │ [이수령         ]  │
  │                    │
  │ [업로드 완료]      │
  └────────────────────┘

기능:
  ✅ 다중 사진 촬영
  ✅ 갤러리에서 선택
  ✅ 전자 서명 (터치 입력)
  ✅ 수령자 이름 입력

우위 기능:
  - 사진 압축 (업로드 속도)
  - 타임스탬프 자동 기록
  - GPS 위치 자동 태깅
  - 클라우드 업로드 진행 표시
```

#### 화면 7️⃣: IncomeScreen (수입 요약)

```
목적: 기사가 실시간 수입을 확인

UI:
  ┌────────────────────┐
  │ 💰 수입 현황       │
  ├────────────────────┤
  │ 오늘               │
  │ 5건 완료           │
  │ 💵 300,000원       │
  │ 평균: 60,000원     │
  │                    │
  │ 이번 주            │
  │ 25건 완료          │
  │ 💵 1,500,000원     │
  │ 일평균: 300,000원  │
  │                    │
  │ 이번 달            │
  │ 95건 완료          │
  │ 💵 5,700,000원     │
  │ 예상 최종: 5,950,000원
  ├────────────────────┤
  │ 💡 인사이트        │  ← 우위 기능
  │ • 금요일 오후     │
  │   최고 수익 시간  │
  │ • 강남 지역에서   │
  │   평균 70,000원   │
  │ • 평점 4.9 유지!  │
  └────────────────────┘

기능:
  ✅ 일/주/월 수입 요약
  ✅ 평균 운임 표시
  ✅ 완료한 배송 건수

우위 기능:
  - AI 인사이트 (최고 수익 시간)
  - 지역별 평균 운임
  - 평점 현황
  - 예상 월간 수익
```

---

### 🌐 Admin Web (관리자 웹) - Next.js

#### 페이지 1️⃣: LoginPage (/auth/login)

```
목적: 관리자 로그인

UI:
  ┌──────────────────────┐
  │   🚚 배송 관리 시스템 │
  │                      │
  │  관리자 로그인       │
  │                      │
  │  이메일              │
  │  [admin@freight.com] │
  │                      │
  │  비밀번호            │
  │  [••••••••••]        │
  │                      │
  │  □ 로그인 유지       │
  │                      │
  │  [로그인]            │
  │                      │
  │  비밀번호 찾기       │
  └──────────────────────┘

기능:
  ✅ 이메일/비밀번호 로그인
  ✅ Firebase Auth 연동
  ✅ 세션 유지

우위 기능:
  - 2FA (2단계 인증)
  - 로그인 기록 추적
```

#### 페이지 2️⃣: DashboardPage (/)

```
목적: 관리자 대시보드 (전체 요약)

UI:
  ┌────────────────────────────────────┐
  │ 📊 배송 관리 대시보드               │
  ├────────────────────────────────────┤
  │                                    │
  │ 📈 오늘의 요약                     │
  │ ┌──────────────────────────────┐  │
  │ │ 오더 등록: 15건              │  │
  │ │ 완료: 12건                   │  │
  │ │ 진행 중: 3건                 │  │
  │ │ 취소: 0건                    │  │
  │ │                              │  │
  │ │ 수익: 900,000원              │  │
  │ │ 운전자 정산: 810,000원       │  │
  │ │ 플랫폼 수수료: 90,000원      │  │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 🗺️  실시간 배송 지도               │
  │ ┌──────────────────────────────┐  │
  │ │    [지도]                    │  │
  │ │  🟢 진행 중: 3대             │  │  ← 우위: 실시간 추적
  │ │  🔴 대기 중: 5대             │  │
  │ │  🟡 픽업 중: 4대             │  │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 📋 최근 오더                       │
  │ ┌──────────────────────────────┐  │
  │ │ ord-001: 배송 완료 ✅        │  │
  │ │ ord-002: 진행 중 🟠          │  │
  │ │ ord-003: 픽업 중 🟡          │  │
  │ │ ord-004: 할당 대기 ⏳         │  │
  │ │ ord-005: 할당 대기 ⏳         │  │
  │ └──────────────────────────────┘  │
  │                                    │
  └────────────────────────────────────┘

기능:
  ✅ 오늘 통계
  ✅ 최근 오더 미리보기
  ✅ 기본 메트릭

우위 기능:
  - 실시간 지도 추적
  - 상태별 색상 구분
  - 수익 현황
```

#### 페이지 3️⃣: OrderListPage (/orders)

```
목적: 모든 오더를 목록으로 보기

UI:
  ┌────────────────────────────────────┐
  │ 📋 오더 관리                       │
  ├────────────────────────────────────┤
  │ [새 오더 등록] [필터] [검색]        │
  │                                    │
  │ 상태: ○ 모두 ○ 대기 ○ 진행 ○ 완료│
  │ 날짜: [2025-12-01] ~ [2025-12-31] │
  │                                    │
  │ 오더 ID | 출발 → 도착 | 운임 | 상태│
  │────────────────────────────────────│
  │ ord-001| 강남→성남 | 50,000| ✅ 완료 │
  │ ord-002| 서초→강북 | 60,000| 🟠 배송중
  │ ord-003| 강남→경기 | 70,000| 🟡 픽업중
  │ ord-004| 인천→서울 | 55,000| ⏳ 할당대
  │ ord-005| 강서→강동 | 65,000| ⏳ 할당대
  │                                    │
  │ [< 이전] 1 2 3 4 5 [다음 >]        │
  └────────────────────────────────────┘

기능:
  ✅ 오더 목록 조회
  ✅ 상태별 필터링
  ✅ 기간별 검색
  ✅ 페이징

우위 기능:
  - 빠른 상태 변경 (드래그)
  - 대량 작업 (체크박스)
  - 실시간 상태 업데이트
  - 엑셀 다운로드
```

#### 페이지 4️⃣: OrderCreatePage (/orders/new)

```
목적: 새로운 오더를 등록

UI:
  ┌────────────────────────────────────┐
  │ ➕ 새 오더 등록                    │
  ├────────────────────────────────────┤
  │                                    │
  │ 📍 픽업 정보                       │
  │ ┌──────────────────────────────┐  │
  │ │ 주소: [강남역 2번 출구    ]  │  │
  │ │ 위도/경도: [자동 검색]    ▼  │  │
  │ │ 연락처: [박화주        ]      │  │
  │ │ 전화: [010-9999-8888    ]     │  │
  │ │ 픽업 마감: [12:00      ] ▼    │  │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 📍 배송 정보                       │
  │ ┌──────────────────────────────┐  │
  │ │ 주소: [성남역 1번 출구    ]  │  │
  │ │ 위도/경도: [자동 검색]    ▼  │  │
  │ │ 연락처: [이수령        ]      │  │
  │ │ 전화: [010-7777-6666    ]     │  │
  │ │ 배송 마감: [16:00      ] ▼    │  │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 📦 화물 정보                       │
  │ ┌──────────────────────────────┐  │
  │ │ 설명: [건설자재 (모래, 시멘트)] │
  │ │ 무게: [2.0        ] 톤         │
  │ │ 부피: [8          ] m³         │
  │ │ 차종: [2.5톤      ] ▼         │
  │ │ 특수사항: ☐지게차 ☐덮개      │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 💰 운임 설정                       │
  │ ┌──────────────────────────────┐  │
  │ │ 기본 운임: [60,000    ] 원    │  │
  │ │ 수수료율: [10        ] %      │  │
  │ │ 계산된 수수료: 6,000원        │  │
  │ │ 운전자 실수령: 54,000원 ✓    │  │
  │ │ 결제 방식: [이체    ] ▼       │  │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 📝 추가 메모                       │
  │ [특별한 요청사항이 있으신가요?]    │
  │ [                             ]   │
  │                                    │
  │ [등록] [취소]                      │
  └────────────────────────────────────┘

기능:
  ✅ 주소 입력 + 지도 검색
  ✅ 화물 정보 입력
  ✅ 운임 자동 계산
  ✅ 수수료 투명 표시

우위 기능:
  - 주소 자동완성 (지도 API)
  - 거리 기반 운임 제안
  - 기본값 저장 (자주 가는 곳)
  - 실시간 유효성 검사
```

#### 페이지 5️⃣: OrderDetailPage (/orders/[id])

```
목적: 특정 오더의 상세 정보와 관리

UI:
  ┌────────────────────────────────────┐
  │ 📋 오더 #001 상세                  │
  ├────────────────────────────────────┤
  │                                    │
  │ 상태: [created ▼] [저장]           │  ← 상태 변경
  │ 생성: 2025-12-10 10:00            │
  │ 업데이트: 2025-12-10 11:30        │
  │                                    │
  │ 📍 픽업                           │
  │ 강남역 2번 출구                    │
  │ 박화주 010-9999-8888              │
  │ 마감: 2025-12-10 12:00            │
  │                                    │
  │ 📍 배송                           │
  │ 성남역 1번 출구                    │
  │ 이수령 010-7777-6666              │
  │ 마감: 2025-12-10 16:00            │
  │                                    │
  │ 📦 화물                           │
  │ 건설자재 (모래, 시멘트)            │
  │ 무게: 2.0톤, 부피: 8m³            │
  │                                    │
  │ 💰 운임 내역                       │
  │ 기본 운임: 60,000원                │
  │ 수수료(10%): 6,000원               │
  │ 운전자 수령: 54,000원 ✓            │
  │                                    │
  │ 👨‍🚗 할당 기사                     │
  │ 김기사 (drv-12345)                │
  │ 평점: 4.8 (45개 후기)              │
  │ 차량: 현대 포터 2.5톤              │
  │ 현재 위치: 강남대로 교차로         │
  │                                    │
  │ 🗺️  실시간 추적                   │  ← 우위: 지도 표시
  │ ┌──────────────────────────────┐  │
  │ │ [지도 - 배송 경로 표시]      │  │
  │ │ ├─ 출발지 (강남)             │  │
  │ │ ├─ 현위치 (강남대로)         │  │
  │ │ └─ 목적지 (성남)             │  │
  │ │ ETA: 14:30 (예상 도착)       │  │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 📸 배송 증명                       │  ← 우위: 증명서
  │ ┌──────────────────────────────┐  │
  │ │ 픽업 사진: [보기]            │  │
  │ │ 배송 사진: [보기]            │  │
  │ │ 서명: [보기]                 │  │
  │ │ 업로드: 2025-12-10 14:20    │  │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 📋 상태 변경 로그                  │
  │ ├─ 10:00 created (관리자)         │
  │ ├─ 10:05 posted (시스템)          │
  │ ├─ 10:15 assigned (김기사 수락)   │
  │ ├─ 11:45 pickup_completed         │
  │ ├─ 13:20 in_transit               │
  │ └─ 14:20 completed (사진 업로드)  │
  │                                    │
  │ 💬 분쟁/메모                       │  ← 우위: 분쟁 추적
  │ [분쟁 없음]                        │
  │                                    │
  │ [메모 추가] [기사에게 전송]        │
  │                                    │
  │ [배송 완료 처리] [취소]            │
  └────────────────────────────────────┘

기능:
  ✅ 상태 변경
  ✅ 기사 정보
  ✅ 운임 명세
  ✅ 상태 변경 로그
  ✅ 메모

우위 기능:
  - 실시간 지도 추적
  - 배송 증명 (사진/서명)
  - 분쟁 기록
  - 상태 변경 히스토리
```

#### 페이지 6️⃣: SettlementsPage (/settlements)

```
목적: 기사별 월간 정산 확인

UI:
  ┌────────────────────────────────────┐
  │ 💳 정산 관리                       │
  ├────────────────────────────────────┤
  │                                    │
  │ 정산 기간: [2025-12] ▼             │
  │                                    │
  │ 기사 | 배송 | 총 수익 | 수수료 | 실수령
  │────────────────────────────────────│
  │ 김기사 | 25 | 1,500,000 | 150,000 | 1,350,000
  │ 이기사 | 18 | 1,080,000 | 108,000 | 972,000
  │ 박기사 | 20 | 1,200,000 | 120,000 | 1,080,000
  │ 최기사 | 15 | 900,000   | 90,000  | 810,000
  │ 장기사 | 22 | 1,320,000 | 132,000 | 1,188,000
  │                                    │
  │ [기사 상세 ▼]                      │
  │                                    │
  │ 총합: 100배송 | 6,000,000원 수익 │
  │      정산예정: 5,400,000원        │
  │      플랫폼수수료: 600,000원      │
  │                                    │
  │ [정산 실행] [엑셀 다운로드]        │
  └────────────────────────────────────┘

기능:
  ✅ 월별 정산 조회
  ✅ 기사별 명세
  ✅ 세금 계산
  ✅ 엑셀 다운로드

우위 기능:
  - Fast Pay 현황
  - 세금 자동 계산 (VAT, 소득세)
  - 세금 계산서 생성
  - 정산 분석 차트
```

#### 페이지 7️⃣: AnalyticsPage (/analytics)

```
목적: 전체 통계 및 분석 (우위 기능)

UI:
  ┌────────────────────────────────────┐
  │ 📊 분석 & 통계                     │
  ├────────────────────────────────────┤
  │                                    │
  │ 기간: [2025-12-01] ~ [2025-12-31] │
  │                                    │
  │ 📈 오더 통계                       │
  │ ┌──────────────────────────────┐  │
  │ │ 전체: 100건                  │  │
  │ │ 완료: 96건 (96%)             │  │
  │ │ 취소: 4건 (4%)               │  │
  │ │ 평균 완료시간: 2시간 30분    │  │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 💰 수익 분석                       │
  │ ┌──────────────────────────────┐  │
  │ │ 총 수익: 6,000,000원         │  │
  │ │ 플랫폼 수수료: 600,000원     │  │
  │ │ 운전자 정산: 5,400,000원     │  │
  │ │ 일평균: 200,000원            │  │
  │ └──────────────────────────────┘  │
  │                                    │
  │ 📊 차트들                          │
  │ - 일별 오더 수 추이                │
  │ - 일별 수익 추이                   │
  │ - 시간대별 오더 분포               │
  │ - 지역별 오더 분포                 │
  │ - 차종별 평균 운임                 │
  │                                    │
  │ 👥 기사 분석                       │
  │ - 기사별 배송 건수                 │
  │ - 기사별 평점 분포                 │
  │ - 기사별 선호 지역                 │
  │                                    │
  │ [리포트 생성] [이메일 발송]        │
  └────────────────────────────────────┘

기능:
  ✅ 기간별 통계
  ✅ 차트 시각화
  ✅ 기사별 분석

우위 기능:
  - AI 인사이트 ("수요일 오후가 최고 시간")
  - 트렌드 예측
  - 리포트 자동 생성
  - 슬랙/이메일로 자동 발송
```

---

## Part 4: 코드 스니펫 설명

### 📝 "코드 스니펫"이란?

```
쉽게 말해서: 자주 사용되는 코드의 "복사-붙여넣기" 템플릿

비유:
  "계란말이 만드는 법" 레시피처럼
  자주 하는 작업의 단계별 지침

예:
  "Firestore에서 오더 가져오기" 스니펫:
  const getOrder = async (orderId) => {
    const docRef = doc(db, "orders", orderId);
    const docSnap = await getDoc(docRef);
    return docSnap.data();
  };
  
  → 매번 작성하지 않고 복사-붙여넣기!
```

---

### 🔤 "TypeScript"란?

```
쉽게 말해서: JavaScript의 "더 안전한 버전"

JavaScript:
  let user = { name: "Kim", age: 30 };
  user.email = "kim@example.com";  // 아무 타입이나 가능
  // 나중에 버그 발생 가능

TypeScript:
  interface User {
    name: string;
    age: number;
    email: string;  // string만 가능
  }
  let user: User = { name: "Kim", age: 30, email: "kim@example.com" };
  user.email = 123;  // ❌ 에러! email은 string이어야 함
  
장점:
  - 버그를 미리 잡을 수 있음
  - 코드가 더 명확해짐
  - 큰 프로젝트에 안전함
```

---

### 🐍 "Python (Cloud Functions)"

```
역할: 배송 오더를 생성하고, 기사를 자동 배치하고, FCM 푸시를 보냄

필요한 스니펫들:
1. Firestore에 오더 저장
2. 최적의 기사 찾기 (자동 배차)
3. FCM 푸시 알림 보내기
4. 정산 계산
5. 에러 처리
```

---

### ✅ "TypeScript (React Native & Next.js)"

```
역할: UI에서 데이터를 받아서 Firestore에 저장하고, 화면에 표시

필요한 스니펫들:
1. Firestore 데이터 구독 (listener)
2. API 호출 (fetch)
3. 상태 관리 (useState, useReducer)
4. 폼 검증
5. 에러 처리
6. 로딩 상태
```

---

## Part 5: 다음 단계

위의 모든 정보를 바탕으로 Custom Skill을 만들 준비가 되었습니다!

이제 이 문서를 바탕으로:
1. ✅ Firestore 스키마 (7개 컬렉션)
2. ✅ API 엔드포인트 (12개)
3. ✅ React Native 화면 (7개)
4. ✅ Next.js 페이지 (7개)
5. ✅ 코드 스니펫 (Python + TypeScript)

을 모두 포함한 **Custom Skill**을 생성합니다!
