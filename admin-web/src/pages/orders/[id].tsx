import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { doc, getDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

/**
 * 주문 상세 페이지 (/orders/[id])
 *
 * 웹 개발 학습 포인트:
 * 1. 동적 라우팅 (Dynamic Routes) - URL에서 ID 추출
 * 2. Firestore 문서 조회 (getDoc) - 특정 주문 하나 가져오기
 * 3. Firestore 문서 수정 (updateDoc) - 상태 변경
 * 4. 조건부 렌더링 - 로딩, 에러, 성공 상태
 */

// 주문 데이터 타입
interface OrderDetail {
  id: string;
  status: 'posted' | 'assigned' | 'in_transit' | 'completed' | 'cancelled';
  pickup: {
    address: string;
    contact_name: string;
    contact_phone: string;
    time_limit: string;
  };
  delivery: {
    address: string;
    contact_name: string;
    contact_phone: string;
    time_limit: string;
  };
  cargo: {
    description: string;
    weight: number;
    volume: number;
    vehicle_type: string;
    special_requirements?: string;
  };
  pricing: {
    base_amount: number;
    platform_fee_rate: number;
    platform_fee: number;
    driver_earnings: number;
  };
  driver_name?: string;
  created_at: any;
  created_at_kst?: string;  // 한국 시간 문자열
  updated_at: any;
  updated_at_kst?: string;  // 한국 시간 문자열
}

export default function OrderDetailPage() {
  const router = useRouter();
  const { id } = router.query; // URL에서 주문 ID 추출

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  /**
   * 주문 데이터 불러오기
   *
   * useEffect 설명:
   * - id가 변경될 때마다 실행 (의존성 배열에 [id])
   * - URL에서 ID를 가져와서 Firestore에서 해당 주문 조회
   */
  useEffect(() => {
    if (!id || typeof id !== 'string') return;

    const fetchOrder = async () => {
      setIsLoading(true);
      setError('');

      try {
        console.log('주문 조회 시작:', id);

        // Firestore에서 특정 문서 가져오기
        // doc(db, 'orders', id) = orders 컬렉션의 id 문서
        const orderDoc = await getDoc(doc(db, 'orders', id));

        if (!orderDoc.exists()) {
          setError('주문을 찾을 수 없습니다');
          return;
        }

        const data = orderDoc.data();
        const orderData: OrderDetail = {
          id: orderDoc.id,
          status: data.status || 'posted',
          pickup: data.pickup || {},
          delivery: data.delivery || {},
          cargo: data.cargo || {},
          pricing: data.pricing || {},
          driver_name: data.driver_name,
          created_at: data.created_at,
          created_at_kst: data.created_at_kst,  // 한국 시간
          updated_at: data.updated_at,
          updated_at_kst: data.updated_at_kst,  // 한국 시간
        };

        console.log('주문 데이터:', orderData);
        setOrder(orderData);
      } catch (err: any) {
        console.error('주문 조회 에러:', err);
        setError('주문을 불러오는데 실패했습니다: ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrder();
  }, [id]); // id가 변경되면 다시 실행

  /**
   * 주문 상태 변경
   *
   * updateDoc 설명:
   * - Firestore 문서의 특정 필드만 수정
   * - 전체 문서를 교체하지 않고 일부만 업데이트
   */
  const handleStatusChange = async (newStatus: OrderDetail['status']) => {
    if (!order) return;

    // 확인 대화상자
    const confirmed = confirm(`주문 상태를 "${getStatusText(newStatus)}"(으)로 변경하시겠습니까?`);
    if (!confirmed) return;

    setIsUpdating(true);

    try {
      console.log('상태 변경:', order.status, '→', newStatus);

      // 한국 시간 생성
      const now = new Date();
      const kstDate = new Date(now.getTime() + (9 * 60 * 60 * 1000));
      const kstString = kstDate.toLocaleString('ko-KR', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      // Firestore 문서 업데이트
      await updateDoc(doc(db, 'orders', order.id), {
        status: newStatus,
        updated_at: serverTimestamp(),
        updated_at_kst: kstString,  // 한국 시간 추가
      });

      // 로컬 상태도 업데이트
      setOrder({
        ...order,
        status: newStatus,
        updated_at_kst: kstString,
      });

      alert('주문 상태가 변경되었습니다!');
    } catch (err: any) {
      console.error('상태 변경 에러:', err);
      alert('상태 변경 실패: ' + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  /**
   * 주문 삭제
   *
   * deleteDoc 설명:
   * - Firestore에서 문서를 완전히 삭제
   * - 삭제 후 복구 불가능하므로 확인 필수
   *
   * 보안 규칙:
   * - 완료된 주문(completed)은 삭제 불가
   * - 배송 중인 주문(in_transit)은 삭제 불가
   * - 배정 완료(assigned)도 삭제 불가 (기사가 이미 배정됨)
   * - 배정 대기(posted)와 취소(cancelled)만 삭제 가능
   */
  const handleDelete = async () => {
    if (!order) return;

    // 삭제 불가능한 상태 체크
    const cannotDelete = ['assigned', 'in_transit', 'completed'];
    if (cannotDelete.includes(order.status)) {
      alert(
        `❌ 삭제 불가\n\n"${getStatusText(order.status)}" 상태의 주문은 삭제할 수 없습니다.\n\n` +
        '삭제 가능한 상태:\n' +
        '- 배정 대기 (posted)\n' +
        '- 취소 (cancelled)'
      );
      return;
    }

    // 이중 확인
    const confirmed = confirm(
      '⚠️ 정말로 이 주문을 삭제하시겠습니까?\n\n삭제 후에는 복구할 수 없습니다!'
    );
    if (!confirmed) return;

    // 추가 확인 (실수 방지)
    const doubleConfirm = confirm(
      '마지막 확인: 주문을 영구적으로 삭제합니다.\n\n계속하시겠습니까?'
    );
    if (!doubleConfirm) return;

    setIsUpdating(true);

    try {
      console.log('주문 삭제:', order.id);

      // Firestore 문서 삭제
      await deleteDoc(doc(db, 'orders', order.id));

      alert('✅ 주문이 삭제되었습니다.');

      // 주문 목록 페이지로 이동
      router.push('/orders');
    } catch (err: any) {
      console.error('주문 삭제 에러:', err);
      alert('❌ 삭제 실패: ' + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  /**
   * 상태 한글 변환
   */
  const getStatusText = (status: OrderDetail['status']): string => {
    const statusMap = {
      posted: '배정 대기',
      assigned: '배정 완료',
      in_transit: '배송 중',
      completed: '완료',
      cancelled: '취소',
    };
    return statusMap[status];
  };

  /**
   * 상태별 색상
   */
  const getStatusColor = (status: OrderDetail['status']): string => {
    const colorMap = {
      posted: '#f59e0b',
      assigned: '#3b82f6',
      in_transit: '#8b5cf6',
      completed: '#10b981',
      cancelled: '#ef4444',
    };
    return colorMap[status];
  };

  /**
   * 시간 포맷팅 (한국 시간)
   */
  const formatTimestamp = (timestamp: any, kstString?: string): string => {
    // 1순위: KST 문자열이 있으면 사용
    if (kstString) return kstString;

    // 2순위: Timestamp를 KST로 변환
    if (!timestamp) return '-';
    const date = timestamp.toDate();
    return date.toLocaleString('ko-KR', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  // 로딩 중
  if (isLoading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingContainer}>
          <p>🔄 주문 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  // 에러 발생
  if (error || !order) {
    return (
      <div style={styles.container}>
        <div style={styles.errorContainer}>
          <h2>⚠️ 오류</h2>
          <p>{error || '주문을 찾을 수 없습니다'}</p>
          <button onClick={() => router.push('/orders')} style={styles.backButton}>
            ← 주문 목록으로
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* 헤더 */}
      <div style={styles.header}>
        <div>
          <button onClick={() => router.push('/orders')} style={styles.backButton}>
            ← 주문 목록
          </button>
          <h1 style={styles.title}>주문 상세</h1>
          <p style={styles.orderId}>주문 ID: <code>{order.id}</code></p>
        </div>
        <div>
          <span
            style={{
              ...styles.statusBadge,
              backgroundColor: getStatusColor(order.status),
            }}
          >
            {getStatusText(order.status)}
          </span>
        </div>
      </div>

      {/* 메인 콘텐츠 */}
      <div style={styles.mainContent}>
        {/* 왼쪽: 주문 정보 */}
        <div style={styles.leftPanel}>
          {/* 픽업 정보 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>📍 픽업 정보</h2>
            <div style={styles.infoGrid}>
              <InfoRow label="주소" value={order.pickup.address} />
              <InfoRow label="담당자" value={order.pickup.contact_name} />
              <InfoRow label="연락처" value={order.pickup.contact_phone} />
              <InfoRow label="시간" value={order.pickup.time_limit || '-'} />
            </div>
          </section>

          {/* 배송 정보 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>🚚 배송 정보</h2>
            <div style={styles.infoGrid}>
              <InfoRow label="주소" value={order.delivery.address} />
              <InfoRow label="담당자" value={order.delivery.contact_name} />
              <InfoRow label="연락처" value={order.delivery.contact_phone} />
              <InfoRow label="시간" value={order.delivery.time_limit || '-'} />
            </div>
          </section>

          {/* 화물 정보 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>📦 화물 정보</h2>
            <div style={styles.infoGrid}>
              <InfoRow label="설명" value={order.cargo.description} fullWidth />
              <InfoRow label="무게" value={`${order.cargo.weight}kg`} />
              <InfoRow label="부피" value={`${order.cargo.volume}m³`} />
              <InfoRow label="차량" value={order.cargo.vehicle_type} />
              {order.cargo.special_requirements && (
                <InfoRow label="특수 요구사항" value={order.cargo.special_requirements} fullWidth />
              )}
            </div>
          </section>

          {/* 메타 정보 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>📅 생성 정보 (한국 시간 KST)</h2>
            <div style={styles.infoGrid}>
              <InfoRow label="생성 시간" value={formatTimestamp(order.created_at, order.created_at_kst)} />
              <InfoRow label="수정 시간" value={formatTimestamp(order.updated_at, order.updated_at_kst)} />
            </div>
          </section>
        </div>

        {/* 오른쪽: 액션 및 가격 정보 */}
        <div style={styles.rightPanel}>
          {/* 상태 변경 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>🔄 상태 변경</h2>
            <div style={styles.statusButtons}>
              <StatusButton
                current={order.status}
                target="posted"
                label="배정 대기"
                onClick={() => handleStatusChange('posted')}
                disabled={isUpdating}
              />
              <StatusButton
                current={order.status}
                target="assigned"
                label="배정 완료"
                onClick={() => handleStatusChange('assigned')}
                disabled={isUpdating}
              />
              <StatusButton
                current={order.status}
                target="in_transit"
                label="배송 중"
                onClick={() => handleStatusChange('in_transit')}
                disabled={isUpdating}
              />
              <StatusButton
                current={order.status}
                target="completed"
                label="완료"
                onClick={() => handleStatusChange('completed')}
                disabled={isUpdating}
              />
              <StatusButton
                current={order.status}
                target="cancelled"
                label="취소"
                onClick={() => handleStatusChange('cancelled')}
                disabled={isUpdating}
                isDanger
              />
            </div>
          </section>

          {/* 가격 정보 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>💰 가격 정보</h2>
            <div style={styles.pricingBox}>
              <div style={styles.priceRow}>
                <span>기본 운임</span>
                <span style={styles.priceAmount}>
                  {order.pricing.base_amount.toLocaleString('ko-KR')}원
                </span>
              </div>
              <div style={styles.priceRow}>
                <span>플랫폼 수수료 ({order.pricing.platform_fee_rate}%)</span>
                <span style={{ ...styles.priceAmount, color: '#ef4444' }}>
                  -{order.pricing.platform_fee.toLocaleString('ko-KR')}원
                </span>
              </div>
              <div style={styles.priceDivider} />
              <div style={styles.priceRow}>
                <strong>기사 수령액</strong>
                <strong style={{ ...styles.priceAmount, color: '#10b981', fontSize: '24px' }}>
                  {order.pricing.driver_earnings.toLocaleString('ko-KR')}원
                </strong>
              </div>
            </div>
          </section>

          {/* 기사 정보 (배정된 경우) */}
          {order.driver_name && (
            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>👤 배정 기사</h2>
              <div style={styles.driverInfo}>
                <p>{order.driver_name}</p>
              </div>
            </section>
          )}

          {/* 위험 구역: 주문 삭제 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>⚠️ 위험 구역</h2>
            {['assigned', 'in_transit', 'completed'].includes(order.status) ? (
              <p style={styles.dangerWarning}>
                ℹ️ "{getStatusText(order.status)}" 상태의 주문은 삭제할 수 없습니다.
                <br />
                <small style={{ color: '#6b7280' }}>
                  (삭제 가능: 배정 대기, 취소 상태만)
                </small>
              </p>
            ) : (
              <>
                <p style={styles.dangerWarning}>
                  주문을 삭제하면 복구할 수 없습니다. 신중하게 결정하세요.
                </p>
                <button
                  onClick={handleDelete}
                  disabled={isUpdating}
                  style={{
                    ...styles.deleteButton,
                    opacity: isUpdating ? 0.5 : 1,
                    cursor: isUpdating ? 'not-allowed' : 'pointer',
                  }}
                >
                  🗑️ 주문 삭제
                </button>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

/**
 * 정보 행 컴포넌트
 */
function InfoRow({ label, value, fullWidth }: { label: string; value: string; fullWidth?: boolean }) {
  return (
    <div style={{ ...styles.infoRow, gridColumn: fullWidth ? '1 / -1' : 'auto' }}>
      <span style={styles.infoLabel}>{label}</span>
      <span style={styles.infoValue}>{value}</span>
    </div>
  );
}

/**
 * 상태 버튼 컴포넌트
 */
function StatusButton({
  current,
  target,
  label,
  onClick,
  disabled,
  isDanger,
}: {
  current: string;
  target: string;
  label: string;
  onClick: () => void;
  disabled: boolean;
  isDanger?: boolean;
}) {
  const isCurrent = current === target;

  return (
    <button
      onClick={onClick}
      disabled={disabled || isCurrent}
      style={{
        ...styles.statusButton,
        backgroundColor: isCurrent
          ? '#10b981'
          : isDanger
          ? '#fee2e2'
          : '#f3f4f6',
        color: isCurrent ? 'white' : isDanger ? '#dc2626' : '#374151',
        cursor: disabled || isCurrent ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {isCurrent && '✓ '}
      {label}
    </button>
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
  },
  loadingContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    fontSize: '18px',
    color: '#6b7280',
  },
  errorContainer: {
    maxWidth: '600px',
    margin: '100px auto',
    padding: '40px',
    backgroundColor: 'white',
    borderRadius: '12px',
    textAlign: 'center',
  },
  header: {
    backgroundColor: 'white',
    padding: '20px 40px',
    borderBottom: '1px solid #e5e7eb',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    margin: '10px 0 5px 0',
  },
  orderId: {
    fontSize: '14px',
    color: '#6b7280',
  },
  statusBadge: {
    padding: '8px 16px',
    borderRadius: '20px',
    color: 'white',
    fontSize: '14px',
    fontWeight: '600',
  },
  backButton: {
    padding: '8px 16px',
    backgroundColor: '#f3f4f6',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  mainContent: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '30px 20px',
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '30px',
  },
  leftPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  rightPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  section: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '12px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  sectionTitle: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '16px',
    color: '#111827',
  },
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '16px',
  },
  infoRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  infoLabel: {
    fontSize: '13px',
    color: '#6b7280',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: '15px',
    color: '#111827',
  },
  statusButtons: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  statusButton: {
    padding: '12px',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'all 0.2s',
  },
  pricingBox: {
    padding: '16px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
  },
  priceRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  priceAmount: {
    fontSize: '16px',
    fontWeight: '600',
  },
  priceDivider: {
    height: '2px',
    backgroundColor: '#e5e7eb',
    margin: '12px 0',
  },
  driverInfo: {
    padding: '12px',
    backgroundColor: '#f0fdf4',
    borderRadius: '8px',
    border: '1px solid #86efac',
  },
  dangerWarning: {
    fontSize: '14px',
    color: '#dc2626',
    marginBottom: '12px',
    lineHeight: '1.5',
  },
  deleteButton: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#dc2626',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'all 0.2s',
  },
};
