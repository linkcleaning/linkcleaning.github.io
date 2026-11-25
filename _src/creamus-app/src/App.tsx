import { useEffect, useState } from 'react';
import { ToastProvider } from './lib/toast';
import CustomerApp from './components/CustomerApp';
import AdminApp from './admin/AdminApp';

/* 주소 끝이 #/admin 이면 사장님 화면 (GitHub Pages에서도 새로고침이 안전한 방식) */
const isAdminHash = () => window.location.hash.startsWith('#/admin');

export default function App() {
  const [admin, setAdmin] = useState(isAdminHash());
  useEffect(() => {
    const on = () => setAdmin(isAdminHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return (
    <ToastProvider>
      <div className="mx-auto min-h-[100dvh] w-full max-w-[480px] bg-cream">
        {admin ? <AdminApp onExit={() => { window.location.hash = ''; }} /> : <CustomerApp onAdmin={() => { window.location.hash = '#/admin'; }} />}
      </div>
    </ToastProvider>
  );
}
