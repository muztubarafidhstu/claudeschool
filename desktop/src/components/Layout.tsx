import { useEffect, useState, type ReactNode } from 'react';
import { LayoutDashboard, UserPlus, Users, CalendarCheck, GraduationCap, Wallet, BadgeDollarSign, CloudUpload, Settings, Search, Languages, AlertTriangle, WifiOff, Menu, X } from 'lucide-react';
import { isMobile } from '../lib/platform';
import { useApp } from './AppContext';
import type { TKey } from '../lib/i18n';
import type { Modules } from '../lib/config';
import type { Evaluation } from '../lib/license';
import StudentSearch from './StudentSearch';
import { Modal } from './ui';
import { clsx } from '../lib/util';

export type Page = 'dashboard' | 'admission' | 'students' | 'attendance' | 'exams' | 'fees' | 'staff' | 'backup' | 'settings';

const NAV: { page: Page; key: TKey; icon: typeof Users; module?: keyof Modules }[] = [
  { page: 'dashboard', key: 'dashboard', icon: LayoutDashboard },
  { page: 'admission', key: 'admission', icon: UserPlus },
  { page: 'students', key: 'students', icon: Users },
  { page: 'attendance', key: 'attendance', icon: CalendarCheck, module: 'attendance' },
  { page: 'exams', key: 'exams', icon: GraduationCap, module: 'exams' },
  { page: 'fees', key: 'fees', icon: Wallet, module: 'fees' },
  { page: 'staff', key: 'staff', icon: BadgeDollarSign, module: 'payroll' },
  { page: 'backup', key: 'backup', icon: CloudUpload },
  { page: 'settings', key: 'settings', icon: Settings },
];

export const isPageEnabled = (p: Page, m: Modules) => { const n = NAV.find((x) => x.page === p); return !n?.module || m[n.module]; };

export default function Layout({ page, setPage, banner, children }: { page: Page; setPage: (p: Page) => void; banner: Evaluation | null; children: ReactNode }) {
  const { settings, t, update, openStudent } = useApp();
  const [omni, setOmni] = useState(false);
  const [drawer, setDrawer] = useState(false); // phone / narrow screen menu
  const go = (p: Page) => { setPage(p); setDrawer(false); };
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOmni(true); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  const items = NAV.filter((n) => !n.module || settings.modules[n.module]);
  const emergency = banner?.emergency;
  const warnOffline = banner && !banner.locked && !emergency && (banner.daysLeftOffline ?? 7) <= 3;
  const warnExpiry = banner && !banner.locked && banner.daysToExpiry !== undefined && banner.daysToExpiry <= 7;

  return (
    <div className="flex h-full">
      {drawer && <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setDrawer(false)} />}
      <aside className={clsx('w-64 shrink-0 flex-col bg-gradient-to-b from-[#0F172A] via-[#0F172A] to-[#0B2530] text-white lg:flex', drawer ? 'fixed inset-y-0 left-0 z-50 flex shadow-2xl' : 'hidden')}>
        <button className="absolute right-3 top-5 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden" onClick={() => setDrawer(false)} aria-label="Close menu"><X size={20} /></button>
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-teal-400 to-brand shadow-lg shadow-brand/40"><GraduationCap size={22} /></div>
          <div className="leading-tight"><div className="font-bold">ScholarDesk <span className="text-brand">{isMobile ? 'Coaching' : 'Pro'}</span></div><div className="max-w-[150px] truncate text-[11px] text-slate-400">{settings.school.name || 'School Management'}</div>
            <span className={`mt-0.5 inline-block rounded px-1.5 text-[10px] font-bold uppercase tracking-wide ${banner?.state?.product === 'COACHING' ? 'bg-violet-500/20 text-violet-300' : 'bg-brand/20 text-teal-300'}`}>{banner?.state?.product === 'COACHING' ? 'Coaching' : 'School'}</span></div>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
          {items.map(({ page: p, key, icon: Icon }) => (
            <button key={p} onClick={() => go(p)} className={clsx('relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition', page === p ? 'bg-gradient-to-r from-brand to-teal-500/80 font-semibold text-white shadow-lg shadow-brand/20' : 'text-slate-300 hover:bg-white/[0.06] hover:text-white', settings.lang === 'bn' && 'bn')}>
              <Icon size={18} /> {t(key)}
            </button>
          ))}
        </nav>
        <div className="border-t border-white/10 px-5 py-3 text-[11px] text-slate-500">v1.0.0 · Academic Year {settings.academicYear}</div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-line bg-white/90 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 shadow-[0_1px_0_rgba(15,23,42,0.02)] backdrop-blur">
          <button className="-ml-1 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setDrawer(true)} aria-label="Menu"><Menu size={22} /></button>
          <button onClick={() => setOmni(true)} className="flex min-w-0 w-full max-w-lg items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-slate-400 hover:border-brand">
            <Search size={16} /> <span className={settings.lang === 'bn' ? 'bn' : ''}>{t('search')}</span>
            <kbd className="ml-auto hidden rounded border border-line bg-white px-1.5 text-[10px] font-semibold text-slate-500 sm:inline">Ctrl K</kbd>
          </button>
          <div className="hidden flex-1 sm:block" />
          <button className="btn-ghost btn-sm shrink-0" onClick={() => update({ lang: settings.lang === 'en' ? 'bn' : 'en' })}><Languages size={14} /> {settings.lang === 'en' ? 'বাংলা' : 'English'}</button>
        </header>
        {emergency && (
          <div className="flex items-center gap-2 bg-bad px-3 py-2 text-sm font-semibold text-white sm:px-6">
            <AlertTriangle size={16} /> Emergency access: {emergency.daysLeft} day(s) left. Please pay and verify the subscription online before it locks again.
          </div>
        )}
        {!emergency && (warnOffline || warnExpiry) && (
          <div className="flex items-center gap-2 bg-amber-50 px-3 py-2 sm:px-6 text-sm text-amber-800">
            {warnOffline ? <WifiOff size={16} /> : <AlertTriangle size={16} />}
            {warnOffline ? `Connect to the internet soon — offline grace ends in ${banner!.daysLeftOffline} day(s).` : `Subscription ends in ${banner!.daysToExpiry} day(s) (${banner!.state?.valid_until}). Please renew to avoid interruption.`}
            {banner?.state?.payment_notice && <span className="ml-2 text-amber-700">{banner.state.payment_notice}</span>}
          </div>
        )}
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-6">{children}</main>
      </div>
      <Modal open={omni} onClose={() => setOmni(false)} title="Find a student — ID, Roll or Guardian Mobile" width="max-w-2xl">
        <div className="min-h-[300px]">
          <StudentSearch autoFocus onPick={(s) => { setOmni(false); openStudent(s.id); }} />
          <p className="mt-3 text-xs text-slate-400">Tip: type a Student ID like <b>260901</b>, a roll like <b>12</b>, or a mobile number like <b>017…</b>. Profiles open with personal info and fee history first; results are shown only on request.</p>
        </div>
      </Modal>
    </div>
  );
}
