import { useEffect, useState } from 'react';
import { servicesDb } from '../lib/supabase';
import { AdminLoginPage } from './admin/AdminLoginPage';
import { AdminReceptionistInbox } from '../components/admin/AdminReceptionistInbox';

function navigate(path: string) {
  window.location.replace(path === '/admin'
    ? (location.hostname === 'inbox360.unikorn360.com' ? '/' : '/admin?view=inbox360')
    : 'https://www.unikorn360.com/');
}

export function Inbox360() {
  const [session, setSession] = useState<{id: string; role: 'admin' | 'superadmin' | 'evaluator'} | null>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    let updated = false;
    const apply = (result: Awaited<ReturnType<typeof servicesDb.verifyAdminSession>>) => {
      if (!active) return;
      const auth = result.status === 'authenticated' ? result.session : null;
      setSession(auth ? {id: auth.user.id, role: auth.role} : null);
    };
    const unsubscribe = servicesDb.onAdminAuthStateChange(result => {
      updated = true;
      apply(result);
    });
    servicesDb.verifyAdminSession().then(result => {
      if (!updated) apply(result);
    }).catch(() => { if (active && !updated) setSession(null); });
    return () => { active = false; unsubscribe(); };
  }, []);

  if (session === undefined) return <main className="p-8">Verifying Inbox360 access…</main>;
  if (!session) return <><div className="bg-[#08192e] text-center text-white p-3 font-bold">Inbox360 · WhatsApp</div><AdminLoginPage onNavigate={navigate} /></>;
  return <main className="min-h-screen bg-[#F7F6F2] text-[#102038]">
    <header className="bg-[#08192e] text-white">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-5 py-5">
        <div><p className="text-xs font-bold tracking-widest text-[#F3C94F]">UNIKORN360</p>
          <h1 className="text-2xl font-bold">Inbox360</h1></div>
        <button className="rounded-lg border border-white/40 px-4 py-2" onClick={async () => {
          try {
            const result = await servicesDb.logoutAdmin();
            if (result.error) throw new Error();
            window.location.reload();
          } catch { setError('Sign out failed. Please retry.'); }
        }}>Sign out</button>
      </div>
    </header>
    <section className="max-w-7xl mx-auto p-4 md:p-8">
      {error && <p role="alert">{error}</p>}
      <h2 className="text-xl font-bold mb-4">Conversations</h2>
      <AdminReceptionistInbox key={session.id} currentRole={session.role} whatsappFirst />
    </section>
  </main>;
}
