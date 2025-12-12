# 05_CODE_SNIPPETS.md - Production-Ready Code Patterns

## Python (Cloud Functions)

### 1. Firestore CRUD Operations
```python
from firebase_admin import firestore
from datetime import datetime, timedelta

db = firestore.client()

# CREATE: 새 오더 생성
def create_order(order_data: dict) -> dict:
    order_id = f"ord-{datetime.now().strftime('%Y%m%d-%H%M%S')}"
    
    order_data['order_id'] = order_id
    order_data['status'] = 'created'
    order_data['created_at'] = firestore.SERVER_TIMESTAMP
    order_data['updated_at'] = firestore.SERVER_TIMESTAMP
    
    db.collection('orders').document(order_id).set(order_data)
    
    return {'order_id': order_id, 'status': 'success'}

# READ: 특정 오더 조회
def get_order(order_id: str) -> dict:
    doc = db.collection('orders').document(order_id).get()
    
    if not doc.exists:
        raise ValueError(f"Order {order_id} not found")
    
    return doc.to_dict()

# UPDATE: 오더 상태 변경
def update_order_status(order_id: str, new_status: str, notes: str = "") -> dict:
    order_ref = db.collection('orders').document(order_id)
    order = order_ref.get().to_dict()
    
    # 이벤트 로그에 추가
    if 'events' not in order:
        order['events'] = []
    
    order['events'].append({
        'status': new_status,
        'timestamp': firestore.SERVER_TIMESTAMP,
        'notes': notes
    })
    
    # 업데이트
    order_ref.update({
        'status': new_status,
        'updated_at': firestore.SERVER_TIMESTAMP,
        'events': order['events']
    })
    
    return {'order_id': order_id, 'status': new_status}

# DELETE: 오더 삭제 (관리자만)
def delete_order(order_id: str, admin_id: str = "") -> dict:
    db.collection('orders').document(order_id).delete()
    return {'order_id': order_id, 'deleted': True}

# BATCH READ: 특정 조건의 오더 조회
def get_orders_by_status(status: str, limit: int = 100) -> list:
    docs = db.collection('orders')\
        .where('status', '==', status)\
        .limit(limit)\
        .stream()
    
    return [doc.to_dict() for doc in docs]
```

### 2. 운송자별 월간 정산 계산
```python
from datetime import datetime, date

def calculate_monthly_settlement(driver_id: str, year: int, month: int) -> dict:
    # 기간 설정
    start_date = datetime(year, month, 1)
    if month == 12:
        end_date = datetime(year + 1, 1, 1)
    else:
        end_date = datetime(year, month + 1, 1)
    
    # 해당 월의 완료된 배송 조회
    orders = db.collection('orders')\
        .where('assigned_driver_id', '==', driver_id)\
        .where('status', '==', 'completed')\
        .where('updated_at', '>=', start_date)\
        .where('updated_at', '<', end_date)\
        .stream()
    
    total_earnings = 0
    total_fees = 0
    completed_deliveries = 0
    
    for order in orders:
        data = order.to_dict()
        driver_earnings = data.get('pricing', {}).get('driver_earnings', 0)
        platform_fee = data.get('pricing', {}).get('platform_fee', 0)
        
        total_earnings += driver_earnings
        total_fees += platform_fee
        completed_deliveries += 1
    
    # 정산 문서 생성
    settlement_id = f"set-{year}{month:02d}-{driver_id}"
    settlement_doc = {
        'settlement_id': settlement_id,
        'driver_id': driver_id,
        'period': {
            'start_date': start_date,
            'end_date': end_date,
            'settlement_date': datetime.now()
        },
        'summary': {
            'total_deliveries': completed_deliveries,
            'total_earnings': total_earnings,
            'total_platform_fees': total_fees,
            'driver_payout': total_earnings - total_fees,
            'average_per_delivery': total_earnings // completed_deliveries if completed_deliveries > 0 else 0
        },
        'payment': {
            'status': 'pending',
            'payment_method': 'transfer',
            'payment_amount': total_earnings - total_fees
        },
        'created_at': firestore.SERVER_TIMESTAMP
    }
    
    # 저장
    db.collection('settlements').document(settlement_id).set(settlement_doc)
    
    return settlement_doc
```

### 3. FCM 푸시 알림 발송
```python
from firebase_admin import messaging

def send_fcm_notification(
    device_token: str,
    title: str,
    body: str,
    data: dict = None
) -> str:
    """
    Firebase Cloud Messaging을 통해 푸시 알림 발송
    """
    
    message_data = data or {}
    
    message = messaging.Message(
        data=message_data,
        notification=messaging.Notification(
            title=title,
            body=body
        ),
        token=device_token
    )
    
    try:
        response = messaging.send(message)
        print(f"FCM sent: {response}")
        return response
    except Exception as e:
        print(f"FCM error: {e}")
        raise

# 사용 예시: 오더 생성시 기사에게 알림
def notify_driver_new_order(driver_id: str, order_data: dict):
    # 기사의 기기 토큰 조회
    driver_doc = db.collection('drivers').document(driver_id).get()
    device_token = driver_doc.get('device_token')
    
    if not device_token:
        return
    
    send_fcm_notification(
        device_token=device_token,
        title='새 배송 오더',
        body=f"{order_data['pickup']['address']} → {order_data['delivery']['address']}",
        data={
            'order_id': order_data['order_id'],
            'amount': str(order_data['pricing']['driver_earnings']),
            'action': 'open_order_detail'
        }
    )

# 사용 예시: 오더 배정시 관리자에게 알림
def notify_admin_order_assigned(order_id: str, driver_name: str):
    admin_doc = db.collection('users').where('user_type', '==', 'admin').limit(1).stream()
    
    for admin in admin_doc:
        device_token = admin.get('device_token')
        if device_token:
            send_fcm_notification(
                device_token=device_token,
                title='오더 배정 완료',
                body=f"{driver_name}에게 배정되었습니다",
                data={'order_id': order_id}
            )
```

### 4. 신용 점수 계산 (Phase 2)
```python
def calculate_credit_score(driver_id: str) -> dict:
    """
    신용 점수 계산 (FICO 스타일: 300-900점)
    """
    
    driver_doc = db.collection('drivers').document(driver_id).get().to_dict()
    
    # 기본 점수: 600
    base_score = 600
    
    # 1. 정시율 (40%)
    on_time_rate = driver_doc.get('stats', {}).get('completion_rate', 50)
    on_time_impact = (on_time_rate / 100) * 150  # 최대 150점
    
    # 2. 품질 점수 (30%)
    quality_score = driver_doc.get('ratings', {}).get('quality_score', 50)
    quality_impact = (quality_score / 100) * 120  # 최대 120점
    
    # 3. 분쟁 이력 (20%)
    dispute_incidents = driver_doc.get('credit_profile', {}).get('dispute_incidents', 0)
    dispute_impact = max(0, 80 - (dispute_incidents * 20))  # 최대 80점, 분쟁당 -20점
    
    # 4. 정산 신뢰도 (10%)
    payment_timeliness = 100  # 기본값
    payment_impact = (payment_timeliness / 100) * 50  # 최대 50점
    
    # 최종 점수
    final_score = min(900, base_score + on_time_impact + quality_impact + dispute_impact + payment_impact)
    final_score = max(300, final_score)  # 최소값 300
    
    # 등급 결정
    if final_score >= 750:
        grade = 'A'
    elif final_score >= 650:
        grade = 'B'
    elif final_score >= 550:
        grade = 'C'
    elif final_score >= 450:
        grade = 'D'
    else:
        grade = 'F'
    
    # 신용 점수 기록
    credit_score_doc = {
        'driver_id': driver_id,
        'score': int(final_score),
        'grade': grade,
        'calculation_details': {
            'on_time_rate': round(on_time_rate, 1),
            'quality_score': round(quality_score, 1),
            'dispute_rate': dispute_incidents,
            'payment_timeliness': payment_timeliness
        },
        'last_calculated': firestore.SERVER_TIMESTAMP
    }
    
    # 저장
    db.collection('credit_scores').document(driver_id).set(credit_score_doc, merge=True)
    
    return credit_score_doc

# 월별로 자동 계산하도록 Cloud Scheduler로 실행
def calculate_all_driver_credit_scores():
    drivers = db.collection('drivers').stream()
    
    for driver in drivers:
        calculate_credit_score(driver.id)
    
    print(f"Credit scores calculated for {len(list(drivers))} drivers")
```

### 5. 스마트 매칭 (추천)
```python
import math

def calculate_match_score(driver: dict, order: dict) -> float:
    """
    기사와 오더의 매칭 점수를 계산 (0-100)
    """
    
    score = 0.0
    
    # 1. 거리 적합도 (30점)
    driver_loc = driver.get('current_location', {})
    pickup_loc = order['pickup']
    
    distance = math.sqrt(
        (driver_loc['lat'] - pickup_loc['lat'])**2 +
        (driver_loc['lng'] - pickup_loc['lng'])**2
    ) * 111  # 대략 km 환산
    
    if distance < 5:
        distance_score = 30
    elif distance < 10:
        distance_score = 25
    elif distance < 20:
        distance_score = 20
    else:
        distance_score = max(0, 30 - distance)
    
    # 2. 차량 일치도 (25점)
    required_vehicle = order['cargo']['required_vehicle_type']
    driver_vehicle = driver['vehicle']['type']
    
    vehicle_score = 25 if driver_vehicle == required_vehicle else 15
    
    # 3. 기사 평점 (25점)
    rating = driver['ratings']['average_rating']
    rating_score = (rating / 5.0) * 25
    
    # 4. 지역 선호도 (20점)
    preferred_zones = driver['preferred_zones']
    delivery_zone = "강남"  # 실제로는 주소에서 추출
    
    zone_score = 20 if delivery_zone in preferred_zones else 5
    
    # 최종 점수
    total_score = distance_score + vehicle_score + rating_score + zone_score
    
    return min(100, total_score)

# 사용: 오더 생성 후 추천 기사 찾기
def find_matching_drivers(order_id: str, limit: int = 5) -> list:
    order = db.collection('orders').document(order_id).get().to_dict()
    
    # 온라인 기사 조회
    drivers = db.collection('drivers')\
        .where('current_location.is_online', '==', True)\
        .stream()
    
    matched_drivers = []
    
    for driver_doc in drivers:
        driver = driver_doc.to_dict()
        score = calculate_match_score(driver, order)
        
        if score > 50:  # 최소 점수
            matched_drivers.append({
                'driver_id': driver.get('driver_id'),
                'name': driver.get('name'),
                'match_score': round(score, 1),
                'rating': driver['ratings']['average_rating']
            })
    
    # 점수순 정렬
    matched_drivers.sort(key=lambda x: x['match_score'], reverse=True)
    
    return matched_drivers[:limit]
```

---

## TypeScript (React Native)

### 1. Firestore 실시간 구독
```typescript
import { collection, onSnapshot, query, where, Timestamp } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from '../config/firebase';
import { Order } from '../types/models';

export const useAvailableOrders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'orders'),
      where('status', '==', 'posted')
    );

    // 실시간 리스너 설정
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data() as Order
      }));
      
      setOrders(ordersList);
      setLoading(false);
    });

    // cleanup
    return () => unsubscribe();
  }, []);

  return { orders, loading };
};
```

### 2. 오더 수락 (상태 변경)
```typescript
import { doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

export const acceptOrder = async (
  orderId: string,
  driverId: string
): Promise<void> => {
  try {
    const orderRef = doc(db, 'orders', orderId);
    
    await updateDoc(orderRef, {
      status: 'assigned',
      assigned_driver_id: driverId,
      assigned_at: Timestamp.now(),
      updated_at: Timestamp.now()
    });

    console.log('Order accepted:', orderId);
  } catch (error) {
    console.error('Error accepting order:', error);
    throw error;
  }
};
```

### 3. 사진 업로드 (Cloud Storage)
```typescript
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';

export const uploadProofPhoto = async (
  orderId: string,
  imageBase64: string,
  photoType: 'pickup' | 'delivery' | 'signature'
): Promise<string> => {
  try {
    // Base64 → Blob 변환
    const response = await fetch(`data:image/jpeg;base64,${imageBase64}`);
    const blob = await response.blob();

    // 파일명 생성
    const timestamp = Date.now();
    const fileName = `${orderId}/${photoType}-${timestamp}.jpg`;
    
    // 업로드
    const photoRef = ref(storage, `proofs/${fileName}`);
    const snapshot = await uploadBytes(photoRef, blob);

    // 다운로드 URL 획득
    const downloadUrl = await getDownloadURL(snapshot.ref);

    console.log('Photo uploaded:', downloadUrl);
    return downloadUrl;
  } catch (error) {
    console.error('Error uploading photo:', error);
    throw error;
  }
};
```

### 4. 배송 증명 제출
```typescript
import { doc, updateDoc, Timestamp, arrayUnion } from 'firebase/firestore';

export const submitProof = async (
  orderId: string,
  pickupPhotoUrl: string,
  deliveryPhotoUrl: string,
  signatureUrl: string,
  recipientName: string
): Promise<void> => {
  try {
    const orderRef = doc(db, 'orders', orderId);
    
    await updateDoc(orderRef, {
      status: 'completed',
      proofs: {
        pickup_photo_urls: [pickupPhotoUrl],
        delivery_photo_urls: [deliveryPhotoUrl],
        signature_url: signatureUrl,
        recipient_name: recipientName,
        submitted_at: Timestamp.now()
      },
      updated_at: Timestamp.now(),
      // 이벤트 로그에 추가
      events: arrayUnion({
        status: 'completed',
        timestamp: Timestamp.now(),
        notes: '배송 증명 제출됨'
      })
    });

    console.log('Proof submitted:', orderId);
  } catch (error) {
    console.error('Error submitting proof:', error);
    throw error;
  }
};
```

### 5. 실시간 위치 추적
```typescript
import { doc, updateDoc, Timestamp } from 'firebase/firestore';
import { useEffect } from 'react';

export const useLocationTracking = (driverId: string) => {
  useEffect(() => {
    let watchId: number | null = null;

    const startTracking = async () => {
      // 위치 권한 요청 (React Native)
      const hasPermission = await requestLocationPermission();
      
      if (!hasPermission) return;

      // 1분마다 위치 업데이트
      watchId = setInterval(async () => {
        const position = await getDriverLocation();

        if (position) {
          await updateDriverLocation(driverId, position);
        }
      }, 60000); // 1분
    };

    startTracking();

    // cleanup
    return () => {
      if (watchId !== null) clearInterval(watchId);
    };
  }, [driverId]);
};

const updateDriverLocation = async (
  driverId: string,
  location: { lat: number; lng: number; accuracy: number }
) => {
  try {
    const driverRef = doc(db, 'drivers', driverId);

    await updateDoc(driverRef, {
      'current_location': {
        lat: location.lat,
        lng: location.lng,
        accuracy: location.accuracy,
        is_online: true,
        last_updated: Timestamp.now()
      }
    });
  } catch (error) {
    console.error('Error updating location:', error);
  }
};
```

---

## TypeScript (Next.js)

### 1. 서버 컴포넌트 - 오더 목록
```typescript
import { db } from '@/lib/firebase-admin';
import { getDocs, collection, query, where } from 'firebase/firestore';

export default async function OrderListPage() {
  let orders = [];

  try {
    const q = query(
      collection(db, 'orders'),
      where('status', '!=', 'cancelled')
    );

    const snapshot = await getDocs(q);
    orders = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error fetching orders:', error);
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">오더 관리</h1>
      
      <table className="w-full border-collapse border">
        <thead>
          <tr className="bg-gray-200">
            <th className="border p-2">오더ID</th>
            <th className="border p-2">기사</th>
            <th className="border p-2">상태</th>
            <th className="border p-2">운임</th>
            <th className="border p-2">액션</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(order => (
            <tr key={order.id} className="border">
              <td className="border p-2">{order.order_id}</td>
              <td className="border p-2">{order.assigned_driver_id || '-'}</td>
              <td className="border p-2">{order.status}</td>
              <td className="border p-2">{order.pricing.driver_earnings}원</td>
              <td className="border p-2">
                <a href={`/orders/${order.id}`} className="text-blue-600">
                  상세보기
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

### 2. 클라이언트 컴포넌트 - 대시보드 차트
```typescript
'use client';

import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { getDailyRevenue } from '@/lib/analytics';

export default function DashboardChart() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const last7days = await getDailyRevenue(7);
      setData(last7days);
    };

    fetchData();
  }, []);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-bold mb-4">일일 수익 추이</h2>
      <LineChart width={400} height={300} data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis />
        <Tooltip formatter={(value) => `${value.toLocaleString()}원`} />
        <Line type="monotone" dataKey="revenue" stroke="#4CAF50" />
      </LineChart>
    </div>
  );
}
```

### 3. API 라우트 - 정산 계산
```typescript
// pages/api/settlements/calculate.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import { admin } from '@/lib/firebase-admin';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { driverId, year, month } = req.body;

    // Python Cloud Function 호출
    const response = await fetch(
      'https://us-central1-YOUR_PROJECT.cloudfunctions.net/calculate-settlement',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driver_id: driverId, year, month })
      }
    );

    const result = await response.json();
    res.status(200).json(result);
  } catch (error) {
    console.error('Settlement calculation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
```

### 4. 폼 검증 - 오더 생성
```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CreateOrderForm() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    pickupAddress: '',
    deliveryAddress: '',
    cargoWeight: 0,
    baseAmount: 0
  });
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors: any = {};

    if (!formData.pickupAddress) newErrors.pickupAddress = '픽업 주소를 입력하세요';
    if (!formData.deliveryAddress) newErrors.deliveryAddress = '배송 주소를 입력하세요';
    if (formData.cargoWeight <= 0) newErrors.cargoWeight = '무게를 입력하세요';
    if (formData.baseAmount <= 0) newErrors.baseAmount = '운임을 입력하세요';

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      setErrors(
        Object.keys(formData).reduce((acc, key) => {
          if (!formData[key as keyof typeof formData]) {
            acc[key] = '필수 입력 필드입니다';
          }
          return acc;
        }, {} as any)
      );
      return;
    }

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const result = await response.json();
      router.push(`/orders/${result.order_id}`);
    } catch (error) {
      console.error('Error creating order:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-6">
      <div className="mb-4">
        <label className="block text-sm font-bold">픽업 주소</label>
        <input
          type="text"
          value={formData.pickupAddress}
          onChange={(e) => setFormData({ ...formData, pickupAddress: e.target.value })}
          className={`w-full border p-2 rounded ${errors.pickupAddress ? 'border-red-500' : ''}`}
        />
        {errors.pickupAddress && <span className="text-red-500">{errors.pickupAddress}</span>}
      </div>

      {/* 다른 필드들... */}

      <button type="submit" className="bg-green-500 text-white px-6 py-2 rounded">
        오더 생성
      </button>
    </form>
  );
}
```

---

## 통합 예시

### 전체 오더 생성 플로우 (Python + TypeScript)

**Python (Cloud Function):**
```python
@functions_framework.http
def create_order(request):
    data = request.get_json()
    
    # 1. Firestore에 오더 저장
    order = create_order(data)
    
    # 2. 매칭 기사 찾기
    matched_drivers = find_matching_drivers(order['order_id'])
    
    # 3. 각 기사에게 FCM 알림 발송
    for driver in matched_drivers:
        notify_driver_new_order(driver['driver_id'], order)
    
    return {'order_id': order['order_id'], 'matched_drivers': len(matched_drivers)}
```

**TypeScript (React Native):**
```typescript
const handleCreateOrder = async () => {
  // API 호출
  const response = await fetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify(formData)
  });

  const { order_id } = await response.json();

  // Firestore 리스너로 자동 업데이트
  const unsubscribe = onSnapshot(doc(db, 'orders', order_id), (doc) => {
    console.log('Order updated:', doc.data());
  });
};
```

---

## 주요 패턴 요약

| 작업 | Python | TypeScript |
|------|--------|-----------|
| CRUD | firestore.client() | doc(), updateDoc() |
| 실시간 | snapshot() | onSnapshot() |
| 파일 업로드 | Cloud Storage API | ref(), uploadBytes() |
| 알림 | messaging.send() | onSnapshot() + FCM |
| 인증 | auth.verify_id_token() | FirebaseAuth.currentUser |
| 배치 작업 | Cloud Scheduler + HTTP | API Route + cron |
