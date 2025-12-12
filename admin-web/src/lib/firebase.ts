/**
 * Firebase 설정 파일
 *
 * 이 파일은 Firebase 서비스와 연결하는 핵심 설정입니다.
 * Firebase Console에서 받은 설정을 여기 입력하세요.
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

/**
 * Firebase 프로젝트 설정
 *
 * ⚠️ 중요: 아래 값들을 Firebase Console에서 받은 실제 값으로 교체하세요!
 *
 * Firebase Console > 프로젝트 설정 > 일반 > 내 앱 > SDK 설정 및 구성
 */
const firebaseConfig = {
  apiKey: "AIzaSyDkZqlfDaWxoKDOgt5pye_PPbKWrlgmN58",                    // 여기에 실제 API Key 입력
  authDomain: "cargo-mvp.firebaseapp.com",
  projectId: "cargo-mvp",
  storageBucket: "cargo-mvp.firebasestorage.app",
  messagingSenderId: "681925625218",
  appId: "1:681925625218:web:525d54942159b8c36f7b9b"
};

/**
 * Firebase 앱 초기화
 *
 * 설명:
 * - initializeApp: Firebase를 우리 앱에 연결
 * - 한 번만 실행되어야 함 (중복 초기화 방지)
 */
const app = initializeApp(firebaseConfig);

/**
 * Firebase 서비스 인스턴스
 *
 * - auth: 로그인/회원가입 기능
 * - db: Firestore 데이터베이스 (주문, 사용자 정보 저장)
 * - storage: 파일 저장소 (사진 업로드)
 */
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

/**
 * 사용 예시:
 *
 * import { auth, db } from '@/lib/firebase';
 *
 * // 로그인
 * await signInWithEmailAndPassword(auth, email, password);
 *
 * // 데이터 저장
 * await addDoc(collection(db, 'orders'), orderData);
 */
