import { useRouter } from 'next/router';

/**
 * 대시보드 페이지 (/dashboard)
 * 목적: 로그인 후 메인 화면 - 전체 현황 한눈에 보기
 *
 * 표시 정보:
 * - 오늘의 배송 현황 (대기/진행/완료)
 * - 기사 현황 (활성/비활성)
 * - 수익 요약 (오늘/이번주/이번달)
 */
export default function DashboardPage() {
  const router = useRouter();

  // 임시 데이터 (나중에 Firestore에서 가져올 예정)
  const stats = {
    today: {
      orders: {
        posted: 5,      // 배정 대기중
        assigned: 3,    // 배정됨
        inTransit: 2,   // 배송중
        completed: 12,  // 완료
      },
      drivers: {
        active: 8,      // 활동중인 기사
        total: 15,      // 전체 기사
      },
      revenue: {
        today: 720000,  // 오늘 수익
        week: 4500000,  // 이번주 수익
        month: 18000000 // 이번달 수익
      }
    }
  };

  const handleLogout = () => {
    // TODO: Firebase Auth 로그아웃 추가 예정
    router.push('/auth/login');
  };

  return (
    <div style={styles.container}>
      {/* 상단 헤더 */}
      <header style={styles.header}>
        <h1 style={styles.headerTitle}>🚚 화물 관리 대시보드</h1>
        <button onClick={handleLogout} style={styles.logoutBtn}>
          로그아웃
        </button>
      </header>

      {/* 메인 컨텐츠 */}
      <div style={styles.content}>
        {/* 통계 카드들 */}
        <div style={styles.statsGrid}>
          {/* 오늘 주문 현황 */}
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>📦 오늘 주문 현황</h3>
            <div style={styles.statsRow}>
              <StatItem label="대기" value={stats.today.orders.posted} color="#f59e0b" />
              <StatItem label="배정" value={stats.today.orders.assigned} color="#3b82f6" />
              <StatItem label="배송중" value={stats.today.orders.inTransit} color="#8b5cf6" />
              <StatItem label="완료" value={stats.today.orders.completed} color="#10b981" />
            </div>
          </div>

          {/* 기사 현황 */}
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>👥 기사 현황</h3>
            <div style={styles.statsRow}>
              <StatItem label="활동중" value={stats.today.drivers.active} color="#10b981" />
              <StatItem label="전체" value={stats.today.drivers.total} color="#6b7280" />
            </div>
            <div style={styles.progressBar}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${(stats.today.drivers.active / stats.today.drivers.total) * 100}%`
                }}
              />
            </div>
          </div>

          {/* 수익 현황 */}
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>💰 수익 현황</h3>
            <div style={styles.revenueList}>
              <RevenueItem label="오늘" amount={stats.today.revenue.today} />
              <RevenueItem label="이번주" amount={stats.today.revenue.week} />
              <RevenueItem label="이번달" amount={stats.today.revenue.month} />
            </div>
          </div>
        </div>

        {/* 빠른 액션 버튼들 */}
        <div style={styles.actionsSection}>
          <h3 style={styles.sectionTitle}>빠른 작업</h3>
          <div style={styles.actionsGrid}>
            <ActionButton
              icon="➕"
              label="새 주문 만들기"
              onClick={() => router.push('/orders/create')}
            />
            <ActionButton
              icon="📋"
              label="주문 목록 보기"
              onClick={() => router.push('/orders')}
            />
            <ActionButton
              icon="👤"
              label="기사 관리"
              onClick={() => router.push('/drivers')}
            />
            <ActionButton
              icon="📊"
              label="통계 분석"
              onClick={() => router.push('/analytics')}
            />
          </div>
        </div>

        {/* 개발 안내 */}
        <div style={styles.devNote}>
          <p>💡 <strong>개발 모드:</strong> 위 데이터는 임시 더미 데이터입니다.</p>
          <p>다음 단계: Firestore 연동하여 실제 데이터 표시</p>
        </div>
      </div>
    </div>
  );
}

/**
 * 통계 항목 컴포넌트
 */
function StatItem({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={styles.statItem}>
      <div style={{ ...styles.statValue, color }}>{value}</div>
      <div style={styles.statLabel}>{label}</div>
    </div>
  );
}

/**
 * 수익 항목 컴포넌트
 */
function RevenueItem({ label, amount }: { label: string; amount: number }) {
  return (
    <div style={styles.revenueItem}>
      <span style={styles.revenueLabel}>{label}</span>
      <span style={styles.revenueAmount}>
        {amount.toLocaleString('ko-KR')}원
      </span>
    </div>
  );
}

/**
 * 액션 버튼 컴포넌트
 */
function ActionButton({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} style={styles.actionBtn}>
      <div style={styles.actionIcon}>{icon}</div>
      <div style={styles.actionLabel}>{label}</div>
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
  header: {
    backgroundColor: 'white',
    padding: '20px 40px',
    borderBottom: '1px solid #e5e7eb',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#111827',
    margin: 0,
  },
  logoutBtn: {
    padding: '8px 16px',
    backgroundColor: '#ef4444',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
  },
  content: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '40px 20px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '24px',
    marginBottom: '40px',
  },
  card: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '12px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  cardTitle: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '16px',
    color: '#374151',
  },
  statsRow: {
    display: 'flex',
    justifyContent: 'space-around',
    gap: '12px',
  },
  statItem: {
    textAlign: 'center',
  },
  statValue: {
    fontSize: '32px',
    fontWeight: 'bold',
    marginBottom: '4px',
  },
  statLabel: {
    fontSize: '14px',
    color: '#6b7280',
  },
  progressBar: {
    marginTop: '16px',
    height: '8px',
    backgroundColor: '#e5e7eb',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
    transition: 'width 0.3s ease',
  },
  revenueList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  revenueItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 0',
    borderBottom: '1px solid #f3f4f6',
  },
  revenueLabel: {
    fontSize: '14px',
    color: '#6b7280',
  },
  revenueAmount: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#111827',
  },
  actionsSection: {
    marginTop: '40px',
  },
  sectionTitle: {
    fontSize: '20px',
    fontWeight: '600',
    marginBottom: '20px',
    color: '#111827',
  },
  actionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '16px',
  },
  actionBtn: {
    backgroundColor: 'white',
    padding: '24px',
    border: '2px solid #e5e7eb',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    textAlign: 'center',
  },
  actionIcon: {
    fontSize: '32px',
    marginBottom: '8px',
  },
  actionLabel: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
  },
  devNote: {
    marginTop: '40px',
    padding: '20px',
    backgroundColor: '#fef3c7',
    borderRadius: '8px',
    borderLeft: '4px solid #f59e0b',
  },
};
