#!/usr/bin/env python3
"""
Firestore Collections 초기화 스크립트

사용법:
  python generate_firestore_schema.py --project-id YOUR_PROJECT_ID

이 스크립트는:
  1. Firestore 컬렉션 구조 생성
  2. 인덱스 설정
  3. 기본 회사 설정 추가
"""

import argparse
import json
from datetime import datetime
import firebase_admin
from firebase_admin import firestore, credentials


def initialize_firebase(project_id: str):
    """Firebase 초기화"""
    try:
        # 이미 초기화된 경우
        firebase_admin.get_app()
    except ValueError:
        # 새로 초기화
        cred = credentials.ApplicationDefault()
        firebase_admin.initialize_app(cred, {
            'projectId': project_id
        })
    
    return firestore.client()


def create_collections(db):
    """컬렉션 생성 (실제로는 첫 문서 생성 시 자동생성)"""
    
    collections = [
        'users',
        'drivers',
        'orders',
        'settlements',
        'company_settings',
        'credit_scores',  # Phase 2
        'projects',  # Phase 3
        'audit_logs'  # Phase 3
    ]
    
    print("📦 Firestore 컬렉션 생성 중...")
    
    for collection in collections:
        # 더미 문서로 컬렉션 생성
        db.collection(collection).document('_placeholder').set({
            'created_at': datetime.now().isoformat(),
            'placeholder': True
        })
        
        # 더미 문서 삭제
        db.collection(collection).document('_placeholder').delete()
        
        print(f"  ✅ /{collection}")
    
    return collections


def setup_company_settings(db):
    """기본 회사 설정 추가"""
    
    settings = {
        'settings_id': 'company-001',
        'fees': {
            'default_rate': 10,  # 10%
            'by_vehicle_type': {
                '1.5톤': 8,
                '2.5톤': 10,
                '5톤': 12,
                '11톤': 15
            },
            'by_cargo_type': {
                '건설자재': 10,
                '일반화물': 8,
                '특수화물': 15
            }
        },
        'pricing': {
            'base_price_per_km': 1000,  # 원/km
            'min_order_amount': 20000,  # 최소 주문 금액
            'surge_enabled': True,
            'surge_multiplier': 1.5
        },
        'incentives': {
            'early_completion_bonus': 5000,
            'perfect_rating_bonus': 10000,
            'referral_bonus': 50000
        },
        'updated_at': datetime.now().isoformat()
    }
    
    print("\n⚙️  기본 회사 설정 추가 중...")
    db.collection('company_settings').document('company-001').set(settings)
    print("  ✅ Company Settings 설정 완료")


def create_indexes(db):
    """Firestore 인덱스 생성 (자동 생성 권장)"""
    
    # Firestore는 많은 쿼리에 대해 자동으로 인덱스를 생성합니다.
    # 이것은 firestore.indexes.json에서 수동으로 정의할 수 있습니다.
    
    indexes_config = {
        "indexes": [
            {
                "collectionGroup": "orders",
                "queryScope": "Collection",
                "fields": [
                    {"fieldPath": "status", "order": "ASCENDING"},
                    {"fieldPath": "created_at", "order": "DESCENDING"}
                ]
            },
            {
                "collectionGroup": "orders",
                "queryScope": "Collection",
                "fields": [
                    {"fieldPath": "assigned_driver_id", "order": "ASCENDING"},
                    {"fieldPath": "status", "order": "ASCENDING"}
                ]
            },
            {
                "collectionGroup": "settlements",
                "queryScope": "Collection",
                "fields": [
                    {"fieldPath": "driver_id", "order": "ASCENDING"},
                    {"fieldPath": "period.settlement_date", "order": "DESCENDING"}
                ]
            }
        ]
    }
    
    print("\n🔍 인덱스 설정 (firestore.indexes.json)...")
    with open('firestore.indexes.json', 'w') as f:
        json.dump(indexes_config, f, indent=2, ensure_ascii=False)
    
    print("  ✅ firestore.indexes.json 생성")
    print("  💡 Firebase Console에서 인덱스를 생성하세요:")
    print("     firebase deploy --only firestore:indexes")


def create_sample_data(db):
    """테스트용 샘플 데이터 생성"""
    
    print("\n📝 샘플 데이터 생성 중...")
    
    # 샘플 기사
    sample_driver = {
        'driver_id': 'drv-sample-001',
        'uid': 'user-sample-001',
        'name': '샘플 기사',
        'phone': '010-1234-5678',
        'vehicle': {
            'type': '2.5톤',
            'plate_number': '서울123가4567',
            'tonnage': 2.5
        },
        'preferred_zones': ['강남', '서초'],
        'serviceable_zones': ['강남', '서초', '송파', '강동'],
        'operating_hours': {
            'mon': {'start': '06:00', 'end': '22:00'},
            'tue': {'start': '06:00', 'end': '22:00'},
            'wed': {'start': '06:00', 'end': '22:00'},
            'thu': {'start': '06:00', 'end': '22:00'},
            'fri': {'start': '06:00', 'end': '22:00'},
            'sat': {'start': '07:00', 'end': '20:00'},
            'sun': {'start': '07:00', 'end': '18:00'}
        },
        'current_location': {
            'lat': 37.4979,
            'lng': 126.8629,
            'is_online': True,
            'last_updated': datetime.now().isoformat()
        },
        'stats': {
            'total_deliveries': 100,
            'total_earnings': 6000000,
            'completion_rate': 98.5,
            'average_daily_earnings': 150000
        },
        'ratings': {
            'average_rating': 4.8,
            'total_reviews': 50,
            'punctuality_score': 95,
            'safety_score': 90,
            'customer_service_score': 92
        },
        'created_at': datetime.now().isoformat()
    }
    
    db.collection('drivers').document('drv-sample-001').set(sample_driver)
    print("  ✅ 샘플 기사 생성")
    
    # 샘플 오더
    sample_order = {
        'order_id': 'ord-sample-001',
        'status': 'posted',
        'pickup': {
            'address': '서울시 강남구 테헤란로 123',
            'lat': 37.4979,
            'lng': 126.8629,
            'contact_name': '박화주',
            'contact_phone': '010-9999-8888',
            'deadline': datetime.now().isoformat()
        },
        'delivery': {
            'address': '경기도 성남시 분당구 판교로 100',
            'lat': 37.3987,
            'lng': 127.1050,
            'contact_name': '이수령',
            'contact_phone': '010-7777-6666',
            'deadline': datetime.now().isoformat()
        },
        'cargo': {
            'description': '건설자재 (모래, 시멘트)',
            'weight': 2.0,
            'volume': 8,
            'required_vehicle_type': '2.5톤',
            'special_requirements': ['지게차 필요'],
            'fragility': 'normal'
        },
        'pricing': {
            'base_amount': 60000,
            'platform_fee_percentage': 10,
            'platform_fee': 6000,
            'driver_earnings': 54000
        },
        'events': [
            {
                'status': 'created',
                'timestamp': datetime.now().isoformat(),
                'notes': '오더 생성됨'
            }
        ],
        'created_at': datetime.now().isoformat()
    }
    
    db.collection('orders').document('ord-sample-001').set(sample_order)
    print("  ✅ 샘플 오더 생성")


def main():
    parser = argparse.ArgumentParser(
        description='Firestore 스키마 초기화'
    )
    parser.add_argument(
        '--project-id',
        required=True,
        help='GCP Project ID (예: my-freight-app)'
    )
    parser.add_argument(
        '--with-sample-data',
        action='store_true',
        help='테스트용 샘플 데이터 생성'
    )
    
    args = parser.parse_args()
    
    print(f"🚀 Firestore 초기화 시작 (Project: {args.project_id})")
    print("=" * 50)
    
    # Firebase 초기화
    db = initialize_firebase(args.project_id)
    print(f"✅ Firebase 초기화 완료")
    
    # 컬렉션 생성
    collections = create_collections(db)
    
    # 기본 설정 추가
    setup_company_settings(db)
    
    # 인덱스 설정
    create_indexes(db)
    
    # 샘플 데이터 생성 (선택)
    if args.with_sample_data:
        create_sample_data(db)
    
    print("\n" + "=" * 50)
    print("✅ Firestore 초기화 완료!")
    print("\n다음 단계:")
    print("  1. Firebase Console에서 인덱스 생성 확인")
    print("  2. Firestore 보안 규칙 배포:")
    print("     firebase deploy --only firestore:rules")
    print("  3. 클라우드 함수 배포")


if __name__ == '__main__':
    main()
