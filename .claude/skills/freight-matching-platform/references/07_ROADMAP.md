# 🚚 배송 매칭 플랫폼 확장 로드맵
## Phase 1: MVP → Phase 2: 금융 → Phase 3: 생태계

---

## 🎯 최종 비전

```
"개인 운송자도 은행처럼 신용평가를 받고,
 사업자는 실시간 공급망 추적을,
 건설사는 자재 납입 증명을,
 모든 참여자가 투명하고 신뢰도 높은 운송 생태계"
```

---

## 📊 3단계 확장 계획

### Phase 1: MVP (지금 - 4주)

```
목표: "배송 매칭 + 정산" 완성

포함:
  ✅ 기사 앱: 오더 조회/수락/배송
  ✅ 관리자 웹: 오더 생성/관리
  ✅ 정산: 월별 수수료 정산
  ✅ 증명: 사진/서명 저장

데이터 구조:
  - /users, /drivers, /orders, /settlements
  - 기본 필드만 포함
```

### Phase 2: 신용 & 금융 (4주 후 - 12주)

```
목표: "은행급 신용평가 시스템"

추가 기능:
  ✅ 신용 점수 계산 (운송자 신뢰도)
  ✅ 운송자 재무 프로필
  ✅ Fast Pay → 팩토링 연동
  ✅ 은행 API 연동 (부분)

필요한 데이터:
  - 신용 점수 (정시율, 품질, 분쟁 이력)
  - 계약 이력 (얼마나 많은 배송)
  - 재무 데이터 (세금 신고, 소득)
  - 위험 평가 (사고 기록, 불이행)
```

### Phase 3: Audit & 건설 생태계 (12주 후 - 24주)

```
목표: "건설 감시(Audit) 플랫폼"

추가 기능:
  ✅ 건설 프로젝트별 자재 추적
  ✅ 구매자/입주자 검증 (자재 납입 확인)
  ✅ 운송 기록 → 영수증 변환
  ✅ 감시 리포트 자동 생성

필요한 데이터:
  - 프로젝트 정보 (건설사, 주소, 일정)
  - 자재 배송 이력
  - 검증 기록 (사진, 동영상)
  - 감시 리포트
```

---

## 📋 Phase 1 (MVP): Firestore 스키마 확장

### 현재 설계에 추가할 필드들

#### `/users/{uid}` - 신용 데이터 준비

```javascript
{
  // 기본 정보
  uid: "u-12345",
  name: "김기사",
  
  // ← Phase 2: 신용 점수 필드 (미리 준비)
  credit: {
    score: 750,                    // 300-900점 (은행식)
    tier: "platinum" | "gold" | "silver" | "bronze",
    last_updated: timestamp(),
    
    calculation: {
      punctuality_score: 95,       // 시간 준수율
      quality_score: 90,           // 자재 상태 유지율
      dispute_rate: 0,             // 분쟁 건수 (0이 좋음)
      payment_timeliness: 100,     // 정산 수령 시간
      
      // AI 리스크 점수
      risk_score: 5,               // 0-100 (낮을수록 좋음)
      risk_factors: [
        { factor: "vehicle_age", risk: 3, note: "차량 5년차" },
        { factor: "insurance_status", risk: 0, note: "보험 유효" },
        { factor: "accident_history", risk: 2, note: "경미한 사고 1회" }
      ]
    }
  },
  
  // ← Phase 3: 건설 감시 관련
  audit: {
    is_construction_contractor: false,  // 건설사 여부
    projects: ["proj-001", "proj-002"],  // 참여 프로젝트
    audit_rating: 4.8,                   // 감시자 평점
  },
  
  // ← Phase 2: 개인 재무
  finance: {
    connected_bank: null,                // "kbank" | "shinhan" | null
    tax_registration_number: "123-45-67890",
    annual_income_reported: 25000000,    // 작년 신고 소득
    average_monthly_earnings: 2100000,
    
    // MyData 연동 준비 (미래)
    mydata_consent: false,               // MyData 동의 여부
    mydata_connected_at: null,
  }
}
```

#### `/drivers/{driver_id}` - 신용 & 재무 추가

```javascript
{
  driver_id: "drv-12345",
  
  // ← 현재 필드
  vehicle: { ... },
  preferred_zones: [ ... ],
  
  // ← Phase 2: 신용/금융 추가
  credit_profile: {
    // 신용 점수 계산 데이터
    total_completed_deliveries: 450,
    completed_this_month: 25,
    on_time_rate: 98.5,           // %
    quality_issues: 2,             // 품질 문제 건수
    dispute_incidents: 0,          // 분쟁 건수
    cancellation_rate: 1.5,        // %
    
    // 금융 활동
    fast_pay_usage: 5,             // Fast Pay 사용 건수
    fast_pay_total_amount: 250000, // Fast Pay 총액
    average_settlement_delay: 0,   // 정산 지연 (일)
    
    // 신용 등급 (FICO 스타일)
    credit_score: 750,             // 초기: 600, 최대: 900
    credit_grade: "A",             // A (750+), B (650-749), C (550-649), D (450-549), F (-450)
    next_review_date: date("2026-01-15"),
  },
  
  // ← Phase 3: 건설 감시 데이터
  construction_profile: {
    certified_for_construction: true,
    certifications: ["안전교육", "자재 취급"],
    construction_projects_completed: 15,
    audit_passed_rate: 98,         // %
    audit_history: [
      {
        project_id: "proj-001",
        audit_date: date("2025-11-20"),
        status: "passed",
        reviewer: "건설감시사 이름",
        notes: "자재 양호한 상태로 납입"
      }
    ]
  },
  
  // ← Phase 2: 개인 재무 관리
  financial_dashboard: {
    monthly_expenses: {
      fuel: 450000,
      maintenance: 100000,
      insurance: 120000,
      toll: 80000,
      other: 50000,
      total: 800000
    },
    monthly_net_income: 1300000,  // 순수입
    savings_rate: 0.65,            // 저축률
    debt_ratio: 0.15,              // 부채 비율
    
    // 팩토링 이력
    factoring_history: [
      {
        settlement_id: "set-202511-drv-123",
        original_amount: 1350000,
        factoring_date: date("2025-11-28"),
        factoring_amount: 1309500,  // 3% 수수료
        factoring_fee: 40500,
      }
    ]
  }
}
```

#### `/orders/{order_id}` - 감시(Audit) 필드 추가

```javascript
{
  order_id: "ord-20251210-001",
  
  // 기본 필드
  status: "completed",
  pickup: { ... },
  delivery: { ... },
  
  // ← Phase 3: 건설 감시용
  audit_metadata: {
    is_construction_material: true,     // 건설 자재 여부
    project_id: "proj-001",             // 건설 프로젝트 ID
    project_name: "삼성 아파트 신축",
    
    // 감시 요청자 정보
    auditor_role: "건설사" | "구매자" | "입주자" | "감시기관",
    auditor_id: "aud-001",
    audit_request_date: date("2025-12-10"),
    
    // 자재 상세
    material_type: "철강재" | "시멘트" | "목재" | "창문" | "기타",
    quantity_ordered: 2.0,  // 톤
    quantity_delivered: 2.0,
    quantity_verified: 2.0,
    
    // 감시 결과
    audit_status: "pending" | "inspected" | "passed" | "failed",
    audit_completed_at: timestamp(),
    inspector_name: "감시사 홍길동",
    inspection_photos: [
      "gs://bucket/audit/proj-001/ord-001/photo-1.jpg",
      "gs://bucket/audit/proj-001/ord-001/photo-2.jpg",
      "gs://bucket/audit/proj-001/ord-001/photo-3.jpg"
    ],
    inspection_video: "gs://bucket/audit/proj-001/ord-001/video.mp4",
    
    // 감시 결과
    condition_report: {
      physical_condition: "good" | "damaged" | "destroyed",
      quantity_match: true,
      quality_acceptable: true,
      issues: ["일부 포장 손상"],
      recommendations: "포장 개선 필요"
    },
    
    // 증명서 생성
    audit_certificate_url: "gs://bucket/audit/proj-001/ord-001/certificate.pdf",
    certificate_issued_date: date("2025-12-10"),
    certificate_valid_until: date("2026-12-10"),
    
    // 수령자 검증
    recipient_verification: {
      verified_by: "구매자 박지영",
      verified_date: date("2025-12-10"),
      signature_url: "gs://bucket/audit/proj-001/ord-001/signature.jpg",
      consent_given: true  // 감시 기록 활용 동의
    }
  }
}
```

#### `/settlements/{settlement_id}` - 신용 영향

```javascript
{
  settlement_id: "set-202512-drv-12345",
  
  // 기본 정산
  driver_id: "drv-12345",
  period: { ... },
  summary: { ... },
  
  // ← Phase 2: 신용 점수 영향
  credit_impact: {
    // 이 정산이 신용 점수에 미치는 영향
    punctuality_impact: 95,        // 배송 정시율
    quality_impact: 90,            // 품질 평가
    
    // 정산 신뢰도
    on_time_payment: true,         // 정산일에 정확히 받음
    payment_received_date: date("2026-01-05"),
    payment_delay_days: 0,
    
    // 신용 점수 변화
    previous_score: 745,
    new_score: 750,
    score_change: 5,
    
    // 신용 리뷰 (분기/연간)
    is_credit_review_period: false,
    next_credit_review_date: date("2026-03-05")
  },
  
  // ← Phase 2: 세금/재무 정보
  tax_details: {
    gross_income: 1500000,
    vat: 150000,
    net_income: 1350000,
    
    // 소득 누적 (연간)
    ytd_gross_income: 15000000,     // Year-To-Date
    ytd_net_income: 13500000,
    
    // 세무 신고 준비
    tax_form_status: "pending" | "submitted" | "reviewed",
    tax_form_url: "gs://bucket/tax/2025/drv-001/settlement-202512.pdf",
    
    // 통계청/은행 제출용
    is_ready_for_bank_submission: true,
    bank_submission_date: date("2026-01-15")
  }
}
```

#### 새 컬렉션: `/credit_scores/{driver_id}`

```javascript
// 신용 점수 시계열 기록 (은행용)
/credit_scores/drv-12345
{
  driver_id: "drv-12345",
  
  score_history: [
    {
      date: date("2025-12-31"),
      score: 750,
      grade: "A",
      calculation_details: {
        on_time_rate: 98.5,
        quality_score: 90,
        dispute_rate: 0,
        payment_timeliness: 100,
        weight: 40
      },
      factors: [
        { name: "정시 배송율", value: 98.5, weight: 40, impact: 0.3 },
        { name: "품질 평가", value: 90, weight: 30, impact: 0.2 },
        { name: "분쟁 이력", value: 0, weight: 20, impact: 0.1 },
        { name: "결제 신뢰도", value: 100, weight: 10, impact: 0.1 }
      ]
    },
    // ... 월별 기록
  ],
  
  // 은행 신용평가용
  bank_data_export: {
    export_date: date("2025-12-31"),
    export_format: "json",
    export_url: "gs://bucket/bank/2025/drv-001/credit-export.json",
    
    // 은행이 받는 필드
    exported_fields: [
      "score",
      "grade",
      "on_time_rate",
      "average_monthly_earnings",
      "dispute_rate",
      "payment_timeliness",
      "construction_rating"
    ]
  }
}
```

#### 새 컬렉션: `/projects` (건설 프로젝트)

```javascript
/projects/proj-001
{
  project_id: "proj-001",
  
  // 프로젝트 기본
  name: "삼성 타운 신축",
  address: "서울시 강남구 테헤란로 100",
  
  // 건설사 정보
  contractor: {
    id: "con-001",
    name: "대한건설",
    registration_number: "123-45-67890"
  },
  
  // 구매자/발주자
  buyer: {
    name: "삼성물산",
    email: "procurement@samsung.com"
  },
  
  // 프로젝트 일정
  schedule: {
    start_date: date("2025-01-01"),
    end_date: date("2027-12-31"),
    material_delivery_period: {
      start: date("2025-03-01"),
      end: date("2027-11-01")
    }
  },
  
  // 자재 배송 기록 (링크)
  material_deliveries: [
    {
      order_id: "ord-001",
      material_type: "철강재",
      quantity: 2.0,
      delivery_date: date("2025-12-10"),
      audit_status: "passed"
    },
    // ...
  ],
  
  // 감시 현황
  audit_summary: {
    total_deliveries: 15,
    audited_deliveries: 14,
    passed_deliveries: 13,
    failed_deliveries: 1,
    audit_rate: 93,  // %
    pass_rate: 87    // %
  },
  
  // 프로젝트 보고서
  project_report: {
    generated_date: date("2025-12-31"),
    report_url: "gs://bucket/reports/proj-001/audit-report-2025.pdf",
    
    // 입주자용 보증 문서
    resident_verification_certificate: {
      certificate_url: "gs://bucket/reports/proj-001/resident-cert.pdf",
      issued_date: date("2025-12-31"),
      verified_by: "감시기관 OOO",
      materials_verified: 15,
      materials_passed: 13,
      overall_status: "대부분 양호, 1건 부분 개선 필요"
    }
  }
}
```

#### 새 컬렉션: `/audit_logs` (감시 기록)

```javascript
/audit_logs/audit-001
{
  audit_id: "audit-001",
  
  // 감시 요청
  order_id: "ord-001",
  project_id: "proj-001",
  
  // 감시자
  auditor: {
    id: "aud-001",
    name: "감시사 홍길동",
    license_number: "감시-2025-001",
    certification: "한국감시협회"
  },
  
  // 감시 프로세스
  audit_timeline: {
    request_date: date("2025-12-10T10:00:00Z"),
    scheduled_date: date("2025-12-10T14:00:00Z"),
    started_at: date("2025-12-10T14:15:00Z"),
    completed_at: date("2025-12-10T14:45:00Z"),
    duration_minutes: 30
  },
  
  // 감시 결과
  findings: {
    material_condition: "good",
    quantity_verification: { ordered: 2.0, received: 2.0, match: true },
    quality_assessment: {
      packaging_condition: "good",
      damage_assessment: "none",
      storage_conditions: "proper",
      expiry_dates: "valid"
    }
  },
  
  // 증명 자료
  evidence: {
    photos: [
      {
        url: "gs://bucket/...",
        timestamp: timestamp(),
        description: "포장 상태 - 상부"
      }
    ],
    video: {
      url: "gs://bucket/...",
      duration: 300,  // 초
      timestamp: timestamp()
    },
    gps_location: { lat: 37.4979, lng: 126.8629 }
  },
  
  // 결과 문서
  documents: {
    audit_report: "gs://bucket/reports/audit-001.pdf",
    certificate: "gs://bucket/certs/audit-001.pdf",
    
    // 블록체인 해시 (위변조 방지)
    blockchain_hash: "0x1234567890abcdef",
    blockchain_timestamp: timestamp()
  }
}
```

---

## 🔌 Phase 2/3 추가 API 엔드포인트

### 신용 점수 관련

```
GET /drivers/{driver_id}/credit-score
  → 운송자의 신용 점수 조회

GET /drivers/{driver_id}/credit-history
  → 신용 점수 변화 추이

POST /credit-scores/calculate
  → 신용 점수 재계산 (월별)

GET /drivers/{driver_id}/bank-export
  → 은행 제출용 신용 데이터
```

### 재무 관리 관련

```
GET /drivers/{driver_id}/financial-dashboard
  → 개인 재무 현황

POST /drivers/{driver_id}/expenses
  → 지출 기록

GET /drivers/{driver_id}/income-tax-report
  → 소득세 신고용 리포트
```

### 건설 감시 관련

```
POST /orders/{order_id}/audit-request
  → 감시 요청

POST /orders/{order_id}/audit-result
  → 감시 결과 입력

GET /projects/{project_id}/audit-report
  → 프로젝트 감시 보고서

GET /projects/{project_id}/resident-certificate
  → 입주자 확인서
```

---

## 🏛️ 외부 연동 (미래)

### 은행 API

```
목표: "은행이 우리 플랫폼에서 신용 점수를 가져가기"

구현:
  1. 운송자가 "은행 API 연동 동의"
  2. 우리가 월별로 credit_scores 생성
  3. 은행이 API로 접근: GET /bank-api/credit/{driver_id}
  4. 은행이 자동으로 신용평가에 반영

단계:
  Phase 1: 수동 데이터 전달 (엑셀)
  Phase 2: API 연동 (자동)
  Phase 3: 실시간 연동 (블록체인)
```

### MyData 연동 (미래)

```
목표: "운송자의 은행 계좌 데이터를 가져와서 재무 분석"

현실:
  - 개인이 쉽게 접근 불가
  - 보안/규제 문제 많음
  - 대신 "운송자 자체 기록" 활용

대안:
  ✅ 운송자가 수동으로 입력 (지출, 세금 기록)
  ✅ 은행 API로 구분 가능 (거래 조회)
  ✅ 정산 데이터 활용 (수입)
```

### 감시 기관 연동 (미래)

```
목표: "제3의 감시 기관과 연동"

구현:
  1. 감시사가 앱에 로그인
  2. "감시 요청" 목록 보기
  3. 감시 수행 + 사진/동영상 업로드
  4. 증명서 자동 생성
  5. 구매자/입주자에게 공유

효과:
  - 투명성 ↑
  - 신뢰도 ↑
  - 분쟁 감소 ↓
```

---

## 📈 데이터 활용 예시

### 예 1: 은행 신용평가

```
은행 심사관:
  "이 운송자에게 대출 가능할까?"

우리 데이터:
  ✅ 신용 점수: 750점 (A등급)
  ✅ 정시율: 98.5%
  ✅ 분쟁율: 0%
  ✅ 월평균 수익: 2,100,000원
  ✅ 정산 지연: 0일
  
은행 결정:
  → "신뢰도 높음. 1000만원 한도로 대출 가능"
```

### 예 2: 건설사 감시

```
건설사 발주처:
  "삼성타운 신축, 자재가 제대로 와야 함"

우리 데이터:
  ✅ 배송 15건 중 13건 "감시 통과"
  ✅ 1건 "부분 손상 (개선됨)"
  ✅ 1건 "대기 중"
  
구매자 화면:
  → "현재까지 87% 통과율, 대부분 양호"
  → 입주자용 증명서 다운로드 가능
```

### 예 3: 운송자 재무

```
운송자 입장:
  "이달 수익이 얼마인지, 세금은?"

우리 데이터:
  ✅ 이달 배송 건수: 25건
  ✅ 총 운임: 1,500,000원
  ✅ 수수료: 150,000원
  ✅ 실수령: 1,350,000원
  
  ✅ 이달 지출: 800,000원 (연료, 보험 등)
  ✅ 순수입: 1,300,000원
  ✅ 누적 세금 예상: 180,000원
  
우리 앱:
  → "이달 순수입 1.3백만원, 세금 약 18만원"
  → 년말 세무 신고 자동 준비
```

---

## ✅ 정리

### Phase 1 (MVP - 지금)
- 배송 매칭 + 정산
- 기본 신뢰도 (평점)
- 증명 (사진/서명)

### Phase 2 (4주 후)
- 신용 점수 계산 (은행식)
- 개인 재무 관리
- 세금 신고 준비
- Fast Pay 확장

### Phase 3 (12주 후)
- 건설 감시 (Audit)
- 입주자 보증
- 은행 API 연동
- 감시 기관 통합

### 궁극의 목표
```
"투명하고 신뢰도 높은 운송 생태계"

은행: 신용 평가 데이터
운송자: 재무 관리 & 신용 개선
사업자: 공급망 추적 & 감시
입주자: 자재 납입 보증
```

---

## 🎯 Skill 설계 방향

현재 Skill은:

```
✅ Phase 1 구현 (완전)
✅ Phase 2 필드 미리 포함 (확장 가능)
✅ Phase 3 구조 미리 설계 (토대)
✅ 로드맵 문서 포함 (비전 공유)

→ "지금은 MVP이지만, 미래를 준비한 아키텍처"
```
