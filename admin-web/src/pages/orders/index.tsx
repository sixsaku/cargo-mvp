import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';

/**
 * 주문 목록 페이지 (/orders)
 * 목적: 모든 주문을 테이블 형태로 보여줌
 *
 * 웹 개발 학습 포인트:
 * 1. 리스트 렌더링 (배열 → UI)
 * 2. 필터링 (상태별로 주문 필터)
 * 3. 테이블 UI 만들기
 */

// 주문 타입 정의
interface Order {
  id: string;
  pickup_address: string;
  delivery_address: string;
  status: 'posted' | 'assigned' | 'in_transit' | 'completed' | 'cancelled';
  driver_name?: string;
  base_amount: number;
  created_at: string;
}

export default function OrderListPage() {
  const router = useRouter();

  // ✅ Firestore에서 실시간으로 주문 데이터 가져오기
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  /**
   * useEffect: 페이지 로드 시 Firestore에서 주문 목록 가져오기
   *
   * onSnapshot = 실시간 리스너
   * → Firestore 데이터가 변경되면 자동으로 화면 업데이트!
   */
  useEffect(() => {
    console.log('Firestore 주문 목록 구독 시작...');

    // Firestore 쿼리: orders 컬렉션에서 created_at 기준 내림차순 정렬
    const q = query(
      collection(db, 'orders'),
      orderBy('created_at', 'desc')  // 최신 주문이 위로
    );

    // 실시간 리스너 설정
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        // Firestore 데이터를 Order[] 형태로 변환
        const ordersData = snapshot.docs.map((doc) => {
          const data = doc.data();

          // 한국 시간 표시
          // 1순위: created_at_kst (이미 한국 시간으로 저장된 문자열)
          // 2순위: created_at Timestamp를 한국 시간으로 변환
          let createdAtStr = '방금 전';
          if (data.created_at_kst) {
            // 새로 저장된 주문 - KST 문자열 사용
            createdAtStr = data.created_at_kst;
          } else if (data.created_at) {
            // 기존 주문 - Timestamp를 KST로 변환
            const date = data.created_at.toDate();
            createdAtStr = date.toLocaleString('ko-KR', {
              timeZone: 'Asia/Seoul',
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
          }

          return {
            id: doc.id,
            pickup_address: data.pickup?.address || '주소 없음',
            delivery_address: data.delivery?.address || '주소 없음',
            status: data.status || 'posted',
            driver_name: data.driver_name,
            base_amount: data.pricing?.base_amount || 0,
            created_at: createdAtStr,
          } as Order;
        });

        console.log(`Firestore에서 ${ordersData.length}개 주문 받음`);
        setOrders(ordersData);
        setIsLoading(false);
      },
      (error) => {
        console.error('Firestore 오류:', error);
        alert('주문 목록을 불러오는데 실패했습니다: ' + error.message);
        setIsLoading(false);
      }
    );

    // 컴포넌트 언마운트 시 리스너 해제 (메모리 누수 방지)
    return () => {
      console.log('Firestore 주문 목록 구독 해제');
      unsubscribe();
    };
  }, []); // 빈 배열 = 페이지 로드 시 한 번만 실행

  /**
   * 상태에 따라 필터링된 주문 목록
   */
  const filteredOrders =
    filterStatus === 'all'
      ? orders
      : orders.filter((order) => order.status === filterStatus);

  /**
   * 상태 한글 변환
   */
  const getStatusText = (status: Order['status']): string => {
    const statusMap = {
      posted: '대기',
      assigned: '배정됨',
      in_transit: '배송중',
      completed: '완료',
      cancelled: '취소',
    };
    return statusMap[status];
  };

  /**
   * 상태별 색상
   */
  const getStatusColor = (status: Order['status']): string => {
    const colorMap = {
      posted: '#f59e0b',
      assigned: '#3b82f6',
      in_transit: '#8b5cf6',
      completed: '#10b981',
      cancelled: '#ef4444',
    };
    return colorMap[status];
  };

  return (
    <div style={styles.container}>
      {/* 헤더 */}
      <div style={styles.header}>
        <h1 style={styles.title}>📋 주문 목록</h1>
        <button
          onClick={() => router.push('/orders/create')}
          style={styles.createButton}
        >
          ➕ 새 주문 만들기
        </button>
      </div>

      {/* 필터 바 */}
      <div style={styles.filterBar}>
        <div style={styles.filterGroup}>
          <label style={styles.filterLabel}>상태 필터:</label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={styles.filterSelect}
          >
            <option value="all">전체</option>
            <option value="posted">대기</option>
            <option value="assigned">배정됨</option>
            <option value="in_transit">배송중</option>
            <option value="completed">완료</option>
            <option value="cancelled">취소</option>
          </select>
        </div>

        <div style={styles.statsText}>
          총 {filteredOrders.length}개 주문
        </div>
      </div>

      {/* 주문 테이블 */}
      <div style={styles.tableContainer}>
        {isLoading ? (
          <div style={styles.loadingContainer}>
            <p>🔄 주문 목록을 불러오는 중...</p>
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeader}>
                <th style={styles.th}>주문 ID</th>
                <th style={styles.th}>픽업 → 배송</th>
                <th style={styles.th}>기사</th>
                <th style={styles.th}>상태</th>
                <th style={styles.th}>운임</th>
                <th style={styles.th}>생성 시간</th>
                <th style={styles.th}>액션</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={styles.emptyMessage}>
                    {orders.length === 0
                      ? '주문이 없습니다. "새 주문 만들기"를 클릭하세요!'
                      : '필터 조건에 맞는 주문이 없습니다'
                    }
                  </td>
                </tr>
              ) : (
              filteredOrders.map((order) => (
                <tr key={order.id} style={styles.tableRow}>
                  <td style={styles.td}>
                    <code style={styles.orderId}>{order.id}</code>
                  </td>
                  <td style={styles.td}>
                    <div style={styles.addressCell}>
                      <div style={styles.addressRow}>
                        📍 {order.pickup_address}
                      </div>
                      <div style={styles.addressArrow}>↓</div>
                      <div style={styles.addressRow}>
                        🏁 {order.delivery_address}
                      </div>
                    </div>
                  </td>
                  <td style={styles.td}>
                    {order.driver_name || <span style={styles.notAssigned}>미배정</span>}
                  </td>
                  <td style={styles.td}>
                    <span
                      style={{
                        ...styles.statusBadge,
                        backgroundColor: getStatusColor(order.status),
                      }}
                    >
                      {getStatusText(order.status)}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <strong>{order.base_amount.toLocaleString('ko-KR')}원</strong>
                  </td>
                  <td style={styles.td}>{order.created_at}</td>
                  <td style={styles.td}>
                    <button
                      onClick={() => router.push(`/orders/${order.id}`)}
                      style={styles.detailButton}
                    >
                      상세보기
                    </button>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* 하단 네비게이션 */}
      <div style={styles.footer}>
        <button onClick={() => router.push('/dashboard')} style={styles.backButton}>
          ← 대시보드로
        </button>
      </div>

      {/* Firebase 연동 완료 안내 */}
      <div style={styles.successNote}>
        ✅ <strong>Firebase 연동 완료!</strong> Firestore에서 실시간으로 주문 데이터를 가져옵니다.
        <br />
        새 주문을 만들면 자동으로 이 목록에 추가됩니다!
      </div>
    </div>
  );
}

/**
 * 스타일 정의
 */
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f9fafb',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    padding: '20px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '30px',
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    margin: 0,
  },
  createButton: {
    padding: '12px 24px',
    backgroundColor: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  filterBar: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  filterGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  filterLabel: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
  },
  filterSelect: {
    padding: '8px 16px',
    fontSize: '14px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
  },
  statsText: {
    fontSize: '14px',
    color: '#6b7280',
  },
  tableContainer: {
    backgroundColor: 'white',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  tableHeader: {
    backgroundColor: '#f9fafb',
    borderBottom: '2px solid #e5e7eb',
  },
  th: {
    padding: '16px',
    textAlign: 'left',
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
  },
  tableRow: {
    borderBottom: '1px solid #f3f4f6',
  },
  td: {
    padding: '16px',
    fontSize: '14px',
    color: '#111827',
  },
  orderId: {
    backgroundColor: '#f3f4f6',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontFamily: 'monospace',
  },
  addressCell: {
    fontSize: '13px',
  },
  addressRow: {
    marginBottom: '4px',
  },
  addressArrow: {
    color: '#9ca3af',
    marginLeft: '12px',
  },
  notAssigned: {
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '12px',
    color: 'white',
    fontSize: '12px',
    fontWeight: '600',
  },
  detailButton: {
    padding: '6px 12px',
    backgroundColor: '#f3f4f6',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '13px',
    cursor: 'pointer',
  },
  emptyMessage: {
    textAlign: 'center',
    padding: '40px',
    color: '#9ca3af',
  },
  footer: {
    marginTop: '30px',
  },
  backButton: {
    padding: '10px 20px',
    backgroundColor: '#f3f4f6',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  loadingContainer: {
    padding: '60px',
    textAlign: 'center',
    fontSize: '16px',
    color: '#6b7280',
  },
  successNote: {
    marginTop: '30px',
    padding: '16px',
    backgroundColor: '#d1fae5',
    borderRadius: '8px',
    fontSize: '14px',
    color: '#065f46',
    borderLeft: '4px solid #10b981',
  },
};
