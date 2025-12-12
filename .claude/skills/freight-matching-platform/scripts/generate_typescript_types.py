#!/usr/bin/env python3
"""
TypeScript 인터페이스 생성 스크립트

사용법:
  python generate_typescript_types.py --output types.ts

이 스크립트는 Firestore 스키마에서 TypeScript 인터페이스를 생성합니다.
"""

import argparse
import json
from datetime import datetime


def generate_types() -> str:
    """TypeScript 인터페이스 생성"""
    
    types_template = '''// 자동 생성된 TypeScript 인터페이스
// 생성일: {timestamp}

import {{ Timestamp, GeoPoint }} from 'firebase/firestore';

// ======== Core Models ========

export interface User {{
  uid: string;
  name: string;
  phone: string;
  email?: string;
  user_type: 'driver' | 'admin' | 'inspector';
  bank_name?: string;
  account_number?: string;
  account_holder?: string;
  credit?: CreditInfo;
  finance?: FinanceInfo;
  audit?: AuditInfo;
  created_at: Timestamp;
  updated_at: Timestamp;
}}

export interface Driver {{
  driver_id: string;
  uid: string;
  name: string;
  phone: string;
  vehicle: VehicleInfo;
  preferred_zones: string[];
  serviceable_zones: string[];
  operating_hours: {{[key: string]: TimeRange}};
  current_location?: LocationInfo;
  stats: DriverStats;
  ratings: RatingInfo;
  credit_profile?: CreditProfile;
  financial_dashboard?: FinancialDashboard;
  construction_profile?: ConstructionProfile;
  device_token?: string;
  created_at: Timestamp;
  updated_at: Timestamp;
}}

export interface Order {{
  order_id: string;
  status: OrderStatus;
  pickup: AddressInfo;
  delivery: AddressInfo;
  cargo: CargoInfo;
  pricing: PricingInfo;
  assigned_driver_id?: string;
  assigned_at?: Timestamp;
  bids?: BidInfo[];
  tracking?: TrackingInfo;
  proofs?: ProofInfo;
  dispute?: DisputeInfo;
  events: EventLog[];
  audit_metadata?: AuditMetadata;
  created_at: Timestamp;
  updated_at: Timestamp;
}}

export interface Settlement {{
  settlement_id: string;
  driver_id: string;
  period: PeriodInfo;
  summary: SettlementSummary;
  line_items?: LineItem[];
  tax_info?: TaxInfo;
  fast_pay?: FastPayInfo;
  analytics?: SettlementAnalytics;
  payment: PaymentInfo;
  credit_impact?: CreditImpact;
  created_at: Timestamp;
  updated_at: Timestamp;
}}

export interface CompanySettings {{
  settings_id: string;
  fees: FeeSettings;
  pricing: PricingSettings;
  incentives?: IncentiveSettings;
  updated_at: Timestamp;
}}

// ======== Sub-models ========

export interface VehicleInfo {{
  type: VehicleType;
  plate_number: string;
  tonnage: number;
  dimensions?: string;
  vehicle_status?: 'active' | 'inactive' | 'maintenance';
}}

export interface AddressInfo {{
  address: string;
  lat: number;
  lng: number;
  contact_name: string;
  contact_phone: string;
  deadline: Timestamp;
  completed_at?: Timestamp;
}}

export interface CargoInfo {{
  description: string;
  weight: number;
  volume: number;
  required_vehicle_type: string;
  special_requirements: string[];
  fragility: 'normal' | 'fragile' | 'very_fragile';
}}

export interface PricingInfo {{
  base_amount: number;
  platform_fee_percentage: number;
  platform_fee: number;
  driver_earnings: number;
  surge_multiplier?: number;
  distance_adjustment?: number;
}}

export interface LocationInfo {{
  lat: number;
  lng: number;
  accuracy?: number;
  speed?: number;
  is_online: boolean;
  last_updated: Timestamp;
}}

export interface DriverStats {{
  total_deliveries: number;
  total_earnings: number;
  completion_rate: number;
  average_daily_earnings: number;
}}

export interface RatingInfo {{
  average_rating: number;
  total_reviews: number;
  punctuality_score?: number;
  safety_score?: number;
  customer_service_score?: number;
}}

export interface ProofInfo {{
  pickup_photo_urls: string[];
  delivery_photo_urls: string[];
  signature_url?: string;
  recipient_name?: string;
  submitted_at?: Timestamp;
}}

export interface EventLog {{
  status: string;
  timestamp: Timestamp;
  notes?: string;
  triggered_by?: string;
}}

export interface PeriodInfo {{
  start_date: Timestamp;
  end_date: Timestamp;
  settlement_date: Timestamp;
}}

export interface SettlementSummary {{
  total_deliveries: number;
  total_earnings: number;
  total_platform_fees: number;
  driver_payout: number;
  average_per_delivery: number;
}}

// ======== Enums ========

export type OrderStatus = 
  | 'created'
  | 'posted'
  | 'assigned'
  | 'pickup_completed'
  | 'in_transit'
  | 'completed'
  | 'cancelled';

export type VehicleType = '1.5톤' | '2.5톤' | '5톤' | '11톤';

export type UserRole = 'driver' | 'admin' | 'inspector';

export type CreditGrade = 'A' | 'B' | 'C' | 'D' | 'F';

// ======== API Payloads ========

export interface CreateOrderPayload {{
  pickup_address: string;
  pickup_lat: number;
  pickup_lng: number;
  pickup_contact_name: string;
  pickup_contact_phone: string;
  pickup_deadline: string;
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
}}

export interface UpdateOrderStatusPayload {{
  status: Exclude<OrderStatus, 'created' | 'posted'>;
  notes?: string;
  lat?: number;
  lng?: number;
}}

export interface SubmitProofPayload {{
  order_id: string;
  pickup_photo_urls: string[];
  delivery_photo_urls: string[];
  signature_url: string;
  recipient_name: string;
}}

// ======== Utility Types ========

export interface ApiResponse<T> {{
  success: boolean;
  data?: T;
  error?: {{
    code: string;
    message: string;
  }};
  timestamp: Timestamp;
}}

export interface Paginated<T> {{
  items: T[];
  total: number;
  page: number;
  per_page: number;
  has_next: boolean;
}}

export interface TimeRange {{
  start: string;
  end: string;
}}

// Phase 2 타입들
export interface CreditInfo {{
  score: number;
  tier: 'platinum' | 'gold' | 'silver' | 'bronze';
  last_updated: Timestamp;
}}

export interface FinanceInfo {{
  connected_bank: string | null;
  tax_registration_number?: string;
  annual_income_reported?: number;
  average_monthly_earnings?: number;
  mydata_consent: boolean;
}}

export interface CreditProfile {{
  total_completed_deliveries: number;
  on_time_rate: number;
  dispute_incidents: number;
  credit_score: number;
  credit_grade: CreditGrade;
  next_review_date?: Timestamp;
}}

export interface FinancialDashboard {{
  monthly_expenses: {{
    fuel: number;
    maintenance: number;
    insurance: number;
    toll: number;
    other: number;
    total: number;
  }};
  monthly_net_income: number;
  savings_rate: number;
  debt_ratio: number;
}}

export interface TaxInfo {{
  gross_income: number;
  vat?: number;
  net_income: number;
  ytd_gross_income: number;
  tax_form_status: 'pending' | 'submitted' | 'reviewed';
  tax_form_url?: string;
}}

export interface FastPayInfo {{
  is_fast_pay: boolean;
  fast_pay_fee?: number;
  scheduled_payment_date?: Timestamp;
  actual_payment_date?: Timestamp;
}}

// Phase 3 타입들
export interface AuditInfo {{
  is_construction_contractor: boolean;
  projects?: string[];
  audit_rating?: number;
}}

export interface ConstructionProfile {{
  certified_for_construction: boolean;
  certifications: string[];
  construction_projects_completed: number;
  audit_passed_rate: number;
}}

export interface AuditMetadata {{
  is_construction_material: boolean;
  project_id?: string;
  material_type?: string;
  audit_status?: 'pending' | 'inspected' | 'passed' | 'failed';
  audit_completed_at?: Timestamp;
}}

export interface BidInfo {{
  driver_id: string;
  bid_amount: number;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: Timestamp;
}}

export interface TrackingInfo {{
  current_lat?: number;
  current_lng?: number;
  estimated_pickup_time?: Timestamp;
  estimated_delivery_time?: Timestamp;
}}

export interface DisputeInfo {{
  is_disputed: boolean;
  reason?: string;
  description?: string;
  resolution?: 'pending' | 'resolved' | 'escalated';
}}

export interface PaymentInfo {{
  status: 'pending' | 'completed' | 'failed';
  payment_method: 'transfer' | 'card';
  payment_date?: Timestamp;
  payment_amount: number;
}}

export interface LineItem {{
  order_id: string;
  earnings: number;
  fee: number;
  net: number;
}}

export interface SettlementAnalytics {{
  highest_earning_delivery?: {{ order_id: string; amount: number }};
  lowest_earning_delivery?: {{ order_id: string; amount: number }};
  highest_earning_date?: {{ date: Timestamp; amount: number }};
  peak_hours?: string[];
}}

export interface CreditImpact {{
  punctuality_impact: number;
  quality_impact: number;
  on_time_payment: boolean;
  previous_score?: number;
  new_score?: number;
  score_change?: number;
}}

export interface FeeSettings {{
  default_rate: number;
  by_vehicle_type?: {{[key: string]: number}};
  by_cargo_type?: {{[key: string]: number}};
}}

export interface PricingSettings {{
  base_price_per_km: number;
  min_order_amount: number;
  surge_enabled: boolean;
  surge_multiplier?: number;
}}

export interface IncentiveSettings {{
  early_completion_bonus?: number;
  perfect_rating_bonus?: number;
  referral_bonus?: number;
}}
'''
    
    return types_template.format(
        timestamp=datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    )


def main():
    parser = argparse.ArgumentParser(
        description='TypeScript 인터페이스 생성'
    )
    parser.add_argument(
        '--output',
        default='types.ts',
        help='출력 파일명 (기본값: types.ts)'
    )
    
    args = parser.parse_args()
    
    print(f"🔨 TypeScript 인터페이스 생성 중...")
    
    # 인터페이스 생성
    types_content = generate_types()
    
    # 파일에 쓰기
    with open(args.output, 'w', encoding='utf-8') as f:
        f.write(types_content)
    
    print(f"✅ 완료! {args.output}에 저장되었습니다")
    print(f"\n다음 단계:")
    print(f"  1. 프로젝트에 {args.output}를 복사")
    print(f"  2. React Native 또는 Next.js에서 import:")
    print(f"     import {{ Order, Driver }} from './{args.output}'")


if __name__ == '__main__':
    main()
