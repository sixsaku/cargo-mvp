import { useState } from 'react';
import { useRouter } from 'next/router';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

/**
 * 주문 생성 페이지 (/orders/create)
 * 목적: 관리자가 새로운 배송 주문을 만듦
 *
 * 웹 개발 학습 포인트:
 * 1. 복잡한 폼(Form) 다루기
 * 2. 여러 개의 상태 관리하기
 * 3. 유효성 검증 (Validation)
 * 4. 계산된 값 (운임 - 수수료 = 기사 수령액)
 */

// TypeScript 인터페이스: 주문 데이터의 "타입" 정의
interface OrderFormData {
  // 픽업 정보
  pickup_address: string;
  pickup_contact_name: string;
  pickup_contact_phone: string;
  pickup_time_limit: string;

  // 배송 정보
  delivery_address: string;
  delivery_contact_name: string;
  delivery_contact_phone: string;
  delivery_time_limit: string;

  // 화물 정보
  cargo_description: string;
  cargo_weight: number;
  cargo_volume: number;
  vehicle_type: string;
  special_requirements: string;

  // 가격 정보
  base_amount: number;
  platform_fee_rate: number; // 수수료율 (%, 기본 10%)
}

export default function OrderCreatePage() {
  const router = useRouter();

  // 폼 단계 관리 (1: 위치 정보, 2: 화물 및 가격)
  const [step, setStep] = useState(1);

  // 폼 데이터 상태
  const [formData, setFormData] = useState<OrderFormData>({
    pickup_address: '',
    pickup_contact_name: '',
    pickup_contact_phone: '',
    pickup_time_limit: '',
    delivery_address: '',
    delivery_contact_name: '',
    delivery_contact_phone: '',
    delivery_time_limit: '',
    cargo_description: '',
    cargo_weight: 0,
    cargo_volume: 0,
    vehicle_type: '2.5톤',
    special_requirements: '',
    base_amount: 0,
    platform_fee_rate: 10, // 기본 10%
  });

  const [errors, setErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * 입력 필드 변경 핸들러
   * 모든 input의 onChange에서 호출됨
   */
  const handleInputChange = (
    field: keyof OrderFormData,
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  /**
   * 1단계 유효성 검증 (위치 정보)
   */
  const validateStep1 = (): boolean => {
    const newErrors: string[] = [];

    if (!formData.pickup_address) newErrors.push('픽업 주소를 입력하세요');
    if (!formData.pickup_contact_name) newErrors.push('픽업 담당자 이름을 입력하세요');
    if (!formData.pickup_contact_phone) newErrors.push('픽업 연락처를 입력하세요');

    if (!formData.delivery_address) newErrors.push('배송 주소를 입력하세요');
    if (!formData.delivery_contact_name) newErrors.push('배송 담당자 이름을 입력하세요');
    if (!formData.delivery_contact_phone) newErrors.push('배송 연락처를 입력하세요');

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  /**
   * 2단계 유효성 검증 (화물 및 가격)
   */
  const validateStep2 = (): boolean => {
    const newErrors: string[] = [];

    if (!formData.cargo_description) newErrors.push('화물 설명을 입력하세요');
    if (formData.cargo_weight <= 0) newErrors.push('화물 무게를 입력하세요');
    if (formData.base_amount <= 0) newErrors.push('운임을 입력하세요');

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  /**
   * 다음 단계로 이동
   */
  const handleNext = () => {
    if (validateStep1()) {
      setStep(2);
      setErrors([]);
    }
  };

  /**
   * 이전 단계로 이동
   */
  const handleBack = () => {
    setStep(1);
    setErrors([]);
  };

  /**
   * 주문 생성 제출
   *
   * Firestore에 주문 데이터 저장!
   */
  const handleSubmit = async () => {
    if (!validateStep2()) return;

    setIsSubmitting(true);

    try {
      // ✅ Firestore에 주문 저장!
      // collection(db, 'orders') = 'orders' 컬렉션에 접근
      // addDoc = 새 문서(주문) 추가
      // 한국 시간 생성 (KST = UTC+9)
      const now = new Date();
      const kstDate = new Date(now.getTime() + (9 * 60 * 60 * 1000)); // UTC에 9시간 추가
      const kstString = kstDate.toLocaleString('ko-KR', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      const orderData = {
        // 픽업 정보
        pickup: {
          address: formData.pickup_address,
          contact_name: formData.pickup_contact_name,
          contact_phone: formData.pickup_contact_phone,
          time_limit: formData.pickup_time_limit,
        },

        // 배송 정보
        delivery: {
          address: formData.delivery_address,
          contact_name: formData.delivery_contact_name,
          contact_phone: formData.delivery_contact_phone,
          time_limit: formData.delivery_time_limit,
        },

        // 화물 정보
        cargo: {
          description: formData.cargo_description,
          weight: formData.cargo_weight,
          volume: formData.cargo_volume,
          vehicle_type: formData.vehicle_type,
          special_requirements: formData.special_requirements,
        },

        // 가격 정보
        pricing: {
          base_amount: formData.base_amount,
          platform_fee_rate: formData.platform_fee_rate,
          platform_fee: calculatePlatformFee(),
          driver_earnings: calculateDriverEarnings(),
        },

        // 주문 상태
        status: 'posted',  // 배정 대기중

        // 메타데이터
        created_at: serverTimestamp(),  // 서버 시간 (UTC) - 정렬/필터링용
        created_at_kst: kstString,      // 한국 시간 문자열 - 표시용
        updated_at: serverTimestamp(),
        updated_at_kst: kstString,
      };

      console.log('Firestore에 저장할 데이터:', orderData);

      // Firestore에 저장
      const docRef = await addDoc(collection(db, 'orders'), orderData);

      console.log('주문 저장 완료! 문서 ID:', docRef.id);

      alert(`주문이 생성되었습니다!\n주문 ID: ${docRef.id}`);
      router.push('/orders'); // 주문 목록 페이지로 이동

    } catch (error: any) {
      console.error('주문 생성 에러:', error);
      alert('주문 생성 실패: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * 계산: 플랫폼 수수료 금액
   */
  const calculatePlatformFee = (): number => {
    return Math.round(formData.base_amount * (formData.platform_fee_rate / 100));
  };

  /**
   * 계산: 기사 수령액
   */
  const calculateDriverEarnings = (): number => {
    return formData.base_amount - calculatePlatformFee();
  };

  /**
   * 거리 기반 운임 자동 계산 (간단 버전)
   */
  const handleAutoCalculateAmount = () => {
    // 실제로는 Google Maps API로 거리 계산 후 요금 산출
    // 지금은 임시로 고정값 설정
    const estimatedAmount = 60000; // 임시값
    handleInputChange('base_amount', estimatedAmount);
    alert('자동 계산 완료! (임시: 60,000원)\n실제로는 거리 기반 계산 예정');
  };

  return (
    <div style={styles.container}>
      {/* 헤더 */}
      <div style={styles.header}>
        <button onClick={() => router.push('/dashboard')} style={styles.backButton}>
          ← 뒤로가기
        </button>
        <h1 style={styles.title}>새 주문 만들기</h1>
      </div>

      {/* 진행 단계 표시 */}
      <div style={styles.stepIndicator}>
        <div style={step === 1 ? styles.stepActive : styles.stepCompleted}>
          1. 위치 정보
        </div>
        <div style={styles.stepDivider}>→</div>
        <div style={step === 2 ? styles.stepActive : styles.stepInactive}>
          2. 화물 & 가격
        </div>
      </div>

      {/* 폼 영역 */}
      <div style={styles.formContainer}>
        {/* 단계 1: 위치 정보 */}
        {step === 1 && (
          <div>
            <h2 style={styles.sectionTitle}>📍 픽업 정보</h2>
            <div style={styles.formGrid}>
              <InputField
                label="픽업 주소"
                value={formData.pickup_address}
                onChange={(v) => handleInputChange('pickup_address', v)}
                placeholder="예: 서울시 강남구 테헤란로 123"
              />
              <InputField
                label="담당자 이름"
                value={formData.pickup_contact_name}
                onChange={(v) => handleInputChange('pickup_contact_name', v)}
                placeholder="예: 김철수"
              />
              <InputField
                label="연락처"
                type="tel"
                value={formData.pickup_contact_phone}
                onChange={(v) => handleInputChange('pickup_contact_phone', v)}
                placeholder="예: 010-1234-5678"
              />
              <InputField
                label="픽업 시간"
                type="datetime-local"
                value={formData.pickup_time_limit}
                onChange={(v) => handleInputChange('pickup_time_limit', v)}
              />
            </div>

            <h2 style={styles.sectionTitle}>🚚 배송 정보</h2>
            <div style={styles.formGrid}>
              <InputField
                label="배송 주소"
                value={formData.delivery_address}
                onChange={(v) => handleInputChange('delivery_address', v)}
                placeholder="예: 경기도 성남시 분당구 판교역로 235"
              />
              <InputField
                label="담당자 이름"
                value={formData.delivery_contact_name}
                onChange={(v) => handleInputChange('delivery_contact_name', v)}
                placeholder="예: 박영희"
              />
              <InputField
                label="연락처"
                type="tel"
                value={formData.delivery_contact_phone}
                onChange={(v) => handleInputChange('delivery_contact_phone', v)}
                placeholder="예: 010-9876-5432"
              />
              <InputField
                label="배송 시간"
                type="datetime-local"
                value={formData.delivery_time_limit}
                onChange={(v) => handleInputChange('delivery_time_limit', v)}
              />
            </div>
          </div>
        )}

        {/* 단계 2: 화물 및 가격 */}
        {step === 2 && (
          <div>
            <h2 style={styles.sectionTitle}>📦 화물 정보</h2>
            <div style={styles.formGrid}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={styles.label}>화물 설명</label>
                <textarea
                  value={formData.cargo_description}
                  onChange={(e) => handleInputChange('cargo_description', e.target.value)}
                  placeholder="예: 건축 자재 (시멘트 50포대)"
                  style={{ ...styles.input, minHeight: '80px' }}
                />
              </div>

              <InputField
                label="무게 (kg)"
                type="number"
                value={formData.cargo_weight.toString()}
                onChange={(v) => handleInputChange('cargo_weight', parseFloat(v) || 0)}
                placeholder="예: 1500"
              />
              <InputField
                label="부피 (m³)"
                type="number"
                value={formData.cargo_volume.toString()}
                onChange={(v) => handleInputChange('cargo_volume', parseFloat(v) || 0)}
                placeholder="예: 2.5"
              />

              <div>
                <label style={styles.label}>필요 차량</label>
                <select
                  value={formData.vehicle_type}
                  onChange={(e) => handleInputChange('vehicle_type', e.target.value)}
                  style={styles.input}
                >
                  <option>1.5톤</option>
                  <option>2.5톤</option>
                  <option>5톤</option>
                  <option>11톤</option>
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={styles.label}>특수 요구사항 (선택)</label>
                <input
                  type="text"
                  value={formData.special_requirements}
                  onChange={(e) => handleInputChange('special_requirements', e.target.value)}
                  placeholder="예: 신중 취급, 냉장 보관 필요"
                  style={styles.input}
                />
              </div>
            </div>

            <h2 style={styles.sectionTitle}>💰 가격 정보</h2>
            <div style={styles.priceSection}>
              <div style={styles.priceInputRow}>
                <InputField
                  label="기본 운임 (원)"
                  type="number"
                  value={formData.base_amount.toString()}
                  onChange={(v) => handleInputChange('base_amount', parseFloat(v) || 0)}
                  placeholder="예: 60000"
                />
                <button
                  type="button"
                  onClick={handleAutoCalculateAmount}
                  style={styles.autoCalcButton}
                >
                  🧮 자동 계산
                </button>
              </div>

              <InputField
                label="플랫폼 수수료율 (%)"
                type="number"
                value={formData.platform_fee_rate.toString()}
                onChange={(v) => handleInputChange('platform_fee_rate', parseFloat(v) || 10)}
                placeholder="10"
              />

              {/* 계산 결과 표시 */}
              <div style={styles.calculationBox}>
                <div style={styles.calcRow}>
                  <span>기본 운임</span>
                  <span style={styles.calcAmount}>
                    {formData.base_amount.toLocaleString('ko-KR')}원
                  </span>
                </div>
                <div style={styles.calcRow}>
                  <span>플랫폼 수수료 ({formData.platform_fee_rate}%)</span>
                  <span style={{ ...styles.calcAmount, color: '#ef4444' }}>
                    -{calculatePlatformFee().toLocaleString('ko-KR')}원
                  </span>
                </div>
                <div style={styles.calcDivider} />
                <div style={styles.calcRow}>
                  <span style={{ fontWeight: 'bold', fontSize: '18px' }}>기사 수령액</span>
                  <span style={{ ...styles.calcAmount, color: '#10b981', fontSize: '24px', fontWeight: 'bold' }}>
                    {calculateDriverEarnings().toLocaleString('ko-KR')}원
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 에러 메시지 */}
        {errors.length > 0 && (
          <div style={styles.errorBox}>
            {errors.map((error, index) => (
              <div key={index}>⚠️ {error}</div>
            ))}
          </div>
        )}

        {/* 버튼 영역 */}
        <div style={styles.buttonRow}>
          {step === 2 && (
            <button onClick={handleBack} style={styles.secondaryButton}>
              ← 이전 단계
            </button>
          )}

          {step === 1 && (
            <button onClick={handleNext} style={styles.primaryButton}>
              다음 단계 →
            </button>
          )}

          {step === 2 && (
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              style={{
                ...styles.primaryButton,
                opacity: isSubmitting ? 0.6 : 1,
              }}
            >
              {isSubmitting ? '생성 중...' : '✅ 주문 생성'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * 재사용 가능한 입력 필드 컴포넌트
 */
function InputField({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label style={styles.label}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={styles.input}
      />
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
  },
  header: {
    backgroundColor: 'white',
    padding: '20px 40px',
    borderBottom: '1px solid #e5e7eb',
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
  },
  backButton: {
    padding: '8px 16px',
    backgroundColor: '#f3f4f6',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    margin: 0,
  },
  stepIndicator: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '30px',
    gap: '20px',
  },
  stepActive: {
    padding: '12px 24px',
    backgroundColor: '#2563eb',
    color: 'white',
    borderRadius: '8px',
    fontWeight: 'bold',
  },
  stepCompleted: {
    padding: '12px 24px',
    backgroundColor: '#10b981',
    color: 'white',
    borderRadius: '8px',
    fontWeight: 'bold',
  },
  stepInactive: {
    padding: '12px 24px',
    backgroundColor: '#e5e7eb',
    color: '#6b7280',
    borderRadius: '8px',
  },
  stepDivider: {
    fontSize: '24px',
    color: '#9ca3af',
  },
  formContainer: {
    maxWidth: '900px',
    margin: '0 auto',
    padding: '0 20px 40px',
  },
  sectionTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    marginBottom: '20px',
    marginTop: '30px',
    color: '#111827',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '20px',
    backgroundColor: 'white',
    padding: '30px',
    borderRadius: '12px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '8px',
    color: '#374151',
  },
  input: {
    width: '100%',
    padding: '12px',
    fontSize: '16px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    boxSizing: 'border-box',
  },
  priceSection: {
    backgroundColor: 'white',
    padding: '30px',
    borderRadius: '12px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  priceInputRow: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-end',
    marginBottom: '20px',
  },
  autoCalcButton: {
    padding: '12px 20px',
    backgroundColor: '#8b5cf6',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    whiteSpace: 'nowrap',
  },
  calculationBox: {
    marginTop: '30px',
    padding: '24px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
    border: '2px solid #e5e7eb',
  },
  calcRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  calcAmount: {
    fontSize: '18px',
    fontWeight: '600',
  },
  calcDivider: {
    height: '2px',
    backgroundColor: '#d1d5db',
    margin: '16px 0',
  },
  errorBox: {
    marginTop: '20px',
    padding: '16px',
    backgroundColor: '#fee2e2',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    color: '#991b1b',
  },
  buttonRow: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: '30px',
  },
  primaryButton: {
    padding: '14px 28px',
    backgroundColor: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  secondaryButton: {
    padding: '14px 28px',
    backgroundColor: '#f3f4f6',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
  },
};
