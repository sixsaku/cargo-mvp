import { useState } from 'react';
import { useRouter } from 'next/router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';

/**
 * 로그인 페이지 (/auth/login)
 * 목적: 관리자 이메일/비밀번호 인증
 *
 * 웹 개발 핵심 개념:
 * - useState: 화면의 "상태"를 관리 (이메일, 비밀번호, 에러 등)
 * - 폼 제출: 사용자가 입력한 데이터를 서버로 전송
 * - Firebase Auth: 실제 로그인 기능 (이메일/비밀번호 검증)
 */
export default function LoginPage() {
  const router = useRouter();

  // 상태(State) - 컴포넌트의 "기억"
  const [email, setEmail] = useState('');           // 입력된 이메일
  const [password, setPassword] = useState('');     // 입력된 비밀번호
  const [error, setError] = useState('');           // 에러 메시지
  const [isLoading, setIsLoading] = useState(false); // 로딩 중 여부

  /**
   * 로그인 버튼 클릭 시 실행되는 함수
   *
   * Firebase Auth를 사용한 실제 로그인!
   */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); // 폼 기본 동작(페이지 새로고침) 막기

    // 입력 검증
    if (!email || !password) {
      setError('이메일과 비밀번호를 입력하세요');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // ✅ Firebase Auth로 실제 로그인!
      // signInWithEmailAndPassword = Firebase가 제공하는 로그인 함수
      // auth = Firebase 인증 서비스
      // email, password = 사용자가 입력한 값
      const userCredential = await signInWithEmailAndPassword(auth, email, password);

      console.log('로그인 성공!', userCredential.user);

      // 로그인 성공 → 대시보드로 이동
      alert('로그인 성공!');
      router.push('/dashboard');

    } catch (err: any) {
      // Firebase 에러 처리
      console.error('로그인 에러:', err);

      // 에러 메시지를 사용자 친화적으로 변환
      let errorMessage = '로그인 중 오류가 발생했습니다';

      if (err.code === 'auth/user-not-found') {
        errorMessage = '존재하지 않는 계정입니다';
      } else if (err.code === 'auth/wrong-password') {
        errorMessage = '비밀번호가 잘못되었습니다';
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = '이메일 형식이 올바르지 않습니다';
      } else if (err.code === 'auth/too-many-requests') {
        errorMessage = '너무 많은 시도를 했습니다. 잠시 후 다시 시도하세요';
      } else if (err.code === 'auth/invalid-credential') {
        errorMessage = '이메일 또는 비밀번호가 잘못되었습니다';
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.loginBox}>
        {/* 로고/제목 */}
        <h1 style={styles.title}>🚚 화물 관리 시스템</h1>
        <p style={styles.subtitle}>관리자 로그인</p>

        {/* 로그인 폼 */}
        <form onSubmit={handleLogin} style={styles.form}>
          {/* 이메일 입력 */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>이메일</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@cargo.com"
              style={styles.input}
              disabled={isLoading}
            />
          </div>

          {/* 비밀번호 입력 */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={styles.input}
              disabled={isLoading}
            />
          </div>

          {/* 에러 메시지 */}
          {error && (
            <div style={styles.error}>
              ⚠️ {error}
            </div>
          )}

          {/* 로그인 버튼 */}
          <button
            type="submit"
            style={{
              ...styles.button,
              opacity: isLoading ? 0.6 : 1,
              cursor: isLoading ? 'not-allowed' : 'pointer'
            }}
            disabled={isLoading}
          >
            {isLoading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        {/* 개발용 안내 */}
        <div style={styles.devNote}>
          <small>
            💡 <strong>개발 모드:</strong> admin@cargo.com / admin123
          </small>
        </div>
      </div>
    </div>
  );
}

/**
 * CSS 스타일 (인라인 스타일)
 * 나중에 Tailwind CSS로 전환 예정
 */
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  loginBox: {
    backgroundColor: 'white',
    padding: '40px',
    borderRadius: '12px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    width: '100%',
    maxWidth: '400px',
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: '8px',
    color: '#333',
  },
  subtitle: {
    textAlign: 'center',
    color: '#666',
    marginBottom: '32px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
  },
  input: {
    padding: '12px',
    fontSize: '16px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  error: {
    padding: '12px',
    backgroundColor: '#fee',
    color: '#c33',
    borderRadius: '6px',
    fontSize: '14px',
    textAlign: 'center',
  },
  button: {
    padding: '14px',
    fontSize: '16px',
    fontWeight: '600',
    color: 'white',
    backgroundColor: '#2563eb',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  devNote: {
    marginTop: '24px',
    padding: '12px',
    backgroundColor: '#fef3c7',
    borderRadius: '6px',
    textAlign: 'center',
    color: '#92400e',
  },
};
