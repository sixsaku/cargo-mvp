# 04_DATA_MODELS.md - TypeScript Interfaces

## Core Models

### User (사용자)
```typescript
interface User {
  uid: string;
  name: string;
  phone: string;
  email?: string;
  user_type: 'driver' | 'admin' | 'inspector';
  
  // 계좌 정보
  bank_name?: string;
  account_number?: string;
  account_holder?: string;
  
  // Phase 2: 신용 데이터
  credit?: {
    score: number;
    tier: 'platinum' | 'gold' | 'silver' | 'bronze';
    last_updated: Timestamp;
  };
  
  // Phase 2: 개인 재무
  finance?: {
    connected_bank: string | null;
    tax_registration_number?: string;
    annual_income_reported?: number;
    average_monthly_earnings?: number;
    mydata_consent: boolean;
  };
  
  // Phase 3: 건설 감시
  audit?: {
    is_construction_contractor: boolean;
    projects?: string[];
    audit_rating?: number;
  };
  
  created_at: Timestamp;
  updated_at: Timestamp;
}
```

### Driver (기사)
```typescript
interface Driver {
  driver_id: string;
  uid: string; // User 참조
  
  // 차량 정보
  vehicle: {
    type: '1.5톤' | '2.5톤' | '5톤' | '11톤';
    plate_number: string;
    tonnage: number;
    dimensions?: string;
    vehicle_status?: 'active' | 'inactive' | 'maintenance';
  };
  
  // 서비스 지역
  preferred_zones: string[];
  serviceable_zones: string[];
  
  // 운영 시간
  operating_hours: {
    [key: string]: { start: string; end: string }; // 요일별
  };
  
  // Phase 2: 자동 배차 조건
  auto_matching_preferences?: {
    min_distance_km: number;
    max_distance_km: number;
    min_earning: number;
    preferred_cargo_types: string[];
  };
  
  // 실시간 위치
  current_location?: {
    lat: number;
    lng: number;
    is_online: boolean;
    last_updated: Timestamp;
  };
  
  // 통계
  stats: {
    total_deliveries: number;
    total_earnings: number;
    completion_rate: number;
    average_daily_earnings: number;
  };
  
  // 평가
  ratings: {
    average_rating: number;
    total_reviews: number;
    punctuality_score?: number;
    safety_score?: number;
    customer_service_score?: number;
  };
  
  // Phase 2: 신용/재무 프로필
  credit_profile?: {
    total_completed_deliveries: number;
    on_time_rate: number;
    dispute_incidents: number;
    credit_score: number;
    credit_grade: 'A' | 'B' | 'C' | 'D' | 'F';
  };
  
  financial_dashboard?: {
    monthly_expenses: {
      fuel: number;
      maintenance: number;
      insurance: number;
      toll: number;
      other: number;
      total: number;
    };
    monthly_net_income: number;
    savings_rate: number;
    debt_ratio: number;
  };
  
  // Phase 3: 건설 프로필
  construction_profile?: {
    certified_for_construction: boolean;
    certifications: string[];
    construction_projects_completed: number;
    audit_passed_rate: number;
  };
  
  created_at: Timestamp;
  updated_at: Timestamp;
}
```

### Order (배송 오더)
```typescript
interface Order {
  order_id: string;
  
  // 상태
  status: 'created' | 'posted' | 'assigned' | 'pickup_completed' | 'in_transit' | 'completed' | 'cancelled';
  
  // 픽업
  pickup: {
    address: string;
    lat: number;
    lng: number;
    contact_name: string;
    contact_phone: string;
    deadline: Timestamp;
    completed_at?: Timestamp;
  };
  
  // 배송
  delivery: {
    address: string;
    lat: number;
    lng: number;
    contact_name: string;
    contact_phone: string;
    deadline: Timestamp;
    completed_at?: Timestamp;
  };
  
  // 화물
  cargo: {
    description: string;
    weight: number; // kg
    volume: number; // m³
    required_vehicle_type: string;
    special_requirements: string[];
    fragility: 'normal' | 'fragile' | 'very_fragile';
  };
  
  // 운임
  pricing: {
    base_amount: number;
    platform_fee_percentage: number; // 기본 10
    platform_fee: number;
    driver_earnings: number;
    surge_multiplier?: number;
    distance_adjustment?: number;
  };
  
  // 할당
  assigned_driver_id?: string;
  assigned_at?: Timestamp;
  
  // Phase 1: 경쟁 입찰
  bids?: Array<{
    driver_id: string;
    bid_amount: number;
    status: 'pending' | 'accepted' | 'rejected';
    created_at: Timestamp;
  }>;
  
  // 실시간 추적
  tracking?: {
    current_lat?: number;
    current_lng?: number;
    estimated_pickup_time?: Timestamp;
    estimated_delivery_time?: Timestamp;
  };
  
  // 증명
  proofs?: {
    pickup_photo_urls: string[];
    delivery_photo_urls: string[];
    signature_url?: string;
    recipient_name?: string;
    submitted_at?: Timestamp;
  };
  
  // 분쟁
  dispute?: {
    is_disputed: boolean;
    reason?: string;
    description?: string;
    resolution?: 'pending' | 'resolved' | 'escalated';
  };
  
  // 이벤트 로그
  events: Array<{
    status: string;
    timestamp: Timestamp;
    notes?: string;
    triggered_by?: string;
  }>;
  
  // Phase 3: 건설 감시 메타데이터
  audit_metadata?: {
    is_construction_material: boolean;
    project_id?: string;
    material_type?: string;
    audit_status?: 'pending' | 'inspected' | 'passed' | 'failed';
    audit_completed_at?: Timestamp;
  };
  
  created_at: Timestamp;
  updated_at: Timestamp;
}
```

### Settlement (정산)
```typescript
interface Settlement {
  settlement_id: string;
  driver_id: string;
  
  // 기간
  period: {
    start_date: Timestamp;
    end_date: Timestamp;
    settlement_date: Timestamp;
  };
  
  // 요약
  summary: {
    total_deliveries: number;
    total_earnings: number;
    total_platform_fees: number;
    driver_payout: number;
    average_per_delivery: number;
  };
  
  // Phase 2: 상세 명세
  line_items?: Array<{
    order_id: string;
    earnings: number;
    fee: number;
    net: number;
  }>;
  
  // Phase 2: 세금 정보
  tax_info?: {
    gross_income: number;
    vat?: number;
    net_income: number;
    ytd_gross_income: number;
    tax_form_status: 'pending' | 'submitted' | 'reviewed';
    tax_form_url?: string;
  };
  
  // Phase 2: Fast Pay
  fast_pay?: {
    is_fast_pay: boolean;
    fast_pay_fee?: number;
    scheduled_payment_date?: Timestamp;
    actual_payment_date?: Timestamp;
  };
  
  // Phase 2: 분석
  analytics?: {
    highest_earning_delivery?: { order_id: string; amount: number };
    lowest_earning_delivery?: { order_id: string; amount: number };
    highest_earning_date?: { date: Timestamp; amount: number };
    peak_hours?: string[];
  };
  
  // 결제 상태
  payment: {
    status: 'pending' | 'completed' | 'failed';
    payment_method: 'transfer' | 'card';
    payment_date?: Timestamp;
    payment_amount: number;
  };
  
  // Phase 2: 신용 영향
  credit_impact?: {
    punctuality_impact: number;
    quality_impact: number;
    on_time_payment: boolean;
    previous_score?: number;
    new_score?: number;
    score_change?: number;
  };
  
  created_at: Timestamp;
  updated_at: Timestamp;
}
```

### CompanySettings (회사 설정)
```typescript
interface CompanySettings {
  settings_id: string;
  
  // 수수료
  fees: {
    default_rate: number; // %
    by_vehicle_type?: { [key: string]: number };
    by_cargo_type?: { [key: string]: number };
  };
  
  // 가격 책정
  pricing: {
    base_price_per_km: number;
    min_order_amount: number;
    surge_enabled: boolean;
    surge_multiplier?: number;
  };
  
  // Phase 2: 인센티브
  incentives?: {
    early_completion_bonus?: number;
    perfect_rating_bonus?: number;
    referral_bonus?: number;
  };
  
  updated_at: Timestamp;
}
```

---

## API Request/Response Models

### API Response Wrapper
```typescript
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  timestamp: Timestamp;
}
```

### Pagination
```typescript
interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  has_next: boolean;
}
```

### Create Order Request
```typescript
interface CreateOrderRequest {
  pickup_address: string;
  pickup_lat: number;
  pickup_lng: number;
  pickup_contact_name: string;
  pickup_contact_phone: string;
  pickup_deadline: string; // ISO 8601
  delivery_address: string;
  delivery_lat: number;
  delivery_lng: number;
  delivery_contact_name: string;
  delivery_contact_phone: string;
  delivery_deadline: string;
  cargo_description: string;
  cargo_weight: number;
  cargo_volume: number;
  required_vehicle_type: string;
  special_requirements?: string[];
  base_amount: number;
  payment_method: 'transfer' | 'card';
}
```

### Update Order Status Request
```typescript
interface UpdateOrderStatusRequest {
  status: 'pickup_completed' | 'in_transit' | 'completed';
  notes?: string;
  lat?: number;
  lng?: number;
}
```

### Submit Proof Request
```typescript
interface SubmitProofRequest {
  order_id: string;
  pickup_photo_urls: string[];
  delivery_photo_urls: string[];
  signature_url: string;
  recipient_name: string;
}
```

### Credit Score Response
```typescript
interface CreditScoreResponse {
  driver_id: string;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  calculation_details: {
    on_time_rate: number;
    quality_score: number;
    dispute_rate: number;
    payment_timeliness: number;
  };
  last_calculated: Timestamp;
}
```

---

## Phase 2/3 Extended Models

### CreditScore (Phase 2)
```typescript
interface CreditScore {
  driver_id: string;
  score_history: Array<{
    date: Timestamp;
    score: number;
    grade: string;
    calculation_details: {
      on_time_rate: number;
      quality_score: number;
      dispute_rate: number;
      payment_timeliness: number;
    };
  }>;
  bank_data_export?: {
    export_date: Timestamp;
    export_format: 'json' | 'csv';
    export_url: string;
    exported_fields: string[];
  };
}
```

### Project (Phase 3)
```typescript
interface Project {
  project_id: string;
  name: string;
  address: string;
  contractor: {
    id: string;
    name: string;
    registration_number: string;
  };
  buyer?: {
    name: string;
    email: string;
  };
  schedule: {
    start_date: Timestamp;
    end_date: Timestamp;
    material_delivery_period: {
      start: Timestamp;
      end: Timestamp;
    };
  };
  material_deliveries: Array<{
    order_id: string;
    material_type: string;
    quantity: number;
    delivery_date: Timestamp;
    audit_status: string;
  }>;
  audit_summary: {
    total_deliveries: number;
    audited_deliveries: number;
    passed_deliveries: number;
    audit_rate: number;
    pass_rate: number;
  };
  project_report?: {
    generated_date: Timestamp;
    report_url: string;
  };
}
```

### AuditLog (Phase 3)
```typescript
interface AuditLog {
  audit_id: string;
  order_id: string;
  project_id: string;
  auditor: {
    id: string;
    name: string;
    license_number: string;
    certification: string;
  };
  audit_timeline: {
    request_date: Timestamp;
    scheduled_date: Timestamp;
    started_at: Timestamp;
    completed_at: Timestamp;
    duration_minutes: number;
  };
  findings: {
    material_condition: 'good' | 'damaged' | 'destroyed';
    quantity_verification: {
      ordered: number;
      received: number;
      match: boolean;
    };
    quality_assessment: {
      packaging_condition: string;
      damage_assessment: string;
      storage_conditions: string;
      expiry_dates: string;
    };
  };
  evidence: {
    photos: Array<{
      url: string;
      timestamp: Timestamp;
      description: string;
    }>;
    video?: {
      url: string;
      duration: number;
      timestamp: Timestamp;
    };
    gps_location: {
      lat: number;
      lng: number;
    };
  };
  documents: {
    audit_report: string;
    certificate: string;
    blockchain_hash?: string;
    blockchain_timestamp?: Timestamp;
  };
}
```

---

## Utility Types

### LocationCoords
```typescript
interface LocationCoords {
  lat: number;
  lng: number;
  accuracy?: number;
  speed?: number;
}
```

### TimeRange
```typescript
interface TimeRange {
  start: Timestamp;
  end: Timestamp;
}
```

### Rating
```typescript
interface Rating {
  average: number;
  count: number;
  breakdown?: {
    [key: number]: number; // 1별 개수, 2별 개수...
  };
}
```

### FileUpload
```typescript
interface FileUpload {
  name: string;
  url: string;
  size: number;
  mimetype: string;
  uploaded_at: Timestamp;
}
```

---

## Enums

```typescript
enum OrderStatus {
  Created = 'created',
  Posted = 'posted',
  Assigned = 'assigned',
  PickupCompleted = 'pickup_completed',
  InTransit = 'in_transit',
  Completed = 'completed',
  Cancelled = 'cancelled'
}

enum VehicleType {
  Small = '1.5톤',
  Medium = '2.5톤',
  Large = '5톤',
  XLarge = '11톤'
}

enum UserRole {
  Driver = 'driver',
  Admin = 'admin',
  Inspector = 'inspector'
}

enum CreditGrade {
  A = 'A', // 750+
  B = 'B', // 650-749
  C = 'C', // 550-649
  D = 'D', // 450-549
  F = 'F'  // <450
}

enum AuditStatus {
  Pending = 'pending',
  Inspected = 'inspected',
  Passed = 'passed',
  Failed = 'failed'
}
```
