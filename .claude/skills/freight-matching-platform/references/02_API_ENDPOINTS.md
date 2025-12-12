# 02_API_ENDPOINTS.md - REST API Specifications

## Phase 1 API Endpoints (12개)

### 오더 관련

#### 1. POST /orders - 오더 생성 (관리자)
```
엔드포인트: POST /api/v1/orders
설명: 관리자가 새로운 배송 오더를 생성

요청:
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

응답:
{
  "order_id": "ord-20251210-001",
  "status": "created",
  "created_at": "2025-12-10T10:00:00Z",
  "platform_fee": 6000,
  "driver_earnings": 54000,
  "total_amount": 60000
}

상태 코드: 201 Created
```

#### 2. GET /orders/available - 이용 가능한 오더 (기사)
```
엔드포인트: GET /api/v1/orders/available
설명: 기사가 수락 가능한 오더 목록

쿼리 매개변수:
  ?status=posted
  &vehicle_type=2.5톤 (선택)
  &location_lat=37.4979 (선택)
  &location_lng=126.8629 (선택)
  &max_distance=50 (선택, km)
  &sort=nearest (가까운 순) | earnings (운임 높은 순)

응답:
{
  "orders": [
    {
      "order_id": "ord-1",
      "cargo_description": "건설자재",
      "base_amount": 60000,
      "driver_earnings": 54000,
      "pickup_address": "서울 강남구...",
      "delivery_address": "경기 성남시...",
      "distance_from_you": 12,
      "estimated_pickup_time": "11:50",
      "rating": 4.8
    }
  ],
  "total_count": 5
}

상태 코드: 200 OK
```

#### 3. GET /orders/{order_id} - 오더 상세 조회
```
엔드포인트: GET /api/v1/orders/{order_id}
설명: 특정 오더의 상세 정보 조회

응답:
{
  "order_id": "ord-1",
  "status": "posted",
  "pickup": { ... },
  "delivery": { ... },
  "cargo": { ... },
  "pricing": {
    "base_amount": 60000,
    "platform_fee": 6000,
    "driver_earnings": 54000,
    "total_amount": 60000
  },
  "assigned_driver_id": null,
  "created_at": "2025-12-10T10:00:00Z",
  "events": [ ... ]
}

상태 코드: 200 OK
```

#### 4. POST /orders/{order_id}/accept - 오더 수락 (기사)
```
엔드포인트: POST /api/v1/orders/{order_id}/accept
설명: 기사가 오더를 수락

요청:
{
  "driver_id": "drv-12345"
}

응답:
{
  "order_id": "ord-1",
  "status": "assigned",
  "assigned_driver_id": "drv-12345",
  "assigned_at": "2025-12-10T10:15:00Z"
}

상태 코드: 200 OK
```

#### 5. PUT /orders/{order_id}/status - 상태 업데이트
```
엔드포인트: PUT /api/v1/orders/{order_id}/status
설명: 배송 상태를 업데이트

요청:
{
  "status": "pickup_completed" | "in_transit" | "completed",
  "notes": "픽업 완료, 화물 확인됨"
}

응답:
{
  "order_id": "ord-1",
  "status": "pickup_completed",
  "updated_at": "2025-12-10T11:45:00Z"
}

상태 코드: 200 OK
```

#### 6. POST /orders/{order_id}/proofs - 배송 증명 업로드
```
엔드포인트: POST /api/v1/orders/{order_id}/proofs
설명: 배송 증명 사진 및 서명 업로드

요청:
  Content-Type: multipart/form-data
  
  - pickup_photo: [image file]
  - delivery_photo: [image file]
  - recipient_signature: [image file]
  - recipient_name: "이수령"

응답:
{
  "proof_id": "proof-1",
  "pickup_photo_url": "gs://bucket/.../pickup.jpg",
  "delivery_photo_url": "gs://bucket/.../delivery.jpg",
  "signature_url": "gs://bucket/.../signature.jpg",
  "uploaded_at": "2025-12-10T14:20:00Z"
}

상태 코드: 201 Created
```

### 정산 관련

#### 7. GET /drivers/{driver_id}/settlements/{month} - 월간 정산 조회
```
엔드포인트: GET /api/v1/drivers/{driver_id}/settlements/{month}
설명: 기사가 월간 정산 내역을 조회

쿼리:
  ?month=202512 (YYYYMM 형식)
  &detailed=true (선택)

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
  "payment": {
    "status": "completed",
    "payment_date": "2026-01-05",
    "payment_amount": 1350000
  }
}

상태 코드: 200 OK
```

### 기사 관련

#### 8. GET /drivers/{driver_id} - 기사 프로필 조회
```
엔드포인트: GET /api/v1/drivers/{driver_id}
설명: 기사 프로필 정보 조회

응답:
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
  "ratings": {
    "average_rating": 4.8,
    "total_reviews": 45
  },
  "stats": {
    "total_deliveries": 450,
    "completion_rate": 98.5
  }
}

상태 코드: 200 OK
```

#### 9. PUT /drivers/{driver_id} - 기사 프로필 수정
```
엔드포인트: PUT /api/v1/drivers/{driver_id}
설명: 기사 프로필 정보 수정

요청:
{
  "preferred_zones": ["강남", "서초", "송파"],
  "vehicle": {
    "plate_number": "서울456나1234"
  }
}

응답:
{
  "driver_id": "drv-12345",
  "updated_at": "2025-12-10T10:00:00Z"
}

상태 코드: 200 OK
```

#### 10. POST /drivers/{driver_id}/location - 실시간 위치 업데이트
```
엔드포인트: POST /api/v1/drivers/{driver_id}/location
설명: 기사의 실시간 위치를 업데이트

요청:
{
  "lat": 37.4979,
  "lng": 126.8629,
  "accuracy": 10,
  "speed": 45
}

응답:
{
  "status": "location_updated",
  "timestamp": "2025-12-10T14:30:00Z"
}

상태 코드: 200 OK
```

### 통계/분석 관련

#### 11. GET /drivers/{driver_id}/dashboard - 기사 수입 대시보드
```
엔드포인트: GET /api/v1/drivers/{driver_id}/dashboard
설명: 기사가 실시간 수입을 확인

응답:
{
  "today": {
    "deliveries_completed": 5,
    "earnings": 300000,
    "avg_per_delivery": 60000
  },
  "this_week": {
    "deliveries": 25,
    "earnings": 1500000,
    "avg_per_day": 300000
  },
  "this_month": {
    "deliveries": 95,
    "earnings": 5700000,
    "avg_per_day": 190000
  },
  "insights": [
    "금요일 오후 1-3시가 최고 수익 시간입니다",
    "강남 지역에서 평균 70,000원 수익이 나옵니다"
  ]
}

상태 코드: 200 OK
```

#### 12. GET /orders/analytics - 관리자 통계
```
엔드포인트: GET /api/v1/orders/analytics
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
      "revenue": 300000
    }
  ],
  "peak_hours": ["09:00-11:00", "14:00-16:00"]
}

상태 코드: 200 OK
```

---

## Phase 2 추가 API 엔드포인트 (8개)

### 신용 점수 관련

#### 13. GET /drivers/{driver_id}/credit-score
```
엔드포인트: GET /api/v1/drivers/{driver_id}/credit-score
설명: 운송자의 신용 점수 조회

응답:
{
  "driver_id": "drv-12345",
  "score": 750,
  "grade": "A",
  "last_calculated": "2025-12-01",
  "calculation_details": {
    "on_time_rate": 98.5,
    "quality_score": 90,
    "dispute_rate": 0,
    "payment_timeliness": 100
  }
}

상태 코드: 200 OK
```

#### 14. GET /drivers/{driver_id}/credit-history
```
엔드포인트: GET /api/v1/drivers/{driver_id}/credit-history
설명: 신용 점수 변화 추이 조회

응답:
{
  "score_history": [
    { "date": "2025-12-01", "score": 750 },
    { "date": "2025-11-01", "score": 745 },
    { "date": "2025-10-01", "score": 740 }
  ]
}

상태 코드: 200 OK
```

### 재무 관련

#### 15. GET /drivers/{driver_id}/financial-dashboard
```
엔드포인트: GET /api/v1/drivers/{driver_id}/financial-dashboard
설명: 개인 재무 현황

응답:
{
  "this_month": {
    "earnings": 1500000,
    "expenses": 800000,
    "net_income": 700000
  },
  "ytd": {
    "earnings": 15000000,
    "expenses": 8000000,
    "net_income": 7000000
  },
  "tax_estimation": {
    "estimated_income_tax": 180000,
    "estimated_vat": 150000
  }
}

상태 코드: 200 OK
```

#### 16. POST /drivers/{driver_id}/expenses
```
엔드포인트: POST /api/v1/drivers/{driver_id}/expenses
설명: 지출 기록

요청:
{
  "category": "fuel" | "maintenance" | "insurance" | "toll",
  "amount": 50000,
  "description": "서울-인천 왕복 기름값",
  "date": "2025-12-10"
}

응답:
{
  "expense_id": "exp-1",
  "created_at": "2025-12-10T10:00:00Z"
}

상태 코드: 201 Created
```

### Fast Pay (빠른 정산)

#### 17. POST /drivers/{driver_id}/fast-pay
```
엔드포인트: POST /api/v1/drivers/{driver_id}/fast-pay
설명: 빠른 정산 신청

요청:
{
  "settlement_id": "set-202512-drv-12345",
  "accept_fee": true
}

응답:
{
  "fast_pay_id": "fp-1",
  "status": "approved",
  "scheduled_payment_date": "2025-12-17",
  "payout_amount": 1309500,
  "fee_amount": 40500
}

상태 코드: 201 Created
```

---

## Phase 3 추가 API 엔드포인트 (건설 감시)

#### 18. POST /orders/{order_id}/audit-request
```
엔드포인트: POST /api/v1/orders/{order_id}/audit-request
설명: 배송 감시 요청

요청:
{
  "project_id": "proj-001",
  "auditor_role": "건설사" | "구매자" | "입주자",
  "material_type": "철강재",
  "quantity_ordered": 2.0
}

응답:
{
  "audit_request_id": "ar-1",
  "status": "pending",
  "requested_at": "2025-12-10T10:00:00Z"
}

상태 코드: 201 Created
```

#### 19. POST /audits/results
```
엔드포인트: POST /api/v1/audits/results
설명: 감시 결과 업로드

요청:
{
  "order_id": "ord-1",
  "inspector_name": "감시사 홍길동",
  "condition_report": {
    "physical_condition": "good",
    "quantity_match": true,
    "quality_acceptable": true,
    "issues": []
  },
  "photos": ["photo-1.jpg", "photo-2.jpg"],
  "video": "video.mp4"
}

응답:
{
  "audit_id": "audit-1",
  "status": "completed",
  "certificate_url": "gs://bucket/.../certificate.pdf",
  "completed_at": "2025-12-10T14:30:00Z"
}

상태 코드: 201 Created
```

#### 20. GET /projects/{project_id}/audit-report
```
엔드포인트: GET /api/v1/projects/{project_id}/audit-report
설명: 프로젝트 감시 보고서

응답:
{
  "project_id": "proj-001",
  "total_deliveries": 15,
  "audited_deliveries": 14,
  "passed_deliveries": 13,
  "audit_rate": 93,
  "pass_rate": 87,
  "material_breakdown": [
    {
      "material_type": "철강재",
      "quantity": 2.0,
      "status": "passed"
    }
  ]
}

상태 코드: 200 OK
```

---

## 에러 응답 형식

모든 에러 응답은 다음 형식을 따릅니다:

```
{
  "error": {
    "code": "ORDER_NOT_FOUND" | "UNAUTHORIZED" | "INVALID_REQUEST",
    "message": "한글 설명",
    "timestamp": "2025-12-10T10:00:00Z"
  }
}
```

### 공통 HTTP 상태 코드
- 200: OK (성공)
- 201: Created (생성 성공)
- 400: Bad Request (입력 오류)
- 401: Unauthorized (인증 실패)
- 403: Forbidden (권한 부족)
- 404: Not Found (리소스 없음)
- 500: Internal Server Error (서버 오류)
