import { useEffect } from 'react';
import { useRouter } from 'next/router';

/**
 * 메인 페이지 (/)
 * 목적: 자동으로 로그인 페이지로 리다이렉트
 */
export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    // 페이지 로드되면 즉시 로그인 페이지로 이동
    router.push('/auth/login');
  }, [router]);

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      fontFamily: 'sans-serif'
    }}>
      <p>리다이렉트 중...</p>
    </div>
  );
}
